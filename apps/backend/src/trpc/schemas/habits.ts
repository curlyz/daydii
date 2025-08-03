/**
 * Zod validation schemas for Habit Tracking tRPC procedures
 *
 * Type-safe validation for all habit-related operations
 */

import { z } from 'zod';

// Basic schemas
export const habitIdSchema = z.object({
  habitId: z.string().uuid('Invalid habit ID format'),
});

export const completionIdSchema = z.object({
  id: z.string().uuid('Invalid completion ID format'),
});

export const paginationSchema = z.object({
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(20),
});

// Habit CRUD schemas
export const createHabitSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  category: z
    .enum(['health', 'productivity', 'mindfulness', 'custom'])
    .default('custom'),
  difficulty: z
    .enum(['beginner', 'intermediate', 'advanced'])
    .default('beginner'),
  icon: z.string().optional(),
  color: z
    .string()
    .regex(/^#[0-9A-F]{6}$/i, 'Invalid color format')
    .default('#6366F1'),
  targetFrequency: z.enum(['daily', 'weekly', 'custom']).default('daily'),
  targetCount: z.number().min(1).max(100).default(1),
  reminders: z
    .object({
      enabled: z.boolean().default(false),
      times: z
        .array(z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/))
        .default([]),
    })
    .default({ enabled: false, times: [] }),
});

export const updateHabitSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  category: z
    .enum(['health', 'productivity', 'mindfulness', 'custom'])
    .optional(),
  icon: z.string().optional(),
  color: z
    .string()
    .regex(/^#[0-9A-F]{6}$/i, 'Invalid color format')
    .optional(),
  targetFrequency: z.enum(['daily', 'weekly', 'custom']).optional(),
  targetCount: z.number().min(1).max(100).optional(),
  isActive: z.boolean().optional(),
  reminders: z
    .object({
      enabled: z.boolean(),
      times: z.array(z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)),
    })
    .optional(),
});

// Completion schemas
export const completeHabitSchema = z.object({
  habitId: z.string().uuid(),
  count: z.number().min(1).default(1),
  notes: z.string().max(500).optional(),
  // Note: mood field removed - not in HabitCompletion schema
  completedAt: z.date().optional(),
});

export const skipHabitSchema = z.object({
  habitId: z.string().uuid(),
  reason: z.string().max(200).optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export const pauseHabitSchema = z.object({
  habitId: z.string().uuid(),
  reason: z.string().max(200).optional(),
  resumeDate: z.date().optional(),
});

export const resumeHabitSchema = z.object({
  habitId: z.string().uuid(),
});

// Filter and query schemas
export const habitFiltersSchema = z.object({
  category: z
    .enum(['health', 'productivity', 'mindfulness', 'custom'])
    .optional(),
  isActive: z.boolean().optional(),
  hasActiveStreak: z.boolean().optional(),
  search: z.string().max(100).optional(),
  limit: z.number().min(1).max(100).default(20),
  offset: z.number().min(0).default(0),
  sortBy: z.enum(['name', 'created', 'streak', 'category']).default('created'),
});

export const habitCompletionFiltersSchema = z.object({
  habitId: z.string().uuid().optional(),
  startDate: z.date().optional(),
  endDate: z.date().optional(),
  // Note: mood field removed - not in HabitCompletion schema
});

// Analytics schemas
export const habitAnalyticsFiltersSchema = z.object({
  habitId: z.string().uuid(),
  period: z.enum(['week', 'month', 'quarter', 'year']).default('month'),
  startDate: z.date().optional(),
  endDate: z.date().optional(),
});

// Bulk operations schemas
export const bulkUpdateHabitsSchema = z.object({
  habitIds: z.array(z.string().uuid()).min(1),
  updates: z.object({
    isActive: z.boolean().optional(),
    category: z
      .enum(['health', 'productivity', 'mindfulness', 'custom'])
      .optional(),
    reminders: z
      .object({
        enabled: z.boolean(),
        times: z.array(z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)),
      })
      .optional(),
  }),
  reason: z.string().max(200).optional(),
});

// Template schemas
export const templateFiltersSchema = z.object({
  category: z
    .enum(['health', 'productivity', 'mindfulness', 'custom'])
    .optional(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  popular: z.boolean().optional(),
});

// Additional schemas for comprehensive coverage
export const overallAnalyticsFiltersSchema = z.object({
  timeRange: z.enum(['week', 'month', 'quarter', 'year']).default('month'),
  includeInactive: z.boolean().default(false),
  includePredictions: z.boolean().default(true),
});

// Export all schemas for easy importing
export const habitSchemas = {
  habitIdSchema,
  completionIdSchema,
  paginationSchema,
  createHabitSchema,
  updateHabitSchema,
  completeHabitSchema,
  skipHabitSchema,
  pauseHabitSchema,
  resumeHabitSchema,
  habitFiltersSchema,
  habitCompletionFiltersSchema,
  habitAnalyticsFiltersSchema,
  overallAnalyticsFiltersSchema,
  bulkUpdateHabitsSchema,
  templateFiltersSchema,
} as const;
