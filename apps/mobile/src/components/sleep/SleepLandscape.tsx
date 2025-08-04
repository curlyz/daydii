import React, { useEffect } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Text,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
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
import { SleepHistoryViewState } from '@/types/sleep';

const { width: screenWidth } = Dimensions.get('window');

interface DayData {
  day: string;
  date: Date;
  quality: number;
  mountainHeight: number;
  smoothness: number;
  peakCount: number;
  sleepDuration: number;
  consistency: number;
}

interface SleepLandscapeProps {
  viewState: SleepHistoryViewState;
  onDateSelect: (date: Date) => void;
  onTimeRangeChange: (start: Date, end: Date) => void;
  chapterColor?: string;
}

const SleepLandscape: React.FC<SleepLandscapeProps> = ({
  onDateSelect,
  chapterColor = '#059669',
}) => {
  const animatedValue = useSharedValue(0);
  const cloudDrift = useSharedValue(0);

  useEffect(() => {
    // Entrance animation
    animatedValue.value = withSpring(1, {
      damping: 8,
      stiffness: 30,
    });

    // Cloud drifting animation
    cloudDrift.value = withRepeat(
      withTiming(1, {
        duration: 20000,
      }),
      -1,
      false
    );

    // Cleanup function to stop infinite animation
    return () => {
      cloudDrift.value = withTiming(0, { duration: 300 });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Generate landscape data for the week
  const generateLandscapeData = (): DayData[] => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const data: DayData[] = [];

    days.forEach((day, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));

      // Mock sleep quality affects mountain height
      const baseQuality = 3 + Math.sin(index * 0.8) * 1.5;
      const quality = Math.max(1, Math.min(5, baseQuality));

      // Generate terrain based on sleep patterns
      const mountainHeight = 50 + quality * 30; // 50-200px
      const smoothness = quality / 5; // how jagged the terrain is
      const peakCount = Math.floor(1 + quality); // 1-5 peaks

      data.push({
        day,
        date,
        quality: Math.round(quality),
        mountainHeight,
        smoothness,
        peakCount,
        sleepDuration: 6 + Math.random() * 3,
        consistency: 0.3 + quality * 0.15,
      });
    });

    return data;
  };

  const landscapeData = generateLandscapeData();
  const svgWidth = screenWidth - 40;
  const svgHeight = 350;
  const baselineY = svgHeight - 50;

  // Generate mountain paths for each day
  const generateMountainPath = (dayData: DayData, dayIndex: number) => {
    const segmentWidth = svgWidth / landscapeData.length;
    const startX = dayIndex * segmentWidth;
    const endX = (dayIndex + 1) * segmentWidth;

    const peaks: Array<{ x: number; y: number }> = [];
    const peakSpacing = segmentWidth / (dayData.peakCount + 1);

    // Generate peak points
    for (let i = 0; i < dayData.peakCount; i++) {
      const peakX = startX + (i + 1) * peakSpacing;
      const heightVariation = dayData.smoothness * 0.8 + 0.2; // 0.2-1.0
      const peakY = baselineY - dayData.mountainHeight * heightVariation;
      peaks.push({ x: peakX, y: peakY });
    }

    // Build path
    let path = `M ${startX} ${baselineY}`;

    peaks.forEach((peak, index) => {
      if (dayData.smoothness > 0.7) {
        // Smooth mountains for good sleep
        const cp1x =
          index === 0
            ? startX + segmentWidth * 0.2
            : (peaks[index - 1]?.x ?? startX) + peakSpacing * 0.3;
        const cp1y =
          index === 0 ? baselineY : (peaks[index - 1]?.y ?? baselineY);
        const cp2x = peak.x - peakSpacing * 0.3;
        const cp2y = peak.y;

        path += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${peak.x} ${peak.y}`;
      } else {
        // Jagged mountains for poor sleep
        path += ` L ${peak.x} ${peak.y}`;
      }
    });

    path += ` L ${endX} ${baselineY} Z`;

    return path;
  };

  // Generate cloud positions
  const generateClouds = () => {
    const clouds = [];
    const cloudCount = 5;

    for (let i = 0; i < cloudCount; i++) {
      const x = (i * svgWidth) / cloudCount + Math.random() * 60;
      const y = 30 + Math.random() * 80;
      const size = 15 + Math.random() * 10;
      const opacity = 0.2 + Math.random() * 0.4;

      clouds.push({ x, y, size, opacity });
    }

    return clouds;
  };

  const clouds = generateClouds();

  const handleDayPress = (dayIndex: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onDateSelect(landscapeData[dayIndex]?.date ?? new Date());
  };

  const animatedContainerStyle = useAnimatedStyle(() => {
    return {
      opacity: animatedValue.value,
      transform: [
        {
          translateY: interpolate(animatedValue.value, [0, 1], [30, 0]),
        },
      ],
    };
  });

  return (
    <GlassChartContainer chapterColor={chapterColor} pulseEffect={true}>
      <Animated.View style={[styles.containerContent, animatedContainerStyle]}>
        {/* Week selector */}
        <View style={styles.weekSelector}>
          <Text style={styles.weekTitle}>Sleep Terrain - This Week</Text>
          <View style={styles.weekDays}>
            {landscapeData.map((day, index) => (
              <TouchableOpacity
                key={index}
                style={styles.dayButton}
                onPress={() => handleDayPress(index)}
                activeOpacity={0.7}
              >
                <Text style={styles.dayText}>{day.day}</Text>
                <View
                  style={[
                    styles.qualityIndicator,
                    day.quality >= 4
                      ? styles.qualityHigh
                      : day.quality >= 3
                        ? styles.qualityMedium
                        : styles.qualityLow,
                  ]}
                />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Landscape visualization */}
        <View style={styles.landscapeContainer}>
          <Svg width={svgWidth} height={svgHeight} style={styles.landscapeSvg}>
            <Defs>
              {/* Mountain gradients */}
              <LinearGradient
                id="mountainGradient"
                x1="0%"
                y1="0%"
                x2="0%"
                y2="100%"
              >
                <Stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.8" />
                <Stop offset="50%" stopColor="#6366F1" stopOpacity="0.6" />
                <Stop offset="100%" stopColor="#3B82F6" stopOpacity="0.4" />
              </LinearGradient>

              <LinearGradient
                id="skyGradient"
                x1="0%"
                y1="0%"
                x2="0%"
                y2="100%"
              >
                <Stop offset="0%" stopColor="#1E1B4B" stopOpacity="0.3" />
                <Stop offset="50%" stopColor="#312E81" stopOpacity="0.2" />
                <Stop offset="100%" stopColor="#1E3A8A" stopOpacity="0.1" />
              </LinearGradient>
            </Defs>

            <G>
              {/* Sky background */}
              <Path
                d={`M 0 0 L ${svgWidth} 0 L ${svgWidth} ${svgHeight} L 0 ${svgHeight} Z`}
                fill="url(#skyGradient)"
              />

              {/* Floating clouds */}
              <G>
                {clouds.map((cloud, index) => (
                  <G key={index}>
                    <Circle
                      cx={cloud.x}
                      cy={cloud.y}
                      r={cloud.size}
                      fill="rgba(255,255,255,0.3)"
                      opacity={cloud.opacity}
                    />
                    <Circle
                      cx={cloud.x + cloud.size * 0.7}
                      cy={cloud.y + cloud.size * 0.2}
                      r={cloud.size * 0.8}
                      fill="rgba(255,255,255,0.25)"
                      opacity={cloud.opacity}
                    />
                    <Circle
                      cx={cloud.x - cloud.size * 0.5}
                      cy={cloud.y + cloud.size * 0.3}
                      r={cloud.size * 0.6}
                      fill="rgba(255,255,255,0.2)"
                      opacity={cloud.opacity}
                    />
                  </G>
                ))}
              </G>

              {/* Mountain ranges for each day */}
              {landscapeData.map((dayData, index) => {
                const mountainPath = generateMountainPath(dayData, index);
                const opacity = 0.4 + dayData.consistency * 0.6;

                return (
                  <TouchableOpacity
                    key={index}
                    onPress={() => handleDayPress(index)}
                    activeOpacity={0.8}
                  >
                    <Path
                      d={mountainPath}
                      fill="url(#mountainGradient)"
                      opacity={opacity}
                      stroke="rgba(255,255,255,0.3)"
                      strokeWidth="1"
                    />
                  </TouchableOpacity>
                );
              })}

              {/* Ground line */}
              <Path
                d={`M 0 ${baselineY} L ${svgWidth} ${baselineY}`}
                stroke="rgba(255,255,255,0.4)"
                strokeWidth="2"
              />

              {/* Day markers */}
              {landscapeData.map((dayData, index) => {
                const segmentWidth = svgWidth / landscapeData.length;
                const centerX = index * segmentWidth + segmentWidth / 2;

                return (
                  <React.Fragment key={index}>
                    <Circle
                      cx={centerX}
                      cy={baselineY + 10}
                      r={4}
                      fill={
                        dayData.quality >= 4
                          ? '#4ADE80'
                          : dayData.quality >= 3
                            ? '#FDE047'
                            : '#FB7185'
                      }
                      opacity={0.8}
                    />
                  </React.Fragment>
                );
              })}
            </G>
          </Svg>
        </View>

        {/* Terrain legend */}
        <Animated.View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendShape, styles.legendShapeHigh]} />
            <Text style={styles.legendText}>High peaks: Great sleep</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendShape, styles.legendShapeMedium]} />
            <Text style={styles.legendText}>Rolling hills: Good sleep</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendShape, styles.legendShapeLow]} />
            <Text style={styles.legendText}>
              Flat plains: Needs improvement
            </Text>
          </View>
        </Animated.View>
      </Animated.View>
    </GlassChartContainer>
  );
};

const styles = StyleSheet.create({
  containerContent: {
    flex: 1,
  },
  weekSelector: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  weekTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.95)',
    textAlign: 'center',
    marginBottom: 16,
  },
  weekDays: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  dayButton: {
    alignItems: 'center',
    gap: 8,
  },
  dayText: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.85)',
  },
  qualityIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  qualityHigh: {
    backgroundColor: '#4ADE80',
  },
  qualityMedium: {
    backgroundColor: '#FDE047',
  },
  qualityLow: {
    backgroundColor: '#FB7185',
  },
  landscapeContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
  },
  landscapeSvg: {
    backgroundColor: 'transparent',
  },
  legend: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  legendShape: {
    width: 30,
    borderRadius: 2,
  },
  legendShapeHigh: {
    backgroundColor: '#8B5CF6',
    height: 20,
  },
  legendShapeMedium: {
    backgroundColor: '#6366F1',
    height: 12,
  },
  legendShapeLow: {
    backgroundColor: '#3B82F6',
    height: 6,
  },
  legendText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '500',
  },
});

export default SleepLandscape;
