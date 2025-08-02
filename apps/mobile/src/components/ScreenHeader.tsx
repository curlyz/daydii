import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Platform,
  Vibration,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { useNavigation } from '../navigation/SwipeNavigator';
import RiseLogo from './RiseLogo';

interface ScreenHeaderProps {
  title: string;
  subtitle: string;
}

const ScreenHeader: React.FC<ScreenHeaderProps> = ({ title, subtitle }) => {
  const {
    currentScreenIndex,
    navigateToScreen,
    canNavigateLeft,
    canNavigateRight,
    leftScreenName,
    rightScreenName,
  } = useNavigation();

  const leftArrowScale = useRef(new Animated.Value(1)).current;
  const rightArrowScale = useRef(new Animated.Value(1)).current;

  // Determine title alignment based on available navigation
  const getTitleAlignment = () => {
    if (canNavigateLeft && canNavigateRight) return 'center';
    if (canNavigateLeft && !canNavigateRight) return 'flex-end';
    if (!canNavigateLeft && canNavigateRight) return 'flex-start';
    return 'flex-start'; // Default
  };

  const handleLeftPress = () => {
    if (!canNavigateLeft) return;

    // Animation feedback
    Animated.sequence([
      Animated.spring(leftArrowScale, {
        toValue: 0.8,
        useNativeDriver: true,
        tension: 300,
      }),
      Animated.spring(leftArrowScale, {
        toValue: 1,
        useNativeDriver: true,
        tension: 300,
      }),
    ]).start();

    // Haptic feedback
    if (Platform.OS === 'ios') {
      Vibration.vibrate([5]);
    }

    navigateToScreen(currentScreenIndex - 1);
  };

  const handleRightPress = () => {
    if (!canNavigateRight) return;

    // Animation feedback
    Animated.sequence([
      Animated.spring(rightArrowScale, {
        toValue: 0.8,
        useNativeDriver: true,
        tension: 300,
      }),
      Animated.spring(rightArrowScale, {
        toValue: 1,
        useNativeDriver: true,
        tension: 300,
      }),
    ]).start();

    // Haptic feedback
    if (Platform.OS === 'ios') {
      Vibration.vibrate([5]);
    }

    navigateToScreen(currentScreenIndex + 1);
  };

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        {/* Left Navigation Arrow */}
        {canNavigateLeft && (
          <Animated.View
            style={[
              styles.arrowContainer,
              { transform: [{ scale: leftArrowScale }] }
            ]}
          >
            <TouchableOpacity
              style={styles.arrowButton}
              onPress={handleLeftPress}
              activeOpacity={0.8}
            >
              <BlurView intensity={20} tint="light" style={styles.arrowBlur} />
              <Text style={styles.arrowText}>‹</Text>
              <Text style={styles.arrowLabel}>{leftScreenName}</Text>
            </TouchableOpacity>
          </Animated.View>
        )}

        {/* Logo */}
        <View style={styles.logoContainer}>
          <RiseLogo size={48} style={styles.logo} />
        </View>

        {/* Right Navigation Arrow */}
        {canNavigateRight && (
          <Animated.View
            style={[
              styles.arrowContainer,
              styles.rightArrow,
              { transform: [{ scale: rightArrowScale }] }
            ]}
          >
            <TouchableOpacity
              style={[styles.arrowButton, styles.rightArrowButton]}
              onPress={handleRightPress}
              activeOpacity={0.8}
            >
              <BlurView intensity={20} tint="light" style={styles.arrowBlur} />
              <Text style={styles.arrowLabel}>{rightScreenName}</Text>
              <Text style={styles.arrowText}>›</Text>
            </TouchableOpacity>
          </Animated.View>
        )}
      </View>

      {/* Title and Subtitle */}
      <View style={[styles.titleContainer, { alignItems: getTitleAlignment() }]}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 10,
    marginTop: 40,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    minHeight: 48,
  },
  logoContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 1,
  },
  logo: {
    // Logo styling inherited from RiseLogo component
  },
  arrowContainer: {
    zIndex: 2,
  },
  rightArrow: {
    alignSelf: 'flex-end',
  },
  arrowButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    overflow: 'hidden',
    minWidth: 80,
  },
  rightArrowButton: {
    justifyContent: 'flex-end',
  },
  arrowBlur: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  arrowText: {
    fontSize: 24,
    fontWeight: '300',
    color: 'rgba(255, 255, 255, 0.9)',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  arrowLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.8)',
    marginHorizontal: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  titleContainer: {
    width: '100%',
  },
  title: {
    fontSize: 34,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  subtitle: {
    fontSize: 17,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 4,
  },
});

export default ScreenHeader;