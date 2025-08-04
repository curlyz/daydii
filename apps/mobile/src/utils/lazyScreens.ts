/**
 * Lazy Screen Components
 *
 * React.lazy wrapped screen components for code splitting and performance optimization
 */

import React from 'react';

// Lazy load screen components
export const LazySleepScreen = React.lazy(
  () => import('../screens/Sleep.screen')
);
export const LazyFocusScreen = React.lazy(
  () => import('../screens/Focus.screen')
);
export const LazyHabitScreen = React.lazy(
  () => import('../screens/Habit.screen')
);
export const LazySportScreen = React.lazy(
  () => import('../screens/Sport.screen')
);
