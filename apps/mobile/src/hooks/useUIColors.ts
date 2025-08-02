import { useMemo } from 'react';
import {
  getPrimaryActionColor,
  getSecondaryActionColor,
  getActiveStateColor,
  getFocusStateColor,
  getDisabledStateColor,
  getSuccessStateColor,
  getWarningStateColor,
  getErrorStateColor,
  getUIColors,
} from '../constants/sleepColors';

/**
 * Hook that provides dynamic UI colors based on current background
 * Updates automatically when background changes
 */
export const useUIColors = () => {
  return useMemo(() => {
    const colors = getUIColors();

    return {
      // Individual color getters
      primary: getPrimaryActionColor(),
      secondary: getSecondaryActionColor(),
      active: getActiveStateColor(),
      focus: getFocusStateColor(),
      disabled: getDisabledStateColor(),
      success: getSuccessStateColor(),
      warning: getWarningStateColor(),
      error: getErrorStateColor(),

      // Full color palette
      ...colors,

      // Style objects for common UI patterns
      button: {
        primary: {
          backgroundColor: getPrimaryActionColor(),
          borderColor: getPrimaryActionColor(),
        },
        secondary: {
          backgroundColor: 'transparent',
          borderColor: getSecondaryActionColor(),
        },
        disabled: {
          backgroundColor: getDisabledStateColor(),
          borderColor: getDisabledStateColor(),
        },
      },

      text: {
        primary: getPrimaryActionColor(),
        active: getActiveStateColor(),
        disabled: getDisabledStateColor(),
        success: getSuccessStateColor(),
        warning: getWarningStateColor(),
        error: getErrorStateColor(),
      },

      border: {
        primary: getPrimaryActionColor(),
        active: getActiveStateColor(),
        focus: getFocusStateColor(),
        error: getErrorStateColor(),
      },

      icon: {
        primary: getPrimaryActionColor(),
        active: getActiveStateColor(),
        disabled: getDisabledStateColor(),
      },
    };
  }, []); // Empty dependency array since colors update internally
};

/**
 * Hook for getting specific color types with fallbacks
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
    switch (type) {
      case 'primary':
        return getPrimaryActionColor();
      case 'secondary':
        return getSecondaryActionColor();
      case 'active':
        return getActiveStateColor();
      case 'focus':
        return getFocusStateColor();
      case 'disabled':
        return getDisabledStateColor();
      case 'success':
        return getSuccessStateColor();
      case 'warning':
        return getWarningStateColor();
      case 'error':
        return getErrorStateColor();
      default:
        return getPrimaryActionColor();
    }
  }, [type]);
};

export default useUIColors;
