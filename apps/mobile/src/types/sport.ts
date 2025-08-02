// Sport Screen Types and Interfaces

export type SportType =
  | 'running'
  | 'cycling'
  | 'tennis'
  | 'basketball'
  | 'volleyball'
  | 'swimming'
  | 'hiking'
  | 'yoga'
  | 'soccer'
  | 'badminton'
  | 'table_tennis'
  | 'other';

// Privacy-focused location system - no GPS coordinates
export interface UserLocation {
  country: string;
  city: string; 
  ward: string; // District/ward/neighborhood
  displayName: string; // "Ward 1, Ho Chi Minh City, Vietnam"
}

export interface Location {
  description: string; // "Central Park Entrance"
  userLocation: UserLocation;
  distance?: number; // Calculated relative distance from user's location
}

export interface LocationOption {
  id: string;
  name: string;
  parentId?: string; // For hierarchical structure
  type: 'country' | 'city' | 'province' | 'ward';
  searchTerms?: string[]; // Additional search terms for fuzzy matching
}

// Legacy coordinates interface - will be phased out
export interface Coordinates {
  latitude: number;
  longitude: number;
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
  sportType: SportType;
  location: Location;
  meetingTimes: MeetingTime[];
  isPublic: boolean;
  requiresApproval: boolean;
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
  // Location-based filters
  country?: string;
  city?: string;
  ward?: string;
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

export interface LocationServiceInterface {
  // Location selection
  getCountries(): Promise<LocationOption[]>;
  getCities(countryId: string): Promise<LocationOption[]>;
  getWards(cityId: string): Promise<LocationOption[]>;
  
  // User location management
  getUserLocation(userId: string): Promise<UserLocation | null>;
  setUserLocation(userId: string, location: UserLocation): Promise<boolean>;
  
  // Distance calculation (relative, not GPS-based)
  calculateRelativeDistance(
    location1: UserLocation, 
    location2: UserLocation
  ): number;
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

  // Utilities
  getSportTypeInfo(): SportTypeInfo[];
  getRecommendedClubs(userId: string): Promise<SportClub[]>;
}
