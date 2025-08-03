import { useMemo } from 'react';

/**
 * Hook that provides STABLE UI colors to prevent render loops
 * Fixed: Generates colors once and caches them to prevent crash
 */
export const useUIColors = () => {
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

      // Style objects for common UI patterns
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

      text: {
        primary: staticColors.primary,
        active: staticColors.active,
        disabled: staticColors.disabled,
        success: staticColors.success,
        warning: staticColors.warning,
        error: staticColors.error,
      },

      border: {
        primary: staticColors.primary,
        active: staticColors.active,
        focus: staticColors.focus,
        error: staticColors.error,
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
