import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  ViewStyle,
  TextStyle,
  ColorValue,
  AccessibilityRole,
} from 'react-native';
import GlassCard, { GlassVariant, GlassDepth } from './GlassCard';

// Create Animated component aliases to fix TypeScript JSX errors
const AnimatedView = Animated.View as React.ComponentType<
  import('react-native').ViewProps
>;

export type GlassChipSize = 'xs' | 'sm' | 'md' | 'lg';
export type GlassChipVariant =
  | GlassVariant
  | 'success'
  | 'warning'
  | 'error'
  | 'info';

export interface GlassChipProps {
  children: React.ReactNode;
  variant?: GlassChipVariant;
  depth?: GlassDepth;
  size?: GlassChipSize;
  style?: ViewStyle;
  textStyle?: TextStyle;

  // Interaction
  onPress?: (() => void) | undefined;
  onLongPress?: (() => void) | undefined;
  disabled?: boolean | undefined;

  // Dismissible
  dismissible?: boolean;
  onDismiss?: () => void;

  // Icon/Avatar
  leftIcon?: React.ComponentType<{ size?: number; color?: string }>;
  rightIcon?: React.ComponentType<{ size?: number; color?: string }>;
  avatar?: React.ReactNode;

  // Visual states
  selected?: boolean;
  outlined?: boolean;

  // Color customization
  color?: ColorValue;
  backgroundColor?: ColorValue | undefined;
  borderColor?: ColorValue | undefined;

  // Accessibility
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityRole?: AccessibilityRole;
}

export interface GlassChipGroupProps {
  children: React.ReactNode;
  direction?: 'row' | 'column';
  wrap?: boolean;
  spacing?: number;
  style?: ViewStyle;
  selectable?: boolean;
  multiSelect?: boolean;
  selectedChips?: string[];
  onSelectionChange?: (selected: string[]) => void;
}

const SizeStyles = {
  xs: {
    height: 20,
    paddingHorizontal: 8,
    borderRadius: 10,
    fontSize: 10,
    iconSize: 12,
  },
  sm: {
    height: 24,
    paddingHorizontal: 10,
    borderRadius: 12,
    fontSize: 11,
    iconSize: 14,
  },
  md: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 16,
    fontSize: 13,
    iconSize: 16,
  },
  lg: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 20,
    fontSize: 15,
    iconSize: 18,
  },
};

const VariantStyles = {
  default: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderColor: 'rgba(255, 255, 255, 0.2)',
    textColor: 'rgba(255, 255, 255, 0.9)',
  },
  darker: {
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    borderColor: 'rgba(255, 255, 255, 0.1)',
    textColor: 'rgba(255, 255, 255, 0.9)',
  },
  lighter: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    borderColor: 'rgba(255, 255, 255, 0.4)',
    textColor: 'rgba(255, 255, 255, 0.9)',
  },
  subtle: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderColor: 'rgba(255, 255, 255, 0.12)',
    textColor: 'rgba(255, 255, 255, 0.8)',
  },
  primary: {
    backgroundColor: 'rgba(59, 130, 246, 0.3)',
    borderColor: 'rgba(96, 165, 250, 0.5)',
    textColor: 'rgba(255, 255, 255, 0.9)',
  },
  success: {
    backgroundColor: 'rgba(16, 185, 129, 0.3)',
    borderColor: 'rgba(52, 211, 153, 0.5)',
    textColor: 'rgba(255, 255, 255, 0.9)',
  },
  warning: {
    backgroundColor: 'rgba(245, 158, 11, 0.3)',
    borderColor: 'rgba(251, 191, 36, 0.5)',
    textColor: 'rgba(255, 255, 255, 0.9)',
  },
  error: {
    backgroundColor: 'rgba(239, 68, 68, 0.3)',
    borderColor: 'rgba(248, 113, 113, 0.5)',
    textColor: 'rgba(255, 255, 255, 0.9)',
  },
  info: {
    backgroundColor: 'rgba(56, 189, 248, 0.3)',
    borderColor: 'rgba(125, 211, 252, 0.5)',
    textColor: 'rgba(255, 255, 255, 0.9)',
  },
};

const DismissIcon: React.FC<{
  size: number;
  color: string;
  onPress: () => void;
}> = ({ size, color, onPress }) => (
  <TouchableOpacity
    onPress={onPress}
    style={[
      styles.dismissButton,
      {
        width: size + 4,
        height: size + 4,
        borderRadius: (size + 4) / 2,
      },
      styles.dismissButtonSpacing,
    ]}
    hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
  >
    <Text style={[styles.dismissIcon, { fontSize: size - 2, color }]}>×</Text>
  </TouchableOpacity>
);

export const GlassChip: React.FC<GlassChipProps> = ({
  children,
  variant = 'default',
  depth = 2,
  size = 'md',
  style,
  textStyle,
  onPress,
  onLongPress,
  disabled = false,
  dismissible = false,
  onDismiss,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  avatar,
  selected = false,
  outlined = false,
  color,
  backgroundColor,
  borderColor,
  accessibilityLabel,
  accessibilityHint,
  accessibilityRole,
}) => {
  const [, setIsPressed] = useState(false);
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;

  const sizeStyle = SizeStyles[size];
  const variantStyle = VariantStyles[variant] || VariantStyles.default;

  const handlePressIn = () => {
    setIsPressed(true);
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 0.95,
        useNativeDriver: true,
        tension: 300,
        friction: 20,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0.8,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handlePressOut = () => {
    setIsPressed(false);
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 300,
        friction: 20,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleDismiss = () => {
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onDismiss?.();
    });
  };

  const mapVariantToGlassVariant = (
    chipVariant: GlassChipVariant
  ): GlassVariant => {
    switch (chipVariant) {
      case 'success':
      case 'warning':
      case 'error':
      case 'info':
        return 'primary' as GlassVariant; // Map special variants to primary for GlassCard
      default:
        return chipVariant as GlassVariant;
    }
  };

  const chipVariant = selected
    ? ('primary' as GlassVariant)
    : mapVariantToGlassVariant(variant as GlassChipVariant);
  const chipDepth = selected ? 3 : depth;

  const customStyle = {
    backgroundColor:
      backgroundColor ||
      (outlined ? 'transparent' : variantStyle.backgroundColor),
    borderColor: borderColor || variantStyle.borderColor,
    borderWidth: outlined ? 1 : 0,
  };

  const textColor = color || variantStyle.textColor;

  return (
    <AnimatedView
      style={[
        {
          transform: [{ scale: scaleAnim }],
          opacity: opacityAnim,
        },
      ]}
    >
      <TouchableOpacity
        onPress={onPress}
        onLongPress={onLongPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled || (!onPress && !onLongPress)}
        activeOpacity={1}
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        accessibilityRole={accessibilityRole}
        accessibilityState={{ selected, disabled }}
      >
        <GlassCard
          variant={outlined ? 'lighter' : chipVariant}
          depth={chipDepth}
          style={
            [
              styles.chip,
              {
                height: sizeStyle.height,
                paddingHorizontal: sizeStyle.paddingHorizontal,
                borderRadius: sizeStyle.borderRadius,
              },
              customStyle,
              disabled && styles.disabled,
              style,
            ].filter(Boolean) as unknown as ViewStyle
          }
        >
          <View style={styles.content}>
            {avatar && <View style={styles.avatar}>{avatar}</View>}

            {LeftIcon && (
              <View style={styles.leftIcon}>
                <LeftIcon
                  size={sizeStyle.iconSize}
                  color={textColor as string}
                />
              </View>
            )}

            <Text
              style={[
                styles.text,
                {
                  fontSize: sizeStyle.fontSize,
                  color: textColor,
                },
                textStyle,
              ]}
              numberOfLines={1}
            >
              {children}
            </Text>

            {RightIcon && !dismissible && (
              <View style={styles.rightIcon}>
                <RightIcon
                  size={sizeStyle.iconSize}
                  color={textColor as string}
                />
              </View>
            )}

            {dismissible && (
              <DismissIcon
                size={sizeStyle.iconSize}
                color={textColor as string}
                onPress={handleDismiss}
              />
            )}
          </View>
        </GlassCard>
      </TouchableOpacity>
    </AnimatedView>
  );
};

export const GlassChipGroup: React.FC<GlassChipGroupProps> = ({
  children,
  direction = 'row',
  wrap = true,
  spacing = 8,
  style,
  selectable = false,
  multiSelect = false,
  selectedChips = [],
  onSelectionChange,
}) => {
  const [internalSelected, setInternalSelected] =
    useState<string[]>(selectedChips);

  const handleChipPress = (chipId: string) => {
    if (!selectable) return;

    let newSelected: string[];

    if (multiSelect) {
      if (internalSelected.includes(chipId)) {
        newSelected = internalSelected.filter(id => id !== chipId);
      } else {
        newSelected = [...internalSelected, chipId];
      }
    } else {
      newSelected = internalSelected.includes(chipId) ? [] : [chipId];
    }

    setInternalSelected(newSelected);
    onSelectionChange?.(newSelected);
  };

  const enhancedChildren = React.Children.map(children, (child, index) => {
    if (
      React.isValidElement<GlassChipProps>(child) &&
      child.type === GlassChip
    ) {
      const chipId = child.props.accessibilityLabel || `chip-${index}`;
      const isSelected = internalSelected.includes(chipId);

      return React.cloneElement(child, {
        selected: selectable ? isSelected : (child.props.selected ?? false),
        onPress: selectable
          ? () => handleChipPress(chipId)
          : child.props.onPress,
        accessibilityLabel: child.props.accessibilityLabel || chipId,
        children: child.props.children,
        ...(child.props.variant && { variant: child.props.variant }),
        ...(child.props.depth !== undefined && { depth: child.props.depth }),
        ...(child.props.size !== undefined && { size: child.props.size }),
        ...(child.props.style !== undefined && { style: child.props.style }),
        ...(child.props.textStyle !== undefined && {
          textStyle: child.props.textStyle,
        }),
        ...(child.props.onLongPress !== undefined && {
          onLongPress: child.props.onLongPress,
        }),
        ...(child.props.disabled !== undefined && {
          disabled: child.props.disabled,
        }),
        ...(child.props.dismissible !== undefined && {
          dismissible: child.props.dismissible,
        }),
        ...(child.props.onDismiss !== undefined && {
          onDismiss: child.props.onDismiss,
        }),
        ...(child.props.leftIcon !== undefined && {
          leftIcon: child.props.leftIcon,
        }),
        ...(child.props.rightIcon !== undefined && {
          rightIcon: child.props.rightIcon,
        }),
        ...(child.props.avatar !== undefined && { avatar: child.props.avatar }),
        ...(child.props.outlined !== undefined && {
          outlined: child.props.outlined,
        }),
        ...(child.props.color !== undefined && { color: child.props.color }),
        ...(child.props.backgroundColor !== undefined && {
          backgroundColor: child.props.backgroundColor,
        }),
        ...(child.props.borderColor !== undefined && {
          borderColor: child.props.borderColor,
        }),
        ...(child.props.accessibilityHint !== undefined && {
          accessibilityHint: child.props.accessibilityHint,
        }),
        ...(child.props.accessibilityRole !== undefined && {
          accessibilityRole: child.props.accessibilityRole,
        }),
      });
    }
    return child;
  });

  return (
    <View
      style={[
        styles.group,
        {
          flexDirection: direction,
          gap: spacing,
        },
        wrap ? styles.groupWrap : styles.groupNoWrap,
        style,
      ]}
    >
      {enhancedChildren}
    </View>
  );
};

// Predefined chip variants for common use cases
export const GlassStatusChip: React.FC<
  Omit<GlassChipProps, 'variant'> & {
    status: 'success' | 'warning' | 'error' | 'info' | 'default';
  }
> = ({ status, ...props }) => <GlassChip variant={status} {...props} />;

export const GlassFilterChip: React.FC<
  GlassChipProps & {
    active?: boolean;
    count?: number;
  }
> = ({ active, count, children, ...props }) => (
  <GlassChip
    selected={active || false}
    variant={active ? 'primary' : 'default'}
    {...props}
  >
    {children}
    {count !== undefined && count > 0 && ` (${count})`}
  </GlassChip>
);

export const GlassTagChip: React.FC<
  GlassChipProps & {
    color?: string;
  }
> = ({ color, ...props }) => (
  <GlassChip
    dismissible
    outlined
    backgroundColor={color ? (`${color}20` as ColorValue) : undefined}
    borderColor={color ? (`${color}60` as ColorValue) : undefined}
    {...(color && { color: color as ColorValue })}
    {...props}
  />
);

const styles = StyleSheet.create({
  chip: {
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  text: {
    fontWeight: '500',
    textAlign: 'center',
    includeFontPadding: false,
  },
  avatar: {
    marginRight: 6,
  },
  leftIcon: {
    marginRight: 4,
  },
  rightIcon: {
    marginLeft: 4,
  },
  dismissButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dismissIcon: {
    fontWeight: 'bold',
    textAlign: 'center',
    includeFontPadding: false,
    lineHeight: undefined,
  },
  disabled: {
    opacity: 0.5,
  },
  group: {
    alignItems: 'flex-start',
  },
  dismissButtonSpacing: {
    marginLeft: 4,
  },
  groupWrap: {
    flexWrap: 'wrap',
  },
  groupNoWrap: {
    flexWrap: 'nowrap',
  },
});

export default GlassChip;
