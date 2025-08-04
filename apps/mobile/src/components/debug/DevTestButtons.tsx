import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Haptics from 'expo-haptics';
import { GlassButton } from '../ui/layout/Card';
import { useUIColors } from '@/hooks/useUIColors.hook';
import { logger } from '@/services/logger';

// Audio service available for future use
// import { audioController } from '@/services/audio/AudioController.service';

interface DevTestButtonsProps {
  visible?: boolean;
}

const DevTestButtons: React.FC<DevTestButtonsProps> = ({
  visible = __DEV__,
}) => {
  const uiColors = useUIColors();
  const [isLoading, setIsLoading] = useState<string | null>(null);

  // Don't render in production
  if (!visible) return null;

  const showAlert = (title: string, message: string) => {
    Alert.alert(title, message, [{ text: 'OK' }]);
  };

  const setLoadingState = (action: string | null) => {
    setIsLoading(action);
    if (action) {
      // Auto-clear loading state after 3 seconds
      setTimeout(() => setIsLoading(null), 3000);
    }
  };

  // Test immediate notification
  const testImmediateNotification = async () => {
    try {
      setLoadingState('notification');
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      await Notifications.scheduleNotificationAsync({
        content: {
          title: '🧪 Test Notification',
          body: 'This is a test notification from Daydii Dev Tools',
          sound: true,
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: null, // Immediate
      });

      showAlert('✅ Success', 'Immediate notification sent!');
    } catch (error) {
      logger.error('Notification test failed', error);
      showAlert('❌ Error', `Failed to send notification: ${error}`);
    } finally {
      setLoadingState(null);
    }
  };

  // Test delayed alarm (5 seconds)
  const testDelayedAlarm = async () => {
    try {
      setLoadingState('alarm');
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: '⏰ Test Alarm',
          body: 'Wake up! This is your test alarm',
          sound: true,
          priority: Notifications.AndroidNotificationPriority.MAX,
          categoryIdentifier: 'alarm',
        },
        trigger: {
          type: 'timeInterval',
          seconds: 5, // 5-second delay
        } as Notifications.NotificationTriggerInput,
      });

      showAlert(
        '⏰ Alarm Set',
        `Alarm will trigger in 5 seconds\\nID: ${notificationId}`
      );
    } catch (error) {
      logger.error('Alarm test failed', error);
      showAlert('❌ Error', `Failed to set alarm: ${error}`);
    } finally {
      setLoadingState(null);
    }
  };

  // Test delayed alarm (30 seconds)
  const testLongDelayedAlarm = async () => {
    try {
      setLoadingState('long-alarm');
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: '⏰ Extended Test Alarm',
          body: 'This is your 30-second delayed test alarm',
          sound: true,
          priority: Notifications.AndroidNotificationPriority.MAX,
          categoryIdentifier: 'alarm',
        },
        trigger: {
          type: 'timeInterval',
          seconds: 30, // 30-second delay
        } as Notifications.NotificationTriggerInput,
      });

      showAlert(
        '⏰ Long Alarm Set',
        `Alarm will trigger in 30 seconds\\nID: ${notificationId}`
      );
    } catch (error) {
      logger.error('Long alarm test failed', error);
      showAlert('❌ Error', `Failed to set long alarm: ${error}`);
    } finally {
      setLoadingState(null);
    }
  };

  // Test music playback
  const testMusicPlay = async () => {
    try {
      setLoadingState('music');
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      // Test with a simple system sound first
      showAlert('🎵 Music Test', 'Attempting to play test audio...');

      // You can replace this with actual audio file testing when AudioController is properly configured
      // const audioController = AudioController.getInstance();
      // await audioController.playSound('test-wake-up', { loop: false });
    } catch (error) {
      logger.error('Music test failed', error);
      showAlert('❌ Error', `Failed to play music: ${error}`);
    } finally {
      setLoadingState(null);
    }
  };

  // Test haptic feedback patterns
  const testHaptics = async () => {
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

  // Clear all scheduled notifications
  const clearAllNotifications = async () => {
    try {
      setLoadingState('clear');

      await Notifications.cancelAllScheduledNotificationsAsync();
      await Notifications.dismissAllNotificationsAsync();

      showAlert('🗑️ Cleared', 'All notifications cleared!');
    } catch (error) {
      logger.error('Clear notifications failed', error);
      showAlert('❌ Error', `Failed to clear notifications: ${error}`);
    } finally {
      setLoadingState(null);
    }
  };

  // Show notification permissions status
  const checkPermissions = async () => {
    try {
      setLoadingState('permissions');

      const { status } = await Notifications.getPermissionsAsync();
      const settings = await Notifications.getDevicePushTokenAsync();

      showAlert(
        '🔒 Permissions Status',
        `Status: ${status}\\nPush token: ${settings ? 'Available' : 'Not available'}`
      );
    } catch (error) {
      logger.error('Permission check failed', error);
      showAlert('❌ Error', `Failed to check permissions: ${error}`);
    } finally {
      setLoadingState(null);
    }
  };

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

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: uiColors.primary }]}>
        🧪 Development Test Tools
      </Text>

      <ScrollView
        style={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Notifications Section */}
        <Text style={styles.sectionTitle}>📱 Notifications</Text>

        <GlassButton
          title={
            isLoading === 'notification'
              ? 'Sending...'
              : '🔔 Test Immediate Notification'
          }
          variant="secondary"
          size="medium"
          onPress={testImmediateNotification}
          disabled={isLoading === 'notification'}
          style={
            isLoading === 'notification' ? loadingButtonStyle : buttonStyle
          }
        />

        <GlassButton
          title={
            isLoading === 'alarm' ? 'Setting...' : '⏰ Test 5s Delayed Alarm'
          }
          variant="secondary"
          size="medium"
          onPress={testDelayedAlarm}
          disabled={isLoading === 'alarm'}
          style={isLoading === 'alarm' ? loadingButtonStyle : buttonStyle}
        />

        <GlassButton
          title={
            isLoading === 'long-alarm'
              ? 'Setting...'
              : '⏰ Test 30s Delayed Alarm'
          }
          variant="secondary"
          size="medium"
          onPress={testLongDelayedAlarm}
          disabled={isLoading === 'long-alarm'}
          style={isLoading === 'long-alarm' ? loadingButtonStyle : buttonStyle}
        />

        {/* Audio Section */}
        <Text style={styles.sectionTitle}>🎵 Audio</Text>

        <GlassButton
          title={isLoading === 'music' ? 'Playing...' : '🎶 Test Music Play'}
          variant="secondary"
          size="medium"
          onPress={testMusicPlay}
          disabled={isLoading === 'music'}
          style={isLoading === 'music' ? loadingButtonStyle : buttonStyle}
        />

        {/* Feedback Section */}
        <Text style={styles.sectionTitle}>📳 Feedback</Text>

        <GlassButton
          title={
            isLoading === 'haptics' ? 'Testing...' : '📳 Test Haptic Patterns'
          }
          variant="secondary"
          size="medium"
          onPress={testHaptics}
          disabled={isLoading === 'haptics'}
          style={isLoading === 'haptics' ? loadingButtonStyle : buttonStyle}
        />

        {/* Utility Section */}
        <Text style={styles.sectionTitle}>🛠️ Utilities</Text>

        <GlassButton
          title={
            isLoading === 'permissions' ? 'Checking...' : '🔒 Check Permissions'
          }
          variant="secondary"
          size="medium"
          onPress={checkPermissions}
          disabled={isLoading === 'permissions'}
          style={isLoading === 'permissions' ? loadingButtonStyle : buttonStyle}
        />

        <GlassButton
          title={
            isLoading === 'clear' ? 'Clearing...' : '🗑️ Clear All Notifications'
          }
          variant="secondary"
          size="medium"
          onPress={clearAllNotifications}
          disabled={isLoading === 'clear'}
          style={isLoading === 'clear' ? loadingButtonStyle : buttonStyle}
        />
      </ScrollView>
    </View>
  );
};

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
