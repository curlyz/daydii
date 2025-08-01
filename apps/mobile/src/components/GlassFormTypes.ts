import { TextInputProps, ViewStyle, TextStyle } from 'react-native';
import { GlassVariant, GlassDepth } from './GlassCard';

// Base form component props that all glass form components share
export interface BaseGlassFormProps {
  variant?: GlassVariant;
  depth?: GlassDepth;
  style?: ViewStyle;
  disabled?: boolean;
  error?: boolean;
  errorMessage?: string;
  label?: string;
  required?: boolean;
  testID?: string;
}

// Input-specific props extending React Native TextInputProps
export interface GlassInputProps extends BaseGlassFormProps, Omit<TextInputProps, 'style'> {
  inputStyle?: TextStyle;
  containerStyle?: ViewStyle;
  labelStyle?: TextStyle;
  errorStyle?: TextStyle;
  floatingLabel?: boolean;
  showClearButton?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  characterLimit?: number;
  showCharacterCount?: boolean;
}

// TextArea-specific props
export interface GlassTextAreaProps extends GlassInputProps {
  minHeight?: number;
  maxHeight?: number;
  autoExpand?: boolean;
  rows?: number;
}

// Search input props
export interface GlassSearchInputProps extends Omit<GlassInputProps, 'leftIcon'> {
  onSearch?: (query: string) => void;
  showCancelButton?: boolean;
  cancelButtonText?: string;
  searchIconColor?: string;
}

// Switch props
export interface GlassSwitchProps extends BaseGlassFormProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  size?: 'small' | 'medium' | 'large';
  activeColor?: string;
  inactiveColor?: string;
  thumbColor?: string;
  animated?: boolean;
}

// Slider props
export interface GlassSliderProps extends BaseGlassFormProps {
  value: number;
  onValueChange: (value: number) => void;
  minimumValue?: number;
  maximumValue?: number;
  step?: number;
  trackColor?: string;
  thumbColor?: string;
  minimumTrackColor?: string;
  maximumTrackColor?: string;
  showLabels?: boolean;
  formatLabel?: (value: number) => string;
}

// Checkbox props
export interface GlassCheckboxProps extends BaseGlassFormProps {
  checked: boolean;
  onValueChange: (checked: boolean) => void;
  size?: 'small' | 'medium' | 'large';
  checkColor?: string;
  uncheckedColor?: string;
  title?: string;
  titleStyle?: TextStyle;
  containerStyle?: ViewStyle;
}

// Radio button props
export interface GlassRadioOption {
  label: string;
  value: string | number;
  disabled?: boolean;
}

export interface GlassRadioProps extends BaseGlassFormProps {
  options: GlassRadioOption[];
  selectedValue: string | number | null;
  onValueChange: (value: string | number) => void;
  direction?: 'row' | 'column';
  size?: 'small' | 'medium' | 'large';
  selectedColor?: string;
  unselectedColor?: string;
  spacing?: number;
}

// Validation states
export type ValidationState = 'valid' | 'invalid' | 'warning' | 'pending';

// Animation configurations
export interface GlassFormAnimations {
  focusAnimation?: boolean;
  errorAnimation?: boolean;
  labelAnimation?: boolean;
  duration?: number;
}

// Common glass form styles
export interface GlassFormStyles {
  // Base glass styling that matches existing GlassCard patterns
  baseBackground: string;
  focusBackground: string;
  errorBackground: string;
  
  // Border colors
  baseBorder: string;
  focusBorder: string;
  errorBorder: string;
  
  // Text colors
  textColor: string;
  placeholderColor: string;
  labelColor: string;
  errorTextColor: string;
  
  // Dimensions
  minHeight: number;
  borderRadius: number;
  borderWidth: number;
}

// Default form styles matching the glass design system
export const defaultGlassFormStyles: GlassFormStyles = {
  baseBackground: 'rgba(255, 255, 255, 0.1)',
  focusBackground: 'rgba(255, 255, 255, 0.2)',
  errorBackground: 'rgba(255, 59, 48, 0.1)',
  
  baseBorder: 'rgba(255, 255, 255, 0.2)',
  focusBorder: 'rgba(59, 130, 246, 0.5)',
  errorBorder: 'rgba(255, 59, 48, 0.5)',
  
  textColor: '#FFFFFF',
  placeholderColor: 'rgba(255, 255, 255, 0.6)',
  labelColor: 'rgba(255, 255, 255, 0.8)',
  errorTextColor: '#FF3B30',
  
  minHeight: 50,
  borderRadius: 12,
  borderWidth: 1,
};

// Utility function to get form styles based on state
export const getGlassFormStyles = (
  focused: boolean,
  hasError: boolean,
  disabled: boolean,
  variant: GlassVariant = 'default'
): Partial<GlassFormStyles> => {
  const styles = { ...defaultGlassFormStyles };
  
  if (disabled) {
    return {
      ...styles,
      baseBackground: 'rgba(255, 255, 255, 0.05)',
      textColor: 'rgba(255, 255, 255, 0.3)',
      placeholderColor: 'rgba(255, 255, 255, 0.2)',
    };
  }
  
  if (hasError) {
    return {
      ...styles,
      baseBackground: styles.errorBackground,
      baseBorder: styles.errorBorder,
    };
  }
  
  if (focused) {
    return {
      ...styles,
      baseBackground: styles.focusBackground,
      baseBorder: styles.focusBorder,
    };
  }
  
  // Variant-specific overrides
  if (variant === 'primary') {
    styles.baseBackground = 'rgba(59, 130, 246, 0.15)';
    styles.baseBorder = 'rgba(96, 165, 250, 0.3)';
  }
  
  return styles;
};