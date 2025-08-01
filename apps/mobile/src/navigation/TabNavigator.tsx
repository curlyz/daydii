import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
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
      return {
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        borderColor: 'rgba(255, 255, 255, 0.3)',
        shadowColor: '#FF6B35',
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
      };
    }
    return {
      backgroundColor: 'rgba(255, 255, 255, 0.05)',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      shadowOpacity: 0,
    };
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
                {
                  backgroundColor: focused
                    ? '#FFFFFF'
                    : 'rgba(255, 255, 255, 0.6)',
                },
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
                {
                  borderColor: focused ? '#FFFFFF' : 'rgba(255, 255, 255, 0.6)',
                },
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
              {
                borderBottomColor: focused
                  ? '#FFFFFF'
                  : 'rgba(255, 255, 255, 0.6)',
              },
            ]}
          />
        );
      default:
        return <View style={[styles.iconCircle, glassStyles]} />;
    }
  };

  return (
    <View style={styles.tabIconContainer}>
      {getIconShape()}
      <Text style={[styles.tabLabel, focused && styles.tabLabelFocused]}>
        {name}
      </Text>
    </View>
  );
};

const TabNavigator: React.FC = () => {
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
      />
      <Tab.Screen
        name="Habit"
        component={HabitScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} name="Habit" />
          ),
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
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 88,
    paddingBottom: 20,
    paddingTop: 12,
    paddingHorizontal: 24,
    borderTopWidth: 0,
    backgroundColor: 'transparent',
    elevation: 0,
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
  },
  // Glassmorphism icons with proper glass effects
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  clockHand: {
    width: 14,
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
    marginBottom: 6,
  },
  checkMark: {
    width: 14,
    height: 10,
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
    borderLeftWidth: 16,
    borderRightWidth: 16,
    borderBottomWidth: 28,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    marginBottom: 6,
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.6)',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  tabLabelFocused: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});

export default TabNavigator;
