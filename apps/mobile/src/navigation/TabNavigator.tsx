import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import AlarmScreen from '../screens/AlarmScreen';
import HabitScreen from '../screens/HabitScreen';
import HealingScreen from '../screens/HealingScreen';

const Tab = createBottomTabNavigator();

// Custom tab bar icons (using simple geometric shapes instead of icons)
const TabIcon: React.FC<{ focused: boolean; name: string }> = ({
  focused,
  name,
}) => {
  const getIconShape = () => {
    switch (name) {
      case 'Alarm':
        return (
          <View style={[styles.iconCircle, focused && styles.iconFocused]}>
            <View style={styles.clockHand} />
          </View>
        );
      case 'Habit':
        return (
          <View style={[styles.iconSquare, focused && styles.iconFocused]}>
            <View style={styles.checkMark} />
          </View>
        );
      case 'Healing':
        return (
          <View style={[styles.iconTriangle, focused && styles.iconFocused]} />
        );
      default:
        return (
          <View style={[styles.iconCircle, focused && styles.iconFocused]} />
        );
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
          <LinearGradient
            colors={['rgba(255, 255, 255, 0.95)', 'rgba(255, 255, 255, 0.9)']}
            style={styles.tabBarBackground}
          />
        ),
        tabBarShowLabel: false,
        tabBarActiveTintColor: '#FF6B35',
        tabBarInactiveTintColor: '#8E8E93',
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
    elevation: 0,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  tabBarBackground: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  tabIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  // Alarm icon - circle with clock hand
  iconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E5E5EA',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  clockHand: {
    width: 12,
    height: 2,
    backgroundColor: '#8E8E93',
    borderRadius: 1,
  },
  // Habit icon - square with checkmark
  iconSquare: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: '#E5E5EA',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  checkMark: {
    width: 12,
    height: 8,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: '#8E8E93',
    transform: [{ rotate: '-45deg' }],
    marginTop: -2,
  },
  // Healing icon - triangle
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
    borderBottomColor: '#E5E5EA',
    marginBottom: 4,
  },
  iconFocused: {
    backgroundColor: '#FF6B35',
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#8E8E93',
  },
  tabLabelFocused: {
    color: '#FF6B35',
  },
});

export default TabNavigator;
