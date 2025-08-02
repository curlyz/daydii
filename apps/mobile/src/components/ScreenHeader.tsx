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
      <View style={styles.headerRow}>
        <RiseLogo size={48} style={styles.logo} />
        <View style={styles.titleContainer}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  logo: {
    marginRight: 16,
  },
  titleContainer: {
    flex: 1,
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