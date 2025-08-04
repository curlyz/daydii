/**
 * Skeleton Loader Components
 *
 * Provides animated skeleton loading placeholders that match the structure
 * of content being loaded, improving perceived performance.
 */

import React, { useEffect } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  interpolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useUIColors } from '@/hooks/useUIColors.hook';

export interface SkeletonLoaderProps {
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
  style?: ViewStyle;
  animationDuration?: number;
  shimmerColors?: string[];
  children?: React.ReactNode;
}

/**
 * Base skeleton loader with shimmer animation
 */
export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  width = '100%',
  height = 20,
  borderRadius = 4,
  style,
  animationDuration = 1500,
  shimmerColors,
  children,
}) => {
  const uiColors = useUIColors();
  const shimmerProgress = useSharedValue(0);

  // Default shimmer colors based on UI theme
  const defaultShimmerColors = shimmerColors || [
    uiColors.cardBackground,
    uiColors.cardBackgroundLight,
    uiColors.cardBackground,
  ];

  useEffect(() => {
    shimmerProgress.value = withRepeat(
      withTiming(1, { duration: animationDuration }),
      -1,
      false
    );
  }, [shimmerProgress, animationDuration]);

  const shimmerStyle = useAnimatedStyle(() => {
    const translateX = interpolate(shimmerProgress.value, [0, 1], [-200, 200]);

    return {
      transform: [{ translateX }],
    };
  });

  const shimmerGradientStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      shimmerProgress.value,
      [0, 0.5, 1],
      [0.3, 0.8, 0.3]
    );

    return { opacity };
  });

  return (
    <View
      style={[
        styles.container,
        {
          width,
          height,
          borderRadius,
          backgroundColor: defaultShimmerColors[0],
        },
        style,
      ]}
    >
      <Animated.View
        style={[StyleSheet.absoluteFillObject, shimmerGradientStyle]}
      >
        <Animated.View style={[styles.shimmer, shimmerStyle]}>
          <LinearGradient
            colors={['transparent', defaultShimmerColors[1], 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFillObject}
          />
        </Animated.View>
      </Animated.View>
      {children}
    </View>
  );
};

/**
 * Image skeleton loader with aspect ratio support
 */
export const ImageSkeletonLoader: React.FC<
  SkeletonLoaderProps & {
    aspectRatio?: number;
    showPlayIcon?: boolean;
  }
> = ({
  width = '100%',
  aspectRatio = 16 / 9,
  borderRadius = 8,
  showPlayIcon = false,
  style,
  ...props
}) => {
  const uiColors = useUIColors();

  const calculatedHeight =
    typeof width === 'number' ? width / aspectRatio : undefined;

  return (
    <SkeletonLoader
      width={width}
      height={calculatedHeight}
      borderRadius={borderRadius}
      style={[
        {
          aspectRatio: calculatedHeight ? undefined : aspectRatio,
        },
        style,
      ]}
      {...props}
    >
      {showPlayIcon && (
        <View style={styles.playIconContainer}>
          <View style={[styles.playIcon, { borderColor: uiColors.textMuted }]}>
            <View
              style={[
                styles.playTriangle,
                { borderLeftColor: uiColors.textMuted },
              ]}
            />
          </View>
        </View>
      )}
    </SkeletonLoader>
  );
};

/**
 * Avatar skeleton loader
 */
export const AvatarSkeletonLoader: React.FC<
  SkeletonLoaderProps & {
    size?: number;
  }
> = ({ size = 60, style, ...props }) => {
  return (
    <SkeletonLoader
      width={size}
      height={size}
      borderRadius={size / 2}
      style={style}
      {...props}
    />
  );
};

/**
 * Text skeleton loader with multiple lines
 */
export const TextSkeletonLoader: React.FC<
  SkeletonLoaderProps & {
    lines?: number;
    lineSpacing?: number;
    lastLineWidth?: number | string;
  }
> = ({
  width = '100%',
  height = 16,
  lines = 1,
  lineSpacing = 8,
  lastLineWidth = '70%',
  style,
  ...props
}) => {
  if (lines === 1) {
    return (
      <SkeletonLoader width={width} height={height} style={style} {...props} />
    );
  }

  return (
    <View style={[styles.textContainer, style]}>
      {Array.from({ length: lines }, (_, index) => (
        <SkeletonLoader
          key={index}
          width={index === lines - 1 ? lastLineWidth : width}
          height={height}
          style={index > 0 ? { marginTop: lineSpacing } : undefined}
          {...props}
        />
      ))}
    </View>
  );
};

/**
 * Card skeleton loader with content structure
 */
export const CardSkeletonLoader: React.FC<
  ViewStyle & {
    showAvatar?: boolean;
    showImage?: boolean;
    titleLines?: number;
    contentLines?: number;
    imageAspectRatio?: number;
  }
> = ({
  showAvatar = false,
  showImage = true,
  titleLines = 1,
  contentLines = 3,
  imageAspectRatio = 16 / 9,
  ...styleProps
}) => {
  return (
    <View style={[styles.card, styleProps]}>
      {/* Header with avatar and title */}
      {showAvatar && (
        <View style={styles.cardHeader}>
          <AvatarSkeletonLoader size={40} />
          <View style={styles.cardHeaderText}>
            <TextSkeletonLoader width="60%" height={14} />
            <TextSkeletonLoader
              width="40%"
              height={12}
              style={{ marginTop: 4 }}
            />
          </View>
        </View>
      )}

      {/* Main image */}
      {showImage && (
        <ImageSkeletonLoader
          aspectRatio={imageAspectRatio}
          borderRadius={8}
          style={showAvatar ? { marginTop: 12 } : undefined}
        />
      )}

      {/* Title */}
      <TextSkeletonLoader
        lines={titleLines}
        height={18}
        style={{ marginTop: showImage ? 12 : 0 }}
      />

      {/* Content */}
      <TextSkeletonLoader
        lines={contentLines}
        height={14}
        lineSpacing={6}
        style={{ marginTop: 8 }}
      />

      {/* Action buttons */}
      <View style={styles.cardActions}>
        <SkeletonLoader width={80} height={32} borderRadius={16} />
        <SkeletonLoader width={60} height={32} borderRadius={16} />
      </View>
    </View>
  );
};

/**
 * List skeleton loader with multiple items
 */
export const ListSkeletonLoader: React.FC<{
  itemCount?: number;
  itemHeight?: number;
  spacing?: number;
  showAvatar?: boolean;
  showImage?: boolean;
  style?: ViewStyle;
}> = ({
  itemCount = 5,
  itemHeight = 80,
  spacing = 12,
  showAvatar = true,
  showImage = false,
  style,
}) => {
  return (
    <View style={style}>
      {Array.from({ length: itemCount }, (_, index) => (
        <View
          key={index}
          style={[
            styles.listItem,
            { height: itemHeight },
            index > 0 && { marginTop: spacing },
          ]}
        >
          {showAvatar && <AvatarSkeletonLoader size={48} />}

          <View style={styles.listItemContent}>
            <TextSkeletonLoader width="70%" height={16} />
            <TextSkeletonLoader
              width="50%"
              height={14}
              style={{ marginTop: 6 }}
            />
            {itemHeight > 60 && (
              <TextSkeletonLoader
                width="90%"
                height={12}
                style={{ marginTop: 6 }}
              />
            )}
          </View>

          {showImage && (
            <ImageSkeletonLoader width={60} height={60} borderRadius={8} />
          )}
        </View>
      ))}
    </View>
  );
};

/**
 * Gallery skeleton loader
 */
export const GallerySkeletonLoader: React.FC<{
  columns?: number;
  itemCount?: number;
  spacing?: number;
  aspectRatio?: number;
  style?: ViewStyle;
}> = ({ columns = 2, itemCount = 6, spacing = 8, aspectRatio = 1, style }) => {
  const rows = Math.ceil(itemCount / columns);

  return (
    <View style={[styles.gallery, { gap: spacing }, style]}>
      {Array.from({ length: rows }, (_, rowIndex) => (
        <View key={rowIndex} style={[styles.galleryRow, { gap: spacing }]}>
          {Array.from({ length: columns }, (_, colIndex) => {
            const index = rowIndex * columns + colIndex;
            if (index >= itemCount) {
              return null;
            }

            return (
              <ImageSkeletonLoader
                key={colIndex}
                width={`${100 / columns}%`}
                aspectRatio={aspectRatio}
                borderRadius={8}
                style={{ flex: 1 }}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
};

/**
 * Skeleton layout for entire screens
 */
export const ScreenSkeletonLoader: React.FC<{
  variant?: 'feed' | 'profile' | 'gallery' | 'detail';
  style?: ViewStyle;
}> = ({ variant = 'feed', style }) => {
  switch (variant) {
    case 'feed':
      return (
        <View style={[styles.screenContainer, style]}>
          {/* Header */}
          <View style={styles.screenHeader}>
            <AvatarSkeletonLoader size={36} />
            <TextSkeletonLoader width="40%" height={16} />
            <SkeletonLoader width={24} height={24} borderRadius={12} />
          </View>

          {/* Feed items */}
          <ListSkeletonLoader
            itemCount={4}
            itemHeight={120}
            showAvatar={true}
            showImage={true}
          />
        </View>
      );

    case 'profile':
      return (
        <View style={[styles.screenContainer, style]}>
          {/* Profile header */}
          <View style={styles.profileHeader}>
            <AvatarSkeletonLoader size={80} />
            <TextSkeletonLoader
              width="60%"
              height={20}
              style={{ marginTop: 12 }}
            />
            <TextSkeletonLoader
              width="40%"
              height={14}
              style={{ marginTop: 6 }}
            />
          </View>

          {/* Stats */}
          <View style={styles.profileStats}>
            {Array.from({ length: 3 }, (_, index) => (
              <View key={index} style={styles.statItem}>
                <TextSkeletonLoader width="100%" height={18} />
                <TextSkeletonLoader
                  width="60%"
                  height={12}
                  style={{ marginTop: 4 }}
                />
              </View>
            ))}
          </View>

          {/* Gallery */}
          <GallerySkeletonLoader
            columns={3}
            itemCount={9}
            style={{ marginTop: 20 }}
          />
        </View>
      );

    case 'gallery':
      return (
        <View style={[styles.screenContainer, style]}>
          <GallerySkeletonLoader columns={2} itemCount={8} />
        </View>
      );

    case 'detail':
      return (
        <View style={[styles.screenContainer, style]}>
          <ImageSkeletonLoader aspectRatio={16 / 9} />
          <TextSkeletonLoader lines={2} height={20} style={{ marginTop: 16 }} />
          <TextSkeletonLoader lines={4} height={14} style={{ marginTop: 12 }} />
        </View>
      );

    default:
      return <View style={[styles.screenContainer, style]} />;
  }
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  shimmer: {
    width: 200,
    height: '100%',
  },
  playIconContainer: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -20 }, { translateY: -20 }],
  },
  playIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  playTriangle: {
    width: 0,
    height: 0,
    borderLeftWidth: 12,
    borderTopWidth: 8,
    borderBottomWidth: 8,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    marginLeft: 3,
  },
  textContainer: {
    flex: 1,
  },
  card: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardHeaderText: {
    flex: 1,
    marginLeft: 12,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    gap: 12,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  listItemContent: {
    flex: 1,
    marginLeft: 12,
  },
  gallery: {
    flex: 1,
  },
  galleryRow: {
    flexDirection: 'row',
  },
  screenContainer: {
    flex: 1,
    padding: 16,
  },
  screenHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  profileStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
});

export default SkeletonLoader;
