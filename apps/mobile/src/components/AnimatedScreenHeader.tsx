import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';
import MorningLogo from './MorningLogo';

interface AnimatedScreenHeaderProps {
  title: string;
  subtitle: string;
}

const AnimatedScreenHeader: React.FC<AnimatedScreenHeaderProps> = ({
  title,
  subtitle,
}) => {
  const titleOpacity = useRef(new Animated.Value(1)).current;
  const titleTranslateY = useRef(new Animated.Value(0)).current;
  const subtitleOpacity = useRef(new Animated.Value(1)).current;
  const subtitleTranslateY = useRef(new Animated.Value(0)).current;

  const prevTitle = useRef(title);
  const prevSubtitle = useRef(subtitle);

  useEffect(() => {
    // Only animate if title or subtitle actually changed
    if (prevTitle.current !== title || prevSubtitle.current !== subtitle) {
      // Animate out current text
      Animated.parallel([
        Animated.timing(titleOpacity, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(titleTranslateY, {
          toValue: -10,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(subtitleOpacity, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(subtitleTranslateY, {
          toValue: -10,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start(() => {
        // Update previous values after fade out
        prevTitle.current = title;
        prevSubtitle.current = subtitle;

        // Reset position for fade in
        titleTranslateY.setValue(10);
        subtitleTranslateY.setValue(10);

        // Animate in new text
        Animated.parallel([
          Animated.timing(titleOpacity, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(titleTranslateY, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(subtitleOpacity, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(subtitleTranslateY, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }),
        ]).start();
      });
    }
  }, [
    title,
    subtitle,
    titleOpacity,
    titleTranslateY,
    subtitleOpacity,
    subtitleTranslateY,
  ]);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.titleContainer}>
          <Animated.View
            style={{
              opacity: titleOpacity,
              transform: [{ translateY: titleTranslateY }],
            }}
          >
            <Text style={styles.title}>{title}</Text>
          </Animated.View>
          <Animated.View
            style={{
              opacity: subtitleOpacity,
              transform: [{ translateY: subtitleTranslateY }],
            }}
          >
            <Text style={styles.subtitle}>{subtitle}</Text>
          </Animated.View>
        </View>
        <MorningLogo size={48} style={styles.logo} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 10,
    marginTop: 40,
    zIndex: 100,
    backgroundColor: 'transparent',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  logo: {
    marginLeft: 16,
  },
  titleContainer: {
    flex: 1,
  },
  title: {
    fontSize: 34,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  subtitle: {
    fontSize: 17,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 4,
  },
});

export default AnimatedScreenHeader;
