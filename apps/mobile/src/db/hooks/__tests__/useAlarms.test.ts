/**
 * COMPREHENSIVE USEALARMS HOOK TESTS
 *
 * Tests for the useAlarms custom hook including:
 * - Hook state management
 * - CRUD operations
 * - Error handling
 * - Real-time updates
 * - Performance optimization
 */

import { renderHook, act, waitFor } from '@testing-library/react-native';
import { useAlarms } from '../useAlarms';
import { AlarmService } from '../../../services/database/Alarm.service';
import type { Alarm, NewAlarm } from '../../schema';

// Mock the AlarmService
jest.mock('../../../services/database/Alarm.service');
const mockAlarmService = AlarmService as jest.Mocked<typeof AlarmService>;

// Mock drizzle-orm/expo-sqlite
jest.mock('drizzle-orm/expo-sqlite', () => ({
  useLiveQuery: jest.fn(() => ({ data: [], error: null })),
}));

// Mock the database - use comprehensive mock
jest.mock('../../database', () => {
  const mockDb = {
    // DatabaseService methods
    initialize: jest.fn(() => Promise.resolve()),
    getStats: jest.fn(() => Promise.resolve({ tables: [], databaseSize: 0 })),
    healthCheck: jest.fn(() => Promise.resolve(true)),
    close: jest.fn(() => Promise.resolve()),
    getRawDb: jest.fn(),
    getDb: jest.fn(),

    // Drizzle ORM methods (exposed through proxy)
    select: jest.fn(() => ({
      from: jest.fn(() => ({
        where: jest.fn(() => ({
          orderBy: jest.fn(() => Promise.resolve([])),
          limit: jest.fn(() => Promise.resolve([])),
        })),
        orderBy: jest.fn(() => Promise.resolve([])),
        limit: jest.fn(() => Promise.resolve([])),
      })),
    })),
    insert: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    transaction: jest.fn(),
  };

  return {
    __esModule: true,
    db: mockDb,
    getDb: jest.fn(() => mockDb),
    schema: {},
    default: mockDb,
  };
});

describe('useAlarms Hook', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Initial State and Loading', () => {
    it('should initialize with default state', () => {
      const { result } = renderHook(() => useAlarms('user-123'));

      expect(result.current.alarms).toEqual([]);
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
      expect(result.current.nextAlarm).toBeNull();
    });

    it('should load alarms on mount', async () => {
      const mockAlarms: Alarm[] = [
        {
          id: 'alarm-1',
          userId: 'user-123',
          title: 'Work Alarm',
          time: '07:00',
          days: [1, 2], // Monday, Tuesday
          enabled: true,
          soundFile: 'default.mp3',
          volume: 1.0,
          vibrate: true,
          snoozeEnabled: true,
          snoozeDuration: 5,
          gradualWakeup: false,
          isSmartAlarm: false,
          metadata: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ];

      mockAlarmService.getNextAlarm.mockResolvedValue(mockAlarms[0]);

      const { result } = renderHook(() => useAlarms('user-123'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(mockAlarmService.getNextAlarm).toHaveBeenCalledWith('user-123');
    });

    it('should handle loading errors gracefully', async () => {
      const error = new Error('Failed to load alarms');
      mockAlarmService.getNextAlarm.mockRejectedValue(error);

      const { result } = renderHook(() => useAlarms('user-123'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.alarms).toEqual([]);
    });
  });

  describe('Creating Alarms', () => {
    it('should create a new alarm successfully', async () => {
      const newAlarmData: Omit<NewAlarm, 'id' | 'createdAt' | 'updatedAt'> = {
        userId: 'user-123',
        title: 'New Alarm',
        time: '08:00',
        days: [1, 5], // Monday, Friday
        enabled: true,
        soundFile: 'default.mp3',
        volume: 1.0,
        vibrate: true,
        snoozeEnabled: true,
        snoozeDuration: 5,
        gradualWakeup: false,
        isSmartAlarm: false,
        metadata: null,
      };

      const createdAlarm: Alarm = {
        id: 'alarm-2',
        userId: newAlarmData.userId,
        title: newAlarmData.title,
        time: newAlarmData.time,
        days: newAlarmData.days,
        enabled: newAlarmData.enabled ?? true,
        soundFile: newAlarmData.soundFile,
        volume: newAlarmData.volume,
        vibrate: newAlarmData.vibrate,
        snoozeEnabled: newAlarmData.snoozeEnabled,
        snoozeDuration: newAlarmData.snoozeDuration,
        gradualWakeup: newAlarmData.gradualWakeup,
        isSmartAlarm: newAlarmData.isSmartAlarm,
        metadata: newAlarmData.metadata,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      mockAlarmService.createAlarm.mockResolvedValue(createdAlarm);

      const { result } = renderHook(() => useAlarms('user-123'));

      await act(async () => {
        const alarm = await result.current.createAlarm(newAlarmData);
        expect(alarm).toEqual(createdAlarm);
      });

      expect(mockAlarmService.createAlarm).toHaveBeenCalledWith(newAlarmData);
    });

    it('should handle alarm creation errors', async () => {
      const newAlarmData: Omit<NewAlarm, 'id' | 'createdAt' | 'updatedAt'> = {
        userId: 'user-123',
        title: 'Invalid Alarm',
        time: 'invalid-time',
        days: [1],
        enabled: true,
        soundFile: 'default.mp3',
        volume: 1.0,
        vibrate: true,
        snoozeEnabled: true,
        snoozeDuration: 5,
        gradualWakeup: false,
        isSmartAlarm: false,
        metadata: null,
      };

      mockAlarmService.createAlarm.mockRejectedValue(
        new Error('Invalid time format')
      );

      const { result } = renderHook(() => useAlarms('user-123'));

      await act(async () => {
        try {
          await result.current.createAlarm(newAlarmData);
        } catch (error) {
          expect((error as Error).message).toBe('Invalid time format');
        }
      });

      expect((result.current.error as Error)?.message).toBe(
        'Invalid time format'
      );
    });

    it('should show loading state during creation', async () => {
      const newAlarmData: Omit<NewAlarm, 'id' | 'createdAt' | 'updatedAt'> = {
        userId: 'user-123',
        title: 'Loading Test Alarm',
        time: '08:00',
        days: [1],
        enabled: true,
        soundFile: 'default.mp3',
        volume: 1.0,
        vibrate: true,
        snoozeEnabled: true,
        snoozeDuration: 5,
        gradualWakeup: false,
        isSmartAlarm: false,
        metadata: null,
      };

      // Simulate slow network response
      mockAlarmService.createAlarm.mockImplementation(
        () =>
          new Promise(resolve =>
            setTimeout(
              () =>
                resolve({
                  id: 'alarm-2',
                  ...newAlarmData,
                  enabled: newAlarmData.enabled ?? true,
                  userId: newAlarmData.userId,
                  soundFile: newAlarmData.soundFile,
                  volume: newAlarmData.volume,
                  vibrate: newAlarmData.vibrate,
                  snoozeEnabled: newAlarmData.snoozeEnabled,
                  snoozeDuration: newAlarmData.snoozeDuration,
                  gradualWakeup: newAlarmData.gradualWakeup,
                  isSmartAlarm: newAlarmData.isSmartAlarm,
                  metadata: newAlarmData.metadata,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                }),
              100
            )
          )
      );

      const { result } = renderHook(() => useAlarms('user-123'));

      act(() => {
        result.current.createAlarm(newAlarmData);
      });

      // Should show loading state during creation
      expect(result.current.loading).toBe(true);

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });
    });
  });

  describe('Updating Alarms', () => {
    it('should update an existing alarm', async () => {
      const updateData = {
        time: '08:00',
        title: 'Updated Alarm',
      };

      const updatedAlarm: Alarm = {
        id: 'alarm-1',
        userId: 'user-123',
        title: 'Updated Alarm',
        time: '08:00',
        days: [1],
        enabled: true,
        soundFile: 'default.mp3',
        volume: 1.0,
        vibrate: true,
        snoozeEnabled: true,
        snoozeDuration: 5,
        gradualWakeup: false,
        isSmartAlarm: false,
        metadata: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      mockAlarmService.updateAlarm.mockResolvedValue(updatedAlarm);

      const { result } = renderHook(() => useAlarms('user-123'));

      await act(async () => {
        const alarm = await result.current.updateAlarm('alarm-1', updateData);
        expect(alarm).toEqual(updatedAlarm);
      });

      expect(mockAlarmService.updateAlarm).toHaveBeenCalledWith(
        'alarm-1',
        updateData
      );
    });

    it('should toggle alarm enabled state', async () => {
      const toggledAlarm: Alarm = {
        id: 'alarm-1',
        userId: 'user-123',
        title: 'Toggle Alarm',
        time: '07:00',
        days: [1],
        enabled: false, // toggled from true to false
        soundFile: 'default.mp3',
        volume: 1.0,
        vibrate: true,
        snoozeEnabled: true,
        snoozeDuration: 5,
        gradualWakeup: false,
        isSmartAlarm: false,
        metadata: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      mockAlarmService.toggleAlarm.mockResolvedValue(toggledAlarm);

      const { result } = renderHook(() => useAlarms('user-123'));

      await act(async () => {
        const alarm = await result.current.toggleAlarm('alarm-1');
        expect(alarm).toEqual(toggledAlarm);
      });

      expect(mockAlarmService.toggleAlarm).toHaveBeenCalledWith('alarm-1');
    });
  });

  describe('Deleting Alarms', () => {
    it('should delete an alarm', async () => {
      mockAlarmService.deleteAlarm.mockResolvedValue();

      const { result } = renderHook(() => useAlarms('user-123'));

      await act(async () => {
        await result.current.deleteAlarm('alarm-1');
      });

      expect(mockAlarmService.deleteAlarm).toHaveBeenCalledWith('alarm-1');
    });

    it('should handle deletion of non-existent alarm', async () => {
      mockAlarmService.deleteAlarm.mockRejectedValue(
        new Error('Alarm not found')
      );

      const { result } = renderHook(() => useAlarms('user-123'));

      await act(async () => {
        try {
          await result.current.deleteAlarm('alarm-999');
        } catch (error) {
          expect((error as Error).message).toBe('Alarm not found');
        }
      });
    });
  });

  describe('Smart Alarm Features', () => {
    it('should get next alarm', async () => {
      const nextAlarm: Alarm = {
        id: 'alarm-1',
        userId: 'user-123',
        title: 'Next Alarm',
        time: '07:00',
        days: [1],
        enabled: true,
        soundFile: 'default.mp3',
        volume: 1.0,
        vibrate: true,
        snoozeEnabled: true,
        snoozeDuration: 5,
        gradualWakeup: false,
        isSmartAlarm: false,
        metadata: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      mockAlarmService.getNextAlarm.mockResolvedValue(nextAlarm);

      const { result } = renderHook(() => useAlarms('user-123'));

      await act(async () => {
        await result.current.refreshNextAlarm();
      });

      expect(mockAlarmService.getNextAlarm).toHaveBeenCalledWith('user-123');
    });

    it('should handle null next alarm', async () => {
      mockAlarmService.getNextAlarm.mockResolvedValue(null);

      const { result } = renderHook(() => useAlarms('user-123'));

      await act(async () => {
        await result.current.refreshNextAlarm();
      });

      expect(result.current.nextAlarm).toBeNull();
      expect(mockAlarmService.getNextAlarm).toHaveBeenCalledWith('user-123');
    });
  });

  describe('Real-time Updates and Caching', () => {
    it('should refresh next alarm on demand', async () => {
      const firstAlarm: Alarm = {
        id: 'alarm-1',
        userId: 'user-123',
        title: 'First Alarm',
        time: '06:00', // Earlier time should be returned first
        days: [1],
        enabled: true,
        soundFile: 'default.mp3',
        volume: 1.0,
        vibrate: true,
        snoozeEnabled: true,
        snoozeDuration: 5,
        gradualWakeup: false,
        isSmartAlarm: false,
        metadata: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const secondAlarm: Alarm = {
        ...firstAlarm,
        id: 'alarm-2',
        title: 'Second Alarm',
        time: '07:00', // Later time should be returned second
      };

      // Mock consecutive calls - first is consumed by useEffect, then manual calls
      mockAlarmService.getNextAlarm
        .mockResolvedValueOnce(firstAlarm) // Initial useEffect call
        .mockResolvedValueOnce(firstAlarm) // First manual call
        .mockResolvedValueOnce(secondAlarm); // Second manual call

      const { result } = renderHook(() => useAlarms('user-123'));

      // Wait for initial useEffect to complete
      await waitFor(() => {
        expect(result.current.nextAlarm).toEqual(firstAlarm);
      });

      await act(async () => {
        await result.current.refreshNextAlarm();
      });

      expect(result.current.nextAlarm).toEqual(firstAlarm);

      await act(async () => {
        await result.current.refreshNextAlarm();
      });

      expect(result.current.nextAlarm).toEqual(secondAlarm);
      expect(mockAlarmService.getNextAlarm).toHaveBeenCalledTimes(3);
    });

    it('should handle error when refreshing next alarm', async () => {
      const error = new Error('Failed to get next alarm');
      mockAlarmService.getNextAlarm.mockRejectedValue(error);

      const { result } = renderHook(() => useAlarms('user-123'));

      await act(async () => {
        await result.current.refreshNextAlarm();
      });

      // Error should be handled gracefully, nextAlarm should remain null
      expect(result.current.nextAlarm).toBeNull();
    });
  });

  describe('Performance and Memory Management', () => {
    it('should handle multiple rapid calls', async () => {
      const nextAlarm: Alarm = {
        id: 'alarm-1',
        userId: 'user-123',
        title: 'Test Alarm',
        time: '07:00',
        days: [1],
        enabled: true,
        soundFile: 'default.mp3',
        volume: 1.0,
        vibrate: true,
        snoozeEnabled: true,
        snoozeDuration: 5,
        gradualWakeup: false,
        isSmartAlarm: false,
        metadata: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      mockAlarmService.getNextAlarm.mockResolvedValue(nextAlarm);

      const { result } = renderHook(() => useAlarms('user-123'));

      // Wait for initial effect to complete
      await act(async () => {
        // Initial useEffect call happens automatically
      });

      // Reset mock to track only our manual calls
      mockAlarmService.getNextAlarm.mockClear();

      // Make multiple rapid calls
      await act(async () => {
        await Promise.all([
          result.current.refreshNextAlarm(),
          result.current.refreshNextAlarm(),
          result.current.refreshNextAlarm(),
        ]);
      });

      // All calls should succeed
      expect(mockAlarmService.getNextAlarm).toHaveBeenCalledTimes(3);
    });

    it('should cleanup resources on unmount', () => {
      const { unmount } = renderHook(() => useAlarms('user-123'));

      // Simulate component unmount - no specific cleanup expected currently
      expect(() => unmount()).not.toThrow();
    });
  });

  describe('Edge Cases and Error Recovery', () => {
    it('should handle network timeout errors', async () => {
      const timeoutError = new Error('Network timeout');
      timeoutError.name = 'TimeoutError';

      mockAlarmService.getNextAlarm.mockRejectedValue(timeoutError);

      const { result } = renderHook(() => useAlarms('user-123'));

      // Error handling is done silently for next alarm fetch
      expect(result.current.alarms).toEqual([]);
    });

    it('should retry failed operations', async () => {
      const alarmData: Omit<NewAlarm, 'id' | 'createdAt' | 'updatedAt'> = {
        userId: 'user-123',
        title: 'Retry Test',
        time: '07:00',
        days: [1],
        enabled: true,
        soundFile: 'default.mp3',
        volume: 1.0,
        vibrate: true,
        snoozeEnabled: true,
        snoozeDuration: 5,
        gradualWakeup: false,
        isSmartAlarm: false,
        metadata: null,
      };

      const createdAlarm: Alarm = {
        id: 'alarm-1',
        userId: alarmData.userId,
        title: alarmData.title,
        time: alarmData.time,
        days: alarmData.days,
        enabled: alarmData.enabled,
        soundFile: alarmData.soundFile,
        volume: alarmData.volume,
        vibrate: alarmData.vibrate,
        snoozeEnabled: alarmData.snoozeEnabled,
        snoozeDuration: alarmData.snoozeDuration,
        gradualWakeup: alarmData.gradualWakeup,
        isSmartAlarm: alarmData.isSmartAlarm,
        metadata: alarmData.metadata,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Fail first attempt, succeed on retry
      mockAlarmService.createAlarm
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce(createdAlarm);

      const { result } = renderHook(() => useAlarms('user-123'));

      await act(async () => {
        try {
          await result.current.createAlarm(alarmData);
        } catch {
          // Retry the operation
          await result.current.createAlarm(alarmData);
        }
      });

      expect(mockAlarmService.createAlarm).toHaveBeenCalledTimes(2);
    });

    it('should handle concurrent operations safely', async () => {
      const alarm1Data: Omit<NewAlarm, 'id' | 'createdAt' | 'updatedAt'> = {
        userId: 'user-123',
        title: 'First',
        time: '07:00',
        days: [1],
        enabled: true,
        soundFile: 'default.mp3',
        volume: 1.0,
        vibrate: true,
        snoozeEnabled: true,
        snoozeDuration: 5,
        gradualWakeup: false,
        isSmartAlarm: false,
        metadata: null,
      };

      const alarm2Data: Omit<NewAlarm, 'id' | 'createdAt' | 'updatedAt'> = {
        ...alarm1Data,
        title: 'Second',
        time: '08:00',
        days: [2],
      };

      const createdAlarm1: Alarm = {
        id: 'alarm-1',
        userId: alarm1Data.userId,
        title: alarm1Data.title,
        time: alarm1Data.time,
        days: alarm1Data.days,
        enabled: alarm1Data.enabled,
        soundFile: alarm1Data.soundFile,
        volume: alarm1Data.volume,
        vibrate: alarm1Data.vibrate,
        snoozeEnabled: alarm1Data.snoozeEnabled,
        snoozeDuration: alarm1Data.snoozeDuration,
        gradualWakeup: alarm1Data.gradualWakeup,
        isSmartAlarm: alarm1Data.isSmartAlarm,
        metadata: alarm1Data.metadata,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const createdAlarm2: Alarm = {
        id: 'alarm-2',
        userId: alarm2Data.userId,
        title: alarm2Data.title,
        time: alarm2Data.time,
        days: alarm2Data.days,
        enabled: alarm2Data.enabled,
        soundFile: alarm2Data.soundFile,
        volume: alarm2Data.volume,
        vibrate: alarm2Data.vibrate,
        snoozeEnabled: alarm2Data.snoozeEnabled,
        snoozeDuration: alarm2Data.snoozeDuration,
        gradualWakeup: alarm2Data.gradualWakeup,
        isSmartAlarm: alarm2Data.isSmartAlarm,
        metadata: alarm2Data.metadata,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      mockAlarmService.createAlarm
        .mockResolvedValueOnce(createdAlarm1)
        .mockResolvedValueOnce(createdAlarm2);

      const { result } = renderHook(() => useAlarms('user-123'));

      // Create alarms concurrently
      await act(async () => {
        const results = await Promise.all([
          result.current.createAlarm(alarm1Data),
          result.current.createAlarm(alarm2Data),
        ]);
        expect(results[0]).toEqual(createdAlarm1);
        expect(results[1]).toEqual(createdAlarm2);
      });

      expect(mockAlarmService.createAlarm).toHaveBeenCalledTimes(2);
    });
  });
});
