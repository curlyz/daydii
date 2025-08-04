import React, { useState, useCallback, useRef } from 'react';
import {
  FlatList,
  RefreshControl,
  View,
  StyleSheet,
  ListRenderItem,
  ViewStyle,
} from 'react-native';
import GlassCard, { GlassVariant, GlassDepth } from '../layout/Card';

export type GlassListVariant = GlassVariant;
export type GlassListSize = 'sm' | 'md' | 'lg';

export interface GlassListProps<T> {
  data: T[];
  renderItem: ListRenderItem<T>;
  keyExtractor?: (item: T, index: number) => string;
  variant?: GlassListVariant;
  depth?: GlassDepth;
  size?: GlassListSize;
  showSeparators?: boolean;
  separatorIndent?: number;
  style?: ViewStyle;
  contentContainerStyle?: ViewStyle;

  // Pull to refresh
  onRefresh?: () => void | Promise<void>;
  refreshing?: boolean;
  refreshTintColor?: string;

  // Infinite scroll
  onEndReached?: () => void;
  onEndReachedThreshold?: number;
  loadingMore?: boolean;

  // Performance
  removeClippedSubviews?: boolean;
  maxToRenderPerBatch?: number;
  windowSize?: number;
  initialNumToRender?: number;

  // Accessibility
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

export interface GlassListSeparatorProps {
  indent?: number;
  variant?: GlassListVariant;
}

const SizeStyles = {
  sm: {
    minHeight: 40,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  md: {
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  lg: {
    minHeight: 72,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
};

export const GlassListSeparator: React.FC<GlassListSeparatorProps> = ({
  indent = 0,
  variant = 'default',
}) => {
  const getSeparatorColor = () => {
    switch (variant) {
      case 'darker':
        return 'rgba(255, 255, 255, 0.05)';
      case 'lighter':
        return 'rgba(255, 255, 255, 0.15)';
      case 'primary':
        return 'rgba(96, 165, 250, 0.2)';
      default:
        return 'rgba(255, 255, 255, 0.1)';
    }
  };

  return (
    <View
      style={[
        styles.separator,
        {
          marginLeft: indent,
          backgroundColor: getSeparatorColor(),
        },
      ]}
    />
  );
};

function GlassList<T>({
  data,
  renderItem,
  keyExtractor,
  variant = 'default',
  depth = 2,
  size = 'md',
  showSeparators = true,
  separatorIndent = 16,
  style,
  contentContainerStyle,
  onRefresh,
  refreshing = false,
  refreshTintColor,
  onEndReached,
  onEndReachedThreshold = 0.1,
  loadingMore = false,
  removeClippedSubviews = true,
  maxToRenderPerBatch = 10,
  windowSize = 10,
  initialNumToRender = 10,
  accessibilityLabel,
  accessibilityHint,
}: GlassListProps<T>) {
  const [isRefreshing, setIsRefreshing] = useState(refreshing);
  const flatListRef = useRef<FlatList<T>>(null);

  const handleRefresh = useCallback(async () => {
    if (onRefresh) {
      setIsRefreshing(true);
      try {
        await Promise.resolve(onRefresh());
      } finally {
        setIsRefreshing(false);
      }
    }
  }, [onRefresh]);

  const handleEndReached = useCallback(() => {
    if (onEndReached && !loadingMore) {
      onEndReached();
    }
  }, [onEndReached, loadingMore]);

  const ItemSeparatorComponent = useCallback(
    () =>
      showSeparators ? (
        <GlassListSeparator indent={separatorIndent} variant={variant} />
      ) : null,
    [showSeparators, separatorIndent, variant]
  );

  const refreshControl = onRefresh ? (
    <RefreshControl
      refreshing={isRefreshing}
      onRefresh={handleRefresh}
      tintColor={refreshTintColor || 'rgba(255, 255, 255, 0.8)'}
      titleColor="rgba(255, 255, 255, 0.8)"
      colors={['rgba(255, 255, 255, 0.8)']}
      progressBackgroundColor="rgba(255, 255, 255, 0.1)"
    />
  ) : undefined;

  const sizeStyle = SizeStyles[size];

  return (
    <GlassCard
      variant={variant}
      depth={depth}
      style={StyleSheet.flatten([styles.container, sizeStyle, style])}
    >
      <FlatList
        ref={flatListRef}
        data={data}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ItemSeparatorComponent={ItemSeparatorComponent}
        refreshControl={refreshControl}
        onEndReached={handleEndReached}
        onEndReachedThreshold={onEndReachedThreshold}
        removeClippedSubviews={removeClippedSubviews}
        maxToRenderPerBatch={maxToRenderPerBatch}
        windowSize={windowSize}
        initialNumToRender={initialNumToRender}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.contentContainer, contentContainerStyle]}
        style={styles.flatList}
        scrollIndicatorInsets={{ right: 1 }}
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        accessibilityRole="list"
      />
    </GlassCard>
  );
}

// Horizontal variant for card-based lists
export function GlassHorizontalList<T>({
  data,
  renderItem,
  keyExtractor,
  variant = 'default',
  depth = 2,
  style,
  contentContainerStyle,
  onRefresh,
  refreshing = false,
  itemWidth = 280,
  itemSpacing = 16,
  ...otherProps
}: GlassListProps<T> & {
  itemWidth?: number;
  itemSpacing?: number;
}) {
  const refreshControl = onRefresh ? (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      tintColor="rgba(255, 255, 255, 0.8)"
      titleColor="rgba(255, 255, 255, 0.8)"
      colors={['rgba(255, 255, 255, 0.8)']}
      progressBackgroundColor="rgba(255, 255, 255, 0.1)"
    />
  ) : undefined;

  return (
    <GlassCard
      variant={variant}
      depth={depth}
      style={StyleSheet.flatten([styles.horizontalContainer, style])}
    >
      <FlatList
        data={data}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        horizontal
        showsHorizontalScrollIndicator={false}
        refreshControl={refreshControl}
        contentContainerStyle={[
          styles.horizontalContentContainer,
          { paddingHorizontal: itemSpacing },
          contentContainerStyle,
        ]}
        ItemSeparatorComponent={() => (
          <View style={[styles.horizontalSeparator, { width: itemSpacing }]} />
        )}
        snapToInterval={itemWidth + itemSpacing}
        decelerationRate="fast"
        removeClippedSubviews={true}
        maxToRenderPerBatch={5}
        windowSize={5}
        initialNumToRender={3}
        {...otherProps}
      />
    </GlassCard>
  );
}

// Grid variant for grid-based layouts
export function GlassGridList<T>({
  data,
  renderItem,
  keyExtractor,
  variant = 'default',
  depth = 2,
  numColumns = 2,
  itemSpacing = 12,
  style,
  contentContainerStyle,
  ...otherProps
}: GlassListProps<T> & {
  numColumns?: number;
  itemSpacing?: number;
}) {
  const renderGridItem: ListRenderItem<T> = ({ item, index }) => {
    const isLastInRow = (index + 1) % numColumns === 0;
    const isLastRow = index >= data.length - (data.length % numColumns);

    return (
      <View
        style={[
          styles.gridItem,
          {
            flex: 1 / numColumns,
          },
          !isLastInRow && { marginRight: itemSpacing },
          !isLastRow && { marginBottom: itemSpacing },
        ]}
      >
        {renderItem({
          item,
          index,
          separators: {
            highlight: () => {
              // Separator highlight not implemented
            },
            unhighlight: () => {
              // Separator unhighlight not implemented
            },
            updateProps: () => {
              // Separator props update not implemented
            },
          },
        })}
      </View>
    );
  };

  return (
    <GlassCard
      variant={variant}
      depth={depth}
      style={StyleSheet.flatten([styles.container, style])}
    >
      <FlatList
        data={data}
        renderItem={renderGridItem}
        keyExtractor={keyExtractor}
        numColumns={numColumns}
        key={numColumns} // Force re-render when numColumns changes
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.gridContentContainer,
          { padding: itemSpacing },
          contentContainerStyle,
        ]}
        columnWrapperStyle={numColumns > 1 ? styles.gridRow : undefined}
        {...otherProps}
      />
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  contentContainer: {
    flexGrow: 1,
  },
  flatList: {
    flex: 1,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  horizontalContainer: {
    height: 200,
    overflow: 'hidden',
  },
  horizontalContentContainer: {
    alignItems: 'center',
  },
  horizontalSeparator: {
    // Dynamic width will be set inline
  },
  gridContentContainer: {
    flexGrow: 1,
  },
  gridRow: {
    justifyContent: 'space-between',
  },
  gridItem: {
    flexDirection: 'column',
  },
});

export default GlassList;
