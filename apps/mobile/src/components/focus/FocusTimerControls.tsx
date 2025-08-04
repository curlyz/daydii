import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { TouchableOpacity } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  SharedValue,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useUIColors } from '@/hooks/useUIColors.hook';
import GlassCard from '@/components/ui/layout/Card';
import { Icon } from '@/components';

interface FocusTimerControlsProps {
  isActive: boolean;
  isPaused: boolean;
  onStart: () => void;
  onPause: () => void;
  onStop: () => void;
  progressAnimation: SharedValue<number>;
}

const FocusTimerControls = React.memo<FocusTimerControlsProps>(
  ({ isActive, isPaused, onStart, onPause, onStop, progressAnimation }) => {
    const uiColors = useUIColors();

    const handleStart = () => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      onStart();
    };

    const handlePause = () => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onPause();
    };

    const handleStop = () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      onStop();
    };

    const progressBarStyle = useAnimatedStyle(() => ({
      width: `${progressAnimation.value * 100}%`,
    }));

    const getMainButtonIcon = () => {
      if (!isActive) {
        return 'play';
      }
      if (isPaused) {
        return 'play';
      }
      return 'pause';
    };

    const getMainButtonAction = () => {
      if (!isActive) {
        return handleStart;
      }
      if (isPaused) {
        return handleStart;
      }
      return handlePause;
    };

    return (
      <View style={styles.controlsContainer}>
        {/* Progress Bar */}
        {isActive && (
          <GlassCard variant="darker" style={styles.progressContainer}>
            <View
              style={[
                styles.progressBar,
                { backgroundColor: uiColors.surface.elevated },
              ]}
            >
              <Animated.View
                style={[
                  styles.progressFill,
                  { backgroundColor: uiColors.colors.accent.primary },
                  progressBarStyle,
                ]}
              />
            </View>
          </GlassCard>
        )}

        {/* Control Buttons */}
        <View style={styles.buttonsContainer}>
          {/* Stop Button */}
          {isActive && (
            <TouchableOpacity onPress={handleStop}>
              <GlassCard variant="darker" style={styles.controlButton}>
                <Icon name="square" size={24} color={uiColors.text.secondary} />
              </GlassCard>
            </TouchableOpacity>
          )}

          {/* Main Play/Pause Button */}
          <TouchableOpacity onPress={getMainButtonAction()}>
            <GlassCard
              variant="primary"
              style={
                [
                  styles.mainControlButton,
                  {
                    backgroundColor:
                      isActive && !isPaused
                        ? uiColors.colors.accent.secondary
                        : uiColors.colors.accent.primary,
                  },
                ] as any
              }
            >
              <Icon
                name={getMainButtonIcon()}
                size={32}
                color={uiColors.text.inverse}
              />
            </GlassCard>
          </TouchableOpacity>

          {/* Placeholder for symmetry when no stop button */}
          {!isActive && <View style={styles.controlButton} />}
        </View>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  controlsContainer: {
    alignItems: 'center',
    marginVertical: 24,
  },
  progressContainer: {
    width: '80%',
    marginBottom: 24,
    padding: 4,
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  buttonsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  controlButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainControlButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});

FocusTimerControls.displayName = 'FocusTimerControls';

export default FocusTimerControls;
