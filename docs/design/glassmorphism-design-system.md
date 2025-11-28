# Daydii - Glassmorphism Design System

A React Native glassmorphism UI component library for the Daydii mobile wellness application, built with Expo and SQLite offline-first architecture.

## Design Philosophy

**"Premium glass interfaces for mobile wellness"**

Daydii uses glassmorphism design patterns to create an immersive mobile experience. The design system supports offline-first features (sleep tracking, habits) with SQLite storage and potential online features (sports community) with PostHog analytics.

### Core Principles

- **Glass-first design** - Components use glassmorphism effects via glassUtils
- **White text system** - High contrast white text on glass surfaces
- **Living gradient backgrounds** - Context-aware gradients via BackgroundContext
- **5-depth system** - Visual hierarchy through transparency levels
- **Offline-first** - Components work with SQLite data and React Native state
- **Performance optimized** - Native driver animations with React Native Reanimated

## Foundation System

### Actual Background Implementation

```typescript
// From BackgroundContext.tsx - real implementation
const SCREEN_CONFIG = {
  Sleep: {
    gradients: [/* Sleep gradients */],
    animation: 'breathing'
  },
  Focus: {
    gradients: [/* Focus gradients */],
    animation: 'wave'
  },
  Habit: {
    gradients: [/* Habit gradients */],
    animation: 'heartbeat'
  },
  Sport: {
    gradients: [/* Sport gradients */],
    animation: 'wind'
  }
}

// Rendered via LivingGradient component
<LivingGradient gradients={currentGradients} animation={animationType} />
```

### Glass Effect Depth System

```typescript
// From glassUtils.ts - actual implementation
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
};
```

### Glass Variants

```typescript
// From glassUtils.ts - actual implementation
export const GLASS_VARIANTS = {
  default: {
    backgroundColor: "rgba(255, 255, 255, 0.25)",
    borderColor: "rgba(255, 255, 255, 0.3)",
    shadowOpacity: 0.2,
  },
  lighter: {
    backgroundColor: "rgba(255, 255, 255, 0.35)",
    borderColor: "rgba(255, 255, 255, 0.4)",
    shadowOpacity: 0.25,
  },
  darker: {
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    borderColor: "rgba(255, 255, 255, 0.2)",
    shadowOpacity: 0.15,
  },
  primary: {
    backgroundColor: "rgba(59, 130, 246, 0.25)",
    borderColor: "rgba(59, 130, 246, 0.4)",
    shadowOpacity: 0.3,
  },
} as const;
```

## Implemented Glass Components

### Foundation Components (From Card.tsx)

#### 1. GlassCard ✅ **IMPLEMENTED**

```typescript
export interface GlassCardProps {
  children: React.ReactNode;
  variant?: GlassVariant;
  depth?: GlassDepth;
  style?: ViewStyle;
}
```

**Features:**

- 5-depth transparency system
- Multiple variants (default, darker, lighter, primary)
- Hardware acceleration optimized
- Flexible content areas

#### 2. GlassButton ✅ **IMPLEMENTED**

```typescript
export interface GlassButtonProps {
  title?: string;
  onPress?: () => void;
  variant?: ButtonVariant; // primary, secondary, danger, ghost, prominent
  size?: ButtonSize; // small, medium, large
  loading?: boolean;
  disabled?: boolean;
}
```

#### 3. GlassProgressBar ✅ **IMPLEMENTED**

```typescript
export const GlassProgressBar: React.FC<{
  progress: number; // 0-1
  height?: number;
  style?: ViewStyle;
}>;
```

#### 4. GlassStatusIndicator ✅ **IMPLEMENTED**

```typescript
export const GlassStatusIndicator: React.FC<{
  status: "active" | "inactive" | "warning" | "error";
  size?: number;
}>;
```

### Typography Components (From Typography.tsx)

#### 5. GlassText ✅ **IMPLEMENTED**

```typescript
export interface GlassTextProps extends BaseGlassTypographyProps {
  variant?: "body" | "caption" | "callout";
  size?: number;
  weight?: TextStyle["fontWeight"];
}
export const GlassText: React.FC<GlassTextProps>;
```

#### 6. GlassHeading ✅ **IMPLEMENTED**

```typescript
export interface GlassHeadingProps extends BaseGlassTypographyProps {
  level: 1 | 2 | 3 | 4 | 5 | 6;
  size?: number;
}
export const GlassHeading: React.FC<GlassHeadingProps>;
```

#### 7. GlassLabel ✅ **IMPLEMENTED**

```typescript
export interface GlassLabelProps extends BaseGlassTypographyProps {
  required?: boolean;
  disabled?: boolean;
}
export const GlassLabel: React.FC<GlassLabelProps>;
```

#### 8. GlassTitle ✅ **IMPLEMENTED**

```typescript
export interface GlassTitleProps extends BaseGlassTypographyProps {
  level?: "main" | "section" | "subsection";
}
export const GlassTitle: React.FC<GlassTitleProps>;
```

### Interactive Components

#### 9. GlassIconButton ✅ **IMPLEMENTED** (From IconButton.tsx)

```typescript
export interface GlassIconButtonProps {
  icon: React.ReactNode;
  onPress: () => void;
  size?: "sm" | "md" | "lg";
  variant?: GlassVariant;
  disabled?: boolean;
}
export const GlassIconButton: React.FC<GlassIconButtonProps>;
```

#### 10. GlassToggleButton ✅ **IMPLEMENTED** (From ToggleButton.tsx)

```typescript
export interface GlassToggleButtonProps {
  isToggled: boolean;
  onToggle: (toggled: boolean) => void;
  label?: string;
  variant?: GlassVariant;
}
export const GlassToggleButton: React.FC<GlassToggleButtonProps>;
```

#### 11. GlassFloatingButton ✅ **IMPLEMENTED** (From FloatingButton.tsx)

```typescript
export interface GlassFloatingButtonProps {
  onPress: () => void;
  icon: React.ReactNode;
  position?: "bottom-right" | "bottom-left" | "top-right" | "top-left";
}
export const GlassFloatingButton: React.FC<GlassFloatingButtonProps>;
```

### Form Components

#### 12. GlassTextInput ✅ **IMPLEMENTED** (From Input.tsx)

```typescript
export interface GlassInputProps {
  label?: string;
  error?: boolean;
  errorMessage?: string;
  variant?: GlassVariant;
  floatingLabel?: boolean;
  showClearButton?: boolean;
  // ... extends TextInputProps
}
const GlassTextInput: React.FC<GlassInputProps>;
```

#### 13. GlassTextArea ✅ **IMPLEMENTED** (From TextArea.tsx)

```typescript
const GlassTextArea: React.FC<GlassTextAreaProps>;
```

#### 14. GlassSwitch ✅ **IMPLEMENTED** (From Switch.tsx)

```typescript
const GlassSwitch: React.FC<GlassSwitchProps>;
```

#### 15. GlassCheckbox ✅ **IMPLEMENTED** (From Checkbox.tsx)

```typescript
const GlassCheckbox: React.FC<GlassCheckboxProps>;
```

#### 16. GlassRadio ✅ **IMPLEMENTED** (From Radio.tsx)

```typescript
const GlassRadio: React.FC<GlassRadioProps>;
```

#### 17. GlassSlider ✅ **IMPLEMENTED** (From Slider.tsx)

```typescript
const GlassSlider: React.FC<GlassSliderProps>;
```

#### 18. GlassDatePicker ✅ **IMPLEMENTED** (From DatePicker.tsx)

```typescript
const GlassDatePicker: React.FC<GlassDatePickerProps>;
```

#### 19. GlassTimePicker ✅ **IMPLEMENTED** (From TimePicker.tsx)

```typescript
const GlassTimePicker: React.FC<GlassTimePickerProps>;
```

### Navigation Components

#### 20. GlassTabButton ✅ **IMPLEMENTED** (From TabButton.tsx)

```typescript
export interface GlassTabButtonProps {
  title: string;
  icon?: React.ReactNode;
  isActive?: boolean;
  onPress: () => void;
  badge?: number;
}
```

#### 21. GlassBreadcrumb ✅ **IMPLEMENTED** (From Breadcrumb.tsx)

```typescript
export interface GlassBreadcrumbProps {
  items: BreadcrumbItem[];
  onItemPress?: (item: BreadcrumbItem, index: number) => void;
}
const GlassBreadcrumb: React.FC<GlassBreadcrumbProps>;
```

#### 22. GlassSegmentedControl ✅ **IMPLEMENTED** (From SegmentedControl.tsx)

```typescript
const GlassSegmentedControl: React.FC<GlassSegmentedControlProps>;
```

### Feedback Components

#### 23. GlassProgressCircle ✅ **IMPLEMENTED** (From ProgressCircle.tsx)

```typescript
const GlassProgressCircle: React.FC<GlassProgressCircleProps>;
```

#### 24. GlassActivityIndicator ✅ **IMPLEMENTED** (From ActivityIndicator.tsx)

```typescript
const GlassActivityIndicator: React.FC<GlassActivityIndicatorProps>;
```

#### 25. GlassAlert ✅ **IMPLEMENTED** (From Alert.tsx)

```typescript
const GlassAlert: React.FC<GlassAlertProps>;
```

#### 26. GlassToast ✅ **IMPLEMENTED** (From Toast.tsx)

```typescript
export interface GlassToastProps extends ToastData {
  onDismiss?: () => void;
  duration?: number;
}
const GlassToast: React.FC<GlassToastProps>;
```

#### 27. GlassBadge ✅ **IMPLEMENTED** (From Badge.tsx)

```typescript
export interface GlassBadgeProps {
  count?: number;
  showZero?: boolean;
  max?: number;
  variant?: "default" | "primary" | "success" | "warning" | "error";
}
const GlassBadge: React.FC<GlassBadgeProps>;
```

#### 28. GlassTooltip ✅ **IMPLEMENTED** (From Tooltip.tsx)

```typescript
const GlassTooltip: React.FC<GlassTooltipProps>;
```

### Data Display Components

#### 29. GlassList ✅ **IMPLEMENTED** (From List.tsx)

```typescript
export interface GlassListProps<T> {
  data: T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  keyExtractor: (item: T, index: number) => string;
}
function GlassList<T>({ data, renderItem, keyExtractor }: GlassListProps<T>);
```

#### 30. GlassListItem ✅ **IMPLEMENTED** (From ListItem.tsx)

```typescript
export interface GlassListItemProps {
  title: string;
  subtitle?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  onPress?: () => void;
}
export const GlassListItem: React.FC<GlassListItemProps>;
```

#### 31. GlassTable ✅ **IMPLEMENTED** (From Table.tsx)

```typescript
export interface GlassTableProps<T extends GlassTableData> {
  columns: GlassTableColumn<T>[];
  data: T[];
  sortable?: boolean;
}
function GlassTable<T extends GlassTableData>(props: GlassTableProps<T>);
```

#### 32. GlassAvatar ✅ **IMPLEMENTED** (From Avatar.tsx)

```typescript
export interface GlassAvatarProps {
  source?: ImageSource;
  name?: string;
  size?: GlassAvatarSize; // xs, sm, md, lg, xl, xxl
  shape?: GlassAvatarShape; // circle, square, rounded
}
export const GlassAvatar: React.FC<GlassAvatarProps>;
```

#### 33. GlassChip ✅ **IMPLEMENTED** (From Chip.tsx)

```typescript
export interface GlassChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  onDelete?: () => void;
  size?: GlassChipSize;
}
export const GlassChip: React.FC<GlassChipProps>;
```

#### 34. GlassImage ✅ **IMPLEMENTED** (From Image.tsx)

```typescript
export interface GlassImageProps {
  source: ImageSource;
  aspectRatio?: number;
  borderRadius?: number;
}
const GlassImage: React.FC<GlassImageProps>;
```

#### 35. GlassDivider ✅ **IMPLEMENTED** (From Divider.tsx)

```typescript
export interface GlassDividerProps {
  orientation?: "horizontal" | "vertical";
  variant?: GlassVariant;
}
const GlassDivider: React.FC<GlassDividerProps>;
```

### Layout Components

#### 36. GlassContainer ✅ **IMPLEMENTED** (From Container.tsx)

```typescript
const GlassContainer: React.FC<GlassContainerProps>;
```

#### 37. GlassStack ✅ **IMPLEMENTED** (From Stack.tsx)

```typescript
const GlassStack: React.FC<GlassStackProps>;
```

#### 38. GlassGrid ✅ **IMPLEMENTED** (From Grid.tsx)

```typescript
const GlassGrid: React.FC<GlassGridProps>;
```

#### 39. GlassSpacing ✅ **IMPLEMENTED** (From Spacing.tsx)

```typescript
const GlassSpacing: React.FC<GlassSpacingProps>;
```

#### 40. GlassPanel ✅ **IMPLEMENTED** (From Panel.tsx)

```typescript
const GlassPanel: React.FC<GlassPanelProps>;
```

#### 41. GlassSafeAreaView ✅ **IMPLEMENTED** (From SafeAreaView.tsx)

```typescript
const GlassSafeAreaView: React.FC<GlassSafeAreaViewProps>;
```

#### 42. GlassScrollView ✅ **IMPLEMENTED** (From ScrollView.tsx)

```typescript
const GlassScrollView: React.FC<GlassScrollViewProps>;
```

#### 43. GlassKeyboardAvoidingView ✅ **IMPLEMENTED** (From KeyboardAvoidingView.tsx)

```typescript
const GlassKeyboardAvoidingView: React.FC<GlassKeyboardAvoidingViewProps>;
```

### Interactive & Modal Components

#### 44. GlassDropdown ✅ **IMPLEMENTED** (From Dropdown.tsx)

```typescript
export interface GlassDropdownProps {
  options: DropdownOption[];
  value?: string;
  onSelect: (option: DropdownOption) => void;
  placeholder?: string;
}
const GlassDropdown: React.FC<GlassDropdownProps>;
```

#### 45. GlassPopover ✅ **IMPLEMENTED** (From Popover.tsx)

```typescript
const GlassPopover: React.FC<GlassPopoverProps>;
```

#### 46. GlassDrawer ✅ **IMPLEMENTED** (From Drawer.tsx)

```typescript
export interface GlassDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  position?: "left" | "right";
  children: React.ReactNode;
}
const GlassDrawer: React.FC<GlassDrawerProps>;
```

#### 47. GlassBottomSheet ✅ **IMPLEMENTED** (From BottomSheet.tsx)

```typescript
export interface GlassBottomSheetProps {
  isVisible: boolean;
  onClose: () => void;
  snapPoints?: string[];
  children: React.ReactNode;
}
const GlassBottomSheet: React.FC<GlassBottomSheetProps>;
```

#### 48. GlassRefreshControl ✅ **IMPLEMENTED** (From RefreshControl.tsx)

```typescript
const GlassRefreshControl: React.FC<GlassRefreshControlProps>;
```

### Modal Components

#### 49. GlassModal ✅ **IMPLEMENTED** (From Base.modal.tsx)

```typescript
export interface GlassModalProps {
  isVisible: boolean;
  onClose: () => void;
  size?: GlassModalSize; // small, medium, large, fullscreen
  animation?: GlassModalAnimation; // slide, fade, scale
  children: React.ReactNode;
}
const GlassModal: React.FC<GlassModalProps>;
```

#### 50. LocationModal ✅ **IMPLEMENTED** (From Location.modal.tsx)

```typescript
const GlassLocationModal: React.FC<LocationModalProps>;
```

#### 51. SportModal ✅ **IMPLEMENTED** (From Sport.modal.tsx)

```typescript
const GlassSportModal: React.FC<SportModalProps>;
```

### Specialized Components

#### 52. GlassSportCard ✅ **IMPLEMENTED** (From SportCard.tsx)

```typescript
const GlassSportCard: React.FC<SportCardProps>;
```

#### 53. GlassSportBadge ✅ **IMPLEMENTED** (From SportBadge.tsx)

```typescript
const GlassSportBadge: React.FC<SportBadgeProps>;
```

#### 54. GlassClubMemberCounter ✅ **IMPLEMENTED** (From ClubMemberCounter.tsx)

```typescript
const GlassClubMemberCounter: React.FC<ClubMemberCounterProps>;
```

#### 55. GlassSportFilter ✅ **IMPLEMENTED** (From SportFilter.tsx)

```typescript
const GlassSportFilter: React.FC<SportFilterProps>;
```

#### 56. GlassChartContainer ✅ **IMPLEMENTED** (From GlassChartContainer.tsx)

```typescript
const GlassChartContainer: React.FC<GlassChartContainerProps>;
```

## Implementation Status

### ✅ **COMPLETED COMPONENTS** (56 Total)

**Foundation:** GlassCard, GlassButton, GlassProgressBar, GlassStatusIndicator  
**Typography:** GlassText, GlassHeading, GlassLabel, GlassTitle  
**Forms:** GlassTextInput, GlassTextArea, GlassSwitch, GlassCheckbox, GlassRadio, GlassSlider, GlassDatePicker, GlassTimePicker, GlassSegmentedControl  
**Interactive:** GlassIconButton, GlassToggleButton, GlassFloatingButton  
**Feedback:** GlassProgressCircle, GlassActivityIndicator, GlassAlert, GlassToast, GlassBadge, GlassTooltip  
**Data Display:** GlassList, GlassListItem, GlassTable, GlassAvatar, GlassChip, GlassImage, GlassDivider  
**Layout:** GlassContainer, GlassStack, GlassGrid, GlassSpacing, GlassPanel, GlassSafeAreaView, GlassScrollView, GlassKeyboardAvoidingView  
**Navigation:** GlassTabButton, GlassBreadcrumb  
**Modals:** GlassDropdown, GlassPopover, GlassDrawer, GlassBottomSheet, GlassRefreshControl, GlassModal, LocationModal, SportModal  
**Specialized:** GlassSportCard, GlassSportBadge, GlassClubMemberCounter, GlassSportFilter, GlassChartContainer

### ❌ **NOT IMPLEMENTED**

- Complex video/audio components
- Advanced accordion/tabs components
- Search input with voice support
- Complex table sorting/filtering
- Advanced animation controls

## Technical Specifications

### Base Glass Component Interface (From FormTypes.ts)

```typescript
export interface BaseGlassProps {
  variant?: GlassVariant;
  depth?: GlassDepth;
  borderRadius?: number;
  blurIntensity?: number;
  shadowColor?: string;
  shadowOpacity?: number;
  shadowRadius?: number;
  shadowOffset?: { width: number; height: number };
  style?: ViewStyle;
}

export type GlassVariant =
  | "default"
  | "darker"
  | "lighter"
  | "subtle"
  | "primary"
  | "prominent";
export type GlassDepth =
  | 1
  | 2
  | 3
  | 4
  | 5
  | "shallow"
  | "medium"
  | "deep"
  | "deeper";
```

### Animation Standards (From glassUtils.ts)

```typescript
export const GLASS_ANIMATIONS = {
  fadeIn: { duration: 200 },
  fadeOut: { duration: 150 },
  slideIn: { duration: 250 },
  slideOut: { duration: 200 },
  scaleIn: { duration: 200 },
  scaleOut: { duration: 150 },
} as const;
```

- **React Native Reanimated:** Used for all animations with native driver
- **Performance:** Hardware acceleration enabled where possible
- **Accessibility:** Reduced motion preferences respected

### Color System (From useUIColors.hook.ts)

```typescript
const staticColors = {
  primary: "#ff6b35", // Orange primary
  secondary: "#1e3a8a", // Blue secondary
  active: "#059669", // Green active
  focus: "#5b21b6", // Purple focus
  disabled: "#6b7280", // Gray disabled
  success: "#059669", // Green success
  warning: "#f59e0b", // Amber warning
  error: "#dc2626", // Red error
};
```

**Glass Colors:**

- **Text:** #FFFFFF (white) with text shadows
- **Glass Backgrounds:** rgba(255, 255, 255, 0.05-0.45) based on variant
- **Glass Borders:** rgba(255, 255, 255, 0.1-0.5) based on variant

### Touch Targets

- **Minimum:** 44pt x 44pt (iOS accessibility guidelines)
- **Preferred:** 50pt x 50pt for primary actions
- **Spacing:** 8pt minimum between interactive elements
- **Feedback:** Visual, haptic, and audio feedback for all interactions

## Accessibility Compliance

### WCAG 2.1 AA Requirements

- **Color Contrast:** 4.5:1 minimum for normal text
- **Touch Targets:** 44pt minimum size
- **Focus Indicators:** Clear visual focus for navigation
- **Screen Reader:** Proper labels and descriptions for all components

### Morning Usage Optimization

- **High Contrast:** White text on dark glass ensures readability in dim conditions
- **Large Text:** Support for accessibility text scaling
- **Haptic Feedback:** Tactile confirmation for sleepy users
- **Simplified Navigation:** Clear, obvious interaction patterns

## Development Guidelines

### Component Structure

```typescript
// Standard component structure
const GlassComponent: React.FC<GlassComponentProps> = ({
  variant = 'default',
  depth = 2,
  style,
  children,
  ...props
}) => {
  const glassStyles = useGlassStyles(variant, depth);

  return (
    <View style={[glassStyles, style]} {...props}>
      {children}
    </View>
  );
};
```

### Testing Strategy

- **Visual Testing:** Screenshots for all component variants
- **Interaction Testing:** Touch, gesture, and keyboard navigation
- **Accessibility Testing:** Screen reader and accessibility tools
- **Performance Testing:** Animation smoothness and memory usage

### Documentation Requirements

- **Storybook:** Interactive component documentation
- **API Reference:** Complete prop documentation
- **Usage Examples:** Real-world implementation examples
- **Design Tokens:** Documented spacing, colors, and sizing

---

## Summary

The Daydii glassmorphism design system provides **56 implemented Glass components** covering all major UI patterns needed for a React Native mobile wellness application. The system is built on:

- **glassUtils.ts:** Core glass styling utilities and functions
- **React Native Reanimated:** High-performance native animations
- **SQLite Integration:** Components work with offline-first data architecture
- **PostHog Analytics:** Component interactions tracked for product insights
- **Expo Platform:** Optimized for Expo development workflow

**Architecture:** React Native + Expo + SQLite + Glass UI Design System  
**Last Updated:** August 2025  
**Status:** Production-ready with 56 implemented components
