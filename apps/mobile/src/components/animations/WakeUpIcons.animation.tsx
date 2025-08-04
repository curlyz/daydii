import React, { useEffect, useMemo, useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  withDelay,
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

// Hook for music visualizer bar animations
const useMusicVisualizerAnimations = (isPlaying: boolean) => {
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

  const baseHeights = useMemo(() => [0.3, 0.6, 0.4, 0.8, 0.5], []);

  const animateBarPlaying = (animation: Animated.SharedValue<number>) => {
    animation.value = withRepeat(
      withSequence(
        withTiming(Math.random() * 0.7 + 0.3, { duration: 400 }),
        withTiming(Math.random() * 0.9 + 0.1, { duration: 300 }),
        withTiming(Math.random() * 0.6 + 0.4, { duration: 500 })
      ),
      -1,
      true
    );
  };

  const resetBarToBase = useCallback(
    (animation: Animated.SharedValue<number>, index: number) => {
      animation.value = withTiming(baseHeights[index] || 0.5, {
        duration: 300,
      });
    },
    [baseHeights]
  );

  useEffect(() => {
    if (isPlaying) {
      barAnimations.forEach(animateBarPlaying);
    } else {
      barAnimations.forEach(resetBarToBase);
    }

    return () => {
      barAnimations.forEach(resetBarToBase);
    };
  }, [isPlaying, barAnimations, resetBarToBase]);

  return barAnimations;
};

// Music Visualizer Animation
export const MusicVisualizerIcon: React.FC<AnimatedIconProps> = ({
  isSelected,
  isPlaying,
  size = 32,
}) => {
  const barAnimations = useMusicVisualizerAnimations(isPlaying);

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
    opacity: interpolate(animation.value, [0, 1], [0, opacity]),
    transform: [
      { scale: interpolate(animation.value, [0, 1], [1, 1 + scaleMultiplier]) },
    ],
  }));

  return (
    <Animated.View style={[styles.wave, dynamicStyles.wave(size), waveStyle]} />
  );
};

// Hook for microphone wave animations
const useMicrophoneWaveAnimations = (isPlaying: boolean) => {
  const wave1Animation = useSharedValue(0);
  const wave2Animation = useSharedValue(0);
  const wave3Animation = useSharedValue(0);

  const animateWaves = useCallback(() => {
    wave1Animation.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 600 }),
        withTiming(0, { duration: 600 })
      ),
      -1,
      true
    );

    wave2Animation.value = withRepeat(
      withSequence(
        withDelay(200, withTiming(1, { duration: 600 })),
        withTiming(0, { duration: 600 })
      ),
      -1,
      true
    );

    wave3Animation.value = withRepeat(
      withSequence(
        withDelay(400, withTiming(1, { duration: 600 })),
        withTiming(0, { duration: 600 })
      ),
      -1,
      true
    );
  }, [wave1Animation, wave2Animation, wave3Animation]);

  const resetWaves = useCallback(() => {
    wave1Animation.value = withTiming(0, { duration: 300 });
    wave2Animation.value = withTiming(0, { duration: 300 });
    wave3Animation.value = withTiming(0, { duration: 300 });
  }, [wave1Animation, wave2Animation, wave3Animation]);

  useEffect(() => {
    if (isPlaying) {
      animateWaves();
    } else {
      resetWaves();
    }

    return resetWaves;
  }, [
    isPlaying,
    wave1Animation,
    wave2Animation,
    wave3Animation,
    animateWaves,
    resetWaves,
  ]);

  return { wave1Animation, wave2Animation, wave3Animation };
};

// Microphone component
const MicrophoneBody: React.FC<{
  micSize: number;
  isSelected: boolean;
}> = ({ micSize, isSelected }) => {
  const dynamicStyles = createDynamicStyles();

  return (
    <View
      style={[styles.microphone, dynamicStyles.microphone(micSize, isSelected)]}
    >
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
  );
};

// Podcast Microphone Animation
export const PodcastMicrophoneIcon: React.FC<AnimatedIconProps> = ({
  isSelected,
  isPlaying,
  size = 32,
}) => {
  const dynamicStyles = createDynamicStyles();
  const { wave1Animation, wave2Animation, wave3Animation } =
    useMicrophoneWaveAnimations(isPlaying);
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
        <MicrophoneBody micSize={micSize} isSelected={isSelected} />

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
    const translateY = interpolate(animation.value, [0, 1], [0, size * 0.6]);
    const scaleY = interpolate(animation.value, [0, 0.3, 1], [0.3, 1, 0.3]);

    return {
      opacity: interpolate(animation.value, [0, 0.3, 1], [0, 1, 0]),
      transform: [
        { translateY: translateY as number },
        { scaleY: scaleY as number },
      ] as const,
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

// Hook for rain drop animations
const useRainDropAnimations = (isPlaying: boolean, size: number) => {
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

  const animateDrops = useCallback(() => {
    dropAnimations.forEach((animation, index) => {
      const staggerDelay = index * 200 + Math.random() * 300;
      animation.value = withRepeat(
        withSequence(
          withDelay(staggerDelay, withTiming(1, { duration: 1000 })),
          withTiming(0, { duration: 100 })
        ),
        -1,
        false
      );
    });
  }, [dropAnimations]);

  const resetDrops = useCallback(() => {
    dropAnimations.forEach(animation => {
      animation.value = withTiming(0, { duration: 300 });
    });
  }, [dropAnimations]);

  useEffect(() => {
    if (isPlaying) {
      animateDrops();
    } else {
      resetDrops();
    }

    return resetDrops;
  }, [isPlaying, size, dropAnimations, animateDrops, resetDrops]);

  return dropAnimations;
};

// Cloud component
const RainCloud: React.FC<{
  size: number;
  isSelected: boolean;
}> = ({ size, isSelected }) => {
  const dynamicStyles = createDynamicStyles();

  return (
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
  );
};

// Rain Drops Animation
export const RainDropsIcon: React.FC<AnimatedIconProps> = ({
  isSelected,
  isPlaying,
  size = 32,
}) => {
  const dropAnimations = useRainDropAnimations(isPlaying, size);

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
      <RainCloud size={size} isSelected={isSelected} />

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
    justifyContent: 'center',
  },
  bar: {
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  wave: {
    position: 'absolute',
    borderRadius: 50,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  microphone: {
    borderRadius: 50,
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 2,
  },
  grilleLine: {
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 1,
  },
  micStand: {
    position: 'absolute',
    borderRadius: 1,
  },
  cloud: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cloudPart: {
    position: 'absolute',
    borderRadius: 50,
  },
  raindrop: {
    position: 'absolute',
    backgroundColor: 'rgba(135, 206, 235, 0.8)',
    borderRadius: 2,
  },
});

// Dynamic styles function (simplified version)
const createDynamicStyles = () => ({
  wave: (size: number) => ({
    width: size,
    height: size,
  }),
  microphone: (micSize: number, isSelected: boolean) => ({
    width: micSize,
    height: micSize * 1.2,
    backgroundColor: isSelected
      ? 'rgba(255, 255, 255, 0.9)'
      : 'rgba(255, 255, 255, 0.6)',
  }),
  grilleLine: (micSize: number, index: number, isSelected: boolean) => ({
    width: micSize * 0.6,
    height: 1,
    opacity: isSelected ? 0.8 : 0.4,
  }),
  micStand: (micSize: number, isSelected: boolean) => ({
    width: micSize * 0.15,
    height: micSize * 0.4,
    bottom: -micSize * 0.3,
    backgroundColor: isSelected
      ? 'rgba(255, 255, 255, 0.9)'
      : 'rgba(255, 255, 255, 0.6)',
  }),
  cloudPart: (width: number, left: number, isSelected: boolean) => ({
    width,
    height: width,
    left,
    backgroundColor: isSelected
      ? 'rgba(255, 255, 255, 0.9)'
      : 'rgba(255, 255, 255, 0.6)',
  }),
  raindrop: (x: number, size: number) => ({
    left: x,
    top: size * 0.4,
    width: 2,
    height: size * 0.1,
  }),
});

export default { MusicVisualizerIcon, PodcastMicrophoneIcon, RainDropsIcon };
