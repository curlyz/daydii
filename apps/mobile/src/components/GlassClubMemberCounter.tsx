import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUIColors } from '../hooks/useUIColors';

// Create Animated component aliases to fix TypeScript JSX errors
const AnimatedView = Animated.View as React.ComponentType<
  import('react-native').ViewProps
>;
const AnimatedText = Animated.Text as React.ComponentType<
  import('react-native').TextProps
>;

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
  const animatedValue = useRef(new Animated.Value(0)).current;
  const scaleValue = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (animated) {
      // Animate count
      Animated.timing(animatedValue, {
        toValue: count,
        duration: 800,
        useNativeDriver: false,
      }).start();

      // Pulse animation when count changes
      Animated.sequence([
        Animated.timing(scaleValue, {
          toValue: 1.1,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(scaleValue, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      animatedValue.setValue(count);
    }
  }, [count, animated, animatedValue, scaleValue]);

  const formatMemberCount = (count: number): string => {
    if (count === 0) return 'No members';
    if (count === 1) return '1 member';
    if (count < 1000) return `${count} members`;
    if (count < 1000000) return `${(count / 1000).toFixed(1)}k members`;
    return `${(count / 1000000).toFixed(1)}m members`;
  };

  const getProgressPercentage = (): number => {
    if (!maxCount || maxCount === 0) return 0;
    return Math.min((count / maxCount) * 100, 100);
  };

  const getCountColor = (): string => {
    if (!maxCount) return uiColors.primary;

    const percentage = getProgressPercentage();
    if (percentage >= 90) return '#FF6B35'; // Nearly full - orange
    if (percentage >= 70) return '#FFE66D'; // Getting full - yellow
    if (percentage >= 50) return '#4ECDC4'; // Half full - turquoise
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
    <AnimatedView
      style={[
        styles.container,
        currentSize.container,
        { transform: [{ scale: scaleValue }] },
        style,
      ]}
    >
      <View style={styles.content}>
        {showIcon && (
          <Ionicons
            name="people"
            size={currentSize.icon}
            color={countColor}
            style={styles.icon}
          />
        )}

        {animated ? (
          <AnimatedText
            style={[styles.text, currentSize.text, { color: countColor }]}
          >
            {animatedValue.interpolate({
              inputRange: [0, count],
              outputRange: ['0', formatMemberCount(count)],
              extrapolate: 'clamp',
            })}
          </AnimatedText>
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
            <AnimatedView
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
    </AnimatedView>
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
