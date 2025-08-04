import React, { useState, useRef, useEffect, useCallback } from 'react';
import { logger } from '@/services/logger';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withSequence,
  interpolate,
  runOnJS,
} from 'react-native-reanimated';

import { StatusBar } from 'expo-status-bar';
import { Icon } from '@/components';
import * as Haptics from 'expo-haptics';
import { useAudioController } from '../hooks/useAudioController.hook';
import { useBackground } from '../contexts/Background.context';
import GlassCard from '../components/ui/layout/Card';
import { useUIColors } from '../hooks/useUIColors.hook';

const FocusScreen: React.FC = () => {
  // Dynamic colors based on background
  const uiColors = useUIColors();

  // Animation values - MUST be declared before useAnimatedStyle
  const timeOpacity = useSharedValue(1);
  const timeScale = useSharedValue(1);
  const progressAnimation = useSharedValue(0);

  // Vibe card animation values for long press interactions
  const vibeScales = {
    lofi_hip_hop: useSharedValue(1),
    binaural_beats: useSharedValue(1),
    ambient: useSharedValue(1),
    nature: useSharedValue(1),
    off: useSharedValue(1),
  };

  // Animated styles
  const timeDisplayAnimatedStyle = useAnimatedStyle(() => {
    return {
      opacity: timeOpacity.value,
      transform: [{ scale: timeScale.value }],
    };
  });

  const progressBarAnimatedStyle = useAnimatedStyle(() => {
    const width = interpolate(progressAnimation.value, [0, 1], [0, 100]);
    return {
      width: `${width}%`,
    };
  });

  const lofiAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: vibeScales.lofi_hip_hop.value }],
    };
  });

  const binauralAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: vibeScales.binaural_beats.value }],
    };
  });

  const ambientAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: vibeScales.ambient.value }],
    };
  });

  const natureAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: vibeScales.nature.value }],
    };
  });

  const offAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: vibeScales.off.value }],
    };
  });

  // Audio controller for focus sounds
  const { audioState, playPreview, stopPreview } = useAudioController();

  // Background controller for zen mode
  const { setCustomGradient, generateRandomGradient } = useBackground();

  const subtleHaptic = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const deepHaptic = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  };

  const forceHaptic = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid);
  };

  const animateVibePress = (vibeKey: string, scale: number) => {
    vibeScales[vibeKey as keyof typeof vibeScales].value = withSpring(scale, {
      damping: 15,
      stiffness: 300,
    });
  };

  const handleVibeLongPress = async (vibeKey: string) => {
    forceHaptic(); // Strong haptic feedback for long press

    // Play a 2-second audio preview if the vibe has audio
    if (vibeKey !== 'off') {
      try {
        await playPreview(mapFocusSoundToAudioType(vibeKey));
        // Stop preview after 2 seconds
        const timeoutId = setTimeout(() => {
          stopPreview().catch(() => {});
        }, 2000);
        // Cleanup timeout if component unmounts
        return () => clearTimeout(timeoutId);
      } catch (error) {
        if (__DEV__) {
          logger.error('Failed to play vibe preview', error);
        }
      }
    }
  };

  const handleVibePress = (vibeKey: string) => {
    subtleHaptic();
    setFocusSound(
      vibeKey as
        | 'lofi_hip_hop'
        | 'binaural_beats'
        | 'ambient'
        | 'nature'
        | 'off'
    );
  };

  // Simplified background management functions
  const enterZenMode = useCallback(() => {
    // Defer background update to avoid useInsertionEffect conflicts
    const timeoutId = setTimeout(() => {
      setCustomGradient({
        colors: ['#000000', '#1a1a1a'] as const,
        start: { x: 0, y: 0 },
        end: { x: 0, y: 1 },
      });
    }, 0);
    return () => clearTimeout(timeoutId);
  }, [setCustomGradient]);

  const exitZenMode = useCallback(() => {
    // Defer background update to avoid useInsertionEffect conflicts
    const timeoutId = setTimeout(() => {
      generateRandomGradient();
    }, 0);
    return () => clearTimeout(timeoutId);
  }, [generateRandomGradient]);

  // Map new focus sound types to existing audio controller types
  const mapFocusSoundToAudioType = (focusSound: string) => {
    switch (focusSound) {
      case 'lofi_hip_hop':
      case 'binaural_beats':
      case 'ambient':
        return 'music';
      case 'nature':
        return 'rain_sounds';
      default:
        return 'music';
    }
  };

  // Pomodoro configuration
  const [focusDuration, setFocusDuration] = useState(25);
  const [breakDuration, setBreakDuration] = useState(5);
  const longBreakDuration = 15;
  const [focusSound, setFocusSound] = useState<
    'lofi_hip_hop' | 'binaural_beats' | 'ambient' | 'nature' | 'off'
  >('lofi_hip_hop');

  // Timer state
  const [isActive, setIsActive] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [timeLeft, setTimeLeft] = useState(focusDuration * 60);
  const [isBreak, setIsBreak] = useState(false);

  // Pomodoro cycle tracking
  const [currentCycle, setCurrentCycle] = useState(1);
  const [, setCompletedCycles] = useState(0);
  const cycles = 4; // Total cycles for a complete pomodoro session

  // Ref to store the latest handleTimerComplete function
  const handleTimerCompleteRef = useRef<(() => void) | null>(null);

  // Available focus durations in minutes
  const FOCUS_DURATIONS = [15, 20, 25, 30, 35, 40, 45, 50, 60];
  const BREAK_DURATIONS = [5, 10, 15, 20];

  // Handle timer completion
  const handleTimerComplete = useCallback(async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    // Stop current audio
    if (audioState.isPlaying) {
      try {
        await stopPreview();
      } catch (error) {
        if (__DEV__) {
          logger.error('Failed to stop audio on timer complete', error);
        }
      }
    }

    if (isBreak) {
      // Break complete, start next focus session
      setIsBreak(false);
      setTimeLeft(focusDuration * 60);
      setCurrentCycle(prev => prev + 1);

      // Enter zen mode for new focus session
      enterZenMode();

      // Start focus sound for new focus session
      if (focusSound !== 'off') {
        try {
          await playPreview(mapFocusSoundToAudioType(focusSound));
        } catch (error) {
          if (__DEV__) {
            logger.error('Failed to start focus sound after break', error);
          }
        }
      }
    } else {
      // Focus session complete
      setCompletedCycles(prev => prev + 1);

      if (currentCycle >= cycles) {
        // All cycles complete - exit zen mode
        setIsActive(false);
        setCurrentCycle(1);
        setCompletedCycles(0);
        exitZenMode();
        return;
      }

      // Start break (no sound during breaks) - exit zen mode
      setIsBreak(true);
      exitZenMode();
      const breakTime =
        currentCycle % 4 === 0 ? longBreakDuration : breakDuration;
      setTimeLeft(breakTime * 60);
    }
  }, [
    isBreak,
    focusDuration,
    currentCycle,
    cycles,
    longBreakDuration,
    breakDuration,
    focusSound,
    audioState.isPlaying,
    stopPreview,
    playPreview,
    enterZenMode,
    exitZenMode,
  ]);

  // Update ref with latest handleTimerComplete function
  handleTimerCompleteRef.current = handleTimerComplete;

  // Timer effect
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;

    if (isActive && !isPaused && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(time => {
          if (time <= 1) {
            // Use ref to avoid dependency on handleTimerComplete function
            handleTimerCompleteRef.current?.();
            return 0;
          }
          return time - 1;
        });
      }, 1000);
    } else if (timeLeft === 0) {
      setIsActive(false);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [isActive, isPaused, timeLeft]); // Remove handleTimerComplete dependency

  // Update progress animation
  useEffect(() => {
    const totalDuration = isBreak
      ? (currentCycle % 4 === 0 ? longBreakDuration : breakDuration) * 60
      : focusDuration * 60;
    const progress = 1 - timeLeft / totalDuration;

    progressAnimation.value = withTiming(progress, {
      duration: 100,
    });
  }, [
    timeLeft,
    isBreak,
    focusDuration,
    breakDuration,
    longBreakDuration,
    currentCycle,
    progressAnimation,
  ]);

  // Cleanup on unmount
  useEffect(() => {
    // Cleanup: exit zen mode when component unmounts (user navigates away)
    return () => {
      if (isActive && !isBreak && !isPaused) {
        // If user navigates away during an active focus session, exit zen mode
        exitZenMode();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, isBreak, isPaused]); // Exclude exitZenMode to prevent infinite loops

  const changeFocusDuration = (direction: 'prev' | 'next') => {
    if (isActive) {
      return;
    }

    subtleHaptic();

    const currentIndex = FOCUS_DURATIONS.indexOf(focusDuration);
    let newIndex;

    if (direction === 'next') {
      newIndex =
        currentIndex < FOCUS_DURATIONS.length - 1 ? currentIndex + 1 : 0;
    } else {
      newIndex =
        currentIndex > 0 ? currentIndex - 1 : FOCUS_DURATIONS.length - 1;
    }

    animateTimeChange(() => {
      const newDuration = FOCUS_DURATIONS[newIndex];
      if (newDuration !== undefined) {
        setFocusDuration(newDuration);
        if (!isActive) {
          setTimeLeft(newDuration * 60);
        }
      }
    });
  };

  const changeBreakDuration = (direction: 'prev' | 'next') => {
    if (isActive) {
      return;
    }

    subtleHaptic();

    const currentIndex = BREAK_DURATIONS.indexOf(breakDuration);
    let newIndex;

    if (direction === 'next') {
      newIndex =
        currentIndex < BREAK_DURATIONS.length - 1 ? currentIndex + 1 : 0;
    } else {
      newIndex =
        currentIndex > 0 ? currentIndex - 1 : BREAK_DURATIONS.length - 1;
    }

    animateTimeChange(() => {
      const newDuration = BREAK_DURATIONS[newIndex];
      if (newDuration !== undefined) {
        setBreakDuration(newDuration);
      }
    });
  };

  const animateTimeChange = (callback: () => void) => {
    timeOpacity.value = withSequence(
      withTiming(0.3, { duration: 100 }),
      withTiming(1, { duration: 150 })
    );
    timeScale.value = withSequence(
      withTiming(0.95, { duration: 100 }),
      withTiming(1, { duration: 150 }, () => {
        runOnJS(callback)();
      })
    );
  };

  const startTimer = async () => {
    subtleHaptic();
    setIsActive(true);
    setIsPaused(false);

    // Enter zen mode when focus timer starts
    if (!isBreak) {
      enterZenMode();
    }

    // Start focus sound if enabled
    if (focusSound !== 'off' && !isBreak) {
      try {
        await playPreview(mapFocusSoundToAudioType(focusSound));
      } catch (error) {
        if (__DEV__) {
          logger.error('Failed to start focus sound', error);
        }
      }
    }
  };

  const pauseTimer = async () => {
    subtleHaptic();

    if (!isPaused) {
      // Pausing - exit zen mode and stop audio if playing
      if (!isBreak) {
        exitZenMode();
      }
      if (audioState.isPlaying && !isBreak) {
        try {
          await stopPreview();
        } catch (error) {
          if (__DEV__) {
            logger.error('Failed to pause focus sound', error);
          }
        }
      }
    } else {
      // Resuming - enter zen mode and restart audio if focus sound enabled
      if (!isBreak) {
        enterZenMode();
      }
      if (focusSound !== 'off' && !isBreak) {
        try {
          await playPreview(mapFocusSoundToAudioType(focusSound));
        } catch (error) {
          if (__DEV__) {
            logger.error('Failed to resume focus sound', error);
          }
        }
      }
    }

    setIsPaused(!isPaused);
  };

  const resetTimer = async () => {
    subtleHaptic();

    // Exit zen mode when timer is reset
    exitZenMode();

    // Stop any playing audio
    if (audioState.isPlaying) {
      try {
        await stopPreview();
      } catch (error) {
        if (__DEV__) {
          logger.error('Failed to stop audio on reset', error);
        }
      }
    }

    setIsActive(false);
    setIsPaused(false);
    setTimeLeft(focusDuration * 60);
    setCurrentCycle(1);
    setIsBreak(false);
    setCompletedCycles(0);
    progressAnimation.value = 0;
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    return `${mins}m`;
  };

  const getTimerTitle = (): string => {
    if (isBreak) {
      return 'Break Time';
    }
    return 'Focus Time';
  };

  const getTimerSubtitle = (): string => {
    if (isPaused) {
      return 'paused ~ take a moment';
    }
    if (isActive) {
      if (isBreak) {
        return 'rest ~ let your mind wander';
      }
      return 'breathe ~ find your flow';
    }
    return 'ready when you are ~ no rush';
  };

  return (
    <View style={styles.screenContent}>
      <StatusBar style="light" />
      <View style={styles.content}>
        {/* Hero Timer Section */}
        <View style={styles.heroSection}>
          <Text style={styles.timerTitle}>{getTimerTitle()}</Text>

          <View style={styles.timerContainer}>
            {/* Timer Display */}
            <Animated.View
              style={[styles.timeDisplay, timeDisplayAnimatedStyle]}
            >
              <Text style={styles.timeText}>{formatTime(timeLeft)}</Text>
              <Text style={styles.timerSubtitle}>{getTimerSubtitle()}</Text>
            </Animated.View>

            {/* Horizontal Progress Bar */}
            <View style={styles.horizontalProgressContainer}>
              <View style={styles.progressBarBackground} />
              <Animated.View
                style={[
                  styles.progressBarFill,
                  isBreak ? styles.progressBarBreak : styles.progressBarFocus,
                  progressBarAnimatedStyle,
                ]}
              />
            </View>
          </View>

          {/* Primary Action */}
          <View style={styles.primaryAction}>
            {!isActive ? (
              <TouchableOpacity
                style={styles.zenStartButton}
                onPress={startTimer}
                activeOpacity={0.8}
              >
                <View style={styles.zenButtonContent}>
                  <View style={styles.zenButtonIcon}>
                    <Ionicons
                      name="play"
                      size={20}
                      color="rgba(245, 241, 232, 0.9)"
                    />
                  </View>
                  <Text style={styles.zenStartButtonText}>Begin</Text>
                </View>
              </TouchableOpacity>
            ) : (
              <View style={styles.activeControls}>
                <TouchableOpacity
                  style={[styles.controlButtonSecondary, styles.whiteButton]}
                  onPress={pauseTimer}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={isPaused ? 'play' : 'pause'}
                    size={24}
                    color={uiColors.backgroundPrimary}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.controlButtonSecondary, styles.whiteButton]}
                  onPress={resetTimer}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="refresh"
                    size={24}
                    color={uiColors.backgroundPrimary}
                  />
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>

        {/* Configuration Section - Only show when timer is not active */}
        {!isActive && (
          <>
            {/* Focus Duration */}
            <View style={styles.section}>
              <Text style={styles.questionText}>Focus session duration</Text>
              <View style={styles.timePickerContainer}>
                <TouchableOpacity
                  style={[
                    styles.timeArrow,
                    {
                      backgroundColor: `${uiColors.primary}30`,
                      borderColor: uiColors.primary,
                    },
                  ]}
                  onPress={() => changeFocusDuration('prev')}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.arrowText, { color: uiColors.primary }]}>
                    ‹
                  </Text>
                </TouchableOpacity>

                <View style={styles.timeDisplayConfig}>
                  <Text style={styles.selectedTime}>{focusDuration} min</Text>
                </View>

                <TouchableOpacity
                  style={[
                    styles.timeArrow,
                    {
                      backgroundColor: `${uiColors.primary}30`,
                      borderColor: uiColors.primary,
                    },
                  ]}
                  onPress={() => changeFocusDuration('next')}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.arrowText, { color: uiColors.primary }]}>
                    ›
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Break Duration */}
            <View style={styles.section}>
              <Text style={styles.questionText}>Short break duration</Text>
              <View style={styles.timePickerContainer}>
                <TouchableOpacity
                  style={[
                    styles.timeArrow,
                    {
                      backgroundColor: `${uiColors.primary}30`,
                      borderColor: uiColors.primary,
                    },
                  ]}
                  onPress={() => changeBreakDuration('prev')}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.arrowText, { color: uiColors.primary }]}>
                    ‹
                  </Text>
                </TouchableOpacity>

                <View style={styles.timeDisplayConfig}>
                  <Text style={styles.selectedTime}>{breakDuration} min</Text>
                </View>

                <TouchableOpacity
                  style={[
                    styles.timeArrow,
                    {
                      backgroundColor: `${uiColors.primary}30`,
                      borderColor: uiColors.primary,
                    },
                  ]}
                  onPress={() => changeBreakDuration('next')}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.arrowText, { color: uiColors.primary }]}>
                    ›
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Focus Vibe Selection */}
            <View style={styles.section}>
              <Text style={styles.questionText}>Set your mental space</Text>
              <Text style={styles.vibeSubtitle}>
                Choose the atmosphere that helps you enter deep focus
              </Text>
              <View style={styles.vibeGrid}>
                {/* Gentle Warmth */}
                <Animated.View
                  style={[
                    styles.vibeCard,
                    styles.vibeWarmth,
                    focusSound === 'lofi_hip_hop' && styles.vibeSelected,
                    lofiAnimatedStyle,
                  ]}
                >
                  <Pressable
                    style={styles.vibeCardContent}
                    onPress={() => handleVibePress('lofi_hip_hop')}
                    onLongPress={() => handleVibeLongPress('lofi_hip_hop')}
                    onPressIn={() => {
                      deepHaptic();
                      animateVibePress('lofi_hip_hop', 0.95);
                    }}
                    onPressOut={() => animateVibePress('lofi_hip_hop', 1)}
                  >
                    <View style={styles.vibeIconContainer}>
                      <Ionicons name="sunny" size={32} color="#FFB366" />
                    </View>
                    <Text style={styles.vibePrimaryText}>Gentle Warmth</Text>
                    <Text style={styles.vibeSecondaryText}>
                      Cozy beats that wrap around your thoughts
                    </Text>
                    <Text style={styles.vibeTechText}>Lo-fi hip hop</Text>
                  </Pressable>
                </Animated.View>

                {/* Deep Resonance */}
                <Animated.View
                  style={[
                    styles.vibeCard,
                    styles.vibeResonance,
                    focusSound === 'binaural_beats' && styles.vibeSelected,
                    binauralAnimatedStyle,
                  ]}
                >
                  <Pressable
                    style={styles.vibeCardContent}
                    onPress={() => handleVibePress('binaural_beats')}
                    onLongPress={() => handleVibeLongPress('binaural_beats')}
                    onPressIn={() => {
                      deepHaptic();
                      animateVibePress('binaural_beats', 0.95);
                    }}
                    onPressOut={() => animateVibePress('binaural_beats', 1)}
                  >
                    <View style={styles.vibeIconContainer}>
                      <Ionicons
                        name="radio-outline"
                        size={32}
                        color="#9D4EDD"
                      />
                    </View>
                    <Text style={styles.vibePrimaryText}>Deep Resonance</Text>
                    <Text style={styles.vibeSecondaryText}>
                      Frequencies that sync with your brainwaves
                    </Text>
                    <Text style={styles.vibeTechText}>Binaural beats</Text>
                  </Pressable>
                </Animated.View>

                {/* Floating Space */}
                <Animated.View
                  style={[
                    styles.vibeCard,
                    styles.vibeFloating,
                    focusSound === 'ambient' && styles.vibeSelected,
                    ambientAnimatedStyle,
                  ]}
                >
                  <Pressable
                    style={styles.vibeCardContent}
                    onPress={() => handleVibePress('ambient')}
                    onLongPress={() => handleVibeLongPress('ambient')}
                    onPressIn={() => {
                      deepHaptic();
                      animateVibePress('ambient', 0.95);
                    }}
                    onPressOut={() => animateVibePress('ambient', 1)}
                  >
                    <View style={styles.vibeIconContainer}>
                      <Ionicons name="cloudy-night" size={32} color="#48CAE4" />
                    </View>
                    <Text style={styles.vibePrimaryText}>Floating Space</Text>
                    <Text style={styles.vibeSecondaryText}>
                      Weightless atmospheres that lift your mind
                    </Text>
                    <Text style={styles.vibeTechText}>Ambient soundscapes</Text>
                  </Pressable>
                </Animated.View>

                {/* Natural Flow */}
                <Animated.View
                  style={[
                    styles.vibeCard,
                    styles.vibeNature,
                    focusSound === 'nature' && styles.vibeSelected,
                    natureAnimatedStyle,
                  ]}
                >
                  <Pressable
                    style={styles.vibeCardContent}
                    onPress={() => handleVibePress('nature')}
                    onLongPress={() => handleVibeLongPress('nature')}
                    onPressIn={() => {
                      deepHaptic();
                      animateVibePress('nature', 0.95);
                    }}
                    onPressOut={() => animateVibePress('nature', 1)}
                  >
                    <View style={styles.vibeIconContainer}>
                      <Ionicons name="water" size={32} color="#06D6A0" />
                    </View>
                    <Text style={styles.vibePrimaryText}>Natural Flow</Text>
                    <Text style={styles.vibeSecondaryText}>
                      Organic rhythms that ground your energy
                    </Text>
                    <Text style={styles.vibeTechText}>Nature sounds</Text>
                  </Pressable>
                </Animated.View>

                {/* Pure Clarity */}
                <Animated.View
                  style={[
                    styles.vibeCard,
                    styles.vibeClarity,
                    focusSound === 'off' && styles.vibeSelected,
                    offAnimatedStyle,
                  ]}
                >
                  <Pressable
                    style={styles.vibeCardContent}
                    onPress={() => handleVibePress('off')}
                    onLongPress={() => handleVibeLongPress('off')}
                    onPressIn={() => {
                      deepHaptic();
                      animateVibePress('off', 0.95);
                    }}
                    onPressOut={() => animateVibePress('off', 1)}
                  >
                    <View style={styles.vibeIconContainer}>
                      <Ionicons name="infinite" size={32} color="#F8F9FA" />
                    </View>
                    <Text style={styles.vibePrimaryText}>Pure Clarity</Text>
                    <Text style={styles.vibeSecondaryText}>
                      The pristine power of complete silence
                    </Text>
                    <Text style={styles.vibeTechText}>No audio</Text>
                  </Pressable>
                </Animated.View>
              </View>
            </View>
          </>
        )}

        {/* Lofi Focus Info */}
        <GlassCard variant="default" depth={2} style={styles.infoCard}>
          <Text style={styles.cardTitle}>Lofi Focus Sessions</Text>
          <Text style={styles.cardContent}>
            Work in gentle {focusDuration}-minute intervals, then take a{' '}
            {breakDuration}-minute break to breathe. Let the rhythm guide your
            productivity ~ no pressure, just flow.
          </Text>
        </GlassCard>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  // Base Layout
  screenContent: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 120,
  },

  // Hero Timer Section
  heroSection: {
    alignItems: 'center',
    marginBottom: 48,
  },
  timerTitle: {
    fontSize: 24,
    fontWeight: '300',
    color: '#F5F1E8',
    marginBottom: 32,
    textAlign: 'center',
    letterSpacing: 1,
    textShadowColor: 'rgba(139, 111, 71, 0.4)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
    fontStyle: 'italic',
  },

  // Timer Container
  timerContainer: {
    alignItems: 'center',
    marginBottom: 32,
    width: '100%',
    paddingHorizontal: 20,
  },
  timeDisplay: {
    alignItems: 'center',
  },
  timeText: {
    fontSize: 36,
    fontWeight: '300',
    color: '#F5F1E8',
    textAlign: 'center',
    letterSpacing: 1,
    marginBottom: 16,
    textShadowColor: 'rgba(139, 111, 71, 0.4)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  timerSubtitle: {
    fontSize: 15,
    fontWeight: '300',
    color: 'rgba(245, 241, 232, 0.8)',
    textAlign: 'center',
    fontStyle: 'italic',
    marginBottom: 28,
    letterSpacing: 0.3,
    lineHeight: 20,
  },

  // Horizontal Progress Bar
  horizontalProgressContainer: {
    width: '100%',
    height: 8,
    position: 'relative',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarBackground: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(245, 241, 232, 0.15)',
    borderRadius: 4,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
  },
  progressBarFocus: {
    backgroundColor: '#D4A574',
    shadowColor: '#D4A574',
  },
  progressBarBreak: {
    backgroundColor: '#A8B5A0',
    shadowColor: '#A8B5A0',
  },

  // Primary Action
  primaryAction: {
    width: '100%',
    alignItems: 'center',
  },
  zenStartButton: {
    paddingHorizontal: 32,
    paddingVertical: 16,
    backgroundColor: 'rgba(245, 241, 232, 0.08)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(245, 241, 232, 0.2)',
    shadowColor: 'rgba(245, 241, 232, 0.1)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  zenButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  zenButtonIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(245, 241, 232, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  zenStartButtonText: {
    fontSize: 16,
    fontWeight: '400',
    color: 'rgba(245, 241, 232, 0.9)',
    textAlign: 'center',
    letterSpacing: 0.5,
    fontStyle: 'italic',
  },
  activeControls: {
    flexDirection: 'row',
    gap: 24,
    alignItems: 'center',
  },
  controlButtonSecondary: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(245, 241, 232, 0.15)',
    borderWidth: 2,
    borderColor: 'rgba(245, 241, 232, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: 'rgba(139, 111, 71, 0.3)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },

  // Configuration Section
  section: {
    marginBottom: 32,
  },
  questionText: {
    fontSize: 18,
    fontWeight: '300',
    color: '#F5F1E8',
    marginBottom: 24,
    textAlign: 'center',
    fontStyle: 'italic',
    opacity: 0.9,
    letterSpacing: 0.5,
    textShadowColor: 'rgba(139, 111, 71, 0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  timePickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    backgroundColor: 'rgba(245, 241, 232, 0.08)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(245, 241, 232, 0.15)',
    shadowColor: 'rgba(139, 111, 71, 0.2)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  timeArrow: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(245, 241, 232, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(245, 241, 232, 0.2)',
  },
  arrowText: {
    fontSize: 28,
    fontWeight: '200',
    color: '#F5F1E8',
    textAlign: 'center',
  },
  timeDisplayConfig: {
    flex: 1,
    alignItems: 'center',
  },
  selectedTime: {
    fontSize: 28,
    fontWeight: '300',
    color: '#F5F1E8',
    textAlign: 'center',
    letterSpacing: 1,
  },

  // Sound Options styles removed - no longer used

  // Info Card
  infoCard: {
    padding: 24,
    marginTop: 24,
    backgroundColor: 'rgba(245, 241, 232, 0.05)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(245, 241, 232, 0.1)',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '400',
    color: '#F5F1E8',
    marginBottom: 14,
    letterSpacing: 0.5,
    fontStyle: 'italic',
    textShadowColor: 'rgba(139, 111, 71, 0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  cardContent: {
    fontSize: 15,
    fontWeight: '300',
    color: 'rgba(245, 241, 232, 0.85)',
    lineHeight: 24,
    letterSpacing: 0.3,
    fontStyle: 'italic',
  },

  // New Vibe Selection Styles
  vibeSubtitle: {
    fontSize: 14,
    color: 'rgba(245, 241, 232, 0.7)',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  vibeGrid: {
    gap: 20,
  },
  vibeCard: {
    padding: 24,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(245, 241, 232, 0.15)',
    alignItems: 'center',
    shadowColor: 'rgba(0, 0, 0, 0.2)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    transform: [{ scale: 1 }],
  },
  vibeCardContent: {
    alignItems: 'center',
    width: '100%',
  },
  vibeSelected: {
    borderWidth: 2,
    shadowOpacity: 0.6,
    shadowRadius: 20,
    transform: [{ scale: 1.02 }],
  },
  vibeIconContainer: {
    marginBottom: 16,
    opacity: 0.9,
  },
  vibePrimaryText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#F5F1E8',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: 0.3,
  },
  vibeSecondaryText: {
    fontSize: 14,
    color: 'rgba(245, 241, 232, 0.8)',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 12,
    paddingHorizontal: 4,
    fontStyle: 'italic',
  },
  vibeTechText: {
    fontSize: 11,
    color: 'rgba(245, 241, 232, 0.5)',
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontWeight: '500',
  },

  // Individual Vibe Themes
  vibeWarmth: {
    backgroundColor: 'rgba(255, 179, 102, 0.08)',
    borderColor: 'rgba(255, 179, 102, 0.2)',
    shadowColor: '#FFB366',
  },
  vibeResonance: {
    backgroundColor: 'rgba(157, 78, 221, 0.08)',
    borderColor: 'rgba(157, 78, 221, 0.2)',
    shadowColor: '#9D4EDD',
  },
  vibeFloating: {
    backgroundColor: 'rgba(72, 202, 228, 0.08)',
    borderColor: 'rgba(72, 202, 228, 0.2)',
    shadowColor: '#48CAE4',
  },
  vibeNature: {
    backgroundColor: 'rgba(6, 214, 160, 0.08)',
    borderColor: 'rgba(6, 214, 160, 0.2)',
    shadowColor: '#06D6A0',
  },
  vibeClarity: {
    backgroundColor: 'rgba(248, 249, 250, 0.05)',
    borderColor: 'rgba(248, 249, 250, 0.15)',
    shadowColor: '#F8F9FA',
  },

  whiteButton: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
});

export default FocusScreen;
