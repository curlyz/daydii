import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  interpolate,
} from 'react-native-reanimated';

interface AnimatedIconProps {
  isSelected: boolean;
  isPlaying: boolean;
  size?: number;
}

// Animated Bar Component
const AnimatedBar: React.FC<{
  animation: Animated.SharedValue<number>;
  index: number;
  isSelected: boolean;
  barWidth: number;
  maxBarHeight: number;
  barSpacing: number;
}> = ({ animation, index, isSelected, barWidth, maxBarHeight, barSpacing }) => {
  const animatedStyle = useAnimatedStyle(() => ({
    height: maxBarHeight * animation.value,
    backgroundColor: isSelected
      ? `rgba(255, 255, 255, ${0.9 - index * 0.1})`
      : `rgba(255, 255, 255, ${0.4 - index * 0.05})`,
  }));

  return (
    <Animated.View
      style={[
        styles.bar,
        {
          width: barWidth,
          borderRadius: barWidth / 2,
          marginHorizontal: barSpacing / 2,
        },
        animatedStyle,
      ]}
    />
  );
};

// Music Visualizer Animation
export const MusicVisualizerIcon: React.FC<AnimatedIconProps> = ({
  isSelected,
  isPlaying,
  size = 32,
}) => {
  const barAnimation1 = useSharedValue(0.3);
  const barAnimation2 = useSharedValue(0.6);
  const barAnimation3 = useSharedValue(0.4);
  const barAnimation4 = useSharedValue(0.8);
  const barAnimation5 = useSharedValue(0.5);

  const barAnimations = useMemo(
    () => [
      barAnimation1,
      barAnimation2,
      barAnimation3,
      barAnimation4,
      barAnimation5,
    ],
    [barAnimation1, barAnimation2, barAnimation3, barAnimation4, barAnimation5]
  );

  useEffect(() => {
    if (isPlaying) {
      // Animate each bar with different timings
      barAnimations.forEach((animation, _index) => {
        animation.value = withRepeat(
          withSequence(
            withTiming(Math.random() * 0.7 + 0.3, { duration: 400 }),
            withTiming(Math.random() * 0.9 + 0.1, { duration: 300 }),
            withTiming(Math.random() * 0.6 + 0.4, { duration: 500 })
          ),
          -1,
          true
        );
      });
    } else {
      // Reset to base state
      barAnimations.forEach((animation, index) => {
        animation.value = withTiming([0.3, 0.6, 0.4, 0.8, 0.5][index] || 0.5, {
          duration: 300,
        });
      });
    }
  }, [isPlaying, barAnimations]);

  const barWidth = size * 0.08;
  const barSpacing = size * 0.12;
  const maxBarHeight = size * 0.7;

  return (
    <View style={[styles.iconContainer, { width: size, height: size }]}>
      <View style={styles.barsContainer}>
        {barAnimations.map((animation, index) => (
          <AnimatedBar
            key={`bar-${index}`}
            animation={animation}
            index={index}
            isSelected={isSelected}
            barWidth={barWidth}
            maxBarHeight={maxBarHeight}
            barSpacing={barSpacing}
          />
        ))}
      </View>
    </View>
  );
};

// Animated Wave Component
const AnimatedWave: React.FC<{
  animation: Animated.SharedValue<number>;
  size: number;
  opacity: number;
  scaleMultiplier: number;
}> = ({ animation, size, opacity, scaleMultiplier }) => {
  const dynamicStyles = createDynamicStyles();
  const waveStyle = useAnimatedStyle(() => ({
    opacity: opacity * animation.value,
    transform: [{ scale: 1 + scaleMultiplier * animation.value }],
  }));

  return (
    <Animated.View style={[styles.wave, dynamicStyles.wave(size), waveStyle]} />
  );
};

// Podcast Microphone Animation
export const PodcastMicrophoneIcon: React.FC<AnimatedIconProps> = ({
  isSelected,
  isPlaying,
  size = 32,
}) => {
  const dynamicStyles = createDynamicStyles();
  const wave1Animation = useSharedValue(0);
  const wave2Animation = useSharedValue(0);
  const wave3Animation = useSharedValue(0);

  useEffect(() => {
    if (isPlaying) {
      // Staggered wave animations
      wave1Animation.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 600 }),
          withTiming(0, { duration: 600 })
        ),
        -1,
        true
      );

      setTimeout(() => {
        wave2Animation.value = withRepeat(
          withSequence(
            withTiming(1, { duration: 600 }),
            withTiming(0, { duration: 600 })
          ),
          -1,
          true
        );
      }, 200);

      setTimeout(() => {
        wave3Animation.value = withRepeat(
          withSequence(
            withTiming(1, { duration: 600 }),
            withTiming(0, { duration: 600 })
          ),
          -1,
          true
        );
      }, 400);
    } else {
      wave1Animation.value = withTiming(0, { duration: 300 });
      wave2Animation.value = withTiming(0, { duration: 300 });
      wave3Animation.value = withTiming(0, { duration: 300 });
    }
  }, [isPlaying, wave1Animation, wave2Animation, wave3Animation]);

  const micSize = size * 0.3;

  return (
    <View style={[styles.iconContainer, { width: size, height: size }]}>
      <View style={[styles.centered, { width: size, height: size }]}>
        {/* Sound waves */}
        <AnimatedWave
          animation={wave1Animation}
          size={micSize * 2}
          opacity={0.3}
          scaleMultiplier={0.3}
        />
        <AnimatedWave
          animation={wave2Animation}
          size={micSize * 2.4}
          opacity={0.2}
          scaleMultiplier={0.6}
        />
        <AnimatedWave
          animation={wave3Animation}
          size={micSize * 2.8}
          opacity={0.1}
          scaleMultiplier={0.9}
        />

        {/* Microphone body */}
        <View
          style={[
            styles.microphone,
            dynamicStyles.microphone(micSize, isSelected),
          ]}
        >
          {/* Microphone grille lines */}
          {Array.from({ length: 3 }, (_, i) => (
            <View
              key={`grille-${i}`}
              style={[
                styles.grilleLine,
                dynamicStyles.grilleLine(micSize, i, isSelected),
              ]}
            />
          ))}
        </View>

        {/* Microphone stand */}
        <View
          style={[styles.micStand, dynamicStyles.micStand(micSize, isSelected)]}
        />
      </View>
    </View>
  );
};

// Animated Raindrop Component
const AnimatedRaindrop: React.FC<{
  animation: Animated.SharedValue<number>;
  position: { x: number };
  size: number;
  isSelected: boolean;
}> = ({ animation, position, size, isSelected }) => {
  const dynamicStyles = createDynamicStyles();
  const dropStyle = useAnimatedStyle(() => {
    const translateY = interpolate(animation.value, [0, 1], [0, size * 0.5]);
    const opacity = interpolate(animation.value, [0, 0.5, 1], [0, 1, 0]);

    return {
      transform: [{ translateY }],
      opacity: isSelected ? opacity * 0.8 : opacity * 0.4,
    };
  });

  return (
    <Animated.View
      style={[
        styles.raindrop,
        dynamicStyles.raindrop(position.x, size),
        dropStyle,
      ]}
    />
  );
};

// Rain Drops Animation
export const RainDropsIcon: React.FC<AnimatedIconProps> = ({
  isSelected,
  isPlaying,
  size = 32,
}) => {
  const dynamicStyles = createDynamicStyles();
  const dropAnimation1 = useSharedValue(0);
  const dropAnimation2 = useSharedValue(0);
  const dropAnimation3 = useSharedValue(0);
  const dropAnimation4 = useSharedValue(0);
  const dropAnimation5 = useSharedValue(0);

  const dropAnimations = useMemo(
    () => [
      dropAnimation1,
      dropAnimation2,
      dropAnimation3,
      dropAnimation4,
      dropAnimation5,
    ],
    [
      dropAnimation1,
      dropAnimation2,
      dropAnimation3,
      dropAnimation4,
      dropAnimation5,
    ]
  );

  useEffect(() => {
    if (isPlaying) {
      // Animate drops falling
      dropAnimations.forEach((animation, index) => {
        setTimeout(
          () => {
            animation.value = withRepeat(
              withSequence(
                withTiming(1, { duration: 1000 }),
                withTiming(0, { duration: 100 })
              ),
              -1,
              false
            );
          },
          index * 200 + Math.random() * 300
        );
      });
    } else {
      dropAnimations.forEach(animation => {
        animation.value = withTiming(0, { duration: 300 });
      });
    }
  }, [isPlaying, size, dropAnimations]);

  const dropPositions = [
    { x: size * 0.2 },
    { x: size * 0.35 },
    { x: size * 0.5 },
    { x: size * 0.65 },
    { x: size * 0.8 },
  ];

  return (
    <View style={[styles.iconContainer, { width: size, height: size }]}>
      {/* Cloud */}
      <View style={[styles.cloud, { top: size * 0.15 }]}>
        <View
          style={[
            styles.cloudPart,
            dynamicStyles.cloudPart(size * 0.16, size * 0.27, isSelected),
          ]}
        />
        <View
          style={[
            styles.cloudPart,
            dynamicStyles.cloudPart(size * 0.2, size * 0.4, isSelected),
          ]}
        />
        <View
          style={[
            styles.cloudPart,
            dynamicStyles.cloudPart(size * 0.16, size * 0.57, isSelected),
          ]}
        />
      </View>

      {/* Rain drops */}
      {dropAnimations.map((animation, index) => (
        <AnimatedRaindrop
          key={`drop-${index}`}
          animation={animation}
          position={dropPositions[index] || { x: 0 }}
          size={size}
          isSelected={isSelected}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  iconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  barsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: '70%',
    justifyContent: 'center',
  },
  bar: {
    alignSelf: 'flex-end',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  wave: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  microphone: {
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  grilleLine: {
    position: 'absolute',
    height: 2,
    borderRadius: 1,
    alignSelf: 'center',
  },
  micStand: {
    position: 'absolute',
    bottom: -20,
    borderRadius: 1,
  },
  cloud: {
    position: 'absolute',
    flexDirection: 'row',
    width: '100%',
  },
  cloudPart: {
    position: 'absolute',
    borderRadius: 50,
  },
  raindrop: {
    position: 'absolute',
    width: 2,
    height: 8,
    borderRadius: 1,
  },
});

// Dynamic styles for animated components
const createDynamicStyles = () => ({
  wave: (size: number) => ({
    width: size,
    height: size,
    borderRadius: size / 2,
    borderColor: 'rgba(255, 255, 255, 1)',
  }),
  microphone: (micSize: number, isSelected: boolean) => ({
    width: micSize,
    height: micSize * 1.6,
    borderRadius: micSize / 2,
    backgroundColor: isSelected
      ? 'rgba(255, 255, 255, 0.9)'
      : 'rgba(255, 255, 255, 0.5)',
  }),
  grilleLine: (micSize: number, index: number, isSelected: boolean) => ({
    width: micSize * 0.6,
    top: micSize * 0.2 + index * micSize * 0.25,
    backgroundColor: isSelected ? 'rgba(0, 0, 0, 0.3)' : 'rgba(0, 0, 0, 0.2)',
  }),
  micStand: (micSize: number, isSelected: boolean) => ({
    width: 2,
    height: micSize * 0.4,
    backgroundColor: isSelected
      ? 'rgba(255, 255, 255, 0.8)'
      : 'rgba(255, 255, 255, 0.4)',
  }),
  raindrop: (x: number, size: number) => ({
    left: x,
    top: size * 0.35,
    backgroundColor: 'rgba(255, 255, 255, 1)',
  }),
  cloudPart: (dimension: number, left: number, isSelected: boolean) => ({
    width: dimension,
    height: dimension,
    left: left,
    backgroundColor: isSelected
      ? 'rgba(255, 255, 255, 0.9)'
      : 'rgba(255, 255, 255, 0.5)',
  }),
});
