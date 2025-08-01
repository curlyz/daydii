import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Platform } from 'react-native';
import DateTimePicker, {
  DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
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
  const [weekdayWakeTime, setWeekdayWakeTime] = useState('08:00');
  const [weekendWakeTime, setWeekendWakeTime] = useState('10:00');
  const [yoloMode, setYoloMode] = useState(false);
  const [showWeekdayPicker, setShowWeekdayPicker] = useState(false);
  const [showWeekendPicker, setShowWeekendPicker] = useState(false);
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
        latestWakeTimeWeekday: weekdayWakeTime,
        latestWakeTimeWeekend: weekendWakeTime,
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

  const parseTimeString = (timeStr: string): Date => {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    return date;
  };

  const formatTimeString = (date: Date): string => {
    return date.toTimeString().slice(0, 5); // HH:MM format
  };

  const handleWeekdayTimeChange = (
    _: DateTimePickerEvent,
    selectedDate?: Date
  ) => {
    setShowWeekdayPicker(Platform.OS === 'ios');
    if (selectedDate) {
      setWeekdayWakeTime(formatTimeString(selectedDate));
    }
  };

  const handleWeekendTimeChange = (
    _: DateTimePickerEvent,
    selectedDate?: Date
  ) => {
    setShowWeekendPicker(Platform.OS === 'ios');
    if (selectedDate) {
      setWeekendWakeTime(formatTimeString(selectedDate));
    }
  };

  const getOptimalBedtime = () => {
    const sleepOnset = 20; // minutes
    const bufferTime = 15; // minutes
    const totalMinutes = sleepDuration * 60 + sleepOnset + bufferTime;

    const [wakeHour, wakeMinute] = weekdayWakeTime.split(':').map(Number);
    const wakeTimeMinutes = wakeHour * 60 + wakeMinute;
    const bedtimeMinutes = wakeTimeMinutes - totalMinutes;

    const bedtimeHour = Math.floor(bedtimeMinutes / 60);
    const bedtimeMin = bedtimeMinutes % 60;

    const displayHour = bedtimeHour < 0 ? bedtimeHour + 24 : bedtimeHour;

    return `${displayHour.toString().padStart(2, '0')}:${bedtimeMin.toString().padStart(2, '0')}`;
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <GlassCard variant="lighter" style={styles.card}>
        <Text style={styles.title}>🌙 Sleep Profile Setup</Text>
        <Text style={styles.subtitle}>Let's optimize your sleep schedule</Text>

        {/* Sleep Duration Selector */}
        <View style={styles.section}>
          <Text style={styles.label}>How many hours of sleep do you need?</Text>
          <Text style={styles.helperText}>Most adults need 7-9 hours</Text>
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

        {/* Weekday Wake Time */}
        <View style={styles.section}>
          <Text style={styles.label}>Latest wake time (weekdays)</Text>
          <Text style={styles.helperText}>
            When do you MUST be awake for work/school?
          </Text>
          <GlassButton
            title={`⏰ ${weekdayWakeTime}`}
            variant="secondary"
            onPress={() => setShowWeekdayPicker(true)}
            style={styles.timeButton}
          />

          {showWeekdayPicker && (
            <DateTimePicker
              value={parseTimeString(weekdayWakeTime)}
              mode="time"
              is24Hour={true}
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleWeekdayTimeChange}
            />
          )}
        </View>

        {/* Weekend Wake Time */}
        <View style={styles.section}>
          <Text style={styles.label}>Latest wake time (weekends)</Text>
          <Text style={styles.helperText}>
            Your weekend deadline (or sleep longer!)
          </Text>
          <GlassButton
            title={`🛌 ${weekendWakeTime}`}
            variant="secondary"
            onPress={() => setShowWeekendPicker(true)}
            style={styles.timeButton}
          />

          {showWeekendPicker && (
            <DateTimePicker
              value={parseTimeString(weekendWakeTime)}
              mode="time"
              is24Hour={true}
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleWeekendTimeChange}
            />
          )}
        </View>

        {/* YOLO Weekend Mode */}
        <View style={styles.section}>
          <Text style={styles.label}>🎉 YOLO Weekend Mode</Text>
          <Text style={styles.helperText}>
            Prioritize sleep over deadlines on weekends. Perfect for recovery!
          </Text>
          <GlassButton
            title={yoloMode ? '🎊 YOLO Mode ON' : '😴 Normal Mode'}
            variant={yoloMode ? 'primary' : 'secondary'}
            onPress={() => setYoloMode(!yoloMode)}
            style={styles.yoloButton}
          />
        </View>

        {/* Preview Calculation */}
        <GlassCard variant="darker" style={styles.previewCard}>
          <Text style={styles.previewTitle}>
            📊 Your Sleep Schedule Preview
          </Text>
          <View style={styles.previewRow}>
            <Text style={styles.previewLabel}>Optimal bedtime:</Text>
            <Text style={styles.previewValue}>{getOptimalBedtime()}</Text>
          </View>
          <View style={styles.previewRow}>
            <Text style={styles.previewLabel}>Wake up by:</Text>
            <Text style={styles.previewValue}>{weekdayWakeTime}</Text>
          </View>
          <View style={styles.previewRow}>
            <Text style={styles.previewLabel}>Sleep duration:</Text>
            <Text style={styles.previewValue}>{sleepDuration}h</Text>
          </View>
          {yoloMode && (
            <Text style={styles.yoloPreview}>
              🎉 Weekends: Flexible schedule for maximum recovery
            </Text>
          )}
        </GlassCard>

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <GlassButton
            title="🚀 Create Smart Alarm"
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
            💡 Your smart alarm will learn from your sleep patterns and adjust
            over time for optimal wake-up experiences.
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
    marginBottom: 6,
  },
  helperText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    marginBottom: 12,
    fontStyle: 'italic',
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
  timeButton: {
    alignSelf: 'flex-start',
    minWidth: 120,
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
