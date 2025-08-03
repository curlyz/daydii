/**
 * Database Type Converters - Handle Prisma ORM type handling
 *
 * Prisma returns decimal fields as Decimal objects, but our application logic expects numbers.
 * These converters ensure type safety and consistency.
 */

import { Decimal } from '@prisma/client/runtime/library';

/**
 * Convert database decimal/string/number to number, with fallback
 */
export function toNumber(
  value: string | number | Decimal | null | undefined,
  fallback = 0,
): number {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'number') return value;
  if (value instanceof Decimal) return value.toNumber();
  const parsed = parseFloat(value);
  return isNaN(parsed) ? fallback : parsed;
}

/**
 * Convert database decimal/string/number to number, preserving null/undefined
 */
export function toOptionalNumber(
  value: string | number | Decimal | null | undefined,
): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return value;
  if (value instanceof Decimal) return value.toNumber();
  const parsed = parseFloat(value);
  return isNaN(parsed) ? null : parsed;
}

/**
 * Safe date conversion from string/Date input
 */
export function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  try {
    const date = new Date(value);
    return isNaN(date.getTime()) ? null : date;
  } catch {
    return null;
  }
}

/**
 * Type definition for raw sleep session data from database
 */
interface RawSleepSessionData {
  duration?: string | number | Decimal | null;
  deepSleepPercentage?: string | number | Decimal | null;
  remSleepPercentage?: string | number | Decimal | null;
  sleepDebt?: string | number | Decimal | null;
  qualityScore?: string | number | Decimal | null;
  moodRating?: string | number | Decimal | null;
  energyLevel?: string | number | Decimal | null;
  [key: string]: unknown;
}

/**
 * Convert sleep session data for consistent typing
 */
export function convertSleepSessionData(session: RawSleepSessionData) {
  return {
    ...session,
    duration: toOptionalNumber(session.duration),
    deepSleepPercentage: toOptionalNumber(session.deepSleepPercentage),
    remSleepPercentage: toOptionalNumber(session.remSleepPercentage),
    sleepDebt: toOptionalNumber(session.sleepDebt),
    qualityScore: toOptionalNumber(session.qualityScore),
    moodRating: toOptionalNumber(session.moodRating),
    energyLevel: toOptionalNumber(session.energyLevel),
  };
}

/**
 * Type definition for raw sleep profile data from database
 */
interface RawSleepProfileData {
  targetSleepDuration?: string | number | Decimal | null;
  sleepDurationGoal?: string | number | Decimal | null;
  smartAlarmWindow?: string | number | Decimal | null;
  avgSleepOnset?: string | number | Decimal | null;
  sleepDebt?: string | number | Decimal | null;
  [key: string]: unknown;
}

/**
 * Convert sleep profile data for consistent typing
 */
export function convertSleepProfileData(profile: RawSleepProfileData) {
  return {
    ...profile,
    targetSleepDuration: toOptionalNumber(profile.targetSleepDuration),
    sleepDurationGoal: toOptionalNumber(profile.sleepDurationGoal),
    smartAlarmWindow: toNumber(profile.smartAlarmWindow, 30),
    avgSleepOnset: toOptionalNumber(profile.avgSleepOnset),
    sleepDebt: toOptionalNumber(profile.sleepDebt),
  };
}
