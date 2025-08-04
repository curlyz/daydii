import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView } from 'react-native';
import { GlassButton } from '../ui/layout/Card';
import GlassIconButton from '../ui/interactive/IconButton';
import GlassToggleButton from '../ui/interactive/ToggleButton';
import GlassFloatingButton from '../ui/interactive/FloatingButton';
import { logger } from '@/services/logger';

// Mock icon components - replace with your actual icons
const PlayIcon = () => <View style={iconStyles.playIcon} />;

const PauseIcon = () => <View style={iconStyles.pauseIcon} />;

const HeartIcon = () => <View style={iconStyles.heartIcon} />;

const PlusIcon = () => <View style={iconStyles.plusIcon} />;

const ButtonDemo: React.FC = () => {
  const [isToggled, setIsToggled] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [fabVisible, setFabVisible] = useState(true);

  const handleAsyncAction = async () => {
    setIsLoading(true);
    // Simulate async operation
    setTimeout(() => {
      setIsLoading(false);
    }, 2000);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* Enhanced GlassButton Variants */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Glass Button Variants</Text>

            <View style={styles.buttonRow}>
              <GlassButton
                title="Primary"
                variant="primary"
                onPress={() => {
                  if (__DEV__) {
                    logger.debug('Primary button pressed');
                  }
                }}
              />
              <GlassButton
                title="Secondary"
                variant="secondary"
                onPress={() => {
                  if (__DEV__) {
                    logger.debug('Secondary button pressed');
                  }
                }}
              />
            </View>

            <View style={styles.buttonRow}>
              <GlassButton
                title="Danger"
                variant="danger"
                onPress={() => {
                  if (__DEV__) {
                    logger.debug('Danger button pressed');
                  }
                }}
              />
              <GlassButton
                title="Ghost"
                variant="ghost"
                onPress={() => {
                  if (__DEV__) {
                    logger.debug('Ghost button pressed');
                  }
                }}
              />
            </View>
          </View>

          {/* Button Sizes */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Button Sizes</Text>

            <View style={styles.buttonColumn}>
              <GlassButton
                title="Small Button"
                size="small"
                variant="primary"
                onPress={() => {
                  if (__DEV__) {
                    logger.debug('Small button pressed');
                  }
                }}
              />
              <GlassButton
                title="Medium Button"
                size="medium"
                variant="primary"
                onPress={() => {
                  if (__DEV__) {
                    logger.debug('Medium button pressed');
                  }
                }}
              />
              <GlassButton
                title="Large Button"
                size="large"
                variant="primary"
                onPress={() => {
                  if (__DEV__) {
                    logger.debug('Large button pressed');
                  }
                }}
              />
            </View>
          </View>

          {/* Loading and Disabled States */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Button States</Text>

            <View style={styles.buttonRow}>
              <GlassButton
                title={isLoading ? '' : 'Start Loading'}
                loading={isLoading}
                variant="primary"
                onPress={handleAsyncAction}
              />
              <GlassButton
                title="Disabled"
                disabled
                variant="secondary"
                onPress={() => {
                  if (__DEV__) {
                    logger.debug('This should not fire');
                  }
                }}
              />
            </View>
          </View>

          {/* Icon Buttons */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Glass Icon Buttons</Text>

            <View style={styles.buttonRow}>
              <GlassIconButton
                size="small"
                variant="primary"
                onPress={() => {
                  if (__DEV__) {
                    logger.debug('Small icon pressed');
                  }
                }}
              >
                <PlayIcon />
              </GlassIconButton>

              <GlassIconButton
                size="medium"
                variant="secondary"
                onPress={() => {
                  if (__DEV__) {
                    logger.debug('Medium icon pressed');
                  }
                }}
              >
                <PauseIcon />
              </GlassIconButton>

              <GlassIconButton
                size="large"
                variant="danger"
                onPress={() => {
                  if (__DEV__) {
                    logger.debug('Large icon pressed');
                  }
                }}
              >
                <HeartIcon />
              </GlassIconButton>
            </View>
          </View>

          {/* Toggle Buttons */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Glass Toggle Buttons</Text>

            <View style={styles.buttonColumn}>
              <GlassToggleButton
                title="Toggle Me"
                isToggled={isToggled}
                onToggle={setIsToggled}
              />

              <GlassToggleButton
                title="With Icon"
                isToggled={isToggled}
                onToggle={setIsToggled}
                size="large"
              >
                <HeartIcon />
              </GlassToggleButton>
            </View>
          </View>

          {/* FAB Visibility Control */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Floating Button Controls</Text>

            <View style={styles.buttonRow}>
              <GlassButton
                title={fabVisible ? 'Hide FAB' : 'Show FAB'}
                variant="secondary"
                onPress={() => setFabVisible(!fabVisible)}
              />
            </View>
          </View>

          {/* Spacing for FAB */}
          <View style={styles.fabSpacing} />
        </View>
      </ScrollView>

      {/* Floating Action Buttons */}
      <GlassFloatingButton
        size="medium"
        position="bottom-right"
        visible={fabVisible}
        onPress={() => {
          if (__DEV__) {
            logger.debug('FAB pressed');
          }
        }}
      >
        <PlusIcon />
      </GlassFloatingButton>

      <GlassFloatingButton
        size="small"
        position="bottom-left"
        visible={fabVisible}
        loading={isLoading}
        onPress={() => {
          if (__DEV__) {
            logger.debug('Small FAB pressed');
          }
        }}
      >
        <HeartIcon />
      </GlassFloatingButton>
    </SafeAreaView>
  );
};

// Icon styles
const iconStyles = StyleSheet.create({
  playIcon: {
    width: 24,
    height: 24,
    backgroundColor: 'white',
    borderRadius: 12,
  },
  pauseIcon: {
    width: 24,
    height: 24,
    backgroundColor: 'white',
    borderRadius: 4,
  },
  heartIcon: {
    width: 24,
    height: 24,
    backgroundColor: 'red',
    borderRadius: 12,
  },
  plusIcon: {
    width: 24,
    height: 24,
    backgroundColor: 'white',
    borderRadius: 12,
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 16,
    textAlign: 'center',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    gap: 16,
    marginBottom: 16,
  },
  buttonColumn: {
    gap: 16,
    alignItems: 'center',
  },
  fabSpacing: {
    height: 120,
  },
});

export default ButtonDemo;
