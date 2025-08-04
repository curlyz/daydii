import { renderHook, act, waitFor } from '@testing-library/react-native';
import {
  useDatabase,
  useDatabaseStats,
  useDatabaseHealth,
} from '../useDatabase';

// Mock the database module completely
const mockDb = {
  initialize: jest.fn(),
  getStats: jest.fn(),
  healthCheck: jest.fn(),
};

jest.mock('../../database', () => ({
  db: mockDb,
}));

describe('Database Hooks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.clearAllTimers();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('useDatabase', () => {
    it('initializes with correct default state', () => {
      const { result } = renderHook(() => useDatabase());

      expect(result.current.isReady).toBe(false);
      expect(result.current.error).toBeNull();
      expect(result.current.retry).toBeInstanceOf(Function);
    });

    it('successfully initializes database', async () => {
      mockDb.initialize.mockResolvedValueOnce(undefined);

      const { result } = renderHook(() => useDatabase());

      await waitFor(() => {
        expect(result.current.isReady).toBe(true);
        expect(result.current.error).toBeNull();
      });

      expect(mockDb.initialize).toHaveBeenCalledTimes(1);
    });

    it('handles database initialization failure', async () => {
      const testError = new Error('Database initialization failed');
      mockDb.initialize.mockRejectedValueOnce(testError);

      const { result } = renderHook(() => useDatabase());

      await waitFor(() => {
        expect(result.current.isReady).toBe(false);
        expect(result.current.error).toEqual(testError);
      });

      expect(mockDb.initialize).toHaveBeenCalledTimes(1);
    });

    it('handles non-Error rejection gracefully', async () => {
      mockDb.initialize.mockRejectedValueOnce('String error');

      const { result } = renderHook(() => useDatabase());

      await waitFor(() => {
        expect(result.current.isReady).toBe(false);
        expect(result.current.error).toEqual(
          new Error('Database initialization failed')
        );
      });
    });

    it('provides retry functionality', async () => {
      // First call fails
      mockDb.initialize.mockRejectedValueOnce(new Error('Initial failure'));

      const { result } = renderHook(() => useDatabase());

      await waitFor(() => {
        expect(result.current.error).toBeTruthy();
        expect(result.current.isReady).toBe(false);
      });

      // Retry succeeds
      mockDb.initialize.mockResolvedValueOnce(undefined);

      await act(async () => {
        await result.current.retry();
      });

      expect(result.current.isReady).toBe(true);
      expect(result.current.error).toBeNull();
      expect(mockDb.initialize).toHaveBeenCalledTimes(2);
    });

    it('handles retry failure', async () => {
      mockDb.initialize.mockRejectedValueOnce(new Error('Initial failure'));

      const { result } = renderHook(() => useDatabase());

      await waitFor(() => {
        expect(result.current.error).toBeTruthy();
      });

      // Retry also fails
      const retryError = new Error('Retry failure');
      mockDb.initialize.mockRejectedValueOnce(retryError);

      await act(async () => {
        await result.current.retry();
      });

      expect(result.current.isReady).toBe(false);
      expect(result.current.error).toEqual(retryError);
    });

    it('cleans up on unmount', () => {
      mockDb.initialize.mockImplementation(() => new Promise(() => {})); // Never resolves

      const { unmount } = renderHook(() => useDatabase());

      unmount();

      // No assertions needed, just ensuring no memory leaks or warnings
    });

    it('ignores state updates after unmount', async () => {
      let resolveInitialize: () => void;
      mockDb.initialize.mockImplementation(
        () =>
          new Promise<void>(resolve => {
            resolveInitialize = resolve;
          })
      );

      const { result, unmount } = renderHook(() => useDatabase());

      expect(result.current.isReady).toBe(false);

      unmount();

      // Resolve after unmount
      act(() => {
        resolveInitialize();
      });

      // Should not update state after unmount
      expect(result.current.isReady).toBe(false);
    });
  });

  describe('useDatabaseStats', () => {
    const mockStats = {
      tables: [
        { name: 'users', count: 10 },
        { name: 'alarms', count: 5 },
      ],
      databaseSize: 1024,
    };

    it('initializes with correct default state', () => {
      const { result } = renderHook(() => useDatabaseStats());

      expect(result.current.stats).toBeNull();
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
      expect(result.current.refetch).toBeInstanceOf(Function);
    });

    it('fetches stats on mount', async () => {
      mockDb.getStats.mockResolvedValueOnce(mockStats);

      const { result } = renderHook(() => useDatabaseStats());

      expect(result.current.loading).toBe(true);

      await waitFor(() => {
        expect(result.current.stats).toEqual(mockStats);
        expect(result.current.loading).toBe(false);
        expect(result.current.error).toBeNull();
      });

      expect(mockDb.getStats).toHaveBeenCalledTimes(1);
    });

    it('handles stats fetch failure', async () => {
      const testError = new Error('Failed to fetch stats');
      mockDb.getStats.mockRejectedValueOnce(testError);

      const { result } = renderHook(() => useDatabaseStats());

      await waitFor(() => {
        expect(result.current.stats).toBeNull();
        expect(result.current.loading).toBe(false);
        expect(result.current.error).toEqual(testError);
      });
    });

    it('handles non-Error rejection in stats fetch', async () => {
      mockDb.getStats.mockRejectedValueOnce('String error');

      const { result } = renderHook(() => useDatabaseStats());

      await waitFor(() => {
        expect(result.current.error).toEqual(
          new Error('Failed to fetch database stats')
        );
      });
    });

    it('provides refetch functionality', async () => {
      mockDb.getStats.mockResolvedValueOnce(mockStats);

      const { result } = renderHook(() => useDatabaseStats());

      await waitFor(() => {
        expect(result.current.stats).toEqual(mockStats);
      });

      const updatedStats = {
        tables: [
          { name: 'users', count: 15 },
          { name: 'alarms', count: 8 },
        ],
        databaseSize: 2048,
      };

      mockDb.getStats.mockResolvedValueOnce(updatedStats);

      await act(async () => {
        await result.current.refetch();
      });

      expect(result.current.stats).toEqual(updatedStats);
      expect(mockDb.getStats).toHaveBeenCalledTimes(2);
    });

    it('sets loading state during refetch', async () => {
      mockDb.getStats.mockResolvedValueOnce(mockStats);

      const { result } = renderHook(() => useDatabaseStats());

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      // Mock a slow response for refetch
      mockDb.getStats.mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve(mockStats), 100))
      );

      act(() => {
        result.current.refetch();
      });

      expect(result.current.loading).toBe(true);

      jest.advanceTimersByTime(100);

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });
    });
  });

  describe('useDatabaseHealth', () => {
    it('initializes with correct default state', () => {
      const { result } = renderHook(() => useDatabaseHealth());

      expect(result.current.isHealthy).toBeNull();
      expect(result.current.lastCheck).toBeNull();
      expect(result.current.checkHealth).toBeInstanceOf(Function);
    });

    it('performs initial health check', async () => {
      mockDb.healthCheck.mockResolvedValueOnce(true);

      const { result } = renderHook(() => useDatabaseHealth());

      await waitFor(() => {
        expect(result.current.isHealthy).toBe(true);
        expect(result.current.lastCheck).toBeInstanceOf(Date);
      });

      expect(mockDb.healthCheck).toHaveBeenCalledTimes(1);
    });

    it('handles health check failure', async () => {
      mockDb.healthCheck.mockRejectedValueOnce(
        new Error('Health check failed')
      );

      const { result } = renderHook(() => useDatabaseHealth());

      await waitFor(() => {
        expect(result.current.isHealthy).toBe(false);
        expect(result.current.lastCheck).toBeInstanceOf(Date);
      });
    });

    it('performs periodic health checks', async () => {
      mockDb.healthCheck.mockResolvedValue(true);

      renderHook(() => useDatabaseHealth());

      expect(mockDb.healthCheck).toHaveBeenCalledTimes(1);

      // Advance timer by 30 seconds (interval duration)
      act(() => {
        jest.advanceTimersByTime(30000);
      });

      await waitFor(() => {
        expect(mockDb.healthCheck).toHaveBeenCalledTimes(2);
      });

      // Advance another 30 seconds
      act(() => {
        jest.advanceTimersByTime(30000);
      });

      await waitFor(() => {
        expect(mockDb.healthCheck).toHaveBeenCalledTimes(3);
      });
    });

    it('provides manual health check functionality', async () => {
      mockDb.healthCheck.mockResolvedValueOnce(true);

      const { result } = renderHook(() => useDatabaseHealth());

      await waitFor(() => {
        expect(result.current.isHealthy).toBe(true);
      });

      mockDb.healthCheck.mockResolvedValueOnce(false);

      await act(async () => {
        await result.current.checkHealth();
      });

      expect(result.current.isHealthy).toBe(false);
      expect(mockDb.healthCheck).toHaveBeenCalledTimes(2);
    });

    it('updates lastCheck timestamp on manual check', async () => {
      mockDb.healthCheck.mockResolvedValue(true);

      const { result } = renderHook(() => useDatabaseHealth());

      await waitFor(() => {
        expect(result.current.lastCheck).toBeTruthy();
      });

      const firstCheck = result.current.lastCheck;

      // Wait a bit to ensure timestamp difference
      await new Promise(resolve => setTimeout(resolve, 10));

      await act(async () => {
        await result.current.checkHealth();
      });

      expect(result.current.lastCheck).not.toEqual(firstCheck);
      expect(result.current.lastCheck!.getTime()).toBeGreaterThan(
        firstCheck!.getTime()
      );
    });

    it('cleans up interval on unmount', () => {
      const clearIntervalSpy = jest.spyOn(global, 'clearInterval');
      mockDb.healthCheck.mockResolvedValue(true);

      const { unmount } = renderHook(() => useDatabaseHealth());

      unmount();

      expect(clearIntervalSpy).toHaveBeenCalled();
      clearIntervalSpy.mockRestore();
    });

    it('handles health check exceptions gracefully', async () => {
      // First call succeeds
      mockDb.healthCheck.mockResolvedValueOnce(true);

      const { result } = renderHook(() => useDatabaseHealth());

      await waitFor(() => {
        expect(result.current.isHealthy).toBe(true);
      });

      // Manual check throws exception
      mockDb.healthCheck.mockRejectedValueOnce(new Error('Network error'));

      await act(async () => {
        await result.current.checkHealth();
      });

      expect(result.current.isHealthy).toBe(false);
      expect(result.current.lastCheck).toBeInstanceOf(Date);
    });

    it('continues periodic checks after manual check failure', async () => {
      mockDb.healthCheck
        .mockResolvedValueOnce(true) // Initial check
        .mockRejectedValueOnce(new Error('Manual check error')) // Manual check fails
        .mockResolvedValueOnce(true); // Next periodic check succeeds

      const { result } = renderHook(() => useDatabaseHealth());

      await waitFor(() => {
        expect(result.current.isHealthy).toBe(true);
      });

      // Manual check fails
      await act(async () => {
        await result.current.checkHealth();
      });

      expect(result.current.isHealthy).toBe(false);

      // Periodic check should still work
      act(() => {
        jest.advanceTimersByTime(30000);
      });

      await waitFor(() => {
        expect(result.current.isHealthy).toBe(true);
      });

      expect(mockDb.healthCheck).toHaveBeenCalledTimes(3);
    });
  });
});
