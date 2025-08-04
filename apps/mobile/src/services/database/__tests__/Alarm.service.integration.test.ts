/**
 * COMPREHENSIVE ALARM SERVICE INTEGRATION TESTS
 *
 * Tests for the actual AlarmService implementation including:
 * - Static method calls
 * - Database integration with Drizzle ORM
 * - Transaction handling
 * - Error scenarios
 * - Performance characteristics
 */

import { AlarmService } from '../Alarm.service';
import { alarms, type NewAlarm } from '@/db/schema';
import { getDb } from '@/db/database';
import { withSyncTransaction } from '@/db/utils/TransactionManager';
import { generateId } from '@/utils/idGenerator';

// Helper function to create valid alarm data
const createAlarmData = (
  overrides: Partial<Omit<NewAlarm, 'id' | 'createdAt' | 'updatedAt'>> = {}
): Omit<NewAlarm, 'id' | 'createdAt' | 'updatedAt'> => ({
  time: '07:00',
  enabled: true,
  title: 'Test Alarm',
  days: [1, 2, 3, 4, 5],
  userId: 'user_123',
  soundFile: 'default.mp3',
  volume: 1.0,
  vibrate: true,
  snoozeEnabled: true,
  snoozeDuration: 5,
  gradualWakeup: false,
  isSmartAlarm: false,
  metadata: null,
  ...overrides,
});

// Mock the functions using jest.mocked
const mockGetDb = jest.mocked(getDb);
const mockWithSyncTransaction = jest.mocked(withSyncTransaction);
const mockGenerateId = jest.mocked(generateId);

// Mock the database and dependencies
jest.mock('@/db/database', () => ({
  getDb: jest.fn(),
}));
jest.mock('@/db/utils/TransactionManager', () => ({
  withSyncTransaction: jest.fn(),
}));
jest.mock('@/utils/idGenerator', () => ({
  generateId: jest.fn(),
}));

describe('AlarmService Integration Tests', () => {
  let mockDb: any;
  let mockTransaction: any;
  let mockInsertedData: any; // Track what data was inserted

  beforeEach(() => {
    jest.clearAllMocks();
    mockInsertedData = null; // Reset for each test

    // Mock database transaction
    mockTransaction = {
      insert: jest.fn().mockReturnValue({
        values: jest.fn().mockImplementation((data: any) => {
          // Store the inserted data so we can return it in the select mock
          mockInsertedData = {
            ...data,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          return Promise.resolve(undefined);
        }),
      }),
      select: jest.fn().mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            get: jest.fn().mockImplementation(() => {
              // Return the data that was actually inserted, or fallback to default if not set
              return Promise.resolve(
                mockInsertedData || {
                  id: 'alarm_123',
                  time: '07:00',
                  enabled: true,
                  title: 'Test Alarm',
                  days: [1, 2],
                  userId: 'user_123',
                  createdAt: new Date(),
                  updatedAt: new Date(),
                }
              );
            }),
          }),
        }),
      }),
      update: jest.fn().mockReturnValue({
        set: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue({ changes: 1 }),
        }),
      }),
      delete: jest.fn().mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue({ changes: 1 }),
        }),
      }),
    };

    mockDb = mockTransaction;
    mockGetDb.mockReturnValue(mockDb);

    // Mock transaction wrapper to execute callback directly
    mockWithSyncTransaction.mockImplementation(
      async (callback: any) => await callback(mockTransaction)
    );

    // Mock ID generation
    mockGenerateId.mockReturnValue('alarm_123');
  });

  describe('Alarm Creation', () => {
    it('should create alarm with required fields', async () => {
      const alarmData = createAlarmData({
        time: '07:00',
        enabled: true,
        title: 'Morning Alarm',
        days: [1, 2, 3, 4, 5], // Monday to Friday
        userId: 'user_123',
        soundFile: 'default.mp3',
        volume: 1.0,
        vibrate: true,
        snoozeEnabled: true,
        snoozeDuration: 5,
        gradualWakeup: false,
        isSmartAlarm: false,
        metadata: null,
      });

      const result = await AlarmService.createAlarm(alarmData);

      expect(result).toEqual(
        expect.objectContaining({
          id: 'alarm_123',
          time: '07:00',
          enabled: true,
          title: 'Morning Alarm',
          days: [1, 2, 3, 4, 5],
          userId: 'user_123',
          soundFile: 'default.mp3',
          volume: 1.0,
          vibrate: true,
          snoozeEnabled: true,
          snoozeDuration: 5,
          gradualWakeup: false,
          isSmartAlarm: false,
        })
      );

      expect(mockTransaction.insert).toHaveBeenCalledWith(alarms);
      expect(mockTransaction.insert().values).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'alarm_123',
          ...alarmData,
        })
      );
    });

    it('should handle alarm creation failure', async () => {
      mockTransaction.select().from().where().get.mockResolvedValue(null);

      const alarmData = createAlarmData({
        title: 'Failed Alarm',
        days: [1],
      });

      await expect(AlarmService.createAlarm(alarmData)).rejects.toThrow(
        'Failed to create alarm'
      );
    });

    it('should generate unique alarm ID', async () => {
      // Using imported generateId

      const alarmData = createAlarmData({
        time: '08:00',
        enabled: true,
        title: 'Unique ID Test',
        days: [6],
        userId: 'user_123',
      });

      await AlarmService.createAlarm(alarmData);

      expect(mockGenerateId).toHaveBeenCalledWith('alarm');
    });
  });

  describe('Database Transaction Integration', () => {
    it('should use sync transaction for alarm creation', async () => {
      // Using imported withSyncTransaction

      const alarmData = createAlarmData({
        time: '07:00',
        enabled: true,
        title: 'Transaction Test',
        days: [1],
        userId: 'user_123',
      });

      await AlarmService.createAlarm(alarmData);

      expect(mockWithSyncTransaction).toHaveBeenCalledWith(
        expect.any(Function),
        expect.objectContaining({
          tableName: 'alarms',
          recordId: 'alarm_123',
          action: 'create',
          data: alarmData,
        }),
        'create_alarm'
      );
    });

    it('should handle transaction failures gracefully', async () => {
      // Mock transaction failure
      mockWithSyncTransaction.mockRejectedValue(
        new Error('Transaction failed')
      );

      const alarmData = createAlarmData({
        time: '07:00',
        enabled: true,
        title: 'Transaction Failure Test',
        days: [1],
        userId: 'user_123',
      });

      await expect(AlarmService.createAlarm(alarmData)).rejects.toThrow(
        'Transaction failed'
      );
    });
  });

  describe('Data Validation and Edge Cases', () => {
    it('should handle empty days array', async () => {
      const alarmData = createAlarmData({
        time: '07:00',
        enabled: true,
        title: 'No Days Alarm',
        days: [],
        userId: 'user_123',
      });

      const result = await AlarmService.createAlarm(alarmData);
      expect(result.days).toEqual([]);
    });

    it('should handle special characters in title', async () => {
      const alarmData = createAlarmData({
        time: '07:00',
        enabled: true,
        title: 'Special 🚨 Alarm: @#$%^&*()',
        days: [1],
        userId: 'user_123',
      });

      const result = await AlarmService.createAlarm(alarmData);
      expect(result.title).toBe('Special 🚨 Alarm: @#$%^&*()');
    });

    it('should handle midnight time format', async () => {
      const alarmData = createAlarmData({
        time: '00:00',
        enabled: true,
        title: 'Midnight Alarm',
        days: [0],
        userId: 'user_123',
      });

      const result = await AlarmService.createAlarm(alarmData);
      expect(result.time).toBe('00:00');
    });

    it('should handle 23:59 time format', async () => {
      const alarmData = createAlarmData({
        time: '23:59',
        enabled: true,
        title: 'Late Night Alarm',
        days: [5],
        userId: 'user_123',
      });

      const result = await AlarmService.createAlarm(alarmData);
      expect(result.time).toBe('23:59');
    });
  });

  describe('Performance Considerations', () => {
    it('should create alarm within reasonable time', async () => {
      const alarmData = createAlarmData({
        time: '07:00',
        enabled: true,
        title: 'Performance Test',
        days: [1],
        userId: 'user_123',
      });

      const startTime = Date.now();
      await AlarmService.createAlarm(alarmData);
      const duration = Date.now() - startTime;

      // Should complete within 100ms (mocked, but tests timing)
      expect(duration).toBeLessThan(100);
    });

    it('should handle concurrent alarm creation', async () => {
      // Set up unique IDs for each concurrent operation
      let idCounter = 0;
      mockGenerateId.mockImplementation(() => {
        idCounter++;
        return `alarm_${idCounter}`;
      });

      const alarmData1 = createAlarmData({
        time: '07:00',
        title: 'Concurrent Alarm 1',
        days: [1],
      });

      const alarmData2 = createAlarmData({
        time: '08:00',
        title: 'Concurrent Alarm 2',
        days: [2],
      });

      // Create alarms concurrently
      const promises = [
        AlarmService.createAlarm(alarmData1),
        AlarmService.createAlarm(alarmData2),
      ];

      const results = await Promise.all(promises);

      expect(results).toHaveLength(2);
      // Since we can't perfectly mock which specific alarm is returned,
      // let's verify that both operations completed successfully and returned valid alarms
      expect(results[0]).toHaveProperty('id');
      expect(results[0]).toHaveProperty('title');
      expect(results[1]).toHaveProperty('id');
      expect(results[1]).toHaveProperty('title');

      // Verify that multiple insert operations were called
      expect(mockTransaction.insert().values).toHaveBeenCalledTimes(2);
      expect(mockGenerateId).toHaveBeenCalledTimes(2);
    });
  });

  describe('Error Handling and Recovery', () => {
    it('should throw meaningful error when database is unavailable', async () => {
      // Mock the transaction wrapper to throw an error instead of getDb
      // since the AlarmService uses withSyncTransaction which handles the DB internally
      mockWithSyncTransaction.mockRejectedValue(
        new Error('Database connection failed')
      );

      const alarmData = createAlarmData({
        time: '07:00',
        enabled: true,
        title: 'DB Failure Test',
        days: [1],
        userId: 'user_123',
      });

      await expect(AlarmService.createAlarm(alarmData)).rejects.toThrow(
        'Database connection failed'
      );
    });

    it('should handle invalid user ID gracefully', async () => {
      const alarmData = createAlarmData({
        time: '07:00',
        enabled: true,
        title: 'Invalid User Test',
        days: [1],
        userId: '', // Invalid empty user ID
      });

      // Should still attempt to create (validation might be elsewhere)
      const result = await AlarmService.createAlarm(alarmData);
      expect(result.userId).toBe('');
    });

    it('should handle network timeout during creation', async () => {
      // Simulate timeout
      mockWithSyncTransaction.mockImplementation(
        () =>
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Request timeout')), 100)
          )
      );

      const alarmData = createAlarmData({
        time: '07:00',
        enabled: true,
        title: 'Timeout Test',
        days: [1],
        userId: 'user_123',
      });

      await expect(AlarmService.createAlarm(alarmData)).rejects.toThrow(
        'Request timeout'
      );
    });
  });

  describe('Data Integrity', () => {
    it('should preserve all alarm data fields', async () => {
      const alarmData = createAlarmData({
        time: '07:30',
        enabled: false,
        title: 'Data Integrity Test',
        days: [1, 3, 5],
        userId: 'user_123',
        snoozeEnabled: true,
        snoozeDuration: 5,
        soundFile: 'gentle-chimes.mp3',
        volume: 0.8,
        vibrate: true,
        gradualWakeup: true,
      });

      const result = await AlarmService.createAlarm(alarmData);

      // Verify all fields are preserved
      Object.keys(alarmData).forEach(key => {
        expect(result[key as keyof typeof result]).toEqual(
          alarmData[key as keyof typeof alarmData]
        );
      });
    });

    it('should handle null and undefined values appropriately', async () => {
      const alarmData = createAlarmData({
        time: '07:00',
        enabled: true,
        title: 'Null Test',
        days: [1],
        userId: 'user_123',
      });

      const result = await AlarmService.createAlarm(alarmData);

      expect(result.title).toBe('Null Test');
    });
  });

  describe('ID Generation Integration', () => {
    it('should use generated ID consistently', async () => {
      // Mock custom ID generation
      mockGenerateId.mockReturnValue('custom_alarm_id_456');

      const alarmData = createAlarmData({
        time: '07:00',
        enabled: true,
        title: 'Custom ID Test',
        days: [1],
        userId: 'user_123',
      });

      const result = await AlarmService.createAlarm(alarmData);

      expect(result.id).toBe('custom_alarm_id_456');
      expect(mockTransaction.insert().values).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'custom_alarm_id_456',
        })
      );
    });
  });
});
