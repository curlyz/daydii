# Daydii - Glassmorphism Design System

A comprehensive UI component library based on glassmorphism design patterns, designed for React Native mobile applications with tRPC integration.

## Design Philosophy

**"Premium glass interfaces with intelligent hybrid architecture"**

Daydii employs glassmorphism as the core design language to create an immersive, premium experience while maintaining excellent usability for both offline-first features (sleep, habits) and online-only features (sports community) through seamless tRPC integration.

### Core Principles
- **Glass-first architecture** - All components use glassmorphism effects
- **White text only** - Never white backgrounds, always high contrast
- **Dynamic gradient backgrounds** - Context-aware background switching
- **Depth through transparency** - 5-level depth system for visual hierarchy
- **Hybrid data integration** - Seamless visual patterns for SQLite and tRPC data
- **Loading state consistency** - Unified glass patterns for all data sources

## Foundation System

### Background Gradient Presets
```typescript
const BACKGROUND_PRESETS = {
  // Morning sunrise - warm oranges and golds
  morning: ['#F16529', '#F89541', '#FFE4B5'],
  
  // Alarm - energizing dawn colors  
  alarm: ['#FF6B35', '#F16529', '#FF8C42'],
  
  // Habit - growth greens
  habit: ['#059669', '#0891b2', '#10B981'],
  
  // Healing - calming purples and blues
  healing: ['#7c3aed', '#2563eb', '#4f46e5'],
  
  // Progress - motivational blues
  progress: ['#2563eb', '#1d4ed8', '#1e40af'],
  
  // Celebration - vibrant celebration colors
  celebration: ['#dc2626', '#ea580c', '#f97316'],
  
  // Default - gentle morning theme
  default: ['#87CEEB', '#98D8E8', '#FFE4B5'],
}
```

### Glass Effect Depth System
```typescript
const DEPTH_LEVELS = {
  1: { // Subtle - Background elements
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: 'rgba(255, 255, 255, 0.1)',
    shadowOpacity: 0.1,
  },
  2: { // Standard - Main content cards
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderColor: 'rgba(255, 255, 255, 0.2)',
    shadowOpacity: 0.15,
  },
  3: { // Elevated - Important content
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderColor: 'rgba(255, 255, 255, 0.25)',
    shadowOpacity: 0.2,
  },
  4: { // Prominent - Interactive elements
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderColor: 'rgba(255, 255, 255, 0.3)',
    shadowOpacity: 0.25,
  },
  5: { // Maximum - Modal overlays
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    borderColor: 'rgba(255, 255, 255, 0.35)',
    shadowOpacity: 0.3,
  }
}
```

### Glass Variants
```typescript
type GlassVariant = 'default' | 'darker' | 'lighter' | 'primary';

const VARIANT_STYLES = {
  default: // Use depth-based styling
  darker: {
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    borderColor: 'rgba(255, 255, 255, 0.1)',
    shadowOpacity: 0.3,
  },
  lighter: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    borderColor: 'rgba(255, 255, 255, 0.4)',
    shadowOpacity: 0.1,
  },
  primary: {
    backgroundColor: 'rgba(59, 130, 246, 0.3)',
    borderColor: 'rgba(96, 165, 250, 0.5)',
    shadowOpacity: 0.2,
  },
}
```

## Complete UI Component Library

### Foundation Components

#### 1. GlassContainer
**Purpose:** Base container with gradient background
**Features:**
- Dynamic gradient backgrounds based on context
- Safe area handling
- Keyboard avoidance
- StatusBar integration

#### 2. GlassCard
**Purpose:** Main content container ✅ *Already implemented*
**Features:**
- 5-depth transparency system
- 4 variant types
- Consistent shadows and borders
- Flexible content areas

#### 3. GlassPanel
**Purpose:** Sidebar/drawer panels
**Features:**
- Slide-in animations
- Backdrop blur overlay
- Touch-outside-to-close
- Gesture-based dismissal

#### 4. GlassModal
**Purpose:** Modal overlays and dialogs
**Features:**
- Backdrop blur with dark overlay
- Spring animations
- Multiple sizes (small, medium, large, fullscreen)
- Swipe-to-dismiss support

---

### Typography Components

#### 5. GlassText
**Purpose:** Styled text with proper shadows
**Variants:**
- `body` - 17pt, regular weight
- `caption` - 12pt, regular weight
- `callout` - 16pt, regular weight
**Features:**
- White text with subtle shadows
- Dynamic contrast adjustment
- Accessibility text scaling support

#### 6. GlassHeading
**Purpose:** Section headings with hierarchy
**Variants:**
- `hero` - 34pt, bold (screen titles)
- `title1` - 28pt, bold (main sections)
- `title2` - 22pt, bold (subsections)
- `title3` - 20pt, semibold (card titles)
**Features:**
- Text shadows for depth
- Proper line height ratios
- Responsive scaling

#### 7. GlassLabel
**Purpose:** Form labels and captions
**Features:**
- 85% white opacity for secondary hierarchy
- Consistent spacing with form elements
- Required field indicators

#### 8. GlassTitle
**Purpose:** Page/screen titles
**Features:**
- Large text with dramatic shadows
- Animated entrance effects
- Context-aware styling

---

### Interactive Components

#### 9. GlassButton ✅ *Partially implemented*
**Purpose:** Primary/secondary buttons
**Variants:**
- `primary` - Blue gradient background
- `secondary` - Transparent with border
- `danger` - Red gradient for destructive actions
- `ghost` - Minimal styling for subtle actions
**Features:**
- Minimum 50pt height for touch accessibility
- Press animations (scale 0.95)
- Loading states with activity indicators
- Disabled states with reduced opacity

#### 10. GlassIconButton
**Purpose:** Icon-only buttons
**Features:**
- 44pt minimum touch target
- Circular or square variants
- Icon color adaptation based on state
- Haptic feedback integration

#### 11. GlassToggleButton
**Purpose:** Toggle states
**Features:**
- On/off visual states
- Smooth transition animations
- Label support
- Group toggle functionality

#### 12. GlassFloatingButton
**Purpose:** FAB with glass effect
**Features:**
- Fixed positioning with safe area respect
- Expandable mini-FABs
- Drag-to-reposition capability
- Shadow animation on scroll

---

### Input Components

#### 13. GlassTextInput
**Purpose:** Text input fields
**Features:**
- Glass background with focus states
- Floating label animations
- Error state styling
- Character count indicators
- Clear button integration

#### 14. GlassSearchInput
**Purpose:** Search bars
**Features:**
- Search icon integration
- Cancel button animations
- Recent searches dropdown
- Voice input support (future)

#### 15. GlassTextArea
**Purpose:** Multi-line input
**Features:**
- Auto-expanding height
- Character limit warnings
- Rich text support (future)
- Placeholder text animations

#### 16. GlassSwitch
**Purpose:** Toggle switches
**Features:**
- iOS-style switch with glass effects
- Smooth toggle animations
- Label positioning options
- Accessibility voice-over support

#### 17. GlassSlider
**Purpose:** Range sliders
**Features:**
- Glass track with gradient fill
- Large thumb for easy grabbing
- Value labels and tick marks
- Haptic feedback on value changes

#### 18. GlassCheckbox
**Purpose:** Checkboxes
**Features:**
- Glass container with checkmark animation
- Indeterminate state support
- Custom checkmark icons
- Group selection handling

#### 19. GlassRadio
**Purpose:** Radio buttons
**Features:**
- Glass circles with selection indicators
- Group management
- Custom selection animations
- Label positioning flexibility

---

### Navigation Components

#### 20. GlassTabBar ✅ *Already implemented*
**Purpose:** Tab navigation
**Features:**
- Dark gradient background with blur
- Glass icon containers
- Active state glow effects
- Smooth transition animations

#### 21. GlassTabButton
**Purpose:** Individual tab buttons
**Features:**
- Glass background with depth variations
- Icon and text combinations
- Badge support for notifications
- Press feedback animations

#### 22. GlassBreadcrumb
**Purpose:** Navigation breadcrumbs
**Features:**
- Glass container with separator icons
- Tap-to-navigate functionality
- Overflow handling for long paths
- Animated transitions

#### 23. GlassSegmentedControl
**Purpose:** Segmented picker
**Features:**
- Glass segments with selection animation
- Equal width or content-based sizing
- Smooth sliding selection indicator
- Multi-line text support

---

### Feedback Components

#### 24. GlassProgressBar ✅ *Already implemented*
**Purpose:** Progress indicators
**Features:**
- Glass container with gradient fill
- Smooth animation transitions
- Label and percentage display
- Determinate and indeterminate modes

#### 25. GlassProgressCircle
**Purpose:** Circular progress
**Features:**
- Glass ring with gradient stroke
- Center content support
- Size variants (small, medium, large)
- Completion animations

#### 26. GlassActivityIndicator
**Purpose:** Loading spinners
**Features:**
- Glass-styled loading animation
- Multiple sizes
- Color customization
- Smooth start/stop animations

#### 27. GlassStatusIndicator ✅ *Already implemented*
**Purpose:** Status dots
**Features:**
- Color-coded status states
- Pulse animations for active states
- Size variants
- Accessibility labels

#### 28. GlassAlert
**Purpose:** Alert/notification banners
**Features:**
- Glass background with colored accent borders
- Icon integration
- Dismissible with swipe gestures
- Multiple severity levels

#### 29. GlassToast
**Purpose:** Toast notifications
**Features:**
- Auto-dismiss timers
- Queue management for multiple toasts
- Swipe-to-dismiss gestures
- Position variants (top, bottom, center)

#### 30. GlassBadge
**Purpose:** Count badges and labels
**Features:**
- Glass background with high contrast text
- Number formatting (1K+, 999+)
- Positioning on parent elements
- Animated appearance/disappearance

---

### Data Display Components

#### 31. GlassList
**Purpose:** List containers
**Features:**
- Glass background with proper spacing
- Separator lines with glass styling
- Pull-to-refresh integration
- Infinite scroll support

#### 32. GlassListItem
**Purpose:** Individual list items
**Features:**
- Glass background with hover states
- Leading/trailing content support
- Multi-line text handling
- Swipe actions (delete, edit, etc.)

#### 33. GlassTable
**Purpose:** Data tables
**Features:**
- Glass headers with sorting indicators
- Alternating row transparency
- Horizontal scroll handling
- Column resizing capabilities

#### 34. GlassAvatar
**Purpose:** User avatars
**Features:**
- Glass border with image support
- Fallback to initials with gradient backgrounds
- Status indicator positioning
- Size variants (xs, sm, md, lg, xl)

#### 35. GlassChip
**Purpose:** Tags and chips
**Features:**
- Glass background with text/icon content
- Dismissible with close button
- Selection states for filter chips
- Color variants for categorization

#### 36. GlassAccordion
**Purpose:** Collapsible content
**Features:**
- Glass header with expand/collapse animation
- Smooth height transitions
- Multiple panels support
- Icon rotation animations

#### 37. GlassTabs
**Purpose:** Tab content panels
**Features:**
- Glass content area
- Smooth transition animations
- Lazy loading of tab content
- Keyboard navigation support

---

### Layout Components

#### 38. GlassGrid
**Purpose:** Grid layouts
**Features:**
- Responsive column adjustments
- Glass gap styling
- Item alignment options
- Auto-fit and auto-fill support

#### 39. GlassStack
**Purpose:** Vertical/horizontal stacks
**Features:**
- Consistent spacing between elements
- Alignment and distribution options
- Wrap support for horizontal stacks
- Divider insertion capabilities

#### 40. GlassDivider
**Purpose:** Section separators
**Features:**
- Glass line with gradient effects
- Horizontal and vertical orientations
- Text integration for labeled sections
- Thickness and opacity variants

#### 41. GlassSpacing
**Purpose:** Consistent spacing utilities
**Features:**
- Predefined spacing scale (4, 8, 16, 24, 32, 48pt)
- Margin and padding variants
- Responsive spacing adjustments
- Negative spacing support

---

### Specialized Components

#### 42. GlassDatePicker
**Purpose:** Date selection
**Features:**
- Glass calendar with gradient highlights
- Range selection support
- Min/max date constraints
- Localization support

#### 43. GlassTimePicker
**Purpose:** Time selection
**Features:**
- Glass wheels for hour/minute selection
- 12/24 hour format support
- Smooth scrolling animations
- Haptic feedback on selection

#### 44. GlassDropdown
**Purpose:** Dropdown menus
**Features:**
- Glass menu with backdrop blur
- Keyboard navigation
- Multi-select capabilities
- Search filtering within options

#### 45. GlassPopover
**Purpose:** Contextual overlays
**Features:**
- Glass background with arrow pointers
- Smart positioning to avoid screen edges
- Touch-outside-to-dismiss
- Animation entrance effects

#### 46. GlassTooltip
**Purpose:** Help tooltips
**Features:**
- Small glass containers with text
- Auto-positioning near trigger elements
- Delay timing for hover/press
- Accessibility integration

#### 47. GlassDrawer
**Purpose:** Side navigation
**Features:**
- Full-height glass panel
- Backdrop blur overlay
- Gesture-based open/close
- Menu item organization

#### 48. GlassBottomSheet
**Purpose:** Bottom sliding panels
**Features:**
- Glass background with drag handle
- Multiple snap points (collapsed, half, full)
- Keyboard avoidance behavior
- Swipe-to-dismiss support

---

### Media Components

#### 49. GlassImage
**Purpose:** Images with glass overlay effects
**Features:**
- Glass loading overlays
- Error state with glass placeholders
- Aspect ratio maintenance
- Zoom and pan capabilities

#### 50. GlassVideo
**Purpose:** Video player controls
**Features:**
- Glass control overlay
- Progress bar with glass styling
- Play/pause with glass buttons
- Fullscreen glass controls

#### 51. GlassAudio
**Purpose:** Audio player with glass controls
**Features:**
- Glass waveform visualization
- Progress scrubbing with glass thumb
- Volume controls with glass sliders
- Playlist management interface

---

### Utility Components

#### 52. GlassScrollView
**Purpose:** Enhanced scroll containers
**Features:**
- Glass fade effects at scroll edges
- Scroll position indicators
- Pull-to-refresh with glass animations
- Snap-to-points support

#### 53. GlassSafeAreaView
**Purpose:** Safe area with glass background
**Features:**
- Automatic safe area detection
- Glass background extension into safe areas
- StatusBar style coordination
- Keyboard safe area handling

#### 54. GlassKeyboardAvoidingView
**Purpose:** Keyboard handling
**Features:**
- Glass background maintenance during keyboard animations
- Smooth transition animations
- Content repositioning strategies
- Keyboard height detection

#### 55. GlassRefreshControl
**Purpose:** Pull-to-refresh
**Features:**
- Glass-styled refresh indicator
- Smooth animation transitions
- Haptic feedback on trigger
- Custom refresh animations

## Implementation Priority

### Phase 1: Essential Components (Morning App Core)
**Target:** Basic functionality for alarm, habit, healing screens
- ✅ GlassCard, GlassProgressBar, GlassStatusIndicator
- 🔄 GlassContainer, GlassText, GlassHeading, GlassButton
- 📋 GlassTextInput, GlassSwitch, GlassAlert, GlassActivityIndicator

### Phase 2: Enhanced Experience
**Target:** Rich interactions and better UX
- GlassModal, GlassDrawer, GlassBottomSheet
- GlassList, GlassListItem, GlassAvatar
- GlassDatePicker, GlassTimePicker, GlassToggleButton

### Phase 3: Advanced Features
**Target:** Premium experience and specialized use cases
- Media components (GlassImage, GlassAudio)
- Complex data display (GlassTable, GlassAccordion)
- Advanced interactions (GlassPopover, GlassTooltip)

## Technical Specifications

### Base Glass Component Interface
```typescript
interface BaseGlassComponent {
  variant?: 'default' | 'darker' | 'lighter' | 'primary';
  depth?: 1 | 2 | 3 | 4 | 5;
  style?: ViewStyle;
  disabled?: boolean;
  animated?: boolean;
  testID?: string;
}
```

### Animation Standards
- **Duration:** 300ms for most interactions
- **Easing:** iOS default easing curves
- **Performance:** Use native driver when possible
- **Accessibility:** Respect reduced motion preferences

### Color System
- **Primary Text:** #FFFFFF (pure white)
- **Secondary Text:** rgba(255, 255, 255, 0.85)
- **Tertiary Text:** rgba(255, 255, 255, 0.6)
- **Glass Borders:** rgba(255, 255, 255, 0.1-0.35)
- **Glass Backgrounds:** rgba(255, 255, 255, 0.05-0.25)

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

This glassmorphism design system provides a comprehensive foundation for building beautiful, accessible, and consistent user interfaces in the Wake Up mobile application, following proven patterns from the speakup-web design system.