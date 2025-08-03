import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
// NOTE: @react-navigation/material-top-tabs may need installation - uncomment if needed
// import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
// import SleepScreen from '../screens/Sleep.screen';
// import FocusScreen from '../screens/Focus.screen';
// import HabitScreen from '../screens/Habit.screen';
// import SportScreen from '../screens/Sport.screen';

//const Tab = createMaterialTopTabNavigator();

// Material Top Tabs with built-in swipe animations and headers
// NOTE: This navigator is commented out because @react-navigation/material-top-tabs may need installation
const TabNavigator: React.FC = () => {
  return (
    <View style={styles.container}>
      <Text>
        Material Top Tab Navigator not available -
        @react-navigation/material-top-tabs may need installation
      </Text>
    </View>
  );
  /*
  return (
    <Tab.Navigator
      initialRouteName="Habit"
      screenOptions={{
        tabBarStyle: {
          backgroundColor: '#0F172A',
          paddingTop: 60, // Status bar space
          elevation: 0,
          shadowOpacity: 0,
          borderBottomWidth: 1,
          borderBottomColor: 'rgba(255,255,255,0.1)',
        },
        tabBarLabelStyle: {
          fontSize: 16,
          fontWeight: 'bold',
          textTransform: 'none',
        },
        tabBarActiveTintColor: 'white',
        tabBarInactiveTintColor: 'rgba(255,255,255,0.6)',
        tabBarIndicatorStyle: {
          backgroundColor: '#10B981',
          height: 3,
        },
        // Built-in swipe gestures and animations
        swipeEnabled: true,
        animationEnabled: true,
        tabBarPressColor: 'rgba(255,255,255,0.1)',
      }}
      sceneContainerStyle={styles.sceneContainer}
    >
      <Tab.Screen 
        name="Sleep" 
        component={SleepScreen}
        options={{
          title: 'Sleep',
        }}
      />
      <Tab.Screen 
        name="Focus" 
        component={FocusScreen}
        options={{
          title: 'Focus',
        }}
      />
      <Tab.Screen 
        name="Habit" 
        component={HabitScreen}
        options={{
          title: 'Habit',
        }}
      />
      <Tab.Screen 
        name="Sport" 
        component={SportScreen}
        options={{
          title: 'Sport',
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

export default TabNavigator;
