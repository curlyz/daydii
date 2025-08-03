import React, { useRef, useEffect } from 'react';
import { View, StyleSheet, Dimensions, Text } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedProps,
  withTiming,
  withRepeat,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Path, Defs, LinearGradient, Stop, G } from 'react-native-svg';
const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedG = Animated.createAnimatedComponent(G);

import GlassChartContainer from '@/components/ui/layout/GlassChartContainer';
import { SleepHistoryViewState } from '@/types/sleep';
import {
  getRandomDarkColor,
  SLEEP_COLOR_PALETTE,
  generateHarmoniousScheme,
} from '@/constants/sleepColors';
const { width: screenWidth } = Dimensions.get('window');

interface WaveDataPoint {
  day: number;
  date: Date;
  bedtimeConsistency: number;
  wakeTimeStability: number;
  screenTimeImpact: number;
  sleepQuality: number;
}

interface SleepWavePatternsProps {
  viewState: SleepHistoryViewState;
  onDateSelect: (date: Date) => void;
  onTimeRangeChange: (start: Date, end: Date) => void;
  chapterColor?: string;
}

const SleepWavePatterns: React.FC<SleepWavePatternsProps> = ({
  chapterColor = '#0EA5E9',
}) => {
  const animatedValue = useSharedValue(0);
  const waveAnimation = useSharedValue(0);

  // Generate harmonious color scheme for this instance
  const colorScheme = useRef(generateHarmoniousScheme()).current;

  useEffect(() => {
    animatedValue.value = withSpring(1, {
      damping: 12,
      stiffness: 100,
    });

    waveAnimation.value = withRepeat(
      withTiming(1, { duration: 4000 }),
      -1,
      false
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Generate mock wave data based on sleep patterns
  const generateWaveData = () => {
    const days = 14; // 2 weeks
    const data = [];

    for (let i = 0; i < days; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);

      const baseQuality = 3 + Math.sin(i * 0.5) * 1.5;
      const quality = Math.max(1, Math.min(5, baseQuality));

      data.push({
        day: i,
        date,
        bedtimeConsistency: 0.5 + (quality / 5) * 0.5,
        wakeTimeStability: 0.4 + (quality / 5) * 0.6,
        screenTimeImpact: 0.8 - (quality / 5) * 0.6, // Inverse correlation
        sleepQuality: quality,
      });
    }

    return data.reverse(); // Show chronologically
  };

  const waveData = generateWaveData();

  const generateWavePath = (
    amplitude: number,
    frequency: number,
    phase: number,
    yOffset: number,
    dataPoints: WaveDataPoint[]
  ) => {
    const svgWidth = screenWidth - 40;
    let path = '';

    dataPoints.forEach((point, i) => {
      const x = (i / (dataPoints.length - 1)) * svgWidth;

      // Modify wave based on actual data
      const dataInfluence = point.bedtimeConsistency || 0.5;
      const adjustedAmplitude = amplitude * (0.5 + dataInfluence * 0.5);

      const baseY =
        yOffset +
        adjustedAmplitude *
          Math.sin((i / dataPoints.length) * frequency * Math.PI * 2 + phase);

      // Add some noise for realism
      const noise = (Math.random() - 0.5) * 5;
      const y = baseY + noise;

      path += `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    });

    return path;
  };

  const svgWidth = screenWidth - 40;
  const svgHeight = 300;

  const animatedContainerStyle = useAnimatedStyle(() => {
    return {
      opacity: animatedValue.value,
      transform: [
        {
          translateY: (1 - animatedValue.value) * 30,
        },
      ],
    };
  });

  const animatedWave1Props = useAnimatedProps(() => {
    return {
      strokeDashoffset: -waveAnimation.value * 10,
    };
  });

  const animatedWave2Props = useAnimatedProps(() => {
    return {
      strokeDashoffset: waveAnimation.value * 8,
    };
  });

  const animatedWave3Props = useAnimatedProps(() => {
    return {
      strokeDashoffset: -waveAnimation.value * 15,
    };
  });

  return (
    <GlassChartContainer chapterColor={chapterColor} pulseEffect={true}>
      <Animated.View style={[styles.containerContent, animatedContainerStyle]}>
        <Text style={styles.title}>Sleep Rhythm Patterns</Text>

        <View style={styles.waveContainer}>
          <Svg width={svgWidth} height={svgHeight}>
            <Defs>
              <LinearGradient
                id="bedtimeGradient"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%"
              >
                <Stop
                  offset="0%"
                  stopColor={colorScheme.primary}
                  stopOpacity="0.8"
                />
                <Stop
                  offset="100%"
                  stopColor={colorScheme.secondary}
                  stopOpacity="0.6"
                />
              </LinearGradient>
              <LinearGradient
                id="waketimeGradient"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%"
              >
                <Stop
                  offset="0%"
                  stopColor={getRandomDarkColor('neutral')}
                  stopOpacity="0.8"
                />
                <Stop
                  offset="100%"
                  stopColor={getRandomDarkColor('tranquil')}
                  stopOpacity="0.6"
                />
              </LinearGradient>
              <LinearGradient
                id="screenGradient"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%"
              >
                <Stop
                  offset="0%"
                  stopColor={colorScheme.accent}
                  stopOpacity="0.8"
                />
                <Stop
                  offset="100%"
                  stopColor={colorScheme.background}
                  stopOpacity="0.6"
                />
              </LinearGradient>
            </Defs>

            <G>
              {/* Bedtime consistency wave */}
              <AnimatedG>
                <AnimatedPath
                  d={generateWavePath(20, 3, 0, 80, waveData)}
                  stroke="url(#bedtimeGradient)"
                  strokeWidth="3"
                  fill="none"
                  strokeDasharray="5 5"
                  animatedProps={animatedWave1Props}
                />
              </AnimatedG>

              {/* Wake time flow wave */}
              <AnimatedG>
                <AnimatedPath
                  d={generateWavePath(25, 2.5, Math.PI / 3, 150, waveData)}
                  stroke="url(#waketimeGradient)"
                  strokeWidth="4"
                  fill="none"
                  animatedProps={animatedWave2Props}
                />
              </AnimatedG>

              {/* Screen time impact wave */}
              <AnimatedG>
                <AnimatedPath
                  d={generateWavePath(15, 4, Math.PI / 2, 220, waveData)}
                  stroke="url(#screenGradient)"
                  strokeWidth="2"
                  fill="none"
                  strokeDasharray="3 7"
                  animatedProps={animatedWave3Props}
                />
              </AnimatedG>
            </G>
          </Svg>
        </View>

        <Animated.View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendLine, styles.legendLineBedtime]} />
            <Text style={styles.legendText}>Bedtime Consistency</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendLine, styles.legendLineWakeTime]} />
            <Text style={styles.legendText}>Wake Time Flow</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendLine, styles.legendLineScreen]} />
            <Text style={styles.legendText}>Screen Impact</Text>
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
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.95)',
    textAlign: 'center',
    marginBottom: 30,
  },
  waveContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  legend: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  legendLine: {
    width: 30,
    height: 3,
    borderRadius: 2,
  },
  legendLineBedtime: {
    backgroundColor: SLEEP_COLOR_PALETTE.gentle[1],
  },
  legendLineWakeTime: {
    backgroundColor: SLEEP_COLOR_PALETTE.neutral[1],
  },
  legendLineScreen: {
    backgroundColor: SLEEP_COLOR_PALETTE.peaceful[1],
  },
  legendText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '500',
  },
});

export default SleepWavePatterns;
