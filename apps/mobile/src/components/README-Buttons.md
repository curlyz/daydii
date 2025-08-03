# Glass Button System

Complete interactive button system with glass morphism effects, animations, and haptic feedback. Integrated with Daydii's tRPC + SQLite hybrid architecture for seamless user interactions.

## Components

### 1. GlassButton (Enhanced)

Enhanced version of the original glass button with all variants, animations, and states.

```tsx
import { GlassButton } from '@/components';
import { analytics } from '@/services/analytics';
import { useSportsClubs } from '@/services/api/SimpleAPI.service';

function SportClubCard({ club }) {
  const { joinClub } = useSportsClubs();
  const [isJoining, setIsJoining] = useState(false);

  const handleJoinClub = async () => {
    setIsJoining(true);
    analytics.track('club_join_button_pressed', { clubId: club.id });

    try {
      await joinClub(club.id, {
        introduction: 'Excited to join!',
        skillLevel: 'intermediate',
      });
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <GlassButton
      title="Join Club"
      variant="primary"
      size="medium"
      onPress={handleJoinClub}
      loading={isJoining}
      disabled={club.isFull}
      hapticEnabled={true}
    />
  );
}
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
import { GlassIconButton } from '@/components';
import { logger } from '@/services/logger';
import { PlusIcon } from 'react-native-heroicons/solid';

function CreateHabitButton() {
  const handleCreateHabit = () => {
    logger.info('Create habit button pressed');
    // Navigate to habit creation (SQLite operation)
    navigation.navigate('CreateHabit');
  };

  return (
    <GlassIconButton
      variant="primary"
      size="medium"
      onPress={handleCreateHabit}
    >
      <PlusIcon size={24} color="white" />
    </GlassIconButton>
  );
}
```

**Features:**

- Square shape with proper touch targets
- Same variants and animations as GlassButton
- Perfect for toolbars and action buttons

### 3. GlassToggleButton

Toggle buttons with animated state transitions.

```tsx
import { GlassToggleButton } from '@/components';
import { analytics } from '@/services/analytics';
import { useUserPreferences } from '@/hooks/useDatabase';

function SmartAlarmToggle() {
  const { preferences, updatePreference } = useUserPreferences();
  const [isSmartAlarmEnabled, setIsSmartAlarmEnabled] = useState(
    preferences.smartAlarmEnabled
  );

  const handleToggle = (enabled: boolean) => {
    setIsSmartAlarmEnabled(enabled);
    updatePreference('smartAlarmEnabled', enabled); // SQLite update

    analytics.track('smart_alarm_toggled', {
      enabled,
      screen: 'sleep_settings',
    });
  };

  return (
    <GlassToggleButton
      title="Smart Alarm"
      isToggled={isSmartAlarmEnabled}
      onToggle={handleToggle}
      size="medium"
      activeColor="rgba(59, 130, 246, 0.4)"
      inactiveColor="rgba(255, 255, 255, 0.1)"
    />
  );
}
```

**Features:**

- Smooth color transitions between states
- Animated background and border colors
- Support for icons alongside text
- Custom active/inactive colors

### 4. GlassFloatingButton (FAB)

Floating Action Buttons with glass effects and show/hide animations.

```tsx
import { GlassFloatingButton } from '@/components';
import { useCreateClub } from '@/services/api/SimpleAPI.service';
import { PlusIcon } from 'react-native-heroicons/solid';

function SportScreen() {
  const createClubMutation = useCreateClub();
  const [showCreateModal, setShowCreateModal] = useState(false);

  const handleCreateClub = () => {
    setShowCreateModal(true);
    analytics.track('create_club_fab_pressed', {
      screen: 'sports_community',
    });
  };

  return (
    <View style={{ flex: 1 }}>
      {/* Sports content */}
      <GlassFloatingButton
        size="medium"
        position="bottom-right"
        visible={true}
        onPress={handleCreateClub}
        loading={createClubMutation.isLoading}
      >
        <PlusIcon size={24} color="white" />
      </GlassFloatingButton>
    </View>
  );
}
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

## Performance & Integration

### React Native Optimization

- **Native Driver**: Uses `useNativeDriver: true` for 60fps animations
- **Pressable API**: Modern touch handling with better accessibility
- **Memoization**: Minimal re-renders with `React.memo` and `useCallback`
- **Animation Values**: Reused Reanimated SharedValues for memory efficiency

### Architecture Integration

- **tRPC Loading States**: Buttons automatically show loading during API calls
- **SQLite Operations**: Instant feedback for offline-first database operations
- **Analytics Tracking**: Built-in PostHog event tracking for user interactions
- **Error Handling**: Integrated with unified logger service for debugging
- **Accessibility**: Full VoiceOver/TalkBack support with proper ARIA labels
