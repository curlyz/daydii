import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { TouchableOpacity } from 'react-native-gesture-handler';
import { useUIColors } from '@/hooks/useUIColors.hook';
import GlassCard from '@/components/ui/layout/Card';
import { Icon } from '@/components';

interface FocusSettingsProps {
  focusDuration: number;
  breakDuration: number;
  onFocusDurationChange: (duration: number) => void;
  onBreakDurationChange: (duration: number) => void;
  isActive: boolean;
}

const FOCUS_DURATIONS = [15, 20, 25, 30, 35, 40, 45, 50, 60];
const BREAK_DURATIONS = [5, 10, 15, 20];

const FocusSettings = React.memo<FocusSettingsProps>(
  ({
    focusDuration,
    breakDuration,
    onFocusDurationChange,
    onBreakDurationChange,
    isActive,
  }) => {
    const uiColors = useUIColors();

    return (
      <View style={styles.settingsContainer}>
        <GlassCard variant="primary" style={styles.settingsCard}>
          <Text
            style={[styles.settingsTitle, { color: uiColors.text.primary }]}
          >
            Session Settings
          </Text>

          {/* Focus Duration */}
          <View style={styles.settingSection}>
            <Text
              style={[styles.settingLabel, { color: uiColors.text.secondary }]}
            >
              Focus Duration
            </Text>
            <View style={styles.durationOptions}>
              {FOCUS_DURATIONS.map(duration => (
                <TouchableOpacity
                  key={duration}
                  style={[
                    styles.durationButton,
                    {
                      backgroundColor:
                        focusDuration === duration
                          ? uiColors.colors.accent.primary
                          : uiColors.surface.elevated,
                    },
                  ]}
                  onPress={() => !isActive && onFocusDurationChange(duration)}
                  disabled={isActive}
                >
                  <Text
                    style={[
                      styles.durationText,
                      {
                        color:
                          focusDuration === duration
                            ? uiColors.text.inverse
                            : uiColors.text.primary,
                      },
                    ]}
                  >
                    {duration}m
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Break Duration */}
          <View style={styles.settingSection}>
            <Text
              style={[styles.settingLabel, { color: uiColors.text.secondary }]}
            >
              Break Duration
            </Text>
            <View style={styles.durationOptions}>
              {BREAK_DURATIONS.map(duration => (
                <TouchableOpacity
                  key={duration}
                  style={[
                    styles.durationButton,
                    {
                      backgroundColor:
                        breakDuration === duration
                          ? uiColors.colors.accent.secondary
                          : uiColors.surface.elevated,
                    },
                  ]}
                  onPress={() => !isActive && onBreakDurationChange(duration)}
                  disabled={isActive}
                >
                  <Text
                    style={[
                      styles.durationText,
                      {
                        color:
                          breakDuration === duration
                            ? uiColors.text.inverse
                            : uiColors.text.primary,
                      },
                    ]}
                  >
                    {duration}m
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {isActive && (
            <View style={styles.disabledNotice}>
              <Icon name="lock" size={16} color={uiColors.text.tertiary} />
              <Text
                style={[styles.disabledText, { color: uiColors.text.tertiary }]}
              >
                Settings locked during active session
              </Text>
            </View>
          )}
        </GlassCard>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  settingsContainer: {
    marginVertical: 16,
  },
  settingsCard: {
    padding: 24,
  },
  settingsTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 20,
    textAlign: 'center',
  },
  settingSection: {
    marginBottom: 20,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 12,
  },
  durationOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  durationButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 50,
    alignItems: 'center',
  },
  durationText: {
    fontSize: 14,
    fontWeight: '500',
  },
  disabledNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  disabledText: {
    fontSize: 12,
    fontStyle: 'italic',
  },
});

FocusSettings.displayName = 'FocusSettings';

export default FocusSettings;
