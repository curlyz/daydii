import {
  SportControllerInterface,
  SportClub,
  ClubFilter,
  UserLocation,
  CreateClubRequest,
  JoinClubRequest,
  SportPreferences,
  LocationPermission,
  Coordinates,
  SportTypeInfo,
  ClubMember,
} from '../types/sport';
import { analytics } from '../services/analytics';

class SportController implements SportControllerInterface {
  private mockClubs: SportClub[] = [
    {
      id: '1',
      name: 'Downtown Running Club',
      description: 'Early morning running group for fitness enthusiasts',
      sportType: 'running',
      location: {
        description: 'Central Park Entrance, Downtown',
        coordinates: { latitude: 37.7749, longitude: -122.4194 },
      },
      meetingTimes: [
        {
          dayOfWeek: 1, // Monday
          startTime: '06:00',
          duration: 60,
          isRegular: true,
        },
        {
          dayOfWeek: 3, // Wednesday
          startTime: '06:00',
          duration: 60,
          isRegular: true,
        },
        {
          dayOfWeek: 5, // Friday
          startTime: '06:00',
          duration: 60,
          isRegular: true,
        },
      ],
      members: [
        {
          userId: 'user-123',
          username: 'runner1',
          joinedAt: new Date('2024-01-01'),
          role: 'creator',
          status: 'active',
        },
      ],
      memberCount: 15,
      isPublic: true,
      requiresApproval: false,
      createdBy: 'user-123',
      createdAt: new Date('2024-01-01'),
      lastActive: new Date(),
      distance: 2.5,
    },
    {
      id: '2',
      name: 'Beach Volleyball Crew',
      description: 'Weekend beach volleyball for all skill levels',
      sportType: 'volleyball',
      location: {
        description: 'Ocean Beach Volleyball Courts',
        coordinates: { latitude: 37.7849, longitude: -122.4094 },
      },
      meetingTimes: [
        {
          dayOfWeek: 6, // Saturday
          startTime: '10:00',
          duration: 120,
          isRegular: true,
        },
        {
          dayOfWeek: 0, // Sunday
          startTime: '14:00',
          duration: 120,
          isRegular: true,
        },
      ],
      members: [
        {
          userId: 'user-456',
          username: 'volleyfan',
          joinedAt: new Date('2024-01-15'),
          role: 'creator',
          status: 'active',
        },
      ],
      memberCount: 12,
      isPublic: true,
      requiresApproval: false,
      createdBy: 'user-456',
      createdAt: new Date('2024-01-15'),
      lastActive: new Date(),
      distance: 4.2,
    },
    {
      id: '3',
      name: 'Elite Basketball League',
      description: 'Competitive basketball for experienced players',
      sportType: 'basketball',
      location: {
        description: 'Community Center Gym',
        coordinates: { latitude: 37.7649, longitude: -122.4294 },
      },
      meetingTimes: [
        {
          dayOfWeek: 2, // Tuesday
          startTime: '19:00',
          duration: 90,
          isRegular: true,
        },
        {
          dayOfWeek: 4, // Thursday
          startTime: '19:00',
          duration: 90,
          isRegular: true,
        },
      ],
      members: [
        {
          userId: 'user-789',
          username: 'hoopstar',
          joinedAt: new Date('2024-02-01'),
          role: 'creator',
          status: 'active',
        },
      ],
      memberCount: 8,
      isPublic: true,
      requiresApproval: true,
      createdBy: 'user-789',
      createdAt: new Date('2024-02-01'),
      lastActive: new Date(),
      distance: 1.8,
    },
  ];

  async getNearbyClubs(
    userLocation?: UserLocation,
    filter?: ClubFilter
  ): Promise<SportClub[]> {
    analytics.track('nearby_clubs_searched', {
      location_provided: !!userLocation,
      filter_applied: !!filter,
      total_clubs_available: this.mockClubs.length,
      search_radius: filter?.maxDistance || null,
    });

    let filteredClubs = [...this.mockClubs];

    // Apply sport type filter
    if (filter?.sportTypes && filter.sportTypes.length > 0) {
      filteredClubs = filteredClubs.filter(club =>
        filter.sportTypes!.includes(club.sportType)
      );
    }

    // Apply location filter
    if (userLocation) {
      filteredClubs = filteredClubs.filter(_club => {
        // For mock data, we'll simulate location filtering
        // In a real app, you'd filter by actual geographic criteria
        return true; // Show all clubs for demo
      });
    }

    // Apply distance filter (mock implementation)
    if (filter?.maxDistance && userLocation?.coordinates) {
      filteredClubs = filteredClubs.filter(club => {
        if (!club.location.coordinates) return true;
        const distance = this.calculateDistance(
          userLocation.coordinates!,
          club.location.coordinates
        );
        return distance <= filter.maxDistance!;
      });
    }

    // Apply public/private filter
    if (filter?.isPublic !== undefined) {
      filteredClubs = filteredClubs.filter(
        club => club.isPublic === filter.isPublic
      );
    }

    // Apply search query filter
    if (filter?.searchQuery) {
      const query = filter.searchQuery.toLowerCase();
      filteredClubs = filteredClubs.filter(
        club =>
          club.name.toLowerCase().includes(query) ||
          club.description.toLowerCase().includes(query)
      );
    }

    analytics.track('nearby_clubs_searched', {
      results_count: filteredClubs.length,
      sport_types_count: filter?.sportTypes?.length || 0,
      max_distance: filter?.maxDistance,
      is_public: filter?.isPublic,
      has_search_query: !!filter?.searchQuery,
    });

    return filteredClubs;
  }

  async getMyClubs(userId: string): Promise<SportClub[]> {
    // Return clubs where user is a member
    return this.mockClubs.filter(
      club =>
        club.members.some(member => member.userId === userId) ||
        club.createdBy === userId
    );
  }

  async getClubById(clubId: string): Promise<SportClub | null> {
    return this.mockClubs.find(club => club.id === clubId) || null;
  }

  async createClub(
    clubData: CreateClubRequest,
    creatorId: string
  ): Promise<SportClub> {
    const newClub: SportClub = {
      id: Date.now().toString(),
      ...clubData,
      members: [
        {
          userId: creatorId,
          username: `user${creatorId}`,
          joinedAt: new Date(),
          role: 'creator',
          status: 'active',
        },
      ],
      memberCount: 1,
      createdBy: creatorId,
      createdAt: new Date(),
      lastActive: new Date(),
    };

    this.mockClubs.push(newClub);
    return newClub;
  }

  async updateClub(
    clubId: string,
    updates: Partial<CreateClubRequest>
  ): Promise<SportClub> {
    const clubIndex = this.mockClubs.findIndex(club => club.id === clubId);
    if (clubIndex === -1) {
      throw new Error('Club not found');
    }

    this.mockClubs[clubIndex] = {
      ...this.mockClubs[clubIndex],
      ...updates,
      lastActive: new Date(),
    };

    return this.mockClubs[clubIndex];
  }

  async deleteClub(clubId: string, userId: string): Promise<boolean> {
    const clubIndex = this.mockClubs.findIndex(club => club.id === clubId);
    if (clubIndex === -1) return false;

    const club = this.mockClubs[clubIndex];
    if (club.createdBy !== userId) return false;

    this.mockClubs.splice(clubIndex, 1);
    return true;
  }

  async joinClub(request: JoinClubRequest, userId: string): Promise<boolean> {
    const club = await this.getClubById(request.clubId);
    if (!club) return false;

    // Check if already a member
    if (club.members.some(member => member.userId === userId)) return true;

    // Add new member
    const newMember: ClubMember = {
      userId,
      username: `user${userId}`,
      joinedAt: new Date(),
      role: 'member',
      status: club.requiresApproval ? 'pending' : 'active',
    };

    club.members.push(newMember);
    if (newMember.status === 'active') {
      club.memberCount += 1;
    }
    club.lastActive = new Date();

    return true;
  }

  async leaveClub(clubId: string, userId: string): Promise<boolean> {
    const club = await this.getClubById(clubId);
    if (!club) return false;

    const memberIndex = club.members.findIndex(
      member => member.userId === userId
    );
    if (memberIndex === -1) return false;

    const member = club.members[memberIndex];
    club.members.splice(memberIndex, 1);

    if (member.status === 'active') {
      club.memberCount -= 1;
    }
    club.lastActive = new Date();

    return true;
  }

  async approveMember(
    clubId: string,
    userId: string,
    adminId: string
  ): Promise<boolean> {
    const club = await this.getClubById(clubId);
    if (!club) return false;

    // Check if admin has permission
    if (
      club.createdBy !== adminId &&
      !club.members.some(m => m.userId === adminId && m.role === 'admin')
    ) {
      return false;
    }

    // Find pending member
    const memberIndex = club.members.findIndex(
      member => member.userId === userId && member.status === 'pending'
    );
    if (memberIndex === -1) return false;

    // Approve the member
    club.members[memberIndex].status = 'active';
    club.memberCount += 1;
    club.lastActive = new Date();

    return true;
  }

  async getUserPreferences(userId: string): Promise<SportPreferences> {
    // Mock implementation
    return {
      userId,
      preferredSports: ['basketball', 'volleyball'],
      maxDistance: 10,
      preferredTimes: {
        earliestStart: '05:00',
        latestStart: '08:00',
      },
      notificationsEnabled: true,
      weekdaysOnly: false,
    };
  }

  async updateUserPreferences(preferences: SportPreferences): Promise<boolean> {
    analytics.track('sport_preferences_updated', {
      preferred_sports: preferences.preferredSports.join(','),
      max_distance: preferences.maxDistance,
      notifications_enabled: preferences.notificationsEnabled,
      weekdays_only: preferences.weekdaysOnly,
    });
    return true;
  }

  async getCurrentLocation(): Promise<LocationPermission> {
    // Mock implementation
    return {
      granted: true,
      accuracy: 'high',
      coordinates: {
        latitude: 37.7749,
        longitude: -122.4194,
      },
    };
  }

  calculateDistance(point1: Coordinates, point2: Coordinates): number {
    // Haversine formula to calculate distance between two coordinates
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRadians(point2.latitude - point1.latitude);
    const dLon = this.toRadians(point2.longitude - point1.longitude);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(point1.latitude)) *
        Math.cos(this.toRadians(point2.latitude)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in kilometers
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  getSportTypeInfo(): SportTypeInfo[] {
    return [
      {
        id: 'running',
        name: 'Running',
        icon: 'walk',
        description: 'Running groups and communities',
        typicalDuration: 60,
        groupSizeRange: [5, 20],
      },
      {
        id: 'cycling',
        name: 'Cycling',
        icon: 'bicycle',
        description: 'Cycling clubs and bike tours',
        typicalDuration: 90,
        groupSizeRange: [8, 25],
      },
      {
        id: 'tennis',
        name: 'Tennis',
        icon: 'tennisball',
        description: 'Tennis courts and partners',
        typicalDuration: 90,
        groupSizeRange: [2, 8],
      },
      {
        id: 'basketball',
        name: 'Basketball',
        icon: 'basketball',
        description: 'Basketball leagues and pickup games',
        typicalDuration: 90,
        groupSizeRange: [6, 12],
      },
      {
        id: 'volleyball',
        name: 'Volleyball',
        icon: 'american-football',
        description: 'Beach and indoor volleyball',
        typicalDuration: 120,
        groupSizeRange: [8, 16],
      },
      {
        id: 'swimming',
        name: 'Swimming',
        icon: 'water',
        description: 'Swimming groups and training',
        typicalDuration: 60,
        groupSizeRange: [5, 15],
      },
      {
        id: 'hiking',
        name: 'Hiking',
        icon: 'trail-sign',
        description: 'Hiking trails and adventures',
        typicalDuration: 180,
        groupSizeRange: [6, 20],
      },
      {
        id: 'yoga',
        name: 'Yoga',
        icon: 'leaf',
        description: 'Yoga classes and meditation',
        typicalDuration: 75,
        groupSizeRange: [8, 25],
      },
      {
        id: 'soccer',
        name: 'Soccer',
        icon: 'football',
        description: 'Soccer teams and leagues',
        typicalDuration: 90,
        groupSizeRange: [10, 22],
      },
      {
        id: 'badminton',
        name: 'Badminton',
        icon: 'tennisball',
        description: 'Badminton courts and clubs',
        typicalDuration: 60,
        groupSizeRange: [2, 8],
      },
      {
        id: 'table_tennis',
        name: 'Table Tennis',
        icon: 'tennisball',
        description: 'Ping pong tournaments and clubs',
        typicalDuration: 60,
        groupSizeRange: [2, 8],
      },
      {
        id: 'other',
        name: 'Other Sports',
        icon: 'fitness',
        description: 'Fitness and various activities',
        typicalDuration: 60,
        groupSizeRange: [5, 20],
      },
    ];
  }

  async getRecommendedClubs(userId: string): Promise<SportClub[]> {
    const userPreferences = await this.getUserPreferences(userId);
    return this.mockClubs.filter(club =>
      userPreferences.preferredSports.includes(club.sportType)
    );
  }
}

// Export singleton instance
export const sportController = new SportController();
