import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import GlassCard, { GlassDepth } from './GlassCard';

// Create Animated component aliases to fix TypeScript JSX errors
// Use Animated components directly from react-native-reanimated

export type ProgressVariant =
  | 'default'
  | 'success'
  | 'warning'
  | 'error'
  | 'info';
export type ProgressSize = 'small' | 'medium' | 'large';

export interface GlassProgressCircleProps {
  progress: number; // 0-1
  size?: ProgressSize;
  variant?: ProgressVariant;
  showPercentage?: boolean;
  showLabel?: boolean;
  label?: string;
  strokeWidth?: number;
  depth?: GlassDepth;
  animated?: boolean;
  animationDuration?: number;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

const VARIANT_CONFIG = {
  default: {
    colors: ['#8E8E93', '#6D6D70'],
    backgroundColor: 'rgba(142, 142, 147, 0.1)',
  },
  success: {
    colors: ['#30D158', '#10B981'],
    backgroundColor: 'rgba(48, 209, 88, 0.1)',
  },
  warning: {
    colors: ['#FF9F0A', '#FF8C00'],
    backgroundColor: 'rgba(255, 159, 10, 0.1)',
  },
  error: {
    colors: ['#FF3B30', '#DC2626'],
    backgroundColor: 'rgba(255, 59, 48, 0.1)',
  },
  info: {
    colors: ['#007AFF', '#34AADC'],
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
  },
};

const SIZE_CONFIG = {
  small: {
    size: 60,
    strokeWidth: 4,
    fontSize: 12,
    labelFontSize: 10,
  },
  medium: {
    size: 80,
    strokeWidth: 6,
    fontSize: 14,
    labelFontSize: 12,
  },
  large: {
    size: 120,
    strokeWidth: 8,
    fontSize: 18,
    labelFontSize: 14,
  },
};

const GlassProgressCircle: React.FC<GlassProgressCircleProps> = ({
  progress,
  size = 'medium',
  variant = 'default',
  depth = 2,
  showPercentage = true,
  showLabel = false,
  label,
  strokeWidth,
  animated = true,
  animationDuration = 1000,
  style,
  textStyle,
}) => {
  const animatedProgress = useRef(new Animated.Value(0)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  const variantConfig = VARIANT_CONFIG[variant];
  const sizeConfig = SIZE_CONFIG[size];
  const finalStrokeWidth = strokeWidth || sizeConfig.strokeWidth;
  // Radius and circumference calculations would be used for SVG stroke-based progress if needed

  useEffect(() => {
    if (animated) {
      Animated.timing(animatedProgress, {
        toValue: Math.max(0, Math.min(1, progress)),
        duration: animationDuration,
        useNativeDriver: false,
      }).start();
    } else {
      animatedProgress.setValue(Math.max(0, Math.min(1, progress)));
    }
  }, [progress, animated, animationDuration, animatedProgress]);

  // Continuous rotation animation for indeterminate state
  useEffect(() => {
    if (progress < 0) {
      const rotate = Animated.loop(
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        })
      );
      rotate.start();
      return () => rotate.stop();
    } else {
      rotateAnim.setValue(0);
    }
  }, [progress, rotateAnim]);

  // SVG stroke properties would be used here if we were using SVG instead of sectors

  const rotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const renderCircularProgress = () => {
    // For indeterminate progress (loading spinner)
    if (progress < 0) {
      return (
        <AnimatedView
          style={[
            styles.circleContainer,
            {
              width: sizeConfig.size,
              height: sizeConfig.size,
              transform: [{ rotate: rotation }],
            },
          ]}
        >
          <LinearGradient
            colors={variantConfig.colors}
            style={[
              styles.circle,
              {
                width: sizeConfig.size,
                height: sizeConfig.size,
                borderRadius: sizeConfig.size / 2,
                borderWidth: finalStrokeWidth,
              },
              styles.transparentBorder,
            ]}
          />
          <View
            style={[
              styles.innerCircle,
              {
                width: sizeConfig.size - finalStrokeWidth * 2,
                height: sizeConfig.size - finalStrokeWidth * 2,
                borderRadius: (sizeConfig.size - finalStrokeWidth * 2) / 2,
              },
              styles.darkBackground,
            ]}
          />
        </AnimatedView>
      );
    }

    // For determinate progress
    return (
      <View
        style={[
          styles.circleContainer,
          {
            width: sizeConfig.size,
            height: sizeConfig.size,
          },
        ]}
      >
        {/* Background circle */}
        <View
          style={[
            styles.circle,
            {
              width: sizeConfig.size,
              height: sizeConfig.size,
              borderRadius: sizeConfig.size / 2,
              borderWidth: finalStrokeWidth,
            },
            styles.lightBorder,
            styles.transparentBackground,
          ]}
        />

        {/* Progress sectors - we'll use 8 sectors for smooth appearance */}
        {Array.from({ length: 8 }, (_, index) => {
          const sectorProgress = (index + 1) / 8;
          const isVisible = animatedProgress.interpolate({
            inputRange: [0, sectorProgress],
            outputRange: [0, 1],
            extrapolate: 'clamp',
          });

          const rotation = (360 / 8) * index - 90; // Start from top

          return (
            <AnimatedView
              key={index}
              style={[
                styles.progressSector,
                {
                  width: sizeConfig.size,
                  height: sizeConfig.size,
                  transform: [{ rotate: `${rotation}deg` }],
                  opacity: isVisible,
                },
              ]}
            >
              <LinearGradient
                colors={variantConfig.colors}
                style={[
                  styles.sectorFill,
                  {
                    width: finalStrokeWidth,
                    height: sizeConfig.size / 2,
                    borderRadius: finalStrokeWidth / 2,
                  },
                ]}
              />
            </AnimatedView>
          );
        })}

        {/* Inner circle to create ring effect */}
        <View
          style={[
            styles.innerCircle,
            {
              width: sizeConfig.size - finalStrokeWidth * 2,
              height: sizeConfig.size - finalStrokeWidth * 2,
              borderRadius: (sizeConfig.size - finalStrokeWidth * 2) / 2,
            },
            styles.lightDarkBackground,
          ]}
        />
      </View>
    );
  };

  const renderText = () => {
    if (!showPercentage && !showLabel) return null;

    return (
      <View style={styles.textContainer}>
        {showPercentage && progress >= 0 && (
          <AnimatedText
            style={[
              styles.percentageText,
              {
                fontSize: sizeConfig.fontSize,
                color: variantConfig.colors[0],
              },
              textStyle,
            ]}
          >
            {animatedProgress
              .interpolate({
                inputRange: [0, 1],
                outputRange: [0, 100],
                extrapolate: 'clamp',
              })
              .__getValue()
              .toFixed(0)}
            %
          </AnimatedText>
        )}

        {showLabel && label && (
          <Text
            style={[
              styles.labelText,
              {
                fontSize: sizeConfig.labelFontSize,
              },
              styles.lightWhiteText,
              textStyle,
            ]}
          >
            {label}
          </Text>
        )}
      </View>
    );
  };

  return (
    <GlassCard
      depth={depth}
      style={[
        styles.container,
        {
          width: sizeConfig.size + 16,
          height: sizeConfig.size + 16,
          backgroundColor: variantConfig.backgroundColor,
        },
        style,
      ]}
    >
      <View style={styles.content}>
        {renderCircularProgress()}
        {renderText()}
      </View>
    </GlassCard>
  );
};

// Specialized progress components
export const GlassLoadingCircle: React.FC<
  Omit<GlassProgressCircleProps, 'progress' | 'showPercentage'>
> = props => (
  <GlassProgressCircle
    {...props}
    progress={-1} // Indeterminate state
    showPercentage={false}
    animated={true}
  />
);

export const GlassScoreCircle: React.FC<
  GlassProgressCircleProps & { score: number; maxScore: number }
> = ({ score, maxScore, ...props }) => (
  <GlassProgressCircle
    {...props}
    progress={score / maxScore}
    showPercentage={false}
    showLabel={true}
    label={`${score}/${maxScore}`}
  />
);

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  content: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  circleContainer: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  circle: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  innerCircle: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -0.5 }, { translateY: -0.5 }],
  },
  progressSector: {
    position: 'absolute',
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  sectorFill: {
    marginTop: 0,
  },
  textContainer: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  percentageText: {
    fontWeight: '600',
    textAlign: 'center',
  },
  labelText: {
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 2,
  },
  transparentBorder: {
    borderColor: 'transparent',
  },
  transparentBackground: {
    backgroundColor: 'transparent',
  },
  darkBackground: {
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  lightDarkBackground: {
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  lightBorder: {
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  lightWhiteText: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
});

export default GlassProgressCircle;
