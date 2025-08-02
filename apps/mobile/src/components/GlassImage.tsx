import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Image,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
  ViewStyle,
  ImageStyle,
  Text,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import GlassCard, { GlassVariant, GlassDepth } from './GlassCard';

// Create Animated component aliases to fix TypeScript JSX errors
const AnimatedView = Animated.View as React.ComponentType<
  import('react-native').ViewProps
>;

const { width: screenWidth } = Dimensions.get('window');

export interface GlassImageProps {
  source: { uri: string } | number;
  style?: ViewStyle;
  imageStyle?: ImageStyle;
  variant?: GlassVariant;
  depth?: GlassDepth;
  aspectRatio?: number;
  resizeMode?: 'cover' | 'contain' | 'stretch' | 'repeat' | 'center';
  enableZoom?: boolean;
  enablePan?: boolean;
  maxZoom?: number;
  minZoom?: number;
  showLoadingOverlay?: boolean;
  showErrorOverlay?: boolean;
  overlayText?: string;
  onPress?: () => void;
  onLongPress?: () => void;
  onZoom?: (scale: number) => void;
  onPan?: (x: number, y: number) => void;
  onLoad?: () => void;
  onError?: () => void;
  children?: React.ReactNode;
}

const GlassImage: React.FC<GlassImageProps> = ({
  source,
  style,
  imageStyle,
  variant = 'default',
  depth = 2,
  aspectRatio = 16 / 9,
  resizeMode = 'cover',
  enableZoom = false,
  enablePan = false,
  showLoadingOverlay = true,
  showErrorOverlay = true,
  overlayText,
  onPress,
  onLongPress,
  onZoom,
  onLoad,
  onError,
  children,
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [, setImageDimensions] = useState({
    width: 0,
    height: 0,
  });

  // Animation values
  const scale = useRef(new Animated.Value(1)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const lastScale = useRef(1);
  const lastTranslateX = useRef(0);
  const lastTranslateY = useRef(0);

  const handleImageLoad = useCallback(
    (event: { nativeEvent: { source: { width: number; height: number } } }) => {
      setIsLoading(false);
      setHasError(false);
      const { width, height } = event.nativeEvent.source;
      setImageDimensions({ width, height });
      onLoad?.();
    },
    [onLoad]
  );

  const handleImageError = useCallback(() => {
    setIsLoading(false);
    setHasError(true);
    onError?.();
  }, [onError]);

  // Simple zoom functionality - double tap to zoom
  const handleDoublePress = useCallback(() => {
    if (!enableZoom) return;

    const isZoomed = lastScale.current > 1;
    const toValue = isZoomed ? 1 : 2;

    Animated.parallel([
      Animated.spring(scale, { toValue, useNativeDriver: true }),
      Animated.spring(translateX, { toValue: 0, useNativeDriver: true }),
      Animated.spring(translateY, { toValue: 0, useNativeDriver: true }),
    ]).start();

    lastScale.current = toValue;
    lastTranslateX.current = 0;
    lastTranslateY.current = 0;
    onZoom?.(toValue);
  }, [enableZoom, scale, translateX, translateY, onZoom]);

  const resetTransform = useCallback(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, useNativeDriver: true }),
      Animated.spring(translateX, { toValue: 0, useNativeDriver: true }),
      Animated.spring(translateY, { toValue: 0, useNativeDriver: true }),
    ]).start();
    lastScale.current = 1;
    lastTranslateX.current = 0;
    lastTranslateY.current = 0;
  }, [scale, translateX, translateY]);

  const renderLoadingOverlay = () => (
    <BlurView intensity={20} style={styles.overlay}>
      <GlassCard variant="lighter" depth={1} style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="rgba(255, 255, 255, 0.8)" />
        <Text style={styles.overlayText}>Loading...</Text>
      </GlassCard>
    </BlurView>
  );

  const renderErrorOverlay = () => (
    <BlurView intensity={20} style={styles.overlay}>
      <GlassCard variant="darker" depth={2} style={styles.errorContainer}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.overlayText}>Failed to load image</Text>
        <TouchableOpacity
          onPress={() => {
            setHasError(false);
            setIsLoading(true);
          }}
          style={styles.retryButton}
        >
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </GlassCard>
    </BlurView>
  );

  const renderOverlayText = () => {
    if (!overlayText) return null;
    return (
      <View style={styles.textOverlay}>
        <LinearGradient
          colors={['transparent', 'rgba(0, 0, 0, 0.7)']}
          style={styles.textGradient}
        >
          <Text style={styles.overlayTextMain}>{overlayText}</Text>
        </LinearGradient>
      </View>
    );
  };

  const imageContent = (
    <AnimatedView
      style={[
        styles.imageContainer,
        {
          transform: [{ scale }, { translateX }, { translateY }],
        },
      ]}
    >
      <Image
        source={source}
        style={[
          styles.image,
          {
            aspectRatio,
          },
          imageStyle,
        ]}
        resizeMode={resizeMode}
        onLoad={handleImageLoad}
        onError={handleImageError}
      />
      {renderOverlayText()}
      {children}
    </AnimatedView>
  );

  const gestureContent = imageContent;

  return (
    <GlassCard
      variant={variant}
      depth={depth}
      style={StyleSheet.flatten([styles.container, style])}
    >
      <TouchableOpacity
        onPress={enableZoom ? handleDoublePress : onPress}
        onLongPress={
          onLongPress || (enableZoom || enablePan ? resetTransform : undefined)
        }
        activeOpacity={onPress || enableZoom ? 0.8 : 1}
        style={styles.touchable}
      >
        {gestureContent}

        {isLoading && showLoadingOverlay && renderLoadingOverlay()}
        {hasError && showErrorOverlay && renderErrorOverlay()}
      </TouchableOpacity>
    </GlassCard>
  );
};

// Specialized glass image components
export const GlassAvatar: React.FC<
  Omit<GlassImageProps, 'aspectRatio'> & {
    size?: number;
    initials?: string;
  }
> = ({ size = 60, initials, style, ...props }) => {
  return (
    <GlassImage
      {...props}
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
        style,
      ]}
      aspectRatio={1}
    >
      {initials && (
        <View
          style={[
            styles.initialsContainer,
            { width: size, height: size, borderRadius: size / 2 },
          ]}
        >
          <Text style={[styles.initials, { fontSize: size * 0.4 }]}>
            {initials}
          </Text>
        </View>
      )}
    </GlassImage>
  );
};

export const GlassImageGallery: React.FC<{
  images: { uri: string; id: string; caption?: string }[];
  onImagePress?: (
    image: { uri: string; id: string; caption?: string },
    index: number
  ) => void;
  columns?: number;
  spacing?: number;
  style?: ViewStyle;
}> = ({ images, onImagePress, columns = 2, spacing = 8, style }) => {
  const imageWidth = (screenWidth - spacing * (columns + 1)) / columns;

  return (
    <View style={StyleSheet.flatten([styles.gallery, { gap: spacing }, style])}>
      {images.map((image, index) => (
        <GlassImage
          key={image.id}
          source={{ uri: image.uri }}
          style={{
            width: imageWidth,
            height: imageWidth,
          }}
          aspectRatio={1}
          variant="lighter"
          depth={1}
          {...(image.caption && { overlayText: image.caption })}
          onPress={() => onImagePress?.(image, index)}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    position: 'relative',
  },
  touchable: {
    flex: 1,
  },
  imageContainer: {
    flex: 1,
    position: 'relative',
  },
  image: {
    width: '100%',
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  loadingContainer: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 120,
  },
  errorContainer: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 150,
  },
  overlayText: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 14,
    fontWeight: '500',
    marginTop: 12,
    textAlign: 'center',
  },
  errorIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  retryText: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 14,
    fontWeight: '600',
  },
  textOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  textGradient: {
    padding: 16,
    paddingTop: 32,
  },
  overlayTextMain: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  initialsContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  initials: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '600',
    textAlign: 'center',
  },
  gallery: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
});

export default GlassImage;
