import { useMemo } from 'react';

// TypeScript interface for useUIColors return type
export interface UIColors {
  // Core colors
  primary: string;
  secondary: string;
  active: string;
  focus: string;
  disabled: string;
  success: string;
  warning: string;
  error: string;
  backgroundPrimary: string;
  backgroundColors: string[];
  accent: string;
  subtle: string;

  // Missing properties needed by components
  background: string;
  surface: {
    elevated: string;
    primary: string;
    secondary: string;
  };
  foreground: string;
  mutedForeground: string;
  destructive: string;
  muted: string;
  borderFlat: string;

  // Glass-specific properties for glass components
  glassBackground: string;
  glassBorder: string;
  textPrimary: string;

  // Flat properties
  textFlat: string;
  textSecondary: string;
  textMuted: string;

  // Nested structures
  text: {
    primary: string;
    secondary: string;
    tertiary: string;
    inverse: string;
  };

  border: {
    primary: string;
    active: string;
    focus: string;
    error: string;
  };

  // Colors object that components expect to access nested properties from
  colors: {
    primary: {
      primary: string;
      secondary: string;
    };
    secondary: {
      primary: string;
      secondary: string;
    };
    accent: {
      primary: string;
      secondary: string;
    };
    surface: string;
    background: string;
  };

  button: {
    primary: {
      backgroundColor: string;
      borderColor: string;
    };
    secondary: {
      backgroundColor: string;
      borderColor: string;
    };
    disabled: {
      backgroundColor: string;
      borderColor: string;
    };
  };

  icon: {
    primary: string;
    active: string;
    disabled: string;
  };
}

/**
 * Hook that provides STABLE UI colors to prevent render loops
 * Fixed: Generates colors once and caches them to prevent crash
 *
 * @returns UIColors object with all necessary color properties for components
 */
export const useUIColors = (): UIColors => {
  return useMemo(() => {
    // Generate static colors instead of dynamic ones to prevent infinite loops
    const staticColors = {
      primary: '#ff6b35', // Fixed orange primary
      secondary: '#1e3a8a', // Fixed blue secondary
      active: '#059669', // Fixed green active
      focus: '#5b21b6', // Fixed purple focus
      disabled: '#6b7280', // Fixed gray disabled
      success: '#059669', // Fixed green success
      warning: '#f59e0b', // Fixed amber warning
      error: '#dc2626', // Fixed red error
      backgroundPrimary: '#1e293b', // Fixed dark background
      backgroundColors: ['#1e293b', '#334155'], // Fixed background array
      accent: '#4f46e5', // Fixed purple accent
      subtle: '#6b7280', // Fixed gray subtle
    };

    return {
      // Individual color getters - now stable
      ...staticColors,

      // Missing properties needed by components
      background: '#1e293b', // Dark background
      surface: {
        elevated: 'rgba(0, 0, 0, 0.8)', // Elevated surface for overlays
        primary: '#1e293b', // Primary surface
        secondary: '#334155', // Secondary surface
      },
      foreground: '#ffffff', // Primary foreground text
      mutedForeground: '#9ca3af', // Muted foreground text
      destructive: '#dc2626', // Destructive/danger color
      muted: '#6b7280', // Muted elements
      borderFlat: '#374151', // Border color for dark theme

      // Glass-specific properties for glass components
      glassBackground: 'rgba(255, 255, 255, 0.08)', // Standard glass background
      glassBorder: 'rgba(255, 255, 255, 0.15)', // Standard glass border
      textPrimary: '#ffffff', // Primary text color

      // Flat properties for simple component usage (CreateClub, etc.)
      textFlat: '#ffffff', // Primary text color for dark theme
      textSecondary: '#9ca3af', // Secondary text color
      textMuted: '#6b7280', // Muted text color

      // Nested structure for complex components (Focus, Performance, etc.)
      text: {
        primary: '#ffffff',
        secondary: '#9ca3af',
        tertiary: '#6b7280',
        inverse: '#000000',
      },

      border: {
        primary: staticColors.primary,
        active: staticColors.active,
        focus: staticColors.focus,
        error: staticColors.error,
      },

      // Colors object for components expecting nested access patterns
      colors: {
        primary: {
          primary: staticColors.primary,
          secondary: '#ef4444', // Lighter red variant
        },
        secondary: {
          primary: staticColors.secondary,
          secondary: '#3b82f6', // Lighter blue variant
        },
        accent: {
          primary: staticColors.accent,
          secondary: '#6366f1',
        },
        surface: '#1e293b',
        background: '#1e293b',
      },

      // Style objects for common UI patterns (backward compatibility)
      button: {
        primary: {
          backgroundColor: staticColors.primary,
          borderColor: staticColors.primary,
        },
        secondary: {
          backgroundColor: 'transparent',
          borderColor: staticColors.secondary,
        },
        disabled: {
          backgroundColor: staticColors.disabled,
          borderColor: staticColors.disabled,
        },
      },

      icon: {
        primary: staticColors.primary,
        active: staticColors.active,
        disabled: staticColors.disabled,
      },
    };
  }, []); // Empty dependency array now safe since colors are static
};

/**
 * Hook for getting specific color types with stable values
 */
export const useColor = (
  type:
    | 'primary'
    | 'secondary'
    | 'active'
    | 'focus'
    | 'disabled'
    | 'success'
    | 'warning'
    | 'error'
) => {
  return useMemo(() => {
    // Static color mappings to prevent render loops
    const colorMap = {
      primary: '#ff6b35',
      secondary: '#1e3a8a',
      active: '#059669',
      focus: '#5b21b6',
      disabled: '#6b7280',
      success: '#059669',
      warning: '#f59e0b',
      error: '#dc2626',
    };

    return colorMap[type] || colorMap.primary;
  }, [type]);
};

export default useUIColors;
