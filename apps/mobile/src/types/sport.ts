// Sport Screen Types and Interfaces

export type SportType =
  | 'running'
  | 'cycling'
  | 'tennis'
  | 'basketball'
  | 'volleyball'
  | 'swimming'
  | 'fitness'
  | 'hiking'
  | 'yoga'
  | 'soccer'
  | 'badminton'
  | 'table_tennis'
  | 'other';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Location {
  description: string; // "Central Park Entrance"
  coordinates?: Coordinates;
}

export interface MeetingTime {
  dayOfWeek: number; // 0-6 (Sunday-Saturday)
  startTime: string; // "06:00"
  duration: number; // minutes
  isRegular: boolean;
}

export interface ClubMember {
  userId: string;
  username: string;
  avatar?: string;
  joinedAt: Date;
  role: 'creator' | 'admin' | 'member';
  status: 'active' | 'pending' | 'inactive';
  lastSeen?: Date;
}

export interface SportClub {
  id: string;
  name: string;
  description: string;
  sportType: SportType;
  location: Location;
  meetingTimes: MeetingTime[];
  members: ClubMember[];
  memberCount: number;
  isPublic: boolean;
  requiresApproval: boolean;
  image?: string;
  createdBy: string;
  createdAt: Date;
  lastActive: Date;
  // Calculated fields
  distance?: number; // km from user
  nextMeeting?: {
    date: Date;
    timeSlot: MeetingTime;
  };
}

export interface CreateClubRequest {
  name: string;
  description: string;
  locationDescription: string;
  sportType: SportType;
  location: Location;
  meetingTimes: MeetingTime[];
  isPublic: boolean;
  requiresApproval: boolean;
  maxMembers?: number;
  image?: string;
}

export interface JoinClubRequest {
  clubId: string;
  message?: string; // Optional message for clubs requiring approval
}

export interface SportPreferences {
  userId: string;
  preferredSports: SportType[];
  maxDistance: number; // km
  preferredTimes: {
    earliestStart: string; // "05:00"
    latestStart: string; // "08:00"
  };
  notificationsEnabled: boolean;
  weekdaysOnly: boolean;
}

export interface ClubFilter {
  sportTypes?: SportType[];
  maxDistance?: number;
  availableNow?: boolean; // Has meetings today/tomorrow
  hasSpace?: boolean; // Not full
  isPublic?: boolean;
  searchQuery?: string;
  country?: string;
  city?: string;
  ward?: string;
}

export interface UserLocation {
  country: string;
  city: string;
  ward?: string;
  displayName: string;
  coordinates?: Coordinates;
}

export interface LocationPermission {
  granted: boolean;
  accuracy: 'high' | 'low' | 'none';
  coordinates?: Coordinates;
}

// Sport type display information
export interface SportTypeInfo {
  id: SportType;
  name: string;
  icon: string; // Ionicons name
  description: string;
  typicalDuration: number; // minutes
  groupSizeRange: [number, number]; // [min, max] members
}

// Mock data interfaces
export interface MockDataConfig {
  clubCount: number;
  radiusKm: number;
  centerCoordinates: Coordinates;
  sportDistribution: Partial<Record<SportType, number>>; // percentage weights
}

export interface SportControllerInterface {
  // Club discovery
  getNearbyClubs(
    userLocation?: UserLocation,
    filter?: ClubFilter
  ): Promise<SportClub[]>;
  getMyClubs(userId: string): Promise<SportClub[]>;
  getClubById(clubId: string): Promise<SportClub | null>;

  // Club management
  createClub(
    clubData: CreateClubRequest,
    creatorId: string
  ): Promise<SportClub>;
  updateClub(
    clubId: string,
    updates: Partial<CreateClubRequest>
  ): Promise<SportClub>;
  deleteClub(clubId: string, userId: string): Promise<boolean>;

  // Membership
  joinClub(request: JoinClubRequest, userId: string): Promise<boolean>;
  leaveClub(clubId: string, userId: string): Promise<boolean>;
  approveMember(
    clubId: string,
    userId: string,
    adminId: string
  ): Promise<boolean>;

  // Preferences
  getUserPreferences(userId: string): Promise<SportPreferences>;
  updateUserPreferences(preferences: SportPreferences): Promise<boolean>;

  // Location
  getCurrentLocation(): Promise<LocationPermission>;
  calculateDistance(point1: Coordinates, point2: Coordinates): number;

  // Utilities
  getSportTypeInfo(): SportTypeInfo[];
  getRecommendedClubs(userId: string): Promise<SportClub[]>;
}
