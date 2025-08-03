import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import MorningLogo from '../../brand/MorningLogo';

interface AnimatedScreenHeaderProps {
  title: string;
  subtitle: string;
}

const AnimatedScreenHeader: React.FC<AnimatedScreenHeaderProps> = ({
  title,
  subtitle,
}) => {
  const titleOpacity = useSharedValue(1);
  const titleTranslateY = useSharedValue(0);
  const subtitleOpacity = useSharedValue(1);
  const subtitleTranslateY = useSharedValue(0);

  const prevTitle = useRef(title);
  const prevSubtitle = useRef(subtitle);

  useEffect(() => {
    // Only animate if title or subtitle actually changed
    if (prevTitle.current !== title || prevSubtitle.current !== subtitle) {
      // Animate out current text
      titleOpacity.value = withTiming(0, { duration: 150 }, finished => {
        if (finished) {
          runOnJS(() => {
            // Update previous values after fade out
            prevTitle.current = title;
            prevSubtitle.current = subtitle;

            // Reset position for fade in
            titleTranslateY.value = 10;
            subtitleTranslateY.value = 10;

            // Animate in new text
            titleOpacity.value = withTiming(1, { duration: 200 });
            titleTranslateY.value = withTiming(0, { duration: 200 });
            subtitleOpacity.value = withTiming(1, { duration: 200 });
            subtitleTranslateY.value = withTiming(0, { duration: 200 });
          })();
        }
      });
      titleTranslateY.value = withTiming(-10, { duration: 150 });
      subtitleOpacity.value = withTiming(0, { duration: 150 });
      subtitleTranslateY.value = withTiming(-10, { duration: 150 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, subtitle]);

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
