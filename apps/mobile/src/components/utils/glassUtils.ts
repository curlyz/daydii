import { Dimensions } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface Position {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface GlassAnimationConfig {
  duration: number;
  easing: 'ease-in-out' | 'ease-in' | 'ease-out' | 'linear';
  delay?: number;
}

/**
 * Smart positioning utility for popovers and tooltips
 */
export const calculateOptimalPosition = (
  triggerPosition: Position,
  triggerSize: Size,
  contentSize: Size,
  screenMargin: number = 16
): { position: Position; arrowPosition: 'top' | 'bottom' | 'left' | 'right' } => {
  const spaceAbove = triggerPosition.y;
  const spaceBelow = SCREEN_HEIGHT - (triggerPosition.y + triggerSize.height);
  const spaceLeft = triggerPosition.x;
  const spaceRight = SCREEN_WIDTH - (triggerPosition.x + triggerSize.width);

  // Prefer showing below the trigger
  if (spaceBelow >= contentSize.height + screenMargin) {
    return {
      position: {
        x: Math.max(
          screenMargin,
          Math.min(
            SCREEN_WIDTH - contentSize.width - screenMargin,
            triggerPosition.x + triggerSize.width / 2 - contentSize.width / 2
          )
        ),
        y: triggerPosition.y + triggerSize.height + 8,
      },
      arrowPosition: 'top',
    };
  }

  // Show above if there's more space
  if (spaceAbove >= contentSize.height + screenMargin) {
    return {
      position: {
        x: Math.max(
          screenMargin,
          Math.min(
            SCREEN_WIDTH - contentSize.width - screenMargin,
            triggerPosition.x + triggerSize.width / 2 - contentSize.width / 2
          )
        ),
        y: triggerPosition.y - contentSize.height - 8,
      },
      arrowPosition: 'bottom',
    };
  }

  // Show to the right if there's space
  if (spaceRight >= contentSize.width + screenMargin) {
    return {
      position: {
        x: triggerPosition.x + triggerSize.width + 8,
        y: Math.max(
          screenMargin,
          Math.min(
            SCREEN_HEIGHT - contentSize.height - screenMargin,
            triggerPosition.y + triggerSize.height / 2 - contentSize.height / 2
          )
        ),
      },
      arrowPosition: 'left',
    };
  }

  // Show to the left as fallback
  return {
    position: {
      x: triggerPosition.x - contentSize.width - 8,
      y: Math.max(
        screenMargin,
        Math.min(
          SCREEN_HEIGHT - contentSize.height - screenMargin,
          triggerPosition.y + triggerSize.height / 2 - contentSize.height / 2
        )
      ),
    },
    arrowPosition: 'right',
  };
};

/**
 * Glass style variants for consistent theming
 */
export const getGlassStyle = (
  variant: 'light' | 'medium' | 'dark' | 'primary' = 'medium',
  depth: number = 2
) => {
  const baseStyle = {
    borderRadius: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 4,
  };

  const depthMultiplier = Math.max(1, Math.min(5, depth)) / 5;

  switch (variant) {
    case 'light':
      return {
        ...baseStyle,
        backgroundColor: `rgba(255, 255, 255, ${0.05 + 0.15 * depthMultiplier})`,
        borderColor: `rgba(255, 255, 255, ${0.1 + 0.2 * depthMultiplier})`,
        shadowOpacity: 0.1 + 0.1 * depthMultiplier,
      };
    case 'medium':
      return {
        ...baseStyle,
        backgroundColor: `rgba(255, 255, 255, ${0.1 + 0.15 * depthMultiplier})`,
        borderColor: `rgba(255, 255, 255, ${0.2 + 0.2 * depthMultiplier})`,
        shadowOpacity: 0.15 + 0.1 * depthMultiplier,
      };
    case 'dark':
      return {
        ...baseStyle,
        backgroundColor: `rgba(0, 0, 0, ${0.2 + 0.2 * depthMultiplier})`,
        borderColor: `rgba(255, 255, 255, ${0.1 + 0.1 * depthMultiplier})`,
        shadowOpacity: 0.3 + 0.2 * depthMultiplier,
      };
    case 'primary':
      return {
        ...baseStyle,
        backgroundColor: `rgba(59, 130, 246, ${0.2 + 0.2 * depthMultiplier})`,
        borderColor: `rgba(96, 165, 250, ${0.3 + 0.2 * depthMultiplier})`,
        shadowOpacity: 0.2 + 0.1 * depthMultiplier,
      };
    default:
      return baseStyle;
  }
};

/**
 * Date utilities for DatePicker
 */
export const formatDate = (date: Date, format: 'full' | 'short' | 'minimal' = 'short'): string => {
  const options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: format === 'full' ? 'long' : format === 'short' ? 'short' : 'numeric',
    day: 'numeric',
  };
  
  return date.toLocaleDateString(undefined, options);
};

export const formatTime = (date: Date, format: '12h' | '24h' = '12h'): string => {
  const options: Intl.DateTimeFormatOptions = {
    hour: 'numeric',
    minute: '2-digit',
    hour12: format === '12h',
  };
  
  return date.toLocaleTimeString(undefined, options);
};

export const getDaysInMonth = (year: number, month: number): number => {
  return new Date(year, month + 1, 0).getDate();
};

export const getFirstDayOfMonth = (year: number, month: number): number => {
  return new Date(year, month, 1).getDay();
};

export const isSameDay = (date1: Date, date2: Date): boolean => {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
};

export const isDateInRange = (date: Date, start: Date, end: Date): boolean => {
  return date >= start && date <= end;
};

export const addDays = (date: Date, days: number): Date => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

/**
 * Touch handling utilities
 */
export const isPointInBounds = (
  point: Position,
  bounds: { x: number; y: number; width: number; height: number }
): boolean => {
  return (
    point.x >= bounds.x &&
    point.x <= bounds.x + bounds.width &&
    point.y >= bounds.y &&
    point.y <= bounds.y + bounds.height
  );
};

/**
 * Animation timing functions
 */
export const GLASS_ANIMATIONS = {
  slideIn: { duration: 300, easing: 'ease-out' as const },
  slideOut: { duration: 250, easing: 'ease-in' as const },
  fadeIn: { duration: 200, easing: 'ease-out' as const },
  fadeOut: { duration: 150, easing: 'ease-in' as const },
  scale: { duration: 250, easing: 'ease-in-out' as const },
} satisfies Record<string, GlassAnimationConfig>;

/**
 * Haptic feedback patterns (requires expo-haptics)
 */
export const HAPTIC_PATTERNS = {
  light: 'light',
  medium: 'medium',
  heavy: 'heavy',
  selection: 'selection',
  impact: 'impact',
  notification: 'notification',
} as const;

export type HapticPattern = keyof typeof HAPTIC_PATTERNS;

/**
 * Screen dimension utilities
 */
export const SCREEN_DIMENSIONS = {
  width: SCREEN_WIDTH,
  height: SCREEN_HEIGHT,
  isSmallScreen: SCREEN_WIDTH < 375,
  isMediumScreen: SCREEN_WIDTH >= 375 && SCREEN_WIDTH < 414,
  isLargeScreen: SCREEN_WIDTH >= 414,
} as const;