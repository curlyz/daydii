/**
 * Wellness App Events - Simple and Focused
 * No TypeScript gymnastics, just what matters
 */

// Sleep tracking events
export const SLEEP_EVENTS = {
  SESSION_STARTED: 'sleep_session_started',
  SESSION_COMPLETED: 'sleep_session_completed',
  GOAL_SET: 'sleep_goal_set',
  STREAK_ACHIEVED: 'sleep_streak_achieved',
} as const;

// Focus session events
export const FOCUS_EVENTS = {
  SESSION_STARTED: 'focus_session_started',
  SESSION_COMPLETED: 'focus_session_completed',
  SESSION_PAUSED: 'focus_session_paused',
} as const;

// Habit tracking events
export const HABIT_EVENTS = {
  CREATED: 'habit_created',
  COMPLETED: 'habit_completed',
  STREAK_ACHIEVED: 'habit_streak_achieved',
  STREAK_BROKEN: 'habit_streak_broken',
} as const;

// Sport/fitness events
export const SPORT_EVENTS = {
  WORKOUT_STARTED: 'workout_started',
  WORKOUT_COMPLETED: 'workout_completed',
  CLUBS_SEARCHED: 'nearby_clubs_searched',
  PREFERENCES_UPDATED: 'sport_preferences_updated',
} as const;

// Navigation events
export const NAVIGATION_EVENTS = {
  SCREEN_VIEWED: 'screen_viewed',
  SWIPE_NAVIGATION: 'swipe_navigation',
  GLASS_COMPONENT_INTERACTED: 'glass_component_interacted',
} as const;

// Audio events
export const AUDIO_EVENTS = {
  BACKGROUND_STARTED: 'background_audio_started',
  BACKGROUND_STOPPED: 'background_audio_stopped',
} as const;

// System events
export const SYSTEM_EVENTS = {
  APP_STARTED: 'app_started',
  APP_ERROR: 'app_error',
  PERFORMANCE_ISSUE: 'performance_issue',
  APP_BACKGROUNDED: 'app_backgrounded',
} as const;

// Common event properties - keep it simple
export interface BaseEventProperties {
  screen?: string;
  user_id?: string;
  session_id?: string;
  timestamp?: string;
  platform?: string;
}

// Sleep-specific properties
export interface SleepEventProperties extends BaseEventProperties {
  duration?: number;
  quality_score?: number;
  wake_method?: 'natural' | 'smart_alarm' | 'manual';
  sleep_efficiency?: number;
  interruptions?: number;
}

// Habit-specific properties
export interface HabitEventProperties extends BaseEventProperties {
  habit_name?: string;
  category?: string;
  streak_length?: number;
  completion_time?: string;
}

// Sport-specific properties
export interface SportEventProperties extends BaseEventProperties {
  workout_type?: string;
  duration?: number;
  location_provided?: boolean;
  results_count?: number;
}

// Navigation properties
export interface NavigationEventProperties extends BaseEventProperties {
  from_screen?: string;
  to_screen?: string;
  component_type?: string;
  interaction_type?: string;
}

// That's it. No more type complexity bullshit.
export type EventProperties = Record<
  string,
  string | number | boolean | undefined | null
>;
