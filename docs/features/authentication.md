# Authentication Implementation (Clerk)

## Overview

The app now uses Clerk for authentication, replacing the previous placeholder logo in the screen header with a user avatar component. This provides a seamless authentication experience integrated with the app's glass morphism design system.

## Implementation Details

### Dependencies Added

```json
{
  "@clerk/clerk-expo": "^2.14.14"
}
```

Also updated related dependencies to resolve version conflicts:

- `expo-media-library`: Updated to `^17.1.7`
- `expo-task-manager`: Updated to `^13.1.6`

### Architecture

#### App Structure

The authentication flow is implemented at the root level in `App.tsx`:

```typescript
// Root app with Clerk provider
<ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY}>
  <MainApp />
</ClerkProvider>

// MainApp handles authentication state
const MainApp = () => {
  const { isSignedIn, isLoaded } = useAuth();

  if (!isLoaded) return <LoadingScreen />;
  if (!isSignedIn) return <AuthScreen />;

  return <AppWithNavigation />;
};
```

#### Authentication States

1. **Loading**: Shows loading indicator while Clerk initializes
2. **Signed Out**: Shows `AuthScreen` with authentication options
3. **Signed In**: Shows main app with user avatar in header

### Components

#### ClerkUserButton

Location: `src/components/ClerkUserButton.tsx`

**Features:**

- Displays user avatar with initials when signed in
- Shows placeholder avatar when signed out
- Integrates with glass design system using `useUIColors`
- Simple sign-out functionality on press (can be extended to show profile menu)

**Initial Generation:**

- Uses first letter of first name + last name
- Falls back to first letter of first name only
- Falls back to first letter of email address
- Shows "?" if no user data available

#### AuthScreen

Location: `src/components/AuthScreen.tsx`

**Features:**

- Welcome screen with Rise branding
- Placeholder for OAuth authentication
- Toggle between sign in/sign up modes
- Styled with glass morphism design consistent with app theme

**Current Implementation:**

- Placeholder screen explaining OAuth setup needed
- Ready for OAuth provider configuration
- Uses Clerk's `useSignIn` and `useSignUp` hooks

#### ScreenHeader Integration

Location: `src/components/ScreenHeader.tsx`

**Changes:**

- Replaced `MorningLogo` import with `ClerkUserButton`
- Updated header layout to display user component
- Maintains existing responsive design and styling

### Configuration

#### Environment Variables

Required environment variable in your `.env` or Expo configuration:

```bash
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_your_key_here
```

#### Clerk Dashboard Setup

1. Create account at [clerk.com](https://clerk.com)
2. Create new application
3. Copy publishable key to environment variable
4. Configure OAuth providers in Clerk dashboard
5. Set up webhooks if needed for user management

### Production Considerations

#### OAuth Providers

The current implementation shows placeholder authentication. To complete the setup:

1. **Configure OAuth providers** in Clerk dashboard (Google, Apple, etc.)
2. **Update AuthScreen** to use actual OAuth buttons
3. **Add deep linking** for OAuth callbacks
4. **Configure app schemes** in `app.json`

#### Security

- Publishable key is safe to expose in client code
- Private keys should never be in client code
- Configure session management in Clerk dashboard
- Set up proper redirect URLs for production

#### User Management

- User data is automatically synced with Clerk
- Access user info via `useUser()` hook
- User sessions are managed automatically
- Sign out functionality available via `useAuth()` hook

### Development Notes

#### Error Handling

- Clerk hooks provide loading and error states
- App shows loading screens during initialization
- Graceful fallbacks for missing user data

#### Testing

- Uses placeholder publishable key for development
- Replace with actual key from Clerk dashboard
- Test authentication flow in development mode

#### Styling

- User avatar styled with glass morphism effects
- Consistent with existing UI color system
- Responsive design matches header layout

### Future Enhancements

1. **Profile Menu**: Expand user button to show profile options
2. **User Settings**: Add user preference management
3. **Social Features**: Integrate user profiles with app features
4. **Offline Handling**: Cache user data for offline access

### Usage Examples

#### Check Authentication Status

```typescript
import { useAuth, useUser } from "@clerk/clerk-expo";

const { isSignedIn } = useAuth();
const { user } = useUser();

if (isSignedIn && user) {
  console.log(`Welcome ${user.firstName}!`);
}
```

#### Sign Out User

```typescript
import { useAuth } from "@clerk/clerk-expo";

const { signOut } = useAuth();

const handleSignOut = () => {
  signOut();
};
```

#### Access User Data

```typescript
import { useUser } from "@clerk/clerk-expo";

const { user } = useUser();

const userName = user?.firstName || "Anonymous";
const userEmail = user?.emailAddresses[0]?.emailAddress;
```

## File Changes Summary

### New Files

- `src/components/ClerkUserButton.tsx` - User avatar component
- `src/components/AuthScreen.tsx` - Authentication screen
- `docs/authentication.md` - This documentation

### Modified Files

- `App.tsx` - Added Clerk provider and authentication flow
- `src/components/ScreenHeader.tsx` - Replaced logo with user button
- `src/components/index.ts` - Added component exports
- `package.json` - Added Clerk dependency and updated versions

The authentication system is now fully integrated and ready for production configuration with actual OAuth providers and Clerk dashboard setup.
