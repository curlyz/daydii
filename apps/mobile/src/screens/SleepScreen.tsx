import React, { useState, useRef } from 'react';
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
import { useBackground } from '@/contexts/BackgroundContext';
import { useShakeDetection } from '@/hooks/useShakeDetection';
import { GlassButton } from '@/components/GlassCard';
import { wakeUpService, WakeUpMethodType } from '@/services/WakeUpService';
import {
  MusicVisualizerIcon,
  PodcastMicrophoneIcon,
  RainDropsIcon,
} from '@/components/AnimatedWakeUpIcons';

interface SleepScreenProps {
  navigation?: any;
}

const SleepScreen: React.FC<SleepScreenProps> = ({ navigation }) => {
  // Navigation and background
  const { setBackground } = useBackground();

  // Subtle haptic feedback utility
  const subtleHaptic = () => {
    // Use the lightest possible haptic impact
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Sleep training state
  const [sleepDuration, setSleepDuration] = useState<6 | 7 | 8>(7);
  const [targetWakeTime, setTargetWakeTime] = useState('07:00');
  const [wakeUpMethod, setWakeUpMethod] = useState<
    'music' | 'podcast' | 'rain_sounds'
  >('music');
  const [commitmentLevel, setCommitmentLevel] = useState<
    'gentle' | 'balanced' | 'strict'
  >('balanced');

  // Audio preview state
  const [isPlaying, setIsPlaying] = useState(false);

  // Animation for time transitions
  const timeOpacity = useRef(new Animated.Value(1)).current;
  const timeScale = useRef(new Animated.Value(1)).current;

  // SHAKE FOR SLEEP-THEMED COLORS AND PANIC AUDIO STOP!
  const { triggerShake } = useShakeDetection({
    threshold: 1.2, // Lower threshold for easier detection
    debounce: 500, // Shorter debounce
    onShake: async () => {
      console.log('🔥 SHAKE DETECTED! isPlaying:', isPlaying);

      // Panic stop ANY audio - preview OR wake-up test
      console.log('🚨 PANIC STOP - Checking all audio sources...');

      let audioStopped = false;

      // Stop preview audio if playing
      if (isPlaying) {
        console.log('🎵 Stopping preview audio...');
        try {
          await stopPreview();
          audioStopped = true;
          console.log('✅ Preview audio stopped');
        } catch (error) {
          console.error('❌ Failed to stop preview:', error);
        }
      }

      // Also stop wake-up service audio (test mode)
      try {
        await wakeUpService.stopWakeUp();
        audioStopped = true;
        console.log('✅ Wake-up service audio stopped');
      } catch (error) {
        console.log('ℹ️ No wake-up service audio to stop');
      }

      if (audioStopped) {
        // Give subtle haptic feedback to confirm stop
        subtleHaptic();
        console.log('🔇 PANIC STOP COMPLETE!');
      }

      // Change background colors
      setBackground('sleep');
    },
  });

  // Available wake times in 15-minute increments
  const WAKE_TIMES = [
    '05:00',
    '05:15',
    '05:30',
    '05:45',
    '06:00',
    '06:15',
    '06:30',
    '06:45',
    '07:00',
    '07:15',
    '07:30',
    '07:45',
    '08:00',
    '08:15',
    '08:30',
    '08:45',
    '09:00',
    '09:15',
    '09:30',
    '09:45',
    '10:00',
  ];

  const changeWakeTime = (direction: 'prev' | 'next') => {
    subtleHaptic();

    const currentIndex = WAKE_TIMES.indexOf(targetWakeTime);
    let newIndex;

    if (direction === 'next') {
      newIndex = currentIndex < WAKE_TIMES.length - 1 ? currentIndex + 1 : 0;
    } else {
      newIndex = currentIndex > 0 ? currentIndex - 1 : WAKE_TIMES.length - 1;
    }

    // Smooth transition animation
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

    // Change time after fade starts
    setTimeout(() => {
      const newTime = WAKE_TIMES[newIndex];
      if (newTime) {
        setTargetWakeTime(newTime);
      }
    }, 100);
  };

  const handleStartTraining = () => {
    // TODO: Save sleep profile to database
    console.log('Sleep habit configured:', {
      sleepDuration,
      targetWakeTime,
      wakeUpMethod,
      commitmentLevel,
    });
    // Show success feedback but stay on this screen
    // TODO: Add toast notification or temporary success state
  };

  const handleTestWakeUp = async () => {
    try {
      console.log(`Testing wake-up method: ${wakeUpMethod}`);
      await wakeUpService.testWakeUpMethod(wakeUpMethod as WakeUpMethodType);
    } catch (error) {
      console.error('Failed to test wake-up method:', error);
    }
  };

  const handleWakeUpMethodSelect = async (
    method: 'music' | 'podcast' | 'rain_sounds'
  ) => {
    subtleHaptic();

    // If clicking the same method that's currently playing, just stop it
    if (wakeUpMethod === method && isPlaying) {
      await stopPreview();
      return;
    }

    // Stop current preview if playing (different method or starting new)
    if (isPlaying) {
      await stopPreview();
    }

    setWakeUpMethod(method);

    // Start preview of selected method
    await startPreview(method);
  };

  const startPreview = async (method: 'music' | 'podcast' | 'rain_sounds') => {
    try {
      setIsPlaying(true);
      await wakeUpService.startPreview(method as WakeUpMethodType);
    } catch (error) {
      console.error('Failed to start preview:', error);
      setIsPlaying(false);
      // TODO: Show user-friendly error message or toast notification
    }
  };

  const stopPreview = async () => {
    try {
      await wakeUpService.stopPreview();
      setIsPlaying(false);
    } catch (error) {
      console.error('Failed to stop preview:', error);
    }
  };

  const togglePreview = async () => {
    subtleHaptic();

    if (isPlaying) {
      await stopPreview();
    } else {
      await startPreview(wakeUpMethod);
    }
  };

  return (
    <View style={styles.screenContent}>
      <StatusBar style="light" />
      <View style={styles.content}>
        {/* Sleep Duration Section */}
        <View style={styles.section}>
          <Text style={styles.questionText}>
            How much sleep do you want to train for?
          </Text>

          <View style={styles.optionGroup}>
            <TouchableOpacity
              style={[
                styles.optionButton,
                sleepDuration === 6 && styles.optionButtonSelected,
              ]}
              onPress={() => {
                subtleHaptic();
                setSleepDuration(6);
              }}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.optionText,
                  sleepDuration === 6 && styles.optionTextSelected,
                ]}
              >
                6 hours
              </Text>
              {sleepDuration === 6 && <View style={styles.selectedIndicator} />}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.optionButton,
                sleepDuration === 7 && styles.optionButtonSelected,
              ]}
              onPress={() => {
                subtleHaptic();
                setSleepDuration(7);
              }}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.optionText,
                  sleepDuration === 7 && styles.optionTextSelected,
                ]}
              >
                7 hours
              </Text>
              {sleepDuration === 7 && <View style={styles.selectedIndicator} />}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.optionButton,
                sleepDuration === 8 && styles.optionButtonSelected,
              ]}
              onPress={() => {
                subtleHaptic();
                setSleepDuration(8);
              }}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.optionText,
                  sleepDuration === 8 && styles.optionTextSelected,
                ]}
              >
                8 hours
              </Text>
              {sleepDuration === 8 && <View style={styles.selectedIndicator} />}
            </TouchableOpacity>
          </View>
        </View>

        {/* Divider */}
        <View style={styles.sectionDivider} />

        {/* Target Wake Time Section */}
        <View style={styles.section}>
          <Text style={styles.questionText}>When do you want to wake up?</Text>

          <View style={styles.timePickerContainer}>
            <TouchableOpacity
              style={styles.timeArrow}
              onPress={() => changeWakeTime('prev')}
              activeOpacity={0.7}
            >
              <Text style={styles.arrowText}>‹</Text>
            </TouchableOpacity>

            <Animated.View
              style={[
                styles.timeDisplay,
                {
                  opacity: timeOpacity,
                  transform: [{ scale: timeScale }],
                },
              ]}
            >
              <Text style={styles.selectedTime}>{targetWakeTime}</Text>
            </Animated.View>

            <TouchableOpacity
              style={styles.timeArrow}
              onPress={() => changeWakeTime('next')}
              activeOpacity={0.7}
            >
              <Text style={styles.arrowText}>›</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Divider */}
        <View style={styles.sectionDivider} />

        {/* Wake-Up Method Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleContainer}>
              <Text style={styles.questionText}>
                How do you want to be awakened?
              </Text>
            </View>
            <TouchableOpacity
              style={styles.playButton}
              onPress={togglePreview}
              activeOpacity={0.7}
            >
              <Ionicons
                name={isPlaying ? 'stop' : 'play'}
                size={18}
                color="#FFFFFF"
              />
            </TouchableOpacity>
          </View>

          <View style={styles.optionGroup}>
            <TouchableOpacity
              style={[
                styles.optionButton,
                wakeUpMethod === 'music' && styles.optionButtonSelected,
              ]}
              onPress={() => handleWakeUpMethodSelect('music')}
              activeOpacity={0.8}
            >
              <View style={styles.optionIconContainer}>
                <MusicVisualizerIcon
                  isSelected={wakeUpMethod === 'music'}
                  isPlaying={isPlaying && wakeUpMethod === 'music'}
                  size={40}
                />
              </View>
              <View style={styles.optionTextContainer}>
                <Text
                  style={[
                    styles.optionText,
                    wakeUpMethod === 'music' && styles.optionTextSelected,
                  ]}
                >
                  Music
                </Text>
                <Text style={styles.optionDescription}>
                  Gradual volume increase
                </Text>
              </View>
              {wakeUpMethod === 'music' && (
                <View style={styles.selectedIndicator} />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.optionButton,
                wakeUpMethod === 'podcast' && styles.optionButtonSelected,
              ]}
              onPress={() => handleWakeUpMethodSelect('podcast')}
              activeOpacity={0.8}
            >
              <View style={styles.optionIconContainer}>
                <PodcastMicrophoneIcon
                  isSelected={wakeUpMethod === 'podcast'}
                  isPlaying={isPlaying && wakeUpMethod === 'podcast'}
                  size={40}
                />
              </View>
              <View style={styles.optionTextContainer}>
                <Text
                  style={[
                    styles.optionText,
                    wakeUpMethod === 'podcast' && styles.optionTextSelected,
                  ]}
                >
                  Podcast
                </Text>
                <Text style={styles.optionDescription}>
                  Educational wake-up
                </Text>
              </View>
              {wakeUpMethod === 'podcast' && (
                <View style={styles.selectedIndicator} />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.optionButton,
                wakeUpMethod === 'rain_sounds' && styles.optionButtonSelected,
              ]}
              onPress={() => handleWakeUpMethodSelect('rain_sounds')}
              activeOpacity={0.8}
            >
              <View style={styles.optionIconContainer}>
                <RainDropsIcon
                  isSelected={wakeUpMethod === 'rain_sounds'}
                  isPlaying={isPlaying && wakeUpMethod === 'rain_sounds'}
                  size={40}
                />
              </View>
              <View style={styles.optionTextContainer}>
                <Text
                  style={[
                    styles.optionText,
                    wakeUpMethod === 'rain_sounds' && styles.optionTextSelected,
                  ]}
                >
                  Rain Sounds
                </Text>
                <Text style={styles.optionDescription}>Natural soundscape</Text>
              </View>
              {wakeUpMethod === 'rain_sounds' && (
                <View style={styles.selectedIndicator} />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Divider */}
        <View style={styles.sectionDivider} />

        {/* Commitment Level Section */}
        <View style={styles.section}>
          <Text style={styles.questionText}>
            How aggressively should we adjust your schedule?
          </Text>

          <View style={styles.optionGroup}>
            <TouchableOpacity
              style={[
                styles.optionButton,
                commitmentLevel === 'gentle' && styles.optionButtonSelected,
              ]}
              onPress={() => {
                subtleHaptic();
                setCommitmentLevel('gentle');
              }}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.optionText,
                  commitmentLevel === 'gentle' && styles.optionTextSelected,
                ]}
              >
                Gentle
              </Text>
              {commitmentLevel === 'gentle' && (
                <View style={styles.selectedIndicator} />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.optionButton,
                commitmentLevel === 'balanced' && styles.optionButtonSelected,
              ]}
              onPress={() => {
                subtleHaptic();
                setCommitmentLevel('balanced');
              }}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.optionText,
                  commitmentLevel === 'balanced' && styles.optionTextSelected,
                ]}
              >
                Balanced
              </Text>
              {commitmentLevel === 'balanced' && (
                <View style={styles.selectedIndicator} />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.optionButton,
                commitmentLevel === 'strict' && styles.optionButtonSelected,
              ]}
              onPress={() => {
                subtleHaptic();
                setCommitmentLevel('strict');
              }}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.optionText,
                  commitmentLevel === 'strict' && styles.optionTextSelected,
                ]}
              >
                Strict
              </Text>
              {commitmentLevel === 'strict' && (
                <View style={styles.selectedIndicator} />
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.commitmentInfo}>
            <Text style={styles.commitmentDescription}>
              {commitmentLevel === 'gentle' &&
                'Flexible timing, gentle reminders'}
              {commitmentLevel === 'balanced' &&
                'Consistent schedule, moderate pace'}
              {commitmentLevel === 'strict' &&
                'Fixed schedule, fast progression'}
            </Text>
          </View>
        </View>

        <View style={styles.buttonContainer}>
          <GlassButton
            title="Test Wake-Up"
            variant="secondary"
            size="large"
            onPress={handleTestWakeUp}
            style={styles.testButton}
          />
          
          <GlassButton
            title="View Achievements"
            variant="primary"
            size="large"
            onPress={() => {
              subtleHaptic();
              if (navigation) {
                navigation.navigate('SleepHistory');
              } else {
                console.log(
                  'Navigate to SleepHistory (navigation prop missing)'
                );
              }
            }}
            style={styles.achievementsButton}
          />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screenContent: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 10,
    paddingBottom: 100,
  },
  // Setup screen styles
  section: {
    marginBottom: 16,
  },
  sectionDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginVertical: 32,
  },
  questionText: {
    fontSize: 18,
    fontWeight: '400',
    color: '#FFFFFF',
    marginBottom: 24,
    lineHeight: 26,
    fontStyle: 'italic',
    letterSpacing: 0.5,
  },
  optionGroup: {
    gap: 16,
    marginBottom: 16,
  },
  optionButton: {
    height: 72,
    paddingHorizontal: 24,
    paddingVertical: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionButtonSelected: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderColor: 'rgba(255, 255, 255, 0.8)',
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 12,
  },
  optionText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.7)',
  },
  optionTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  selectedIndicator: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 6,
  },
  optionIconContainer: {
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  optionTextContainer: {
    flex: 1,
  },
  optionDescription: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.5)',
    marginTop: 2,
  },
  timePickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    minHeight: 80,
  },
  timeArrow: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  arrowText: {
    fontSize: 28,
    fontWeight: '300',
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 28,
  },
  timeDisplay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedTime: {
    fontSize: 36,
    fontWeight: '200',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: 2,
  },
  commitmentInfo: {
    marginTop: 16,
    padding: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
  },
  commitmentDescription: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 18,
  },
  buttonContainer: {
    gap: 16,
    marginTop: 20,
  },
  testButton: {
    alignSelf: 'center',
    minWidth: 220,
  },
  achievementsButton: {
    alignSelf: 'center',
    minWidth: 220,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  sectionTitleContainer: {
    flex: 1,
  },
  playButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 16,
  },
});

export default SleepScreen;
