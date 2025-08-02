import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { NavigationProp } from '@react-navigation/native';
import { GlassButton } from '@/components/GlassCard';
import { SleepHistoryViewState } from '@/types/sleep';
import SleepStorySection from '@/components/sleep/SleepStorySection';
import SleepRiverTimeline from '@/components/sleep/SleepRiverTimeline';
import SleepMandala from '@/components/sleep/SleepMandala';
import SleepLandscape from '@/components/sleep/SleepLandscape';
import SleepWavePatterns from '@/components/sleep/SleepWavePatterns';
import SleepArchitecture from '@/components/sleep/SleepArchitecture';
import SleepGarden from '@/components/sleep/SleepGarden';
import { sleepDataService } from '@/services/SleepDataService';
import {
  SLEEP_STORY_CHAPTERS,
  getContextualEncouragement,
} from '@/constants/sleepStoryContent';

interface SleepHistoryScreenProps {
  navigation: NavigationProp<Record<string, unknown>>;
}

// Hero Summary Component
const HeroSummary: React.FC<{
  sleepScore: number;
  streak: number;
  improvement: number;
}> = ({ sleepScore, streak, improvement }) => {
  const progressAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: sleepScore / 10,
      duration: 2000,
      useNativeDriver: false,
    }).start();

    // Gentle breathing animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [sleepScore, progressAnim, pulseAnim]);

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
        color: '#FDE047',
        description: 'Steady improvement',
      };
    if (score >= 5.5)
      return {
        text: 'Taking Root',
        color: '#F59E0B',
        description: 'Building foundations',
      };
    if (score >= 4.5)
      return {
        text: 'Sprouting',
        color: '#EF4444',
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
    if (change >= 0.1) return { text: 'Gentle Rise', color: '#FDE047' };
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
              <Animated.View
                key={i}
                style={[
                  styles.petal,
                  {
                    transform: [
                      { translateX: Math.cos(angle) * 60 },
                      { translateY: Math.sin(angle) * 60 },
                      { rotate: `${i * 45}deg` },
                    ],
                    opacity: progressAnim.interpolate({
                      inputRange: [0, (i + 1) / 8],
                      outputRange: [0.2, isActive ? 0.8 : 0.2],
                      extrapolate: 'clamp',
                    }),
                    backgroundColor: wellness.color,
                  },
                ]}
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

  // Initialize mock data on component mount
  useEffect(() => {
    const initializeMockData = async () => {
      try {
        console.log('Generating mock sleep data for visualization...');
        await sleepDataService.generateMockData(21); // Generate 3 weeks of data
        console.log('Mock data generated successfully');
      } catch (error) {
        console.log('Mock data already exists or generation failed:', error);
      }
    };

    initializeMockData();
  }, []);

  const goBack = () => {
    subtleHaptic();
    if (navigation && navigation.goBack) {
      navigation.goBack();
    } else {
      console.log('Navigation goBack not available');
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={goBack}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Your Sleep Journey</Text>

        <View style={styles.headerSpacer} />
      </View>

      {/* Story Scroll */}
      <ScrollView
        style={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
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
            onDateSelect={date => console.log('Selected date:', date)}
            onTimeRangeChange={(start, end) =>
              console.log('Time range changed:', start, end)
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
            onDateSelect={date => console.log('Selected date:', date)}
            onTimeRangeChange={(start, end) =>
              console.log('Time range changed:', start, end)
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
            onDateSelect={date => console.log('Selected date:', date)}
            onTimeRangeChange={(start, end) =>
              console.log('Time range changed:', start, end)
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
            onDateSelect={date => console.log('Selected date:', date)}
            onTimeRangeChange={(start, end) =>
              console.log('Time range changed:', start, end)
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
            onDateSelect={date => console.log('Selected date:', date)}
            onTimeRangeChange={(start, end) =>
              console.log('Time range changed:', start, end)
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
            onDateSelect={date => console.log('Selected date:', date)}
            onTimeRangeChange={(start, end) =>
              console.log('Time range changed:', start, end)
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
              console.log('Set sleep intention');
            }}
            style={styles.footerButton}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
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
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  headerSpacer: {
    width: 44,
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },

  // Hero Summary Styles
  heroContainer: {
    alignItems: 'center',
  },
  scoreContainer: {
    position: 'relative',
    marginBottom: 30,
  },
  scoreCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressRing: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    top: -5,
    left: -5,
  },
  scoreNumber: {
    fontSize: 32,
    fontWeight: '300',
    color: '#FFFFFF',
  },
  scoreLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.7)',
    textTransform: 'uppercase',
    letterSpacing: 1,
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
    fontSize: 24,
    fontWeight: '600',
    color: '#FFFFFF',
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
});

export default SleepHistoryScreen;
