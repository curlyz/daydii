# Authentication System

## Overview

Daydii implements authentication using **Clerk OAuth** with support for Google and Apple sign-in, plus guest mode for limited functionality. The system uses modal-based authentication flow with sophisticated animations and haptic feedback.

## Current Implementation

### Core Components

#### AuthModal (`/apps/mobile/src/screens/auth/Auth.screen.tsx`)

The main authentication interface presented as a modal overlay.

**Key Features:**

- Glass morphism design with blur backdrop
- Animated entrance/exit with React Native Reanimated 3
- Loading states with spinning animations
- Haptic feedback on all interactions

**Authentication Methods:**

```typescript
// Google OAuth
const { createdSessionId, signIn, signUp, setActive } = await startSSOFlow({
  strategy: "oauth_google",
  redirectUrl: Linking.createURL("/"),
});

// Apple OAuth
const { createdSessionId, signIn, signUp, setActive } = await startSSOFlow({
  strategy: "oauth_apple",
  redirectUrl: Linking.createURL("/"),
});
```

#### ClerkUserButton (`/apps/mobile/src/components/integrations/ClerkUserButton.tsx`)

User avatar button that triggers authentication or shows user profile.

**Interface:**

```typescript
const { isSignedIn, user } = useUser();
const { signOut } = useAuth();
const { presentModal } = useModalNavigation();

// Trigger auth modal
presentModal(<AuthModal />, 'auth');
```

### Authentication Flow

1. **Initial State**: Guest mode (dashed border avatar with indicator)
2. **Authentication Trigger**: Tap user button → Auth modal presented
3. **OAuth Flow**:
   - User selects Google/Apple
   - Clerk handles OAuth redirect
   - Session created and stored
   - Modal dismissed automatically
4. **Authenticated State**: Solid avatar with user initials

### Guest Mode

**Limited Features:**

- No cross-device sync
- Local data only
- Limited community features
- Clear visual indicators (dashed border, green indicator dot)

### UI Components Used

```typescript
// Glass design system components
import GlassCard from "@/components/ui/layout/Card";
import { GlassVStack } from "@/components/ui/layout/Stack";
import { GlassHeading, GlassText } from "@/components/ui/display/Typography";

// Animation components
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withRepeat,
} from "react-native-reanimated";
```

## Integration Points

### Modal Navigation System

```typescript
// ModalNavigation.context.tsx integration
const { presentModal, dismissModal } = useModalNavigation();
```

### Analytics Tracking

```typescript
// Uses Logger service for auth events
import { logger } from "@/services/logger";

logger.debug("Additional steps required", {
  signIn: !!signIn,
  signUp: !!signUp,
});
logger.error("Google OAuth error", err);
```

## Configuration

### Clerk Setup

- **Providers**: Google OAuth, Apple OAuth
- **Redirect URL**: Uses `Linking.createURL('/')` for deep linking
- **Session Management**: Automatic session creation and storage

### UI Styling

- **Theme**: Glass morphism with dark theme
- **Animations**: Spring animations for modals, spin for loading states
- **Colors**: Uses `useUIColors()` hook for consistent theming

## Security Features

- OAuth 2.0 with PKCE flow
- Secure token storage via Clerk
- No local password storage
- Proper error handling for failed authentication

## Error Handling

```typescript
try {
  // OAuth flow
} catch (err: unknown) {
  logger.error(
    "OAuth error",
    err instanceof Error ? err : new Error(String(err)),
  );
  // TODO: Show toast notification (not yet implemented)
} finally {
  setLoadingState(null);
  spinValue.value = 0;
}
```

## Known Limitations

1. **Toast Notifications**: Error feedback uses console logging - toast system not implemented
2. **Profile Menu**: Authenticated users currently only have sign-out option
3. **Social Features**: Community accountability features not fully implemented
4. **Session Persistence**: Relies entirely on Clerk's session management

## Implementation Status

✅ **Working:**

- Google/Apple OAuth flows
- Guest mode functionality
- Modal presentation/dismissal
- User state management
- Avatar display with initials
- Haptic feedback
- Loading animations

⚠️ **Incomplete:**

- User profile management modal
- Error toast notifications
- Advanced user settings
- Community features integration

## Usage Examples

### Triggering Authentication

```typescript
import { useModalNavigation } from '@/contexts/ModalNavigation.context';
import AuthModal from '@/screens/auth/Auth.screen';

const { presentModal } = useModalNavigation();

// Show auth modal
presentModal(<AuthModal />, 'auth');
```

### Checking Auth State

```typescript
import { useUser, useAuth } from "@clerk/clerk-expo";

const { isSignedIn, user } = useUser();
const { signOut } = useAuth();

if (isSignedIn) {
  // User is authenticated
  const userInitials = user?.firstName?.[0] + user?.lastName?.[0];
} else {
  // Guest mode
}
```

## Dependencies

```json
{
  "@clerk/clerk-expo": "OAuth provider",
  "expo-linking": "Deep link handling",
  "expo-haptics": "Tactile feedback",
  "react-native-reanimated": "Animations",
  "expo-blur": "Modal backdrop effects"
}
```
