import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  Text,
  TouchableOpacity,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';

const { height } = Dimensions.get('window');

interface LandingScreenProps {
  onAnimationComplete: () => void;
}

const LandingScreen: React.FC<LandingScreenProps> = ({
  onAnimationComplete,
}) => {
  const sunPosition = useRef(new Animated.Value(height * 0.8)).current;
  const sunScale = useRef(new Animated.Value(0.8)).current;
  const sunOpacity = useRef(new Animated.Value(0)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const skipOpacity = useRef(new Animated.Value(0)).current;

  const [animationPhase, setAnimationPhase] = useState(0);
  const [canSkip, setCanSkip] = useState(false);

  // Animation color phases - softer, more elegant
  const colorPhases: readonly [string, string, ...string[]][] = [
    // Night
    ['#1A1A2E', '#16213E'],
    // Pre-dawn
    ['#16213E', '#2D3748', '#4A5568'],
    // Gentle sunrise
    ['#4A5568', '#718096', '#A0AEC0'],
    // Soft morning
    ['#A0AEC0', '#CBD5E0', '#E2E8F0'],
    // Peaceful daybreak
    ['#E2E8F0', '#F7FAFC', '#EDF2F7'],
  ];

  const getCurrentGradient = (): readonly [string, string, ...string[]] => {
    const index = Math.min(Math.max(animationPhase, 0), colorPhases.length - 1);
    return colorPhases[index]!; // Non-null assertion since index is guaranteed to be valid
  };

  const startAnimation = useCallback(() => {
    // Enable skip after 1 second
    setTimeout(() => {
      setCanSkip(true);
      Animated.timing(skipOpacity, {
        toValue: 0.6,
        duration: 500,
        useNativeDriver: true,
      }).start();
    }, 1000);

    // Phase 0: Night (0-500ms)
    setTimeout(() => setAnimationPhase(1), 500);

    // Phase 1: Pre-dawn (500-1500ms) - Sun starts appearing
    setTimeout(() => {
      setAnimationPhase(2);
      Animated.timing(sunOpacity, {
        toValue: 0.4,
        duration: 500,
        useNativeDriver: true,
      }).start();
    }, 1500);

    // Phase 2: Gentle sunrise (1500-3000ms) - Sun rises subtly
    setTimeout(() => {
      setAnimationPhase(3);
      Animated.parallel([
        Animated.timing(sunPosition, {
          toValue: height * 0.3,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(sunOpacity, {
          toValue: 0.6,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(sunScale, {
          toValue: 1.0,
          duration: 1500,
          useNativeDriver: true,
        }),
      ]).start();
    }, 1500);

    // Phase 3: Early morning (3000-3500ms)
    setTimeout(() => setAnimationPhase(4), 3000);

    // Phase 4: Logo appears (3500-4000ms)
    setTimeout(() => {
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }).start();
    }, 3500);

    // Auto-complete after 5 seconds
    setTimeout(() => {
      onAnimationComplete();
    }, 5000);
  }, [
    sunPosition,
    sunScale,
    sunOpacity,
    logoOpacity,
    skipOpacity,
    onAnimationComplete,
  ]);

  const skipAnimation = () => {
    if (!canSkip) return;

    // Jump to final state
    setAnimationPhase(4);
    sunPosition.setValue(height * 0.3);
    sunScale.setValue(1.0);
    sunOpacity.setValue(0.6);
    logoOpacity.setValue(1);

    setTimeout(onAnimationComplete, 300);
  };

  useEffect(() => {
    startAnimation();
  }, [startAnimation]);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Animated Background Gradient */}
      <LinearGradient
        colors={getCurrentGradient()}
        style={styles.background}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
      />

      {/* Animated Sun */}
      <Animated.View
        style={[
          styles.sun,
          {
            transform: [{ translateY: sunPosition }, { scale: sunScale }],
            opacity: sunOpacity,
          },
        ]}
      >
        <LinearGradient
          colors={['#F0F4F8', '#E2E8F0', '#CBD5E0']}
          style={styles.sunGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />

        {/* Subtle sun glow effect */}
        <View style={styles.sunGlow} />
      </Animated.View>

      {/* App Logo/Title */}
      <Animated.View style={[styles.logoContainer, { opacity: logoOpacity }]}>
        <Text style={styles.appTitle}>Wake Up</Text>
        <Text style={styles.appSubtitle}>Rise with your community</Text>
      </Animated.View>

      {/* Skip Button */}
      {canSkip && (
        <Animated.View style={[styles.skipContainer, { opacity: skipOpacity }]}>
          <TouchableOpacity
            style={styles.skipButton}
            onPress={skipAnimation}
            activeOpacity={0.7}
          >
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  background: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  sun: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    shadowColor: '#A0AEC0',
    shadowOffset: {
      width: 0,
      height: 0,
    },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  sunGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 60,
  },
  sunGlow: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    top: -10,
    left: -10,
    backgroundColor: '#E2E8F0',
    opacity: 0.1,
  },
  logoContainer: {
    position: 'absolute',
    alignItems: 'center',
    top: height * 0.6,
  },
  appTitle: {
    fontSize: 48,
    fontWeight: '300',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: 2,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  appSubtitle: {
    fontSize: 16,
    fontWeight: '300',
    color: '#FFFFFF',
    textAlign: 'center',
    marginTop: 8,
    opacity: 0.9,
    letterSpacing: 1,
  },
  skipContainer: {
    position: 'absolute',
    top: 60,
    right: 20,
  },
  skipButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  skipText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
});

export default LandingScreen;
