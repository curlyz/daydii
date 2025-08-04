import { useState, useEffect, useCallback, useMemo } from 'react';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { eq, desc } from 'drizzle-orm';
import { getDb } from '../database';
import { alarms, type Alarm, type NewAlarm } from '../schema';
import { AlarmService } from '../../services/database/Alarm.service';
import { logger } from '@/services/logger';

/**
 * Hook to manage alarms with live updates
 */
export function useAlarms(userId: string) {
  const db = getDb();

  // Single live query for all user alarms - filter active ones in memory
  const { data: allAlarms, error } = useLiveQuery(
    db
      .select()
      .from(alarms)
      .where(eq(alarms.userId, userId))
      .orderBy(desc(alarms.time))
  );

  // Filter active alarms in memory instead of separate query - memoized to prevent re-renders
  const activeAlarms = useMemo(
    () => allAlarms?.filter(alarm => alarm.enabled) || [],
    [allAlarms]
  );

  const [loading, setLoading] = useState(false);
  const [operationError, setOperationError] = useState<Error | null>(null);

  // Create alarm - no useCallback needed for simple async functions
  const createAlarm = async (
    alarmData: Omit<NewAlarm, 'id' | 'createdAt' | 'updatedAt'>
  ) => {
    setLoading(true);
    setOperationError(null);

    try {
      const alarm = await AlarmService.createAlarm(alarmData);
      return alarm;
    } catch (err) {
      const error =
        err instanceof Error ? err : new Error('Failed to create alarm');
      setOperationError(error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Update alarm
  const updateAlarm = async (
    alarmId: string,
    updates: Partial<Omit<Alarm, 'id' | 'createdAt' | 'updatedAt'>>
  ) => {
    setLoading(true);
    setOperationError(null);

    try {
      const alarm = await AlarmService.updateAlarm(alarmId, updates);
      return alarm;
    } catch (err) {
      const error =
        err instanceof Error ? err : new Error('Failed to update alarm');
      setOperationError(error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Toggle alarm
  const toggleAlarm = async (alarmId: string) => {
    setLoading(true);
    setOperationError(null);

    try {
      const alarm = await AlarmService.toggleAlarm(alarmId);
      return alarm;
    } catch (err) {
      const error =
        err instanceof Error ? err : new Error('Failed to toggle alarm');
      setOperationError(error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Delete alarm
  const deleteAlarm = async (alarmId: string) => {
    setLoading(true);
    setOperationError(null);

    try {
      await AlarmService.deleteAlarm(alarmId);
    } catch (err) {
      const error =
        err instanceof Error ? err : new Error('Failed to delete alarm');
      setOperationError(error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Get next alarm
  const [nextAlarm, setNextAlarm] = useState<Alarm | null>(null);

  const refreshNextAlarm = useCallback(async () => {
    try {
      const next = await AlarmService.getNextAlarm(userId);
      setNextAlarm(next);
    } catch (err) {
      if (__DEV__) {
        logger.error('Failed to get next alarm', err as Error);
      }
    }
  }, [userId]);

  // Update next alarm when active alarms change
  // Use length and enabled status as dependencies to prevent unnecessary refreshes
  const activeAlarmsLength = activeAlarms.length;
  const activeAlarmsData = useMemo(
    () =>
      activeAlarms
        .map(alarm => `${alarm.id}-${alarm.enabled}-${alarm.time}`)
        .join(','),
    [activeAlarms]
  );

  useEffect(() => {
    refreshNextAlarm();
  }, [refreshNextAlarm, activeAlarmsLength, activeAlarmsData]);

  return {
    // Data
    alarms: allAlarms || [],
    activeAlarms,
    nextAlarm,

    // State
    loading,
    error: error || operationError,

    // Actions
    createAlarm,
    updateAlarm,
    toggleAlarm,
    deleteAlarm,
    refreshNextAlarm,
  };
}

/**
 * Hook for a single alarm with live updates
 */
export function useAlarm(alarmId: string) {
  const db = getDb();

  const { data: alarm, error } = useLiveQuery(
    db.select().from(alarms).where(eq(alarms.id, alarmId)).limit(1)
  );

  const [loading, setLoading] = useState(false);
  const [operationError, setOperationError] = useState<Error | null>(null);

  // Update alarm
  const updateAlarm = useCallback(
    async (updates: Partial<Omit<Alarm, 'id' | 'createdAt' | 'updatedAt'>>) => {
      setLoading(true);
      setOperationError(null);

      try {
        const updated = await AlarmService.updateAlarm(alarmId, updates);
        return updated;
      } catch (err) {
        const error =
          err instanceof Error ? err : new Error('Failed to update alarm');
        setOperationError(error);
        throw error;
      } finally {
        setLoading(false);
      }
    },
    [alarmId]
  );

  // Update metadata
  const updateMetadata = useCallback(
    async (metadata: Partial<NonNullable<Alarm['metadata']>>) => {
      setLoading(true);
      setOperationError(null);

      try {
        const updated = await AlarmService.updateAlarmMetadata(
          alarmId,
          metadata
        );
        return updated;
      } catch (err) {
        const error =
          err instanceof Error
            ? err
            : new Error('Failed to update alarm metadata');
        setOperationError(error);
        throw error;
      } finally {
        setLoading(false);
      }
    },
    [alarmId]
  );

  return {
    alarm: alarm?.[0] || null,
    loading,
    error: error || operationError,
    updateAlarm,
    updateMetadata,
  };
}

/**
 * Hook for today's alarms
 */
export function useTodaysAlarms(userId: string) {
  const [todaysAlarms, setTodaysAlarms] = useState<Alarm[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchTodaysAlarms = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const alarms = await AlarmService.getTodaysAlarms(userId);
      setTodaysAlarms(alarms);
    } catch (err) {
      const error =
        err instanceof Error
          ? err
          : new Error("Failed to fetch today's alarms");
      setError(error);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchTodaysAlarms();

    // Refresh at midnight
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);

    const msUntilMidnight = tomorrow.getTime() - now.getTime();

    const timeoutId = setTimeout(() => {
      fetchTodaysAlarms();

      // Set up daily refresh
      const intervalId = setInterval(fetchTodaysAlarms, 24 * 60 * 60 * 1000);

      return () => clearInterval(intervalId);
    }, msUntilMidnight);

    return () => clearTimeout(timeoutId);
  }, [fetchTodaysAlarms]);

  return {
    alarms: todaysAlarms,
    loading,
    error,
    refresh: fetchTodaysAlarms,
  };
}

/**
 * Hook for alarm statistics
 */
export function useAlarmStats(userId: string) {
  const [stats, setStats] = useState<{
    total: number;
    active: number;
    inactive: number;
    averageWakeTime: string | null;
    mostUsedSounds: Array<{ sound: string; count: number }>;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const alarmStats = await AlarmService.getAlarmStats(userId);
      setStats(alarmStats);
    } catch (err) {
      const error =
        err instanceof Error ? err : new Error('Failed to fetch alarm stats');
      setError(error);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return {
    stats,
    loading,
    error,
    refresh: fetchStats,
  };
}
