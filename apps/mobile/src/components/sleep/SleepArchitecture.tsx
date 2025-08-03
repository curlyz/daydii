import React, { useEffect } from 'react';
import { View, StyleSheet, Dimensions, Text } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import Svg, {
  Rect,
  Defs,
  LinearGradient,
  Stop,
  G,
  Text as SvgText,
} from 'react-native-svg';
import GlassChartContainer from '@/components/ui/layout/GlassChartContainer';
import { SleepHistoryViewState } from '@/types/sleep';

const { width: screenWidth } = Dimensions.get('window');

interface SleepArchitectureProps {
  viewState: SleepHistoryViewState;
  onDateSelect: (date: Date) => void;
  onTimeRangeChange: (start: Date, end: Date) => void;
  chapterColor?: string;
}

const SleepArchitecture: React.FC<SleepArchitectureProps> = ({
  chapterColor = '#78716c',
}) => {
  const animatedValue = useSharedValue(0);
  const buildingAnimation = useSharedValue(0);

  useEffect(() => {
    animatedValue.value = withSpring(1, {
      damping: 15,
      stiffness: 80,
    });

    buildingAnimation.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 3000 }),
        withTiming(0, { duration: 2000 })
      ),
      -1,
      false
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const generateBuildingData = () => {
    const weeks = 4;
    const data = [];

    for (let i = 0; i < weeks; i++) {
      const weekProgress = (i + 1) / weeks;
      const baseHeight = 40 + weekProgress * 80;
      const stability = weekProgress * 0.8 + 0.2;
      const complexity = Math.floor(weekProgress * 5) + 1;

      data.push({
        week: i + 1,
        height: baseHeight,
        stability,
        complexity,
        blocks: Math.floor(baseHeight / 10),
      });
    }

    return data;
  };

  const buildingData = generateBuildingData();
  const svgWidth = screenWidth - 40;
  const svgHeight = 300;
  const baseY = svgHeight - 30;

  const animatedContainerStyle = useAnimatedStyle(() => {
    return {
      opacity: animatedValue.value,
      transform: [
        {
          scale: 0.8 + animatedValue.value * 0.2,
        },
      ],
    };
  });

  return (
    <GlassChartContainer chapterColor={chapterColor} pulseEffect={true}>
      <Animated.View style={[styles.containerContent, animatedContainerStyle]}>
        <Text style={styles.title}>Sleep Architecture Building</Text>

        <View style={styles.architectureContainer}>
          <Svg width={svgWidth} height={svgHeight}>
            <Defs>
              <LinearGradient
                id="blockGradient"
                x1="0%"
                y1="0%"
                x2="0%"
                y2="100%"
              >
                <Stop offset="0%" stopColor="#6366F1" stopOpacity="0.9" />
                <Stop offset="50%" stopColor="#8B5CF6" stopOpacity="0.7" />
                <Stop offset="100%" stopColor="#A855F7" stopOpacity="0.5" />
              </LinearGradient>
              <LinearGradient
                id="foundationGradient"
                x1="0%"
                y1="0%"
                x2="0%"
                y2="100%"
              >
                <Stop offset="0%" stopColor="#1E40AF" stopOpacity="0.9" />
                <Stop offset="100%" stopColor="#3B82F6" stopOpacity="0.7" />
              </LinearGradient>
            </Defs>

            <G>
              {/* Foundation line */}
              <Rect
                x={0}
                y={baseY}
                width={svgWidth}
                height={5}
                fill="url(#foundationGradient)"
              />

              {/* Building blocks for each week */}
              {buildingData.map((weekData, weekIndex) => {
                const buildingWidth = svgWidth / buildingData.length - 20;
                const buildingX =
                  weekIndex * (svgWidth / buildingData.length) + 10;
                const blockHeight = 12;
                const blocksToShow = Math.floor(
                  weekData.blocks * 0.85 // Static for now, can be enhanced with useAnimatedReaction later
                );

                return (
                  <G key={weekIndex}>
                    {Array.from({ length: blocksToShow }, (_, blockIndex) => {
                      const blockY =
                        baseY - (blockIndex + 1) * (blockHeight + 2);
                      const blockWidth = buildingWidth - blockIndex * 2; // Tapering effect
                      const blockX = buildingX + blockIndex;

                      return (
                        <React.Fragment key={blockIndex}>
                          <Rect
                            x={blockX}
                            y={blockY}
                            width={Math.max(20, blockWidth)}
                            height={blockHeight}
                            fill="url(#blockGradient)"
                            opacity={0.7 + weekData.stability * 0.3}
                            rx={2}
                          />
                        </React.Fragment>
                      );
                    })}
                  </G>
                );
              })}

              {/* Week labels */}
              {buildingData.map((weekData, weekIndex) => {
                const labelX =
                  weekIndex * (svgWidth / buildingData.length) +
                  svgWidth / buildingData.length / 2;

                return (
                  <React.Fragment key={weekIndex}>
                    <SvgText
                      x={labelX}
                      y={baseY + 20}
                      textAnchor="middle"
                      fill="rgba(255,255,255,0.8)"
                      fontSize="12"
                      fontWeight="500"
                    >
                      Week {weekData.week}
                    </SvgText>
                  </React.Fragment>
                );
              })}
            </G>
          </Svg>
        </View>

        <View style={styles.buildingInfo}>
          <Text style={styles.infoTitle}>Building Progress</Text>
          <View style={styles.infoItems}>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Foundation</Text>
              <Text style={styles.infoValue}>Strong sleep routine</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Structure</Text>
              <Text style={styles.infoValue}>Consistent timing</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Height</Text>
              <Text style={styles.infoValue}>Habit strength</Text>
            </View>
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
  architectureContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buildingInfo: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 12,
    textAlign: 'center',
  },
  infoItems: {
    gap: 8,
  },
  infoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '600',
  },
});

export default SleepArchitecture;
