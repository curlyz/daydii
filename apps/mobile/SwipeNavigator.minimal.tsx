import React from 'react';
import { View, StyleSheet, Text, Dimensions } from 'react-native';
import PagerView from 'react-native-pager-view';
import { AnimatedScrollView } from './src/components/utils/animatedComponents';
import SleepScreen from './src/screens/Sleep.screen';
import FocusScreen from './src/screens/Focus.screen';
import HabitScreen from './src/screens/Habit.screen';
import SportScreen from './src/screens/Sport.screen';

const { height } = Dimensions.get('window');

const SwipeNavigatorMinimal: React.FC = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>SwipeNavigator Minimal</Text>
      <Text style={styles.subtitle}>Just PagerView with 4 screens</Text>

      <PagerView
        style={styles.pager}
        initialPage={2}
        scrollEnabled={true}
        overdrag={true}
        offscreenPageLimit={1}
      >
        <View key="sleep" style={styles.screenContainer}>
          <AnimatedScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
          >
            <View style={styles.scrollContent}>
              <SleepScreen />
            </View>
          </AnimatedScrollView>
        </View>
        <View key="focus" style={styles.screenContainer}>
          <AnimatedScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
          >
            <View style={styles.scrollContent}>
              <FocusScreen />
            </View>
          </AnimatedScrollView>
        </View>
        <View key="habit" style={styles.screenContainer}>
          <AnimatedScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
          >
            <View style={styles.scrollContent}>
              <HabitScreen />
            </View>
          </AnimatedScrollView>
        </View>
        <View key="sport" style={styles.screenContainer}>
          <AnimatedScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
          >
            <View style={styles.scrollContent}>
              <SportScreen />
            </View>
          </AnimatedScrollView>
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 60,
    minHeight: height,
  },
});

export default SwipeNavigatorMinimal;
