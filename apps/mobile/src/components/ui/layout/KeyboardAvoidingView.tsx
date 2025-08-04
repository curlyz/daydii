import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  Keyboard,
  View,
  StyleSheet,
  ViewStyle,
  KeyboardAvoidingViewProps,
  EmitterSubscription,
} from 'react-native';
import Animated, {
  useSharedValue,
  withTiming,
  useAnimatedStyle,
  interpolate,
} from 'react-native-reanimated';
import { GlassVariant } from '../layout/Card';

export interface GlassKeyboardAvoidingViewProps
  extends Omit<KeyboardAvoidingViewProps, 'behavior'> {
  children: React.ReactNode;
  variant?: GlassVariant;
  style?: ViewStyle;
  behavior?: 'height' | 'position' | 'padding' | 'smart';
  repositionStrategy?: 'scroll' | 'resize' | 'slide' | 'fade';
  keyboardVerticalOffset?: number;
  showKeyboardHeight?: boolean;
  onKeyboardShow?: (height: number) => void;
  onKeyboardHide?: () => void;
  animated?: boolean;
  animationDuration?: number;
  safeAreaPadding?: boolean;
  contentInset?: {
    top?: number;
    bottom?: number;
    left?: number;
    right?: number;
  };
}

const GlassKeyboardAvoidingView: React.FC<GlassKeyboardAvoidingViewProps> = ({
  children,
  style,
  behavior = 'smart',
  repositionStrategy = 'resize',
  keyboardVerticalOffset = 0,
  showKeyboardHeight = false,
  onKeyboardShow,
  onKeyboardHide,
  animated = true,
  animationDuration = 250,
  safeAreaPadding = true,
  contentInset = { top: 0, bottom: 0, left: 0, right: 0 },
  ...keyboardAvoidingProps
}) => {
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const [screenData, setScreenData] = useState({
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
  });

  const animatedValue = useSharedValue(0);
  const keyboardShowSubscription = useRef<EmitterSubscription | null>(null);
  const keyboardHideSubscription = useRef<EmitterSubscription | null>(null);

  const getBehavior = (): KeyboardAvoidingViewProps['behavior'] => {
    if (behavior === 'smart') {
      return Platform.OS === 'ios' ? 'padding' : 'height';
    }
    return behavior as KeyboardAvoidingViewProps['behavior'];
  };

  const getVerticalOffset = (): number => {
    let offset = keyboardVerticalOffset;

    if (safeAreaPadding) {
      // Add safe area padding for devices with notches/home indicators
      offset += Platform.OS === 'ios' ? 34 : 0;
    }

    if (contentInset?.bottom) {
      offset += contentInset.bottom;
    }

    return offset;
  };

  const animateTransition = useCallback(
    (toValue: number) => {
      if (!animated) {
        return;
      }

      animatedValue.value = withTiming(toValue, {
        duration: animationDuration,
      });
    },
    [animated, animatedValue, animationDuration]
  );

  const handleKeyboardShow = useCallback(
    (event: { endCoordinates: { height: number } }) => {
      const { height: kbHeight } = event.endCoordinates;
      setKeyboardHeight(kbHeight);
      setIsKeyboardVisible(true);

      animateTransition(1);
      onKeyboardShow?.(kbHeight);
    },
    [animateTransition, onKeyboardShow]
  );

  const handleKeyboardHide = useCallback(() => {
    setKeyboardHeight(0);
    setIsKeyboardVisible(false);

    animateTransition(0);
    onKeyboardHide?.();
  }, [animateTransition, onKeyboardHide]);

  const handleDimensionsChange = ({
    window,
  }: {
    window: { width: number; height: number };
  }) => {
    setScreenData({
      width: window.width,
      height: window.height,
    });
  };

  useEffect(() => {
    const keyboardShowEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const keyboardHideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    keyboardShowSubscription.current = Keyboard.addListener(
      keyboardShowEvent,
      handleKeyboardShow
    );
    keyboardHideSubscription.current = Keyboard.addListener(
      keyboardHideEvent,
      handleKeyboardHide
    );

    const dimensionSubscription = Dimensions.addEventListener(
      'change',
      handleDimensionsChange
    );

    return () => {
      keyboardShowSubscription.current?.remove();
      keyboardHideSubscription.current?.remove();
      dimensionSubscription?.remove();
    };
  }, [handleKeyboardShow, handleKeyboardHide]);

  // Animated styles using reanimated v3
  const slideAnimatedStyle = useAnimatedStyle(() => {
    if (!animated || repositionStrategy !== 'slide') {
      return {};
    }
    return {
      transform: [
        {
          translateY: interpolate(
            animatedValue.value,
            [0, 1],
            [0, -keyboardHeight / 4]
          ),
        },
      ],
    };
  }, [animated, repositionStrategy, keyboardHeight]);

  const fadeAnimatedStyle = useAnimatedStyle(() => {
    if (!animated || repositionStrategy !== 'fade') {
      return {};
    }
    return {
      opacity: interpolate(animatedValue.value, [0, 1], [1, 0.95]),
    };
  }, [animated, repositionStrategy]);

  const resizeAnimatedStyle = useAnimatedStyle(() => {
    if (!animated || repositionStrategy !== 'resize') {
      return {};
    }
    return {
      height: interpolate(
        animatedValue.value,
        [0, 1],
        [screenData.height, screenData.height - keyboardHeight]
      ),
    };
  }, [animated, repositionStrategy, screenData.height, keyboardHeight]);

  const getAnimationStyle = (): ViewStyle => {
    if (!animated) {
      return {};
    }
    // Return empty object since we're using animated styles directly
    return {};
  };

  const getContainerStyles = (): ViewStyle => {
    const baseStyles: ViewStyle = {
      flex: 1,
    };

    // Add content insets
    if (contentInset?.top) {
      baseStyles.paddingTop = contentInset.top;
    }
    if (contentInset?.bottom && !isKeyboardVisible) {
      baseStyles.paddingBottom = contentInset.bottom;
    }
    if (contentInset?.left) {
      baseStyles.paddingLeft = contentInset.left;
    }
    if (contentInset?.right) {
      baseStyles.paddingRight = contentInset.right;
    }

    return baseStyles;
  };

  const renderKeyboardHeightIndicator = () => {
    if (!showKeyboardHeight || !isKeyboardVisible) {
      return null;
    }

    return (
      <View style={[styles.keyboardIndicator, { height: keyboardHeight }]}>
        <View style={styles.keyboardIndicatorText}>
          <View style={styles.keyboardIndicatorLabel} />
        </View>
      </View>
    );
  };

  const renderWithStrategy = () => {
    const containerStyle = [getContainerStyles(), style];
    const animationStyle = getAnimationStyle();

    // Get appropriate animated style based on strategy
    const currentAnimatedStyle =
      repositionStrategy === 'slide'
        ? slideAnimatedStyle
        : repositionStrategy === 'fade'
          ? fadeAnimatedStyle
          : repositionStrategy === 'resize'
            ? resizeAnimatedStyle
            : {};

    if (repositionStrategy === 'scroll') {
      // For scroll strategy, we don't use KeyboardAvoidingView
      return (
        <Animated.View
          style={[containerStyle, animationStyle, currentAnimatedStyle]}
        >
          {children}
          {renderKeyboardHeightIndicator()}
        </Animated.View>
      );
    }

    return (
      <KeyboardAvoidingView
        behavior={getBehavior()}
        keyboardVerticalOffset={getVerticalOffset()}
        style={containerStyle}
        {...keyboardAvoidingProps}
      >
        <Animated.View
          style={[styles.flex1, animationStyle, currentAnimatedStyle]}
        >
          {children}
          {renderKeyboardHeightIndicator()}
        </Animated.View>
      </KeyboardAvoidingView>
    );
  };

  return renderWithStrategy();
};

// Specialized keyboard avoiding components
export const GlassFormContainer: React.FC<
  Omit<GlassKeyboardAvoidingViewProps, 'behavior' | 'repositionStrategy'>
> = props => (
  <GlassKeyboardAvoidingView
    behavior="padding"
    repositionStrategy="resize"
    safeAreaPadding={true}
    {...props}
  />
);

export const GlassChatContainer: React.FC<
  Omit<GlassKeyboardAvoidingViewProps, 'behavior' | 'repositionStrategy'>
> = props => (
  <GlassKeyboardAvoidingView
    behavior="height"
    repositionStrategy="slide"
    animated={true}
    animationDuration={200}
    {...props}
  />
);

export const GlassModalContainer: React.FC<
  Omit<GlassKeyboardAvoidingViewProps, 'behavior' | 'repositionStrategy'>
> = props => (
  <GlassKeyboardAvoidingView
    behavior="position"
    repositionStrategy="fade"
    animated={true}
    keyboardVerticalOffset={50}
    {...props}
  />
);

// Custom hook for keyboard state
export const useGlassKeyboard = () => {
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  useEffect(() => {
    const keyboardShowEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const keyboardHideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSubscription = Keyboard.addListener(keyboardShowEvent, event => {
      setKeyboardHeight(event.endCoordinates.height);
      setIsKeyboardVisible(true);
    });

    const hideSubscription = Keyboard.addListener(keyboardHideEvent, () => {
      setKeyboardHeight(0);
      setIsKeyboardVisible(false);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const dismissKeyboard = () => {
    Keyboard.dismiss();
  };

  return {
    keyboardHeight,
    isKeyboardVisible,
    dismissKeyboard,
  };
};

// Smart keyboard detector that adjusts layout based on input focus
export const GlassSmartKeyboardView: React.FC<{
  children: React.ReactNode;
  inputRefs?: React.RefObject<unknown>[];
  focusedInputOffset?: number;
  style?: ViewStyle;
}> = ({ children, inputRefs = [], focusedInputOffset = 20, style }) => {
  const [focusedInput] = useState<number | null>(null);

  useEffect(() => {
    // React Native TextInput refs don't have addListener/removeListener
    // Focus/blur handling should be done through onFocus/onBlur props on the TextInput components
    // This component tracks keyboard state, not individual input focus
    // If we need to track specific input focus, it should be passed as props
    // from the parent component that owns the TextInput components
  }, [inputRefs]);

  const getKeyboardOffset = () => {
    if (focusedInput === null) {
      return 0;
    }
    return focusedInputOffset * (focusedInput + 1);
  };

  return (
    <GlassKeyboardAvoidingView
      behavior="smart"
      repositionStrategy="slide"
      keyboardVerticalOffset={getKeyboardOffset()}
      style={style || undefined}
    >
      {children}
    </GlassKeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  keyboardIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  keyboardIndicatorText: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  keyboardIndicatorLabel: {
    width: 40,
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    borderRadius: 2,
  },
  flex1: {
    flex: 1,
  },
});

export default GlassKeyboardAvoidingView;
