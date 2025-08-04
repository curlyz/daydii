import React, {
  useState,
  useRef,
  useEffect,
  useMemo,
  useCallback,
} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ViewStyle,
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
import { Icon } from '@/components';
import * as Haptics from 'expo-haptics';
import { GlassButton } from '../components/ui/layout/Card';
import { SleepHistoryViewState } from '../types/sleep';
import SleepStorySection from '../components/sleep/SleepStorySection';
import SleepRiverTimelineSkia from '../components/sleep/SleepRiverTimelineSkia';
import LightweightVisualization from '../components/sleep/LightweightVisualization';
import { useUIColors } from '../hooks/useUIColors.hook';
import { sleepDataService } from '../services/data/SleepData.service';
import {
  SLEEP_STORY_CHAPTERS,
  getContextualEncouragement,
} from '@/constants/sleepStoryContent';

// Animated Petal Component - Memoized for performance
interface AnimatedPetalProps {
  index: number;
  angle: number;
  isActive: boolean;
  progressAnim: Animated.SharedValue<number>;
  backgroundColor: string;
}

const AnimatedPetal = React.memo<AnimatedPetalProps>(
  ({ index, angle, isActive, progressAnim, backgroundColor }) => {
    const animatedStyle = useAnimatedStyle(() => {
      return {
        opacity: interpolate(
          progressAnim.value,
          [0, (index + 1) / 8],
          [0.2, isActive ? 0.8 : 0.2],
          'clamp'
        ),
      };
    }, [progressAnim, index, isActive, angle]);

    const staticTransform = useMemo(
      (): ViewStyle['transform'] => [
        { translateX: Math.cos(angle) * 60 },
        { translateY: Math.sin(angle) * 60 },
        { rotate: `${index * 45}deg` },
      ],
      [angle, index]
    );

    return (
      <Animated.View
        style={[
          styles.petal,
          {
            backgroundColor,
            transform: staticTransform,
          },
          animatedStyle,
        ]}
      />
    );
  }
);

AnimatedPetal.displayName = 'AnimatedPetal';

interface BasicNavigation {
  goBack: () => void;
}

interface SleepHistoryScreenProps {
  navigation: BasicNavigation;
}

// Hero Summary Component - Memoized for performance
const HeroSummary = React.memo<{
  sleepScore: number;
  streak: number;
  improvement: number;
}>(({ sleepScore, streak, improvement }) => {
  const progressAnim = useSharedValue(0);
  const pulseAnim = useSharedValue(1);

  useEffect(() => {
    progressAnim.value = withTiming(sleepScore / 10, { duration: 1000 }); // Faster animation

    // Reduced breathing animation frequency for performance
    pulseAnim.value = withRepeat(
      withSequence(
        withTiming(1.02, { duration: 3000 }), // Smaller scale, longer duration
        withTiming(1, { duration: 3000 })
      ),
      -1,
      false
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sleepScore]);

  // Memoize expensive calculations
  const wellness = useMemo(() => {
    if (sleepScore >= 8.5) {
      return {
        text: 'Flourishing',
        color: '#4ADE80',
        description: 'Your sleep is thriving',
      };
    }
    if (sleepScore >= 7.5) {
      return {
        text: 'Growing Strong',
        color: '#84CC16',
        description: 'Beautiful progress',
      };
    }
    if (sleepScore >= 6.5) {
      return {
        text: 'Blooming',
        color: '#10B981',
        description: 'Steady improvement',
      };
    }
    if (sleepScore >= 5.5) {
      return {
        text: 'Taking Root',
        color: '#4b5563',
        description: 'Building foundations',
      };
    }
    if (sleepScore >= 4.5) {
      return {
        text: 'Sprouting',
        color: '#64748b',
        description: 'Early growth',
      };
    }
    return {
      text: 'Planting Seeds',
      color: '#8B5CF6',
      description: 'Beginning your journey',
    };
  }, [sleepScore]);

  const streakDescription = useMemo(() => {
    if (streak >= 21) {
      return 'Deeply Rooted';
    }
    if (streak >= 14) {
      return 'Well Established';
    }
    if (streak >= 7) {
      return 'Growing Steady';
    }
    if (streak >= 3) {
      return 'Taking Hold';
    }
    if (streak >= 1) {
      return 'Fresh Start';
    }
    return 'New Beginning';
  }, [streak]);

  const growth = useMemo(() => {
    if (improvement >= 1.0) {
      return { text: 'Rapid Growth', color: '#4ADE80' };
    }
    if (improvement >= 0.5) {
      return { text: 'Steady Progress', color: '#84CC16' };
    }
    if (improvement >= 0.1) {
      return { text: 'Gentle Rise', color: '#10B981' };
    }
    if (improvement >= -0.1) {
      return { text: 'Stable Ground', color: '#60A5FA' };
    }
    return { text: 'Resting Phase', color: '#A78BFA' };
  }, [improvement]);

  return (
    <View style={styles.heroContainer}>
      {/* Natural Sleep Wellness Display - Static for performance */}
      <View style={styles.wellnessContainer}>
        <View style={[styles.wellnessCircle, { borderColor: wellness.color }]}>
          <Text style={[styles.wellnessText, { color: wellness.color }]}>
            {wellness.text}
          </Text>
          <Text style={styles.wellnessDescription}>{wellness.description}</Text>
        </View>

        {/* Simplified Progress Petals - Static for performance */}
        <View style={styles.petalsContainer}>
          {Array.from({ length: 8 }, (_, i) => {
            const angle = (i * 45 * Math.PI) / 180;
            const isActive = i < Math.floor((sleepScore / 10) * 8);
            const opacity = isActive ? 0.8 : 0.2;

            return (
              <View
                key={i}
                style={[
                  styles.petal,
                  {
                    transform: [
                      { translateX: Math.cos(angle) * 60 },
                      { translateY: Math.sin(angle) * 60 },
                      { rotate: `${i * 45}deg` },
                    ],
                    backgroundColor: wellness.color,
                    opacity,
                  },
                ]}
              />
            );
          })}
        </View>
      </View>

      {/* Natural Metrics */}
      <View style={styles.metricsRow}>
        <View style={styles.metric}>
          <Text style={styles.metricValue}>{streakDescription}</Text>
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
});

HeroSummary.displayName = 'HeroSummary';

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
  const isScrolling = useRef(false);

  // Aggressive lazy loading - only render current chapter + 1 adjacent
  const [visibleChapters, setVisibleChapters] = useState(new Set([0])); // Start with only first chapter

  // Memoized chapter color themes
  const chapterColors = useMemo(
    () => [
      { primary: '#6366F1', secondary: '#8B5CF6' }, // Chapter 1: Hero - Purple (Beginning)
      { primary: '#3B82F6', secondary: '#60A5FA' }, // Chapter 2: River - Blue (Flow)
      { primary: '#059669', secondary: '#10B981' }, // Chapter 3: Landscape - Green (Growth)
      { primary: '#78716c', secondary: '#4b5563' }, // Chapter 4: Fortress - Orange (Building)
      { primary: '#7C3AED', secondary: '#A855F7' }, // Chapter 5: Signature - Purple (Personal)
      { primary: '#0EA5E9', secondary: '#38BDF8' }, // Chapter 6: Rhythm - Light Blue (Waves)
      { primary: '#16A34A', secondary: '#22C55E' }, // Chapter 7: Garden - Bright Green (Blooming)
      { primary: '#374151', secondary: '#64748b' }, // Chapter 8: Future - Red (Energy)
    ],
    []
  );

  // Optimized scroll handling with debouncing
  const handleScroll = useCallback(
    (event: {
      nativeEvent: {
        contentOffset: { y: number };
        layoutMeasurement: { height: number };
      };
    }) => {
      const { contentOffset, layoutMeasurement } = event.nativeEvent;
      const scrollY = contentOffset.y;
      const screenHeight = layoutMeasurement.height;

      // Calculate which chapter is most visible (each chapter ~800px)
      const chapterHeight = 800;
      const newChapter = Math.min(
        Math.max(0, Math.floor((scrollY + screenHeight / 3) / chapterHeight)),
        chapterColors.length - 1
      );

      if (newChapter !== currentChapter) {
        setCurrentChapter(newChapter);

        // Aggressive lazy loading - only load current and next chapter
        setVisibleChapters(_prev => {
          const newVisible = new Set<number>();
          // Only load current chapter and next one
          newVisible.add(newChapter);
          if (newChapter + 1 < chapterColors.length) {
            newVisible.add(newChapter + 1);
          }
          // Keep previous chapter if scrolling up
          if (newChapter > 0) {
            newVisible.add(newChapter - 1);
          }
          return newVisible;
        });

        // Only animate background if not actively scrolling
        if (!isScrolling.current) {
          backgroundColorAnim.value = withTiming(newChapter, { duration: 400 }); // Faster transition
        } else {
          backgroundColorAnim.value = newChapter; // Instant during scroll
        }

        // Subtle haptic feedback for chapter transitions
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    },
    [currentChapter, backgroundColorAnim, chapterColors.length]
  );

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
        await sleepDataService.generateMockData(21); // Generate 3 weeks of data
      } catch {
        // Mock data already exists or generation failed - continue silently
      }
    };

    initializeMockData();

    // Initialize background color animation to start with first chapter
    backgroundColorAnim.value = 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goBack = useCallback(() => {
    subtleHaptic();
    if (navigation && navigation.goBack) {
      navigation.goBack();
    }
  }, [navigation]);

  // Memoized color arrays for performance
  const colorIndices = useMemo(
    () => chapterColors.map((_, index) => index),
    [chapterColors]
  );
  const primaryColors = useMemo(
    () => chapterColors.map(color => color.primary),
    [chapterColors]
  );
  const secondaryColors = useMemo(
    () => chapterColors.map(color => color.secondary),
    [chapterColors]
  );

  // Generate animated background colors using useAnimatedStyle
  const animatedBackgroundStyle = useAnimatedStyle(() => {
    const backgroundColor = interpolateColor(
      backgroundColorAnim.value,
      colorIndices,
      primaryColors
    );
    return { backgroundColor };
  }, [backgroundColorAnim, colorIndices, primaryColors]);

  const animatedSecondaryStyle = useAnimatedStyle(() => {
    const backgroundColor = interpolateColor(
      backgroundColorAnim.value,
      colorIndices,
      secondaryColors
    );
    return { backgroundColor };
  }, [backgroundColorAnim, colorIndices, secondaryColors]);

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
          <Icon name="arrow-back" size={24} color={uiColors.primary} />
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
        scrollEventThrottle={32}
        onScrollBeginDrag={() => {
          isScrolling.current = true;
        }}
        onScrollEndDrag={() => {
          setTimeout(() => {
            isScrolling.current = false;
          }, 100);
        }}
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
          {visibleChapters.has(1) ? (
            <SleepRiverTimelineSkia
              viewState={viewState}
              chapterColor={chapterColors[1]?.primary || '#3B82F6'}
              onDateSelect={() => {
                // Date selection not implemented for this view
              }} // Noop to prevent console logs
              onTimeRangeChange={() => {
                // Time range change not implemented for this view
              }} // Noop to prevent console logs
            />
          ) : (
            <View style={styles.placeholderContainer}>
              <Text style={styles.placeholderText}>Scroll to view...</Text>
            </View>
          )}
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
          {visibleChapters.has(2) ? (
            <LightweightVisualization
              chapterColor={chapterColors[2]?.primary || '#059669'}
              title="Sleep Landscape"
              type="landscape"
            />
          ) : (
            <View style={styles.placeholderContainer}>
              <Text style={styles.placeholderText}>
                Loading visualization...
              </Text>
            </View>
          )}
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
          {visibleChapters.has(3) ? (
            <LightweightVisualization
              chapterColor={chapterColors[3]?.primary || '#78716c'}
              title="Sleep Architecture"
              type="architecture"
            />
          ) : (
            <View style={styles.placeholderContainer}>
              <Text style={styles.placeholderText}>
                Loading visualization...
              </Text>
            </View>
          )}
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
          {visibleChapters.has(4) ? (
            <LightweightVisualization
              chapterColor={chapterColors[4]?.primary || '#7C3AED'}
              title="Sleep Signature"
              type="mandala"
            />
          ) : (
            <View style={styles.placeholderContainer}>
              <Text style={styles.placeholderText}>
                Loading visualization...
              </Text>
            </View>
          )}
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
          {visibleChapters.has(5) ? (
            <LightweightVisualization
              chapterColor={chapterColors[5]?.primary || '#0EA5E9'}
              title="Wave Patterns"
              type="waves"
            />
          ) : (
            <View style={styles.placeholderContainer}>
              <Text style={styles.placeholderText}>
                Loading visualization...
              </Text>
            </View>
          )}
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
          {visibleChapters.has(6) ? (
            <LightweightVisualization
              chapterColor={chapterColors[6]?.primary || '#16A34A'}
              title="Sleep Garden"
              type="garden"
            />
          ) : (
            <View style={styles.placeholderContainer}>
              <Text style={styles.placeholderText}>
                Loading visualization...
              </Text>
            </View>
          )}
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

  // Placeholder styles for lazy loading
  placeholderContainer: {
    height: 300,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  placeholderText: {
    fontSize: 16,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.6)',
  },
});

export default SleepHistoryScreen;
