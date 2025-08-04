/**
 * COMPREHENSIVE ALARM SERVICE TESTS
 *
 * Tests for the Alarm.service.ts functionality including:
 * - CRUD operations
 * - Smart alarm features
 * - Error handling
 * - Performance characteristics
 */

import { AlarmService } from '../../../services/database/Alarm.service';
import { db } from '../../database';

// Mock the database
jest.mock('../../database');

describe('AlarmService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Alarm Creation', () => {
    it('should create a basic alarm with default settings', async () => {
      const mockInsert = jest
        .fn()
        .mockResolvedValue({ insertId: 1, changes: 1 });
      (db.insert as jest.Mock).mockReturnValue({
        into: jest.fn().mockReturnValue({
          values: mockInsert,
        }),
      });

      const alarmData = {
        time: '07:00',
        days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
        isEnabled: true,
        label: 'Morning Alarm',
      };

      const result = await AlarmService.createAlarm(alarmData);

      expect(result).toEqual({
        id: 1,
        success: true,
        message: 'Alarm created successfully',
      });
      expect(mockInsert).toHaveBeenCalledWith(
        expect.objectContaining({
          time: '07:00',
          days: JSON.stringify(alarmData.days),
          isEnabled: true,
          label: 'Morning Alarm',
        })
      );
    });

    it('should handle alarm creation with snooze settings', async () => {
      const mockInsert = jest
        .fn()
        .mockResolvedValue({ insertId: 2, changes: 1 });
      (db.insert as jest.Mock).mockReturnValue({
        into: jest.fn().mockReturnValue({
          values: mockInsert,
        }),
      });

      const alarmData = {
        time: '06:30',
        days: ['monday', 'friday'],
        isEnabled: true,
        label: 'Workout Alarm',
        snoozeEnabled: true,
        snoozeInterval: 10,
        maxSnoozes: 3,
      };

      const result = await AlarmService.createAlarm(alarmData);

      expect(result.success).toBe(true);
      expect(mockInsert).toHaveBeenCalledWith(
        expect.objectContaining({
          snoozeEnabled: true,
          snoozeInterval: 10,
          maxSnoozes: 3,
        })
      );
    });

    it('should validate alarm time format', async () => {
      const alarmData = {
        time: 'invalid-time',
        days: ['monday'],
        isEnabled: true,
        label: 'Invalid Alarm',
      };

      await expect(AlarmService.createAlarm(alarmData)).rejects.toThrow(
        'Invalid time format'
      );
    });

    it('should require at least one day to be selected', async () => {
      const alarmData = {
        time: '07:00',
        days: [],
        isEnabled: true,
        label: 'No Days Alarm',
      };

      await expect(AlarmService.createAlarm(alarmData)).rejects.toThrow(
        'At least one day must be selected'
      );
    });
  });

  describe('Alarm Retrieval', () => {
    it('should get all alarms for a user', async () => {
      const mockAlarms = [
        {
          id: 1,
          time: '07:00',
          days: '["monday","tuesday","wednesday","thursday","friday"]',
          isEnabled: true,
          label: 'Work Alarm',
          userId: 'user-123',
        },
        {
          id: 2,
          time: '09:00',
          days: '["saturday","sunday"]',
          isEnabled: false,
          label: 'Weekend Alarm',
          userId: 'user-123',
        },
      ];

      (db.select as jest.Mock).mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            orderBy: jest.fn().mockResolvedValue(mockAlarms),
          }),
        }),
      });

      const result = await AlarmService.getUserAlarms('user-123');

      expect(result).toHaveLength(2);
      expect(result[0].days).toEqual([
        'monday',
        'tuesday',
        'wednesday',
        'thursday',
        'friday',
      ]);
      expect(result[1].days).toEqual(['saturday', 'sunday']);
    });

    it('should get alarm by ID', async () => {
      const mockAlarm = {
        id: 1,
        time: '07:00',
        days: '["monday","friday"]',
        isEnabled: true,
        label: 'Test Alarm',
        userId: 'user-123',
      };

      (db.select as jest.Mock).mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([mockAlarm]),
        }),
      });

      const result = await AlarmService.getAlarmById(1);

      expect(result).toEqual({
        ...mockAlarm,
        days: ['monday', 'friday'],
      });
    });

    it('should return null for non-existent alarm', async () => {
      (db.select as jest.Mock).mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([]),
        }),
      });

      const result = await AlarmService.getAlarmById(999);

      expect(result).toBeNull();
    });
  });

  describe('Alarm Updates', () => {
    it('should update alarm settings', async () => {
      const mockUpdate = jest.fn().mockResolvedValue({ changes: 1 });
      (db.update as jest.Mock).mockReturnValue({
        set: jest.fn().mockReturnValue({
          where: mockUpdate,
        }),
      });

      const updateData = {
        time: '08:00',
        label: 'Updated Alarm',
        isEnabled: false,
      };

      const result = await AlarmService.updateAlarm(1, updateData);

      expect(result.success).toBe(true);
      expect(mockUpdate).toHaveBeenCalled();
    });

    it('should toggle alarm enabled state', async () => {
      // Mock getting current alarm state
      (db.select as jest.Mock).mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ id: 1, isEnabled: false }]),
        }),
      });

      const mockUpdate = jest.fn().mockResolvedValue({ changes: 1 });
      (db.update as jest.Mock).mockReturnValue({
        set: jest.fn().mockReturnValue({
          where: mockUpdate,
        }),
      });

      const result = await AlarmService.toggleAlarm(1);

      expect(result.success).toBe(true);
      expect(result.newState).toBe(true); // Should be toggled to true
    });
  });

  describe('Alarm Deletion', () => {
    it('should delete an alarm', async () => {
      const mockDelete = jest.fn().mockResolvedValue({ changes: 1 });
      (db.delete as jest.Mock).mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: mockDelete,
        }),
      });

      const result = await AlarmService.deleteAlarm(1);

      expect(result.success).toBe(true);
      expect(mockDelete).toHaveBeenCalled();
    });

    it('should handle deletion of non-existent alarm', async () => {
      const mockDelete = jest.fn().mockResolvedValue({ changes: 0 });
      (db.delete as jest.Mock).mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: mockDelete,
        }),
      });

      const result = await AlarmService.deleteAlarm(999);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Alarm not found');
    });
  });

  describe('Smart Alarm Features', () => {
    it('should get next alarm time', async () => {
      const mockAlarms = [
        {
          id: 1,
          time: '07:00',
          days: '["monday","tuesday","wednesday","thursday","friday"]',
          isEnabled: true,
          label: 'Work Alarm',
        },
        {
          id: 2,
          time: '09:00',
          days: '["saturday","sunday"]',
          isEnabled: true,
          label: 'Weekend Alarm',
        },
      ];

      (db.select as jest.Mock).mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            orderBy: jest.fn().mockResolvedValue(mockAlarms),
          }),
        }),
      });

      // Mock current time as Monday 6:00 AM
      const mockDate = new Date('2024-01-08T06:00:00.000Z'); // Monday
      jest.spyOn(global, 'Date').mockImplementation(() => mockDate as any);

      const nextAlarm = await AlarmService.getNextAlarm('user-123');

      expect(nextAlarm).toBeDefined();
      expect(nextAlarm?.label).toBe('Work Alarm');
      expect(nextAlarm?.time).toBe('07:00');
    });

    it('should handle snooze functionality', async () => {
      const mockUpdate = jest.fn().mockResolvedValue({ changes: 1 });
      (db.update as jest.Mock).mockReturnValue({
        set: jest.fn().mockReturnValue({
          where: mockUpdate,
        }),
      });

      const result = await AlarmService.snoozeAlarm(1, 10);

      expect(result.success).toBe(true);
      expect(result.snoozeUntil).toBeDefined();
    });

    it('should prevent excessive snoozing', async () => {
      // Mock alarm with max snoozes reached
      (db.select as jest.Mock).mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([
            {
              id: 1,
              snoozeCount: 3,
              maxSnoozes: 3,
            },
          ]),
        }),
      });

      const result = await AlarmService.snoozeAlarm(1, 10);

      expect(result.success).toBe(false);
      expect(result.message).toBe('Maximum snoozes reached');
    });
  });

  describe('Performance and Error Handling', () => {
    it('should handle database connection errors gracefully', async () => {
      (db.select as jest.Mock).mockRejectedValue(
        new Error('Database connection failed')
      );

      await expect(AlarmService.getUserAlarms('user-123')).rejects.toThrow(
        'Database connection failed'
      );
    });

    it('should validate user ID format', async () => {
      await expect(AlarmService.getUserAlarms('')).rejects.toThrow(
        'Invalid user ID'
      );

      await expect(AlarmService.getUserAlarms(null as any)).rejects.toThrow(
        'Invalid user ID'
      );
    });

    it('should handle concurrent alarm modifications', async () => {
      const mockUpdate = jest.fn().mockResolvedValue({ changes: 1 });
      (db.update as jest.Mock).mockReturnValue({
        set: jest.fn().mockReturnValue({
          where: mockUpdate,
        }),
      });

      // Simulate concurrent updates
      const promises = Array.from({ length: 5 }, (_, i) =>
        AlarmService.updateAlarm(1, { label: `Concurrent Update ${i}` })
      );

      const results = await Promise.all(promises);

      // All updates should succeed (optimistic locking not implemented yet)
      results.forEach(result => {
        expect(result.success).toBe(true);
      });
    });

    it('should batch delete multiple alarms efficiently', async () => {
      const mockDelete = jest.fn().mockResolvedValue({ changes: 3 });
      (db.delete as jest.Mock).mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: mockDelete,
        }),
      });

      const result = await AlarmService.deleteMultipleAlarms([1, 2, 3]);

      expect(result.success).toBe(true);
      expect(result.deletedCount).toBe(3);
    });
  });

  describe('Integration Scenarios', () => {
    it('should handle alarm with audio settings', async () => {
      const mockInsert = jest
        .fn()
        .mockResolvedValue({ insertId: 1, changes: 1 });
      (db.insert as jest.Mock).mockReturnValue({
        into: jest.fn().mockReturnValue({
          values: mockInsert,
        }),
      });

      const alarmData = {
        time: '07:00',
        days: ['monday'],
        isEnabled: true,
        label: 'Audio Alarm',
        audioSettings: {
          soundId: 'gentle-chimes',
          volume: 0.8,
          fadeIn: true,
          vibration: true,
        },
      };

      const result = await AlarmService.createAlarm(alarmData);

      expect(result.success).toBe(true);
      expect(mockInsert).toHaveBeenCalledWith(
        expect.objectContaining({
          audioSettings: JSON.stringify(alarmData.audioSettings),
        })
      );
    });

    it('should sync with smart alarm learning data', async () => {
      const mockSelect = jest.fn().mockResolvedValue([
        {
          optimalWakeTime: '06:45',
          sleepQuality: 8.5,
          wakeUpDifficulty: 2,
        },
      ]);

      (db.select as jest.Mock).mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            orderBy: jest.fn().mockReturnValue({
              limit: jest.fn().mockResolvedValue(mockSelect),
            }),
          }),
        }),
      });

      const suggestion = await AlarmService.getSuggestedWakeTime('user-123');

      expect(suggestion).toEqual('06:45');
    });
  });
});
