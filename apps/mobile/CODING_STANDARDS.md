# Daydii Mobile App - Coding Standards & Style Guide

## Table of Contents

1. [General Principles](#general-principles)
2. [TypeScript Guidelines](#typescript-guidelines)
3. [React & React Native Patterns](#react--react-native-patterns)
4. [Component Structure](#component-structure)
5. [State Management](#state-management)
6. [Animation Guidelines](#animation-guidelines)
7. [Database & Services](#database--services)
8. [Error Handling](#error-handling)
9. [Performance Guidelines](#performance-guidelines)
10. [Documentation Standards](#documentation-standards)
11. [Testing Practices](#testing-practices)
12. [Security Guidelines](#security-guidelines)

## General Principles

### Code Quality Fundamentals

- **Readability over cleverness**: Write code for humans to read
- **Consistency**: Follow established patterns within the codebase
- **Maintainability**: Design for future changes and debugging
- **Performance**: Optimize for React Native mobile constraints
- **Type Safety**: Leverage TypeScript for compile-time error detection
- **Security First**: Never compromise on user data protection

### Function Length Guidelines

- **Maximum 50 lines per function** (excluding TypeScript interfaces/types)
- Complex functions should be broken into smaller, focused utilities
- Use meaningful function names that describe intent
- Single Responsibility Principle: One function, one job

### File Organization

```
src/
├── components/          # Reusable UI components (Glass design system)
├── screens/            # Screen-level components
├── services/           # Business logic and external integrations
├── hooks/              # Custom React hooks
├── contexts/           # React context providers
├── utils/              # Pure utility functions
├── db/                 # Database layer (Drizzle ORM)
├── types/              # TypeScript type definitions
└── constants/          # App-wide constants
```

## TypeScript Guidelines

### Type Safety Rules

- **No `any` types** in production code (use `unknown` or specific types)
- **Strict null checks**: Handle null/undefined explicitly
- **Interface over type** for object definitions
- **Generic constraints**: Use bounded generics for type safety

```typescript
// ✅ Good: Specific, well-defined interface
interface UserProfile {
  id: string;
  name: string;
  email: string;
  preferences?: UserPreferences;
}

// ❌ Bad: Using any type
const userData: any = fetchUserData();

// ✅ Good: Generic with constraints
interface DatabaseService<T extends { id: string }> {
  findById(id: string): Promise<T | null>;
  create(data: Omit<T, 'id'>): Promise<T>;
}
```

### Import Organization

```typescript
// 1. External libraries (React, React Native, etc.)
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated';

// 2. Internal imports with path mapping
import { useBackground } from '@/contexts/Background.context';
import { GlassButton } from '@/components/ui/interactive';
import { logger } from '@/services/logger';

// 3. Type-only imports (separate section)
import type { ComponentProps } from 'react';
import type { SleepProfile } from '@/types/sleep';
```

## React & React Native Patterns

### Component Structure

```typescript
/**
 * GlassInput - A reusable input component with glassmorphism design
 *
 * @param label - Input field label
 * @param error - Whether the input has an error state
 * @param onChangeText - Callback when text changes
 */
interface GlassInputProps {
  label: string;
  error?: boolean;
  errorMessage?: string;
  onChangeText?: (text: string) => void;
  // ... other props
}

const GlassInput: React.FC<GlassInputProps> = ({
  label,
  error = false,
  errorMessage,
  onChangeText,
  ...rest
}) => {
  // Hooks (useState, useEffect, custom hooks)
  const [isFocused, setIsFocused] = useState(false);
  const uiColors = useUIColors();

  // Event handlers
  const handleFocus = useCallback(() => {
    setIsFocused(true);
  }, []);

  // Render
  return (
    <View style={styles.container}>
      {/* Component JSX */}
    </View>
  );
};

// Styles at the bottom
const styles = StyleSheet.create({
  container: {
    // styles
  },
});

export default GlassInput;
```

### Hooks Guidelines

- **Custom hooks start with `use`**: `useUIColors`, `useAudioController`
- **Dependency arrays**: Always specify dependencies for useEffect/useMemo
- **Hook composition**: Build complex hooks from simpler ones
- **Performance optimization**: Use useMemo/useCallback judiciously

```typescript
// ✅ Good: Well-structured custom hook
export const useAudioController = () => {
  const [audioState, setAudioState] = useState(initialState);

  const playPreview = useCallback(async (method: WakeUpMethod) => {
    try {
      // Implementation
    } catch (error) {
      logger.error('Failed to play preview', error);
    }
  }, []);

  return {
    audioState,
    playPreview,
    // Other methods
  };
};
```

## Component Structure

### Glass Design System Components

All UI components follow the "Glass" naming convention and design patterns:

```typescript
// Component interface with clear prop definitions
interface GlassButtonProps {
  title?: string;
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  loading?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
  children?: React.ReactNode;
}

// Component implementation with proper TypeScript
const GlassButton: React.FC<GlassButtonProps> = ({
  title,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  loading = false,
  onPress,
  style,
  children,
}) => {
  // Hook usage at the top
  const uiColors = useUIColors();

  // Event handlers
  const handlePress = useCallback(() => {
    if (disabled || loading) return;
    onPress?.();
  }, [disabled, loading, onPress]);

  // Computed styles
  const buttonStyles = useMemo(() => [
    styles.button,
    styles[variant],
    styles[size],
    disabled && styles.disabled,
    style,
  ], [variant, size, disabled, style]);

  return (
    <TouchableOpacity
      style={buttonStyles}
      onPress={handlePress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {children || <Text style={styles.text}>{title}</Text>}
    </TouchableOpacity>
  );
};
```

## State Management

### Context Usage Patterns

- **BackgroundContext**: Dynamic gradients and screen themes
- **ModalNavigationContext**: Modal presentation/dismissal
- **NavigationPreferencesContext**: User navigation settings
- **MusicPlayerContext**: Audio playback state

```typescript
// ✅ Good: Well-structured context
interface BackgroundContextValue {
  currentGradient: GradientConfig;
  setScreenGradient: (screen: ScreenType) => void;
  isTransitioning: boolean;
}

const BackgroundContext = createContext<BackgroundContextValue | undefined>(
  undefined
);

export const useBackground = () => {
  const context = useContext(BackgroundContext);
  if (!context) {
    throw new Error('useBackground must be used within a BackgroundProvider');
  }
  return context;
};
```

### Local State Guidelines

- **useState**: For simple component state
- **useReducer**: For complex state with multiple actions
- **useMemo**: For expensive computations
- **useCallback**: For stable function references

## Animation Guidelines

### React Native Reanimated (Mandatory)

**CRITICAL RULES:**

- **ONLY use react-native-reanimated** - legacy `Animated` API is banned
- **Worklet Safety**: ESLint prevents JS functions in worklets
- **No direct .value access** in render - use `useAnimatedStyle`

```typescript
// ✅ CORRECT: Using useAnimatedStyle
const AnimatedComponent: React.FC = () => {
  const opacity = useSharedValue(1);
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return <Animated.View style={animatedStyle} />;
};

// ❌ WRONG: Direct .value access in render
<View style={{ opacity: opacity.value }} />
```

### Animation Patterns

- **Performance**: Animations run on UI thread (60fps)
- **Timing**: Use `withTiming` for smooth transitions
- **Spring**: Use `withSpring` for natural feeling animations
- **Sequences**: Use `withSequence` for complex animations

## Database & Services

### Drizzle ORM Patterns

```typescript
// ✅ Good: Type-safe database operations
export class AlarmService {
  /**
   * Creates a new alarm with validation
   * @param alarmData - The alarm configuration
   * @returns Promise resolving to created alarm
   */
  async createAlarm(alarmData: NewAlarm): Promise<Alarm> {
    const db = await getDb();

    try {
      const [alarm] = await db
        .insert(alarms)
        .values({
          ...alarmData,
          id: generateId(),
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();

      logger.debug('Alarm created successfully', { alarmId: alarm.id });
      return alarm;
    } catch (error) {
      logger.error('Failed to create alarm', error);
      throw new DatabaseError('Unable to create alarm', { cause: error });
    }
  }
}
```

### Service Layer Architecture

- **Single Responsibility**: Each service handles one domain
- **Error Handling**: Consistent error types and logging
- **Type Safety**: Full TypeScript coverage
- **Performance**: Efficient database queries with indexes

## Error Handling

### Error Types and Handling

```typescript
// ✅ Good: Specific error types
export class ValidationError extends Error {
  constructor(
    message: string,
    public field: string,
    public code: string
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

// ✅ Good: Consistent error handling
const handleUserAction = async () => {
  try {
    await performAction();
  } catch (error) {
    if (error instanceof ValidationError) {
      // Handle validation error
      showValidationMessage(error.message);
    } else {
      // Log unexpected errors
      logger.error('Unexpected error in user action', error);
      showGenericError();
    }
  }
};
```

### Error Boundaries

- **React Error Boundaries**: Catch component errors
- **Service Layer**: Handle async operation errors
- **User Feedback**: Provide meaningful error messages

## Performance Guidelines

### React Native Optimization

- **FlatList**: Use for large lists instead of ScrollView
- **Image Optimization**: Use expo-image for better performance
- **Bundle Splitting**: Lazy load screens and heavy components
- **Memory Management**: Avoid memory leaks in listeners/subscriptions

```typescript
// ✅ Good: Optimized component with cleanup
const OptimizedComponent: React.FC = () => {
  useEffect(() => {
    const subscription = audioService.subscribe(handleAudioChange);

    return () => {
      subscription.unsubscribe(); // Cleanup
    };
  }, []);

  // Component implementation
};
```

### Animation Performance

- **Native Driver**: Always use native driver when possible
- **Worklet Functions**: Keep worklets simple and fast
- **Avoid Layout Changes**: Use transform instead of changing layout props

## Documentation Standards

### JSDoc Comments

All public functions, components, and classes must have JSDoc documentation:

````typescript
/**
 * Calculates the optimal wake time based on sleep patterns
 *
 * @param sleepProfile - User's sleep profile data
 * @param targetWakeTime - Desired wake time
 * @param learningData - Historical sleep data for optimization
 * @returns Promise resolving to calculated wake time
 *
 * @throws {ValidationError} When sleep profile is invalid
 * @throws {DatabaseError} When unable to access sleep data
 *
 * @example
 * ```typescript
 * const wakeTime = await calculateOptimalWakeTime(
 *   userProfile,
 *   '07:00',
 *   historicalData
 * );
 * ```
 */
export const calculateOptimalWakeTime = async (
  sleepProfile: SleepProfile,
  targetWakeTime: string,
  learningData: LearningData[]
): Promise<string> => {
  // Implementation
};
````

### Inline Comments

Use inline comments for:

- Complex business logic
- Performance optimizations
- Workarounds for library issues
- Non-obvious code patterns

```typescript
// Calculate sleep debt using a weighted average of the last 7 days
// Weight recent days more heavily (exponential decay)
const sleepDebt = calculateWeightedSleepDebt(recentSleepData, 7);

// WORKAROUND: react-native-reanimated v3.17.4 has issues with direct
// color interpolation, so we handle color changes separately
const animatedStyle = useAnimatedStyle(() => ({
  transform: [{ scale: scale.value }],
  // Color handled separately in component state
}));
```

## Testing Practices

### Unit Testing

```typescript
// ✅ Good: Comprehensive test coverage
describe('AlarmService', () => {
  describe('createAlarm', () => {
    it('should create alarm with valid data', async () => {
      const alarmData: NewAlarm = {
        time: '07:00',
        days: ['monday', 'tuesday'],
        enabled: true,
      };

      const result = await alarmService.createAlarm(alarmData);

      expect(result).toBeDefined();
      expect(result.id).toBeTruthy();
      expect(result.time).toBe('07:00');
    });

    it('should throw ValidationError for invalid time', async () => {
      const invalidData: NewAlarm = {
        time: 'invalid-time',
        days: [],
        enabled: true,
      };

      await expect(alarmService.createAlarm(invalidData)).rejects.toThrow(
        ValidationError
      );
    });
  });
});
```

### Component Testing

- **React Testing Library**: Use for component testing
- **User-focused tests**: Test behavior, not implementation
- **Accessibility**: Ensure components are accessible

## Security Guidelines

### Data Protection

- **Input Validation**: Validate all user inputs
- **SQL Injection**: Use parameterized queries (Drizzle ORM handles this)
- **Sensitive Data**: Never log sensitive information
- **Encryption**: Use secure storage for sensitive data

```typescript
// ✅ Good: Secure data handling
export const storeUserCredentials = async (credentials: UserCredentials) => {
  // Validate input
  if (!isValidCredentials(credentials)) {
    throw new ValidationError('Invalid credentials format');
  }

  // Encrypt before storage
  const encryptedData = await encryptionService.encrypt(credentials);

  // Store securely
  await SecureStore.setItemAsync('user_credentials', encryptedData);

  // Never log sensitive data
  logger.debug('User credentials stored successfully', {
    userId: credentials.userId, // Safe to log
    // credentials: credentials // ❌ Never log this
  });
};
```

### Deep Link Security

- **URL Validation**: Validate all deep link parameters
- **Authentication**: Verify user authentication for sensitive links
- **Rate Limiting**: Prevent abuse of deep link endpoints

## Code Review Checklist

### Before Submitting

- [ ] All functions under 50 lines (with justification for exceptions)
- [ ] JSDoc comments on all public functions/components
- [ ] No `any` types in production code
- [ ] No direct `.value` access in React components
- [ ] Error handling for all async operations
- [ ] Cleanup in useEffect hooks (unsubscribe, cancel timers)
- [ ] TypeScript types for all function parameters and returns
- [ ] Consistent naming conventions (camelCase, PascalCase for components)

### During Review

- [ ] Code follows established patterns
- [ ] Performance implications considered
- [ ] Security vulnerabilities checked
- [ ] Accessibility requirements met
- [ ] Tests cover new functionality
- [ ] Documentation updated if needed

## Technical Debt Management

### TODO Comment Format

```typescript
// TODO: [Issue #123] Refactor this function to use the new audio architecture
// TECH-DEBT: This workaround should be removed when react-native-reanimated v4 is released
// PERFORMANCE: Consider memoizing this expensive calculation
// SECURITY: Add input validation for user-provided URLs
```

### Debt Tracking Categories

- **TECH-DEBT**: Structural improvements needed
- **PERFORMANCE**: Optimization opportunities
- **SECURITY**: Security enhancements required
- **ACCESSIBILITY**: Accessibility improvements
- **REFACTOR**: Code structure improvements

## Enforcement

### Automated Quality Gates

1. **ESLint**: Code style and pattern enforcement
2. **TypeScript**: Type safety compilation
3. **Prettier**: Code formatting consistency
4. **Husky**: Pre-commit hooks for quality checks
5. **Jest**: Unit test coverage requirements

### Quality Metrics

- **Function Length**: Max 50 lines per function
- **Type Coverage**: 100% TypeScript coverage
- **Test Coverage**: 80% minimum for services and utils
- **Documentation**: JSDoc on all public APIs
- **Performance**: No main thread blocking operations

---

## Summary

These coding standards are designed to maintain high code quality, performance, and maintainability in the Daydii mobile application. All team members should follow these guidelines consistently, and any deviations should be discussed and documented with proper justification.

The standards will be enforced through automated tooling and code review processes to ensure consistent application across the entire codebase.
