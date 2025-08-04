import React, { useMemo } from 'react';
import { View, StyleSheet, ViewStyle, ColorValue } from 'react-native';
import { GlassVariant, GlassDepth } from '../forms/FormTypes';

export type { GlassVariant, GlassDepth };

export interface GlassCardProps {
  children: React.ReactNode;
  variant?: GlassVariant;
  depth?: GlassDepth;
  style?: ViewStyle;
  className?: string;
}

// Memoized style calculation to prevent re-computation
const useGlassStyles = (variant: GlassVariant, depth: GlassDepth) => {
  return useMemo(() => {
    // Base glass styles optimized for performance
    const baseStyles: ViewStyle = {
      borderRadius: 16,
      overflow: 'hidden',
      backgroundColor: 'rgba(255, 255, 255, 0.08)',
      backdropFilter: 'blur(10px)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.15)',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 8,
      elevation: 4,
    };

    // Variant-specific styles
    const variantStyles: Record<GlassVariant, Partial<ViewStyle>> = {
      lighter: {
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
        borderColor: 'rgba(255, 255, 255, 0.25)',
      },
      default: {
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        borderColor: 'rgba(255, 255, 255, 0.15)',
      },
      darker: {
        backgroundColor: 'rgba(0, 0, 0, 0.15)',
        borderColor: 'rgba(255, 255, 255, 0.1)',
      },
      primary: {
        backgroundColor: 'rgba(59, 130, 246, 0.3)',
        borderColor: 'rgba(96, 165, 250, 0.5)',
      },
    };

    // Depth-specific styles
    const depthStyles: Record<GlassDepth, Partial<ViewStyle>> = {
      1: {
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
      },
      2: {
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 4,
      },
      3: {
        shadowOpacity: 0.2,
        shadowRadius: 12,
        elevation: 6,
      },
      4: {
        shadowOpacity: 0.25,
        shadowRadius: 16,
        elevation: 8,
      },
    };

    return {
      ...baseStyles,
      ...variantStyles[variant],
      ...depthStyles[depth],
    };
  }, [variant, depth]);
};

const GlassCardOptimized = React.memo<GlassCardProps>(
  ({ children, variant = 'default', depth = 2, style }) => {
    const glassStyles = useGlassStyles(variant, depth);

    const combinedStyles = useMemo(
      () => [glassStyles, style],
      [glassStyles, style]
    );

    return <View style={combinedStyles}>{children}</View>;
  }
);

const styles = StyleSheet.create({
  // Optimized styles for common glass effects
  glassBase: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    backdropFilter: 'blur(10px)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
});

GlassCardOptimized.displayName = 'GlassCardOptimized';

export default GlassCardOptimized;
