import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
// NOTE: @react-navigation/stack is not installed - uncomment if needed
// import { createStackNavigator } from '@react-navigation/stack';
// import SleepScreen from '../screens/Sleep.screen';
// import FocusScreen from '../screens/Focus.screen';
// import HabitScreen from '../screens/Habit.screen';
// import SportScreen from '../screens/Sport.screen';

// const Stack = createStackNavigator();

// React Navigation Stack with built-in animated headers
// NOTE: This navigator is commented out because @react-navigation/stack is not installed
const StackNavigator: React.FC = () => {
  return (
    <View style={styles.container}>
      <Text>
        Stack Navigator not available - @react-navigation/stack not installed
      </Text>
    </View>
  );
  /*
  return (
      <Stack.Navigator
        initialRouteName="Habit"
        screenOptions={{
          headerStyle: {
            backgroundColor: '#0F172A',
            borderBottomWidth: 0,
            elevation: 0, // Android
            shadowOpacity: 0, // iOS
          },
          headerTintColor: 'white',
          headerTitleStyle: {
            fontWeight: 'bold',
            fontSize: 24,
          },
          headerTitleAlign: 'center',
          // Built-in animations
          cardStyleInterpolator: ({ current, _next, layouts }) => {
            return {
              cardStyle: {
                transform: [
                  {
                    translateX: current.progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [layouts.screen.width, 0],
                    }),
                  },
                ],
              },
            };
          },
        }}
      >
        <Stack.Screen 
          name="Sleep" 
          component={SleepScreen}
          options={{
            title: 'Sleep',
            headerSubtitle: 'Build better sleep habits', // Custom prop
          }}
        />
        <Stack.Screen 
          name="Focus" 
          component={FocusScreen}
          options={{
            title: 'Focus',
            headerSubtitle: 'Mindful productivity',
          }}
        />
        <Stack.Screen 
          name="Habit" 
          component={HabitScreen}
          options={{
            title: 'Habit',
            headerSubtitle: 'Build your morning routine',
          }}
        />
        <Stack.Screen 
          name="Sport" 
          component={SportScreen}
          options={{
            title: 'Sport',
            headerSubtitle: 'Join sports clubs near you',
          }}
        />
      </Stack.Navigator>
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

export default StackNavigator;
