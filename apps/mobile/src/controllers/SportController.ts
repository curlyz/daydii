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
  SportType,
} from '../types/sport';

class SportController implements SportControllerInterface {
  private mockClubs: SportClub[] = [
    {
      id: '1',
      name: 'Fitness First Basketball',
      description: 'Weekly basketball games for all skill levels',
      sport: 'basketball' as SportType,
      location: {
        latitude: 37.7749,
        longitude: -122.4194,
        address: '123 Sport St, San Francisco, CA',
      },
      memberCount: 24,
      maxMembers: 30,
      skillLevel: 'intermediate',
      meetingTimes: ['Monday 7:00 PM', 'Wednesday 7:00 PM'],
      isPublic: true,
      requirements: [],
      tags: ['competitive', 'weekly'],
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
      adminIds: ['admin1'],
      memberIds: ['member1', 'member2'],
      pendingMemberIds: [],
    },
    {
      id: '2',
      name: 'Volleyball Vibes',
      description: 'Beach volleyball every weekend',
      sport: 'volleyball' as SportType,
      location: {
        latitude: 37.7849,
        longitude: -122.4094,
        address: '456 Beach Ave, San Francisco, CA',
      },
      memberCount: 18,
      maxMembers: 25,
      skillLevel: 'beginner',
      meetingTimes: ['Saturday 10:00 AM', 'Sunday 2:00 PM'],
      isPublic: true,
      requirements: [],
      tags: ['beach', 'weekend'],
      createdAt: new Date('2024-01-15'),
      updatedAt: new Date('2024-01-15'),
      adminIds: ['admin2'],
      memberIds: ['member3', 'member4'],
      pendingMemberIds: [],
    },
    // Add more mock clubs as needed...
  ];

  async getNearbyClubs(
    userLocation?: Coordinates,
    filter?: ClubFilter
  ): Promise<SportClub[]> {
    console.log('SportController getNearbyClubs:', {
      filter,
      totalMockClubs: this.mockClubs.length,
      userLocation,
    });

    let filteredClubs = [...this.mockClubs];

    // Apply sport filter
    if (filter?.sport) {
      filteredClubs = filteredClubs.filter(club => club.sport === filter.sport);
    }

    // Apply skill level filter
    if (filter?.skillLevel) {
      filteredClubs = filteredClubs.filter(
        club => club.skillLevel === filter.skillLevel
      );
    }

    // Apply distance filter (mock implementation)
    if (filter?.maxDistance && userLocation) {
      filteredClubs = filteredClubs.filter(club => {
        const distance = this.calculateDistance(userLocation, club.location);
        return distance <= filter.maxDistance!;
      });
    }

    // Return club names for logging
    const clubNames = filteredClubs.map(club => club.name);
    console.log('SportController returning:', {
      clubNames,
      filteredClubsCount: filteredClubs.length,
    });

    return filteredClubs;
  }

  async getMyClubs(userId: string): Promise<SportClub[]> {
    // Return clubs where user is a member
    return this.mockClubs.filter(
      club =>
        club.memberIds.includes(userId) || club.adminIds.includes(userId)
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
      memberCount: 1,
      adminIds: [creatorId],
      memberIds: [creatorId],
      pendingMemberIds: [],
      createdAt: new Date(),
      updatedAt: new Date(),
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
      updatedAt: new Date(),
    };

    return this.mockClubs[clubIndex];
  }

  async deleteClub(clubId: string, userId: string): Promise<boolean> {
    const clubIndex = this.mockClubs.findIndex(club => club.id === clubId);
    if (clubIndex === -1) return false;

    const club = this.mockClubs[clubIndex];
    if (!club.adminIds.includes(userId)) return false;

    this.mockClubs.splice(clubIndex, 1);
    return true;
  }

  async joinClub(request: JoinClubRequest, userId: string): Promise<boolean> {
    const club = await this.getClubById(request.clubId);
    if (!club) return false;

    if (club.memberIds.includes(userId)) return true; // Already a member

    if (club.memberCount >= club.maxMembers) return false; // Club is full

    club.memberIds.push(userId);
    club.memberCount += 1;
    club.updatedAt = new Date();

    return true;
  }

  async leaveClub(clubId: string, userId: string): Promise<boolean> {
    const club = await this.getClubById(clubId);
    if (!club) return false;

    const memberIndex = club.memberIds.indexOf(userId);
    if (memberIndex === -1) return false;

    club.memberIds.splice(memberIndex, 1);
    club.memberCount -= 1;
    club.updatedAt = new Date();

    return true;
  }

  async approveMember(
    clubId: string,
    userId: string,
    adminId: string
  ): Promise<boolean> {
    const club = await this.getClubById(clubId);
    if (!club) return false;

    if (!club.adminIds.includes(adminId)) return false;

    const pendingIndex = club.pendingMemberIds.indexOf(userId);
    if (pendingIndex === -1) return false;

    club.pendingMemberIds.splice(pendingIndex, 1);
    club.memberIds.push(userId);
    club.memberCount += 1;
    club.updatedAt = new Date();

    return true;
  }

  async getUserPreferences(userId: string): Promise<SportPreferences> {
    // Mock implementation
    return {
      userId,
      preferredSports: ['basketball', 'volleyball'],
      skillLevels: { basketball: 'intermediate', volleyball: 'beginner' },
      maxTravelDistance: 10,
      preferredTimes: ['evening'],
      notifications: {
        newClubs: true,
        clubUpdates: true,
        memberRequests: true,
      },
      privacy: {
        showProfile: true,
        showActivity: false,
      },
      sportDistribution: {
        basketball: 60,
        volleyball: 40,
      },
    };
  }

  async updateUserPreferences(
    preferences: SportPreferences
  ): Promise<boolean> {
    // Mock implementation - in real app would update database
    console.log('Updating user preferences:', preferences);
    return true;
  }

  async getCurrentLocation(): Promise<LocationPermission> {
    // Mock implementation
    return {
      status: 'granted',
      location: {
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
}

// Export singleton instance
export const sportController = new SportController();