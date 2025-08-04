/**
 * COMPREHENSIVE ALARM WORKFLOW INTEGRATION TESTS
 *
 * End-to-end integration tests for alarm functionality including:
 * - Creating alarms through UI
 * - Database persistence
 * - Background context updates
 * - Notification scheduling
 * - Real-time updates
 */

import React from 'react';
import {
  render,
  fireEvent,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { BackgroundProvider } from '@/contexts/Background.context';
import { ModalNavigationProvider } from '@/contexts/ModalNavigation.context';
import Sleep from '@/screens/Sleep.screen';
import { db } from '@/db/database';

// Mock all the dependencies
jest.mock('@/db/database');
jest.mock('@/services/notification/Notification.service');
jest.mock('@clerk/clerk-expo');

// Test providers wrapper
const TestProviders: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <BackgroundProvider initialBackground="sleep">
    <ModalNavigationProvider>{children}</ModalNavigationProvider>
  </BackgroundProvider>
);

describe('Alarm Workflow Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Mock database responses
    (db.select as jest.Mock).mockReturnValue({
      from: jest.fn().mockReturnValue({
        where: jest.fn().mockReturnValue({
          orderBy: jest.fn().mockResolvedValue([]),
        }),
      }),
    });
  });

  describe('Complete Alarm Creation Flow', () => {
    it('should create alarm from sleep screen to database persistence', async () => {
      // Mock successful alarm creation
      const mockInsert = jest
        .fn()
        .mockResolvedValue({ insertId: 1, changes: 1 });
      (db.insert as jest.Mock).mockReturnValue({
        into: jest.fn().mockReturnValue({
          values: mockInsert,
        }),
      });

      // Mock getting the created alarm
      const createdAlarm = {
        id: 1,
        time: '07:00',
        days: '["monday","tuesday","wednesday","thursday","friday"]',
        isEnabled: true,
        label: 'Work Alarm',
        userId: 'test-user-123',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      (db.select as jest.Mock).mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            orderBy: jest.fn().mockResolvedValue([createdAlarm]),
          }),
        }),
      });

      render(
        <TestProviders>
          <Sleep />
        </TestProviders>
      );

      // Wait for screen to load
      await waitFor(() => {
        expect(screen.getByTestId('sleep-screen')).toBeTruthy();
      });

      // Look for alarm creation button or similar UI element
      const createAlarmButton = screen.getByTestId('create-alarm-button');
      fireEvent.press(createAlarmButton);

      // Wait for alarm creation modal/form to appear
      await waitFor(() => {
        expect(screen.getByTestId('alarm-form')).toBeTruthy();
      });

      // Fill in alarm details
      const timeInput = screen.getByTestId('alarm-time-input');
      fireEvent.changeText(timeInput, '07:00');

      const labelInput = screen.getByTestId('alarm-label-input');
      fireEvent.changeText(labelInput, 'Work Alarm');

      // Select weekdays
      const mondayButton = screen.getByTestId('day-monday');
      const tuesdayButton = screen.getByTestId('day-tuesday');
      const wednesdayButton = screen.getByTestId('day-wednesday');
      const thursdayButton = screen.getByTestId('day-thursday');
      const fridayButton = screen.getByTestId('day-friday');

      fireEvent.press(mondayButton);
      fireEvent.press(tuesdayButton);
      fireEvent.press(wednesdayButton);
      fireEvent.press(thursdayButton);
      fireEvent.press(fridayButton);

      // Submit the form
      const submitButton = screen.getByTestId('submit-alarm');
      fireEvent.press(submitButton);

      // Wait for alarm to be created and form to close
      await waitFor(() => {
        expect(mockInsert).toHaveBeenCalledWith(
          expect.objectContaining({
            time: '07:00',
            days: JSON.stringify([
              'monday',
              'tuesday',
              'wednesday',
              'thursday',
              'friday',
            ]),
            isEnabled: true,
            label: 'Work Alarm',
            userId: 'test-user-123',
          })
        );
      });

      // Verify alarm appears in the list
      await waitFor(() => {
        expect(screen.getByText('Work Alarm')).toBeTruthy();
        expect(screen.getByText('07:00')).toBeTruthy();
      });
    });

    it('should handle alarm creation errors gracefully', async () => {
      // Mock database error
      (db.insert as jest.Mock).mockReturnValue({
        into: jest.fn().mockReturnValue({
          values: jest
            .fn()
            .mockRejectedValue(new Error('Database connection failed')),
        }),
      });

      render(
        <TestProviders>
          <Sleep />
        </TestProviders>
      );

      // Attempt to create alarm
      const createAlarmButton = screen.getByTestId('create-alarm-button');
      fireEvent.press(createAlarmButton);

      await waitFor(() => {
        expect(screen.getByTestId('alarm-form')).toBeTruthy();
      });

      // Fill minimal required fields
      const timeInput = screen.getByTestId('alarm-time-input');
      fireEvent.changeText(timeInput, '07:00');

      const mondayButton = screen.getByTestId('day-monday');
      fireEvent.press(mondayButton);

      const submitButton = screen.getByTestId('submit-alarm');
      fireEvent.press(submitButton);

      // Should show error message
      await waitFor(() => {
        expect(screen.getByText(/database connection failed/i)).toBeTruthy();
      });

      // Form should remain open for retry
      expect(screen.getByTestId('alarm-form')).toBeTruthy();
    });
  });

  describe('Alarm Management Workflow', () => {
    it('should edit existing alarm through complete flow', async () => {
      // Mock existing alarm
      const existingAlarm = {
        id: 1,
        time: '07:00',
        days: '["monday","friday"]',
        isEnabled: true,
        label: 'Original Alarm',
        userId: 'test-user-123',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      (db.select as jest.Mock).mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            orderBy: jest.fn().mockResolvedValue([existingAlarm]),
          }),
        }),
      });

      const mockUpdate = jest.fn().mockResolvedValue({ changes: 1 });
      (db.update as jest.Mock).mockReturnValue({
        set: jest.fn().mockReturnValue({
          where: mockUpdate,
        }),
      });

      render(
        <TestProviders>
          <Sleep />
        </TestProviders>
      );

      // Wait for alarms to load
      await waitFor(() => {
        expect(screen.getByText('Original Alarm')).toBeTruthy();
      });

      // Press edit button on alarm
      const editButton = screen.getByTestId('edit-alarm-1');
      fireEvent.press(editButton);

      // Wait for edit form
      await waitFor(() => {
        expect(screen.getByTestId('alarm-form')).toBeTruthy();
        expect(screen.getByDisplayValue('Original Alarm')).toBeTruthy();
      });

      // Modify alarm
      const labelInput = screen.getByTestId('alarm-label-input');
      fireEvent.changeText(labelInput, 'Updated Alarm');

      const timeInput = screen.getByTestId('alarm-time-input');
      fireEvent.changeText(timeInput, '08:00');

      // Add Tuesday
      const tuesdayButton = screen.getByTestId('day-tuesday');
      fireEvent.press(tuesdayButton);

      // Submit changes
      const submitButton = screen.getByTestId('submit-alarm');
      fireEvent.press(submitButton);

      // Verify update was called
      await waitFor(() => {
        expect(mockUpdate).toHaveBeenCalledWith(
          expect.objectContaining({
            time: '08:00',
            label: 'Updated Alarm',
            days: JSON.stringify(['monday', 'friday', 'tuesday']),
          })
        );
      });
    });

    it('should delete alarm with confirmation flow', async () => {
      const existingAlarm = {
        id: 1,
        time: '07:00',
        days: '["monday"]',
        isEnabled: true,
        label: 'Delete Me',
        userId: 'test-user-123',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      (db.select as jest.Mock).mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            orderBy: jest.fn().mockResolvedValue([existingAlarm]),
          }),
        }),
      });

      const mockDelete = jest.fn().mockResolvedValue({ changes: 1 });
      (db.delete as jest.Mock).mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: mockDelete,
        }),
      });

      render(
        <TestProviders>
          <Sleep />
        </TestProviders>
      );

      await waitFor(() => {
        expect(screen.getByText('Delete Me')).toBeTruthy();
      });

      // Long press to show context menu or find delete button
      const alarmItem = screen.getByTestId('alarm-item-1');
      fireEvent(alarmItem, 'longPress');

      // Confirm deletion in modal
      await waitFor(() => {
        expect(screen.getByText(/delete alarm/i)).toBeTruthy();
      });

      const confirmButton = screen.getByTestId('confirm-delete');
      fireEvent.press(confirmButton);

      // Verify deletion
      await waitFor(() => {
        expect(mockDelete).toHaveBeenCalled();
      });

      // Alarm should be removed from list
      await waitFor(() => {
        expect(screen.queryByText('Delete Me')).toBeFalsy();
      });
    });
  });

  describe('Smart Alarm Integration', () => {
    it('should integrate with sleep learning data', async () => {
      // Mock sleep learning data
      const sleepData = {
        averageBedtime: '22:30',
        averageWakeTime: '06:45',
        sleepQuality: 8.2,
        optimalWakeWindow: ['06:30', '07:00'],
      };

      // Mock learning data query
      (db.select as jest.Mock).mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            orderBy: jest.fn().mockReturnValue({
              limit: jest.fn().mockResolvedValue([sleepData]),
            }),
          }),
        }),
      });

      render(
        <TestProviders>
          <Sleep />
        </TestProviders>
      );

      // Look for smart suggestions
      const smartAlarmButton = screen.getByTestId('create-smart-alarm');
      fireEvent.press(smartAlarmButton);

      await waitFor(() => {
        expect(screen.getByText(/suggested wake time/i)).toBeTruthy();
        expect(screen.getByText('06:45')).toBeTruthy();
      });

      // Accept smart suggestion
      const acceptSuggestionButton = screen.getByTestId('accept-suggestion');
      fireEvent.press(acceptSuggestionButton);

      // Should create alarm with suggested settings
      const mockInsert = jest
        .fn()
        .mockResolvedValue({ insertId: 1, changes: 1 });
      (db.insert as jest.Mock).mockReturnValue({
        into: jest.fn().mockReturnValue({
          values: mockInsert,
        }),
      });

      await waitFor(() => {
        expect(mockInsert).toHaveBeenCalledWith(
          expect.objectContaining({
            time: '06:45',
            isSmartAlarm: true,
            learningEnabled: true,
          })
        );
      });
    });
  });

  describe('Background Context Integration', () => {
    it('should update background when managing alarms', async () => {
      const existingAlarm = {
        id: 1,
        time: '07:00',
        days: '["monday"]',
        isEnabled: true,
        label: 'Morning Alarm',
        userId: 'test-user-123',
      };

      (db.select as jest.Mock).mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            orderBy: jest.fn().mockResolvedValue([existingAlarm]),
          }),
        }),
      });

      render(
        <TestProviders>
          <Sleep />
        </TestProviders>
      );

      // Background should be set to sleep theme
      await waitFor(() => {
        // Check for sleep-themed background
        const backgroundElement = screen.getByTestId('background-gradient');
        expect(backgroundElement).toBeTruthy();
      });

      // Creating alarm should trigger morning background
      const createAlarmButton = screen.getByTestId('create-alarm-button');
      fireEvent.press(createAlarmButton);

      // Should maintain sleep background during alarm creation
      await waitFor(() => {
        const backgroundElement = screen.getByTestId('background-gradient');
        expect(backgroundElement).toBeTruthy();
      });
    });
  });

  describe('Notification Integration', () => {
    it('should schedule notifications when creating alarms', async () => {
      const NotificationService = await import(
        '@/services/notification/Notification.service'
      );
      const scheduleNotificationSpy = jest
        .spyOn(NotificationService, 'scheduleAlarmNotification')
        .mockResolvedValue('notification-id-123');

      const mockInsert = jest
        .fn()
        .mockResolvedValue({ insertId: 1, changes: 1 });
      (db.insert as jest.Mock).mockReturnValue({
        into: jest.fn().mockReturnValue({
          values: mockInsert,
        }),
      });

      render(
        <TestProviders>
          <Sleep />
        </TestProviders>
      );

      // Create alarm
      const createAlarmButton = screen.getByTestId('create-alarm-button');
      fireEvent.press(createAlarmButton);

      await waitFor(() => {
        expect(screen.getByTestId('alarm-form')).toBeTruthy();
      });

      // Fill form
      const timeInput = screen.getByTestId('alarm-time-input');
      fireEvent.changeText(timeInput, '07:00');

      const mondayButton = screen.getByTestId('day-monday');
      fireEvent.press(mondayButton);

      const submitButton = screen.getByTestId('submit-alarm');
      fireEvent.press(submitButton);

      // Should schedule notification
      await waitFor(() => {
        expect(scheduleNotificationSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            time: '07:00',
            days: ['monday'],
          })
        );
      });
    });

    it('should cancel notifications when deleting alarms', async () => {
      const NotificationService = await import(
        '@/services/notification/Notification.service'
      );
      const cancelNotificationSpy = jest
        .spyOn(NotificationService, 'cancelAlarmNotification')
        .mockResolvedValue(true);

      const existingAlarm = {
        id: 1,
        time: '07:00',
        days: '["monday"]',
        isEnabled: true,
        label: 'Delete Me',
        notificationId: 'notification-123',
        userId: 'test-user-123',
      };

      (db.select as jest.Mock).mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            orderBy: jest.fn().mockResolvedValue([existingAlarm]),
          }),
        }),
      });

      const mockDelete = jest.fn().mockResolvedValue({ changes: 1 });
      (db.delete as jest.Mock).mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: mockDelete,
        }),
      });

      render(
        <TestProviders>
          <Sleep />
        </TestProviders>
      );

      await waitFor(() => {
        expect(screen.getByText('Delete Me')).toBeTruthy();
      });

      // Delete alarm
      const alarmItem = screen.getByTestId('alarm-item-1');
      fireEvent(alarmItem, 'longPress');

      const confirmButton = screen.getByTestId('confirm-delete');
      fireEvent.press(confirmButton);

      // Should cancel notification
      await waitFor(() => {
        expect(cancelNotificationSpy).toHaveBeenCalledWith('notification-123');
      });
    });
  });

  describe('Real-time Updates and Sync', () => {
    it('should handle concurrent user sessions', async () => {
      // Mock initial alarms
      let mockAlarms = [
        {
          id: 1,
          time: '07:00',
          days: '["monday"]',
          isEnabled: true,
          label: 'Original',
          userId: 'test-user-123',
        },
      ];

      (db.select as jest.Mock).mockImplementation(() => ({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            orderBy: jest.fn().mockResolvedValue(mockAlarms),
          }),
        }),
      }));

      render(
        <TestProviders>
          <Sleep />
        </TestProviders>
      );

      await waitFor(() => {
        expect(screen.getByText('Original')).toBeTruthy();
      });

      // Simulate external alarm update (from another device/session)
      mockAlarms = [
        {
          id: 1,
          time: '07:00',
          days: '["monday"]',
          isEnabled: true,
          label: 'Updated Externally',
          userId: 'test-user-123',
        },
        {
          id: 2,
          time: '08:00',
          days: '["tuesday"]',
          isEnabled: true,
          label: 'New External Alarm',
          userId: 'test-user-123',
        },
      ];

      // Trigger refresh (would normally be from sync service)
      const refreshButton = screen.getByTestId('refresh-alarms');
      fireEvent.press(refreshButton);

      // Should show updated data
      await waitFor(() => {
        expect(screen.getByText('Updated Externally')).toBeTruthy();
        expect(screen.getByText('New External Alarm')).toBeTruthy();
      });
    });
  });

  describe('Performance Under Load', () => {
    it('should handle large numbers of alarms efficiently', async () => {
      // Generate 50 mock alarms
      const manyAlarms = Array.from({ length: 50 }, (_, i) => ({
        id: i + 1,
        time: `${7 + Math.floor(i / 10)}:${(i % 10) * 6}`.padEnd(5, '0'),
        days: '["monday","tuesday","wednesday","thursday","friday"]',
        isEnabled: i % 3 !== 0,
        label: `Alarm ${i + 1}`,
        userId: 'test-user-123',
      }));

      (db.select as jest.Mock).mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            orderBy: jest.fn().mockResolvedValue(manyAlarms),
          }),
        }),
      });

      const startTime = Date.now();

      render(
        <TestProviders>
          <Sleep />
        </TestProviders>
      );

      // Should load within reasonable time
      await waitFor(
        () => {
          expect(screen.getByText('Alarm 1')).toBeTruthy();
          expect(screen.getByText('Alarm 50')).toBeTruthy();
        },
        { timeout: 5000 }
      );

      const loadTime = Date.now() - startTime;
      expect(loadTime).toBeLessThan(3000); // Should load within 3 seconds
    });
  });
});
