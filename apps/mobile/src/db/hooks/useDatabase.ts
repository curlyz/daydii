import { useEffect, useState } from 'react';
import { db } from '../database';

/**
 * Hook to ensure database is initialized before components use it
 */
export function useDatabase() {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let mounted = true;

    const initializeDatabase = async () => {
      try {
        await db.initialize();
        if (mounted) {
          setIsReady(true);
          setError(null);
        }
      } catch (err) {
        if (__DEV__) {
          console.error('Database initialization failed:', err);
        }
        if (mounted) {
          setError(
            err instanceof Error
              ? err
              : new Error('Database initialization failed')
          );
          setIsReady(false);
        }
      }
    };

    initializeDatabase();

    return () => {
      mounted = false;
    };
  }, []);

  const retry = async () => {
    setError(null);
    setIsReady(false);

    try {
      await db.initialize();
      setIsReady(true);
    } catch (err) {
      setError(
        err instanceof Error ? err : new Error('Database initialization failed')
      );
    }
  };

  return {
    isReady,
    error,
    retry,
  };
}

/**
 * Hook to get database statistics
 */
export function useDatabaseStats() {
  const [stats, setStats] = useState<{
    tables: Array<{ name: string; count: number }>;
    databaseSize: number;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchStats = async () => {
    setLoading(true);
    setError(null);

    try {
      const databaseStats = await db.getStats();
      setStats(databaseStats);
    } catch (err) {
      setError(
        err instanceof Error ? err : new Error('Failed to fetch database stats')
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  return {
    stats,
    loading,
    error,
    refetch: fetchStats,
  };
}

/**
 * Hook to monitor database health
 */
export function useDatabaseHealth() {
  const [isHealthy, setIsHealthy] = useState<boolean | null>(null);
  const [lastCheck, setLastCheck] = useState<Date | null>(null);

  const checkHealth = async () => {
    try {
      const healthy = await db.healthCheck();
      setIsHealthy(healthy);
      setLastCheck(new Date());
    } catch {
      setIsHealthy(false);
      setLastCheck(new Date());
    }
  };

  useEffect(() => {
    checkHealth();

    // Check health every 5 minutes instead of 30 seconds - less wasteful
    const interval = setInterval(checkHealth, 300000);

    return () => clearInterval(interval);
  }, []);

  return {
    isHealthy,
    lastCheck,
    checkHealth,
  };
}
