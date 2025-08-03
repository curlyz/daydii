import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedProps,
  withSpring,
  withTiming,
  withRepeat,
  interpolate,
} from 'react-native-reanimated';
import Svg, {
  Path,
  Defs,
  LinearGradient,
  Stop,
  G,
  Circle,
} from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import GlassChartContainer from '@/components/ui/layout/GlassChartContainer';

const AnimatedPath = Animated.createAnimatedComponent(Path);

import { SleepHistoryViewState } from '@/types/sleep';
const { width: screenWidth } = Dimensions.get('window');

interface SleepRiverTimelineProps {
  viewState: SleepHistoryViewState;
  onDateSelect: (date: Date) => void;
  onTimeRangeChange: (start: Date, end: Date) => void;
  chapterColor?: string;
}

const SleepRiverTimeline: React.FC<SleepRiverTimelineProps> = ({
  onDateSelect,
  chapterColor = '#3B82F6',
}) => {
  const animatedValue = useSharedValue(0);
  const riverFlow = useSharedValue(0);

  useEffect(() => {
    // Start river flow animation
    riverFlow.value = withRepeat(
      withTiming(1, {
        duration: 8000,
      }),
      -1,
      false
    );

    // Entrance animation
    animatedValue.value = withSpring(1, {
      damping: 8,
      stiffness: 50,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Generate mock sleep data for demonstration
  const generateRiverData = () => {
    const days = 7;
    const data = [];

    for (let i = 0; i < days; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);

      // Mock sleep quality (1-5)
      const quality = Math.random() * 4 + 1;

      // Generate river path based on quality
      const smoothness = quality / 5; // 0-1
      const width = 20 + quality * 8; // river width
      const turbulence = (5 - quality) * 2; // how choppy

      data.unshift({
        date,
        quality,
        smoothness,
        width,
        turbulence,
        sleepDuration: 6 + Math.random() * 3, // 6-9 hours
        wakeUpSuccess: quality > 2.5,
      });
    }

    return data;
  };

  const riverData = generateRiverData();

  // Generate SVG path for river
  const generateRiverPath = () => {
    const svgWidth = screenWidth - 40;
    const svgHeight = 400;
    const segmentWidth = svgWidth / riverData.length;

    let path = `M 0 ${svgHeight / 2}`;

    riverData.forEach((day, index) => {
      const x = index * segmentWidth;
      const centerY = svgHeight / 2;

      // Add some organic variation based on sleep quality
      const variation = Math.sin(index * 0.8) * day.turbulence;
      const y = centerY + variation;

      if (index === 0) {
        path += ` L ${x} ${y}`;
      } else {
        // Smooth curves for better sleep, jagged for poor sleep
        const cp1x = x - segmentWidth * 0.5;
        const cp1y = y + (Math.random() - 0.5) * day.turbulence;
        const cp2x = x - segmentWidth * 0.3;
        const cp2y = y;

        path += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${x} ${y}`;
      }
    });

    return path;
  };

  const handleDayPress = (dayIndex: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const dayData = riverData[dayIndex];
    if (dayData) {
      onDateSelect(dayData.date);
    }
  };

  const riverPath = generateRiverPath();
  const svgWidth = screenWidth - 40;
  const svgHeight = 400;

  const animatedContainerStyle = useAnimatedStyle(() => {
    return {
      opacity: animatedValue.value,
      transform: [
        {
          translateY: interpolate(animatedValue.value, [0, 1], [50, 0]),
        },
      ],
    };
  });

  const animatedFlowProps = useAnimatedProps(() => {
    return {
      strokeDashoffset: interpolate(riverFlow.value, [0, 1], [0, -90]),
    };
  });

  return (
    <GlassChartContainer chapterColor={chapterColor} pulseEffect={true}>
      <Animated.View style={[styles.containerContent, animatedContainerStyle]}>
        <View style={styles.riverContainer}>
          <Svg width={svgWidth} height={svgHeight} style={styles.riverSvg}>
            <Defs>
              {/* River gradient */}
              <LinearGradient
                id="riverGradient"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%"
              >
                <Stop offset="0%" stopColor="#1E3A8A" stopOpacity="0.3" />
                <Stop offset="50%" stopColor="#3B82F6" stopOpacity="0.6" />
                <Stop offset="100%" stopColor="#60A5FA" stopOpacity="0.8" />
              </LinearGradient>

              {/* Flow gradient for animation */}
              <LinearGradient
                id="flowGradient"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%"
              >
                <Stop offset="0%" stopColor="rgba(255,255,255,0)" />
                <Stop offset="50%" stopColor="rgba(255,255,255,0.3)" />
                <Stop offset="100%" stopColor="rgba(255,255,255,0)" />
              </LinearGradient>
            </Defs>

            <G>
              {/* Main river path */}
              <Path
                d={riverPath}
                stroke="url(#riverGradient)"
                strokeWidth="40"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />

              {/* Flow animation overlay */}
              <AnimatedPath
                d={riverPath}
                stroke="url(#flowGradient)"
                strokeWidth="20"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                strokeDasharray="30 60"
                animatedProps={animatedFlowProps}
              />

              {/* Day markers */}
              {riverData.map((day, index) => {
                const x =
                  (index * svgWidth) / riverData.length +
                  svgWidth / riverData.length / 2;
                const y =
                  svgHeight / 2 + Math.sin(index * 0.8) * day.turbulence;

                return (
                  <TouchableOpacity
                    key={index}
                    onPress={() => handleDayPress(index)}
                    activeOpacity={0.7}
                  >
                    <Circle
                      cx={x}
                      cy={y}
                      r={day.wakeUpSuccess ? 8 : 6}
                      fill={
                        day.wakeUpSuccess ? '#4ADE80' : 'rgba(255,255,255,0.6)'
                      }
                      stroke="rgba(255,255,255,0.8)"
                      strokeWidth="2"
                    />
                  </TouchableOpacity>
                );
              })}
            </G>
          </Svg>
        </View>

        {/* River legend */}
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, styles.legendDotGold]} />
            <Text style={styles.legendText}>Goal achieved</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, styles.legendDotWhite]} />
            <Text style={styles.legendText}>Missed target</Text>
          </View>
        </View>

        {/* River quality indicators */}
        <Animated.View style={styles.qualityIndicators}>
          <View style={styles.qualityItem}>
            <View style={[styles.qualityLine, styles.qualityLineBlue]} />
            <Text style={styles.qualityLabel}>Smooth flow</Text>
          </View>
          <View style={styles.qualityItem}>
            <View style={[styles.qualityLine, styles.qualityLineRed]} />
            <Text style={styles.qualityLabel}>Choppy waters</Text>
          </View>
        </Animated.View>
      </Animated.View>
    </GlassChartContainer>
  );
};

const styles = StyleSheet.create({
  containerContent: {
    minHeight: 400,
  },
  riverContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  riverSvg: {
    backgroundColor: 'transparent',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
    gap: 24,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
  },
  qualityIndicators: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 12,
  },
  qualityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  qualityLine: {
    height: 4,
    borderRadius: 2,
  },
  qualityLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '500',
  },
  legendDotGold: {
    backgroundColor: '#4ADE80',
  },
  legendDotWhite: {
    backgroundColor: 'rgba(255,255,255,0.6)',
  },
  qualityLineBlue: {
    backgroundColor: '#3B82F6',
    width: 60,
  },
  qualityLineRed: {
    backgroundColor: '#64748b',
    width: 30,
  },
});

export default SleepRiverTimeline;
