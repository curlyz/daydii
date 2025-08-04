import React, { useCallback, useMemo, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import {
  useSharedValue,
  withTiming,
  interpolate,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';

// Hooks
import { useAudioController } from '../hooks/useAudioController.hook';
import { useBackground } from '../contexts/Background.context';
import { useFocusTimer } from '../hooks/useFocusTimer.hook';
import { useUIColors } from '../hooks/useUIColors.hook';

// Components
import FocusTimerDisplay from '../components/focus/FocusTimerDisplay';
import FocusSettings from '../components/focus/FocusSettings';
import FocusVibeSelector from '../components/focus/FocusVibeSelector';
import FocusTimerControls from '../components/focus/FocusTimerControls';
import { AnimatedScrollView } from '../components/ui/layout/ScrollView';

type FocusSound =
  | 'lofi_hip_hop'
  | 'binaural_beats'
  | 'ambient'
  | 'nature'
  | 'off';

const FocusScreen = React.memo(() => {
  const uiColors = useUIColors();
  const { audioState, playPreview, stopPreview } = useAudioController();
  const { setCustomGradient, generateRandomGradient } = useBackground();

  // Animation values - MUST be declared before useAnimatedStyle
  const timeOpacity = useSharedValue(1);
  const timeScale = useSharedValue(1);
  const progressAnimation = useSharedValue(0);

  // Vibe card animation values for long press interactions
  const lofiHipHopScale = useSharedValue(1);
  const binauralBeatsScale = useSharedValue(1);
  const ambientScale = useSharedValue(1);
  const natureScale = useSharedValue(1);
  const offScale = useSharedValue(1);

  const vibeScales = useMemo(
    () => ({
      lofi_hip_hop: lofiHipHopScale,
      binaural_beats: binauralBeatsScale,
      ambient: ambientScale,
      nature: natureScale,
      off: offScale,
    }),
    [lofiHipHopScale, binauralBeatsScale, ambientScale, natureScale, offScale]
  );

  // Zen mode functions
  const enterZenMode = useCallback(() => {
    // Defer background update to avoid useInsertionEffect conflicts
    setTimeout(() => {
      setCustomGradient({
        colors: ['#1a1a2e', '#16213e', '#0f3460'] as const,
        isLiving: true,
        animationType: 'breathing',
      });
    }, 0);
  }, [setCustomGradient]);

  const exitZenMode = useCallback(() => {
    // Defer background update to avoid useInsertionEffect conflicts
    setTimeout(() => {
      generateRandomGradient();
    }, 0);
  }, [generateRandomGradient]);

  // Initialize focus timer with zen mode handlers
  const {
    focusDuration,
    breakDuration,
    focusSound,
    isActive,
    isPaused,
    timeLeft,
    isBreak,
    currentCycle,
    cycles,
    setFocusDuration,
    setBreakDuration,
    setFocusSound,
    startTimer,
    pauseTimer,
    stopTimer,
    mapFocusSoundToAudioType,
  } = useFocusTimer({
    enterZenMode,
    exitZenMode,
    playPreview,
    stopPreview,
    audioState,
  });

  // Handle vibe preview with haptic feedback
  const handleVibePreview = useCallback(
    async (sound: FocusSound) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      if (sound !== 'off') {
        try {
          await playPreview(mapFocusSoundToAudioType(sound));
          // Stop preview after 2 seconds
          setTimeout(async () => {
            try {
              await stopPreview();
            } catch (error) {
              // Cleanup timeout if component unmounts
            }
          }, 2000);
        } catch (error) {
          // Handle preview error silently
        }
      }
    },
    [playPreview, stopPreview, mapFocusSoundToAudioType]
  );

  // Update progress animation
  useEffect(() => {
    const totalDuration = isBreak ? breakDuration * 60 : focusDuration * 60;
    const progress = isActive ? 1 - timeLeft / totalDuration : 0;

    progressAnimation.value = withTiming(progress, { duration: 300 });
  }, [
    timeLeft,
    isActive,
    isBreak,
    focusDuration,
    breakDuration,
    progressAnimation,
  ]);

  // Timer tick animation
  useEffect(() => {
    if (isActive && !isPaused) {
      const interval = setInterval(() => {
        timeScale.value = withTiming(0.98, { duration: 100 }, () => {
          timeScale.value = withTiming(1, { duration: 100 });
        });
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [isActive, isPaused, timeScale]);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: uiColors.background.primary },
      ]}
    >
      <StatusBar style="light" backgroundColor="transparent" translucent />

      <AnimatedScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Timer Display */}
        <FocusTimerDisplay
          timeLeft={timeLeft}
          isActive={isActive}
          isPaused={isPaused}
          isBreak={isBreak}
          currentCycle={currentCycle}
          cycles={cycles}
          timeOpacity={timeOpacity}
          timeScale={timeScale}
        />

        {/* Timer Controls */}
        <FocusTimerControls
          isActive={isActive}
          isPaused={isPaused}
          onStart={startTimer}
          onPause={pauseTimer}
          onStop={stopTimer}
          progressAnimation={progressAnimation}
        />

        {/* Vibe Selector */}
        <FocusVibeSelector
          focusSound={focusSound}
          onSoundChange={setFocusSound}
          onPreviewPlay={handleVibePreview}
          vibeScales={vibeScales}
        />

        {/* Settings */}
        <FocusSettings
          focusDuration={focusDuration}
          breakDuration={breakDuration}
          onFocusDurationChange={setFocusDuration}
          onBreakDurationChange={setBreakDuration}
          isActive={isActive}
        />
      </AnimatedScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingTop: 60, // Account for status bar
    paddingBottom: 40,
  },
});

FocusScreen.displayName = 'FocusScreen';

export default FocusScreen;
