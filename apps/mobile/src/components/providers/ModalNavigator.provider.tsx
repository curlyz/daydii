import React from 'react';
import { Modal, View, StyleSheet, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedGestureHandler,
  withTiming,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';
import {
  PanGestureHandler,
  GestureHandlerRootView,
  PanGestureHandlerGestureEvent,
} from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useModalNavigation } from '../../contexts/ModalNavigation.context';
import { useBackground } from '../../contexts/Background.context';
import LivingGradient from '../animations/LivingGradient.animation';

// Use Animated components from react-native-reanimated

const ModalNavigator: React.FC = () => {
  const { isModalVisible, modalContent, dismissModal } = useModalNavigation();
  const { currentGradient } = useBackground();

  // Animation values for swipe gesture
  const translateY = useSharedValue(0);
  const opacity = useSharedValue(1);

  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    dismissModal();
  };

  const gestureHandler =
    useAnimatedGestureHandler<PanGestureHandlerGestureEvent>({
      onStart: () => {
        // Reset values when gesture starts
      },
      onActive: event => {
        translateY.value = Math.max(0, event.translationY);
        // Update opacity based on swipe progress
        const progress = Math.max(0, Math.min(1, event.translationY / 300));
        opacity.value = 1 - progress * 0.3;
      },
      onEnd: event => {
        const { translationY: translation, velocityY } = event;

        // If user swiped down significantly or with high velocity, close modal
        if (translation > 150 || (translation > 50 && velocityY > 500)) {
          // Animate out and close
          translateY.value = withTiming(600, { duration: 300 });
          opacity.value = withTiming(0, { duration: 300 }, () => {
            runOnJS(handleClose)();
            // Reset values for next time
            translateY.value = 0;
            opacity.value = 1;
          });
        } else {
          // Snap back to original position
          translateY.value = withSpring(0, {
            damping: 15,
            stiffness: 150,
          });
          opacity.value = withTiming(1, { duration: 200 });
        }
      },
    });

  return (
    <Modal
      visible={isModalVisible}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent={true}
    >
      <GestureHandlerRootView>
        <View style={styles.gestureContainer}>
          <PanGestureHandler
            onGestureEvent={gestureHandler}
            activeOffsetY={10}
            failOffsetY={-10}
          >
            <Animated.View
              style={[
                styles.modalContainer,
                useAnimatedStyle(() => ({
                  transform: [{ translateY: translateY.value }],
                  opacity: opacity.value,
                })),
              ]}
            >
              {/* Background */}
              <LivingGradient
                gradient={currentGradient}
                style={styles.background}
                scrollVelocity={0}
              />

              {/* Close button */}
              <View style={styles.closeButtonContainer}>
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={handleClose}
                  activeOpacity={0.7}
                >
                  <Ionicons name="close" size={24} color="#FFFFFF" />
                </TouchableOpacity>
              </View>

              {/* Modal content */}
              <View style={styles.contentContainer}>{modalContent}</View>
            </Animated.View>
          </PanGestureHandler>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
  },
  gestureContainer: {
    flex: 1,
  },
  background: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  closeButtonContainer: {
    position: 'absolute',
    top: 60,
    right: 20,
    zIndex: 100,
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  contentContainer: {
    flex: 1,
    paddingTop: 0, // Remove padding as SleepHistory has its own header
  },
});

export default ModalNavigator;
