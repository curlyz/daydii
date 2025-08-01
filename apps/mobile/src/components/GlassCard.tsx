import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export type GlassVariant = 'default' | 'darker' | 'lighter' | 'primary';
export type GlassDepth = 1 | 2 | 3 | 4 | 5;

export interface GlassCardProps {
  children: React.ReactNode;
  variant?: GlassVariant;
  depth?: GlassDepth;
  style?: ViewStyle;
  className?: string;
}

const GlassCard: React.FC<GlassCardProps> = ({
  children,
  variant = 'default',
  depth = 2,
  style,
}) => {
  const getGlassStyles = () => {
    // Base glass effect styles
    const baseStyles = {
      borderRadius: 16,
      borderWidth: 1,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowRadius: 16,
      elevation: 8,
    };

    // Depth-based styling
    const depthStyles = {
      1: {
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderColor: 'rgba(255, 255, 255, 0.1)',
        shadowOpacity: 0.1,
      },
      2: {
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderColor: 'rgba(255, 255, 255, 0.2)',
        shadowOpacity: 0.15,
      },
      3: {
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
        borderColor: 'rgba(255, 255, 255, 0.25)',
        shadowOpacity: 0.2,
      },
      4: {
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        borderColor: 'rgba(255, 255, 255, 0.3)',
        shadowOpacity: 0.25,
      },
      5: {
        backgroundColor: 'rgba(255, 255, 255, 0.25)',
        borderColor: 'rgba(255, 255, 255, 0.35)',
        shadowOpacity: 0.3,
      },
    };

    // Variant-based styling
    const variantStyles = {
      default: depthStyles[depth],
      darker: {
        backgroundColor: 'rgba(0, 0, 0, 0.2)',
        borderColor: 'rgba(255, 255, 255, 0.1)',
        shadowOpacity: 0.3,
      },
      lighter: {
        backgroundColor: 'rgba(255, 255, 255, 0.25)',
        borderColor: 'rgba(255, 255, 255, 0.4)',
        shadowOpacity: 0.1,
      },
      primary: {
        backgroundColor: 'rgba(59, 130, 246, 0.3)',
        borderColor: 'rgba(96, 165, 250, 0.5)',
        shadowOpacity: 0.2,
      },
    };

    return {
      ...baseStyles,
      ...variantStyles[variant],
    };
  };

  return <View style={[getGlassStyles(), style]}>{children}</View>;
};

// Specialized glass components for common use cases

export const GlassButton: React.FC<
  GlassCardProps & {
    onPress?: () => void;
    disabled?: boolean;
  }
> = ({ children, onPress, disabled, variant = 'primary', ...props }) => {
  return (
    <GlassCard
      variant={variant}
      style={[styles.button, disabled && styles.buttonDisabled]}
      {...props}
    >
      {children}
    </GlassCard>
  );
};

export const GlassProgressBar: React.FC<{
  progress: number; // 0-1
  height?: number;
  style?: ViewStyle;
}> = ({ progress, height = 8, style }) => {
  return (
    <GlassCard variant="lighter" depth={1} style={[{ height }, style]}>
      <LinearGradient
        colors={['#30D158', '#10B981']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[
          styles.progressFill,
          {
            width: `${Math.max(0, Math.min(100, progress * 100))}%`,
            height: '100%',
          },
        ]}
      />
    </GlassCard>
  );
};

export const GlassStatusIndicator: React.FC<{
  status: 'active' | 'inactive' | 'warning' | 'error';
  size?: number;
}> = ({ status, size = 12 }) => {
  const statusColors = {
    active: '#30D158',
    inactive: '#8E8E93',
    warning: '#FF9F0A',
    error: '#FF3B30',
  };

  return (
    <View
      style={[
        styles.statusIndicator,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: statusColors[status],
        },
      ]}
    />
  );
};

// Higher-order component for glass background
export const withGlassBackground = <P extends object>(
  Component: React.ComponentType<P>
): React.FC<P & { backgroundGradient?: string[] }> => {
  return ({ backgroundGradient, ...props }) => (
    <View style={styles.container}>
      <LinearGradient
        colors={backgroundGradient || ['#87CEEB', '#98D8E8', '#FFE4B5']}
        style={styles.background}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
      />
      <Component {...(props as P)} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  button: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  progressFill: {
    borderRadius: 6,
  },
  statusIndicator: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 3,
  },
});

export default GlassCard;
