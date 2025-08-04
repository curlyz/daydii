import React from 'react';
import { View, StyleSheet, ViewStyle, Dimensions } from 'react-native';
import { GlassVariant, GlassDepth } from '../layout/Card';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export interface GlassGridProps {
  children: React.ReactNode;
  columns?: number | 'auto';
  gap?: number;
  variant?: GlassVariant;
  depth?: GlassDepth;
  style?: ViewStyle;
  responsive?: {
    small?: number; // columns for small screens (< 400px)
    medium?: number; // columns for medium screens (400-800px)
    large?: number; // columns for large screens (> 800px)
  };
  alignItems?: 'flex-start' | 'center' | 'flex-end' | 'stretch';
  justifyContent?:
    | 'flex-start'
    | 'center'
    | 'flex-end'
    | 'space-between'
    | 'space-around'
    | 'space-evenly';
}

const GlassGrid: React.FC<GlassGridProps> = ({
  children,
  columns = 2,
  gap = 16,
  variant = 'default',
  // depth = 1, // Removed unused parameter
  style,
  responsive,
  alignItems = 'stretch',
  justifyContent = 'flex-start',
}) => {
  const getResponsiveColumns = (): number => {
    if (typeof columns === 'number') {
      return columns;
    }
    if (columns === 'auto') {
      return Math.floor(SCREEN_WIDTH / 200);
    } // Auto-fit with min 200px width

    if (responsive) {
      if (SCREEN_WIDTH < 400 && responsive.small) {
        return responsive.small;
      }
      if (SCREEN_WIDTH >= 400 && SCREEN_WIDTH <= 800 && responsive.medium) {
        return responsive.medium;
      }
      if (SCREEN_WIDTH > 800 && responsive.large) {
        return responsive.large;
      }
    }

    return 2; // fallback
  };

  const getGlassGapStyles = () => {
    const gapStyles = {
      backgroundColor: 'rgba(255, 255, 255, 0.02)',
    };

    if (variant === 'darker') {
      gapStyles.backgroundColor = 'rgba(0, 0, 0, 0.05)';
    } else if (variant === 'lighter') {
      gapStyles.backgroundColor = 'rgba(255, 255, 255, 0.05)';
    } else if (variant === 'primary') {
      gapStyles.backgroundColor = 'rgba(59, 130, 246, 0.1)';
    }

    return gapStyles;
  };

  const actualColumns = getResponsiveColumns();
  const childrenArray = React.Children.toArray(children);

  // Create rows of items
  const rows = [];
  for (let i = 0; i < childrenArray.length; i += actualColumns) {
    rows.push(childrenArray.slice(i, i + actualColumns));
  }

  const renderGapSeparator = (isVertical: boolean, key: string) => (
    <View
      key={key}
      style={[
        isVertical ? styles.verticalGap : styles.horizontalGap,
        { [isVertical ? 'height' : 'width']: gap },
        getGlassGapStyles(),
      ]}
    />
  );

  return (
    <View style={[styles.container, { alignItems, justifyContent }, style]}>
      {rows.map((row, rowIndex) => (
        <View key={rowIndex}>
          <View style={[styles.row, { justifyContent }]}>
            {row.map((child, colIndex) => (
              <View key={colIndex}>
                <View
                  style={[
                    styles.gridItem,
                    alignItems === 'stretch'
                      ? styles.stretchItem
                      : styles.contentItem,
                    alignItems === 'stretch' && {
                      maxWidth: `${100 / actualColumns}%`,
                    },
                  ]}
                >
                  {child}
                </View>
                {colIndex < row.length - 1 &&
                  renderGapSeparator(false, `h-gap-${rowIndex}-${colIndex}`)}
              </View>
            ))}
          </View>
          {rowIndex < rows.length - 1 &&
            renderGapSeparator(true, `v-gap-${rowIndex}`)}
        </View>
      ))}
    </View>
  );
};

GlassGrid.displayName = 'GlassGrid';

// Specialized grid components
export const GlassImageGrid: React.FC<
  Omit<GlassGridProps, 'children'> & {
    images: { uri: string; aspectRatio?: number }[];
    // onImagePress?: (index: number) => void; // Removed unused prop
  }
> = ({ images, ...gridProps }) => {
  return (
    <GlassGrid {...gridProps}>
      {images.map((image, index) => (
        <View
          key={index}
          style={[
            styles.imageContainer,
            { aspectRatio: image.aspectRatio || 1 },
          ]}
        >
          {/* Image component would go here */}
        </View>
      ))}
    </GlassGrid>
  );
};

export const GlassStaggeredGrid: React.FC<GlassGridProps> = ({
  children,
  ...props
}) => {
  const childrenArray = React.Children.toArray(children);
  const leftColumn = childrenArray.filter((_, index) => index % 2 === 0);
  const rightColumn = childrenArray.filter((_, index) => index % 2 === 1);

  return (
    <View style={styles.staggeredContainer}>
      <View style={styles.staggeredColumn}>
        <GlassGrid columns={1} {...props}>
          {leftColumn}
        </GlassGrid>
      </View>
      <View style={styles.staggeredColumn}>
        <GlassGrid columns={1} {...props}>
          {rightColumn}
        </GlassGrid>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'column',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  gridItem: {
    minWidth: 0, // Prevents overflow
  },
  horizontalGap: {
    alignSelf: 'stretch',
    borderRadius: 1,
    opacity: 0.6,
  },
  verticalGap: {
    alignSelf: 'stretch',
    borderRadius: 1,
    opacity: 0.6,
  },
  imageContainer: {
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  staggeredContainer: {
    flexDirection: 'row',
    flex: 1,
  },
  staggeredColumn: {
    flex: 1,
    marginHorizontal: 4,
  },
  stretchItem: {
    flex: 1,
  },
  contentItem: {
    flex: 0,
  },
});

export default GlassGrid;
