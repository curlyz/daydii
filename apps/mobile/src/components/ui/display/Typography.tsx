import React from 'react';
import { Text, StyleSheet, TextStyle, AccessibilityProps } from 'react-native';

// Typography variant types
export type TypographyVariant =
  | 'hero'
  | 'title1'
  | 'title2'
  | 'title3'
  | 'body'
  | 'callout'
  | 'caption';

export type FontWeight =
  | '100'
  | '200'
  | '300'
  | '400'
  | '500'
  | '600'
  | '700'
  | '800'
  | '900'
  | 'normal'
  | 'bold';

// Base interface for all typography components
export interface BaseGlassTypographyProps extends AccessibilityProps {
  children: React.ReactNode;
  style?: TextStyle;
  numberOfLines?: number;
  ellipsizeMode?: 'head' | 'middle' | 'tail' | 'clip';
  adjustsFontSizeToFit?: boolean;
  minimumFontScale?: number;
  allowFontScaling?: boolean;
  maxFontSizeMultiplier?: number;
  selectable?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
  testID?: string;
}

// Typography scale configuration
const TYPOGRAPHY_SCALE = {
  hero: { fontSize: 34, fontWeight: '700' as FontWeight, lineHeight: 40 },
  title1: { fontSize: 28, fontWeight: '700' as FontWeight, lineHeight: 34 },
  title2: { fontSize: 22, fontWeight: '700' as FontWeight, lineHeight: 28 },
  title3: { fontSize: 20, fontWeight: '600' as FontWeight, lineHeight: 25 },
  body: { fontSize: 17, fontWeight: '400' as FontWeight, lineHeight: 22 },
  callout: { fontSize: 16, fontWeight: '400' as FontWeight, lineHeight: 21 },
  caption: { fontSize: 12, fontWeight: '400' as FontWeight, lineHeight: 16 },
} as const;

// Glass text shadow configuration
const GLASS_TEXT_SHADOW = {
  textShadowColor: 'rgba(0, 0, 0, 0.3)',
  textShadowOffset: { width: 0, height: 2 },
  textShadowRadius: 4,
} as const;

// Base glass text styles
const getBaseGlassTextStyle = (variant: TypographyVariant): TextStyle => ({
  color: '#FFFFFF',
  ...GLASS_TEXT_SHADOW,
  ...TYPOGRAPHY_SCALE[variant],
});

// GlassText Component - Main text component with variants
export interface GlassTextProps extends BaseGlassTypographyProps {
  variant?: 'body' | 'caption' | 'callout';
  weight?: FontWeight;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  opacity?: number;
}

export const GlassText: React.FC<GlassTextProps> = ({
  children,
  variant = 'body' as const,
  weight,
  size,
  opacity,
  style,
  allowFontScaling = true,
  maxFontSizeMultiplier = 1.5,
  ...props
}) => {
  const baseStyle = getBaseGlassTextStyle(variant);

  // Size mapping for text components
  const sizeStyles = size
    ? {
        xs: { fontSize: 12 },
        sm: { fontSize: 14 },
        md: { fontSize: 16 },
        lg: { fontSize: 18 },
        xl: { fontSize: 20 },
      }[size]
    : {};

  // Handle font weights - all values are now strings compatible with React Native
  const getValidFontWeight = (weight?: FontWeight) => {
    if (!weight) {
      return {};
    }
    return { fontWeight: weight };
  };

  const customWeight = getValidFontWeight(weight);
  const opacityStyle = opacity !== undefined ? { opacity } : {};

  return (
    <Text
      style={[baseStyle, sizeStyles, customWeight, opacityStyle, style]}
      allowFontScaling={allowFontScaling}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      {...props}
    >
      {children}
    </Text>
  );
};

// GlassHeading Component - Section headings
export interface GlassHeadingProps extends BaseGlassTypographyProps {
  variant?: 'hero' | 'title1' | 'title2' | 'title3';
  weight?: FontWeight;
  centered?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}

export const GlassHeading: React.FC<GlassHeadingProps> = ({
  children,
  variant = 'title2' as const,
  weight,
  size,
  centered = false,
  style,
  allowFontScaling = true,
  maxFontSizeMultiplier = 1.3, // Slightly less scaling for headings
  ...props
}) => {
  const baseStyle = getBaseGlassTextStyle(variant);

  // Size mapping for heading components
  const sizeStyles = size
    ? {
        xs: { fontSize: 16 },
        sm: { fontSize: 18 },
        md: { fontSize: 22 },
        lg: { fontSize: 28 },
        xl: { fontSize: 34 },
      }[size]
    : {};

  // Handle font weights - all values are now strings compatible with React Native
  const getValidFontWeight = (weight?: FontWeight) => {
    if (!weight) {
      return {};
    }
    return { fontWeight: weight };
  };

  const customWeight = getValidFontWeight(weight);
  const alignmentStyle = centered ? { textAlign: 'center' as const } : {};

  return (
    <Text
      style={[baseStyle, sizeStyles, customWeight, alignmentStyle, style]}
      allowFontScaling={allowFontScaling}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      accessibilityRole="header"
      {...props}
    >
      {children}
    </Text>
  );
};

// GlassLabel Component - Form labels and captions
export interface GlassLabelProps extends BaseGlassTypographyProps {
  required?: boolean;
  disabled?: boolean;
  error?: boolean;
}

export const GlassLabel: React.FC<GlassLabelProps> = ({
  children,
  required = false,
  disabled = false,
  error = false,
  style,
  allowFontScaling = true,
  maxFontSizeMultiplier = 1.2,
  ...props
}) => {
  const baseStyle = getBaseGlassTextStyle('caption');

  // Label state styles
  const stateStyles: TextStyle = {
    opacity: disabled ? 0.5 : 1,
    color: error ? '#FF453A' : '#FFFFFF', // Red for errors, white for normal
  };

  return (
    <Text
      style={[baseStyle, stateStyles, style]}
      allowFontScaling={allowFontScaling}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      accessibilityRole="text"
      {...props}
    >
      {children}
      {required && (
        <Text style={styles.requiredIndicator} accessibilityLabel="required">
          {' *'}
        </Text>
      )}
    </Text>
  );
};

// GlassTitle Component - Page/screen titles with dramatic effects
export interface GlassTitleProps extends BaseGlassTypographyProps {
  variant?: 'hero' | 'title1';
  gradient?: boolean;
  glow?: boolean;
  centered?: boolean;
}

export const GlassTitle: React.FC<GlassTitleProps> = ({
  children,
  variant = 'hero' as const,
  gradient = false,
  glow = false,
  centered = true,
  style,
  allowFontScaling = true,
  maxFontSizeMultiplier = 1.2,
  ...props
}) => {
  const baseStyle = getBaseGlassTextStyle(variant);

  // Enhanced shadow for glow effect
  const glowStyle: TextStyle = glow
    ? {
        ...GLASS_TEXT_SHADOW,
        textShadowRadius: 8,
        textShadowColor: 'rgba(255, 255, 255, 0.3)',
      }
    : {};

  const alignmentStyle = centered ? { textAlign: 'center' as const } : {};

  // Note: React Native doesn't support gradient text natively
  // For gradient text, you would need to use MaskedView or similar
  const gradientStyle: TextStyle = gradient
    ? {
        // Placeholder for potential gradient implementation
        // Would require additional libraries like react-native-masked-view
      }
    : {};

  return (
    <Text
      style={[baseStyle, glowStyle, gradientStyle, alignmentStyle, style]}
      allowFontScaling={allowFontScaling}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      accessibilityRole="header"
      {...props}
    >
      {children}
    </Text>
  );
};

// Utility component for custom typography
export interface CustomGlassTextProps extends BaseGlassTypographyProps {
  fontSize?: number;
  fontWeight?: FontWeight;
  lineHeight?: number;
  color?: string;
  shadowIntensity?: 'light' | 'normal' | 'strong';
}

export const CustomGlassText: React.FC<CustomGlassTextProps> = ({
  children,
  fontSize = 17,
  fontWeight = '400',
  lineHeight,
  color = '#FFFFFF',
  shadowIntensity = 'normal',
  style,
  allowFontScaling = true,
  maxFontSizeMultiplier = 1.5,
  ...props
}) => {
  const shadowIntensities = {
    light: {
      textShadowColor: 'rgba(0, 0, 0, 0.2)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 2,
    },
    normal: GLASS_TEXT_SHADOW,
    strong: {
      textShadowColor: 'rgba(0, 0, 0, 0.5)',
      textShadowOffset: { width: 0, height: 3 },
      textShadowRadius: 6,
    },
  };

  const customStyle: TextStyle = {
    fontSize,
    fontWeight,
    lineHeight: lineHeight || Math.round(fontSize * 1.3),
    color,
    ...shadowIntensities[shadowIntensity],
  };

  return (
    <Text
      style={[customStyle, style]}
      allowFontScaling={allowFontScaling}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      {...props}
    >
      {children}
    </Text>
  );
};

// Predefined text style presets for common use cases
export const glassTextStyles = StyleSheet.create({
  // eslint-disable-next-line react-native/no-unused-styles
  bodyEmphasis: {
    fontSize: 17,
    fontWeight: '600',
    lineHeight: 22,
    color: '#FFFFFF',
    ...GLASS_TEXT_SHADOW,
  },
  // eslint-disable-next-line react-native/no-unused-styles
  calloutText: {
    fontSize: 16,
    fontWeight: '500',
    lineHeight: 21,
    color: '#FFFFFF',
    ...GLASS_TEXT_SHADOW,
  },
  // eslint-disable-next-line react-native/no-unused-styles
  errorText: {
    fontSize: 17,
    fontWeight: '400',
    lineHeight: 22,
    color: '#FF453A',
    ...GLASS_TEXT_SHADOW,
  },
  // eslint-disable-next-line react-native/no-unused-styles
  successText: {
    fontSize: 17,
    fontWeight: '400',
    lineHeight: 22,
    color: '#32D74B',
    ...GLASS_TEXT_SHADOW,
  },
  // eslint-disable-next-line react-native/no-unused-styles
  warningText: {
    fontSize: 17,
    fontWeight: '400',
    lineHeight: 22,
    color: '#FF9F0A',
    ...GLASS_TEXT_SHADOW,
  },
});

// Component-specific styles
const styles = StyleSheet.create({
  requiredIndicator: {
    color: '#FF453A',
    fontWeight: 'bold',
  },
});

// All types are exported inline with their definitions above

// Default export
export default {
  GlassText,
  GlassHeading,
  GlassLabel,
  GlassTitle,
  CustomGlassText,
  glassTextStyles,
};
