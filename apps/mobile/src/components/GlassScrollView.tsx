import React, { useRef, useState, useCallback } from 'react';
import {
  ScrollView,
  View,
  StyleSheet,
  ViewStyle,
  ScrollViewProps,
  NativeScrollEvent,
  NativeSyntheticEvent,
  RefreshControl,
  Dimensions,
  LayoutChangeEvent,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { GlassVariant } from './GlassCard';

export interface GlassScrollViewProps
  extends Omit<ScrollViewProps, 'refreshControl'> {
  children: React.ReactNode;
  variant?: GlassVariant;
  style?: ViewStyle;
  contentContainerStyle?: ViewStyle;
  fadeEdges?: boolean;
  fadeHeight?: number;
  showScrollIndicator?: boolean;
  scrollIndicatorStyle?: ViewStyle;
  snapToPoints?: number[];
  onSnapToPoint?: (index: number) => void;
  pullToRefresh?: boolean;
  onRefresh?: () => void;
  refreshing?: boolean;
  glassRefreshControl?: boolean;
  scrollPosition?: 'top' | 'middle' | 'bottom';
  onScrollPositionChange?: (position: 'top' | 'middle' | 'bottom') => void;
}

const GlassScrollView: React.FC<GlassScrollViewProps> = ({
  children,
  variant = 'default',
  style,
  contentContainerStyle,
  fadeEdges = true,
  fadeHeight = 20,
  showScrollIndicator = false,
  scrollIndicatorStyle,
  snapToPoints,
  onSnapToPoint,
  pullToRefresh = false,
  onRefresh,
  refreshing = false,
  glassRefreshControl = true,
  scrollPosition,
  onScrollPositionChange,
  onScroll: customOnScroll,
  ...scrollViewProps
}) => {
  const scrollViewRef = useRef<ScrollView>(null);
  const [currentScrollY, setCurrentScrollY] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const [scrollViewHeight, setScrollViewHeight] = useState(0);
  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
  
  // Throttling for state updates to prevent excessive re-renders
  const lastScrollUpdateTime = useRef(0);
  const SCROLL_UPDATE_THROTTLE = 32; // 32ms = ~30fps to prevent infinite loops

  const getFadeColors = () => {
    const colors = {
      default: ['rgba(255, 255, 255, 0.3)', 'transparent'],
      darker: ['rgba(0, 0, 0, 0.4)', 'transparent'],
      lighter: ['rgba(255, 255, 255, 0.5)', 'transparent'],
      subtle: ['rgba(255, 255, 255, 0.2)', 'transparent'],
      primary: ['rgba(59, 130, 246, 0.6)', 'transparent'],
    };
    return colors[variant];
  };

  const getScrollPosition = useCallback((): 'top' | 'middle' | 'bottom' => {
    if (currentScrollY <= 10) return 'top';
    if (currentScrollY >= contentHeight - scrollViewHeight - 10)
      return 'bottom';
    return 'middle';
  }, [currentScrollY, contentHeight, scrollViewHeight]);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { y } = event.nativeEvent.contentOffset;
      const currentTime = Date.now();
      
      // Throttle state updates to prevent infinite loops
      if (currentTime - lastScrollUpdateTime.current >= SCROLL_UPDATE_THROTTLE) {
        setCurrentScrollY(y);
        lastScrollUpdateTime.current = currentTime;
      }

      // Clear previous timeout
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }

      // Set new timeout to detect scroll end
      scrollTimeoutRef.current = setTimeout(() => {
        // Handle snap to points
        if (snapToPoints && snapToPoints.length > 0) {
          const closestPointIndex = snapToPoints.reduce(
            (prevIndex, curr, index) => {
              const prevPoint = snapToPoints[prevIndex];
              if (prevPoint === undefined) return index;
              const prevDistance = Math.abs(prevPoint - y);
              const currDistance = Math.abs(curr - y);
              return currDistance < prevDistance ? index : prevIndex;
            },
            0
          );

          const targetY = snapToPoints[closestPointIndex];
          if (targetY !== undefined && Math.abs(y - targetY) > 5) {
            scrollViewRef.current?.scrollTo({ y: targetY, animated: true });
            onSnapToPoint?.(closestPointIndex);
          }
        }
      }, 150);

      // Handle scroll position change (throttled)
      if (onScrollPositionChange && currentTime - lastScrollUpdateTime.current < SCROLL_UPDATE_THROTTLE) {
        const newPosition = getScrollPosition();
        if (newPosition !== scrollPosition) {
          onScrollPositionChange(newPosition);
        }
      }

      // Call custom onScroll handler
      customOnScroll?.(event);
    },
    [
      snapToPoints,
      onSnapToPoint,
      onScrollPositionChange,
      scrollPosition,
      getScrollPosition,
      customOnScroll,
      SCROLL_UPDATE_THROTTLE,
    ]
  );

  const handleContentSizeChange = useCallback(
    (contentWidth: number, contentHeight: number) => {
      setContentHeight(contentHeight);
    },
    []
  );

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    const { height } = event.nativeEvent.layout;
    setScrollViewHeight(height);
  }, []);

  const renderScrollIndicator = () => {
    if (!showScrollIndicator || contentHeight <= scrollViewHeight) return null;

    const indicatorHeight = Math.max(
      20,
      (scrollViewHeight / contentHeight) * scrollViewHeight
    );
    const indicatorPosition =
      (currentScrollY / (contentHeight - scrollViewHeight)) *
      (scrollViewHeight - indicatorHeight);

    return (
      <View style={[styles.scrollIndicatorTrack, scrollIndicatorStyle]}>
        <View
          style={[
            styles.scrollIndicatorThumb,
            {
              height: indicatorHeight,
              transform: [{ translateY: indicatorPosition }],
              backgroundColor: getFadeColors()[0],
            },
          ]}
        />
      </View>
    );
  };

  const renderFadeEdges = () => {
    if (!fadeEdges) return null;

    const [startColor, endColor] = getFadeColors();
    const showTopFade = currentScrollY > 0;
    const showBottomFade = currentScrollY < contentHeight - scrollViewHeight;

    return (
      <>
        {showTopFade && (
          <LinearGradient
            colors={[startColor, endColor]}
            style={[styles.topFade, { height: fadeHeight }]}
            pointerEvents="none"
          />
        )}
        {showBottomFade && (
          <LinearGradient
            colors={[endColor, startColor]}
            style={[styles.bottomFade, { height: fadeHeight }]}
            pointerEvents="none"
          />
        )}
      </>
    );
  };

  const renderRefreshControl = () => {
    if (!pullToRefresh || !onRefresh) return undefined;

    if (glassRefreshControl) {
      return (
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor="rgba(255, 255, 255, 0.8)"
          colors={['rgba(255, 255, 255, 0.8)']}
          progressBackgroundColor="rgba(255, 255, 255, 0.1)"
        />
      );
    }

    return <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />;
  };

  return (
    <View style={[styles.container, style]} onLayout={handleLayout}>
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={contentContainerStyle}
        onScroll={handleScroll}
        onContentSizeChange={handleContentSizeChange}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        refreshControl={renderRefreshControl()}
        {...scrollViewProps}
      >
        {children}
      </ScrollView>
      {renderFadeEdges()}
      {renderScrollIndicator()}
    </View>
  );
};

// Specialized scroll view components
export const GlassHorizontalScrollView: React.FC<
  Omit<GlassScrollViewProps, 'horizontal'>
> = props => <GlassScrollView horizontal={true} {...props} />;

export const GlassSnapScrollView: React.FC<
  GlassScrollViewProps & {
    itemHeight: number;
    visibleItems?: number;
  }
> = ({ itemHeight, visibleItems = 3, children, ...props }) => {
  const childrenArray = React.Children.toArray(children);
  const snapPoints = childrenArray.map((_, index) => index * itemHeight);

  return (
    <GlassScrollView
      snapToPoints={snapPoints}
      snapToAlignment="start"
      style={{ height: itemHeight * visibleItems }}
      {...props}
    >
      {children}
    </GlassScrollView>
  );
};

export const GlassInfiniteScrollView: React.FC<
  GlassScrollViewProps & {
    onEndReached?: () => void;
    onEndReachedThreshold?: number;
    loading?: boolean;
    renderLoader?: () => React.ReactNode;
  }
> = ({
  onEndReached,
  onEndReachedThreshold = 0.8,
  loading = false,
  renderLoader,
  children,
  ...props
}) => {
  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { layoutMeasurement, contentOffset, contentSize } =
        event.nativeEvent;
      const paddingToBottom = 20;
      const threshold = contentSize.height * (1 - onEndReachedThreshold);

      if (
        layoutMeasurement.height + contentOffset.y >=
        threshold - paddingToBottom
      ) {
        onEndReached?.();
      }

      props.onScroll?.(event);
    },
    [onEndReached, onEndReachedThreshold, props]
  );

  return (
    <GlassScrollView {...props} onScroll={handleScroll}>
      {children}
      {loading && renderLoader && renderLoader()}
    </GlassScrollView>
  );
};

export const GlassPagedScrollView: React.FC<
  GlassScrollViewProps & {
    pageWidth?: number;
    onPageChange?: (page: number) => void;
  }
> = ({
  pageWidth = Dimensions.get('window').width,
  onPageChange,
  children,
  ...props
}) => {
  const childrenArray = React.Children.toArray(children);
  const snapPoints = childrenArray.map((_, index) => index * pageWidth);

  const handleSnapToPoint = useCallback(
    (index: number) => {
      onPageChange?.(index);
    },
    [onPageChange]
  );

  return (
    <GlassScrollView
      horizontal={true}
      pagingEnabled={true}
      snapToPoints={snapPoints}
      snapToAlignment="start"
      onSnapToPoint={handleSnapToPoint}
      showsHorizontalScrollIndicator={false}
      {...props}
    >
      {children}
    </GlassScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },
  topFade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
  },
  bottomFade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 1,
  },
  scrollIndicatorTrack: {
    position: 'absolute',
    right: 2,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 2,
  },
  scrollIndicatorThumb: {
    width: 4,
    borderRadius: 2,
    position: 'absolute',
  },
});

export default GlassScrollView;
