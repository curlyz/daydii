import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Dimensions,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useBackground } from '@/contexts/BackgroundContext';
import { useShakeDetection } from '@/hooks/useShakeDetection';
import { GlassButton } from '@/components/GlassCard';
import {
  SleepHistoryViewType,
  SleepHistoryViewState,
  DailySleepRecord,
} from '@/types/sleep';
import SleepRiverTimeline from '@/components/sleep/SleepRiverTimeline';
import SleepMandala from '@/components/sleep/SleepMandala';
import SleepLandscape from '@/components/sleep/SleepLandscape';
import SleepWavePatterns from '@/components/sleep/SleepWavePatterns';
import SleepArchitecture from '@/components/sleep/SleepArchitecture';
import SleepGarden from '@/components/sleep/SleepGarden';

const { width: screenWidth } = Dimensions.get('window');

interface SleepHistoryScreenProps {
  navigation: any;
}

const SleepHistoryScreen: React.FC<SleepHistoryScreenProps> = ({
  navigation,
}) => {
  const { setBackground } = useBackground();

  // Subtle haptic feedback utility
  const subtleHaptic = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // View state management
  const [viewState, setViewState] = useState<SleepHistoryViewState>({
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

  // Animation values
  const viewTransition = useRef(new Animated.Value(0)).current;
  const headerOpacity = useRef(new Animated.Value(1)).current;

  // SHAKE for background color changes
  useShakeDetection({
    threshold: 1.5,
    debounce: 1000,
    onShake: () => {
      console.log('Sleep history shake! New colors...');
      setBackground('sleep');
      subtleHaptic();
    },
  });

  const viewConfigs = [
    {
      id: 'timeline',
      name: 'River',
      icon: 'water',
      component: SleepRiverTimeline,
    },
    {
      id: 'mandala',
      name: 'Mandala',
      icon: 'radio-button-on',
      component: SleepMandala,
    },
    {
      id: 'landscape',
      name: 'Landscape',
      icon: 'bar-chart',
      component: SleepLandscape,
    },
    { id: 'waves', name: 'Waves', icon: 'pulse', component: SleepWavePatterns },
    {
      id: 'blocks',
      name: 'Blocks',
      icon: 'grid',
      component: SleepArchitecture,
    },
    { id: 'garden', name: 'Garden', icon: 'leaf', component: SleepGarden },
  ];

  const changeView = (newView: SleepHistoryViewType) => {
    if (newView === viewState.currentView) return;

    subtleHaptic();

    // Animate view transition
    Animated.sequence([
      Animated.timing(viewTransition, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(viewTransition, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    // Change view after fade starts
    setTimeout(() => {
      setViewState(prev => ({
        ...prev,
        currentView: newView,
        visualizationConfig: {
          ...prev.visualizationConfig,
          type: getVisualizationType(newView),
        },
      }));
    }, 200);
  };

  const getVisualizationType = (view: SleepHistoryViewType) => {
    switch (view) {
      case 'timeline':
        return 'river';
      case 'daily_detail':
        return 'mandala';
      case 'weekly_landscape':
        return 'landscape';
      case 'monthly_garden':
        return 'garden';
      case 'insights':
        return 'waves';
      default:
        return 'river';
    }
  };

  const getCurrentViewComponent = () => {
    const config = viewConfigs.find(v => v.id === viewState.currentView);
    if (!config) return null;

    const Component = config.component;
    return (
      <Animated.View
        style={[
          styles.viewContainer,
          {
            opacity: Animated.subtract(1, viewTransition),
            transform: [
              {
                scale: Animated.add(
                  0.95,
                  Animated.multiply(viewTransition, -0.05)
                ),
              },
            ],
          },
        ]}
      >
        <Component
          viewState={viewState}
          onDateSelect={(date: Date) => {
            setViewState(prev => ({ ...prev, selectedDate: date }));
          }}
          onTimeRangeChange={(start: Date, end: Date) => {
            setViewState(prev => ({
              ...prev,
              timeRange: { start, end },
            }));
          }}
        />
      </Animated.View>
    );
  };

  const goBack = () => {
    subtleHaptic();
    navigation.goBack();
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Header */}
      <Animated.View style={[styles.header, { opacity: headerOpacity }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={goBack}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Sleep Journey</Text>

        <View style={styles.headerSpacer} />
      </Animated.View>

      {/* View Selector */}
      <View style={styles.viewSelector}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.viewSelectorContent}
        >
          {viewConfigs.map(config => (
            <TouchableOpacity
              key={config.id}
              style={[
                styles.viewSelectorButton,
                viewState.currentView === config.id &&
                  styles.viewSelectorButtonActive,
              ]}
              onPress={() => changeView(config.id as SleepHistoryViewType)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={config.icon as any}
                size={20}
                color={
                  viewState.currentView === config.id
                    ? '#FFFFFF'
                    : 'rgba(255, 255, 255, 0.6)'
                }
              />
              <Text
                style={[
                  styles.viewSelectorButtonText,
                  viewState.currentView === config.id &&
                    styles.viewSelectorButtonTextActive,
                ]}
              >
                {config.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Main Content Area */}
      <View style={styles.content}>{getCurrentViewComponent()}</View>

      {/* Footer Actions */}
      <View style={styles.footer}>
        <GlassButton
          title="Add Tonight's Plan"
          variant="secondary"
          size="medium"
          onPress={() => {
            // TODO: Navigate to sleep planning screen
            console.log('Navigate to sleep planning');
          }}
          style={styles.footerButton}
        />
      </View>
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
  viewSelector: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  viewSelectorContent: {
    gap: 12,
    paddingHorizontal: 4,
  },
  viewSelectorButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    gap: 8,
  },
  viewSelectorButtonActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    borderColor: 'rgba(255, 255, 255, 0.6)',
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  viewSelectorButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.6)',
  },
  viewSelectorButtonTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  viewContainer: {
    flex: 1,
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 20,
  },
  footerButton: {
    alignSelf: 'center',
    minWidth: 200,
  },
});

export default SleepHistoryScreen;
