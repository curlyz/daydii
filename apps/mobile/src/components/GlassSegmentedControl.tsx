import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ViewStyle,
  TextStyle,
  LayoutChangeEvent,
} from 'react-native';
import { BlurView } from 'expo-blur';

export interface SegmentItem {
  label: string;
  value: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  badge?: number;
}

export interface GlassSegmentedControlProps {
  items: SegmentItem[];
  selectedValue?: string;
  onSelectionChange?: (value: string, index: number) => void;
  style?: ViewStyle;
  segmentStyle?: ViewStyle;
  textStyle?: TextStyle;
  selectedTextStyle?: TextStyle;
  animationDuration?: number;
  size?: 'small' | 'medium' | 'large';
  variant?: 'default' | 'prominent' | 'compact';
  disabled?: boolean;
}

const GlassSegmentedControl: React.FC<GlassSegmentedControlProps> = ({
  items,
  selectedValue,
  onSelectionChange,
  style,
  segmentStyle,
  textStyle,
  selectedTextStyle,
  animationDuration = 300,
  size = 'medium',
  variant = 'default',
  disabled = false,
}) => {
  const [selectedIndex, setSelectedIndex] = React.useState(
    items.findIndex(item => item.value === selectedValue) || 0
  );
  const [segmentLayouts, setSegmentLayouts] = React.useState<
    Array<{ x: number; width: number }>
  >([]);

  const translateX = React.useRef(new Animated.Value(0)).current;
  const scaleX = React.useRef(new Animated.Value(1)).current;
  const slideAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    const newIndex = items.findIndex(item => item.value === selectedValue);
    if (newIndex !== -1 && newIndex !== selectedIndex) {
      setSelectedIndex(newIndex);
      animateToIndex(newIndex);
    }
  }, [selectedValue, items]);

  React.useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, []);

  const animateToIndex = (index: number) => {
    if (segmentLayouts.length === 0) return;

    const targetLayout = segmentLayouts[index];
    if (!targetLayout) return;

    Animated.parallel([
      Animated.timing(translateX, {
        toValue: targetLayout.x,
        duration: animationDuration,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(scaleX, {
          toValue: 0.9,
          duration: animationDuration / 2,
          useNativeDriver: true,
        }),
        Animated.timing(scaleX, {
          toValue: 1,
          duration: animationDuration / 2,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  };

  const handleSegmentPress = (item: SegmentItem, index: number) => {
    if (disabled || item.disabled || index === selectedIndex) return;

    setSelectedIndex(index);
    animateToIndex(index);
    onSelectionChange?.(item.value, index);
  };

  const handleSegmentLayout = (event: LayoutChangeEvent, index: number) => {
    const { x, width } = event.nativeEvent.layout;
    setSegmentLayouts(prev => {
      const newLayouts = [...prev];
      newLayouts[index] = { x, width };
      return newLayouts;
    });
  };

  const getContainerStyle = (): ViewStyle => {
    const baseStyle = styles.container;
    const sizeStyle =
      styles[
        `container${size.charAt(0).toUpperCase() + size.slice(1)}` as keyof typeof styles
      ];
    const variantStyle =
      styles[
        `container${variant.charAt(0).toUpperCase() + variant.slice(1)}` as keyof typeof styles
      ];

    return [baseStyle, sizeStyle, variantStyle, style].reduce(
      (acc, curr) => ({ ...acc, ...curr }),
      {}
    );
  };

  const getSegmentStyle = (index: number, isSelected: boolean): ViewStyle => {
    const baseStyle = styles.segment;
    const sizeStyle =
      styles[
        `segment${size.charAt(0).toUpperCase() + size.slice(1)}` as keyof typeof styles
      ];
    const selectedStyle = isSelected ? styles.segmentSelected : {};

    return [baseStyle, sizeStyle, selectedStyle, segmentStyle].reduce(
      (acc, curr) => ({ ...acc, ...curr }),
      {}
    );
  };

  const getTextStyle = (
    index: number,
    isSelected: boolean,
    isDisabled: boolean
  ): TextStyle => {
    const baseStyle = styles.segmentText;
    const sizeStyle =
      styles[
        `segmentText${size.charAt(0).toUpperCase() + size.slice(1)}` as keyof typeof styles
      ];
    const selectedStyle = isSelected
      ? styles.segmentTextSelected
      : styles.segmentTextNormal;
    const disabledStyle = isDisabled ? styles.segmentTextDisabled : {};

    return [
      baseStyle,
      sizeStyle,
      selectedStyle,
      disabledStyle,
      isSelected ? selectedTextStyle : textStyle,
    ].reduce((acc, curr) => ({ ...acc, ...curr }), {});
  };

  const renderActiveIndicator = () => {
    if (segmentLayouts.length === 0 || selectedIndex >= segmentLayouts.length)
      return null;

    const selectedLayout = segmentLayouts[selectedIndex];
    if (!selectedLayout) return null;

    return (
      <Animated.View
        style={[
          styles.activeIndicator,
          size === 'small' && styles.activeIndicatorSmall,
          size === 'large' && styles.activeIndicatorLarge,
          {
            width: selectedLayout.width,
            transform: [{ translateX }, { scaleX }],
          },
        ]}
      >
        <BlurView
          intensity={35}
          tint="dark"
          style={styles.activeIndicatorBlur}
        />
        <View style={styles.activeIndicatorGlass} />
        <View style={styles.activeIndicatorGlow} />
      </Animated.View>
    );
  };

  const renderBadge = (count: number) => (
    <View style={[styles.badge, size === 'small' && styles.badgeSmall]}>
      <Text
        style={[styles.badgeText, size === 'small' && styles.badgeTextSmall]}
      >
        {count > 99 ? '99+' : count.toString()}
      </Text>
    </View>
  );

  return (
    <Animated.View
      style={[
        getContainerStyle(),
        disabled && styles.containerDisabled,
        {
          opacity: slideAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [0.7, 1],
          }),
          transform: [
            {
              translateY: slideAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [10, 0],
              }),
            },
          ],
        },
      ]}
    >
      <View style={styles.background}>
        <BlurView intensity={25} tint="dark" style={styles.backgroundBlur} />
        <View style={styles.backgroundGlass} />
      </View>

      {renderActiveIndicator()}

      <View style={styles.segmentsContainer}>
        {items.map((item, index) => {
          const isSelected = index === selectedIndex;
          const isDisabled = disabled || item.disabled;

          return (
            <TouchableOpacity
              key={item.value}
              style={getSegmentStyle(index, isSelected)}
              onPress={() => handleSegmentPress(item, index)}
              onLayout={event => handleSegmentLayout(event, index)}
              disabled={isDisabled}
              activeOpacity={0.7}
            >
              <View style={styles.segmentContent}>
                {item.icon && (
                  <View
                    style={[
                      styles.segmentIcon,
                      isSelected && styles.segmentIconSelected,
                    ]}
                  >
                    {item.icon}
                  </View>
                )}
                <Text style={getTextStyle(index, isSelected, isDisabled)}>
                  {item.label}
                </Text>
                {item.badge && item.badge > 0 && renderBadge(item.badge)}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    position: 'relative',
  },
  containerSmall: {
    borderRadius: 12,
    minHeight: 36,
  },
  containerMedium: {
    minHeight: 44,
  },
  containerLarge: {
    borderRadius: 20,
    minHeight: 52,
  },
  containerDisabled: {
    opacity: 0.6,
  },
  background: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  backgroundBlur: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  backgroundGlass: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.15)',
  },
  activeIndicator: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    borderRadius: 12,
    overflow: 'hidden',
    zIndex: 1,
  },
  activeIndicatorSmall: {
    top: 3,
    bottom: 3,
    borderRadius: 9,
  },
  activeIndicatorLarge: {
    top: 5,
    bottom: 5,
    borderRadius: 15,
  },
  activeIndicatorBlur: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  activeIndicatorGlass: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  activeIndicatorGlow: {
    position: 'absolute',
    left: -2,
    right: -2,
    top: -2,
    bottom: -2,
    backgroundColor: '#FF6B35',
    borderRadius: 14,
    opacity: 0.3,
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 8,
    zIndex: -1,
  },
  segmentsContainer: {
    flexDirection: 'row',
    zIndex: 2,
  },
  segment: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  segmentSmall: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  segmentMedium: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  segmentLarge: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  segmentSelected: {
    // Styles handled by active indicator
  },
  segmentContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    position: 'relative',
  },
  segmentIcon: {
    opacity: 0.7,
  },
  segmentIconSelected: {
    opacity: 1,
  },
  segmentText: {
    fontWeight: '600',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  segmentTextSmall: {
    fontSize: 12,
    lineHeight: 16,
  },
  segmentTextMedium: {
    fontSize: 14,
    lineHeight: 20,
  },
  segmentTextLarge: {
    fontSize: 16,
    lineHeight: 24,
  },
  segmentTextNormal: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  segmentTextSelected: {
    color: '#FFFFFF',
  },
  segmentTextDisabled: {
    color: 'rgba(255, 255, 255, 0.3)',
  },
  badge: {
    position: 'absolute',
    top: -8,
    right: -8,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FF6B35',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  badgeSmall: {
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    top: -6,
    right: -6,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
  },
  badgeTextSmall: {
    fontSize: 9,
  },
});

export default GlassSegmentedControl;
