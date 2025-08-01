import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { BackgroundProvider } from './src/contexts/BackgroundContext';
import LandingScreen from './src/components/LandingScreen';
import TabNavigator from './src/navigation/TabNavigator';

export default function App(): React.JSX.Element {
  const [showLanding, setShowLanding] = useState(true);

  const handleAnimationComplete = () => {
    setShowLanding(false);
  };

  return (
    <BackgroundProvider initialBackground="morning">
      <View style={styles.container}>
        {showLanding ? (
          <LandingScreen onAnimationComplete={handleAnimationComplete} />
        ) : (
          <NavigationContainer>
            <TabNavigator />
          </NavigationContainer>
        )}
      </View>
    </BackgroundProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
