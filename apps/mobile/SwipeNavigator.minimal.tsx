import React from 'react';
import { View, StyleSheet, Text, Dimensions } from 'react-native';
import PagerView from 'react-native-pager-view';
import { AnimatedScrollView } from './src/components/utils/animatedComponents';
import SleepScreen from './src/screens/Sleep.screen';
import FocusScreen from './src/screens/Focus.screen';
import HabitScreen from './src/screens/Habit.screen';
import SportScreen from './src/screens/Sport.screen';

const { height } = Dimensions.get('window');

// Screen wrapper component for consistent structure
const ScreenWrapper: React.FC<{
  children: React.ReactNode;
  screenKey: string;
}> = ({ children, screenKey }) => (
  <View key={screenKey} style={styles.screenContainer}>
    <AnimatedScrollView
      style={styles.scrollView}
      showsVerticalScrollIndicator={false}
      scrollEventThrottle={16}
    >
      <View style={styles.scrollContent}>{children}</View>
    </AnimatedScrollView>
  </View>
);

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
        <ScreenWrapper screenKey="sleep">
          <SleepScreen />
        </ScreenWrapper>
        <ScreenWrapper screenKey="focus">
          <FocusScreen />
        </ScreenWrapper>
        <ScreenWrapper screenKey="habit">
          <HabitScreen />
        </ScreenWrapper>
        <ScreenWrapper screenKey="sport">
          <SportScreen />
        </ScreenWrapper>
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
