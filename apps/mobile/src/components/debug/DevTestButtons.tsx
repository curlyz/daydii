import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Haptics from 'expo-haptics';
import { GlassButton } from '../ui/layout/Card';
import { useUIColors, UIColors } from '@/hooks/useUIColors.hook';
import { logger } from '@/services/logger';

// Helper functions
const showAlert = (title: string, message: string) => {
  Alert.alert(title, message, [{ text: 'OK' }]);
};

// Factory function for notification tests
const createNotificationTest = (params: {
  setLoadingState: (action: string | null) => void;
  loadingKey: string;
  content: {
    title: string;
    body: string;
    categoryIdentifier?: string;
  };
  trigger: Notifications.NotificationTriggerInput | null;
  successTitle: string;
  successMessage: string;
}) => {
  const {
    setLoadingState,
    loadingKey,
    content,
    trigger,
    successTitle,
    successMessage,
  } = params;
  return async () => {
    try {
      setLoadingState(loadingKey);
      Haptics.impactAsync(
        loadingKey.includes('alarm')
          ? Haptics.ImpactFeedbackStyle.Heavy
          : Haptics.ImpactFeedbackStyle.Medium
      );

      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          ...content,
          sound: true,
          priority: content.categoryIdentifier
            ? Notifications.AndroidNotificationPriority.MAX
            : Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger,
      });

      const message = trigger
        ? `${successMessage}\nID: ${notificationId}`
        : successMessage;
      showAlert(successTitle, message);
    } catch (error) {
      logger.error(`${loadingKey} test failed`, error);
      showAlert('❌ Error', `Failed: ${error}`);
    } finally {
      setLoadingState(null);
    }
  };
};

// Factory function for simple tests
const createSimpleTest = (params: {
  setLoadingState: (action: string | null) => void;
  loadingKey: string;
  hapticStyle: Haptics.ImpactFeedbackStyle | undefined;
  testAction: () => Promise<void> | void;
  errorMessage: string;
}) => {
  const { setLoadingState, loadingKey, hapticStyle, testAction, errorMessage } =
    params;
  return async () => {
    try {
      setLoadingState(loadingKey);
      if (hapticStyle) {
        Haptics.impactAsync(hapticStyle);
      }
      await testAction();
    } catch (error) {
      logger.error(errorMessage, error);
      showAlert('❌ Error', `${errorMessage}: ${error}`);
    } finally {
      setLoadingState(null);
    }
  };
};

// Factory function for haptics test
const createHapticsTest = (
  setLoadingState: (action: string | null) => void
) => {
  return async () => {
    try {
      setLoadingState('haptics');

      // Test different haptic patterns
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setTimeout(
        () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
        200
      );
      setTimeout(
        () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy),
        400
      );
      setTimeout(
        () =>
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
        600
      );

      showAlert('📳 Haptics Test', 'Played haptic feedback sequence!');
    } catch (error) {
      logger.error('Haptics test failed', error);
      showAlert('❌ Error', `Failed to test haptics: ${error}`);
    } finally {
      setLoadingState(null);
    }
  };
};

// Helper functions to create test function groups
const createNotificationTests = (
  setLoadingState: (action: string | null) => void
) => ({
  testImmediateNotification: createNotificationTest({
    setLoadingState,
    loadingKey: 'notification',
    content: {
      title: '🧪 Test Notification',
      body: 'This is a test notification from Daydii Dev Tools',
    },
    trigger: null,
    successTitle: '✅ Success',
    successMessage: 'Immediate notification sent!',
  }),

  testDelayedAlarm: createNotificationTest({
    setLoadingState,
    loadingKey: 'alarm',
    content: {
      title: '⏰ Test Alarm',
      body: 'Wake up! This is your test alarm',
      categoryIdentifier: 'alarm',
    },
    trigger: {
      type: 'timeInterval',
      seconds: 5,
    } as Notifications.NotificationTriggerInput,
    successTitle: '⏰ Alarm Set',
    successMessage: 'Alarm will trigger in 5 seconds',
  }),

  testLongDelayedAlarm: createNotificationTest({
    setLoadingState,
    loadingKey: 'long-alarm',
    content: {
      title: '⏰ Extended Test Alarm',
      body: 'This is your 30-second delayed test alarm',
      categoryIdentifier: 'alarm',
    },
    trigger: {
      type: 'timeInterval',
      seconds: 30,
    } as Notifications.NotificationTriggerInput,
    successTitle: '⏰ Long Alarm Set',
    successMessage: 'Alarm will trigger in 30 seconds',
  }),
});

const createUtilityTests = (
  setLoadingState: (action: string | null) => void
) => ({
  testMusicPlay: createSimpleTest({
    setLoadingState,
    loadingKey: 'music',
    hapticStyle: Haptics.ImpactFeedbackStyle.Light,
    testAction: () =>
      showAlert('🎵 Music Test', 'Attempting to play test audio...'),
    errorMessage: 'Music test failed',
  }),

  testHaptics: createHapticsTest(setLoadingState),

  clearAllNotifications: createSimpleTest({
    setLoadingState,
    loadingKey: 'clear',
    hapticStyle: undefined,
    testAction: async () => {
      await Notifications.cancelAllScheduledNotificationsAsync();
      await Notifications.dismissAllNotificationsAsync();
      showAlert('🗑️ Cleared', 'All notifications cleared!');
    },
    errorMessage: 'Clear notifications failed',
  }),

  checkPermissions: createSimpleTest({
    setLoadingState,
    loadingKey: 'permissions',
    hapticStyle: undefined,
    testAction: async () => {
      const { status } = await Notifications.getPermissionsAsync();
      const settings = await Notifications.getDevicePushTokenAsync();

      showAlert(
        '🔒 Permissions Status',
        `Status: ${status}\\nPush token: ${settings ? 'Available' : 'Not available'}`
      );
    },
    errorMessage: 'Permission check failed',
  }),
});

// Create all test functions at once
const createTestFunctions = (
  setLoadingState: (action: string | null) => void
) => ({
  ...createNotificationTests(setLoadingState),
  ...createUtilityTests(setLoadingState),
});

interface DevTestButtonsProps {
  visible?: boolean;
}

const DevTestButtons: React.FC<DevTestButtonsProps> = ({
  visible = __DEV__,
}) => {
  const uiColors = useUIColors();
  const [isLoading, setIsLoading] = useState<string | null>(null);

  // Don't render in production
  if (!visible) {
    return null;
  }

  const setLoadingState = (action: string | null) => {
    setIsLoading(action);
    if (action) {
      // Auto-clear loading state after 3 seconds
      setTimeout(() => setIsLoading(null), 3000);
    }
  };

  // Create test functions using factory functions
  const testFunctions = createTestFunctions(setLoadingState);

  return (
    <DevTestButtonsContent
      uiColors={uiColors}
      isLoading={isLoading}
      testFunctions={testFunctions}
    />
  );
};

// Content component for rendering the UI
interface TestFunctions {
  testImmediateNotification: () => Promise<void>;
  testDelayedAlarm: () => Promise<void>;
  testLongDelayedAlarm: () => Promise<void>;
  testMusicPlay: () => Promise<void>;
  testHaptics: () => Promise<void>;
  checkPermissions: () => Promise<void>;
  clearAllNotifications: () => Promise<void>;
}

interface DevTestButtonsContentProps {
  uiColors: UIColors;
  isLoading: string | null;
  testFunctions: TestFunctions;
}

// Helper to create button styles
const createButtonStyles = (uiColors: UIColors, isLoading: string | null) => {
  const buttonStyle = StyleSheet.flatten([
    styles.testButton,
    {
      backgroundColor: `${uiColors.primary}20`,
      borderColor: uiColors.primary,
    },
  ]);

  const loadingButtonStyle = StyleSheet.flatten([
    buttonStyle,
    { opacity: 0.5 },
  ]);

  return {
    getButtonStyle: (loadingKey: string) =>
      isLoading === loadingKey ? loadingButtonStyle : buttonStyle,
  };
};

const DevTestButtonsContent: React.FC<DevTestButtonsContentProps> = ({
  uiColors,
  isLoading,
  testFunctions,
}) => {
  const { getButtonStyle } = createButtonStyles(uiColors, isLoading);

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: uiColors.primary }]}>
        🧪 Development Test Tools
      </Text>

      <ScrollView
        style={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        <NotificationSection
          isLoading={isLoading}
          getButtonStyle={getButtonStyle}
          testFunctions={testFunctions}
        />

        <AudioSection
          isLoading={isLoading}
          getButtonStyle={getButtonStyle}
          testFunctions={testFunctions}
        />

        <FeedbackSection
          isLoading={isLoading}
          getButtonStyle={getButtonStyle}
          testFunctions={testFunctions}
        />

        <UtilitySection
          isLoading={isLoading}
          getButtonStyle={getButtonStyle}
          testFunctions={testFunctions}
        />
      </ScrollView>
    </View>
  );
};

// Section components
const NotificationSection: React.FC<{
  isLoading: string | null;
  getButtonStyle: (key: string) => Record<string, unknown>;
  testFunctions: TestFunctions;
}> = ({ isLoading, getButtonStyle, testFunctions }) => (
  <>
    <Text style={styles.sectionTitle}>📱 Notifications</Text>

    <GlassButton
      title={
        isLoading === 'notification'
          ? 'Sending...'
          : '🔔 Test Immediate Notification'
      }
      variant="secondary"
      size="medium"
      onPress={testFunctions.testImmediateNotification}
      disabled={isLoading === 'notification'}
      style={getButtonStyle('notification')}
    />

    <GlassButton
      title={isLoading === 'alarm' ? 'Setting...' : '⏰ Test 5s Delayed Alarm'}
      variant="secondary"
      size="medium"
      onPress={testFunctions.testDelayedAlarm}
      disabled={isLoading === 'alarm'}
      style={getButtonStyle('alarm')}
    />

    <GlassButton
      title={
        isLoading === 'long-alarm' ? 'Setting...' : '⏰ Test 30s Delayed Alarm'
      }
      variant="secondary"
      size="medium"
      onPress={testFunctions.testLongDelayedAlarm}
      disabled={isLoading === 'long-alarm'}
      style={getButtonStyle('long-alarm')}
    />
  </>
);

const AudioSection: React.FC<{
  isLoading: string | null;
  getButtonStyle: (key: string) => Record<string, unknown>;
  testFunctions: TestFunctions;
}> = ({ isLoading, getButtonStyle, testFunctions }) => (
  <>
    <Text style={styles.sectionTitle}>🎵 Audio</Text>

    <GlassButton
      title={isLoading === 'music' ? 'Playing...' : '🎶 Test Music Play'}
      variant="secondary"
      size="medium"
      onPress={testFunctions.testMusicPlay}
      disabled={isLoading === 'music'}
      style={getButtonStyle('music')}
    />
  </>
);

const FeedbackSection: React.FC<{
  isLoading: string | null;
  getButtonStyle: (key: string) => Record<string, unknown>;
  testFunctions: TestFunctions;
}> = ({ isLoading, getButtonStyle, testFunctions }) => (
  <>
    <Text style={styles.sectionTitle}>📳 Feedback</Text>

    <GlassButton
      title={isLoading === 'haptics' ? 'Testing...' : '📳 Test Haptic Patterns'}
      variant="secondary"
      size="medium"
      onPress={testFunctions.testHaptics}
      disabled={isLoading === 'haptics'}
      style={getButtonStyle('haptics')}
    />
  </>
);

const UtilitySection: React.FC<{
  isLoading: string | null;
  getButtonStyle: (key: string) => Record<string, unknown>;
  testFunctions: TestFunctions;
}> = ({ isLoading, getButtonStyle, testFunctions }) => (
  <>
    <Text style={styles.sectionTitle}>🛠️ Utilities</Text>

    <GlassButton
      title={
        isLoading === 'permissions' ? 'Checking...' : '🔒 Check Permissions'
      }
      variant="secondary"
      size="medium"
      onPress={testFunctions.checkPermissions}
      disabled={isLoading === 'permissions'}
      style={getButtonStyle('permissions')}
    />

    <GlassButton
      title={
        isLoading === 'clear' ? 'Clearing...' : '🗑️ Clear All Notifications'
      }
      variant="secondary"
      size="medium"
      onPress={testFunctions.clearAllNotifications}
      disabled={isLoading === 'clear'}
      style={getButtonStyle('clear')}
    />
  </>
);

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    borderRadius: 16,
    padding: 16,
    margin: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 16,
  },
  scrollContainer: {
    maxHeight: 400,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '500',
    marginTop: 16,
    marginBottom: 8,
    opacity: 0.8,
    color: '#FFFFFF',
  },
  testButton: {
    marginVertical: 4,
    borderWidth: 1,
  },
});

export default DevTestButtons;
