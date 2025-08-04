import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  SharedValue,
} from 'react-native-reanimated';
import { useUIColors } from '@/hooks/useUIColors.hook';

interface FocusTimerDisplayProps {
  timeLeft: number;
  isActive: boolean;
  isPaused: boolean;
  isBreak: boolean;
  currentCycle: number;
  cycles: number;
  timeOpacity: SharedValue<number>;
  timeScale: SharedValue<number>;
}

const FocusTimerDisplay = React.memo<FocusTimerDisplayProps>(
  ({
    timeLeft,
    isActive,
    isPaused,
    isBreak,
    currentCycle,
    cycles,
    timeOpacity,
    timeScale,
  }) => {
    const uiColors = useUIColors();

    const formatTime = (seconds: number): string => {
      const hours = Math.floor(seconds / 3600);
      const mins = Math.floor((seconds % 3600) / 60);
      const secs = seconds % 60;

      if (hours > 0) {
        return `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
      }
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const timeDisplayAnimatedStyle = useAnimatedStyle(() => ({
      opacity: timeOpacity.value,
      transform: [{ scale: timeScale.value }],
    }));

    return (
      <View style={styles.timerContainer}>
        <Animated.View style={[timeDisplayAnimatedStyle]}>
          <Text style={[styles.timerText, { color: uiColors.text.primary }]}>
            {formatTime(timeLeft)}
          </Text>
        </Animated.View>

        <Text style={[styles.sessionLabel, { color: uiColors.text.secondary }]}>
          {isBreak ? 'Break Time' : 'Focus Session'}
        </Text>

        {isActive && (
          <Text style={[styles.cycleInfo, { color: uiColors.text.tertiary }]}>
            Cycle {currentCycle} of {cycles}
          </Text>
        )}

        {isPaused && (
          <Text
            style={[
              styles.pausedLabel,
              { color: uiColors.colors.accent.secondary },
            ]}
          >
            Paused
          </Text>
        )}
      </View>
    );
  }
);

const styles = StyleSheet.create({
  timerContainer: {
    alignItems: 'center',
    marginVertical: 24,
  },
  timerText: {
    fontSize: 64,
    fontWeight: '200',
    letterSpacing: -2,
    textAlign: 'center',
  },
  sessionLabel: {
    fontSize: 16,
    fontWeight: '500',
    marginTop: 8,
    textAlign: 'center',
  },
  cycleInfo: {
    fontSize: 14,
    marginTop: 4,
    textAlign: 'center',
  },
  pausedLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
  },
});

FocusTimerDisplay.displayName = 'FocusTimerDisplay';

export default FocusTimerDisplay;
