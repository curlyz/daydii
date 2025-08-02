import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';
import MorningLogo from './MorningLogo';

interface CollapsibleHeaderProps {
  title: string;
  subtitle: string;
  scrollY: Animated.Value;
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
  const headerHeight = scrollY.interpolate({
    inputRange: [0, HEADER_SCROLL_DISTANCE],
    outputRange: [HEADER_MAX_HEIGHT, HEADER_MIN_HEIGHT],
    extrapolate: 'clamp',
  });

  // Logo scale animation
  const logoScale = scrollY.interpolate({
    inputRange: [0, HEADER_SCROLL_DISTANCE],
    outputRange: [1, 0.7],
    extrapolate: 'clamp',
  });

  const logoOpacity = scrollY.interpolate({
    inputRange: [0, HEADER_SCROLL_DISTANCE / 2, HEADER_SCROLL_DISTANCE],
    outputRange: [1, 0.7, 0],
    extrapolate: 'clamp',
  });

  // Title animations - fade with easing
  const titleOpacity = scrollY.interpolate({
    inputRange: [0, HEADER_SCROLL_DISTANCE / 2, HEADER_SCROLL_DISTANCE],
    outputRange: [1, 0.7, 0.3],
    extrapolate: 'clamp',
    easing: t => t * t * (3 - 2 * t), // smooth ease in-out
  });

  const titleTranslateY = scrollY.interpolate({
    inputRange: [0, HEADER_SCROLL_DISTANCE],
    outputRange: [0, -10],
    extrapolate: 'clamp',
    easing: t => t * t, // ease in
  });

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, HEADER_SCROLL_DISTANCE / 2, HEADER_SCROLL_DISTANCE],
    outputRange: [1, 0.8, 0],
    extrapolate: 'clamp',
    easing: t => t * t * (3 - 2 * t), // smooth ease in-out
  });

  // Subtitle animations - fade with easing
  const subtitleOpacity = scrollY.interpolate({
    inputRange: [0, HEADER_SCROLL_DISTANCE / 3, HEADER_SCROLL_DISTANCE / 2],
    outputRange: [1, 0.5, 0],
    extrapolate: 'clamp',
    easing: t => t * t * (3 - 2 * t), // smooth ease in-out
  });

  const subtitleTranslateY = scrollY.interpolate({
    inputRange: [0, HEADER_SCROLL_DISTANCE / 2],
    outputRange: [0, -8],
    extrapolate: 'clamp',
    easing: t => t * t, // ease in
  });

  return (
    <>
      {/* Main collapsible header */}
      <Animated.View
        style={[
          styles.headerContainer,
          {
            height: headerHeight,
            opacity: headerOpacity,
          },
        ]}
      >
        <View style={styles.headerContent}>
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

          <Animated.View
            style={{
              transform: [{ scale: logoScale }],
              opacity: logoOpacity,
            }}
          >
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
const CompactTopNav: React.FC<{ title: string; scrollY: Animated.Value }> = ({
  title,
  scrollY,
}) => {
  const navOpacity = scrollY.interpolate({
    inputRange: [HEADER_SCROLL_DISTANCE - 10, HEADER_SCROLL_DISTANCE],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const navTranslateY = scrollY.interpolate({
    inputRange: [HEADER_SCROLL_DISTANCE - 10, HEADER_SCROLL_DISTANCE],
    outputRange: [-20, 0],
    extrapolate: 'clamp',
  });

  return (
    <Animated.View
      style={[
        styles.compactNav,
        {
          opacity: navOpacity,
          transform: [{ translateY: navTranslateY }],
        },
      ]}
    >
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
