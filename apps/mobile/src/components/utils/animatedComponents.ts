import { Animated } from 'react-native';
import { TouchableOpacity } from 'react-native';

// Create properly typed animated components with explicit typing
export const AnimatedView = Animated.View as typeof Animated.View;
export const AnimatedText = Animated.Text as typeof Animated.Text;
export const AnimatedScrollView =
  Animated.ScrollView as typeof Animated.ScrollView;
export const AnimatedImage = Animated.Image as typeof Animated.Image;
export const AnimatedTouchableOpacity =
  Animated.createAnimatedComponent(TouchableOpacity);
