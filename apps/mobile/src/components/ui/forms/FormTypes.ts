/**
 * Form component type definitions for the Glass Design System.
 *
 * This module defines TypeScript interfaces and types for all form-related
 * components in the Glass design system, ensuring consistent theming,
 * behavior, and accessibility across the application.
 *
 * @fileoverview Glass Design System form component types
 * @author Daydii Development Team
 */

import React from 'react';
import { ViewStyle, TextStyle, ImageStyle } from 'react-native';

/**
 * Visual variant types for glass components.
 * Controls the intensity and style of the glassmorphism effect.
 */
export type GlassVariant =
  | 'default'
  | 'lighter'
  | 'darker'
  | 'subtle'
  | 'primary'
  | 'prominent'
  | 'light'
  | 'medium'
  | 'dark';
/**
 * Depth levels for glass component layering.
 * Controls shadow depth and visual hierarchy.
 *
 * - Numeric values (1-5): Precise depth control
 * - String values: Semantic depth levels for common use cases
 */
export type GlassDepth =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 'shallow'
  | 'medium'
  | 'deep'
  | 'deeper';

/**
 * Color scheme interface for glass component theming.
 * Provides consistent color definitions across all glass components.
 *
 * @interface GlassColorScheme
 */
export interface GlassColorScheme {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  border: string;
  shadow: string;
}

/**
 * Base properties shared by all glass components.
 *
 * @interface BaseGlassProps
 * @example
 * ```typescript
 * const glassProp: BaseGlassProps = {
 *   variant: 'primary',
 *   depth: 2,
 *   blurIntensity: 20,
 *   borderRadius: 12
 * };
 * ```
 */
export interface BaseGlassProps {
  /** Visual variant controlling glassmorphism intensity (default: 'default') */
  variant?: GlassVariant;
  /** Depth level for shadow and layering effects (default: 2) */
  depth?: GlassDepth;
  /** Custom styles to apply to the component */
  style?: ViewStyle;
  /** Blur intensity for backdrop filter effect (0-100, default: 20) */
  blurIntensity?: number;
  /** Overall opacity of the glass effect (0-1, default: 0.95) */
  opacity?: number;
  /** Border radius in pixels (default: 12) */
  borderRadius?: number;
  /** Shadow color (default: varies by theme) */
  shadowColor?: string;
  /** Shadow opacity (0-1, default: 0.25) */
  shadowOpacity?: number;
  /** Shadow blur radius in pixels (default: 8) */
  shadowRadius?: number;
  /** Shadow offset from component */
  shadowOffset?: {
    /** Horizontal shadow offset */
    width: number;
    /** Vertical shadow offset */
    height: number;
  };
}

/**
 * Base properties for all glass form components.
 * Extends BaseGlassProps with form-specific functionality.
 *
 * @interface BaseGlassFormProps
 * @extends BaseGlassProps
 */
export interface BaseGlassFormProps extends BaseGlassProps {
  /** Whether the form field has a validation error */
  error?: boolean;
  /** Error message to display when error is true */
  errorMessage?: string;
  /** Label text for the form field */
  label?: string;
  /** Whether the field is required for form submission */
  required?: boolean;
  /** Whether the field is disabled and non-interactive */
  disabled?: boolean;
}

/**
 * Properties for the GlassInput component.
 *
 * Provides a fully-featured text input with glassmorphism design,
 * floating labels, validation, and accessibility support.
 *
 * @interface GlassInputProps
 * @extends BaseGlassFormProps
 * @example
 * ```typescript
 * <GlassInput
 *   label="Email Address"
 *   value={email}
 *   onChangeText={setEmail}
 *   keyboardType="email-address"
 *   required
 *   error={!isValidEmail(email)}
 *   errorMessage="Please enter a valid email address"
 *   floatingLabel
 *   showClearButton
 * />
 * ```
 */
export interface GlassInputProps extends BaseGlassFormProps {
  /** Current value of the input field */
  value?: string;
  /** Callback fired when text changes */
  onChangeText?: (text: string) => void;
  /** Placeholder text when input is empty */
  placeholder?: string;
  /** Color of the placeholder text */
  placeholderTextColor?: string;
  /** Whether the input is editable (default: true) */
  editable?: boolean;
  /** Maximum number of characters allowed */
  maxLength?: number;
  /** Auto-capitalization behavior */
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  /** Whether to enable auto-correct (default: true) */
  autoCorrect?: boolean;
  /** Virtual keyboard type to display */
  keyboardType?:
    | 'default'
    | 'email-address'
    | 'numeric'
    | 'phone-pad'
    | 'decimal-pad';
  /** Whether to hide text input (for passwords) */
  secureTextEntry?: boolean;
  /** Return key button type on keyboard */
  returnKeyType?: 'done' | 'go' | 'next' | 'search' | 'send';
  /** Callback fired when return key is pressed */
  onSubmitEditing?: () => void;
  /** Callback fired when input gains focus */
  onFocus?: () => void;
  /** Callback fired when input loses focus */
  onBlur?: () => void;

  // Glass-specific enhancement props
  /** Whether to use floating label animation (default: true) */
  floatingLabel?: boolean;
  /** Whether to show clear button when text is present (default: true) */
  showClearButton?: boolean;
  /** Icon component to display on the left side */
  leftIcon?: React.ReactNode;
  /** Icon component to display on the right side */
  rightIcon?: React.ReactNode;
  /** Character limit for input validation */
  characterLimit?: number;
  /** Whether to display character count (default: false) */
  showCharacterCount?: boolean;
  /** Styles for the outer container */
  containerStyle?: ViewStyle;
  /** Styles for the text input element */
  inputStyle?: TextStyle;
  /** Styles for the label text */
  labelStyle?: TextStyle;
  /** Styles for error message text */
  errorStyle?: TextStyle;
  /** Test identifier for automated testing */
  testID?: string;
}

export interface GlassTextAreaProps extends BaseGlassFormProps {
  value?: string;
  onChangeText?: (text: string) => void;
  placeholder?: string;
  placeholderTextColor?: string;
  multiline?: boolean;
  numberOfLines?: number;
  maxLength?: number;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  autoCorrect?: boolean;
  onFocus?: () => void;
  onBlur?: () => void;
  floatingLabel?: boolean;
  showClearButton?: boolean;
  clearButtonColor?: string;
  characterLimit?: number;
  showCharacterCount?: boolean;
  minHeight?: number;
  maxHeight?: number;
  autoExpand?: boolean;
  rows?: number;
  containerStyle?: ViewStyle;
  inputStyle?: TextStyle;
  labelStyle?: TextStyle;
  errorStyle?: TextStyle;
  rightIcon?: React.ReactNode;
  testID?: string;
}

export interface GlassSearchInputProps extends GlassInputProps {
  onSearch?: (query: string) => void;
  onClear?: () => void;
  showClearButton?: boolean;
  showCancelButton?: boolean;
  cancelButtonText?: string;
  searchIconColor?: string;
  debounceMs?: number;
  suggestions?: string[];
  onSuggestionPress?: (suggestion: string) => void;
}

export interface GlassSwitchProps extends BaseGlassFormProps {
  value?: boolean;
  onValueChange?: (value: boolean) => void;
  activeColor?: string;
  inactiveColor?: string;
  thumbColor?: string;
  trackColor?: {
    false?: string;
    true?: string;
  };
  size?: 'small' | 'medium' | 'large';
  animated?: boolean;
  testID?: string;
}

export interface GlassInputBaseProps extends BaseGlassProps {
  value?: string;
  onChangeText?: (text: string) => void;
  placeholder?: string;
  placeholderTextColor?: string;
  editable?: boolean;
  multiline?: boolean;
  maxLength?: number;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  autoCorrect?: boolean;
  keyboardType?:
    | 'default'
    | 'email-address'
    | 'numeric'
    | 'phone-pad'
    | 'decimal-pad';
  secureTextEntry?: boolean;
  returnKeyType?: 'done' | 'go' | 'next' | 'search' | 'send';
  onSubmitEditing?: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
  error?: string;
  label?: string;
  required?: boolean;
  disabled?: boolean;
}

// Button types
export interface GlassButtonProps extends BaseGlassProps {
  title?: string;
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  icon?: string;
  iconPosition?: 'left' | 'right';
  size?: 'small' | 'medium' | 'large';
  fullWidth?: boolean;
  textStyle?: TextStyle;
  activeOpacity?: number;
}

// Toggle and selection types
export interface GlassToggleProps extends BaseGlassProps {
  value?: boolean;
  onValueChange?: (value: boolean) => void;
  disabled?: boolean;
  activeColor?: string;
  inactiveColor?: string;
  thumbColor?: string;
  trackColor?: {
    false?: string;
    true?: string;
  };
}

export interface GlassCheckboxProps extends BaseGlassProps {
  checked?: boolean;
  onPress?: () => void;
  onValueChange?: (value: boolean) => void;
  disabled?: boolean;
  color?: string;
  size?: 'small' | 'medium' | 'large';
  label?: string;
  labelStyle?: TextStyle;
  error?: boolean;
  errorMessage?: string;
  title?: string;
  checkColor?: string;
  uncheckedColor?: string;
  titleStyle?: TextStyle;
  containerStyle?: ViewStyle;
  testID?: string;
}

export interface GlassRadioProps extends BaseGlassFormProps {
  options: GlassRadioOption[];
  selectedValue?: string | number;
  onValueChange: (value: string | number) => void;
  direction?: 'column' | 'row';
  size?: 'small' | 'medium' | 'large';
  selectedColor?: string;
  unselectedColor?: string;
  spacing?: number;
  testID?: string;
}

// Picker and dropdown types
export interface GlassPickerOption {
  label: string;
  value: string | number;
  disabled?: boolean;
}

export interface GlassPickerProps extends BaseGlassProps {
  options: GlassPickerOption[];
  selectedValue?: string | number;
  onValueChange?: (value: string | number) => void;
  placeholder?: string;
  disabled?: boolean;
  searchable?: boolean;
  multiple?: boolean;
  maxHeight?: number;
}

// Slider types
export interface GlassSliderProps extends BaseGlassProps {
  value?: number;
  onValueChange?: (value: number) => void;
  minimumValue?: number;
  maximumValue?: number;
  step?: number;
  disabled?: boolean;
  error?: boolean;
  errorMessage?: string;
  label?: string;
  thumbColor?: string;
  minimumTrackColor?: string;
  maximumTrackColor?: string;
  showLabels?: boolean;
  formatLabel?: (value: number) => string;
  thumbStyle?: ViewStyle;
  trackStyle?: ViewStyle;
  minimumTrackTintColor?: string;
  maximumTrackTintColor?: string;
  thumbTintColor?: string;
  testID?: string;
}

// Date and time picker types
export interface GlassDatePickerProps extends BaseGlassProps {
  value?: Date;
  onChange?: (date: Date) => void;
  mode?: 'date' | 'time' | 'datetime';
  minimumDate?: Date;
  maximumDate?: Date;
  format?: string;
  placeholder?: string;
  disabled?: boolean;
  locale?: string;
}

// Progress indicators
export interface GlassProgressProps extends BaseGlassProps {
  progress?: number;
  indeterminate?: boolean;
  color?: string;
  backgroundColor?: string;
  height?: number;
  animated?: boolean;
  animationDuration?: number;
}

export interface GlassActivityIndicatorProps extends BaseGlassProps {
  size?: 'small' | 'large' | number;
  color?: string;
  animating?: boolean;
  hidesWhenStopped?: boolean;
}

// Layout types
export interface GlassContainerProps extends BaseGlassProps {
  children?: React.ReactNode;
  padding?: number;
  margin?: number;
  flex?: number;
  justifyContent?:
    | 'flex-start'
    | 'flex-end'
    | 'center'
    | 'space-between'
    | 'space-around'
    | 'space-evenly';
  alignItems?: 'flex-start' | 'flex-end' | 'center' | 'stretch' | 'baseline';
  flexDirection?: 'row' | 'column' | 'row-reverse' | 'column-reverse';
  flexWrap?: 'wrap' | 'nowrap' | 'wrap-reverse';
}

export interface GlassCardProps extends BaseGlassProps {
  children?: React.ReactNode;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  title?: string;
  subtitle?: string;
  image?: string | React.ReactNode;
  imageStyle?: ImageStyle;
  onPress?: () => void;
  pressable?: boolean;
}

// Modal and overlay types
export interface GlassModalProps extends BaseGlassProps {
  visible?: boolean;
  onClose?: () => void;
  animationType?: 'none' | 'slide' | 'fade';
  transparent?: boolean;
  statusBarTranslucent?: boolean;
  children?: React.ReactNode;
  backdropOpacity?: number;
  backdropColor?: string;
  onBackdropPress?: () => void;
}

export interface GlassBottomSheetProps extends BaseGlassProps {
  visible?: boolean;
  onClose?: () => void;
  height?: number | string;
  children?: React.ReactNode;
  dragIndicator?: boolean;
  backdrop?: boolean;
  backdropOpacity?: number;
  onBackdropPress?: () => void;
}

// Navigation and tab types
export interface GlassTabProps extends BaseGlassProps {
  active?: boolean;
  onPress?: () => void;
  icon?: string | React.ReactNode;
  label?: string;
  badge?: string | number;
  badgeColor?: string;
  disabled?: boolean;
}

export interface GlassBreadcrumbItem {
  label: string;
  onPress?: () => void;
  active?: boolean;
}

export interface GlassBreadcrumbProps extends BaseGlassProps {
  items: GlassBreadcrumbItem[];
  separator?: string | React.ReactNode;
  maxItems?: number;
}

// Search and filtering
export interface GlassSearchProps extends GlassInputBaseProps {
  onSearch?: (query: string) => void;
  onClear?: () => void;
  showClearButton?: boolean;
  debounceMs?: number;
  suggestions?: string[];
  onSuggestionPress?: (suggestion: string) => void;
}

// List and table types
export interface GlassListItemProps extends BaseGlassProps {
  title?: string;
  subtitle?: string;
  description?: string;
  leftIcon?: string | React.ReactNode;
  rightIcon?: string | React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  divider?: boolean;
  avatar?: string | React.ReactNode;
  badge?: string | number;
  chevron?: boolean;
}

// Validation types
export interface ValidationRule {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  email?: boolean;
  numeric?: boolean;
  custom?: (value: string) => boolean | string;
}

export interface FormField {
  name: string;
  label?: string;
  type:
    | 'text'
    | 'email'
    | 'password'
    | 'number'
    | 'phone'
    | 'textarea'
    | 'select'
    | 'checkbox'
    | 'radio'
    | 'date'
    | 'time';
  placeholder?: string;
  defaultValue?: unknown;
  validation?: ValidationRule;
  options?: GlassPickerOption[];
  disabled?: boolean;
  required?: boolean;
}

export interface FormData {
  [key: string]: unknown;
}

export interface FormErrors {
  [key: string]: string;
}

// Animation types
export interface GlassAnimationConfig {
  duration?: number;
  delay?: number;
  easing?: 'linear' | 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out';
  loop?: boolean;
  reverse?: boolean;
}

export interface GlassFormAnimations {
  fadeIn?: GlassAnimationConfig;
  slideIn?: GlassAnimationConfig;
  scaleIn?: GlassAnimationConfig;
  bounce?: GlassAnimationConfig;
}

export interface GlassFormStyles {
  container?: ViewStyle;
  input?: TextStyle;
  label?: TextStyle;
  error?: TextStyle;
  focused?: ViewStyle;
  disabled?: ViewStyle;
}

// Theme context types
export interface GlassTheme {
  colors: GlassColorScheme;
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
  borderRadius: {
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
  typography: {
    fontSize: {
      xs: number;
      sm: number;
      md: number;
      lg: number;
      xl: number;
      xxl: number;
    };
    fontWeight: {
      light: string;
      normal: string;
      medium: string;
      semibold: string;
      bold: string;
    };
    lineHeight: {
      tight: number;
      normal: number;
      relaxed: number;
    };
  };
  shadows: {
    sm: ViewStyle;
    md: ViewStyle;
    lg: ViewStyle;
    xl: ViewStyle;
  };
  blur: {
    light: number;
    medium: number;
    heavy: number;
  };
}

export interface GlassThemeContextProps {
  theme: GlassTheme;
  setTheme: (theme: Partial<GlassTheme>) => void;
  isDark: boolean;
  toggleTheme: () => void;
}

// Utility types
export type GlassStyleProps = ViewStyle & {
  glassVariant?: GlassVariant;
  glassDepth?: GlassDepth;
  glassBlur?: number;
  glassOpacity?: number;
};

export type ResponsiveValue<T> = T | { xs?: T; sm?: T; md?: T; lg?: T; xl?: T };

export interface ResponsiveProps {
  padding?: ResponsiveValue<number>;
  margin?: ResponsiveValue<number>;
  fontSize?: ResponsiveValue<number>;
  width?: ResponsiveValue<number | string>;
  height?: ResponsiveValue<number | string>;
}

// Validation state types
export type ValidationState = 'valid' | 'invalid' | 'pending' | 'none';

export interface GlassRadioOption {
  label: string;
  value: string | number;
  disabled?: boolean;
}

// Default form styles
export const defaultGlassFormStyles: GlassFormStyles = {
  container: {
    marginVertical: 8,
    borderRadius: 12,
    overflow: 'hidden',
  },
  input: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 6,
  },
  error: {
    fontSize: 12,
    color: '#FF3B30',
    marginTop: 4,
  },
  focused: {
    borderColor: 'rgba(59, 130, 246, 0.5)',
  },
  disabled: {
    opacity: 0.5,
  },
};

// Return type for getGlassFormStyles
export interface GlassFormStylesResult {
  borderRadius: number;
  borderWidth: number;
  minHeight: number;
  textColor: string;
  placeholderColor: string;
  labelColor: string;
  backgroundColor: string;
  borderColor: string;
  baseBackground: string;
  baseBorder: string;
}

// Helper function to convert GlassDepth to numeric value
const getDepthValue = (depth: GlassDepth): number => {
  if (typeof depth === 'number') {
    return depth;
  }
  switch (depth) {
    case 'shallow':
      return 1;
    case 'medium':
      return 2;
    case 'deep':
      return 3;
    case 'deeper':
      return 4;
    default:
      return 2;
  }
};

// Form styling utilities
export const getGlassFormStyles = (
  isFocused = false,
  error = false,
  disabled = false,
  variant: GlassVariant = 'default',
  depth: GlassDepth = 2
): GlassFormStylesResult => {
  const baseOpacity = 0.1;
  const depthMultiplier = getDepthValue(depth) * 0.02;

  const baseStyles = {
    borderRadius: 12,
    borderWidth: 1,
    minHeight: 48,
    textColor: 'rgba(255, 255, 255, 0.9)',
    placeholderColor: 'rgba(255, 255, 255, 0.6)',
    labelColor: 'rgba(255, 255, 255, 0.8)',
  };

  const variantStyles = {
    default: {
      ...baseStyles,
      backgroundColor: `rgba(255, 255, 255, ${baseOpacity + depthMultiplier})`,
      borderColor: `rgba(255, 255, 255, ${0.2 + depthMultiplier})`,
      baseBackground: `rgba(255, 255, 255, ${baseOpacity + depthMultiplier})`,
      baseBorder: `rgba(255, 255, 255, ${0.2 + depthMultiplier})`,
    },
    lighter: {
      ...baseStyles,
      backgroundColor: `rgba(255, 255, 255, ${baseOpacity + depthMultiplier + 0.05})`,
      borderColor: `rgba(255, 255, 255, ${0.25 + depthMultiplier})`,
      baseBackground: `rgba(255, 255, 255, ${baseOpacity + depthMultiplier + 0.05})`,
      baseBorder: `rgba(255, 255, 255, ${0.25 + depthMultiplier})`,
    },
    darker: {
      ...baseStyles,
      backgroundColor: `rgba(0, 0, 0, ${baseOpacity + depthMultiplier})`,
      borderColor: `rgba(255, 255, 255, ${0.15 + depthMultiplier})`,
      baseBackground: `rgba(0, 0, 0, ${baseOpacity + depthMultiplier})`,
      baseBorder: `rgba(255, 255, 255, ${0.15 + depthMultiplier})`,
    },
    subtle: {
      ...baseStyles,
      backgroundColor: `rgba(255, 255, 255, ${baseOpacity + depthMultiplier - 0.02})`,
      borderColor: `rgba(255, 255, 255, ${0.1 + depthMultiplier})`,
      baseBackground: `rgba(255, 255, 255, ${baseOpacity + depthMultiplier - 0.02})`,
      baseBorder: `rgba(255, 255, 255, ${0.1 + depthMultiplier})`,
    },
    primary: {
      ...baseStyles,
      backgroundColor: `rgba(59, 130, 246, ${baseOpacity + depthMultiplier})`,
      borderColor: `rgba(59, 130, 246, ${0.4 + depthMultiplier})`,
      baseBackground: `rgba(59, 130, 246, ${baseOpacity + depthMultiplier})`,
      baseBorder: `rgba(59, 130, 246, ${0.4 + depthMultiplier})`,
    },
    prominent: {
      ...baseStyles,
      backgroundColor: `rgba(255, 255, 255, ${baseOpacity + depthMultiplier + 0.1})`,
      borderColor: `rgba(255, 255, 255, ${0.3 + depthMultiplier})`,
      baseBackground: `rgba(255, 255, 255, ${baseOpacity + depthMultiplier + 0.1})`,
      baseBorder: `rgba(255, 255, 255, ${0.3 + depthMultiplier})`,
    },
    light: {
      ...baseStyles,
      backgroundColor: `rgba(255, 255, 255, ${baseOpacity + depthMultiplier + 0.08})`,
      borderColor: `rgba(255, 255, 255, ${0.28 + depthMultiplier})`,
      baseBackground: `rgba(255, 255, 255, ${baseOpacity + depthMultiplier + 0.08})`,
      baseBorder: `rgba(255, 255, 255, ${0.28 + depthMultiplier})`,
    },
    medium: {
      ...baseStyles,
      backgroundColor: `rgba(255, 255, 255, ${baseOpacity + depthMultiplier + 0.04})`,
      borderColor: `rgba(255, 255, 255, ${0.22 + depthMultiplier})`,
      baseBackground: `rgba(255, 255, 255, ${baseOpacity + depthMultiplier + 0.04})`,
      baseBorder: `rgba(255, 255, 255, ${0.22 + depthMultiplier})`,
    },
    dark: {
      ...baseStyles,
      backgroundColor: `rgba(0, 0, 0, ${baseOpacity + depthMultiplier + 0.08})`,
      borderColor: `rgba(255, 255, 255, ${0.12 + depthMultiplier})`,
      baseBackground: `rgba(0, 0, 0, ${baseOpacity + depthMultiplier + 0.08})`,
      baseBorder: `rgba(255, 255, 255, ${0.12 + depthMultiplier})`,
    },
  };

  let styles = variantStyles[variant];

  // Apply state-specific modifications
  if (error) {
    styles = {
      ...styles,
      borderColor: '#FF3B30',
      baseBorder: '#FF3B30',
    };
  }

  if (isFocused) {
    styles = {
      ...styles,
      borderColor: 'rgba(59, 130, 246, 0.6)',
      baseBorder: 'rgba(59, 130, 246, 0.6)',
      labelColor: 'rgba(59, 130, 246, 0.8)',
    };
  }

  if (disabled) {
    styles = {
      ...styles,
      textColor: 'rgba(255, 255, 255, 0.5)',
      placeholderColor: 'rgba(255, 255, 255, 0.3)',
      labelColor: 'rgba(255, 255, 255, 0.5)',
    };
  }

  return styles;
};
