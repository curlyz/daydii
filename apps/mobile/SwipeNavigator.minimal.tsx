import React from 'react';
import { View, StyleSheet, Text } from 'react-native';

import PagerView from 'react-native-pager-view';
import SleepScreen from './src/screens/Sleep.screen';
import FocusScreen from './src/screens/Focus.screen';
import HabitScreen from './src/screens/Habit.screen';
import SportScreen from './src/screens/Sport.screen';

// Test step 2: Add real screen components to test if any crash
const SwipeNavigatorMinimal: React.FC = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>SwipeNavigator Test - Step 2</Text>
      <Text style={styles.subtitle}>Testing with real screen components</Text>

      <PagerView style={styles.pager} initialPage={2} scrollEnabled={true}>
        <View key="sleep" style={styles.screenContainer}>
          <SleepScreen />
        </View>
        <View key="focus" style={styles.screenContainer}>
          <FocusScreen />
        </View>
        <View key="habit" style={styles.screenContainer}>
          <HabitScreen />
        </View>
        <View key="sport" style={styles.screenContainer}>
          <SportScreen />
        </View>
      </PagerView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  text: {
    fontSize: 24,
    color: 'white',
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
    marginTop: 50,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    marginBottom: 20,
  },
  pager: {
    flex: 1,
  },
  screenContainer: {
    flex: 1,
  },
});

export default SwipeNavigatorMinimal;
