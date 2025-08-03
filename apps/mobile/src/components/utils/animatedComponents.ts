import Animated from 'react-native-reanimated';

// Create properly typed animated components to fix TypeScript JSX errors
// These are simply re-exports of the native Animated components with proper typing

export const AnimatedView = Animated.View;
export const AnimatedText = Animated.Text;
export const AnimatedScrollView = Animated.ScrollView;
export const AnimatedImage = Animated.Image;
export const AnimatedFlatList = Animated.FlatList;
// Note: SectionList not available in react-native-reanimated v3
// Use regular SectionList or create custom animated wrapper if needed

// Default export for convenience
export default {
  View: AnimatedView,
  Text: AnimatedText,
  ScrollView: AnimatedScrollView,
  Image: AnimatedImage,
  FlatList: AnimatedFlatList,
};
