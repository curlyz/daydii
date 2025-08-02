import {
  SportClub,
  SportType,
  ClubMember,
  CreateClubRequest,
  JoinClubRequest,
  SportPreferences,
  ClubFilter,
  LocationPermission,
  Coordinates,
  SportTypeInfo,
  SportControllerInterface,
  MeetingTime,
  UserLocation,
} from '../types/sport';

// Mock user ID for testing
const MOCK_USER_ID = 'user-123';

// Mock data configuration
const MOCK_CENTER_COORDINATES: Coordinates = {
  latitude: 37.7749, // San Francisco
  longitude: -122.4194,
};

class SportController implements SportControllerInterface {
  private mockClubs: SportClub[] = [];
  private mockUserPreferences: SportPreferences;
  // Note: User location is now handled via UI selection instead of GPS coordinates

  constructor() {
    this.mockUserPreferences = {
      userId: MOCK_USER_ID,
      preferredSports: ['running', 'cycling'],
      maxDistance: 10,
      preferredTimes: {
        earliestStart: '05:30',
        latestStart: '07:30',
      },
      notificationsEnabled: true,
      weekdaysOnly: true,
    };

    this.generateMockClubs();
  }

  // Generate realistic mock club data
  private generateMockClubs(): void {
    const clubNames = [
      'Early Bird Runners',
      'Sunrise Cyclists',
      'Morning Tennis Club',
      'Dawn Yoga Circle',
      'Fitness First Basketball',
      'Hiking Enthusiasts',
      'Swimming Masters',
      'Soccer Saturday',
      'Volleyball Vibes',
      'Table Tennis Pros',
      'Badminton Buddies',
      'Park Runners United',
      'Cycling City',
      'Tennis Academy',
      'Outdoor Fitness',
    ];

    const descriptions = [
      'Join us for energizing morning sessions that kickstart your day!',
      'Early morning group for dedicated athletes who love the quiet hours.',
      'Friendly community welcoming all skill levels - beginners to pros.',
      'Meet like-minded people who prioritize health and fitness.',
      'Regular sessions with experienced coaches and supportive members.',
      'Small group focused on technique improvement and fun.',
      'Active community that meets rain or shine for consistent training.',
      'Relaxed atmosphere perfect for building lasting friendships.',
      'Competitive yet supportive environment for skill development.',
      'Weekly sessions with optional social gatherings afterward.',
    ];

    const sportTypes: SportType[] = [
      'running',
      'cycling',
      'tennis',
      'yoga',
      'basketball',
      'hiking',
      'swimming',
      'soccer',
      'volleyball',
      'table_tennis',
      'badminton',
    ];

    const locations = [
      'Golden Gate Park - Main Entrance',
      'Central Recreation Center',
      'Marina District Courts',
      'Presidio Sports Complex',
      'Dolores Park - East Side',
      'Crissy Field - Parking Area',
      'Mission Recreation Center',
      'Balboa Park Courts',
      'Ocean Beach - North End',
      'Lafayette Park',
      'Kezar Stadium',
      'JFK Drive Entrance',
      'Aquatic Cove',
      'Fort Mason Center',
      'Embarcadero Plaza',
    ];

    for (let i = 0; i < 15; i++) {
      const sportType = sportTypes[i % sportTypes.length]!;
      const memberCount = Math.floor(Math.random() * 20) + 3; // 3-22 members

      // Generate random coordinates within 15km of center (for legacy GPS compatibility)
      // These coordinates are no longer used for location-based filtering

      // Generate meeting times
      const meetingTimes: MeetingTime[] = [];
      const days = [1, 3, 5]; // Mon, Wed, Fri or variations
      const startHours = ['06:00', '06:30', '07:00', '07:30'];

      days.forEach((day, index) => {
        meetingTimes.push({
          dayOfWeek: day + (index % 2), // Vary days slightly
          startTime: startHours[Math.floor(Math.random() * startHours.length)]!,
          duration: 60 + Math.floor(Math.random() * 30), // 60-90 minutes
          isRegular: true,
        });
      });

      // Generate members
      const members: ClubMember[] = [];
      for (let j = 0; j < memberCount; j++) {
        members.push({
          userId: `member-${i}-${j}`,
          username: `athlete${j + 1}`,
          joinedAt: new Date(
            Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000
          ), // Last 90 days
          role: j === 0 ? 'creator' : 'member',
          status: 'active',
          lastSeen: new Date(
            Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000
          ), // Last week
        });
      }

      const club: SportClub = {
        id: `club-${i + 1}`,
        name: clubNames[i]!,
        description:
          descriptions[Math.floor(Math.random() * descriptions.length)]!,
        sportType,
        location: (() => {
          const cityName = ['Ho Chi Minh City', 'Hanoi', 'Da Nang'][Math.floor(Math.random() * 3)]!;
          const wardName = `Ward ${Math.floor(Math.random() * 12) + 1}`;
          return {
            description: locations[i]!,
            userLocation: {
              country: 'Vietnam',
              city: cityName,
              ward: wardName,
              displayName: `${wardName}, ${cityName}, Vietnam`,
            },
            distance: parseFloat((Math.random() * 15 + 0.5).toFixed(1)),
          };
        })(),
        meetingTimes,
        members,
        memberCount,
        isPublic: Math.random() > 0.3, // 70% public
        requiresApproval: Math.random() > 0.6, // 40% require approval
        createdBy: `member-${i}-0`,
        createdAt: new Date(
          Date.now() - Math.random() * 180 * 24 * 60 * 60 * 1000
        ), // Last 6 months
        lastActive: new Date(
          Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000
        ), // Last week
        distance: parseFloat((Math.random() * 15 + 0.5).toFixed(1)),
      };

      this.mockClubs.push(club);
    }

    // Add mock user to first 3 clubs so they have "My Clubs"
    for (let i = 0; i < Math.min(3, this.mockClubs.length); i++) {
      const club = this.mockClubs[i]!;
      club.members.push({
        userId: MOCK_USER_ID,
        username: 'You',
        joinedAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000), // Last 30 days
        role: 'member',
        status: 'active',
      });
      club.memberCount = club.members.filter(m => m.status === 'active').length;
    }

    // Sort by distance
    this.mockClubs.sort((a, b) => (a.distance || 0) - (b.distance || 0));
  }

  // Distance calculation using Haversine formula
  calculateDistance(point1: Coordinates, point2: Coordinates): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.deg2rad(point2.latitude - point1.latitude);
    const dLon = this.deg2rad(point2.longitude - point1.longitude);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.deg2rad(point1.latitude)) *
        Math.cos(this.deg2rad(point2.latitude)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;
    return Math.round(distance * 10) / 10; // Round to 1 decimal place
  }

  private deg2rad(deg: number): number {
    return deg * (Math.PI / 180);
  }

  // Club discovery methods
  async getNearbyClubs(
    userLocation?: UserLocation,
    filter?: ClubFilter
  ): Promise<SportClub[]> {
    await this.simulateDelay(500); // Simulate network delay

    let filteredClubs = [...this.mockClubs];
    
    console.log('SportController getNearbyClubs:', {
      totalMockClubs: this.mockClubs.length,
      filter,
      userLocation
    });

    // Apply distance filter
    if (filter?.maxDistance) {
      filteredClubs = filteredClubs.filter(
        club => (club.distance || 0) <= filter.maxDistance!
      );
    }

    // Apply sport type filter
    if (filter?.sportTypes && filter.sportTypes.length > 0) {
      filteredClubs = filteredClubs.filter(club =>
        filter.sportTypes!.includes(club.sportType)
      );
    }

    // Apply public filter
    if (filter?.isPublic !== undefined) {
      filteredClubs = filteredClubs.filter(
        club => club.isPublic === filter.isPublic
      );
    }

    // Apply location-based filters
    if (userLocation) {
      // Filter by city first
      filteredClubs = filteredClubs.filter(club => 
        club.location.userLocation.city.toLowerCase() === userLocation.city.toLowerCase()
      );
      
      // If ward is specified, filter by ward too
      if (userLocation.ward && filter?.ward) {
        filteredClubs = filteredClubs.filter(club => 
          club.location.userLocation.ward?.toLowerCase().includes(filter.ward!.toLowerCase())
        );
      }
    }
    
    // Apply country/city/ward filters from ClubFilter
    if (filter?.country) {
      filteredClubs = filteredClubs.filter(club => 
        club.location.userLocation.country.toLowerCase().includes(filter.country!.toLowerCase())
      );
    }
    
    if (filter?.city) {
      filteredClubs = filteredClubs.filter(club => 
        club.location.userLocation.city.toLowerCase().includes(filter.city!.toLowerCase())
      );
    }
    
    if (filter?.ward) {
      filteredClubs = filteredClubs.filter(club => 
        club.location.userLocation.ward?.toLowerCase().includes(filter.ward!.toLowerCase())
      );
    }

    // Apply search query
    if (filter?.searchQuery) {
      const query = filter.searchQuery.toLowerCase();
      filteredClubs = filteredClubs.filter(
        club =>
          club.name.toLowerCase().includes(query) ||
          club.description.toLowerCase().includes(query) ||
          club.location.description.toLowerCase().includes(query) ||
          club.location.userLocation.city.toLowerCase().includes(query) ||
          club.location.userLocation.ward?.toLowerCase().includes(query)
      );
    }

    // Apply available now filter (has meetings today/tomorrow)
    if (filter?.availableNow) {
      const today = new Date().getDay();
      filteredClubs = filteredClubs.filter(club =>
        club.meetingTimes.some(
          meeting =>
            meeting.dayOfWeek === today || meeting.dayOfWeek === (today + 1) % 7
        )
      );
    }

    console.log('SportController returning:', {
      filteredClubsCount: filteredClubs.length,
      clubNames: filteredClubs.map(c => c.name)
    });

    return filteredClubs;
  }

  async getMyClubs(userId: string): Promise<SportClub[]> {
    await this.simulateDelay(300);

    // Return clubs where user is a member
    return this.mockClubs.filter(club =>
      club.members.some(member => member.userId === userId)
    );
  }

  async getClubById(clubId: string): Promise<SportClub | null> {
    await this.simulateDelay(200);
    return this.mockClubs.find(club => club.id === clubId) || null;
  }

  // Club management methods
  async createClub(
    clubData: CreateClubRequest,
    creatorId: string
  ): Promise<SportClub> {
    await this.simulateDelay(800);

    const newClub: SportClub = {
      id: `club-${Date.now()}`,
      ...clubData,
      members: [
        {
          userId: creatorId,
          username: 'You',
          joinedAt: new Date(),
          role: 'creator',
          status: 'active',
        },
      ],
      memberCount: 1,
      createdBy: creatorId,
      createdAt: new Date(),
      lastActive: new Date(),
      distance: 0, // New club at user location
    };

    this.mockClubs.unshift(newClub); // Add to beginning
    return newClub;
  }

  async updateClub(
    clubId: string,
    updates: Partial<CreateClubRequest>
  ): Promise<SportClub> {
    await this.simulateDelay(600);

    const clubIndex = this.mockClubs.findIndex(club => club.id === clubId);
    if (clubIndex === -1) {
      throw new Error('Club not found');
    }

    this.mockClubs[clubIndex] = {
      ...this.mockClubs[clubIndex]!,
      ...updates,
    };

    return this.mockClubs[clubIndex]!;
  }

  async deleteClub(clubId: string, userId: string): Promise<boolean> {
    await this.simulateDelay(400);

    const clubIndex = this.mockClubs.findIndex(
      club => club.id === clubId && club.createdBy === userId
    );

    if (clubIndex === -1) {
      return false;
    }

    this.mockClubs.splice(clubIndex, 1);
    return true;
  }

  // Membership methods
  async joinClub(request: JoinClubRequest, userId: string): Promise<boolean> {
    await this.simulateDelay(500);

    const club = this.mockClubs.find(c => c.id === request.clubId);
    if (!club) return false;

    // Check if already a member
    if (club.members.some(m => m.userId === userId)) {
      return false;
    }

    const newMember: ClubMember = {
      userId,
      username: `athlete${club.members.length + 1}`,
      joinedAt: new Date(),
      role: 'member',
      status: club.requiresApproval ? 'pending' : 'active',
    };

    club.members.push(newMember);
    club.memberCount = club.members.filter(m => m.status === 'active').length;

    return true;
  }

  async leaveClub(clubId: string, userId: string): Promise<boolean> {
    await this.simulateDelay(300);

    const club = this.mockClubs.find(c => c.id === clubId);
    if (!club) return false;

    const memberIndex = club.members.findIndex(m => m.userId === userId);
    if (memberIndex === -1) return false;

    club.members.splice(memberIndex, 1);
    club.memberCount = club.members.filter(m => m.status === 'active').length;

    return true;
  }

  async approveMember(
    clubId: string,
    userId: string,
    _adminId: string
  ): Promise<boolean> {
    await this.simulateDelay(300);

    const club = this.mockClubs.find(c => c.id === clubId);
    if (!club) return false;

    const member = club.members.find(m => m.userId === userId);
    if (!member) return false;

    member.status = 'active';
    club.memberCount = club.members.filter(m => m.status === 'active').length;

    return true;
  }

  // Preferences methods
  async getUserPreferences(_userId: string): Promise<SportPreferences> {
    await this.simulateDelay(200);
    return { ...this.mockUserPreferences };
  }

  async updateUserPreferences(preferences: SportPreferences): Promise<boolean> {
    await this.simulateDelay(400);
    this.mockUserPreferences = { ...preferences };
    return true;
  }

  // Location methods
  async getCurrentLocation(): Promise<LocationPermission> {
    await this.simulateDelay(800);

    // Simulate permission granted with mock location
    return {
      granted: true,
      accuracy: 'high',
      coordinates: MOCK_CENTER_COORDINATES,
    };
  }

  // Utility methods
  getSportTypeInfo(): SportTypeInfo[] {
    return [
      {
        id: 'running',
        name: 'Running',
        icon: 'walk',
        description: 'Jogging and running groups',
        typicalDuration: 45,
        groupSizeRange: [3, 15],
      },
      {
        id: 'cycling',
        name: 'Cycling',
        icon: 'bicycle',
        description: 'Road and trail cycling',
        typicalDuration: 90,
        groupSizeRange: [4, 12],
      },
      {
        id: 'tennis',
        name: 'Tennis',
        icon: 'tennisball',
        description: 'Court tennis matches',
        typicalDuration: 60,
        groupSizeRange: [2, 8],
      },
      {
        id: 'basketball',
        name: 'Basketball',
        icon: 'basketball',
        description: 'Full court and pickup games',
        typicalDuration: 90,
        groupSizeRange: [6, 12],
      },
      {
        id: 'volleyball',
        name: 'Volleyball',
        icon: 'american-football',
        description: 'Beach and court volleyball',
        typicalDuration: 75,
        groupSizeRange: [6, 12],
      },
      {
        id: 'swimming',
        name: 'Swimming',
        icon: 'water',
        description: 'Pool and open water swimming',
        typicalDuration: 60,
        groupSizeRange: [3, 10],
      },
      {
        id: 'hiking',
        name: 'Hiking',
        icon: 'trail-sign',
        description: 'Nature walks and trail hiking',
        typicalDuration: 120,
        groupSizeRange: [4, 15],
      },
      {
        id: 'yoga',
        name: 'Yoga',
        icon: 'leaf',
        description: 'Outdoor yoga and meditation',
        typicalDuration: 75,
        groupSizeRange: [5, 20],
      },
      {
        id: 'soccer',
        name: 'Soccer',
        icon: 'football',
        description: 'Pickup soccer games',
        typicalDuration: 90,
        groupSizeRange: [8, 22],
      },
      {
        id: 'badminton',
        name: 'Badminton',
        icon: 'tennisball',
        description: 'Indoor and outdoor badminton',
        typicalDuration: 60,
        groupSizeRange: [2, 8],
      },
      {
        id: 'table_tennis',
        name: 'Table Tennis',
        icon: 'tennisball',
        description: 'Ping pong matches',
        typicalDuration: 45,
        groupSizeRange: [2, 6],
      },
      {
        id: 'other',
        name: 'Other Sports',
        icon: 'fitness',
        description: 'Various fitness activities',
        typicalDuration: 60,
        groupSizeRange: [3, 15],
      },
    ];
  }

  async getRecommendedClubs(userId: string): Promise<SportClub[]> {
    await this.simulateDelay(600);

    const preferences = await this.getUserPreferences(userId);

    // Filter by preferred sports and distance
    let recommended = this.mockClubs.filter(
      club =>
        preferences.preferredSports.includes(club.sportType) &&
        (club.distance || 0) <= preferences.maxDistance
    );

    // Sort by relevance (preferred sports first, then by distance)
    recommended.sort((a, b) => {
      const aPreferred = preferences.preferredSports.includes(a.sportType)
        ? 0
        : 1;
      const bPreferred = preferences.preferredSports.includes(b.sportType)
        ? 0
        : 1;

      if (aPreferred !== bPreferred) {
        return aPreferred - bPreferred;
      }

      return (a.distance || 0) - (b.distance || 0);
    });

    return recommended.slice(0, 5); // Top 5 recommendations
  }

  // Utility method to simulate network delay
  private simulateDelay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Export singleton instance
export const sportController = new SportController();
