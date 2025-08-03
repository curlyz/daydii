import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  interpolate,
  SharedValue,
} from 'react-native-reanimated';
import MorningLogo from '../../brand/MorningLogo';

interface CollapsibleHeaderProps {
  title: string;
  subtitle: string;
  scrollY: SharedValue<number>;
}

const HEADER_MAX_HEIGHT = 120;
const HEADER_MIN_HEIGHT = 60;
const HEADER_SCROLL_DISTANCE = HEADER_MAX_HEIGHT - HEADER_MIN_HEIGHT;

const CollapsibleHeader: React.FC<CollapsibleHeaderProps> = ({
  title,
  subtitle,
  scrollY,
}) => {
  // Header height animation based on scroll
  const headerAnimatedStyle = useAnimatedStyle(() => {
    const height = interpolate(
      scrollY.value,
      [0, HEADER_SCROLL_DISTANCE],
      [HEADER_MAX_HEIGHT, HEADER_MIN_HEIGHT],
      'clamp'
    );
    const opacity = interpolate(
      scrollY.value,
      [0, HEADER_SCROLL_DISTANCE / 2, HEADER_SCROLL_DISTANCE],
      [1, 0.8, 0],
      'clamp'
    );
    return { height, opacity };
  });

  // Logo animations
  const logoAnimatedStyle = useAnimatedStyle(() => {
    const scale = interpolate(
      scrollY.value,
      [0, HEADER_SCROLL_DISTANCE],
      [1, 0.7],
      'clamp'
    );
    const opacity = interpolate(
      scrollY.value,
      [0, HEADER_SCROLL_DISTANCE / 2, HEADER_SCROLL_DISTANCE],
      [1, 0.7, 0],
      'clamp'
    );
    return { transform: [{ scale }], opacity };
  });

  // Title animations
  const titleAnimatedStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      scrollY.value,
      [0, HEADER_SCROLL_DISTANCE / 2, HEADER_SCROLL_DISTANCE],
      [1, 0.7, 0.3],
      'clamp'
    );
    const translateY = interpolate(
      scrollY.value,
      [0, HEADER_SCROLL_DISTANCE],
      [0, -10],
      'clamp'
    );
    return { opacity, transform: [{ translateY }] };
  });

  // Subtitle animations
  const subtitleAnimatedStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      scrollY.value,
      [0, HEADER_SCROLL_DISTANCE / 3, HEADER_SCROLL_DISTANCE / 2],
      [1, 0.5, 0],
      'clamp'
    );
    const translateY = interpolate(
      scrollY.value,
      [0, HEADER_SCROLL_DISTANCE / 2],
      [0, -8],
      'clamp'
    );
    return { opacity, transform: [{ translateY }] };
  });

  return (
    <>
      {/* Main collapsible header */}
      <Animated.View style={[styles.headerContainer, headerAnimatedStyle]}>
        <View style={styles.headerContent}>
          <View style={styles.titleContainer}>
            <Animated.View style={titleAnimatedStyle}>
              <Text style={styles.title}>{title}</Text>
            </Animated.View>

            <Animated.View style={subtitleAnimatedStyle}>
              <Text style={styles.subtitle}>{subtitle}</Text>
            </Animated.View>
          </View>

          <Animated.View style={logoAnimatedStyle}>
            <MorningLogo size={48} style={styles.logo} />
          </Animated.View>
        </View>
      </Animated.View>

      {/* Compact top navigation - appears when header is collapsed */}
      <CompactTopNav title={title} scrollY={scrollY} />
    </>
  );
};

// Compact navigation that appears when header is fully collapsed
const CompactTopNav: React.FC<{
  title: string;
  scrollY: SharedValue<number>;
}> = ({ title, scrollY }) => {
  const navAnimatedStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      scrollY.value,
      [HEADER_SCROLL_DISTANCE - 10, HEADER_SCROLL_DISTANCE],
      [0, 1],
      'clamp'
    );
    const translateY = interpolate(
      scrollY.value,
      [HEADER_SCROLL_DISTANCE - 10, HEADER_SCROLL_DISTANCE],
      [-20, 0],
      'clamp'
    );
    return { opacity, transform: [{ translateY }] };
  });

  return (
    <Animated.View style={[styles.compactNav, navAnimatedStyle]}>
      <Text style={styles.compactTitle}>{title}</Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    paddingHorizontal: 24,
    paddingTop: 20,
    marginTop: 40,
    zIndex: 100,
    backgroundColor: 'transparent',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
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
  logo: {
    marginLeft: 16,
  },
  compactNav: {
    position: 'absolute',
    top: 50, // Below status bar
    left: 0,
    right: 0,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 101,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
  },
  compactTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});

export default CollapsibleHeader;
