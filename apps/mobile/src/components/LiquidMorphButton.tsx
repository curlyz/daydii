import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  withSpring,
  withSequence,
  runOnJS,
  useAnimatedStyle,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

interface LiquidMorphButtonProps {
  title: string;
  selected: boolean;
  onPress: () => void;
  children?: React.ReactNode;
}

const LiquidMorphButton: React.FC<LiquidMorphButtonProps> = ({
  title,
  selected,
  onPress,
  children,
}) => {
  // Liquid morphing animations
  const scale = useSharedValue(1);
  const borderRadius = useSharedValue(20);
  const skewX = useSharedValue(0);
  const skewY = useSharedValue(0);
  const backgroundColor = useSharedValue(selected ? 0.3 : 0.08);

  const morphAndPress = () => {
    // Haptic feedback
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // LIQUID MORPH SEQUENCE
    scale.value = withSequence(
      withSpring(1.1, { damping: 8, stiffness: 300 }), // Expand
      withSpring(0.95, { damping: 8, stiffness: 300 }), // Contract
      withSpring(1, { damping: 12, stiffness: 400 }) // Settle
    );

    // LIQUID DISTORTION
    skewX.value = withSequence(
      withSpring(selected ? -5 : 5, { damping: 10, stiffness: 200 }),
      withSpring(0, { damping: 15, stiffness: 300 })
    );

    skewY.value = withSequence(
      withSpring(selected ? 3 : -3, { damping: 10, stiffness: 200 }),
      withSpring(0, { damping: 15, stiffness: 300 })
    );

    // MORPHING BORDER RADIUS
    borderRadius.value = withSequence(
      withSpring(selected ? 35 : 8, { damping: 8, stiffness: 200 }),
      withSpring(20, { damping: 12, stiffness: 300 })
    );

    // COLOR WAVE
    backgroundColor.value = withSpring(selected ? 0.08 : 0.3, {
      damping: 15,
      stiffness: 150,
    });

    // Call the actual press handler after a slight delay
    setTimeout(() => {
      runOnJS(onPress)();
    }, 50);
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { skewX: `${skewX.value}deg` },
      { skewY: `${skewY.value}deg` },
    ],
    borderRadius: borderRadius.value,
    backgroundColor: `rgba(255, 255, 255, ${backgroundColor.value})`,
  }));

  const textAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { skewX: `${-skewX.value * 0.3}deg` }, // Counter-skew text slightly
      { skewY: `${-skewY.value * 0.3}deg` },
    ],
  }));

  return (
    <TouchableOpacity activeOpacity={1} onPress={morphAndPress}>
      <Animated.View style={[styles.button, animatedStyle]}>
        <Animated.Text style={[styles.buttonText, textAnimatedStyle]}>
          {title}
        </Animated.Text>
        {children}
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    height: 72,
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
  },
});

export default LiquidMorphButton;
