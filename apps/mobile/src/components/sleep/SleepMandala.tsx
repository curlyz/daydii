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
  withSequence,
  interpolate,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Path,
  Defs,
  RadialGradient,
  Stop,
  G,
  Polygon,
} from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import GlassChartContainer from '@/components/ui/layout/GlassChartContainer';
import { SleepHistoryViewState } from '@/types/sleep';

const { width: screenWidth } = Dimensions.get('window');

interface MandalaLayer {
  type: string;
  radius: number;
  opacity?: number;
  color?: string;
  segments?: number;
  thickness?: number;
  strength?: number;
  exercise?: number;
  screenTime?: number;
}

interface SleepMandalaProps {
  viewState: SleepHistoryViewState;
  onDateSelect: (date: Date) => void;
  onTimeRangeChange: (start: Date, end: Date) => void;
  chapterColor?: string;
}

const SleepMandala: React.FC<SleepMandalaProps> = ({
  onDateSelect,
  chapterColor = '#7C3AED',
}) => {
  const animatedValue = useSharedValue(0);
  const rotationValue = useSharedValue(0);
  const pulseValue = useSharedValue(1);

  useEffect(() => {
    // Entrance animation
    animatedValue.value = withSpring(1, {
      damping: 8,
      stiffness: 40,
    });

    // Continuous rotation
    rotationValue.value = withRepeat(
      withTiming(1, {
        duration: 60000, // 1 minute for full rotation
      }),
      -1,
      false
    );

    // Gentle pulsing
    pulseValue.value = withRepeat(
      withSequence(
        withTiming(1.05, {
          duration: 3000,
        }),
        withTiming(1, {
          duration: 3000,
        })
      ),
      -1,
      false
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Generate mock sleep data for today
  const generateMandalaData = () => {
    const sleepQuality = 4; // Mock quality 1-5
    const sleepDuration = 7.5; // 7.5 hours
    const wakeUpSuccess = true;
    const snoozeCount = 0;
    const bedtimeConsistency = 0.85; // 85% consistent

    return {
      sleepQuality,
      sleepDuration,
      wakeUpSuccess,
      snoozeCount,
      bedtimeConsistency,
      energyLevel: sleepQuality,
      screenTime: 45, // minutes before bed
      exercise: 30, // minutes
    };
  };

  const mandalaData = generateMandalaData();
  const centerX = (screenWidth - 40) / 2;
  const centerY = 200;
  const maxRadius = Math.min(centerX, centerY) - 40;

  // Generate mandala layers based on sleep data
  const generateMandalaLayers = () => {
    const layers = [];

    // Center core - sleep quality
    const coreRadius = 20 + (mandalaData.sleepQuality / 5) * 30;
    const coreOpacity = 0.3 + (mandalaData.sleepQuality / 5) * 0.7;

    layers.push({
      type: 'core',
      radius: coreRadius,
      opacity: coreOpacity,
      color: mandalaData.wakeUpSuccess ? '#4ADE80' : '#64748b',
    });

    // First ring - sleep duration
    const durationRadius = coreRadius + 40;
    const durationSegments = Math.floor(mandalaData.sleepDuration);

    layers.push({
      type: 'duration',
      radius: durationRadius,
      segments: durationSegments,
      thickness: 15,
      color: '#4A90E2',
    });

    // Second ring - consistency
    const consistencyRadius = durationRadius + 35;
    const consistencyStrength = mandalaData.bedtimeConsistency;

    layers.push({
      type: 'consistency',
      radius: consistencyRadius,
      strength: consistencyStrength,
      thickness: 12,
      color: '#7B68EE',
    });

    // Outer ring - lifestyle factors
    const lifestyleRadius = consistencyRadius + 30;

    layers.push({
      type: 'lifestyle',
      radius: lifestyleRadius,
      exercise: mandalaData.exercise,
      screenTime: mandalaData.screenTime,
      thickness: 10,
    });

    return layers;
  };

  const mandalaLayers = generateMandalaLayers();

  const generateDurationSegments = (layer: MandalaLayer) => {
    const segments = [];
    const angleStep = (2 * Math.PI) / 8; // 8 segments for hours

    for (let i = 0; i < layer.segments; i++) {
      const startAngle = i * angleStep - Math.PI / 2;
      const endAngle = (i + 1) * angleStep - Math.PI / 2;

      const x1 =
        centerX + (layer.radius - layer.thickness / 2) * Math.cos(startAngle);
      const y1 =
        centerY + (layer.radius - layer.thickness / 2) * Math.sin(startAngle);
      const x2 =
        centerX + (layer.radius + layer.thickness / 2) * Math.cos(startAngle);
      const y2 =
        centerY + (layer.radius + layer.thickness / 2) * Math.sin(startAngle);

      const x3 =
        centerX + (layer.radius + layer.thickness / 2) * Math.cos(endAngle);
      const y3 =
        centerY + (layer.radius + layer.thickness / 2) * Math.sin(endAngle);
      const x4 =
        centerX + (layer.radius - layer.thickness / 2) * Math.cos(endAngle);
      const y4 =
        centerY + (layer.radius - layer.thickness / 2) * Math.sin(endAngle);

      segments.push(
        <React.Fragment key={i}>
          <Polygon
            points={`${x1},${y1} ${x2},${y2} ${x3},${y3} ${x4},${y4}`}
            fill={layer.color}
            opacity={0.7}
          />
        </React.Fragment>
      );
    }

    return segments;
  };

  const generateConsistencyPattern = (layer: MandalaLayer) => {
    const points = 16;
    const variations = [];

    for (let i = 0; i < points; i++) {
      const angle = (i * 2 * Math.PI) / points - Math.PI / 2;
      const variation = (1 - layer.strength) * 15; // less consistent = more variation
      const radiusVariation = Math.sin(i * 0.5) * variation;
      const radius = layer.radius + radiusVariation;

      const x = centerX + radius * Math.cos(angle);
      const y = centerY + radius * Math.sin(angle);

      variations.push(`${i === 0 ? 'M' : 'L'} ${x} ${y}`);
    }

    variations.push('Z');

    return (
      <Path
        d={variations.join(' ')}
        stroke={layer.color}
        strokeWidth={layer.thickness}
        fill="none"
        opacity={0.6}
      />
    );
  };

  const handleMandalaPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onDateSelect(new Date());
  };

  const svgWidth = screenWidth - 40;
  const svgHeight = 400;

  const animatedContainerStyle = useAnimatedStyle(() => {
    return {
      opacity: animatedValue.value,
      transform: [
        {
          scale: animatedValue.value * pulseValue.value,
        },
      ],
    };
  });

  const animatedRotationStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          rotate: `${interpolate(rotationValue.value, [0, 1], [0, 360])}deg`,
        },
      ],
    };
  });

  return (
    <GlassChartContainer chapterColor={chapterColor} pulseEffect={true}>
      <Animated.View style={[styles.containerContent, animatedContainerStyle]}>
        <View style={styles.mandalaContainer}>
          <TouchableOpacity onPress={handleMandalaPress} activeOpacity={0.9}>
            <Animated.View style={animatedRotationStyle}>
              <Svg
                width={svgWidth}
                height={svgHeight}
                style={styles.mandalaSvg}
              >
                <Defs>
                  <RadialGradient id="coreGradient" cx="50%" cy="50%" r="50%">
                    <Stop offset="0%" stopColor="#4ADE80" stopOpacity="0.8" />
                    <Stop offset="70%" stopColor="#22C55E" stopOpacity="0.5" />
                    <Stop offset="100%" stopColor="#1e293b" stopOpacity="0.2" />
                  </RadialGradient>

                  <RadialGradient id="outerGradient" cx="50%" cy="50%" r="50%">
                    <Stop offset="0%" stopColor="rgba(255,255,255,0)" />
                    <Stop offset="80%" stopColor="rgba(255,255,255,0.1)" />
                    <Stop offset="100%" stopColor="rgba(255,255,255,0.3)" />
                  </RadialGradient>
                </Defs>

                <G>
                  {/* Background circle */}
                  <Circle
                    cx={centerX}
                    cy={centerY}
                    r={maxRadius}
                    fill="url(#outerGradient)"
                    opacity={0.1}
                  />

                  {/* Core - sleep quality */}
                  {mandalaLayers.map((layer, index) => {
                    if (layer.type === 'core') {
                      return (
                        <React.Fragment key={index}>
                          <Circle
                            cx={centerX}
                            cy={centerY}
                            r={layer.radius}
                            fill="url(#coreGradient)"
                            opacity={layer.opacity ?? 1}
                          />
                        </React.Fragment>
                      );
                    }

                    if (layer.type === 'duration') {
                      return (
                        <G key={index}>{generateDurationSegments(layer)}</G>
                      );
                    }

                    if (layer.type === 'consistency') {
                      return (
                        <G key={index}>{generateConsistencyPattern(layer)}</G>
                      );
                    }

                    return null;
                  })}

                  {/* Outer decorative elements */}
                  {Array.from({ length: 12 }, (_, i) => {
                    const angle = (i * 2 * Math.PI) / 12 - Math.PI / 2;
                    const x = centerX + (maxRadius - 10) * Math.cos(angle);
                    const y = centerY + (maxRadius - 10) * Math.sin(angle);

                    return (
                      <React.Fragment key={i}>
                        <Circle
                          cx={x}
                          cy={y}
                          r={3}
                          fill="rgba(255,255,255,0.6)"
                          opacity={0.7}
                        />
                      </React.Fragment>
                    );
                  })}
                </G>
              </Svg>
            </Animated.View>
          </TouchableOpacity>
        </View>

        {/* Mandala interpretation */}
        <Animated.View style={styles.interpretation}>
          <Text style={styles.interpretationTitle}>
            Today&apos;s Sleep Mandala
          </Text>
          <View style={styles.interpretationItems}>
            <View style={styles.interpretationItem}>
              <View
                style={[styles.interpretationDot, styles.interpretationDotCore]}
              />
              <Text style={styles.interpretationText}>
                Core:{' '}
                {mandalaData.wakeUpSuccess
                  ? 'Harmonious awakening'
                  : 'Gentle adjustment needed'}
              </Text>
            </View>
            <View style={styles.interpretationItem}>
              <View
                style={[
                  styles.interpretationDot,
                  styles.interpretationDotDuration,
                ]}
              />
              <Text style={styles.interpretationText}>
                Duration: {mandalaData.sleepDuration}h of rest
              </Text>
            </View>
            <View style={styles.interpretationItem}>
              <View
                style={[
                  styles.interpretationDot,
                  styles.interpretationDotRhythm,
                ]}
              />
              <Text style={styles.interpretationText}>
                Rhythm: {Math.round(mandalaData.bedtimeConsistency * 100)}%
                consistent pattern
              </Text>
            </View>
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
  mandalaContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  mandalaSvg: {
    backgroundColor: 'transparent',
  },
  interpretation: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  interpretationTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.95)',
    textAlign: 'center',
    marginBottom: 16,
  },
  interpretationItems: {
    gap: 8,
  },
  interpretationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  interpretationDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  interpretationDotCore: {
    backgroundColor: '#4ADE80',
  },
  interpretationDotDuration: {
    backgroundColor: '#4A90E2',
  },
  interpretationDotRhythm: {
    backgroundColor: '#7B68EE',
  },
  interpretationText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '500',
    flex: 1,
  },
});

export default SleepMandala;
