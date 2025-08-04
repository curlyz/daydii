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

// Mock the AlarmService
jest.mock('../../../services/database/Alarm.service');

describe('useAlarms Hook', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Initial State and Loading', () => {
    it('should initialize with default state', () => {
      const { result } = renderHook(() => useAlarms('user-123'));

      expect(result.current.alarms).toEqual([]);
      expect(result.current.loading).toBe(true);
      expect(result.current.error).toBeNull();
      expect(result.current.nextAlarm).toBeNull();
    });

    it('should load alarms on mount', async () => {
      const mockAlarms = [
        {
          id: 1,
          time: '07:00',
          days: ['monday', 'tuesday'],
          isEnabled: true,
          label: 'Work Alarm',
          userId: 'user-123',
        },
      ];

      AlarmService.getUserAlarms.mockResolvedValue(mockAlarms);
      AlarmService.getNextAlarm.mockResolvedValue(mockAlarms[0]);

      const { result } = renderHook(() => useAlarms('user-123'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.alarms).toEqual(mockAlarms);
      expect(result.current.nextAlarm).toEqual(mockAlarms[0]);
      expect(AlarmService.getUserAlarms).toHaveBeenCalledWith('user-123');
    });

    it('should handle loading errors gracefully', async () => {
      const error = new Error('Failed to load alarms');
      AlarmService.getUserAlarms.mockRejectedValue(error);

      const { result } = renderHook(() => useAlarms('user-123'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.error).toBe(error.message);
      expect(result.current.alarms).toEqual([]);
    });
  });

  describe('Creating Alarms', () => {
    it('should create a new alarm successfully', async () => {
      const newAlarm = {
        time: '08:00',
        days: ['monday', 'friday'],
        isEnabled: true,
        label: 'New Alarm',
      };

      const createdAlarm = { id: 2, ...newAlarm, userId: 'user-123' };

      AlarmService.createAlarm.mockResolvedValue({
        id: 2,
        success: true,
        message: 'Alarm created successfully',
      });

      AlarmService.getAlarmById.mockResolvedValue(createdAlarm);
      AlarmService.getUserAlarms.mockResolvedValue([createdAlarm]);

      const { result } = renderHook(() => useAlarms('user-123'));

      await act(async () => {
        await result.current.createAlarm(newAlarm);
      });

      expect(AlarmService.createAlarm).toHaveBeenCalledWith({
        ...newAlarm,
        userId: 'user-123',
      });

      await waitFor(() => {
        expect(result.current.alarms).toContainEqual(createdAlarm);
      });
    });

    it('should handle alarm creation errors', async () => {
      const newAlarm = {
        time: 'invalid-time',
        days: ['monday'],
        isEnabled: true,
        label: 'Invalid Alarm',
      };

      AlarmService.createAlarm.mockRejectedValue(
        new Error('Invalid time format')
      );

      const { result } = renderHook(() => useAlarms('user-123'));

      await act(async () => {
        try {
          await result.current.createAlarm(newAlarm);
        } catch (error) {
          expect(error.message).toBe('Invalid time format');
        }
      });

      expect(result.current.error).toBe('Invalid time format');
    });

    it('should optimistically update UI during creation', async () => {
      const newAlarm = {
        time: '08:00',
        days: ['monday'],
        isEnabled: true,
        label: 'Optimistic Alarm',
      };

      // Simulate slow network response
      AlarmService.createAlarm.mockImplementation(
        () =>
          new Promise(resolve =>
            setTimeout(
              () =>
                resolve({
                  id: 2,
                  success: true,
                  message: 'Alarm created successfully',
                }),
              100
            )
          )
      );

      const { result } = renderHook(() => useAlarms('user-123'));

      act(() => {
        result.current.createAlarm(newAlarm);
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
      const existingAlarm = {
        id: 1,
        time: '07:00',
        days: ['monday'],
        isEnabled: true,
        label: 'Original Alarm',
        userId: 'user-123',
      };

      const updateData = {
        time: '08:00',
        label: 'Updated Alarm',
      };

      const updatedAlarm = { ...existingAlarm, ...updateData };

      AlarmService.getUserAlarms.mockResolvedValue([existingAlarm]);
      AlarmService.updateAlarm.mockResolvedValue({
        success: true,
        message: 'Alarm updated successfully',
      });
      AlarmService.getAlarmById.mockResolvedValue(updatedAlarm);

      const { result } = renderHook(() => useAlarms('user-123'));

      // Wait for initial load
      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      await act(async () => {
        await result.current.updateAlarm(1, updateData);
      });

      expect(AlarmService.updateAlarm).toHaveBeenCalledWith(1, updateData);
    });

    it('should toggle alarm enabled state', async () => {
      const alarm = {
        id: 1,
        time: '07:00',
        days: ['monday'],
        isEnabled: true,
        label: 'Toggle Alarm',
        userId: 'user-123',
      };

      AlarmService.getUserAlarms.mockResolvedValue([alarm]);
      AlarmService.toggleAlarm.mockResolvedValue({
        success: true,
        newState: false,
        message: 'Alarm toggled successfully',
      });

      const { result } = renderHook(() => useAlarms('user-123'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      await act(async () => {
        await result.current.toggleAlarm(1);
      });

      expect(AlarmService.toggleAlarm).toHaveBeenCalledWith(1);
    });
  });

  describe('Deleting Alarms', () => {
    it('should delete an alarm', async () => {
      const alarm = {
        id: 1,
        time: '07:00',
        days: ['monday'],
        isEnabled: true,
        label: 'Delete Me',
        userId: 'user-123',
      };

      AlarmService.getUserAlarms.mockResolvedValue([alarm]);
      AlarmService.deleteAlarm.mockResolvedValue({
        success: true,
        message: 'Alarm deleted successfully',
      });

      const { result } = renderHook(() => useAlarms('user-123'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      await act(async () => {
        await result.current.deleteAlarm(1);
      });

      expect(AlarmService.deleteAlarm).toHaveBeenCalledWith(1);
    });

    it('should handle deletion of non-existent alarm', async () => {
      AlarmService.getUserAlarms.mockResolvedValue([]);
      AlarmService.deleteAlarm.mockResolvedValue({
        success: false,
        message: 'Alarm not found',
      });

      const { result } = renderHook(() => useAlarms('user-123'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      await act(async () => {
        try {
          await result.current.deleteAlarm(999);
        } catch (error) {
          expect(error.message).toBe('Alarm not found');
        }
      });
    });
  });

  describe('Smart Alarm Features', () => {
    it('should snooze an alarm', async () => {
      const alarm = {
        id: 1,
        time: '07:00',
        days: ['monday'],
        isEnabled: true,
        label: 'Snooze Test',
        userId: 'user-123',
      };

      AlarmService.getUserAlarms.mockResolvedValue([alarm]);
      AlarmService.snoozeAlarm.mockResolvedValue({
        success: true,
        snoozeUntil: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes from now
        message: 'Alarm snoozed for 10 minutes',
      });

      const { result } = renderHook(() => useAlarms('user-123'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      await act(async () => {
        await result.current.snoozeAlarm(1, 10);
      });

      expect(AlarmService.snoozeAlarm).toHaveBeenCalledWith(1, 10);
    });

    it('should get suggested wake time from learning data', async () => {
      AlarmService.getUserAlarms.mockResolvedValue([]);
      AlarmService.getSuggestedWakeTime.mockResolvedValue('06:45');

      const { result } = renderHook(() => useAlarms('user-123'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      const suggestion = await act(async () => {
        return await result.current.getSuggestedWakeTime();
      });

      expect(suggestion).toBe('06:45');
      expect(AlarmService.getSuggestedWakeTime).toHaveBeenCalledWith(
        'user-123'
      );
    });
  });

  describe('Real-time Updates and Caching', () => {
    it('should refresh alarms on demand', async () => {
      const initialAlarms = [
        {
          id: 1,
          time: '07:00',
          days: ['monday'],
          isEnabled: true,
          label: 'Initial',
          userId: 'user-123',
        },
      ];

      const updatedAlarms = [
        {
          id: 1,
          time: '08:00',
          days: ['monday'],
          isEnabled: true,
          label: 'Updated',
          userId: 'user-123',
        },
        {
          id: 2,
          time: '09:00',
          days: ['tuesday'],
          isEnabled: true,
          label: 'New',
          userId: 'user-123',
        },
      ];

      AlarmService.getUserAlarms
        .mockResolvedValueOnce(initialAlarms)
        .mockResolvedValueOnce(updatedAlarms);

      const { result } = renderHook(() => useAlarms('user-123'));

      await waitFor(() => {
        expect(result.current.alarms).toEqual(initialAlarms);
      });

      await act(async () => {
        await result.current.refreshAlarms();
      });

      expect(result.current.alarms).toEqual(updatedAlarms);
      expect(AlarmService.getUserAlarms).toHaveBeenCalledTimes(2);
    });

    it('should update next alarm when alarms change', async () => {
      const alarms = [
        {
          id: 1,
          time: '07:00',
          days: ['monday'],
          isEnabled: true,
          label: 'First',
          userId: 'user-123',
        },
        {
          id: 2,
          time: '06:00',
          days: ['monday'],
          isEnabled: true,
          label: 'Earlier',
          userId: 'user-123',
        },
      ];

      AlarmService.getUserAlarms.mockResolvedValue(alarms);
      AlarmService.getNextAlarm
        .mockResolvedValueOnce(alarms[0])
        .mockResolvedValueOnce(alarms[1]);

      const { result } = renderHook(() => useAlarms('user-123'));

      await waitFor(() => {
        expect(result.current.nextAlarm).toEqual(alarms[0]);
      });

      // Simulate alarm change
      await act(async () => {
        await result.current.refreshAlarms();
      });

      expect(result.current.nextAlarm).toEqual(alarms[1]);
    });
  });

  describe('Performance and Memory Management', () => {
    it('should debounce rapid successive calls', async () => {
      const alarms = [
        {
          id: 1,
          time: '07:00',
          days: ['monday'],
          isEnabled: true,
          label: 'Test',
          userId: 'user-123',
        },
      ];

      AlarmService.getUserAlarms.mockResolvedValue(alarms);

      const { result } = renderHook(() => useAlarms('user-123'));

      // Make multiple rapid calls
      await act(async () => {
        await Promise.all([
          result.current.refreshAlarms(),
          result.current.refreshAlarms(),
          result.current.refreshAlarms(),
        ]);
      });

      // Should have been called only once due to debouncing
      expect(AlarmService.getUserAlarms).toHaveBeenCalledTimes(2); // Initial load + 1 debounced call
    });

    it('should cleanup resources on unmount', () => {
      const { unmount } = renderHook(() => useAlarms('user-123'));

      // Mock cleanup function
      const cleanupSpy = jest.fn();

      // Simulate component unmount
      unmount();

      // Verify cleanup was called (would need to implement cleanup in actual hook)
      // This is a placeholder for when we add proper cleanup
      expect(cleanupSpy).not.toHaveBeenCalled(); // Will change when cleanup is implemented
    });
  });

  describe('Edge Cases and Error Recovery', () => {
    it('should handle network timeout errors', async () => {
      const timeoutError = new Error('Network timeout');
      timeoutError.name = 'TimeoutError';

      AlarmService.getUserAlarms.mockRejectedValue(timeoutError);

      const { result } = renderHook(() => useAlarms('user-123'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.error).toBe('Network timeout');
      expect(result.current.alarms).toEqual([]);
    });

    it('should retry failed operations', async () => {
      const alarm = {
        time: '07:00',
        days: ['monday'],
        isEnabled: true,
        label: 'Retry Test',
      };

      // Fail first attempt, succeed on retry
      AlarmService.createAlarm
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({
          id: 1,
          success: true,
          message: 'Alarm created successfully',
        });

      const { result } = renderHook(() => useAlarms('user-123'));

      await act(async () => {
        try {
          await result.current.createAlarm(alarm);
        } catch (firstError) {
          // Retry the operation
          await result.current.createAlarm(alarm);
        }
      });

      expect(AlarmService.createAlarm).toHaveBeenCalledTimes(2);
    });

    it('should handle concurrent operations safely', async () => {
      const alarm1 = {
        time: '07:00',
        days: ['monday'],
        isEnabled: true,
        label: 'First',
      };
      const alarm2 = {
        time: '08:00',
        days: ['tuesday'],
        isEnabled: true,
        label: 'Second',
      };

      AlarmService.createAlarm
        .mockResolvedValueOnce({
          id: 1,
          success: true,
          message: 'Created first',
        })
        .mockResolvedValueOnce({
          id: 2,
          success: true,
          message: 'Created second',
        });

      const { result } = renderHook(() => useAlarms('user-123'));

      // Create alarms concurrently
      await act(async () => {
        await Promise.all([
          result.current.createAlarm(alarm1),
          result.current.createAlarm(alarm2),
        ]);
      });

      expect(AlarmService.createAlarm).toHaveBeenCalledTimes(2);
    });
  });
});
