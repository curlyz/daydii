import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { useBackground } from '../contexts/BackgroundContext';
import AlarmScreen from '../screens/AlarmScreen';
import HabitScreen from '../screens/HabitScreen';
import HealingScreen from '../screens/HealingScreen';

const Tab = createBottomTabNavigator();

// Glassmorphism tab bar icons following speakup-web patterns
const TabIcon: React.FC<{ focused: boolean; name: string }> = ({
  focused,
  name,
}) => {
  const getGlassStyles = () => {
    if (focused) {
      return tabIconStyles.focusedGlass;
    }
    return tabIconStyles.unfocusedGlass;
  };

  const getIconShape = () => {
    const glassStyles = getGlassStyles();

    switch (name) {
      case 'Alarm':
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

  return <View style={styles.tabIconContainer}>{getIconShape()}</View>;
};

const TabNavigator: React.FC = () => {
  const { setBackground } = useBackground();

  // Trigger new gradient on EVERY tab press - exactly what you wanted!
  const handleTabPress = (routeName: string) => {
    switch (routeName) {
      case 'Alarm':
        setBackground('alarm');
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
  };

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarBackground: () => (
          <View style={styles.tabBarBackground}>
            <BlurView intensity={30} tint="dark" style={styles.blurView} />
            <View style={styles.glassOverlay} />
          </View>
        ),
        tabBarShowLabel: false,
        tabBarActiveTintColor: '#FFFFFF',
        tabBarInactiveTintColor: 'rgba(255, 255, 255, 0.6)',
      }}
    >
      <Tab.Screen
        name="Alarm"
        component={AlarmScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} name="Alarm" />
          ),
        }}
        listeners={{
          tabPress: () => handleTabPress('Alarm'),
        }}
      />
      <Tab.Screen
        name="Habit"
        component={HabitScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} name="Habit" />
          ),
        }}
        listeners={{
          tabPress: () => handleTabPress('Habit'),
        }}
      />
      <Tab.Screen
        name="Healing"
        component={HealingScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} name="Healing" />
          ),
        }}
        listeners={{
          tabPress: () => handleTabPress('Healing'),
        }}
      />
    </Tab.Navigator>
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
    height: 80,
    paddingBottom: 34,
    paddingTop: 8,
    paddingHorizontal: 20,
    borderTopWidth: 0,
    backgroundColor: 'transparent',
    elevation: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabBarBackground: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  blurView: {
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
    backgroundColor: 'rgba(0, 0, 0, 0.15)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  tabIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    paddingHorizontal: 12,
    minHeight: 44,
    flex: 1,
  },
  // Glassmorphism icons with proper glass effects
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  clockHand: {
    width: 12,
    height: 2,
    borderRadius: 1,
  },
  iconSquare: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkMark: {
    width: 10,
    height: 8,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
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
});

export default TabNavigator;