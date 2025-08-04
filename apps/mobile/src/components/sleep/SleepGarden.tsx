import React, { useEffect } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  Text,
  TouchableOpacity,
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
  Circle,
  Path,
  Defs,
  RadialGradient,
  Stop,
  G,
  Text as SvgText,
} from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import GlassChartContainer from '@/components/ui/layout/GlassChartContainer';
import { SleepHistoryViewState } from '@/types/sleep';

const { width: screenWidth } = Dimensions.get('window');

interface PlantData {
  name: string;
  week: number;
  growth: number;
  type: 'seed' | 'sprout' | 'sapling' | 'tree' | 'flower';
  x: number;
  baseY: number;
  size: number;
  health: number;
}

interface SleepGardenProps {
  viewState: SleepHistoryViewState;
  onDateSelect: (date: Date) => void;
  onTimeRangeChange: (start: Date, end: Date) => void;
  chapterColor?: string;
}

const SleepGarden: React.FC<SleepGardenProps> = ({
  onDateSelect,
  chapterColor = '#16A34A',
}) => {
  const animatedValue = useSharedValue(0);
  const growthAnimation = useSharedValue(0);
  const windAnimation = useSharedValue(0);

  useEffect(() => {
    animatedValue.value = withSpring(1, {
      damping: 8,
      stiffness: 25,
    });

    growthAnimation.value = withRepeat(
      withTiming(1, {
        duration: 8000,
      }),
      -1,
      false
    );

    windAnimation.value = withRepeat(
      withTiming(1, {
        duration: 3000,
      }),
      -1,
      false
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const generateGardenData = (): PlantData[] => {
    const stages = [
      { name: 'Seeds', week: 1, growth: 0.2, type: 'seed' as const },
      { name: 'Sprouts', week: 2, growth: 0.4, type: 'sprout' as const },
      { name: 'Saplings', week: 3, growth: 0.6, type: 'sapling' as const },
      { name: 'Trees', week: 4, growth: 0.8, type: 'tree' as const },
      { name: 'Flowers', week: 5, growth: 1.0, type: 'flower' as const },
    ];

    return stages.map(stage => ({
      ...stage,
      x: ((stage.week - 1) * (screenWidth - 80)) / 4 + 40,
      baseY: 200,
      size: 15 + stage.growth * 25,
      health: 0.6 + stage.growth * 0.4,
    }));
  };

  const gardenData = generateGardenData();
  const svgWidth = screenWidth - 40;
  const svgHeight = 300;
  const groundY = svgHeight - 50;

  const handleStagePress = (stage: PlantData) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const stageDate = new Date();
    stageDate.setDate(stageDate.getDate() - (5 - stage.week) * 7); // Go back weeks
    onDateSelect(stageDate);
  };

  const renderPlant = (plant: PlantData, index: number) => {
    const animatedSize = plant.size * 0.75; // Simplified animation effect

    switch (plant.type) {
      case 'seed':
        return (
          <Circle
            cx={plant.x}
            cy={groundY - 5}
            r={Math.max(3, animatedSize * 0.2)}
            fill="#8B4513"
            opacity={0.8}
          />
        );

      case 'sprout':
        return (
          <G key={index}>
            <Path
              d={`M ${plant.x} ${groundY} Q ${plant.x + 2} ${groundY - animatedSize * 0.5} ${plant.x} ${groundY - animatedSize * 0.8}`}
              stroke="#22C55E"
              strokeWidth="3"
              fill="none"
              strokeLinecap="round"
            />
            <Circle
              cx={plant.x}
              cy={groundY - animatedSize * 0.8}
              r={2}
              fill="#16A34A"
            />
          </G>
        );

      case 'sapling':
        return (
          <G key={index}>
            <Path
              d={`M ${plant.x} ${groundY} L ${plant.x} ${groundY - animatedSize}`}
              stroke="#16A34A"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <Circle
              cx={plant.x - 8}
              cy={groundY - animatedSize * 0.7}
              r={6}
              fill="#22C55E"
              opacity={0.8}
            />
            <Circle
              cx={plant.x + 6}
              cy={groundY - animatedSize * 0.5}
              r={5}
              fill="#22C55E"
              opacity={0.8}
            />
          </G>
        );

      case 'tree':
        return (
          <G key={index}>
            {/* Trunk */}
            <Path
              d={`M ${plant.x} ${groundY} L ${plant.x} ${groundY - animatedSize * 0.7}`}
              stroke="#8B4513"
              strokeWidth="6"
              strokeLinecap="round"
            />
            {/* Canopy */}
            <Circle
              cx={plant.x}
              cy={groundY - animatedSize}
              r={animatedSize * 0.5}
              fill="url(#treeGradient)"
              opacity={0.9}
            />
          </G>
        );

      case 'flower':
        return (
          <G key={index}>
            {/* Stem */}
            <Path
              d={`M ${plant.x} ${groundY} Q ${plant.x + 2} ${groundY - animatedSize * 0.3} ${plant.x} ${groundY - animatedSize}`}
              stroke="#16A34A"
              strokeWidth="3"
              fill="none"
              strokeLinecap="round"
            />
            {/* Flower petals */}
            {Array.from({ length: 6 }, (_, petalIndex) => {
              const angle = (petalIndex * 60 * Math.PI) / 180;
              const petalX = plant.x + 8 * Math.cos(angle);
              const petalY = groundY - animatedSize + 8 * Math.sin(angle);

              return (
                <Circle
                  cx={petalX}
                  cy={petalY}
                  r={4}
                  fill="#EC4899"
                  opacity={0.8}
                />
              );
            })}
            {/* Flower center */}
            <Circle
              cx={plant.x}
              cy={groundY - animatedSize}
              r={5}
              fill="#FDE047"
            />
          </G>
        );

      default:
        return null;
    }
  };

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

  return (
    <GlassChartContainer chapterColor={chapterColor} pulseEffect={true}>
      <Animated.View style={[styles.containerContent, animatedContainerStyle]}>
        <Text style={styles.title}>Sleep Garden Growth</Text>

        <View style={styles.gardenContainer}>
          <Svg width={svgWidth} height={svgHeight}>
            <Defs>
              <RadialGradient id="treeGradient" cx="50%" cy="30%" r="70%">
                <Stop offset="0%" stopColor="#22C55E" stopOpacity="0.9" />
                <Stop offset="70%" stopColor="#16A34A" stopOpacity="0.8" />
                <Stop offset="100%" stopColor="#15803D" stopOpacity="0.7" />
              </RadialGradient>

              <RadialGradient id="groundGradient" cx="50%" cy="0%" r="100%">
                <Stop offset="0%" stopColor="#A3A3A3" stopOpacity="0.3" />
                <Stop offset="100%" stopColor="#525252" stopOpacity="0.1" />
              </RadialGradient>
            </Defs>

            <G>
              {/* Ground */}
              <Path
                d={`M 0 ${groundY} Q ${svgWidth / 2} ${groundY - 10} ${svgWidth} ${groundY} L ${svgWidth} ${svgHeight} L 0 ${svgHeight} Z`}
                fill="url(#groundGradient)"
              />

              {/* Ground line */}
              <Path
                d={`M 0 ${groundY} Q ${svgWidth / 2} ${groundY - 10} ${svgWidth} ${groundY}`}
                stroke="rgba(255,255,255,0.3)"
                strokeWidth="2"
                fill="none"
              />

              {/* Plants */}
              {gardenData.map((plant, index) => renderPlant(plant, index))}

              {/* Week labels */}
              {gardenData.map((plant, _index) => (
                <SvgText
                  x={plant.x}
                  y={svgHeight - 15}
                  textAnchor="middle"
                  fill="rgba(255,255,255,0.8)"
                  fontSize="11"
                  fontWeight="500"
                >
                  {plant.name}
                </SvgText>
              ))}
            </G>
          </Svg>
        </View>

        <View style={styles.gardenLegend}>
          <Text style={styles.legendTitle}>Growth Stages</Text>
          <View style={styles.growthStages}>
            {gardenData.map((stage, index) => {
              const getStageColor = () => {
                if (stage.growth < 0.4) {
                  return '#8B4513';
                }
                if (stage.growth < 0.8) {
                  return '#22C55E';
                }
                return '#EC4899';
              };

              return (
                <TouchableOpacity
                  key={index}
                  style={styles.stageItem}
                  onPress={() => handleStagePress(stage)}
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      styles.stageIndicator,
                      { backgroundColor: getStageColor() },
                    ]}
                  />
                  <Text style={styles.stageText}>Week {stage.week}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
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
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 30,
  },
  gardenContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gardenLegend: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  legendTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 12,
    textAlign: 'center',
  },
  growthStages: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  stageItem: {
    alignItems: 'center',
    gap: 6,
  },
  stageIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  stageText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '500',
  },
});

export default SleepGarden;
