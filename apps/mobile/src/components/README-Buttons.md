# Glass Button System

Complete interactive button system with glass morphism effects, animations, and haptic feedback.

## Components

### 1. GlassButton (Enhanced)

Enhanced version of the original glass button with all variants, animations, and states.

```tsx
import { GlassButton } from './components';

<GlassButton
  title="Click Me"
  variant="primary" // primary, secondary, danger, ghost
  size="medium" // small, medium, large
  onPress={() => console.log('Pressed')}
  loading={false}
  disabled={false}
  hapticEnabled={true}
/>;
```

**Features:**

- 4 variants: primary, secondary, danger, ghost
- 3 sizes: small (36pt), medium (50pt), large (56pt)
- Loading states with activity indicators
- Disabled states
- Press animations (scale 0.95 on press)
- Haptic feedback (iOS)
- Minimum 44pt touch targets

### 2. GlassIconButton

Icon-only buttons for actions that don't need text labels.

```tsx
import { GlassIconButton } from './components';

<GlassIconButton
  variant="primary"
  size="medium"
  onPress={() => console.log('Icon pressed')}
>
  <YourIconComponent />
</GlassIconButton>;
```

**Features:**

- Square shape with proper touch targets
- Same variants and animations as GlassButton
- Perfect for toolbars and action buttons

### 3. GlassToggleButton

Toggle buttons with animated state transitions.

```tsx
import { GlassToggleButton } from './components';

const [isToggled, setIsToggled] = useState(false);

<GlassToggleButton
  title="Toggle Feature"
  isToggled={isToggled}
  onToggle={setIsToggled}
  size="medium"
  activeColor="rgba(59, 130, 246, 0.4)"
  inactiveColor="rgba(255, 255, 255, 0.1)"
>
  <ToggleIcon />
</GlassToggleButton>;
```

**Features:**

- Smooth color transitions between states
- Animated background and border colors
- Support for icons alongside text
- Custom active/inactive colors

### 4. GlassFloatingButton (FAB)

Floating Action Buttons with glass effects and show/hide animations.

```tsx
import { GlassFloatingButton } from './components';

<GlassFloatingButton
  size="medium"
  position="bottom-right"
  visible={true}
  onPress={() => console.log('FAB pressed')}
>
  <PlusIcon />
</GlassFloatingButton>;
```

**Features:**

- 3 sizes: small (48pt), medium (56pt), large (64pt)
- 3 positions: bottom-right, bottom-left, bottom-center
- Show/hide animations with slide up/down
- Extended FAB support (with text)
- Loading states

## Animation System

All buttons use React Native's Animated API for smooth, native-driver animations:

- **Press Animation**: Scale 0.95 with spring physics
- **Hover Effects**: Scale 1.02 (on supported platforms)
- **State Transitions**: 200ms timing for color changes
- **Visibility**: Slide and fade animations for FABs

## Haptic Feedback

Buttons include iOS haptic feedback using `Vibration.vibrate([1])`:

- Triggered on press (can be disabled with `hapticEnabled={false}`)
- Only active on iOS platform
- Light impact feedback for better UX

## Accessibility

- Minimum 44pt touch targets (iOS HIG compliance)
- Proper disabled states with visual feedback
- `testID` support for automated testing
- Screen reader friendly (inherit from TouchableOpacity)

## Glass Morphism Effects

- Blur effects with transparent backgrounds
- Subtle border highlighting
- Depth through shadows and elevation
- Consistent with existing GlassCard system

## Usage Examples

See `/src/components/ButtonDemo.tsx` for comprehensive examples of all button types and states.

## Color Variants

### Primary

- Background: `rgba(59, 130, 246, 0.3)`
- Border: `rgba(96, 165, 250, 0.5)`
- Text: White with high opacity

### Secondary

- Background: Transparent
- Border: `rgba(255, 255, 255, 0.5)`
- Text: White with medium opacity

### Danger

- Background: `rgba(239, 68, 68, 0.3)`
- Border: `rgba(248, 113, 113, 0.5)`
- Text: White with high opacity

### Ghost

- Background: `rgba(255, 255, 255, 0.05)`
- Border: Transparent
- Text: White with lower opacity

## Performance

- Uses `useNativeDriver: true` for all transform animations
- Optimized touch handling with `Pressable`
- Minimal re-renders with proper state management
- Efficient memory usage with reused animation values
