import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from 'react-native';
import GlassCard, { GlassButton, GlassProgressBar } from '../ui/layout/Card';
import { SmartAlarmService } from '../../services/database/SmartAlarm.service';
import { SleepProfile, SmartAlarm } from '../../db/schema';
import { logger } from '@/services/logger';

interface SmartAlarmDashboardProps {
  userId: string;
  onSetupProfile?: () => void;
}

export const SmartAlarmDashboard: React.FC<SmartAlarmDashboardProps> = ({
  userId,
  onSetupProfile,
}) => {
  const [sleepProfile, setSleepProfile] = useState<SleepProfile | null>(null);
  const [nextAlarm, setNextAlarm] = useState<SmartAlarm | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [bedtimeRecommendation, setBedtimeRecommendation] =
    useState<Date | null>(null);

  const loadData = useCallback(async () => {
    try {
      // Get sleep profile
      const profile = await SmartAlarmService.getSleepProfile(userId);
      setSleepProfile(profile);

      if (profile) {
        // Get today's smart alarm
        const alarm = await SmartAlarmService.getTodaysSmartAlarm(userId);
        setNextAlarm(alarm);

        // Calculate bedtime recommendation
        const sleepCalc = SmartAlarmService.calculateOptimalSleep(profile);
        setBedtimeRecommendation(sleepCalc.plannedBedtime);
      }
    } catch (error) {
      if (__DEV__) {
        logger.error('Failed to load smart alarm data', error as Error);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleGoingToBed = async () => {
    if (!sleepProfile) {
      return;
    }

    try {
      setLoading(true);
      const updatedAlarm = await SmartAlarmService.goingToBed(userId);
      setNextAlarm(updatedAlarm);
    } catch (error) {
      if (__DEV__) {
        logger.error('Failed to set going to bed', error as Error);
      }
      // Could show toast notification here
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (date: Date) => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) {
      return 'today';
    } else if (date.toDateString() === tomorrow.toDateString()) {
      return 'tomorrow';
    } else {
      return date.toLocaleDateString([], {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
    }
  };

  const getWakeTimeDisplay = () => {
    if (!nextAlarm) {
      return null;
    }

    const wakeTime = nextAlarm.adaptedWakeTime
      ? new Date(nextAlarm.adaptedWakeTime)
      : new Date(nextAlarm.plannedWakeTime);

    return {
      time: formatTime(wakeTime),
      date: formatDate(wakeTime),
      reason: nextAlarm.metadata?.reasonForWakeTime || 'Smart alarm scheduled',
      isCompromise: nextAlarm.metadata?.compromiseMode || false,
      isYolo: nextAlarm.metadata?.yoloModeActive || false,
    };
  };

  const getSleepDebtProgress = () => {
    if (!sleepProfile || sleepProfile.sleepDebt <= 0) {
      return 0;
    }
    return Math.min(sleepProfile.sleepDebt / 10, 1); // Max progress at 10h debt
  };

  const getTimeUntilBedtime = () => {
    if (!bedtimeRecommendation) {
      return null;
    }

    const now = new Date();
    const timeDiff = bedtimeRecommendation.getTime() - now.getTime();

    if (timeDiff <= 0) {
      return 'Bedtime passed';
    }

    const hours = Math.floor(timeDiff / (1000 * 60 * 60));
    const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));

    if (hours > 0) {
      return `in ${hours}h ${minutes}m`;
    } else {
      return `in ${minutes}m`;
    }
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <GlassCard variant="lighter" style={styles.loadingCard}>
          <Text style={styles.loadingText}>Loading your smart alarm...</Text>
        </GlassCard>
      </View>
    );
  }

  if (!sleepProfile) {
    return (
      <View style={styles.container}>
        <GlassCard variant="primary" style={styles.setupCard}>
          <Text style={styles.setupTitle}>Your Chronotype Analysis Awaits</Text>
          <Text style={styles.setupText}>
            Map your circadian rhythm to unlock precision bedtime calculations
            and wake windows aligned with your biology.
          </Text>
          <GlassButton
            title="Discover My Chronotype"
            variant="primary"
            size="large"
            onPress={
              onSetupProfile ||
              (() => {
                // Setup profile action not provided
              })
            }
            style={styles.setupButton}
          />
        </GlassCard>
      </View>
    );
  }

  const wakeDisplay = getWakeTimeDisplay();
  const timeUntilBedtime = getTimeUntilBedtime();

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      {/* Next Wake Time Card */}
      <GlassCard variant="primary" style={styles.wakeTimeCard}>
        <Text style={styles.cardTitle}>Circadian Wake Point</Text>
        {wakeDisplay ? (
          <>
            <Text style={styles.wakeTime}>{wakeDisplay.time}</Text>
            <Text style={styles.wakeDate}>{wakeDisplay.date}</Text>
            <Text
              style={[
                styles.wakeReason,
                wakeDisplay.isCompromise && styles.compromiseText,
                wakeDisplay.isYolo && styles.yoloTextHighlight,
              ]}
            >
              {wakeDisplay.reason}
            </Text>
          </>
        ) : (
          <Text style={styles.noAlarm}>No alarm scheduled</Text>
        )}
        <Text style={styles.sleepGoal}>
          Target: {sleepProfile.sleepDurationGoal}h recovery architecture
        </Text>
      </GlassCard>

      {/* Bedtime Recommendation */}
      <GlassCard variant="lighter" style={styles.bedtimeCard}>
        <View style={styles.bedtimeHeader}>
          <Text style={styles.cardTitle}>Sleep Onset Window</Text>
          {bedtimeRecommendation && (
            <Text style={styles.bedtimeTime}>
              {formatTime(bedtimeRecommendation)}
            </Text>
          )}
        </View>

        {bedtimeRecommendation && (
          <>
            <Text style={styles.bedtimeHint}>
              {timeUntilBedtime} to get {sleepProfile.sleepDurationGoal}h of
              sleep and wake by{' '}
              {new Date().getDay() === 0 || new Date().getDay() === 6
                ? sleepProfile.latestWakeTimeWeekend
                : sleepProfile.latestWakeTimeWeekday}
            </Text>

            <GlassButton
              title={nextAlarm?.actualBedtime ? 'In bed' : 'Going to bed'}
              variant={nextAlarm?.actualBedtime ? 'ghost' : 'primary'}
              size="large"
              onPress={handleGoingToBed}
              disabled={!!nextAlarm?.actualBedtime || loading}
              loading={loading}
              style={styles.bedtimeButton}
            />
          </>
        )}
      </GlassCard>

      {/* Sleep Debt Tracker */}
      {sleepProfile.sleepDebt > 0.5 && (
        <GlassCard variant="darker" style={styles.sleepDebtCard}>
          <Text style={styles.cardTitle}>Recovery Deficit</Text>
          <Text style={styles.sleepDebtText}>
            Sleep pressure: {sleepProfile.sleepDebt.toFixed(1)}h homeostatic
            imbalance
          </Text>
          <GlassProgressBar
            progress={getSleepDebtProgress()}
            style={styles.debtProgress}
          />
          <Text style={styles.sleepDebtHint}>
            {sleepProfile.yoloWeekendMode
              ? 'Homeostatic recovery mode will extend weekend sleep windows'
              : 'Consider advancing sleep onset or extending recovery windows'}
          </Text>
        </GlassCard>
      )}

      {/* Weekend YOLO Status */}
      {sleepProfile.yoloWeekendMode && (
        <GlassCard variant="primary" style={styles.yoloCard}>
          <Text style={styles.yoloTitle}>Homeostatic Recovery Mode</Text>
          <Text style={styles.yoloText}>
            Weekend wake constraints removed when sleep pressure accumulates -
            biology overrides social scheduling
          </Text>
        </GlassCard>
      )}

      {/* Profile Summary */}
      <GlassCard variant="lighter" style={styles.profileCard}>
        <Text style={styles.profileTitle}>Chronotype Analysis</Text>
        <View style={styles.profileStats}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>
              {sleepProfile.sleepDurationGoal}h
            </Text>
            <Text style={styles.statLabel}>Recovery Need</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statValue}>
              {sleepProfile.latestWakeTimeWeekday}
            </Text>
            <Text style={styles.statLabel}>Social Wake</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statValue}>
              {sleepProfile.latestWakeTimeWeekend}
            </Text>
            <Text style={styles.statLabel}>Natural Wake</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statValue}>
              {Math.round(sleepProfile.avgSleepOnset)}m
            </Text>
            <Text style={styles.statLabel}>Sleep Latency</Text>
          </View>
        </View>
      </GlassCard>

      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <GlassButton
          title="Sleep Architecture"
          variant="ghost"
          size="medium"
          onPress={() => {
            /* Navigate to sleep analytics */
          }}
        />
        <GlassButton
          title="Calibrate Chronotype"
          variant="ghost"
          size="medium"
          onPress={
            onSetupProfile ||
            (() => {
              // Calibrate chronotype action not provided
            })
          }
        />
      </View>

      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    padding: 16,
  },
  loadingCard: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  setupCard: {
    padding: 32,
    alignItems: 'center',
    marginTop: 40,
  },
  setupTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.95)',
    textAlign: 'center',
    marginBottom: 16,
  },
  setupText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  setupButton: {
    minWidth: 200,
  },
  wakeTimeCard: {
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 12,
  },
  wakeTime: {
    fontSize: 48,
    fontWeight: '200',
    color: 'rgba(255, 255, 255, 0.95)',
    marginBottom: 4,
  },
  wakeDate: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 8,
    textTransform: 'capitalize',
  },
  wakeReason: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    marginBottom: 8,
  },
  compromiseText: {
    color: 'rgba(255, 159, 10, 0.9)', // Warning amber
  },
  yoloTextHighlight: {
    color: 'rgba(48, 209, 88, 0.9)', // Success green
  },
  noAlarm: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    fontStyle: 'italic',
    marginBottom: 8,
  },
  sleepGoal: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  bedtimeCard: {
    padding: 20,
    marginBottom: 16,
  },
  bedtimeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  bedtimeTime: {
    fontSize: 24,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.95)',
  },
  bedtimeHint: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 16,
  },
  bedtimeButton: {
    alignSelf: 'center',
  },
  sleepDebtCard: {
    padding: 20,
    marginBottom: 16,
  },
  sleepDebtText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 12,
  },
  debtProgress: {
    marginBottom: 8,
  },
  sleepDebtHint: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    fontStyle: 'italic',
  },
  yoloCard: {
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  yoloTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.95)',
    marginBottom: 8,
  },
  yoloText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
  },
  profileCard: {
    padding: 20,
    marginBottom: 16,
  },
  profileTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    marginBottom: 16,
  },
  profileStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  stat: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.95)',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  bottomSpacer: {
    height: 32,
  },
});

export default SmartAlarmDashboard;
