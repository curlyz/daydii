# Animation Migration Guide: React Native → React Native Reanimated

## Overview

This project enforces the use of **react-native-reanimated** instead of React Native's built-in Animated API for better performance and modern patterns.

## ESLint Rule

The ESLint configuration now **blocks** imports of `Animated` from `react-native`:

```typescript
// ❌ ERROR: This will trigger ESLint error
import { Animated } from 'react-native';

// ✅ CORRECT: Use react-native-reanimated instead
import Animated from 'react-native-reanimated';
```

## Migration Patterns

### 1. Basic Value Creation

```typescript
// OLD (react-native)
const fadeAnim = useRef(new Animated.Value(0)).current;

// NEW (react-native-reanimated)
const fadeAnim = useSharedValue(0);
```

### 2. Simple Animations

```typescript
// OLD (react-native)
Animated.timing(fadeAnim, {
  toValue: 1,
  duration: 500,
  useNativeDriver: true,
}).start();

// NEW (react-native-reanimated)
fadeAnim.value = withTiming(1, { duration: 500 });
```

### 3. Component Usage

```typescript
// OLD (react-native)
<Animated.View style={{ opacity: fadeAnim }}>
  {children}
</Animated.View>

// NEW (react-native-reanimated)
const animatedStyle = useAnimatedStyle(() => ({
  opacity: fadeAnim.value,
}));

<Animated.View style={animatedStyle}>
  {children}
</Animated.View>
```

### 4. Complex Sequences

```typescript
// OLD (react-native)
Animated.sequence([
  Animated.timing(scale, { toValue: 1.1, duration: 150 }),
  Animated.timing(scale, { toValue: 1, duration: 150 }),
]).start();

// NEW (react-native-reanimated)
scale.value = withSequence(
  withTiming(1.1, { duration: 150 }),
  withTiming(1, { duration: 150 })
);
```

### 5. Interpolation

```typescript
// OLD (react-native)
const rotation = animValue.interpolate({
  inputRange: [0, 1],
  outputRange: ['0deg', '360deg'],
});

// NEW (react-native-reanimated)
const animatedStyle = useAnimatedStyle(() => ({
  transform: [
    {
      rotate: interpolate(animValue.value, [0, 1], [0, 360]) + 'deg',
    },
  ],
}));
```

## Migration Strategy

### Step 1: Update Imports

```typescript
// Replace this
import { Animated } from 'react-native';

// With this
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
```

### Step 2: Convert Values

```typescript
// Replace useRef + Animated.Value
const opacity = useRef(new Animated.Value(0)).current;

// With useSharedValue
const opacity = useSharedValue(0);
```

### Step 3: Update Animations

```typescript
// Replace Animated.timing
Animated.timing(opacity, { toValue: 1, duration: 500 }).start();

// With direct assignment + withTiming
opacity.value = withTiming(1, { duration: 500 });
```

### Step 4: Convert Styles

```typescript
// Replace direct style usage
<Animated.View style={{ opacity }}>

// With useAnimatedStyle
const animatedStyle = useAnimatedStyle(() => ({
  opacity: opacity.value,
}));
<Animated.View style={animatedStyle}>
```

## Legacy Support

If you absolutely need the old React Native Animated API, use the centralized wrapper:

```typescript
// ✅ ALLOWED: Import from centralized wrapper
import { AnimatedView, AnimatedText } from '@/components/utils/animatedComponents';

// Use like before
<AnimatedView style={{ opacity: fadeAnim }}>
  {children}
</AnimatedView>
```

## Performance Benefits

React Native Reanimated provides:

- **Better Performance**: Runs on UI thread, not JavaScript thread
- **Gesture Support**: Built-in gesture handling
- **Modern API**: Hooks-based, more intuitive
- **Web Support**: Works on React Native Web
- **TypeScript**: Better type safety

## Common Gotchas

1. **Shared Values**: Use `.value` to access/set values
2. **Animated Styles**: Wrap styles in `useAnimatedStyle()`
3. **Dependencies**: Add shared values to `useAnimatedStyle` dependencies
4. **Worklets**: Some functions need `'worklet';` directive

## Examples in Codebase

✅ **Good Examples:**

- `src/components/AppLogo.tsx` - Modern reanimated usage
- `src/components/AnimatedLinearGradient.tsx` - Hybrid approach

❌ **Files to Migrate:**

- Run `npm run lint:check` to see all files that need migration

## Resources

- [React Native Reanimated Docs](https://docs.swmansion.com/react-native-reanimated/)
- [Migration Guide](https://docs.swmansion.com/react-native-reanimated/docs/guides/migrating-from-animated)
- [Performance Guide](https://docs.swmansion.com/react-native-reanimated/docs/guides/performance)
