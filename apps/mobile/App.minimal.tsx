import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

// Minimal app with no external dependencies
export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Minimal Test App</Text>
      <Text style={styles.subtitle}>
        If you see this, basic React Native works
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0F172A',
  },
  text: {
    fontSize: 24,
    color: 'white',
    fontWeight: 'bold',
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
  },
});
