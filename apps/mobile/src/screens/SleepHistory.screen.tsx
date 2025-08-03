import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import Animated, {
  useSharedValue,
  withTiming,
  withRepeat,
  withSequence,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { GlassButton } from '../components/ui/layout/Card';
import { SleepHistoryViewState } from '../types/sleep';
import SleepStorySection from '../components/sleep/SleepStorySection';
import SleepRiverTimeline from '../components/sleep/SleepRiverTimeline';
import SleepMandala from '../components/sleep/SleepMandala';
import SleepLandscape from '../components/sleep/SleepLandscape';
import SleepWavePatterns from '../components/sleep/SleepWavePatterns';
import { useUIColors } from '../hooks/useUIColors.hook';
import SleepArchitecture from '../components/sleep/SleepArchitecture';
import SleepGarden from '../components/sleep/SleepGarden';
import { sleepDataService } from '../services/data/SleepData.service';
import {
  SLEEP_STORY_CHAPTERS,
  getContextualEncouragement,
} from '@/constants/sleepStoryContent';

// Animated Petal Component
interface AnimatedPetalProps {
  index: number;
  angle: number;
  isActive: boolean;
  progressAnim: Animated.SharedValue<number>;
  backgroundColor: string;
}

const AnimatedPetal: React.FC<AnimatedPetalProps> = ({
  index,
  angle,
  isActive,
  progressAnim,
  backgroundColor,
}) => {
  const animatedStyle = useAnimatedStyle(() => {
    return {
      opacity: interpolate(
        progressAnim.value,
        [0, (index + 1) / 8],
        [0.2, isActive ? 0.8 : 0.2],
        'clamp'
      ),
    };
  }, [progressAnim, index, isActive]);

  return (
    <Animated.View
      style={[
        styles.petal,
        {
          transform: [
            { translateX: Math.cos(angle) * 60 },
            { translateY: Math.sin(angle) * 60 },
            { rotate: `${index * 45}deg` },
          ],
          backgroundColor,
        },
        animatedStyle,
      ]}
    />
  );
};

interface BasicNavigation {
  goBack: () => void;
}

interface SleepHistoryScreenProps {
  navigation: BasicNavigation;
}

// Hero Summary Component
const HeroSummary: React.FC<{
  sleepScore: number;
  streak: number;
  improvement: number;
}> = ({ sleepScore, streak, improvement }) => {
  const progressAnim = useSharedValue(0);
  const pulseAnim = useSharedValue(1);

  useEffect(() => {
    progressAnim.value = withTiming(sleepScore / 10, { duration: 2000 });

    // Gentle breathing animation
    pulseAnim.value = withRepeat(
      withSequence(
        withTiming(1.05, { duration: 2000 }),
        withTiming(1, { duration: 2000 })
      ),
      -1,
      false
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sleepScore]);

  // Convert score to natural language
  const getSleepWellness = (
    score: number
  ): { text: string; color: string; description: string } => {
    if (score >= 8.5)
      return {
        text: 'Flourishing',
        color: '#4ADE80',
        description: 'Your sleep is thriving',
      };
    if (score >= 7.5)
      return {
        text: 'Growing Strong',
        color: '#84CC16',
        description: 'Beautiful progress',
      };
    if (score >= 6.5)
      return {
        text: 'Blooming',
        color: '#10B981',
        description: 'Steady improvement',
      };
    if (score >= 5.5)
      return {
        text: 'Taking Root',
        color: '#4b5563',
        description: 'Building foundations',
      };
    if (score >= 4.5)
      return {
        text: 'Sprouting',
        color: '#64748b',
        description: 'Early growth',
      };
    return {
      text: 'Planting Seeds',
      color: '#8B5CF6',
      description: 'Beginning your journey',
    };
  };

  const wellness = getSleepWellness(sleepScore);

  // Convert streak to natural language
  const getStreakDescription = (days: number): string => {
    if (days >= 21) return 'Deeply Rooted';
    if (days >= 14) return 'Well Established';
    if (days >= 7) return 'Growing Steady';
    if (days >= 3) return 'Taking Hold';
    if (days >= 1) return 'Fresh Start';
    return 'New Beginning';
  };

  // Convert improvement to natural language
  const getGrowthMomentum = (
    change: number
  ): { text: string; color: string } => {
    if (change >= 1.0) return { text: 'Rapid Growth', color: '#4ADE80' };
    if (change >= 0.5) return { text: 'Steady Progress', color: '#84CC16' };
    if (change >= 0.1) return { text: 'Gentle Rise', color: '#10B981' };
    if (change >= -0.1) return { text: 'Stable Ground', color: '#60A5FA' };
    return { text: 'Resting Phase', color: '#A78BFA' };
  };

  const growth = getGrowthMomentum(improvement);

  return (
    <View style={styles.heroContainer}>
      {/* Natural Sleep Wellness Display */}
      <Animated.View
        style={[
          styles.wellnessContainer,
          { transform: [{ scale: pulseAnim }] },
        ]}
      >
        <View style={[styles.wellnessCircle, { borderColor: wellness.color }]}>
          <Text style={[styles.wellnessText, { color: wellness.color }]}>
            {wellness.text}
          </Text>
          <Text style={styles.wellnessDescription}>{wellness.description}</Text>
        </View>

        {/* Organic Progress Petals */}
        <View style={styles.petalsContainer}>
          {Array.from({ length: 8 }, (_, i) => {
            const angle = (i * 45 * Math.PI) / 180;
            const isActive = i < Math.floor((sleepScore / 10) * 8);

            return (
              <AnimatedPetal
                key={i}
                index={i}
                angle={angle}
                isActive={isActive}
                progressAnim={progressAnim}
                backgroundColor={wellness.color}
              />
            );
          })}
        </View>
      </Animated.View>

      {/* Natural Metrics */}
      <View style={styles.metricsRow}>
        <View style={styles.metric}>
          <Text style={styles.metricValue}>{getStreakDescription(streak)}</Text>
          <Text style={styles.metricLabel}>{streak} day journey</Text>
        </View>
        <View style={styles.metric}>
          <Text style={[styles.metricValue, { color: growth.color }]}>
            {growth.text}
          </Text>
          <Text style={styles.metricLabel}>this week</Text>
        </View>
        <View style={styles.metric}>
          <Text style={styles.metricValue}>Consistent</Text>
          <Text style={styles.metricLabel}>showing up daily</Text>
        </View>
      </View>

      {/* Contextual Encouragement */}
      <View style={styles.encouragementBox}>
        <Text style={styles.encouragementText}>
          {getContextualEncouragement(sleepScore, streak, improvement)}
        </Text>
      </View>
    </View>
  );
};

const SleepHistoryScreen: React.FC<SleepHistoryScreenProps> = ({
  navigation,
}) => {
  // Dynamic colors based on background
  const uiColors = useUIColors();

  // Subtle haptic feedback utility
  const subtleHaptic = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Mock sleep data (will be replaced with real data)
  const [sleepStats] = useState({
    sleepScore: 7.2,
    streak: 12,
    improvement: 0.8,
  });

  // Background color transition state
  const [currentChapter, setCurrentChapter] = useState(0);
  const backgroundColorAnim = useSharedValue(0);
  const scrollViewRef = useRef<ScrollView>(null);

  // Chapter color themes that match the story narrative
  const chapterColors = [
    { primary: '#6366F1', secondary: '#8B5CF6' }, // Chapter 1: Hero - Purple (Beginning)
    { primary: '#3B82F6', secondary: '#60A5FA' }, // Chapter 2: River - Blue (Flow)
    { primary: '#059669', secondary: '#10B981' }, // Chapter 3: Landscape - Green (Growth)
    { primary: '#78716c', secondary: '#4b5563' }, // Chapter 4: Fortress - Orange (Building)
    { primary: '#7C3AED', secondary: '#A855F7' }, // Chapter 5: Signature - Purple (Personal)
    { primary: '#0EA5E9', secondary: '#38BDF8' }, // Chapter 6: Rhythm - Light Blue (Waves)
    { primary: '#16A34A', secondary: '#22C55E' }, // Chapter 7: Garden - Bright Green (Blooming)
    { primary: '#374151', secondary: '#64748b' }, // Chapter 8: Future - Red (Energy)
  ];

  // Handle scroll and determine current chapter
  const handleScroll = (event: {
    nativeEvent: {
      contentOffset: { y: number };
      layoutMeasurement: { height: number };
    };
  }) => {
    const { contentOffset, layoutMeasurement } = event.nativeEvent;
    const scrollY = contentOffset.y;
    const screenHeight = layoutMeasurement.height;

    // Calculate which chapter is most visible (each chapter ~800px)
    const chapterHeight = 800; // Increased height per chapter
    const newChapter = Math.min(
      Math.max(0, Math.floor((scrollY + screenHeight / 3) / chapterHeight)),
      chapterColors.length - 1
    );

    if (__DEV__)
      console.log(`Scroll Y: ${scrollY}, Current Chapter: ${newChapter}`); // Debug log

    if (newChapter !== currentChapter) {
      if (__DEV__)
        console.log(`Chapter transition: ${currentChapter} -> ${newChapter}`); // Debug log
      setCurrentChapter(newChapter);

      // Animate background color transition
      backgroundColorAnim.value = withTiming(newChapter, { duration: 600 });

      // Subtle haptic feedback for chapter transitions
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  // View state for component props
  const [viewState] = useState<SleepHistoryViewState>({
    currentView: 'timeline',
    selectedDate: new Date(),
    timeRange: {
      start: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
      end: new Date(),
    },
    visualizationConfig: {
      type: 'river',
      data: {
        visualPatterns: [],
        colorIntensities: [],
        rhythmSignatures: [],
        textureMaps: [],
      },
      colorScheme: {
        primary: '#4A90E2',
        secondary: '#7B68EE',
        accent: '#FFD700',
        intensity: 80,
      },
      animationConfig: {
        duration: 800,
        easing: 'ease-in-out',
        delay: 0,
        loop: false,
      },
      interactionMethods: [],
    },
  });

  // Initialize mock data and background animation on component mount
  useEffect(() => {
    const initializeMockData = async () => {
      try {
        if (__DEV__)
          console.log('Generating mock sleep data for visualization...');
        await sleepDataService.generateMockData(21); // Generate 3 weeks of data
        if (__DEV__) console.log('Mock data generated successfully');
      } catch (error) {
        if (__DEV__)
          console.log('Mock data already exists or generation failed:', error);
      }
    };

    initializeMockData();

    // Initialize background color animation to start with first chapter
    backgroundColorAnim.value = 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goBack = () => {
    subtleHaptic();
    if (navigation && navigation.goBack) {
      navigation.goBack();
    } else {
      if (__DEV__) console.log('Navigation goBack not available');
    }
  };

  // Generate animated background colors using useAnimatedStyle
  const animatedBackgroundStyle = useAnimatedStyle(() => {
    const backgroundColor = interpolateColor(
      backgroundColorAnim.value,
      chapterColors.map((_, index) => index),
      chapterColors.map(color => color.primary)
    );
    return { backgroundColor };
  });

  const animatedSecondaryStyle = useAnimatedStyle(() => {
    const backgroundColor = interpolateColor(
      backgroundColorAnim.value,
      chapterColors.map((_, index) => index),
      chapterColors.map(color => color.secondary)
    );
    return { backgroundColor };
  });

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Animated Background */}
      <Animated.View
        style={[styles.animatedBackground, animatedBackgroundStyle]}
      />

      {/* Secondary gradient overlay */}
      <Animated.View style={[styles.gradientOverlay, animatedSecondaryStyle]} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={[
            styles.backButton,
            {
              backgroundColor: `${uiColors.primary}40`,
              borderColor: uiColors.primary,
            },
          ]}
          onPress={goBack}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color={uiColors.primary} />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Your Sleep Journey</Text>
          <Text style={styles.chapterIndicator}>
            Chapter {currentChapter + 1} of {chapterColors.length}
          </Text>
        </View>

        <View style={styles.headerSpacer} />
      </View>

      {/* Story Scroll */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        onScroll={handleScroll}
        scrollEventThrottle={8}
      >
        {/* Chapter 1: Hero Summary */}
        <SleepStorySection
          chapterNumber={SLEEP_STORY_CHAPTERS.hero?.chapterNumber || 1}
          title={SLEEP_STORY_CHAPTERS.hero?.title || 'Your Sleep Story'}
          subtitle={
            SLEEP_STORY_CHAPTERS.hero?.subtitle || 'Beginning your journey'
          }
          encouragingMessage={
            SLEEP_STORY_CHAPTERS.hero?.encouragingMessage ||
            'Your journey begins'
          }
        >
          <HeroSummary
            sleepScore={sleepStats.sleepScore}
            streak={sleepStats.streak}
            improvement={sleepStats.improvement}
          />
        </SleepStorySection>

        {/* Chapter 2: River of Rest */}
        <SleepStorySection
          chapterNumber={SLEEP_STORY_CHAPTERS.river?.chapterNumber || 2}
          title={SLEEP_STORY_CHAPTERS.river?.title || 'The River of Rest'}
          subtitle={
            SLEEP_STORY_CHAPTERS.river?.subtitle || 'Flow of your journey'
          }
          encouragingMessage={
            SLEEP_STORY_CHAPTERS.river?.encouragingMessage || 'Flowing forward'
          }
        >
          <SleepRiverTimeline
            viewState={viewState}
            chapterColor={chapterColors[1]?.primary || '#3B82F6'}
            onDateSelect={date =>
              __DEV__ && console.log('Selected date:', date)
            }
            onTimeRangeChange={(start, end) =>
              __DEV__ && console.log('Time range changed:', start, end)
            }
          />
        </SleepStorySection>

        {/* Chapter 3: Sleep Landscape */}
        <SleepStorySection
          chapterNumber={SLEEP_STORY_CHAPTERS.landscape?.chapterNumber || 3}
          title={
            SLEEP_STORY_CHAPTERS.landscape?.title || 'Your Sleep Landscape'
          }
          subtitle={
            SLEEP_STORY_CHAPTERS.landscape?.subtitle || 'Peaks and valleys'
          }
          encouragingMessage={
            SLEEP_STORY_CHAPTERS.landscape?.encouragingMessage ||
            'Building your landscape'
          }
        >
          <SleepLandscape
            viewState={viewState}
            chapterColor={chapterColors[2]?.primary || '#059669'}
            onDateSelect={date =>
              __DEV__ && console.log('Selected date:', date)
            }
            onTimeRangeChange={(start, end) =>
              __DEV__ && console.log('Time range changed:', start, end)
            }
          />
        </SleepStorySection>

        {/* Chapter 4: Building Sleep Fortress */}
        <SleepStorySection
          chapterNumber={SLEEP_STORY_CHAPTERS.fortress?.chapterNumber || 4}
          title={SLEEP_STORY_CHAPTERS.fortress?.title || 'Your Sleep Fortress'}
          subtitle={
            SLEEP_STORY_CHAPTERS.fortress?.subtitle || 'Building strength'
          }
          encouragingMessage={
            SLEEP_STORY_CHAPTERS.fortress?.encouragingMessage ||
            'Strengthening habits'
          }
        >
          <SleepArchitecture
            viewState={viewState}
            chapterColor={chapterColors[3]?.primary || '#78716c'}
            onDateSelect={date =>
              __DEV__ && console.log('Selected date:', date)
            }
            onTimeRangeChange={(start, end) =>
              __DEV__ && console.log('Time range changed:', start, end)
            }
          />
        </SleepStorySection>

        {/* Chapter 5: Unique Sleep Signature */}
        <SleepStorySection
          chapterNumber={SLEEP_STORY_CHAPTERS.signature?.chapterNumber || 5}
          title={
            SLEEP_STORY_CHAPTERS.signature?.title || 'Your Sleep Signature'
          }
          subtitle={
            SLEEP_STORY_CHAPTERS.signature?.subtitle || 'Your unique pattern'
          }
          encouragingMessage={
            SLEEP_STORY_CHAPTERS.signature?.encouragingMessage ||
            'Finding your rhythm'
          }
        >
          <SleepMandala
            viewState={viewState}
            chapterColor={chapterColors[4]?.primary || '#7C3AED'}
            onDateSelect={date =>
              __DEV__ && console.log('Selected date:', date)
            }
            onTimeRangeChange={(start, end) =>
              __DEV__ && console.log('Time range changed:', start, end)
            }
          />
        </SleepStorySection>

        {/* Chapter 6: Rhythm of Renewal */}
        <SleepStorySection
          chapterNumber={SLEEP_STORY_CHAPTERS.rhythm?.chapterNumber || 6}
          title={SLEEP_STORY_CHAPTERS.rhythm?.title || 'The Rhythm of Renewal'}
          subtitle={SLEEP_STORY_CHAPTERS.rhythm?.subtitle || 'Natural cycles'}
          encouragingMessage={
            SLEEP_STORY_CHAPTERS.rhythm?.encouragingMessage ||
            'Finding your rhythm'
          }
        >
          <SleepWavePatterns
            viewState={viewState}
            chapterColor={chapterColors[5]?.primary || '#0EA5E9'}
            onDateSelect={date =>
              __DEV__ && console.log('Selected date:', date)
            }
            onTimeRangeChange={(start, end) =>
              __DEV__ && console.log('Time range changed:', start, end)
            }
          />
        </SleepStorySection>

        {/* Chapter 7: Sleep Garden Blooms */}
        <SleepStorySection
          chapterNumber={SLEEP_STORY_CHAPTERS.garden?.chapterNumber || 7}
          title={SLEEP_STORY_CHAPTERS.garden?.title || 'Your Sleep Garden'}
          subtitle={
            SLEEP_STORY_CHAPTERS.garden?.subtitle || 'Growth and blooming'
          }
          encouragingMessage={
            SLEEP_STORY_CHAPTERS.garden?.encouragingMessage ||
            'Cultivating rest'
          }
        >
          <SleepGarden
            viewState={viewState}
            chapterColor={chapterColors[6]?.primary || '#16A34A'}
            onDateSelect={date =>
              __DEV__ && console.log('Selected date:', date)
            }
            onTimeRangeChange={(start, end) =>
              __DEV__ && console.log('Time range changed:', start, end)
            }
          />
        </SleepStorySection>

        {/* Chapter 8: Path Forward */}
        <SleepStorySection
          chapterNumber={SLEEP_STORY_CHAPTERS.future?.chapterNumber || 8}
          title={SLEEP_STORY_CHAPTERS.future?.title || 'Your Path Forward'}
          subtitle={SLEEP_STORY_CHAPTERS.future?.subtitle || 'Looking ahead'}
          encouragingMessage={
            SLEEP_STORY_CHAPTERS.future?.encouragingMessage ||
            'Your journey continues'
          }
        >
          <View style={styles.pathForwardContainer}>
            <Text style={styles.pathForwardTitle}>
              Your Personalized Insights
            </Text>

            <View style={styles.insightGrid}>
              <View style={styles.insightCard}>
                <Text style={styles.insightLabel}>Your Sweet Spot</Text>
                <Text style={styles.insightValue}>10:30 PM</Text>
                <Text style={styles.insightDescription}>
                  Optimal bedtime for your rhythm
                </Text>
              </View>

              <View style={styles.insightCard}>
                <Text style={styles.insightLabel}>Power Hour</Text>
                <Text style={styles.insightValue}>6:30 AM</Text>
                <Text style={styles.insightDescription}>
                  When you wake most naturally
                </Text>
              </View>
            </View>

            <View style={styles.growthEdgeCard}>
              <Text style={styles.growthEdgeTitle}>Your Growth Edge</Text>
              <Text style={styles.growthEdgeText}>
                Focus on consistency over perfection. Your body responds best to
                routine - even a imperfect routine practiced consistently beats
                a perfect routine practiced occasionally.
              </Text>
            </View>
          </View>
        </SleepStorySection>

        {/* Footer Actions */}
        <View style={styles.footer}>
          <GlassButton
            title="Set Tonight's Intention"
            variant="primary"
            size="large"
            onPress={() => {
              subtleHaptic();
              __DEV__ && console.log('Set sleep intention');
            }}
            style={StyleSheet.flatten([
              styles.footerButton,
              styles.whiteButton,
            ])}
            textStyle={{ color: uiColors.backgroundPrimary }}
          />
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  animatedBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.3,
    zIndex: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    zIndex: 10,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  chapterIndicator: {
    fontSize: 12,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
  },
  headerSpacer: {
    width: 44,
  },
  scrollContainer: {
    flex: 1,
    zIndex: 5,
  },
  scrollContent: {
    paddingBottom: 40,
  },

  // Hero Summary Styles
  heroContainer: {
    alignItems: 'center',
  },
  wellnessContainer: {
    position: 'relative',
    marginBottom: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wellnessCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 2,
    borderColor: '#4ADE80',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  wellnessText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#4ADE80',
    textAlign: 'center',
    marginBottom: 4,
  },
  wellnessDescription: {
    fontSize: 12,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
  },
  petalsContainer: {
    position: 'absolute',
    width: 200,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  petal: {
    position: 'absolute',
    width: 12,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#4ADE80',
    opacity: 0.6,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 30,
  },
  metric: {
    alignItems: 'center',
  },
  metricValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  metricLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: 4,
  },
  encouragementBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  encouragementText: {
    fontSize: 16,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    lineHeight: 24,
  },

  // Path Forward Styles
  pathForwardContainer: {
    alignItems: 'center',
  },
  pathForwardTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 24,
    textAlign: 'center',
  },
  insightGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 24,
    gap: 16,
  },
  insightCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
  },
  insightLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.7)',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  insightValue: {
    fontSize: 24,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  insightDescription: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    lineHeight: 16,
  },
  growthEdgeCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    width: '100%',
  },
  growthEdgeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 12,
    textAlign: 'center',
  },
  growthEdgeText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    lineHeight: 20,
    textAlign: 'center',
  },

  // Footer
  footer: {
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 40,
  },
  footerButton: {
    width: '100%',
  },
  whiteButton: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
});

export default SleepHistoryScreen;
