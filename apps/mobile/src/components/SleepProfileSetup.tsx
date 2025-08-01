import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import Slider from '@react-native-community/slider';
import GlassCard, { GlassButton } from './GlassCard';
import { SmartAlarmService } from '../db/services/SmartAlarmService';
import { NewSleepProfile } from '../db/schema';

interface SleepProfileSetupProps {
  userId: string;
  onProfileCreated: () => void;
  onSkip?: () => void;
}

export const SleepProfileSetup: React.FC<SleepProfileSetupProps> = ({
  userId,
  onProfileCreated,
  onSkip,
}) => {
  const [sleepDuration, setSleepDuration] = useState(8);
  const [weekdayWakeHour, setWeekdayWakeHour] = useState(8); // 8 AM
  const [weekendWakeHour, setWeekendWakeHour] = useState(10); // 10 AM
  const [yoloMode, setYoloMode] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleCreateProfile = async () => {
    setLoading(true);

    try {
      const profileData: Omit<
        NewSleepProfile,
        'id' | 'createdAt' | 'updatedAt'
      > = {
        userId,
        sleepDurationGoal: sleepDuration,
        latestWakeTimeWeekday: `${weekdayWakeHour.toString().padStart(2, '0')}:00`,
        latestWakeTimeWeekend: `${weekendWakeHour.toString().padStart(2, '0')}:00`,
        yoloWeekendMode: yoloMode,
        avgSleepOnset: 20, // Default 20 minutes
        sleepDebt: 0,
        isActive: true,
        learningData: null,
        preferences: {
          soundFile: 'gentle-morning.mp3',
          volume: 0.8,
          vibrate: true,
          gradualWakeup: true,
          smartSnooze: true,
          communityAccountability: false,
        },
      };

      await SmartAlarmService.createSleepProfile(profileData);
      onProfileCreated();
    } catch (error) {
      console.error('Failed to create sleep profile:', error);
      // Handle error - could show toast or alert
    } finally {
      setLoading(false);
    }
  };

  const formatHour = (hour: number): string => {
    if (hour === 0) return '12 AM';
    if (hour < 12) return `${hour} AM`;
    if (hour === 12) return '12 PM';
    return `${hour - 12} PM`;
  };

  const getOptimalBedtime = () => {
    const sleepOnset = 20; // minutes
    const bufferTime = 15; // minutes
    const totalMinutes = sleepDuration * 60 + sleepOnset + bufferTime;

    const wakeTimeMinutes = weekdayWakeHour * 60;
    const bedtimeMinutes = wakeTimeMinutes - totalMinutes;

    const bedtimeHour = Math.floor(bedtimeMinutes / 60);
    const bedtimeMin = bedtimeMinutes % 60;

    const displayHour = bedtimeHour < 0 ? bedtimeHour + 24 : bedtimeHour;

    return formatHour(displayHour);
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <GlassCard variant="lighter" style={styles.card}>
        <Text style={styles.title}>Quick Setup</Text>
        <Text style={styles.subtitle}>
          Help us build the perfect sleep schedule for you
        </Text>

        {/* Sleep Duration Selector */}
        <View style={styles.section}>
          <Text style={styles.label}>How much sleep do you need?</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.durationScroll}
            contentContainerStyle={styles.durationContainer}
          >
            {[6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map(hours => (
              <GlassButton
                key={hours}
                title={`${hours}h`}
                variant={sleepDuration === hours ? 'primary' : 'ghost'}
                size="small"
                onPress={() => setSleepDuration(hours)}
                style={styles.durationButton}
              />
            ))}
          </ScrollView>
        </View>

        {/* Weekday Wake Time Slider */}
        <View style={styles.section}>
          <Text style={styles.label}>Latest wake time (weekdays)</Text>
          <View style={styles.sliderContainer}>
            <Text style={styles.sliderValue}>
              {formatHour(weekdayWakeHour)}
            </Text>
            <Slider
              style={styles.slider}
              minimumValue={6}
              maximumValue={11}
              step={1}
              value={weekdayWakeHour}
              onValueChange={setWeekdayWakeHour}
              minimumTrackTintColor="rgba(255, 255, 255, 0.8)"
              maximumTrackTintColor="rgba(255, 255, 255, 0.3)"
              thumbStyle={styles.sliderThumb}
            />
            <View style={styles.sliderLabels}>
              <Text style={styles.sliderLabel}>6 AM</Text>
              <Text style={styles.sliderLabel}>11 AM</Text>
            </View>
          </View>
        </View>

        {/* Weekend Wake Time Slider */}
        <View style={styles.section}>
          <Text style={styles.label}>Weekend wake time</Text>
          <View style={styles.sliderContainer}>
            <Text style={styles.sliderValue}>
              {formatHour(weekendWakeHour)}
            </Text>
            <Slider
              style={styles.slider}
              minimumValue={7}
              maximumValue={12}
              step={1}
              value={weekendWakeHour}
              onValueChange={setWeekendWakeHour}
              minimumTrackTintColor="rgba(255, 255, 255, 0.8)"
              maximumTrackTintColor="rgba(255, 255, 255, 0.3)"
              thumbStyle={styles.sliderThumb}
            />
            <View style={styles.sliderLabels}>
              <Text style={styles.sliderLabel}>7 AM</Text>
              <Text style={styles.sliderLabel}>12 PM</Text>
            </View>
          </View>
        </View>

        {/* Weekend Flexibility Toggle */}
        <View style={styles.section}>
          <Text style={styles.label}>Weekend flexibility</Text>
          <GlassButton
            title={yoloMode ? 'Flexible weekends' : 'Same every day'}
            variant={yoloMode ? 'primary' : 'secondary'}
            onPress={() => setYoloMode(!yoloMode)}
            style={styles.yoloButton}
          />
        </View>

        {/* Preview Calculation */}
        <GlassCard variant="darker" style={styles.previewCard}>
          <Text style={styles.previewTitle}>Your Schedule</Text>
          <View style={styles.previewRow}>
            <Text style={styles.previewLabel}>Bedtime:</Text>
            <Text style={styles.previewValue}>{getOptimalBedtime()}</Text>
          </View>
          <View style={styles.previewRow}>
            <Text style={styles.previewLabel}>Wake up by:</Text>
            <Text style={styles.previewValue}>
              {formatHour(weekdayWakeHour)}
            </Text>
          </View>
          <View style={styles.previewRow}>
            <Text style={styles.previewLabel}>Sleep time:</Text>
            <Text style={styles.previewValue}>{sleepDuration}h</Text>
          </View>
          {yoloMode && (
            <Text style={styles.yoloPreview}>
              Weekends: Sleep in when you need to catch up
            </Text>
          )}
        </GlassCard>

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <GlassButton
            title="Start Smart Alarms"
            variant="primary"
            size="large"
            onPress={handleCreateProfile}
            loading={loading}
            disabled={loading}
            style={styles.createButton}
          />

          {onSkip && (
            <GlassButton
              title="Skip for now"
              variant="ghost"
              size="medium"
              onPress={onSkip}
              style={styles.skipButton}
            />
          )}
        </View>

        {/* Educational Note */}
        <View style={styles.noteContainer}>
          <Text style={styles.noteText}>
            We'll start with these settings and get smarter as we learn your
            patterns.
          </Text>
        </View>
      </GlassCard>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  card: {
    padding: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.95)',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    marginBottom: 30,
  },
  section: {
    marginBottom: 25,
  },
  label: {
    fontSize: 18,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 12,
  },
  durationScroll: {
    marginVertical: 8,
  },
  durationContainer: {
    paddingHorizontal: 4,
    gap: 8,
  },
  durationButton: {
    minWidth: 60,
    marginHorizontal: 4,
  },
  sliderContainer: {
    paddingHorizontal: 8,
  },
  sliderValue: {
    fontSize: 24,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.95)',
    textAlign: 'center',
    marginBottom: 16,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  sliderThumb: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    width: 24,
    height: 24,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  sliderLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  yoloButton: {
    alignSelf: 'flex-start',
  },
  previewCard: {
    marginVertical: 20,
    padding: 16,
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 12,
    textAlign: 'center',
  },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  previewLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  previewValue: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.95)',
  },
  yoloPreview: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    marginTop: 8,
    fontStyle: 'italic',
  },
  buttonContainer: {
    marginTop: 20,
    gap: 12,
  },
  createButton: {
    marginBottom: 8,
  },
  skipButton: {
    alignSelf: 'center',
  },
  noteContainer: {
    marginTop: 20,
    padding: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
  },
  noteText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    lineHeight: 16,
  },
});

export default SleepProfileSetup;
