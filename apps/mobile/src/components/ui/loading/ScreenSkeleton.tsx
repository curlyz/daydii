import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  interpolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useUIColors } from '../../../hooks/useUIColors.hook';

const { width } = Dimensions.get('window');

interface ScreenSkeletonProps {
  screenType?: 'sleep' | 'focus' | 'habit' | 'sport';
}

const ScreenSkeleton: React.FC<ScreenSkeletonProps> = ({
  screenType = 'sleep',
}) => {
  const uiColors = useUIColors();

  // Animation for shimmer effect
  const shimmerProgress = useSharedValue(0);

  React.useEffect(() => {
    shimmerProgress.value = withRepeat(
      withTiming(1, { duration: 1500 }),
      -1,
      false
    );
  }, [shimmerProgress]);

  const shimmerStyle = useAnimatedStyle(() => {
    const translateX = interpolate(
      shimmerProgress.value,
      [0, 1],
      [-width, width]
    );

    return {
      transform: [{ translateX }],
    };
  });

  const renderSkeletonContent = () => {
    switch (screenType) {
      case 'sleep':
        return (
          <View style={styles.skeletonContainer}>
            {/* Main wake up method cards */}
            <View style={styles.cardRow}>
              <View
                style={[
                  styles.largeCard,
                  { backgroundColor: uiColors.glassBackground },
                ]}
              />
              <View
                style={[
                  styles.largeCard,
                  { backgroundColor: uiColors.glassBackground },
                ]}
              />
            </View>
            <View style={styles.cardRow}>
              <View
                style={[
                  styles.largeCard,
                  { backgroundColor: uiColors.glassBackground },
                ]}
              />
            </View>

            {/* Control buttons */}
            <View style={styles.buttonRow}>
              <View
                style={[
                  styles.button,
                  { backgroundColor: uiColors.glassBackground },
                ]}
              />
              <View
                style={[
                  styles.button,
                  { backgroundColor: uiColors.glassBackground },
                ]}
              />
            </View>
          </View>
        );

      case 'focus':
        return (
          <View style={styles.skeletonContainer}>
            {/* Timer display */}
            <View
              style={[
                styles.timerCircle,
                { backgroundColor: uiColors.glassBackground },
              ]}
            />

            {/* Vibe selection cards */}
            <View style={styles.cardGrid}>
              {[1, 2, 3, 4].map(i => (
                <View
                  key={i}
                  style={[
                    styles.smallCard,
                    { backgroundColor: uiColors.glassBackground },
                  ]}
                />
              ))}
            </View>

            {/* Control button */}
            <View
              style={[
                styles.primaryButton,
                { backgroundColor: uiColors.glassBackground },
              ]}
            />
          </View>
        );

      case 'habit':
        return (
          <View style={styles.skeletonContainer}>
            {/* Progress overview */}
            <View
              style={[
                styles.progressCard,
                { backgroundColor: uiColors.glassBackground },
              ]}
            />

            {/* Habit list */}
            {[1, 2, 3, 4].map(i => (
              <View
                key={i}
                style={[
                  styles.habitCard,
                  { backgroundColor: uiColors.glassBackground },
                ]}
              />
            ))}

            {/* Add habit button */}
            <View
              style={[
                styles.addButton,
                { backgroundColor: uiColors.glassBackground },
              ]}
            />
          </View>
        );

      case 'sport':
        return (
          <View style={styles.skeletonContainer}>
            {/* Filter controls */}
            <View style={styles.filterRow}>
              <View
                style={[
                  styles.filterButton,
                  { backgroundColor: uiColors.glassBackground },
                ]}
              />
              <View
                style={[
                  styles.filterButton,
                  { backgroundColor: uiColors.glassBackground },
                ]}
              />
            </View>

            {/* Sports club cards */}
            {[1, 2, 3].map(i => (
              <View
                key={i}
                style={[
                  styles.clubCard,
                  { backgroundColor: uiColors.glassBackground },
                ]}
              />
            ))}
          </View>
        );

      default:
        return (
          <View style={styles.skeletonContainer}>
            {/* Generic skeleton layout */}
            <View
              style={[
                styles.genericCard,
                { backgroundColor: uiColors.glassBackground },
              ]}
            />
            <View
              style={[
                styles.genericCard,
                { backgroundColor: uiColors.glassBackground },
              ]}
            />
            <View
              style={[
                styles.genericCard,
                { backgroundColor: uiColors.glassBackground },
              ]}
            />
          </View>
        );
    }
  };

  return (
    <View style={styles.container}>
      {renderSkeletonContent()}

      {/* Shimmer overlay */}
      <Animated.View
        style={[styles.shimmerContainer, shimmerStyle]}
        pointerEvents="none"
      >
        <LinearGradient
          colors={[
            'transparent',
            'rgba(255, 255, 255, 0.1)',
            'rgba(255, 255, 255, 0.2)',
            'rgba(255, 255, 255, 0.1)',
            'transparent',
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.shimmer}
        />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  skeletonContainer: {
    flex: 1,
    gap: 16,
  },

  // Shimmer effect
  shimmerContainer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: width * 0.5,
  },
  shimmer: {
    flex: 1,
    width: '100%',
  },

  // Sleep screen skeletons
  cardRow: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  largeCard: {
    flex: 1,
    height: 120,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  button: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },

  // Focus screen skeletons
  timerCircle: {
    width: 200,
    height: 200,
    borderRadius: 100,
    alignSelf: 'center',
    marginVertical: 40,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  cardGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  smallCard: {
    width: (width - 56) / 2,
    height: 80,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  primaryButton: {
    height: 60,
    borderRadius: 16,
    marginTop: 30,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },

  // Habit screen skeletons
  progressCard: {
    height: 100,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  habitCard: {
    height: 70,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  addButton: {
    height: 50,
    borderRadius: 12,
    marginTop: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },

  // Sport screen skeletons
  filterRow: {
    flexDirection: 'row',
    gap: 12,
  },
  filterButton: {
    width: 80,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  clubCard: {
    height: 140,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },

  // Generic skeleton
  genericCard: {
    height: 100,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
});

export default ScreenSkeleton;
