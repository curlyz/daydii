import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { GlassVariant, GlassDepth } from '../layout/Card';

export interface GlassStackProps {
  children: React.ReactNode;
  direction?: 'column' | 'row';
  spacing?: number | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
  variant?: GlassVariant;
  depth?: GlassDepth;
  style?: ViewStyle;
  alignItems?: 'flex-start' | 'center' | 'flex-end' | 'stretch' | 'baseline';
  justifyContent?:
    | 'flex-start'
    | 'center'
    | 'flex-end'
    | 'space-between'
    | 'space-around'
    | 'space-evenly';
  wrap?: boolean;
  reversed?: boolean;
  divider?: React.ReactNode;
  distribution?: 'equal' | 'content'; // equal makes all children same size
}

const GlassStack: React.FC<GlassStackProps> = ({
  children,
  direction = 'column',
  spacing = 16,
  variant = 'default',
  style,
  alignItems = 'stretch',
  justifyContent = 'flex-start',
  wrap = false,
  reversed = false,
  divider,
  distribution = 'content',
}) => {
  // Convert spacing to numeric value
  const getSpacingValue = (): number => {
    if (typeof spacing === 'number') {
      return spacing;
    }

    const spacingMap = {
      xs: 4,
      sm: 8,
      md: 16,
      lg: 24,
      xl: 32,
      xxl: 48,
    };

    return spacingMap[spacing] || 16;
  };

  const getGlassSpacingStyles = () => {
    const spacingStyles = {
      backgroundColor: 'rgba(255, 255, 255, 0.02)',
      borderRadius: 1,
    };

    if (variant === 'darker') {
      spacingStyles.backgroundColor = 'rgba(0, 0, 0, 0.05)';
    } else if (variant === 'lighter') {
      spacingStyles.backgroundColor = 'rgba(255, 255, 255, 0.05)';
    } else if (variant === 'primary') {
      spacingStyles.backgroundColor = 'rgba(59, 130, 246, 0.1)';
    } else if (variant === 'prominent') {
      spacingStyles.backgroundColor = 'rgba(255, 255, 255, 0.08)';
    }

    return spacingStyles;
  };

  const childrenArray = React.Children.toArray(children);
  const processedChildren = reversed ? childrenArray.reverse() : childrenArray;
  const spacingValue = getSpacingValue();

  const renderSpacer = (key: string) => (
    <View
      key={key}
      style={[
        direction === 'column'
          ? styles.verticalSpacer
          : styles.horizontalSpacer,
        {
          [direction === 'column' ? 'height' : 'width']: spacingValue,
        },
        getGlassSpacingStyles(),
      ]}
    />
  );

  const renderDivider = (key: string) => (
    <View key={key} style={styles.dividerContainer}>
      {divider}
    </View>
  );

  return (
    <View
      style={[
        styles.container,
        {
          flexDirection: direction,
          alignItems,
          justifyContent,
        },
        wrap ? styles.flexWrap : styles.flexNoWrap,
        style,
      ]}
    >
      {processedChildren.map((child, index) => (
        <React.Fragment key={index}>
          <View
            style={[
              distribution === 'equal' && styles.equalDistribution,
              direction === 'row' && wrap && styles.wrapItem,
            ]}
          >
            {child}
          </View>
          {index < processedChildren.length - 1 && (
            <>
              {divider
                ? renderDivider(`divider-${index}`)
                : renderSpacer(`spacer-${index}`)}
            </>
          )}
        </React.Fragment>
      ))}
    </View>
  );
};

// Specialized stack components
export const GlassVStack: React.FC<
  Omit<GlassStackProps, 'direction'>
> = props => <GlassStack direction="column" {...props} />;

export const GlassHStack: React.FC<
  Omit<GlassStackProps, 'direction'>
> = props => <GlassStack direction="row" {...props} />;

export const GlassWrapStack: React.FC<
  Omit<GlassStackProps, 'wrap'>
> = props => <GlassStack wrap={true} {...props} />;

export const GlassCenter: React.FC<{
  children: React.ReactNode;
  style?: ViewStyle;
}> = ({ children, style }) => (
  <GlassStack
    alignItems="center"
    justifyContent="center"
    style={StyleSheet.flatten([styles.flex1, style])}
  >
    {children}
  </GlassStack>
);

export const GlassSpaceBetween: React.FC<{
  children: React.ReactNode;
  direction?: 'column' | 'row';
  style?: ViewStyle;
}> = ({ children, direction = 'row', style }) => (
  <GlassStack
    direction={direction}
    justifyContent="space-between"
    alignItems="center"
    style={style}
  >
    {children}
  </GlassStack>
);

export const GlassFlexRow: React.FC<{
  children: React.ReactNode;
  gap?: number;
  alignItems?: GlassStackProps['alignItems'];
  justifyContent?: GlassStackProps['justifyContent'];
  style?: ViewStyle;
}> = ({
  children,
  gap = 12,
  alignItems = 'center',
  justifyContent = 'flex-start',
  style,
}) => (
  <GlassStack
    direction="row"
    spacing={gap}
    alignItems={alignItems}
    justifyContent={justifyContent}
    style={style}
  >
    {children}
  </GlassStack>
);

export const GlassFlexColumn: React.FC<{
  children: React.ReactNode;
  gap?: number;
  alignItems?: GlassStackProps['alignItems'];
  justifyContent?: GlassStackProps['justifyContent'];
  style?: ViewStyle;
}> = ({
  children,
  gap = 16,
  alignItems = 'stretch',
  justifyContent = 'flex-start',
  style,
}) => (
  <GlassStack
    direction="column"
    spacing={gap}
    alignItems={alignItems}
    justifyContent={justifyContent}
    style={style}
  >
    {children}
  </GlassStack>
);

// Responsive stack that changes direction based on screen size
export const GlassResponsiveStack: React.FC<
  GlassStackProps & {
    breakpoint?: number; // screen width to switch from column to row
  }
> = ({ breakpoint = 600, ...props }) => {
  const [screenWidth, setScreenWidth] = React.useState(0);

  const onLayout = (event: { nativeEvent: { layout: { width: number } } }) => {
    const { width } = event.nativeEvent.layout;
    setScreenWidth(width);
  };

  return (
    <View onLayout={onLayout} style={styles.flex1}>
      <GlassStack
        {...props}
        direction={screenWidth > breakpoint ? 'row' : 'column'}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    // Base container styles
  },
  verticalSpacer: {
    alignSelf: 'stretch',
    opacity: 0.6,
  },
  horizontalSpacer: {
    alignSelf: 'stretch',
    opacity: 0.6,
  },
  dividerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  equalDistribution: {
    flex: 1,
  },
  wrapItem: {
    marginBottom: 8, // Add some margin for wrapped items
  },
  flexWrap: {
    flexWrap: 'wrap',
  },
  flexNoWrap: {
    flexWrap: 'nowrap',
  },
  flex1: {
    flex: 1,
  },
});

export default GlassStack;
