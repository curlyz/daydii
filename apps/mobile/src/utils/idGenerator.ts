/**
 * Simple ID generator for database records
 * Uses timestamp + random suffix for uniqueness
 */

const ID_PREFIXES = {
  user: 'usr',
  sleepProfile: 'spr',
  smartAlarm: 'sal',
  alarm: 'alm',
  activity: 'act',
  participation: 'prt',
  habit: 'hab',
  habitCompletion: 'hcp',
  sleepSession: 'slp',
  notification: 'ntf',
  setting: 'set',
  syncStatus: 'syn',
  // New unified table types
  dailySleepRecord: 'dsr',
  sleepAnalytics: 'san',
  sleepStreak: 'sst',
  musicAsset: 'mas',
  storage_stats: 'sts', // For compatibility with service usage
} as const;

type IdType = keyof typeof ID_PREFIXES;

/**
 * Generate a unique ID with prefix
 */
export function generateId(type: IdType): string {
  const prefix = ID_PREFIXES[type];
  const timestamp = Date.now().toString(36); // Base36 for shorter string
  const random = Math.random().toString(36).substring(2, 8); // 6 random chars

  return `${prefix}_${timestamp}_${random}`;
}

/**
 * Generate a simple UUID-like string (not cryptographically secure)
 */
export function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Generate a short ID for local use (8 characters)
 */
export function generateShortId(): string {
  return Math.random().toString(36).substring(2, 10);
}

/**
 * Validate ID format
 */
export function isValidId(id: string, type?: IdType): boolean {
  if (!id || typeof id !== 'string') {
    return false;
  }

  if (type) {
    const prefix = ID_PREFIXES[type];
    return id.startsWith(`${prefix}_`);
  }

  // General format check: prefix_timestamp_random
  const parts = id.split('_');
  return parts.length === 3 && (parts[0]?.length || 0) >= 3;
}

/**
 * Extract timestamp from ID
 */
export function getIdTimestamp(id: string): Date | null {
  try {
    const parts = id.split('_');
    if (parts.length !== 3 || !parts[1]) {
      return null;
    }

    const timestamp = parseInt(parts[1], 36);
    return new Date(timestamp);
  } catch {
    return null;
  }
}

/**
 * Generate a date-based ID for records that need sorting by date
 */
export function generateDateId(type: IdType, date?: Date): string {
  const targetDate = date || new Date();
  const prefix = ID_PREFIXES[type];
  const dateStr = targetDate.toISOString().slice(0, 10).replace(/-/g, ''); // YYYYMMDD
  const timeStr = targetDate.getTime().toString(36);
  const random = Math.random().toString(36).substring(2, 6);

  return `${prefix}_${dateStr}_${timeStr}_${random}`;
}
