/**
 * Comprehensive Zod Validation Schemas for Sports Community tRPC Procedures
 *
 * Enterprise-grade type-safe validation for:
 * - Club management and discovery
 * - Event scheduling and registration
 * - Social interactions and discussions
 * - Achievement tracking and gamification
 * - Geospatial search and recommendations
 * - Real-time notifications and subscriptions
 */

import { z } from 'zod';

// ============================================================================
// CORE PRIMITIVE SCHEMAS
// ============================================================================

export const skillLevelSchema = z.enum([
  'beginner',
  'intermediate',
  'advanced',
]);
export const membershipTypeSchema = z.enum(['public', 'private']);
export const memberRoleSchema = z.enum(['member', 'moderator', 'admin']);
export const eventStatusSchema = z.enum([
  'upcoming',
  'ongoing',
  'completed',
  'cancelled',
]);
export const challengeTypeSchema = z.enum([
  'distance',
  'duration',
  'frequency',
  'consistency',
  'team',
  'skill',
]);
export const achievementCategorySchema = z.enum([
  'endurance',
  'strength',
  'skill',
  'participation',
  'social',
  'consistency',
  'challenge',
]);
export const postTypeSchema = z.enum([
  'general',
  'question',
  'announcement',
  'event',
  'achievement',
  'tip',
]);
export const leaderboardTypeSchema = z.enum(['global', 'club', 'local']);
export const timeframeSchema = z.enum(['week', 'month', 'year', 'all-time']);

// Day of week validation
export const dayOfWeekSchema = z.enum([
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
]);

// Time validation (HH:MM format)
export const timeSchema = z
  .string()
  .regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Invalid time format (HH:MM)');

// UUID validation with descriptive error
export const uuidSchema = z.string().uuid('Invalid UUID format');

// ============================================================================
// LOCATION AND GEOSPATIAL SCHEMAS
// ============================================================================

export const coordinatesSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export const locationSchema = z.object({
  country: z.string().min(2, 'Country must be at least 2 characters').max(50),
  city: z.string().min(2, 'City must be at least 2 characters').max(100),
  ward: z.string().min(2).max(100).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

export const nearbySearchSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  radiusKm: z.number().min(1).max(100).default(10),
  sportType: z.string().max(30).optional(),
  limit: z.number().int().min(1).max(50).default(20),
});

// ============================================================================
// CLUB MANAGEMENT SCHEMAS
// ============================================================================

export const clubSearchSchema = z.object({
  sportType: z.string().max(30).optional(),
  location: locationSchema.partial().optional(),
  skillLevel: skillLevelSchema.optional(),
  membershipType: membershipTypeSchema.optional(),
  maxMembers: z.number().int().min(1).max(10000).optional(),
  searchTerm: z.string().max(100).optional(),
  radiusKm: z.number().min(1).max(100).optional(),
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});

export const contactInfoSchema = z.object({
  email: z.string().email().optional(),
  phone: z.string().max(20).optional(),
  website: z.string().url().optional(),
  socialMedia: z.record(z.string(), z.string().url()).optional(),
});

export const meetingScheduleSchema = z.object({
  frequency: z.enum(['daily', 'weekly', 'biweekly', 'monthly', 'irregular']),
  days: z.array(dayOfWeekSchema).optional(),
  time: timeSchema.optional(),
  duration: z.number().int().min(30).max(480).optional(), // minutes
});

export const createClubSchema = z.object({
  name: z.string().min(3, 'Club name must be at least 3 characters').max(100),
  description: z.string().max(1000).optional(),
  sportType: z
    .string()
    .min(2, 'Sport type must be at least 2 characters')
    .max(30),
  locationDescription: z
    .string()
    .min(5, 'Location description must be at least 5 characters')
    .max(200),
  locationCountry: z.string().min(2).max(50),
  locationCity: z.string().min(2).max(100),
  locationWard: z.string().max(100).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  isPublic: z.boolean().default(true),
  requiresApproval: z.boolean().default(false),
  maxMembers: z
    .number()
    .int()
    .min(5, 'Club must allow at least 5 members')
    .max(10000)
    .optional(),
  clubRules: z.array(z.string().max(200)).max(20).optional(),
  contactInfo: contactInfoSchema.optional(),
  tags: z.array(z.string().max(30)).max(20).optional(),
  skillLevels: z.array(skillLevelSchema).optional(),
  ageGroups: z.array(z.string().max(20)).optional(),
  meetingSchedule: meetingScheduleSchema.optional(),
});

export const updateClubSchema = createClubSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export const joinClubSchema = z.object({
  introduction: z.string().max(500).optional(),
  skillLevel: skillLevelSchema.optional(),
  availability: z.array(dayOfWeekSchema).optional(),
  goals: z.array(z.string().max(100)).max(10).optional(),
  experience: z.string().max(300).optional(),
  emergencyContact: z
    .object({
      name: z.string().max(100),
      phone: z.string().max(20),
      relationship: z.string().max(50),
    })
    .optional(),
  medicalInfo: z.string().max(200).optional(),
});

export const updateMemberRoleSchema = z.object({
  role: memberRoleSchema,
  permissions: z.array(z.string()).optional(),
  reason: z.string().max(200).optional(),
});

// ============================================================================
// EVENT MANAGEMENT SCHEMAS
// ============================================================================

export const recurringPatternSchema = z.object({
  frequency: z.enum(['weekly', 'biweekly', 'monthly']),
  endDate: z.string().datetime().optional(),
  occurrences: z.number().int().min(1).max(52).optional(),
});

export const createEventSchema = z.object({
  title: z
    .string()
    .min(5, 'Event title must be at least 5 characters')
    .max(100),
  description: z.string().max(2000).optional(),
  eventType: z.string().min(2).max(50),
  startTime: z.string().datetime(),
  endTime: z.string().datetime().optional(),
  location: z
    .string()
    .min(5, 'Location must be at least 5 characters')
    .max(200),
  maxParticipants: z
    .number()
    .int()
    .min(2, 'Must allow at least 2 participants')
    .max(1000)
    .optional(),
  skillLevel: z
    .enum(['beginner', 'intermediate', 'advanced', 'all'])
    .optional(),
  equipmentNeeded: z.array(z.string().max(50)).max(20).optional(),
  cost: z.number().min(0).max(10000).optional(),
  registrationDeadline: z.string().datetime().optional(),
  isRecurring: z.boolean().default(false),
  recurringPattern: recurringPatternSchema.optional(),
  requiresApproval: z.boolean().default(false),
  isPublic: z.boolean().default(true),
  weatherDependent: z.boolean().default(false),
  tags: z.array(z.string().max(30)).max(10).optional(),
  safetyRequirements: z.array(z.string().max(100)).max(10).optional(),
});

export const updateEventSchema = createEventSchema.partial();

export const eventFiltersSchema = z.object({
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  eventType: z.string().max(50).optional(),
  skillLevel: skillLevelSchema.optional(),
  status: eventStatusSchema.default('upcoming'),
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});

export const eventRegistrationSchema = z.object({
  notes: z.string().max(500).optional(),
  emergencyContact: z.string().max(100).optional(),
  dietaryRestrictions: z.string().max(200).optional(),
});

// ============================================================================
// SOCIAL AND DISCUSSION SCHEMAS
// ============================================================================

export const createDiscussionSchema = z.object({
  title: z
    .string()
    .min(5, 'Discussion title must be at least 5 characters')
    .max(200),
  content: z
    .string()
    .min(10, 'Content must be at least 10 characters')
    .max(5000),
  postType: postTypeSchema,
  tags: z.array(z.string().max(30)).max(10).optional(),
  attachments: z.array(z.string().url()).max(5).optional(),
  mentions: z.array(uuidSchema).max(20).optional(),
  isPinned: z.boolean().default(false),
  allowComments: z.boolean().default(true),
  isAnonymous: z.boolean().default(false),
});

export const discussionFiltersSchema = z.object({
  postType: postTypeSchema.optional(),
  tags: z.string().optional(), // Comma-separated tags
  authorId: uuidSchema.optional(),
  sortBy: z.enum(['recent', 'popular', 'trending']).default('recent'),
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});

// ============================================================================
// ACHIEVEMENT AND GAMIFICATION SCHEMAS
// ============================================================================

export const activityDataSchema = z.object({
  duration: z.number().min(0).optional(), // minutes
  distance: z.number().min(0).optional(), // km
  calories: z.number().int().min(0).optional(),
  avgHeartRate: z.number().int().min(40).max(220).optional(),
  maxSpeed: z.number().min(0).optional(), // km/h
  elevation: z.number().optional(), // meters
});

export const logAchievementSchema = z.object({
  type: z
    .string()
    .min(2, 'Achievement type must be at least 2 characters')
    .max(50),
  category: achievementCategorySchema,
  value: z.number().min(0).optional(),
  unit: z.string().max(20).optional(),
  activityData: activityDataSchema.optional(),
  location: z.string().max(100).optional(),
  clubId: uuidSchema.optional(),
  eventId: uuidSchema.optional(),
  notes: z.string().max(500).optional(),
  photos: z.array(z.string().url()).max(10).optional(),
  isPublic: z.boolean().default(true),
  tags: z.array(z.string().max(30)).max(10).optional(),
});

export const achievementFiltersSchema = z.object({
  category: achievementCategorySchema.optional(),
  timeRange: z.number().int().min(1).optional(), // days
  limit: z.number().int().min(1).max(100).default(50),
  offset: z.number().int().min(0).default(0),
  includeAnalytics: z.boolean().default(true),
});

// ============================================================================
// CHALLENGE SYSTEM SCHEMAS
// ============================================================================

export const eligibilityCriteriaSchema = z.object({
  minLevel: skillLevelSchema.optional(),
  maxParticipants: z.number().int().min(1).max(10000).optional(),
  clubMembersOnly: z.boolean().default(false),
  ageMin: z.number().int().min(13).max(100).optional(),
  ageMax: z.number().int().min(13).max(100).optional(),
  requiredTags: z.array(z.string().max(30)).optional(),
});

export const challengePrizeSchema = z.object({
  rank: z.number().int().min(1),
  description: z.string().max(200),
  value: z.number().min(0).optional(),
});

export const createChallengeSchema = z.object({
  title: z
    .string()
    .min(5, 'Challenge title must be at least 5 characters')
    .max(100),
  description: z
    .string()
    .min(10, 'Description must be at least 10 characters')
    .max(2000),
  challengeType: challengeTypeSchema,
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  targetValue: z.number().min(0),
  targetUnit: z.string().max(20),
  points: z.number().int().min(1).max(10000),
  isPublic: z.boolean().default(true),
  eligibilityCriteria: eligibilityCriteriaSchema.optional(),
  clubId: uuidSchema.optional(),
  prizes: z.array(challengePrizeSchema).optional(),
  teamBased: z.boolean().default(false),
  maxTeamSize: z.number().int().min(2).max(20).optional(),
});

export const challengeFiltersSchema = z.object({
  challengeType: challengeTypeSchema.optional(),
  difficulty: z.enum(['easy', 'moderate', 'hard', 'extreme']).optional(),
  timeframe: z.enum(['week', 'month', 'quarter']).optional(),
  clubId: uuidSchema.optional(),
  isActive: z.boolean().default(true),
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});

// ============================================================================
// LEADERBOARD SCHEMAS
// ============================================================================

export const leaderboardFiltersSchema = z.object({
  type: leaderboardTypeSchema,
  sportType: z.string().max(30).optional(),
  clubId: uuidSchema.optional(),
  location: z.string().max(100).optional(),
  timeframe: timeframeSchema.default('month'),
  category: z
    .enum(['overall', 'endurance', 'strength', 'consistency', 'social'])
    .default('overall'),
  limit: z.number().int().min(1).max(100).default(50),
});

// ============================================================================
// PAGINATION AND COMMON SCHEMAS
// ============================================================================

export const paginationSchema = z.object({
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});

export const sortSchema = z.object({
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const dateRangeSchema = z.object({
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

// ============================================================================
// PARAMETER SCHEMAS FOR PROCEDURES
// ============================================================================

export const clubIdSchema = z.object({
  clubId: uuidSchema,
});

export const eventIdSchema = z.object({
  eventId: uuidSchema,
});

export const userIdSchema = z.object({
  userId: uuidSchema,
});

export const clubAndUserIdSchema = z.object({
  clubId: uuidSchema,
  userId: uuidSchema,
});

export const clubAndEventIdSchema = z.object({
  clubId: uuidSchema,
  eventId: uuidSchema,
});

export const achievementIdSchema = z.object({
  achievementId: uuidSchema,
});

export const challengeIdSchema = z.object({
  challengeId: uuidSchema,
});

export const discussionIdSchema = z.object({
  discussionId: uuidSchema,
});

// ============================================================================
// REAL-TIME SUBSCRIPTION SCHEMAS
// ============================================================================

export const subscriptionFiltersSchema = z.object({
  clubId: uuidSchema.optional(),
  eventId: uuidSchema.optional(),
  userId: uuidSchema.optional(),
  eventTypes: z.array(z.string()).optional(),
});

// ============================================================================
// EXPORT ALL SCHEMAS
// ============================================================================

export const sportsSchemas = {
  // Core primitives
  skillLevelSchema,
  membershipTypeSchema,
  memberRoleSchema,
  eventStatusSchema,
  challengeTypeSchema,
  achievementCategorySchema,
  postTypeSchema,
  leaderboardTypeSchema,
  timeframeSchema,
  dayOfWeekSchema,
  timeSchema,
  uuidSchema,

  // Location and geospatial
  coordinatesSchema,
  locationSchema,
  nearbySearchSchema,

  // Club management
  clubSearchSchema,
  contactInfoSchema,
  meetingScheduleSchema,
  createClubSchema,
  updateClubSchema,
  joinClubSchema,
  updateMemberRoleSchema,

  // Event management
  recurringPatternSchema,
  createEventSchema,
  updateEventSchema,
  eventFiltersSchema,
  eventRegistrationSchema,

  // Social and discussions
  createDiscussionSchema,
  discussionFiltersSchema,

  // Achievements and gamification
  activityDataSchema,
  logAchievementSchema,
  achievementFiltersSchema,

  // Challenge system
  eligibilityCriteriaSchema,
  challengePrizeSchema,
  createChallengeSchema,
  challengeFiltersSchema,

  // Leaderboards
  leaderboardFiltersSchema,

  // Common utilities
  paginationSchema,
  sortSchema,
  dateRangeSchema,

  // Parameter schemas
  clubIdSchema,
  eventIdSchema,
  userIdSchema,
  clubAndUserIdSchema,
  clubAndEventIdSchema,
  achievementIdSchema,
  challengeIdSchema,
  discussionIdSchema,

  // Real-time subscriptions
  subscriptionFiltersSchema,
} as const;

// Type exports for use in procedures
export type SkillLevel = z.infer<typeof skillLevelSchema>;
export type MembershipType = z.infer<typeof membershipTypeSchema>;
export type MemberRole = z.infer<typeof memberRoleSchema>;
export type EventStatus = z.infer<typeof eventStatusSchema>;
export type ChallengeType = z.infer<typeof challengeTypeSchema>;
export type AchievementCategory = z.infer<typeof achievementCategorySchema>;
export type PostType = z.infer<typeof postTypeSchema>;
export type LeaderboardType = z.infer<typeof leaderboardTypeSchema>;
export type Timeframe = z.infer<typeof timeframeSchema>;

export type CreateClubInput = z.infer<typeof createClubSchema>;
export type UpdateClubInput = z.infer<typeof updateClubSchema>;
export type JoinClubInput = z.infer<typeof joinClubSchema>;
export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type CreateDiscussionInput = z.infer<typeof createDiscussionSchema>;
export type LogAchievementInput = z.infer<typeof logAchievementSchema>;
export type CreateChallengeInput = z.infer<typeof createChallengeSchema>;
