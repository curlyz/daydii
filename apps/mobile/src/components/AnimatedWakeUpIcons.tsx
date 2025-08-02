import React, { useEffect } from 'react';
import { Canvas, Circle, Group, RoundedRect } from '@shopify/react-native-skia';
import { View, StyleSheet } from 'react-native';
import { useSharedValue, withTiming, Easing } from 'react-native-reanimated';

interface AnimatedIconProps {
  isSelected: boolean;
  isPlaying: boolean;
  size?: number;
}

// Music Visualizer Animation
export const MusicVisualizerIcon: React.FC<AnimatedIconProps> = ({
  isSelected,
  isPlaying,
  size = 32,
}) => {
  const progress = useSharedValue(0);
  const bar1Height = useSharedValue(0.3);
  const bar2Height = useSharedValue(0.6);
  const bar3Height = useSharedValue(0.4);
  const bar4Height = useSharedValue(0.8);
  const bar5Height = useSharedValue(0.5);

  useEffect(() => {
    if (isPlaying) {
      // Continuous animation when playing
      const animate = () => {
        bar1Height.value = withTiming(Math.random() * 0.7 + 0.3, {
          duration: 300 + Math.random() * 200,
          easing: Easing.inOut(Easing.ease),
        });
        bar2Height.value = withTiming(Math.random() * 0.8 + 0.2, {
          duration: 250 + Math.random() * 200,
          easing: Easing.inOut(Easing.ease),
        });
        bar3Height.value = withTiming(Math.random() * 0.6 + 0.4, {
          duration: 280 + Math.random() * 200,
          easing: Easing.inOut(Easing.ease),
        });
        bar4Height.value = withTiming(Math.random() * 0.9 + 0.1, {
          duration: 320 + Math.random() * 200,
          easing: Easing.inOut(Easing.ease),
        });
        bar5Height.value = withTiming(Math.random() * 0.7 + 0.3, {
          duration: 290 + Math.random() * 200,
          easing: Easing.inOut(Easing.ease),
        });
      };

      animate();
      const interval = setInterval(animate, 400);
      return () => clearInterval(interval);
    } else {
      // Reset to base state when not playing
      bar1Height.value = withTiming(0.3, { duration: 300 });
      bar2Height.value = withTiming(0.6, { duration: 300 });
      bar3Height.value = withTiming(0.4, { duration: 300 });
      bar4Height.value = withTiming(0.8, { duration: 300 });
      bar5Height.value = withTiming(0.5, { duration: 300 });
      return undefined;
    }
  }, [isPlaying]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    progress.value = withTiming(isSelected ? 1 : 0, {
      duration: 300,
      easing: Easing.inOut(Easing.ease),
    });
  }, [isSelected]); // eslint-disable-line react-hooks/exhaustive-deps

  const barWidth = size * 0.08;
  const barSpacing = size * 0.12;
  const maxBarHeight = size * 0.7;

  return (
    <View style={[styles.iconContainer, { width: size, height: size }]}>
      <Canvas style={{ width: size, height: size }}>
        <Group>
          {/* 5 animated bars */}
          {[bar1Height, bar2Height, bar3Height, bar4Height, bar5Height].map(
            (barHeight, index) => {
              const x =
                (size - 5 * barWidth - 4 * barSpacing) / 2 +
                index * (barWidth + barSpacing);

              return (
                <Group key={index}>
                  <RoundedRect
                    x={x}
                    y={size - size * 0.15 - maxBarHeight * barHeight.value}
                    width={barWidth}
                    height={maxBarHeight * barHeight.value}
                    r={barWidth / 2}
                    color={
                      isSelected
                        ? `rgba(255, 255, 255, ${0.9 - index * 0.1})`
                        : `rgba(255, 255, 255, ${0.4 - index * 0.05})`
                    }
                  />
                </Group>
              );
            }
          )}
        </Group>
      </Canvas>
    </View>
  );
};

// Podcast Microphone Animation
export const PodcastMicrophoneIcon: React.FC<AnimatedIconProps> = ({
  isSelected,
  isPlaying,
  size = 32,
}) => {
  const progress = useSharedValue(0);
  const waveScale1 = useSharedValue(0);
  const waveScale2 = useSharedValue(0);
  const waveScale3 = useSharedValue(0);

  useEffect(() => {
    if (isPlaying) {
      // Continuous pulse animation when playing
      const animateWaves = () => {
        waveScale1.value = withTiming(1, {
          duration: 800,
          easing: Easing.inOut(Easing.ease),
        });
        setTimeout(() => {
          waveScale2.value = withTiming(1, {
            duration: 800,
            easing: Easing.inOut(Easing.ease),
          });
        }, 200);
        setTimeout(() => {
          waveScale3.value = withTiming(1, {
            duration: 800,
            easing: Easing.inOut(Easing.ease),
          });
        }, 400);
        setTimeout(() => {
          waveScale1.value = withTiming(0, { duration: 100 });
          waveScale2.value = withTiming(0, { duration: 100 });
          waveScale3.value = withTiming(0, { duration: 100 });
        }, 1200);
      };

      animateWaves();
      const interval = setInterval(animateWaves, 1600);
      return () => clearInterval(interval);
    } else {
      waveScale1.value = withTiming(0, { duration: 200 });
      waveScale2.value = withTiming(0, { duration: 200 });
      waveScale3.value = withTiming(0, { duration: 200 });
      return undefined;
    }
  }, [isPlaying]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    progress.value = withTiming(isSelected ? 1 : 0, {
      duration: 300,
      easing: Easing.inOut(Easing.ease),
    });
  }, [isSelected]); // eslint-disable-line react-hooks/exhaustive-deps

  const centerX = size / 2;
  const centerY = size / 2;
  const micSize = size * 0.3;

  return (
    <View style={[styles.iconContainer, { width: size, height: size }]}>
      <Canvas style={{ width: size, height: size }}>
        <Group>
          {/* Sound waves */}
          <Circle
            cx={centerX}
            cy={centerY}
            r={micSize + 6 * waveScale1.value}
            style="stroke"
            strokeWidth={2}
            color={`rgba(255, 255, 255, ${0.3 * waveScale1.value})`}
          />
          <Circle
            cx={centerX}
            cy={centerY}
            r={micSize + 12 * waveScale2.value}
            style="stroke"
            strokeWidth={2}
            color={`rgba(255, 255, 255, ${0.2 * waveScale2.value})`}
          />
          <Circle
            cx={centerX}
            cy={centerY}
            r={micSize + 18 * waveScale3.value}
            style="stroke"
            strokeWidth={2}
            color={`rgba(255, 255, 255, ${0.1 * waveScale3.value})`}
          />

          {/* Microphone body */}
          <RoundedRect
            x={centerX - micSize / 2}
            y={centerY - micSize}
            width={micSize}
            height={micSize * 1.6}
            r={micSize / 2}
            color={
              isSelected
                ? 'rgba(255, 255, 255, 0.9)'
                : 'rgba(255, 255, 255, 0.5)'
            }
          />

          {/* Microphone grille lines */}
          {Array.from({ length: 3 }, (_, i) => (
            <RoundedRect
              key={i}
              x={centerX - micSize * 0.3}
              y={centerY - micSize * 0.5 + i * micSize * 0.25}
              width={micSize * 0.6}
              height={2}
              r={1}
              color={isSelected ? 'rgba(0, 0, 0, 0.3)' : 'rgba(0, 0, 0, 0.2)'}
            />
          ))}

          {/* Microphone stand */}
          <RoundedRect
            x={centerX - 1}
            y={centerY + micSize * 0.6}
            width={2}
            height={micSize * 0.4}
            r={1}
            color={
              isSelected
                ? 'rgba(255, 255, 255, 0.8)'
                : 'rgba(255, 255, 255, 0.4)'
            }
          />
        </Group>
      </Canvas>
    </View>
  );
};

// Rain Drops Animation
export const RainDropsIcon: React.FC<AnimatedIconProps> = ({
  isSelected,
  isPlaying,
  size = 32,
}) => {
  const progress = useSharedValue(0);
  const drop1Y = useSharedValue(0);
  const drop2Y = useSharedValue(0);
  const drop3Y = useSharedValue(0);
  const drop4Y = useSharedValue(0);
  const drop5Y = useSharedValue(0);

  useEffect(() => {
    if (isPlaying) {
      // Continuous falling drops animation
      const animateDrops = () => {
        const drops = [drop1Y, drop2Y, drop3Y, drop4Y, drop5Y];
        drops.forEach((drop, index) => {
          setTimeout(
            () => {
              drop.value = withTiming(size * 0.8, {
                duration: 1000 + Math.random() * 500,
                easing: Easing.inOut(Easing.ease),
              });
              setTimeout(
                () => {
                  drop.value = 0;
                },
                1000 + Math.random() * 500
              );
            },
            index * 200 + Math.random() * 300
          );
        });
      };

      animateDrops();
      const interval = setInterval(animateDrops, 1500);
      return () => clearInterval(interval);
    } else {
      [drop1Y, drop2Y, drop3Y, drop4Y, drop5Y].forEach(drop => {
        drop.value = withTiming(0, { duration: 200 });
      });
      return undefined;
    }
  }, [isPlaying, size]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    progress.value = withTiming(isSelected ? 1 : 0, {
      duration: 300,
      easing: Easing.inOut(Easing.ease),
    });
  }, [isSelected]); // eslint-disable-line react-hooks/exhaustive-deps

  const dropPositions = [
    { x: size * 0.2, delay: 0 },
    { x: size * 0.35, delay: 200 },
    { x: size * 0.5, delay: 100 },
    { x: size * 0.65, delay: 300 },
    { x: size * 0.8, delay: 150 },
  ];

  return (
    <View style={[styles.iconContainer, { width: size, height: size }]}>
      <Canvas style={{ width: size, height: size }}>
        <Group>
          {/* Cloud */}
          <Group>
            <Circle
              cx={size * 0.35}
              cy={size * 0.25}
              r={size * 0.08}
              color={
                isSelected
                  ? 'rgba(255, 255, 255, 0.9)'
                  : 'rgba(255, 255, 255, 0.5)'
              }
            />
            <Circle
              cx={size * 0.5}
              cy={size * 0.2}
              r={size * 0.1}
              color={
                isSelected
                  ? 'rgba(255, 255, 255, 0.9)'
                  : 'rgba(255, 255, 255, 0.5)'
              }
            />
            <Circle
              cx={size * 0.65}
              cy={size * 0.25}
              r={size * 0.08}
              color={
                isSelected
                  ? 'rgba(255, 255, 255, 0.9)'
                  : 'rgba(255, 255, 255, 0.5)'
              }
            />
          </Group>

          {/* Rain drops */}
          {[drop1Y, drop2Y, drop3Y, drop4Y, drop5Y].map((dropY, index) => {
            const pos = dropPositions[index];
            if (!pos) return null;
            return (
              <Group key={index}>
                <RoundedRect
                  x={pos.x - 1}
                  y={size * 0.35 + dropY.value}
                  width={2}
                  height={size * 0.06}
                  r={1}
                  color={
                    isSelected
                      ? `rgba(255, 255, 255, ${0.8 - dropY.value / size})`
                      : `rgba(255, 255, 255, ${0.4 - dropY.value / size})`
                  }
                />
              </Group>
            );
          })}
        </Group>
      </Canvas>
    </View>
  );
};

const styles = StyleSheet.create({
  iconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
