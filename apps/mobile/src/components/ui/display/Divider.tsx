import React from 'react';
import {
  View,
  StyleSheet,
  ViewStyle,
  Text,
  TextStyle,
  DimensionValue,
  ColorValue,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { GlassVariant } from '../layout/Card';

export interface GlassDividerProps {
  variant?: GlassVariant;
  thickness?: 'hairline' | 'thin' | 'medium' | 'thick' | 'ultra-thick';
  opacity?: number;
  orientation?: 'horizontal' | 'vertical';
  style?: ViewStyle;
  length?: DimensionValue; // for vertical dividers
  margin?: number;
  gradient?: boolean;
  label?: string;
  labelPosition?: 'start' | 'center' | 'end';
  labelStyle?: TextStyle;
  pattern?: 'solid' | 'dashed' | 'dotted' | 'fade';
}

const GlassDivider: React.FC<GlassDividerProps> = ({
  variant = 'default',
  thickness = 'thin',
  opacity = 0.3,
  orientation = 'horizontal',
  style,
  length = '100%',
  margin = 8,
  gradient = false,
  label,
  labelPosition = 'center',
  labelStyle,
  // animated = false, // Removed unused parameter
  pattern = 'solid',
}) => {
  const getThickness = (): number => {
    const thicknesses = {
      hairline: StyleSheet.hairlineWidth,
      thin: 1,
      medium: 2,
      thick: 3,
      'ultra-thick': 4,
    };
    return thicknesses[thickness];
  };

  const getVariantColors = (): [ColorValue, ColorValue, ...ColorValue[]] => {
    const colors = {
      default: ['rgba(255, 255, 255, 0.3)', 'rgba(255, 255, 255, 0.1)'],
      darker: ['rgba(0, 0, 0, 0.4)', 'rgba(0, 0, 0, 0.2)'],
      lighter: ['rgba(255, 255, 255, 0.5)', 'rgba(255, 255, 255, 0.3)'],
      subtle: ['rgba(255, 255, 255, 0.2)', 'rgba(255, 255, 255, 0.05)'],
      primary: ['rgba(59, 130, 246, 0.6)', 'rgba(96, 165, 250, 0.3)'],
    };
    return colors[variant] as [ColorValue, ColorValue, ...ColorValue[]];
  };

  const getDividerStyle = (): ViewStyle => {
    const baseStyle: ViewStyle = {
      backgroundColor: getVariantColors()[0],
      opacity,
    };

    if (orientation === 'horizontal') {
      baseStyle.height = getThickness();
      baseStyle.width = length as DimensionValue;
      baseStyle.marginVertical = margin;
    } else {
      baseStyle.width = getThickness();
      baseStyle.height = length as DimensionValue;
      baseStyle.marginHorizontal = margin;
    }

    // Pattern-specific styles
    if (pattern === 'dashed') {
      baseStyle.borderStyle = 'dashed';
      baseStyle.borderWidth = getThickness();
      baseStyle.borderColor = getVariantColors()[0];
      baseStyle.backgroundColor = 'transparent';
    } else if (pattern === 'dotted') {
      baseStyle.borderStyle = 'dotted';
      baseStyle.borderWidth = getThickness();
      baseStyle.borderColor = getVariantColors()[0];
      baseStyle.backgroundColor = 'transparent';
    }

    return baseStyle;
  };

  const renderSolidDivider = () => {
    if (gradient) {
      return (
        <LinearGradient
          colors={getVariantColors()}
          start={{ x: 0, y: 0 }}
          end={orientation === 'horizontal' ? { x: 1, y: 0 } : { x: 0, y: 1 }}
          style={[getDividerStyle(), styles.transparentBackground]}
        />
      );
    }

    return <View style={getDividerStyle()} />;
  };

  const renderFadeDivider = () => {
    const fadeColors: [ColorValue, ColorValue, ColorValue] =
      orientation === 'horizontal'
        ? ['transparent', getVariantColors()[0], 'transparent']
        : ['transparent', getVariantColors()[0], 'transparent'];

    return (
      <LinearGradient
        colors={fadeColors}
        start={{ x: 0, y: 0 }}
        end={orientation === 'horizontal' ? { x: 1, y: 0 } : { x: 0, y: 1 }}
        style={[getDividerStyle(), styles.transparentBackground]}
      />
    );
  };

  const renderDividerContent = () => {
    switch (pattern) {
      case 'fade':
        return renderFadeDivider();
      case 'solid':
      case 'dashed':
      case 'dotted':
      default:
        return renderSolidDivider();
    }
  };

  const renderWithLabel = () => {
    if (!label) {
      return renderDividerContent();
    }

    if (orientation === 'vertical') {
      // For vertical dividers with labels, stack them vertically
      return (
        <View style={styles.verticalLabelContainer}>
          {labelPosition === 'start' && (
            <Text style={[styles.labelText, labelStyle]}>{label}</Text>
          )}
          <View style={styles.flexDivider}>{renderDividerContent()}</View>
          {labelPosition === 'center' && (
            <Text style={[styles.labelText, labelStyle]}>{label}</Text>
          )}
          <View style={styles.flexDivider}>{renderDividerContent()}</View>
          {labelPosition === 'end' && (
            <Text style={[styles.labelText, labelStyle]}>{label}</Text>
          )}
        </View>
      );
    }

    // For horizontal dividers with labels
    return (
      <View style={styles.horizontalLabelContainer}>
        {labelPosition === 'start' && (
          <Text style={[styles.labelText, labelStyle]}>{label}</Text>
        )}
        <View style={styles.flexDivider}>{renderDividerContent()}</View>
        {labelPosition === 'center' && (
          <Text style={[styles.labelText, styles.centerLabel, labelStyle]}>
            {label}
          </Text>
        )}
        <View style={styles.flexDivider}>{renderDividerContent()}</View>
        {labelPosition === 'end' && (
          <Text style={[styles.labelText, labelStyle]}>{label}</Text>
        )}
      </View>
    );
  };

  return <View style={[styles.container, style]}>{renderWithLabel()}</View>;
};

GlassDivider.displayName = 'GlassDivider';

// Specialized divider components
export const GlassSection: React.FC<{
  children: React.ReactNode;
  title?: string;
  dividerProps?: Partial<GlassDividerProps>;
  style?: ViewStyle;
}> = ({ children, title, dividerProps, style }) => (
  <View style={[styles.sectionContainer, style]}>
    {title && (
      <GlassDivider
        label={title}
        labelPosition="start"
        gradient={true}
        {...dividerProps}
      />
    )}
    {children}
  </View>
);

export const GlassVerticalDivider: React.FC<
  Omit<GlassDividerProps, 'orientation'>
> = props => <GlassDivider orientation="vertical" {...props} />;

export const GlassHorizontalDivider: React.FC<
  Omit<GlassDividerProps, 'orientation'>
> = props => <GlassDivider orientation="horizontal" {...props} />;

export const GlassGradientDivider: React.FC<
  Omit<GlassDividerProps, 'gradient'>
> = props => <GlassDivider gradient={true} {...props} />;

export const GlassFadeDivider: React.FC<
  Omit<GlassDividerProps, 'pattern'>
> = props => <GlassDivider pattern="fade" {...props} />;

// Decorative dividers
export const GlassStarDivider: React.FC<Partial<GlassDividerProps>> = props => (
  <GlassDivider
    label="✦"
    labelPosition="center"
    gradient={true}
    variant="primary"
    {...props}
  />
);

export const GlassDotDivider: React.FC<Partial<GlassDividerProps>> = props => (
  <GlassDivider
    label="•"
    labelPosition="center"
    thickness="medium"
    {...props}
  />
);

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  horizontalLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  verticalLabelContainer: {
    flexDirection: 'column',
    alignItems: 'center',
    height: '100%',
  },
  flexDivider: {
    flex: 1,
  },
  labelText: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.8)',
    marginHorizontal: 12,
    marginVertical: 8,
    textAlign: 'center',
  },
  centerLabel: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: 'hidden',
  },
  sectionContainer: {
    marginVertical: 16,
  },
  transparentBackground: {
    backgroundColor: 'transparent',
  },
});

export default GlassDivider;
