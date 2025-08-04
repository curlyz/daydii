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
import { alarms } from '@/db/schema';
import { getDb } from '@/db/database';
import { withSyncTransaction } from '@/db/utils/TransactionManager';
import { generateId } from '@/utils/idGenerator';

// Mock the database and dependencies
jest.mock('@/db/database');
jest.mock('@/db/utils/TransactionManager');
jest.mock('@/utils/idGenerator');

describe('AlarmService Integration Tests', () => {
  let mockDb: any;
  let mockTransaction: any;

  beforeEach(() => {
    jest.clearAllMocks();

    // Mock database transaction
    mockTransaction = {
      insert: jest.fn().mockReturnValue({
        values: jest.fn().mockResolvedValue(undefined),
      }),
      select: jest.fn().mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            get: jest.fn().mockResolvedValue({
              id: 'alarm_123',
              time: '07:00',
              isEnabled: true,
              label: 'Test Alarm',
              days: ['monday', 'tuesday'],
              userId: 'user_123',
              createdAt: new Date(),
              updatedAt: new Date(),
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
    (getDb as jest.Mock).mockReturnValue(mockDb);

    // Mock transaction wrapper to execute callback directly
    // Using imported withSyncTransaction
    (withSyncTransaction as jest.Mock).mockImplementation(
      async (callback: any) => await callback(mockTransaction)
    );

    // Mock ID generation
    // Using imported generateId
    (generateId as jest.Mock).mockReturnValue('alarm_123');
  });

  describe('Alarm Creation', () => {
    it('should create alarm with required fields', async () => {
      const alarmData = {
        time: '07:00',
        isEnabled: true,
        label: 'Morning Alarm',
        days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
        userId: 'user_123',
      };

      const result = await AlarmService.createAlarm(alarmData);

      expect(result).toEqual(
        expect.objectContaining({
          id: 'alarm_123',
          time: '07:00',
          isEnabled: true,
          label: 'Morning Alarm',
          days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
          userId: 'user_123',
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

      const alarmData = {
        time: '07:00',
        isEnabled: true,
        label: 'Failed Alarm',
        days: ['monday'],
        userId: 'user_123',
      };

      await expect(AlarmService.createAlarm(alarmData)).rejects.toThrow(
        'Failed to create alarm'
      );
    });

    it('should generate unique alarm ID', async () => {
      // Using imported generateId

      const alarmData = {
        time: '08:00',
        isEnabled: true,
        label: 'Unique ID Test',
        days: ['saturday'],
        userId: 'user_123',
      };

      await AlarmService.createAlarm(alarmData);

      expect(generateId).toHaveBeenCalledWith('alarm');
    });
  });

  describe('Database Transaction Integration', () => {
    it('should use sync transaction for alarm creation', async () => {
      // Using imported withSyncTransaction

      const alarmData = {
        time: '07:00',
        isEnabled: true,
        label: 'Transaction Test',
        days: ['monday'],
        userId: 'user_123',
      };

      await AlarmService.createAlarm(alarmData);

      expect(withSyncTransaction).toHaveBeenCalledWith(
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
      // Using imported withSyncTransaction
      withSyncTransaction.mockRejectedValue(new Error('Transaction failed'));

      const alarmData = {
        time: '07:00',
        isEnabled: true,
        label: 'Transaction Failure Test',
        days: ['monday'],
        userId: 'user_123',
      };

      await expect(AlarmService.createAlarm(alarmData)).rejects.toThrow(
        'Transaction failed'
      );
    });
  });

  describe('Data Validation and Edge Cases', () => {
    it('should handle empty days array', async () => {
      const alarmData = {
        time: '07:00',
        isEnabled: true,
        label: 'No Days Alarm',
        days: [],
        userId: 'user_123',
      };

      const result = await AlarmService.createAlarm(alarmData);
      expect(result.days).toEqual([]);
    });

    it('should handle special characters in label', async () => {
      const alarmData = {
        time: '07:00',
        isEnabled: true,
        label: 'Special 🚨 Alarm: @#$%^&*()',
        days: ['monday'],
        userId: 'user_123',
      };

      const result = await AlarmService.createAlarm(alarmData);
      expect(result.label).toBe('Special 🚨 Alarm: @#$%^&*()');
    });

    it('should handle midnight time format', async () => {
      const alarmData = {
        time: '00:00',
        isEnabled: true,
        label: 'Midnight Alarm',
        days: ['sunday'],
        userId: 'user_123',
      };

      const result = await AlarmService.createAlarm(alarmData);
      expect(result.time).toBe('00:00');
    });

    it('should handle 23:59 time format', async () => {
      const alarmData = {
        time: '23:59',
        isEnabled: true,
        label: 'Late Night Alarm',
        days: ['friday'],
        userId: 'user_123',
      };

      const result = await AlarmService.createAlarm(alarmData);
      expect(result.time).toBe('23:59');
    });
  });

  describe('Performance Considerations', () => {
    it('should create alarm within reasonable time', async () => {
      const alarmData = {
        time: '07:00',
        isEnabled: true,
        label: 'Performance Test',
        days: ['monday'],
        userId: 'user_123',
      };

      const startTime = Date.now();
      await AlarmService.createAlarm(alarmData);
      const duration = Date.now() - startTime;

      // Should complete within 100ms (mocked, but tests timing)
      expect(duration).toBeLessThan(100);
    });

    it('should handle concurrent alarm creation', async () => {
      const alarmData1 = {
        time: '07:00',
        isEnabled: true,
        label: 'Concurrent Alarm 1',
        days: ['monday'],
        userId: 'user_123',
      };

      const alarmData2 = {
        time: '08:00',
        isEnabled: true,
        label: 'Concurrent Alarm 2',
        days: ['tuesday'],
        userId: 'user_123',
      };

      // Create alarms concurrently
      const promises = [
        AlarmService.createAlarm(alarmData1),
        AlarmService.createAlarm(alarmData2),
      ];

      const results = await Promise.all(promises);

      expect(results).toHaveLength(2);
      expect(results[0].label).toBe('Concurrent Alarm 1');
      expect(results[1].label).toBe('Concurrent Alarm 2');
    });
  });

  describe('Error Handling and Recovery', () => {
    it('should throw meaningful error when database is unavailable', async () => {
      (getDb as jest.Mock).mockImplementation(() => {
        throw new Error('Database connection failed');
      });

      const alarmData = {
        time: '07:00',
        isEnabled: true,
        label: 'DB Failure Test',
        days: ['monday'],
        userId: 'user_123',
      };

      await expect(AlarmService.createAlarm(alarmData)).rejects.toThrow(
        'Database connection failed'
      );
    });

    it('should handle invalid user ID gracefully', async () => {
      const alarmData = {
        time: '07:00',
        isEnabled: true,
        label: 'Invalid User Test',
        days: ['monday'],
        userId: '', // Invalid empty user ID
      };

      // Should still attempt to create (validation might be elsewhere)
      const result = await AlarmService.createAlarm(alarmData);
      expect(result.userId).toBe('');
    });

    it('should handle network timeout during creation', async () => {
      // Using imported withSyncTransaction

      // Simulate timeout
      withSyncTransaction.mockImplementation(
        () =>
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Request timeout')), 100)
          )
      );

      const alarmData = {
        time: '07:00',
        isEnabled: true,
        label: 'Timeout Test',
        days: ['monday'],
        userId: 'user_123',
      };

      await expect(AlarmService.createAlarm(alarmData)).rejects.toThrow(
        'Request timeout'
      );
    });
  });

  describe('Data Integrity', () => {
    it('should preserve all alarm data fields', async () => {
      const alarmData = {
        time: '07:30',
        isEnabled: false,
        label: 'Data Integrity Test',
        days: ['monday', 'wednesday', 'friday'],
        userId: 'user_123',
        snoozeEnabled: true,
        snoozeInterval: 5,
        maxSnoozes: 3,
        soundId: 'gentle-chimes',
        volume: 0.8,
        vibrationEnabled: true,
        gradualWakeEnabled: true,
        description: 'Test alarm for data integrity',
      };

      const result = await AlarmService.createAlarm(alarmData);

      // Verify all fields are preserved
      Object.keys(alarmData).forEach(key => {
        expect(result[key as keyof typeof result]).toEqual(
          alarmData[key as keyof typeof alarmData]
        );
      });
    });

    it('should handle null and undefined values appropriately', async () => {
      const alarmData = {
        time: '07:00',
        isEnabled: true,
        label: 'Null Test',
        days: ['monday'],
        userId: 'user_123',
        description: null,
        soundId: undefined,
      };

      const result = await AlarmService.createAlarm(alarmData);

      expect(result.description).toBeNull();
      expect(result.soundId).toBeUndefined();
    });
  });

  describe('ID Generation Integration', () => {
    it('should use generated ID consistently', async () => {
      // Using imported generateId
      generateId.mockReturnValue('custom_alarm_id_456');

      const alarmData = {
        time: '07:00',
        isEnabled: true,
        label: 'Custom ID Test',
        days: ['monday'],
        userId: 'user_123',
      };

      // Mock the database to return alarm with custom ID
      mockTransaction
        .select()
        .from()
        .where()
        .get.mockResolvedValue({
          id: 'custom_alarm_id_456',
          ...alarmData,
          createdAt: new Date(),
          updatedAt: new Date(),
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
