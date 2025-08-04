import React, {
  useState,
  useRef,
  useCallback,
  useEffect,
  useMemo,
} from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ActivityIndicator,
  ViewStyle,
  Text,
  LayoutChangeEvent,
} from 'react-native';
import { Image, ImageSource, ImageStyle, ImageContentFit } from 'expo-image';
import Animated, {
  useSharedValue,
  withSpring,
  useAnimatedStyle,
  runOnJS,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import GlassCard, { GlassVariant, GlassDepth } from '../layout/Card';
import {
  EnhancedImageLoadingStrategy,
  assetPerformanceMonitor,
  useEnhancedAssetPreloader,
} from '@/utils/assetOptimization.enhanced';

const { width: screenWidth } = Dimensions.get('window');

export interface OptimizedImageProps {
  source: ImageSource | { uri: string } | number;
  style?: ViewStyle;
  imageStyle?: ImageStyle;
  variant?: GlassVariant;
  depth?: GlassDepth;
  aspectRatio?: number;
  contentFit?: ImageContentFit;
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

  // Optimization props
  lazy?: boolean;
  priority?: 'low' | 'normal' | 'high';
  enableCache?: boolean;
  adaptiveQuality?: boolean;
  compressionLevel?: 'low' | 'medium' | 'high';
  threshold?: number;
  placeholder?: 'blur' | 'skeleton' | 'solid' | ImageSource;
  placeholderColor?: string;
  preload?: boolean;

  // Performance props
  enablePerformanceMonitoring?: boolean;
  onLoadStart?: () => void;
  onLoadEnd?: () => void;
}

const OptimizedImage: React.FC<OptimizedImageProps> = ({
  source,
  style,
  imageStyle,
  variant = 'default',
  depth = 2,
  aspectRatio = 16 / 9,
  contentFit = 'cover',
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

  // Optimization props
  lazy = true,
  priority = 'normal',
  enableCache = true,
  adaptiveQuality = true,
  compressionLevel = 'medium',
  threshold = 100,
  placeholder = 'skeleton',
  placeholderColor = '#f0f0f0',
  preload = false,

  // Performance props
  enablePerformanceMonitoring = true,
  onLoadStart,
  onLoadEnd,
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [isInViewport, setIsInViewport] = useState(!lazy);
  const [containerDimensions, setContainerDimensions] = useState({
    width: 0,
    height: 0,
  });
  const [_imageDimensions, setImageDimensions] = useState({
    width: 0,
    height: 0,
  });

  // Refs for intersection and gesture handling
  const containerRef = useRef<View>(null);
  const intersectionObserver = useRef<NodeJS.Timeout | null>(null);

  // Animation values
  const scale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const lastScale = useRef(1);
  const lastTranslateX = useRef(0);
  const lastTranslateY = useRef(0);

  // Optimize source based on container dimensions and device capabilities
  const optimizedSource = useMemo(() => {
    if (typeof source === 'number') {
      return source; // Local asset, no optimization needed
    }

    const sourceUri =
      typeof source === 'object' && 'uri' in source ? source.uri : '';
    if (!sourceUri) {
      return source;
    }

    // Get optimal dimensions if container is measured
    const { width, height } =
      containerDimensions.width > 0
        ? EnhancedImageLoadingStrategy.getOptimalDimensions(
            containerDimensions.width,
            containerDimensions.height,
            aspectRatio
          )
        : { width: undefined, height: undefined };

    // Get quality based on compression level
    const qualityMap = { low: 0.6, medium: 0.8, high: 0.95 };
    const quality = adaptiveQuality ? qualityMap[compressionLevel] : undefined;

    return EnhancedImageLoadingStrategy.getOptimalSource(sourceUri, {
      width,
      height,
      quality,
    });
  }, [
    source,
    containerDimensions,
    aspectRatio,
    adaptiveQuality,
    compressionLevel,
  ]);

  // Generate placeholder
  const placeholderSource = useMemo(() => {
    if (typeof placeholder === 'object') {
      return placeholder;
    }

    const { width, height } =
      containerDimensions.width > 0
        ? containerDimensions
        : { width: 300, height: 300 / aspectRatio };

    const options = {
      backgroundColor: placeholderColor,
      showSkeleton: placeholder === 'skeleton',
      blurRadius: placeholder === 'blur' ? 2 : 0,
    };

    return EnhancedImageLoadingStrategy.getAdaptivePlaceholder(
      width,
      height,
      options
    );
  }, [placeholder, placeholderColor, containerDimensions, aspectRatio]);

  // Preload asset if requested
  const sourceUri = useMemo(() => {
    if (typeof optimizedSource === 'object' && 'uri' in optimizedSource) {
      return optimizedSource.uri;
    }
    return '';
  }, [optimizedSource]);

  useEnhancedAssetPreloader(
    preload && sourceUri ? [{ uri: sourceUri, priority }] : [],
    { immediate: priority === 'high' }
  );

  // Intersection observer for lazy loading
  useEffect(() => {
    if (!lazy || isInViewport) {
      return;
    }

    const checkIntersection = () => {
      if (containerRef.current) {
        containerRef.current.measure((x, y, width, height, pageX, pageY) => {
          const isVisible =
            pageY < screenWidth + threshold && pageY + height > -threshold;
          if (isVisible) {
            setIsInViewport(true);
          }
        });
      }
    };

    // Initial check
    checkIntersection();

    // Set up periodic checking (could be optimized with real intersection observer)
    intersectionObserver.current = setInterval(checkIntersection, 500);

    return () => {
      if (intersectionObserver.current) {
        clearInterval(intersectionObserver.current);
      }
    };
  }, [lazy, isInViewport, threshold]);

  // Handle container layout changes
  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setContainerDimensions({ width, height });
  }, []);

  // Handle image loading events with performance monitoring
  const handleImageLoadStart = useCallback(() => {
    if (enablePerformanceMonitoring && sourceUri) {
      assetPerformanceMonitor.trackLoadStart(sourceUri);
    }
    onLoadStart?.();
  }, [enablePerformanceMonitoring, sourceUri, onLoadStart]);

  const handleImageLoad = useCallback(
    (event: any) => {
      setIsLoading(false);
      setHasError(false);

      if (event.source) {
        setImageDimensions({
          width: event.source.width,
          height: event.source.height,
        });
      }

      if (enablePerformanceMonitoring && sourceUri) {
        assetPerformanceMonitor.trackLoadSuccess(sourceUri);
      }

      onLoad?.();
      onLoadEnd?.();
    },
    [enablePerformanceMonitoring, sourceUri, onLoad, onLoadEnd]
  );

  const handleImageError = useCallback(
    (_error: any) => {
      setIsLoading(false);
      setHasError(true);

      if (enablePerformanceMonitoring && sourceUri) {
        assetPerformanceMonitor.trackLoadError(sourceUri);
      }

      onError?.();
      onLoadEnd?.();
    },
    [enablePerformanceMonitoring, sourceUri, onError, onLoadEnd]
  );

  // Retry loading
  const handleRetry = useCallback(() => {
    setHasError(false);
    setIsLoading(true);
  }, []);

  // Zoom functionality with smooth animations
  const handleDoublePress = useCallback(() => {
    if (!enableZoom) {
      return;
    }

    const isZoomed = lastScale.current > 1;
    const toValue = isZoomed ? 1 : 2;

    // Animate scale with spring
    scale.value = withSpring(toValue, {
      damping: 15,
      stiffness: 200,
    });
    translateX.value = withSpring(0);
    translateY.value = withSpring(0);

    lastScale.current = toValue;
    lastTranslateX.current = 0;
    lastTranslateY.current = 0;

    // Call onZoom callback on JS thread
    runOnJS(onZoom || (() => {}))(toValue);
  }, [enableZoom, scale, translateX, translateY, onZoom]);

  const resetTransform = useCallback(() => {
    scale.value = withSpring(1);
    translateX.value = withSpring(0);
    translateY.value = withSpring(0);

    lastScale.current = 1;
    lastTranslateX.current = 0;
    lastTranslateY.current = 0;
  }, [scale, translateX, translateY]);

  // Loading overlay with adaptive styling
  const renderLoadingOverlay = () => (
    <BlurView intensity={15} style={styles.overlay}>
      <GlassCard variant="lighter" depth={1} style={styles.loadingContainer}>
        <ActivityIndicator
          size="large"
          color="rgba(255, 255, 255, 0.8)"
          style={styles.loadingIndicator}
        />
        <Text style={styles.overlayText}>Loading...</Text>
      </GlassCard>
    </BlurView>
  );

  // Error overlay with retry functionality
  const renderErrorOverlay = () => (
    <BlurView intensity={20} style={styles.overlay}>
      <GlassCard variant="darker" depth={2} style={styles.errorContainer}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.overlayText}>Failed to load image</Text>
        <TouchableOpacity onPress={handleRetry} style={styles.retryButton}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </GlassCard>
    </BlurView>
  );

  // Text overlay with gradient background
  const renderOverlayText = () => {
    if (!overlayText) {
      return null;
    }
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

  // Animated transform style
  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { scale: scale.value },
        { translateX: translateX.value },
        { translateY: translateY.value },
      ] as const,
    };
  }, []);

  // Main image content
  const imageContent = (
    <Animated.View style={[styles.imageContainer, animatedStyle]}>
      {/* Show placeholder while loading or if lazy loading hasn't triggered */}
      {(isLoading || !isInViewport) && (
        <Image
          source={placeholderSource}
          style={[styles.image, { aspectRatio }, imageStyle]}
          contentFit={contentFit}
          transition={300}
        />
      )}

      {/* Main image - only render when in viewport and ready */}
      {isInViewport && !hasError && (
        <Image
          source={optimizedSource}
          style={[
            styles.image,
            { aspectRatio },
            imageStyle,
            isLoading && styles.hiddenImage,
          ]}
          contentFit={contentFit}
          onLoadStart={handleImageLoadStart}
          onLoad={handleImageLoad}
          onError={handleImageError}
          transition={500}
          priority={priority}
          cachePolicy={enableCache ? 'memory-disk' : 'none'}
        />
      )}

      {renderOverlayText()}
      {children}
    </Animated.View>
  );

  return (
    <GlassCard
      variant={variant}
      depth={depth}
      style={StyleSheet.flatten([styles.container, style])}
    >
      <View ref={containerRef} style={styles.wrapper} onLayout={handleLayout}>
        <TouchableOpacity
          onPress={enableZoom ? handleDoublePress : onPress}
          onLongPress={
            onLongPress ||
            (enableZoom || enablePan ? resetTransform : undefined)
          }
          activeOpacity={onPress || enableZoom ? 0.8 : 1}
          style={styles.touchable}
        >
          {imageContent}

          {/* Overlays */}
          {isLoading && showLoadingOverlay && renderLoadingOverlay()}
          {hasError && showErrorOverlay && renderErrorOverlay()}
        </TouchableOpacity>
      </View>
    </GlassCard>
  );
};

// Specialized optimized image components
export const OptimizedAvatar: React.FC<
  Omit<OptimizedImageProps, 'aspectRatio'> & {
    size?: number;
    initials?: string;
  }
> = ({ size = 60, initials, style, priority = 'high', ...props }) => {
  return (
    <OptimizedImage
      {...props}
      style={StyleSheet.flatten([
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
        style,
      ])}
      aspectRatio={1}
      priority={priority}
      contentFit="cover"
      enableCache={true}
      adaptiveQuality={true}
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
    </OptimizedImage>
  );
};

export const OptimizedImageGallery: React.FC<{
  images: Array<{ uri: string; id: string; caption?: string }>;
  onImagePress?: (
    image: { uri: string; id: string; caption?: string },
    index: number
  ) => void;
  columns?: number;
  spacing?: number;
  style?: ViewStyle;
  lazy?: boolean;
  priority?: 'low' | 'normal' | 'high';
}> = ({
  images,
  onImagePress,
  columns = 2,
  spacing = 8,
  style,
  lazy = true,
  priority = 'low',
}) => {
  const imageWidth = (screenWidth - spacing * (columns + 1)) / columns;

  return (
    <View style={StyleSheet.flatten([styles.gallery, { gap: spacing }, style])}>
      {images.map((image, index) => (
        <OptimizedImage
          key={image.id}
          source={{ uri: image.uri }}
          style={{
            width: imageWidth,
            height: imageWidth,
          }}
          aspectRatio={1}
          variant="lighter"
          depth={1}
          contentFit="cover"
          lazy={lazy}
          priority={index < 4 ? 'normal' : priority} // Prioritize first few images
          enableCache={true}
          adaptiveQuality={true}
          placeholder="skeleton"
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
  wrapper: {
    flex: 1,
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
  hiddenImage: {
    opacity: 0,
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
  loadingIndicator: {
    marginBottom: 8,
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

export default OptimizedImage;
