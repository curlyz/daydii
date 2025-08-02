import React, { useRef, useEffect } from 'react';
import { View, StyleSheet, Animated, Dimensions, Text } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop, G } from 'react-native-svg';
import { SleepHistoryViewState } from '@/types/sleep';

const { width: screenWidth } = Dimensions.get('window');

interface SleepWavePatternsProps {
  viewState: SleepHistoryViewState;
  onDateSelect: (date: Date) => void;
  onTimeRangeChange: (start: Date, end: Date) => void;
}

const SleepWavePatterns: React.FC<SleepWavePatternsProps> = ({
  viewState,
  onDateSelect,
  onTimeRangeChange,
}) => {
  const animatedValue = useRef(new Animated.Value(0)).current;
  const waveAnimation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(animatedValue, {
      toValue: 1,
      tension: 40,
      friction: 8,
      useNativeDriver: true,
    }).start();

    Animated.loop(
      Animated.timing(waveAnimation, {
        toValue: 1,
        duration: 4000,
        useNativeDriver: false,
      })
    ).start();
  }, []);

  const generateWavePath = (
    amplitude: number,
    frequency: number,
    phase: number,
    yOffset: number
  ) => {
    const points = 100;
    const svgWidth = screenWidth - 40;
    let path = '';

    for (let i = 0; i <= points; i++) {
      const x = (i / points) * svgWidth;
      const y =
        yOffset +
        amplitude * Math.sin((i / points) * frequency * Math.PI * 2 + phase);
      path += `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    }

    return path;
  };

  const svgWidth = screenWidth - 40;
  const svgHeight = 300;

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: animatedValue,
          transform: [
            {
              translateY: animatedValue.interpolate({
                inputRange: [0, 1],
                outputRange: [30, 0],
              }),
            },
          ],
        },
      ]}
    >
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
              <Stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.8" />
              <Stop offset="100%" stopColor="#3B82F6" stopOpacity="0.6" />
            </LinearGradient>
            <LinearGradient
              id="waketimeGradient"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="0%"
            >
              <Stop offset="0%" stopColor="#F59E0B" stopOpacity="0.8" />
              <Stop offset="100%" stopColor="#EF4444" stopOpacity="0.6" />
            </LinearGradient>
            <LinearGradient
              id="screenGradient"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="0%"
            >
              <Stop offset="0%" stopColor="#10B981" stopOpacity="0.8" />
              <Stop offset="100%" stopColor="#059669" stopOpacity="0.6" />
            </LinearGradient>
          </Defs>

          <G>
            {/* Bedtime consistency wave */}
            <Animated.G>
              <Path
                d={generateWavePath(20, 3, 0, 80)}
                stroke="url(#bedtimeGradient)"
                strokeWidth="3"
                fill="none"
                strokeDasharray="5 5"
                strokeDashoffset={waveAnimation.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -10],
                })}
              />
            </Animated.G>

            {/* Wake time flow wave */}
            <Animated.G>
              <Path
                d={generateWavePath(25, 2.5, Math.PI / 3, 150)}
                stroke="url(#waketimeGradient)"
                strokeWidth="4"
                fill="none"
                strokeDashoffset={waveAnimation.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 8],
                })}
              />
            </Animated.G>

            {/* Screen time impact wave */}
            <Animated.G>
              <Path
                d={generateWavePath(15, 4, Math.PI / 2, 220)}
                stroke="url(#screenGradient)"
                strokeWidth="2"
                fill="none"
                strokeDasharray="3 7"
                strokeDashoffset={waveAnimation.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -15],
                })}
              />
            </Animated.G>
          </G>
        </Svg>
      </View>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendLine, { backgroundColor: '#8B5CF6' }]} />
          <Text style={styles.legendText}>Bedtime Consistency</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendLine, { backgroundColor: '#F59E0B' }]} />
          <Text style={styles.legendText}>Wake Time Flow</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendLine, { backgroundColor: '#10B981' }]} />
          <Text style={styles.legendText}>Screen Impact</Text>
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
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
  legendText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '500',
  },
});

export default SleepWavePatterns;
