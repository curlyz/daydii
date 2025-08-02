import React, { useRef, useState, useCallback, useEffect } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
} from 'react-native';
import Animated from 'react-native-reanimated';

import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { BlurView } from 'expo-blur';
import { useBackground } from '../contexts/BackgroundContext';
import SleepScreen from '../screens/SleepScreen';
import HabitScreen from '../screens/HabitScreen';
import HealingScreen from '../screens/HealingScreen';
import FocusScreen from '../screens/FocusScreen';

const Tab = createBottomTabNavigator();

// Enhanced tab configuration with UX improvements
const TAB_CONFIG = [
  {
    name: 'Sleep',
    component: SleepScreen,
    gradient: ['#FF6B35', '#F16529'],
    description: 'Sleep training',
    quickAction: 'Sleep Goal',
    hapticType: 'light' as const,
  },
  {
    name: 'Focus',
    component: FocusScreen,
    gradient: ['#D4A574', '#8B6F47'],
    description: 'Pomodoro timer',
    quickAction: 'Start Focus',
    hapticType: 'medium' as const,
  },
  {
    name: 'Habit',
    component: HabitScreen,
    gradient: ['#059669', '#10B981'],
    description: 'Daily progress',
    quickAction: 'Check Habit',
    hapticType: 'medium' as const,
    isCenter: true,
  },
  {
    name: 'Healing',
    component: HealingScreen,
    gradient: ['#7c3aed', '#8b5cf6'],
    description: 'Mindfulness',
    quickAction: 'Start Session',
    hapticType: 'heavy' as const,
  },
];

// Floating Action Button - contextual quick actions
const FloatingActionButton: React.FC<{
  activeTab: string;
  onPress: () => void;
}> = ({ activeTab, onPress }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const rotation = useRef(new Animated.Value(0)).current;
  const { currentGradient } = useBackground();

  useEffect(() => {
    // Subtle rotation animation
    Animated.loop(
      Animated.timing(rotation, {
        toValue: 1,
        duration: 8000,
        useNativeDriver: true,
      })
    ).start();
  }, [rotation]);

  const handlePress = () => {
    // Scale animation feedback
    Animated.sequence([
      Animated.spring(scale, {
        toValue: 0.9,
        useNativeDriver: true,
        tension: 300,
      }),
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: true,
        tension: 300,
      }),
    ]).start();

    onPress();
  };

  const getActionIcon = () => {
    switch (activeTab) {
      case 'Sleep':
        return '💤';
      case 'Focus':
        return '🎯';
      case 'Habit':
        return '✓';
      case 'Healing':
        return '◦';
      default:
        return '+';
    }
  };

  const spin = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Animated.View
      style={[styles.fab, { transform: [{ scale }, { rotate: spin }] }]}
    >
      <TouchableOpacity
        style={styles.fabButton}
        onPress={handlePress}
        activeOpacity={0.8}
      >
        <BlurView intensity={30} tint="dark" style={styles.fabBlur} />
        <View
          style={[
            styles.fabGradient,
            { backgroundColor: currentGradient.colors[0] as string },
          ]}
        />
        <Text style={styles.fabText}>{getActionIcon()}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

// Enhanced glassmorphism icons with micro-interactions
const TabIcon: React.FC<{
  focused: boolean;
  name: string;
}> = ({ focused, name }) => {
  const scaleAnim = useRef(new Animated.Value(focused ? 1.1 : 1)).current;
  const glowAnim = useRef(new Animated.Value(focused ? 1 : 0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: focused ? 1.15 : 1,
        useNativeDriver: true,
        tension: 300,
        friction: 8,
      }),
      Animated.timing(glowAnim, {
        toValue: focused ? 1 : 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    // Subtle pulse for focused icon
    if (focused) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.08,
            duration: 1200,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1200,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [focused, scaleAnim, glowAnim, pulseAnim]);
  const getGlassStyles = () => {
    const config = TAB_CONFIG.find(tab => tab.name === name);

    if (focused) {
      return {
        ...tabIconStyles.focusedGlass,
        shadowColor: config?.gradient[0] || '#FF6B35',
        backgroundColor: config?.gradient[0]
          ? `${config.gradient[0]}30`
          : 'rgba(255, 107, 53, 0.19)',
        borderColor: config?.gradient[0]
          ? `${config.gradient[0]}50`
          : 'rgba(255, 107, 53, 0.31)',
      };
    }
    return tabIconStyles.unfocusedGlass;
  };

  const getIconShape = () => {
    const glassStyles = getGlassStyles();

    switch (name) {
      case 'Sleep':
        return (
          <View style={[styles.iconCircle, glassStyles]}>
            <View
              style={[
                styles.clockHand,
                focused
                  ? tabIconStyles.focusedColor
                  : tabIconStyles.unfocusedColor,
              ]}
            />
          </View>
        );
      case 'Focus':
        return (
          <View style={[styles.iconCircle, glassStyles]}>
            <View style={styles.focusRing}>
              <View
                style={[
                  styles.focusDot,
                  focused
                    ? tabIconStyles.focusedColor
                    : tabIconStyles.unfocusedColor,
                ]}
              />
            </View>
          </View>
        );
      case 'Habit':
        return (
          <View style={[styles.iconSquare, glassStyles]}>
            <View
              style={[
                styles.checkMark,
                focused
                  ? tabIconStyles.focusedBorder
                  : tabIconStyles.unfocusedBorder,
              ]}
            />
          </View>
        );
      case 'Healing':
        return (
          <View
            style={[
              styles.iconTriangle,
              glassStyles,
              focused
                ? tabIconStyles.focusedTriangle
                : tabIconStyles.unfocusedTriangle,
            ]}
          />
        );
      default:
        return <View style={[styles.iconCircle, glassStyles]} />;
    }
  };

  return (
    <Animated.View
      style={[styles.tabIconContainer, { transform: [{ scale: scaleAnim }] }]}
    >
      {/* Dynamic glow effect */}
      <Animated.View
        style={[
          styles.iconGlow,
          {
            opacity: glowAnim,
            backgroundColor:
              TAB_CONFIG.find(tab => tab.name === name)?.gradient[0] ||
              '#FF6B35',
            transform: [{ scale: pulseAnim }],
          },
        ]}
      />

      {/* Enhanced icon shape */}
      <Animated.View
        style={[
          styles.iconShape,
          { transform: [{ scale: focused ? pulseAnim : 1 }] },
        ]}
      >
        {getIconShape()}
      </Animated.View>

      {/* Active indicator */}
      {focused && (
        <Animated.View
          style={[
            styles.activeIndicator,
            {
              backgroundColor:
                TAB_CONFIG.find(tab => tab.name === name)?.gradient[0] ||
                '#FF6B35',
              opacity: glowAnim,
            },
          ]}
        />
      )}
    </Animated.View>
  );
};

const TabNavigator: React.FC = () => {
  const { setBackground, currentGradient } = useBackground();
  const [activeTabIndex, setActiveTabIndex] = useState(1); // Start with center (Habit)
  const showFAB = true;
  const tabBarTranslateY = useRef(new Animated.Value(0)).current;

  // Enhanced tab press with haptic feedback
  const handleTabPress = useCallback(
    (routeName: string) => {
      // No haptic feedback for color changes - just visual

      const tabIndex = TAB_CONFIG.findIndex(tab => tab.name === routeName);
      setActiveTabIndex(tabIndex >= 0 ? tabIndex : 1);

      // Set background theme
      switch (routeName) {
        case 'Sleep':
          setBackground('sleep');
          break;
        case 'Focus':
          setBackground('focus');
          break;
        case 'Habit':
          setBackground('habit');
          break;
        case 'Healing':
          setBackground('healing');
          break;
        default:
          setBackground('default');
      }
    },
    [setBackground]
  );

  // FAB quick actions
  const handleFABPress = useCallback(() => {
    const currentTab = TAB_CONFIG[activeTabIndex];
    if (!currentTab) return;

    if (__DEV__) console.log(`Quick action: ${currentTab.quickAction}`);

    // No haptic feedback for FAB actions
  }, [activeTabIndex]);

  // Enhanced tab bar background
  const renderTabBar = () => {
    const activeTab = TAB_CONFIG[activeTabIndex];

    return (
      <Animated.View
        style={[
          styles.enhancedTabBar,
          { transform: [{ translateY: tabBarTranslateY }] },
        ]}
      >
        <BlurView intensity={45} tint="dark" style={styles.blurView} />

        {/* Dynamic gradient overlay */}
        <View
          style={[
            styles.dynamicBackground,
            {
              backgroundColor:
                activeTab?.gradient[0] || (currentGradient.colors[0] as string),
            },
            styles.opacity012,
          ]}
        />

        <View style={styles.glassOverlay} />

        {/* Animated tab indicator */}
        <Animated.View
          style={[
            styles.activeTabIndicator,
            {
              left: `${(activeTabIndex * 100) / TAB_CONFIG.length}%`,
              width: `${100 / TAB_CONFIG.length}%`,
              backgroundColor:
                activeTab?.gradient[0] || (currentGradient.colors[0] as string),
            },
          ]}
        />
      </Animated.View>
    );
  };

  return (
    <GestureHandlerRootView>
      <View style={styles.flex1}>
        <Tab.Navigator
          screenOptions={{
            headerShown: false,
            tabBarStyle: styles.tabBar,
            tabBarBackground: renderTabBar,
            tabBarShowLabel: false,
            tabBarActiveTintColor: '#FFFFFF',
            tabBarInactiveTintColor: 'rgba(255, 255, 255, 0.6)',
          }}
        >
          {TAB_CONFIG.map((tab, index) => (
            <Tab.Screen
              name={tab.name}
              component={tab.component}
              options={{
                tabBarIcon: ({ focused }) => (
                  <TabIcon focused={focused} name={tab.name} />
                ),
              }}
              listeners={{
                tabPress: () => handleTabPress(tab.name),
                focus: () => setActiveTabIndex(index),
              }}
            />
          ))}
        </Tab.Navigator>

        {/* Floating Action Button */}
        {showFAB && (
          <FloatingActionButton
            activeTab={TAB_CONFIG[activeTabIndex]?.name || 'Habit'}
            onPress={handleFABPress}
          />
        )}
      </View>
    </GestureHandlerRootView>
  );
};

// Tab icon dynamic styles
const tabIconStyles = StyleSheet.create({
  focusedGlass: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderColor: 'rgba(255, 255, 255, 0.3)',
    shadowColor: '#FF6B35',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  unfocusedGlass: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: 'rgba(255, 255, 255, 0.1)',
    shadowOpacity: 0,
  },
  focusedColor: {
    backgroundColor: '#FFFFFF',
  },
  unfocusedColor: {
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
  },
  focusedBorder: {
    borderColor: '#FFFFFF',
  },
  unfocusedBorder: {
    borderColor: 'rgba(255, 255, 255, 0.6)',
  },
  focusedTriangle: {
    borderBottomColor: '#FFFFFF',
  },
  unfocusedTriangle: {
    borderBottomColor: 'rgba(255, 255, 255, 0.6)',
  },
});

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 88,
    paddingBottom: 34,
    paddingTop: 8,
    paddingHorizontal: 16,
    borderTopWidth: 0,
    backgroundColor: 'transparent',
    elevation: 0,
  },
  enhancedTabBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    borderRadius: 28,
    marginHorizontal: 16,
    marginBottom: 34,
    overflow: 'hidden',
  },
  blurView: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  dynamicBackground: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  glassOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 28,
  },
  activeTabIndicator: {
    position: 'absolute',
    top: 0,
    height: 4,
    borderRadius: 2,
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 6,
  },
  tabIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    minHeight: 50,
    flex: 1,
    position: 'relative',
  },
  iconShape: {
    // Dynamic transform will be set inline
  },
  iconGlow: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderRadius: 24,
    opacity: 0.3,
  },
  activeIndicator: {
    position: 'absolute',
    bottom: -2,
    width: 20,
    height: 3,
    borderRadius: 2,
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 4,
  },
  // Enhanced glassmorphism icons
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  clockHand: {
    width: 14,
    height: 2.5,
    borderRadius: 2,
    position: 'absolute',
  },
  iconSquare: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  checkMark: {
    width: 12,
    height: 10,
    borderLeftWidth: 2.5,
    borderBottomWidth: 2.5,
    transform: [{ rotate: '-45deg' }],
    marginTop: -2,
  },
  iconTriangle: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: 14,
    borderRightWidth: 14,
    borderBottomWidth: 24,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  focusRing: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  focusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  // Floating Action Button
  fab: {
    position: 'absolute',
    bottom: 100,
    right: 24,
    width: 64,
    height: 64,
    borderRadius: 32,
    zIndex: 1000,
  },
  fabButton: {
    width: '100%',
    height: '100%',
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  fabBlur: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  fabGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    opacity: 0.3,
  },
  fabText: {
    fontSize: 24,
    fontWeight: '300',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  opacity012: {
    opacity: 0.12,
  },
  flex1: {
    flex: 1,
  },
});

export default TabNavigator;
