import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  SharedValue,
} from 'react-native-reanimated';
import { Icon } from '@/components';
import { useUIColors } from '../../hooks/useUIColors.hook';

interface GlassClubMemberCounterProps {
  count: number;
  maxCount?: number;
  size?: 'small' | 'medium' | 'large';
  showIcon?: boolean;
  showProgress?: boolean;
  animated?: boolean;
  style?: ViewStyle;
}

const GlassClubMemberCounter: React.FC<GlassClubMemberCounterProps> = ({
  count,
  maxCount,
  size = 'medium',
  showIcon = true,
  showProgress = false,
  animated = true,
  style,
}) => {
  const uiColors = useUIColors();
  const animatedValue = useSharedValue(0);
  const scaleValue = useSharedValue(1);

  useEffect(() => {
    if (animated) {
      // Animate count
      animatedValue.value = withTiming(count, {
        duration: 800,
      });

      // Pulse animation when count changes
      scaleValue.value = withSequence(
        withTiming(1.1, { duration: 150 }),
        withTiming(1, { duration: 150 })
      );
    } else {
      animatedValue.value = count;
    }
  }, [count, animated, animatedValue, scaleValue]);

  const formatMemberCount = (count: number): string => {
    if (count === 0) {
      return 'No members';
    }
    if (count === 1) {
      return '1 member';
    }
    if (count < 1000) {
      return `${count} members`;
    }
    if (count < 1000000) {
      return `${(count / 1000).toFixed(1)}k members`;
    }
    return `${(count / 1000000).toFixed(1)}m members`;
  };

  const getProgressPercentage = (): number => {
    if (!maxCount || maxCount === 0) {
      return 0;
    }
    return Math.min((count / maxCount) * 100, 100);
  };

  const getCountColor = (): string => {
    if (!maxCount) {
      return uiColors.primary;
    }

    const percentage = getProgressPercentage();
    if (percentage >= 90) {
      return '#FF6B35';
    } // Nearly full - orange
    if (percentage >= 70) {
      return '#FFE66D';
    } // Getting full - yellow
    if (percentage >= 50) {
      return '#4ECDC4';
    } // Half full - turquoise
    return uiColors.primary; // Low count - primary color
  };

  const sizeStyles = {
    small: {
      container: styles.smallContainer,
      text: styles.smallText,
      icon: 12,
      progressHeight: 2,
    },
    medium: {
      container: styles.mediumContainer,
      text: styles.mediumText,
      icon: 14,
      progressHeight: 3,
    },
    large: {
      container: styles.largeContainer,
      text: styles.largeText,
      icon: 16,
      progressHeight: 4,
    },
  };

  const currentSize = sizeStyles[size];
  const countColor = getCountColor();

  return (
    <Animated.View
      style={[
        styles.container,
        currentSize.container,
        useAnimatedStyle(() => ({
          transform: [{ scale: scaleValue.value }],
        })),
        style,
      ]}
    >
      <View style={styles.content}>
        {showIcon && (
          <Icon
            name="people"
            size={currentSize.icon}
            color={countColor}
            style={styles.icon}
          />
        )}

        {animated ? (
          <AnimatedCountText
            animatedValue={animatedValue}
            count={count}
            countColor={countColor}
            textStyle={[styles.text, currentSize.text]}
            formatMemberCount={formatMemberCount}
          />
        ) : (
          <Text style={[styles.text, currentSize.text, { color: countColor }]}>
            {formatMemberCount(count)}
          </Text>
        )}
      </View>

      {/* Progress indicator */}
      {showProgress && maxCount && (
        <View style={styles.progressContainer}>
          <View
            style={[
              styles.progressTrack,
              { height: currentSize.progressHeight },
            ]}
          >
            <Animated.View
              style={[
                styles.progressFill,
                {
                  height: currentSize.progressHeight,
                  backgroundColor: countColor,
                  width: `${getProgressPercentage()}%`,
                },
              ]}
            />
          </View>
          {maxCount && <Text style={styles.maxCountText}>/{maxCount} max</Text>}
        </View>
      )}
    </Animated.View>
  );
};

// Component to handle animated text interpolation
const AnimatedCountText: React.FC<{
  animatedValue: SharedValue<number>;
  count: number;
  countColor: string;
  textStyle: TextStyle[];
  formatMemberCount: (count: number) => string;
}> = ({
  animatedValue: _animatedValue,
  count,
  countColor,
  textStyle,
  formatMemberCount,
}) => {
  const animatedStyle = useAnimatedStyle(() => {
    return {};
  });

  return (
    <Animated.Text style={[textStyle, { color: countColor }, animatedStyle]}>
      {formatMemberCount(count)}
    </Animated.Text>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },

  // Size variants
  smallContainer: {
    gap: 2,
  },
  mediumContainer: {
    gap: 4,
  },
  largeContainer: {
    gap: 6,
  },

  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },

  icon: {
    marginRight: 4,
  },

  // Text styles
  text: {
    fontWeight: '600',
    textAlign: 'center',
  },
  smallText: {
    fontSize: 11,
  },
  mediumText: {
    fontSize: 12,
  },
  largeText: {
    fontSize: 14,
  },

  // Progress styles
  progressContainer: {
    alignItems: 'center',
    width: '100%',
    gap: 2,
  },
  progressTrack: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    borderRadius: 2,
  },
  maxCountText: {
    fontSize: 10,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.6)',
  },
});

export default GlassClubMemberCounter;
