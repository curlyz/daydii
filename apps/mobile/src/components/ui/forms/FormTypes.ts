import React from 'react';
import { ViewStyle, TextStyle, ImageStyle } from 'react-native';

// Base glass component variant types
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

// Color types for glass theming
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

// Base props shared by all glass components
export interface BaseGlassProps {
  variant?: GlassVariant;
  depth?: GlassDepth;
  style?: ViewStyle;
  blurIntensity?: number;
  opacity?: number;
  borderRadius?: number;
  shadowColor?: string;
  shadowOpacity?: number;
  shadowRadius?: number;
  shadowOffset?: {
    width: number;
    height: number;
  };
}

// Form input base props
export interface BaseGlassFormProps extends BaseGlassProps {
  error?: boolean;
  errorMessage?: string;
  label?: string;
  required?: boolean;
  disabled?: boolean;
}

export interface GlassInputProps extends BaseGlassFormProps {
  value?: string;
  onChangeText?: (text: string) => void;
  placeholder?: string;
  placeholderTextColor?: string;
  editable?: boolean;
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

  // Additional props for the GlassTextInput component
  floatingLabel?: boolean;
  showClearButton?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  characterLimit?: number;
  showCharacterCount?: boolean;
  containerStyle?: ViewStyle;
  inputStyle?: TextStyle;
  labelStyle?: TextStyle;
  errorStyle?: TextStyle;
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
  if (typeof depth === 'number') return depth;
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
  isFocused: boolean = false,
  error: boolean = false,
  disabled: boolean = false,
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
