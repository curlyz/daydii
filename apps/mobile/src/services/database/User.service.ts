import { getDb } from '../../db/database';
import { users, type User, type NewUser } from '../../db/schema';
import { generateId } from '../../utils/idGenerator';
import { eq } from 'drizzle-orm';

export class UserService {
  /**
   * Create or get demo user for development
   */
  static async getOrCreateDemoUser(): Promise<User> {
    const db = getDb();
    const demoUserId = 'demo-user-1';

    // Try to get existing demo user
    const existingUser = await db
      .select()
      .from(users)
      .where(eq(users.id, demoUserId))
      .get();

    if (existingUser) {
      return existingUser;
    }

    // Create demo user
    const newDemoUser: NewUser = {
      id: demoUserId,
      name: 'Demo User',
      email: 'demo@wakeup.app',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      preferences: {
        theme: 'dark',
        soundEnabled: true,
        vibrationEnabled: true,
        defaultAlarmSound: 'gentle-morning.mp3',
        wakeUpTimeGoal: '08:00',
      },
    };

    await db.insert(users).values(newDemoUser);

    const createdUser = await db
      .select()
      .from(users)
      .where(eq(users.id, demoUserId))
      .get();

    if (!createdUser) {
      throw new Error('Failed to create demo user');
    }

    return createdUser;
  }

  /**
   * Get user by ID
   */
  static async getUserById(userId: string): Promise<User | null> {
    const db = getDb();

    const user = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .get();

    return user || null;
  }

  /**
   * Create a new user
   */
  static async createUser(
    userData: Omit<NewUser, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<User> {
    const db = getDb();

    const newUser: NewUser = {
      id: generateId('user'),
      ...userData,
      timezone:
        userData.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
      preferences: userData.preferences || {
        theme: 'dark',
        soundEnabled: true,
        vibrationEnabled: true,
        defaultAlarmSound: 'gentle-morning.mp3',
      },
    };

    await db.insert(users).values(newUser);

    const createdUser = await db
      .select()
      .from(users)
      .where(eq(users.id, newUser.id!))
      .get();

    if (!createdUser) {
      throw new Error('Failed to create user');
    }

    return createdUser;
  }
}
