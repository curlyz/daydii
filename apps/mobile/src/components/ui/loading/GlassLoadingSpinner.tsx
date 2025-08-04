import React from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useUIColors } from '../../../hooks/useUIColors.hook';

interface GlassLoadingSpinnerProps {
  size?: 'small' | 'medium' | 'large';
  showBackground?: boolean;
}

const GlassLoadingSpinner: React.FC<GlassLoadingSpinnerProps> = ({
  size = 'medium',
  showBackground = true,
}) => {
  const uiColors = useUIColors();
  const rotation = useSharedValue(0);

  React.useEffect(() => {
    rotation.value = withRepeat(withTiming(360, { duration: 1000 }), -1, false);
  }, [rotation]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const getSizeConfig = () => {
    switch (size) {
      case 'small':
        return { containerSize: 40, spinnerSize: 'small' as const };
      case 'large':
        return { containerSize: 80, spinnerSize: 'large' as const };
      default:
        return { containerSize: 60, spinnerSize: 'medium' as const };
    }
  };

  const { containerSize, spinnerSize } = getSizeConfig();

  const containerStyle = [
    styles.container,
    {
      width: containerSize,
      height: containerSize,
      backgroundColor: showBackground ? uiColors.background : 'transparent',
      borderColor: showBackground ? uiColors.border.primary : 'transparent',
    },
  ];

  return (
    <View style={containerStyle}>
      <Animated.View style={animatedStyle}>
        <ActivityIndicator
          size={spinnerSize as 'small' | 'large'}
          color={uiColors.text.primary}
        />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
  },
});

export default GlassLoadingSpinner;
