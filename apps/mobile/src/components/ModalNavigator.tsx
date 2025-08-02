import React, { useRef } from 'react';
import {
  Modal,
  View,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import Animated from 'react-native-reanimated';
import {
  PanGestureHandler,
  State,
  GestureHandlerRootView,
  PanGestureHandlerGestureEvent,
} from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useModalNavigation } from '@/contexts/ModalNavigationContext';
import { useBackground } from '@/contexts/BackgroundContext';
import LivingGradient from './LivingGradient';

// Use Animated components from react-native-reanimated

const ModalNavigator: React.FC = () => {
  const { isModalVisible, modalContent, dismissModal } = useModalNavigation();
  const { currentGradient } = useBackground();

  // Animation values for swipe gesture
  const translateY = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    dismissModal();
  };

  const onPanGestureEvent = Animated.event(
    [{ nativeEvent: { translationY: translateY } }],
    { useNativeDriver: true }
  );

  const onPanHandlerStateChange = (event: PanGestureHandlerGestureEvent) => {
    const { nativeEvent } = event;

    if (nativeEvent.state === State.END) {
      const { translationY, velocityY } = nativeEvent;

      // If user swiped down significantly or with high velocity, close modal
      if (translationY > 150 || (translationY > 50 && velocityY > 500)) {
        // Animate out and close
        Animated.parallel([
          Animated.timing(translateY, {
            toValue: 600,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
        ]).start(() => {
          handleClose();
          // Reset values for next time
          translateY.setValue(0);
          opacity.setValue(1);
        });
      } else {
        // Snap back to original position
        Animated.parallel([
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
            tension: 100,
            friction: 8,
          }),
          Animated.timing(opacity, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
          }),
        ]).start();
      }
    } else if (nativeEvent.state === State.ACTIVE) {
      // Update opacity based on swipe progress
      const progress = Math.max(0, Math.min(1, nativeEvent.translationY / 300));
      opacity.setValue(1 - progress * 0.3);
    }
  };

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
            onGestureEvent={onPanGestureEvent}
            onHandlerStateChange={onPanHandlerStateChange}
            activeOffsetY={10}
            failOffsetY={-10}
          >
            <Animated.View
              style={[
                styles.modalContainer,
                {
                  transform: [{ translateY: translateY }],
                  opacity: opacity,
                },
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
