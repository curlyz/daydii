import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useAudioController } from '../hooks/useAudioController';
import { useBackground } from '../contexts/BackgroundContext';
import GlassCard from '../components/GlassCard';
import { useUIColors } from '../hooks/useUIColors';

const FocusScreen: React.FC = () => {
  // Dynamic colors based on background
  const uiColors = useUIColors();

  // Audio controller for focus sounds
  const { audioState, playPreview, stopPreview } = useAudioController();

  // Background controller for zen mode
  const { setCustomGradient, generateRandomGradient } = useBackground();

  const subtleHaptic = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Simplified background management functions
  const enterZenMode = useCallback(() => {
    // Defer background update to avoid useInsertionEffect conflicts
    setTimeout(() => {
      setCustomGradient({
        colors: ['#000000', '#1a1a1a'] as const,
        start: { x: 0, y: 0 },
        end: { x: 0, y: 1 },
      });
    }, 0);
  }, [setCustomGradient]);

  const exitZenMode = useCallback(() => {
    // Defer background update to avoid useInsertionEffect conflicts
    setTimeout(() => {
      generateRandomGradient();
    }, 0);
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

  // Animation refs
  const timeOpacity = useRef(new Animated.Value(1)).current;
  const timeScale = useRef(new Animated.Value(1)).current;
  const progressAnimation = useRef(new Animated.Value(0)).current;

  // Ref to store the latest handleTimerComplete function
  const handleTimerCompleteRef = useRef<() => void>();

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
        console.error('Failed to stop audio on timer complete:', error);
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
          console.error('Failed to start focus sound after break:', error);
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
    let interval: number | null = null;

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
      }, 1000) as unknown as number;
    } else if (timeLeft === 0) {
      setIsActive(false);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive, isPaused, timeLeft]); // Remove handleTimerComplete dependency

  // Update progress animation
  useEffect(() => {
    const totalDuration = isBreak
      ? (currentCycle % 4 === 0 ? longBreakDuration : breakDuration) * 60
      : focusDuration * 60;
    const progress = 1 - timeLeft / totalDuration;

    Animated.timing(progressAnimation, {
      toValue: progress,
      duration: 100,
      useNativeDriver: false,
    }).start();
  }, [
    timeLeft,
    isBreak,
    focusDuration,
    breakDuration,
    longBreakDuration,
    currentCycle,
    // Remove progressAnimation from dependencies as it's a useRef value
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
    if (isActive) return;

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
    if (isActive) return;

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
    Animated.sequence([
      Animated.parallel([
        Animated.timing(timeOpacity, {
          toValue: 0.3,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(timeScale, {
          toValue: 0.95,
          duration: 100,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(timeOpacity, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(timeScale, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    setTimeout(callback, 100);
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
        console.error('Failed to start focus sound:', error);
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
          console.error('Failed to pause focus sound:', error);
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
          console.error('Failed to resume focus sound:', error);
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
        console.error('Failed to stop audio on reset:', error);
      }
    }

    setIsActive(false);
    setIsPaused(false);
    setTimeLeft(focusDuration * 60);
    setCurrentCycle(1);
    setIsBreak(false);
    setCompletedCycles(0);
    progressAnimation.setValue(0);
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
    if (isPaused) return 'paused ~ take a moment';
    if (isActive) {
      if (isBreak) return 'rest ~ let your mind wander';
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
              style={[
                styles.timeDisplay,
                {
                  opacity: timeOpacity,
                  transform: [{ scale: timeScale }],
                },
              ]}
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
                  {
                    width: progressAnimation.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0%', '100%'],
                    }),
                  },
                ]}
              />
            </View>
          </View>

          {/* Primary Action */}
          <View style={styles.primaryAction}>
            {!isActive ? (
              <TouchableOpacity
                style={[
                  styles.startButton,
                  { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
                ]}
                onPress={startTimer}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.startButtonText,
                    { color: uiColors.backgroundPrimary },
                  ]}
                >
                  Start Focus
                </Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.activeControls}>
                <TouchableOpacity
                  style={[
                    styles.controlButtonSecondary,
                    { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
                  ]}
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
                  style={[
                    styles.controlButtonSecondary,
                    { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
                  ]}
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

            {/* Focus Sound Selection */}
            <View style={styles.section}>
              <Text style={styles.questionText}>Choose your vibe</Text>
              <View style={styles.soundOptionGroup}>
                <TouchableOpacity
                  style={[
                    styles.soundOptionButton,
                    focusSound === 'lofi_hip_hop' && [
                      styles.soundOptionSelected,
                      { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
                    ],
                  ]}
                  onPress={() => {
                    subtleHaptic();
                    setFocusSound('lofi_hip_hop');
                  }}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.soundIconContainer,
                      focusSound === 'lofi_hip_hop' &&
                        styles.soundIconContainerSelected,
                    ]}
                  >
                    <Ionicons
                      name="musical-notes"
                      size={28}
                      color={
                        focusSound === 'lofi_hip_hop'
                          ? '#F5F1E8'
                          : 'rgba(245, 241, 232, 0.6)'
                      }
                    />
                  </View>
                  <Text
                    style={[
                      styles.soundOptionText,
                      focusSound === 'lofi_hip_hop' && [
                        styles.soundOptionTextSelected,
                        { color: uiColors.backgroundPrimary },
                      ],
                    ]}
                  >
                    Lo-Fi Hip Hop
                  </Text>
                  <Text
                    style={[
                      styles.soundOptionDesc,
                      focusSound === 'lofi_hip_hop' &&
                        styles.soundOptionDescSelected,
                    ]}
                  >
                    warm beats & gentle rhythms
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.soundOptionButton,
                    focusSound === 'binaural_beats' && [
                      styles.soundOptionSelected,
                      { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
                    ],
                  ]}
                  onPress={() => {
                    subtleHaptic();
                    setFocusSound('binaural_beats');
                  }}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.soundIconContainer,
                      focusSound === 'binaural_beats' &&
                        styles.soundIconContainerSelected,
                    ]}
                  >
                    <Ionicons
                      name="radio"
                      size={28}
                      color={
                        focusSound === 'binaural_beats'
                          ? '#F5F1E8'
                          : 'rgba(245, 241, 232, 0.6)'
                      }
                    />
                  </View>
                  <Text
                    style={[
                      styles.soundOptionText,
                      focusSound === 'binaural_beats' && [
                        styles.soundOptionTextSelected,
                        { color: uiColors.backgroundPrimary },
                      ],
                    ]}
                  >
                    Binaural Beats
                  </Text>
                  <Text
                    style={[
                      styles.soundOptionDesc,
                      focusSound === 'binaural_beats' &&
                        styles.soundOptionDescSelected,
                    ]}
                  >
                    brain wave enhancement
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.soundOptionButton,
                    focusSound === 'ambient' && [
                      styles.soundOptionSelected,
                      { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
                    ],
                  ]}
                  onPress={() => {
                    subtleHaptic();
                    setFocusSound('ambient');
                  }}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.soundIconContainer,
                      focusSound === 'ambient' &&
                        styles.soundIconContainerSelected,
                    ]}
                  >
                    <Ionicons
                      name="cloud"
                      size={28}
                      color={
                        focusSound === 'ambient'
                          ? '#F5F1E8'
                          : 'rgba(245, 241, 232, 0.6)'
                      }
                    />
                  </View>
                  <Text
                    style={[
                      styles.soundOptionText,
                      focusSound === 'ambient' && [
                        styles.soundOptionTextSelected,
                        { color: uiColors.backgroundPrimary },
                      ],
                    ]}
                  >
                    Ambient Soundscapes
                  </Text>
                  <Text
                    style={[
                      styles.soundOptionDesc,
                      focusSound === 'ambient' &&
                        styles.soundOptionDescSelected,
                    ]}
                  >
                    ethereal & atmospheric
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.soundOptionButton,
                    focusSound === 'nature' && [
                      styles.soundOptionSelected,
                      { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
                    ],
                  ]}
                  onPress={() => {
                    subtleHaptic();
                    setFocusSound('nature');
                  }}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.soundIconContainer,
                      focusSound === 'nature' &&
                        styles.soundIconContainerSelected,
                    ]}
                  >
                    <Ionicons
                      name="leaf"
                      size={28}
                      color={
                        focusSound === 'nature'
                          ? '#F5F1E8'
                          : 'rgba(245, 241, 232, 0.6)'
                      }
                    />
                  </View>
                  <Text
                    style={[
                      styles.soundOptionText,
                      focusSound === 'nature' && [
                        styles.soundOptionTextSelected,
                        { color: uiColors.backgroundPrimary },
                      ],
                    ]}
                  >
                    Nature Sounds
                  </Text>
                  <Text
                    style={[
                      styles.soundOptionDesc,
                      focusSound === 'nature' && styles.soundOptionDescSelected,
                    ]}
                  >
                    rain, forest & ocean waves
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.soundOptionButton,
                    focusSound === 'off' && [
                      styles.soundOptionSelected,
                      { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
                    ],
                  ]}
                  onPress={() => {
                    subtleHaptic();
                    setFocusSound('off');
                  }}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.soundIconContainer,
                      focusSound === 'off' && styles.soundIconContainerSelected,
                    ]}
                  >
                    <Ionicons
                      name="volume-mute"
                      size={28}
                      color={
                        focusSound === 'off'
                          ? '#F5F1E8'
                          : 'rgba(245, 241, 232, 0.6)'
                      }
                    />
                  </View>
                  <Text
                    style={[
                      styles.soundOptionText,
                      focusSound === 'off' && [
                        styles.soundOptionTextSelected,
                        { color: uiColors.backgroundPrimary },
                      ],
                    ]}
                  >
                    Pure Silence
                  </Text>
                  <Text
                    style={[
                      styles.soundOptionDesc,
                      focusSound === 'off' && styles.soundOptionDescSelected,
                    ]}
                  >
                    just you & focus
                  </Text>
                </TouchableOpacity>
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
  startButton: {
    paddingHorizontal: 56,
    paddingVertical: 22,
    backgroundColor: 'rgba(212, 165, 116, 0.85)',
    borderRadius: 40,
    borderWidth: 1,
    borderColor: 'rgba(245, 241, 232, 0.3)',
    shadowColor: '#D4A574',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 12,
  },
  startButtonText: {
    fontSize: 20,
    fontWeight: '400',
    color: '#F5F1E8',
    textAlign: 'center',
    letterSpacing: 1,
    fontStyle: 'italic',
    textShadowColor: 'rgba(139, 111, 71, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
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

  // Sound Options
  soundOptionGroup: {
    gap: 20,
  },
  soundOptionButton: {
    padding: 24,
    backgroundColor: 'rgba(245, 241, 232, 0.06)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(245, 241, 232, 0.12)',
    alignItems: 'center',
    shadowColor: 'rgba(139, 111, 71, 0.1)',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  soundOptionSelected: {
    backgroundColor: 'rgba(212, 165, 116, 0.25)',
    borderColor: '#D4A574',
    borderWidth: 2,
    shadowColor: '#D4A574',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    transform: [{ scale: 1.02 }],
  },
  soundIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(245, 241, 232, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  soundIconContainerSelected: {
    backgroundColor: 'rgba(212, 165, 116, 0.2)',
    borderWidth: 1,
    borderColor: '#D4A574',
    shadowColor: '#D4A574',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  soundOptionText: {
    fontSize: 16,
    fontWeight: '500',
    color: 'rgba(245, 241, 232, 0.8)',
    textAlign: 'center',
    marginBottom: 4,
    letterSpacing: 0.3,
  },
  soundOptionTextSelected: {
    color: '#F5F1E8',
    fontWeight: '600',
  },
  soundOptionDesc: {
    fontSize: 12,
    color: 'rgba(245, 241, 232, 0.5)',
    textAlign: 'center',
    fontStyle: 'italic',
    letterSpacing: 0.2,
  },
  soundOptionDescSelected: {
    color: 'rgba(245, 241, 232, 0.8)',
    fontWeight: '400',
  },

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
});

export default FocusScreen;
