import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
// NOTE: @react-navigation/bottom-tabs may have type issues - uncomment if needed
// import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
// import SleepScreen from '../screens/Sleep.screen';
// import FocusScreen from '../screens/Focus.screen';
// import HabitScreen from '../screens/Habit.screen';
// import SportScreen from '../screens/Sport.screen';

// const Tab = createBottomTabNavigator();

// Simple Bottom Tab Navigator (already installed)
// NOTE: This navigator is commented out due to TypeScript type issues
const SimpleNavigator: React.FC = () => {
  return (
    <View style={styles.container}>
      <Text>Simple Tab Navigator not available - type definition issues</Text>
    </View>
  );
  /*
  return (
    <Tab.Navigator
      id="SimpleTabNavigator"
      initialRouteName="Habit"
      screenOptions={{
        headerStyle: {
          backgroundColor: '#0F172A',
          borderBottomWidth: 0,
        },
        headerTintColor: 'white',
        headerTitleStyle: {
          fontWeight: 'bold',
          fontSize: 24,
        },
        headerTitleAlign: 'center',
        tabBarStyle: {
          backgroundColor: '#0F172A',
          borderTopWidth: 1,
          borderTopColor: 'rgba(255,255,255,0.1)',
        },
        tabBarActiveTintColor: '#10B981',
        tabBarInactiveTintColor: 'rgba(255,255,255,0.6)',
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        },
      }}
    >
      <Tab.Screen 
        name="Sleep" 
        component={SleepScreen}
        options={{
          title: 'Sleep',
          tabBarLabel: 'Sleep',
        }}
      />
      <Tab.Screen 
        name="Focus" 
        component={FocusScreen}
        options={{
          title: 'Focus',
          tabBarLabel: 'Focus',
        }}
      />
      <Tab.Screen 
        name="Habit" 
        component={HabitScreen}
        options={{
          title: 'Habit',
          tabBarLabel: 'Habit',
        }}
      />
      <Tab.Screen 
        name="Sport" 
        component={SportScreen}
        options={{
          title: 'Sport',
          tabBarLabel: 'Sport',
        }}
      />
    </Tab.Navigator>
  );
  */
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default SimpleNavigator;
