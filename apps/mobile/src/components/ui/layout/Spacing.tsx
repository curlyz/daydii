import React from 'react';
import { View, ViewStyle, StyleSheet } from 'react-native';
import { GlassVariant } from '../forms/FormTypes';

// Consistent spacing scale: 4, 8, 16, 24, 32, 48pt
export type SpacingSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl' | number;

export interface GlassSpacingProps {
  children?: React.ReactNode;
  size?: SpacingSize;
  variant?: GlassVariant;
  style?: ViewStyle;
  horizontal?: boolean;
  vertical?: boolean;
  debug?: boolean; // Shows spacing area for development
}

const SPACING_SCALE = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

const GlassSpacing: React.FC<GlassSpacingProps> = ({
  children,
  size = 'md',
  variant = 'default' as GlassVariant,
  style,
  horizontal = false,
  vertical = true,
  debug = false,
}) => {
  const getSpacingValue = (): number => {
    if (typeof size === 'number') {
      return size;
    }
    return SPACING_SCALE[size];
  };

  const getDebugStyles = () => {
    if (!debug) {
      return {};
    }

    const debugColors = {
      default: 'rgba(255, 0, 0, 0.1)',
      darker: 'rgba(0, 255, 0, 0.1)',
      lighter: 'rgba(0, 0, 255, 0.1)',
      subtle: 'rgba(128, 128, 128, 0.1)',
      primary: 'rgba(255, 255, 0, 0.1)',
      prominent: 'rgba(255, 255, 0, 0.1)',
    };

    return {
      backgroundColor: debugColors[variant],
      borderWidth: 1,
      borderColor: debugColors[variant].replace('0.1', '0.3'),
      borderStyle: 'dashed' as const,
    };
  };

  const spacingValue = getSpacingValue();

  // If children are provided, this acts as a spacing container
  // Otherwise, it acts as a spacer element
  if (children) {
    return (
      <View
        style={[
          {
            paddingTop: vertical ? spacingValue : undefined,
            paddingBottom: vertical ? spacingValue : undefined,
            paddingLeft: horizontal ? spacingValue : undefined,
            paddingRight: horizontal ? spacingValue : undefined,
          },
          getDebugStyles(),
          style,
        ]}
      >
        {children}
      </View>
    );
  }

  return (
    <View
      style={[
        {
          width: horizontal ? spacingValue : undefined,
          height: vertical ? spacingValue : undefined,
        },
        getDebugStyles(),
        style,
      ]}
    />
  );
};

// Utility components for common spacing patterns
export const GlassMargin: React.FC<{
  children: React.ReactNode;
  size?: SpacingSize;
  top?: SpacingSize;
  bottom?: SpacingSize;
  left?: SpacingSize;
  right?: SpacingSize;
  horizontal?: SpacingSize;
  vertical?: SpacingSize;
  style?: ViewStyle;
}> = ({
  children,
  size,
  top,
  bottom,
  left,
  right,
  horizontal,
  vertical,
  style,
}) => {
  const getMarginValue = (value?: SpacingSize): number => {
    if (value === undefined) {
      return 0;
    }
    if (typeof value === 'number') {
      return value;
    }
    return SPACING_SCALE[value];
  };

  const marginStyle: ViewStyle = {};

  if (size !== undefined) {
    const value = getMarginValue(size);
    marginStyle.margin = value;
  } else {
    if (top !== undefined) {
      marginStyle.marginTop = getMarginValue(top);
    }
    if (bottom !== undefined) {
      marginStyle.marginBottom = getMarginValue(bottom);
    }
    if (left !== undefined) {
      marginStyle.marginLeft = getMarginValue(left);
    }
    if (right !== undefined) {
      marginStyle.marginRight = getMarginValue(right);
    }
    if (horizontal !== undefined) {
      marginStyle.marginHorizontal = getMarginValue(horizontal);
    }
    if (vertical !== undefined) {
      marginStyle.marginVertical = getMarginValue(vertical);
    }
  }

  return <View style={[marginStyle, style]}>{children}</View>;
};

export const GlassPadding: React.FC<{
  children: React.ReactNode;
  size?: SpacingSize;
  top?: SpacingSize;
  bottom?: SpacingSize;
  left?: SpacingSize;
  right?: SpacingSize;
  horizontal?: SpacingSize;
  vertical?: SpacingSize;
  style?: ViewStyle;
}> = ({
  children,
  size,
  top,
  bottom,
  left,
  right,
  horizontal,
  vertical,
  style,
}) => {
  const getPaddingValue = (value?: SpacingSize): number => {
    if (value === undefined) {
      return 0;
    }
    if (typeof value === 'number') {
      return value;
    }
    return SPACING_SCALE[value];
  };

  const paddingStyle: ViewStyle = {};

  if (size !== undefined) {
    const value = getPaddingValue(size);
    paddingStyle.padding = value;
  } else {
    if (top !== undefined) {
      paddingStyle.paddingTop = getPaddingValue(top);
    }
    if (bottom !== undefined) {
      paddingStyle.paddingBottom = getPaddingValue(bottom);
    }
    if (left !== undefined) {
      paddingStyle.paddingLeft = getPaddingValue(left);
    }
    if (right !== undefined) {
      paddingStyle.paddingRight = getPaddingValue(right);
    }
    if (horizontal !== undefined) {
      paddingStyle.paddingHorizontal = getPaddingValue(horizontal);
    }
    if (vertical !== undefined) {
      paddingStyle.paddingVertical = getPaddingValue(vertical);
    }
  }

  return <View style={[paddingStyle, style]}>{children}</View>;
};

// Specialized spacing components
export const GlassInset: React.FC<{
  children: React.ReactNode;
  size?: SpacingSize;
  style?: ViewStyle;
}> = ({ children, size = 'md', style }) => (
  <GlassPadding size={size} style={style}>
    {children}
  </GlassPadding>
);

export const GlassGutter: React.FC<{
  children: React.ReactNode;
  size?: SpacingSize;
  style?: ViewStyle;
}> = ({ children, size = 'md', style }) => (
  <GlassMargin horizontal={size} style={style}>
    {children}
  </GlassMargin>
);

export const GlassSection: React.FC<{
  children: React.ReactNode;
  spacing?: SpacingSize;
  style?: ViewStyle;
}> = ({ children, spacing = 'lg', style }) => (
  <GlassMargin vertical={spacing} style={style}>
    {children}
  </GlassMargin>
);

// Container with consistent internal spacing
export const GlassContainer: React.FC<{
  children: React.ReactNode;
  size?: SpacingSize;
  variant?: GlassVariant;
  style?: ViewStyle;
}> = ({
  children,
  size = 'md',
  variant = 'default' as GlassVariant,
  style,
}) => {
  const containerStyles = {
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderRadius: 12,
  };

  if (variant === 'darker') {
    containerStyles.backgroundColor = 'rgba(0, 0, 0, 0.05)';
  } else if (variant === 'lighter') {
    containerStyles.backgroundColor = 'rgba(255, 255, 255, 0.05)';
  } else if (variant === 'primary') {
    containerStyles.backgroundColor = 'rgba(59, 130, 246, 0.1)';
  }

  return (
    <View style={[containerStyles, style]}>
      <GlassPadding size={size}>{children}</GlassPadding>
    </View>
  );
};

// Safe area spacing components
export const GlassSafeTop: React.FC<{
  size?: SpacingSize;
  style?: ViewStyle;
}> = ({ size = 'lg', style }) => (
  <GlassSpacing size={size} vertical={true} horizontal={false} style={style} />
);

export const GlassSafeBottom: React.FC<{
  size?: SpacingSize;
  style?: ViewStyle;
}> = ({ size = 'lg', style }) => (
  <GlassSpacing size={size} vertical={true} horizontal={false} style={style} />
);

// Responsive spacing that adapts to screen size
export const GlassResponsiveSpacing: React.FC<{
  small?: SpacingSize;
  medium?: SpacingSize;
  large?: SpacingSize;
  breakpoints?: { small: number; medium: number };
  style?: ViewStyle;
}> = ({
  small = 'sm' as SpacingSize,
  medium = 'md' as SpacingSize,
  large = 'lg' as SpacingSize,
  breakpoints = { small: 400, medium: 800 },
  style,
}) => {
  const [screenWidth, setScreenWidth] = React.useState(0);

  const onLayout = (event: { nativeEvent: { layout: { width: number } } }) => {
    const { width } = event.nativeEvent.layout;
    setScreenWidth(width);
  };

  const getResponsiveSize = (): SpacingSize => {
    if (screenWidth < breakpoints.small) {
      return small;
    }
    if (screenWidth <= breakpoints.medium) {
      return medium;
    }
    return large;
  };

  return (
    <View onLayout={onLayout} style={styles.stretchSelf}>
      <GlassSpacing size={getResponsiveSize()} style={style} />
    </View>
  );
};

// Utility functions for getting spacing values
export const getSpacingValue = (size: SpacingSize): number => {
  if (typeof size === 'number') {
    return size;
  }
  return SPACING_SCALE[size];
};

export const createSpacingStyle = (
  type: 'margin' | 'padding',
  size: SpacingSize,
  direction?: 'top' | 'bottom' | 'left' | 'right' | 'horizontal' | 'vertical'
): ViewStyle => {
  const value = getSpacingValue(size);
  const style: ViewStyle = {};

  if (!direction) {
    if (type === 'margin') {
      style.margin = value;
    } else {
      style.padding = value;
    }
  } else if (direction === 'horizontal') {
    if (type === 'margin') {
      style.marginHorizontal = value;
    } else {
      style.paddingHorizontal = value;
    }
  } else if (direction === 'vertical') {
    if (type === 'margin') {
      style.marginVertical = value;
    } else {
      style.paddingVertical = value;
    }
  } else {
    // Handle specific directions
    if (type === 'margin') {
      switch (direction) {
        case 'top':
          style.marginTop = value;
          break;
        case 'bottom':
          style.marginBottom = value;
          break;
        case 'left':
          style.marginLeft = value;
          break;
        case 'right':
          style.marginRight = value;
          break;
      }
    } else {
      switch (direction) {
        case 'top':
          style.paddingTop = value;
          break;
        case 'bottom':
          style.paddingBottom = value;
          break;
        case 'left':
          style.paddingLeft = value;
          break;
        case 'right':
          style.paddingRight = value;
          break;
      }
    }
  }

  return style;
};

const styles = StyleSheet.create({
  stretchSelf: {
    alignSelf: 'stretch',
  },
});

export default GlassSpacing;
