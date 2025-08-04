import { ViewStyle, TextStyle } from 'react-native';
import {
  GlassVariant,
  GlassDepth,
  BaseGlassProps,
} from '../ui/forms/FormTypes';

// Type definitions for positioning
export interface Position {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

// Glass effect intensity mappings
export const GLASS_VARIANTS = {
  default: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    borderColor: 'rgba(255, 255, 255, 0.3)',
    shadowOpacity: 0.2,
  },
  lighter: {
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
    borderColor: 'rgba(255, 255, 255, 0.4)',
    shadowOpacity: 0.25,
  },
  darker: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderColor: 'rgba(255, 255, 255, 0.2)',
    shadowOpacity: 0.15,
  },
  subtle: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderColor: 'rgba(255, 255, 255, 0.15)',
    shadowOpacity: 0.1,
  },
  primary: {
    backgroundColor: 'rgba(59, 130, 246, 0.25)',
    borderColor: 'rgba(59, 130, 246, 0.4)',
    shadowOpacity: 0.3,
  },
  prominent: {
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
    borderColor: 'rgba(255, 255, 255, 0.5)',
    shadowOpacity: 0.35,
  },
} as const;

export const GLASS_DEPTHS = {
  1: {
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    borderWidth: 0.5,
  },
  2: {
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    borderWidth: 0.5,
  },
  3: {
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    borderWidth: 1,
  },
  4: {
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    borderWidth: 1,
  },
  5: {
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    borderWidth: 1.5,
  },
  medium: {
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    borderWidth: 1,
  },
  shallow: {
    shadowRadius: 1,
    shadowOffset: { width: 0, height: 0.5 },
    borderWidth: 0.25,
  },
  deep: {
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    borderWidth: 1.5,
  },
  deeper: {
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 7 },
    borderWidth: 2,
  },
} as const;

// Default values
export const DEFAULT_GLASS_CONFIG = {
  variant: 'default' as GlassVariant,
  depth: 2 as GlassDepth,
  borderRadius: 16,
  blurIntensity: 20,
  shadowColor: '#000000',
};

/**
 * Generates glass morphism styles based on variant and depth
 */
export const createGlassStyle = (props: BaseGlassProps = {}): ViewStyle => {
  const {
    variant = DEFAULT_GLASS_CONFIG.variant,
    depth = DEFAULT_GLASS_CONFIG.depth,
    borderRadius = DEFAULT_GLASS_CONFIG.borderRadius,
    shadowColor = DEFAULT_GLASS_CONFIG.shadowColor,
    shadowOpacity,
    shadowRadius,
    shadowOffset,
    style = {},
  } = props;

  const variantConfig = GLASS_VARIANTS[variant];
  const depthConfig = GLASS_DEPTHS[depth];

  return {
    backgroundColor: variantConfig.backgroundColor,
    borderColor: variantConfig.borderColor,
    borderWidth: depthConfig.borderWidth,
    borderRadius,
    shadowColor,
    shadowOpacity: shadowOpacity ?? variantConfig.shadowOpacity,
    shadowRadius: shadowRadius ?? depthConfig.shadowRadius,
    shadowOffset: shadowOffset ?? depthConfig.shadowOffset,
    ...style,
  };
};

/**
 * Creates glass text styles with proper contrast and shadows
 */
export const createGlassTextStyle = (
  baseStyle: TextStyle = {},
  variant: GlassVariant = 'default'
): TextStyle => {
  const textShadowIntensity = variant === 'lighter' ? 0.4 : 0.3;

  return {
    color: '#FFFFFF',
    textShadowColor: `rgba(0, 0, 0, ${textShadowIntensity})`,
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
    ...baseStyle,
  };
};

/**
 * Calculates blur intensity based on variant and custom settings
 */
export const calculateBlurIntensity = (
  variant: GlassVariant = 'default',
  customIntensity?: number
): number => {
  if (customIntensity !== undefined) {
    return customIntensity;
  }

  const intensityMap = {
    subtle: 15,
    default: 20,
    lighter: 25,
    darker: 18,
    primary: 22,
    prominent: 30,
  };

  return intensityMap[variant];
};

/**
 * Creates backdrop blur styles for modal/overlay components
 */
export const createBackdropStyle = (opacity = 0.4): ViewStyle => ({
  backgroundColor: `rgba(0, 0, 0, ${opacity})`,
  // Note: backdropFilter is web-only and not supported in React Native
  // In React Native, use blur components from react-native-blur or similar
});

/**
 * Interpolates opacity based on scroll position for dynamic glass effects
 */
export const interpolateGlassOpacity = (
  scrollY: number,
  minOpacity = 0.1,
  maxOpacity = 0.35,
  scrollThreshold = 100
): number => {
  const progress = Math.min(scrollY / scrollThreshold, 1);
  return minOpacity + (maxOpacity - minOpacity) * progress;
};

/**
 * Creates animated glass styles that respond to touch interactions
 */
export const createInteractiveGlassStyle = (
  baseProps: BaseGlassProps,
  isPressed = false,
  isHovered = false
): ViewStyle => {
  const baseStyle = createGlassStyle(baseProps);

  if (isPressed) {
    return {
      ...baseStyle,
      backgroundColor:
        typeof baseStyle.backgroundColor === 'string'
          ? baseStyle.backgroundColor.replace(/[\d.]+\)$/, '0.4)')
          : baseStyle.backgroundColor,
      transform: [{ scale: 0.98 }],
    };
  }

  if (isHovered) {
    return {
      ...baseStyle,
      backgroundColor:
        typeof baseStyle.backgroundColor === 'string'
          ? baseStyle.backgroundColor.replace(/[\d.]+\)$/, '0.3)')
          : baseStyle.backgroundColor,
      borderColor:
        typeof baseStyle.borderColor === 'string'
          ? baseStyle.borderColor.replace(/[\d.]+\)$/, '0.4)')
          : baseStyle.borderColor,
    };
  }

  return baseStyle;
};

/**
 * Generates gradient-aware glass styles that adapt to background colors
 */
export const createAdaptiveGlassStyle = (
  baseProps: BaseGlassProps,
  backgroundType: 'light' | 'dark' | 'colorful' = 'colorful'
): ViewStyle => {
  const { ...otherProps } = baseProps;

  if (backgroundType === 'light') {
    // Darker glass for light backgrounds
    return createGlassStyle({
      ...otherProps,
      variant: 'darker',
    });
  }

  if (backgroundType === 'dark') {
    // Lighter glass for dark backgrounds
    return createGlassStyle({
      ...otherProps,
      variant: 'lighter',
    });
  }

  // Default for colorful gradient backgrounds
  return createGlassStyle(baseProps);
};

/**
 * Creates glass button styles with proper state handling
 */
export const createGlassButtonStyle = (
  size: 'small' | 'medium' | 'large' = 'medium',
  variant: GlassVariant = 'default',
  isDisabled = false
): ViewStyle => {
  const sizeConfig = {
    small: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 12 },
    medium: { paddingVertical: 12, paddingHorizontal: 20, borderRadius: 14 },
    large: { paddingVertical: 16, paddingHorizontal: 24, borderRadius: 16 },
  };

  const baseStyle = createGlassStyle({
    variant,
    borderRadius: sizeConfig[size].borderRadius,
  });

  if (isDisabled) {
    return {
      ...baseStyle,
      ...sizeConfig[size],
      opacity: 0.5,
      backgroundColor:
        typeof baseStyle.backgroundColor === 'string'
          ? baseStyle.backgroundColor.replace(/[\d.]+\)$/, '0.1)')
          : baseStyle.backgroundColor,
    };
  }

  return {
    ...baseStyle,
    ...sizeConfig[size],
  };
};

/**
 * Creates glass input field styles with focus states
 */
export const createGlassInputStyle = (
  isFocused = false,
  hasError = false,
  variant: GlassVariant = 'default'
): ViewStyle => {
  const baseStyle = createGlassStyle({ variant, borderRadius: 12 });

  if (hasError) {
    return {
      ...baseStyle,
      borderColor: 'rgba(255, 59, 48, 0.6)',
      borderWidth: 1.5,
      shadowColor: '#FF3B30',
      shadowOpacity: 0.3,
    };
  }

  if (isFocused) {
    return {
      ...baseStyle,
      borderColor: 'rgba(255, 255, 255, 0.5)',
      borderWidth: 1.5,
      backgroundColor:
        typeof baseStyle.backgroundColor === 'string'
          ? baseStyle.backgroundColor.replace(/[\d.]+\)$/, '0.3)')
          : baseStyle.backgroundColor,
    };
  }

  return baseStyle;
};

/**
 * Creates glass card styles with different elevation levels
 */
export const createGlassCardStyle = (
  elevation: 'low' | 'medium' | 'high' = 'medium',
  variant: GlassVariant = 'default'
): ViewStyle => {
  const elevationMap = {
    low: { depth: 1 as GlassDepth, borderRadius: 12 },
    medium: { depth: 2 as GlassDepth, borderRadius: 16 },
    high: { depth: 3 as GlassDepth, borderRadius: 20 },
  };

  return createGlassStyle({
    variant,
    ...elevationMap[elevation],
  });
};

/**
 * Utility to merge glass styles with custom overrides
 */
export const mergeGlassStyles = (
  baseGlassProps: BaseGlassProps,
  customStyle: ViewStyle = {}
): ViewStyle => {
  const glassStyle = createGlassStyle(baseGlassProps);
  return { ...glassStyle, ...customStyle };
};

/**
 * Creates theme-aware glass styles
 */
export const createThemedGlassStyle = (
  baseProps: BaseGlassProps,
  isDarkMode = false
): ViewStyle => {
  if (isDarkMode) {
    // Adjust for dark mode - use lighter variants
    const { variant = 'default', ...otherProps } = baseProps;
    const adjustedVariant: GlassVariant =
      variant === 'darker' ? 'default' : 'lighter';
    return createGlassStyle({ ...otherProps, variant: adjustedVariant });
  }

  return createGlassStyle(baseProps);
};

/**
 * Utility for responsive glass styles based on screen size
 */
export const createResponsiveGlassStyle = (
  baseProps: BaseGlassProps,
  screenWidth: number
): ViewStyle => {
  const isTablet = screenWidth > 768;
  const isMobile = screenWidth <= 480;

  const adjustedProps = { ...baseProps };

  if (isTablet) {
    // Larger blur and border radius for tablets
    adjustedProps.borderRadius =
      (baseProps.borderRadius || DEFAULT_GLASS_CONFIG.borderRadius) * 1.2;
    adjustedProps.blurIntensity =
      (baseProps.blurIntensity || DEFAULT_GLASS_CONFIG.blurIntensity) * 1.1;
  } else if (isMobile) {
    // Smaller blur and border radius for small screens
    adjustedProps.borderRadius =
      (baseProps.borderRadius || DEFAULT_GLASS_CONFIG.borderRadius) * 0.8;
    adjustedProps.blurIntensity =
      (baseProps.blurIntensity || DEFAULT_GLASS_CONFIG.blurIntensity) * 0.9;
  }

  return createGlassStyle(adjustedProps);
};

/**
 * Animation-ready glass styles for transitions
 */
export const createAnimatedGlassStyle = (
  baseProps: BaseGlassProps,
  animationProgress = 1
): ViewStyle => {
  const baseStyle = createGlassStyle(baseProps);

  const currentOpacity =
    typeof baseStyle.opacity === 'number' ? baseStyle.opacity : 1;

  return {
    ...baseStyle,
    opacity: currentOpacity * animationProgress,
    transform: [
      { scale: 0.9 + 0.1 * animationProgress },
      { translateY: (1 - animationProgress) * 10 },
    ],
  };
};

// Color utility functions
export const hexToRgba = (hex: string, alpha: number): string => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export const adjustOpacity = (color: string, newOpacity: number): string => {
  return color.replace(/[\d.]+\)$/, `${newOpacity})`);
};

// Validation utilities
export const isValidGlassVariant = (
  variant: string
): variant is GlassVariant => {
  return [
    'default',
    'lighter',
    'darker',
    'subtle',
    'primary',
    'prominent',
    'light',
    'medium',
    'dark',
  ].includes(variant);
};

export const isValidGlassDepth = (
  depth: string | number
): depth is GlassDepth => {
  return [1, 2, 3, 4, 5, 'shallow', 'medium', 'deep', 'deeper'].includes(
    depth as GlassDepth
  );
};

// Constants for easy import
export const GLASS_COLORS = {
  WHITE_10: 'rgba(255, 255, 255, 0.1)',
  WHITE_15: 'rgba(255, 255, 255, 0.15)',
  WHITE_20: 'rgba(255, 255, 255, 0.2)',
  WHITE_25: 'rgba(255, 255, 255, 0.25)',
  WHITE_30: 'rgba(255, 255, 255, 0.3)',
  WHITE_35: 'rgba(255, 255, 255, 0.35)',
  WHITE_40: 'rgba(255, 255, 255, 0.4)',
  BLACK_10: 'rgba(0, 0, 0, 0.1)',
  BLACK_20: 'rgba(0, 0, 0, 0.2)',
  BLACK_30: 'rgba(0, 0, 0, 0.3)',
  BLACK_40: 'rgba(0, 0, 0, 0.4)',
} as const;

// Animation configurations
export const GLASS_ANIMATIONS = {
  fadeIn: {
    duration: 200,
  },
  fadeOut: {
    duration: 150,
  },
  slideIn: {
    duration: 250,
  },
  slideOut: {
    duration: 200,
  },
  scaleIn: {
    duration: 200,
  },
  scaleOut: {
    duration: 150,
  },
} as const;

// Helper types for position calculation
interface PositionCandidate {
  placement: 'top' | 'bottom' | 'left' | 'right';
  position: Position;
  arrowPosition: 'top' | 'bottom' | 'left' | 'right';
}

// Constants for position calculation
const DEFAULT_SCREEN_WIDTH = 400;
const DEFAULT_SCREEN_HEIGHT = 800;
const POSITION_OFFSET = 8;

/**
 * Generate all possible position candidates for tooltip placement
 */
const generatePositionCandidates = (
  triggerPosition: Position,
  triggerSize: Size,
  contentSize: Size
): PositionCandidate[] => [
  {
    placement: 'bottom',
    position: {
      x: triggerPosition.x + triggerSize.width / 2 - contentSize.width / 2,
      y: triggerPosition.y + triggerSize.height + POSITION_OFFSET,
    },
    arrowPosition: 'top',
  },
  {
    placement: 'top',
    position: {
      x: triggerPosition.x + triggerSize.width / 2 - contentSize.width / 2,
      y: triggerPosition.y - contentSize.height - POSITION_OFFSET,
    },
    arrowPosition: 'bottom',
  },
  {
    placement: 'right',
    position: {
      x: triggerPosition.x + triggerSize.width + POSITION_OFFSET,
      y: triggerPosition.y + triggerSize.height / 2 - contentSize.height / 2,
    },
    arrowPosition: 'left',
  },
  {
    placement: 'left',
    position: {
      x: triggerPosition.x - contentSize.width - POSITION_OFFSET,
      y: triggerPosition.y + triggerSize.height / 2 - contentSize.height / 2,
    },
    arrowPosition: 'right',
  },
];

/**
 * Check if a position fits within screen bounds
 */
const positionFitsOnScreen = (params: {
  position: Position;
  contentSize: Size;
  screenMargin: number;
  screenWidth?: number;
  screenHeight?: number;
}): boolean => {
  const {
    position,
    contentSize,
    screenMargin,
    screenWidth = DEFAULT_SCREEN_WIDTH,
    screenHeight = DEFAULT_SCREEN_HEIGHT,
  } = params;

  const fitsHorizontally =
    position.x >= screenMargin &&
    position.x + contentSize.width <= screenWidth - screenMargin;

  const fitsVertically =
    position.y >= screenMargin &&
    position.y + contentSize.height <= screenHeight - screenMargin;

  return fitsHorizontally && fitsVertically;
};

/**
 * Clamp position to screen bounds
 */
const clampPositionToScreen = (params: {
  position: Position;
  contentSize: Size;
  screenMargin: number;
  screenWidth?: number;
  screenHeight?: number;
}): Position => {
  const {
    position,
    contentSize,
    screenMargin,
    screenWidth = DEFAULT_SCREEN_WIDTH,
    screenHeight = DEFAULT_SCREEN_HEIGHT,
  } = params;

  return {
    x: Math.max(
      screenMargin,
      Math.min(screenWidth - contentSize.width - screenMargin, position.x)
    ),
    y: Math.max(
      screenMargin,
      Math.min(screenHeight - contentSize.height - screenMargin, position.y)
    ),
  };
};

/**
 * Calculates optimal position for tooltips and popovers
 */
export const calculateOptimalPosition = (
  triggerPosition: Position,
  triggerSize: Size,
  contentSize: Size,
  screenMargin = 16
): {
  position: Position;
  arrowPosition: 'top' | 'bottom' | 'left' | 'right';
} => {
  const positions = generatePositionCandidates(
    triggerPosition,
    triggerSize,
    contentSize
  );

  // Find the first position that fits within screen bounds
  for (const candidate of positions) {
    if (
      positionFitsOnScreen({
        position: candidate.position,
        contentSize,
        screenMargin,
      })
    ) {
      return {
        position: candidate.position,
        arrowPosition: candidate.arrowPosition,
      };
    }
  }

  // Fallback to bottom position with clamping
  const fallbackCandidate = positions[0];
  if (!fallbackCandidate) {
    return {
      position: { x: screenMargin, y: screenMargin },
      arrowPosition: 'bottom',
    };
  }

  const clampedPosition = clampPositionToScreen({
    position: fallbackCandidate.position,
    contentSize,
    screenMargin,
  });

  return {
    position: clampedPosition,
    arrowPosition: fallbackCandidate.arrowPosition,
  };
};

/**
 * Alias for createGlassStyle for backward compatibility
 */
export const getGlassStyle = createGlassStyle;

// Date utility functions for GlassDatePicker
export const formatDate = (date: Date, format = 'YYYY-MM-DD'): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return format
    .replace('YYYY', String(year))
    .replace('MM', month)
    .replace('DD', day);
};

export const getDaysInMonth = (year: number, month: number): number => {
  return new Date(year, month, 0).getDate();
};

export const getFirstDayOfMonth = (year: number, month: number): number => {
  return new Date(year, month - 1, 1).getDay();
};

export const isSameDay = (date1: Date, date2: Date): boolean => {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
};

export const isDateInRange = (
  date: Date,
  startDate: Date,
  endDate: Date
): boolean => {
  const time = date.getTime();
  return time >= startDate.getTime() && time <= endDate.getTime();
};

// Time utility functions for GlassTimePicker
function formatTimeInternal(
  dateOrHours: Date | number,
  minutesOrFormat: number | '12h' | '24h',
  format?: '12h' | '24h'
): string {
  let hours: number;
  let minutes: number;
  let timeFormat: '12h' | '24h';

  if (dateOrHours instanceof Date) {
    hours = dateOrHours.getHours();
    minutes = dateOrHours.getMinutes();
    timeFormat = minutesOrFormat as '12h' | '24h';
  } else {
    hours = dateOrHours;
    minutes = minutesOrFormat as number;
    timeFormat = format || '24h';
  }

  if (timeFormat === '12h') {
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
    return `${displayHours}:${String(minutes).padStart(2, '0')} ${period}`;
  }

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

// Export the overloaded function with the expected name
export const formatTime = formatTimeInternal;
