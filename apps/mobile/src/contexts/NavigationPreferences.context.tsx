import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from 'react';
import navigationPersistence, {
  NavigationPreferences,
} from '../services/data/NavigationPersistence.service';

// Navigation preferences context interface
interface NavigationPreferencesContextType {
  preferences: NavigationPreferences | null;
  updatePreferences: (prefs: Partial<NavigationPreferences>) => Promise<void>;
  resetToDefaults: () => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

// Default context value
const defaultContextValue: NavigationPreferencesContextType = {
  preferences: null,
  updatePreferences: async () => {},
  resetToDefaults: async () => {},
  isLoading: true,
  error: null,
};

// Create context
const NavigationPreferencesContext =
  createContext<NavigationPreferencesContextType>(defaultContextValue);

// Provider props interface
interface NavigationPreferencesProviderProps {
  children: ReactNode;
}

// Navigation Preferences Provider Component
export const NavigationPreferencesProvider: React.FC<
  NavigationPreferencesProviderProps
> = ({ children }) => {
  const [preferences, setPreferences] = useState<NavigationPreferences | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load preferences on mount
  useEffect(() => {
    const loadPreferences = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const loadedPreferences =
          await navigationPersistence.getNavigationPreferences();
        setPreferences(loadedPreferences);

        console.log('Navigation preferences loaded:', loadedPreferences);
      } catch (err) {
        const errorMessage =
          err instanceof Error
            ? err.message
            : 'Failed to load navigation preferences';
        setError(errorMessage);
        console.warn('Failed to load navigation preferences:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadPreferences();
  }, []);

  // Update preferences function
  const updatePreferences = async (
    newPreferences: Partial<NavigationPreferences>
  ) => {
    try {
      setError(null);

      // Optimistically update local state
      const updatedPreferences = { ...preferences!, ...newPreferences };
      setPreferences(updatedPreferences);

      // Save to persistence
      await navigationPersistence.saveNavigationPreferences(newPreferences);

      console.log('Navigation preferences updated:', newPreferences);
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : 'Failed to update navigation preferences';
      setError(errorMessage);
      console.warn('Failed to update navigation preferences:', err);

      // Revert optimistic update by reloading from storage
      try {
        const currentPreferences =
          await navigationPersistence.getNavigationPreferences();
        setPreferences(currentPreferences);
      } catch (reloadErr) {
        console.warn(
          'Failed to reload preferences after update error:',
          reloadErr
        );
      }
    }
  };

  // Reset to defaults function
  const resetToDefaults = async () => {
    try {
      setError(null);

      await navigationPersistence.resetNavigationPreferences();
      const defaultPreferences =
        await navigationPersistence.getNavigationPreferences();
      setPreferences(defaultPreferences);

      console.log('Navigation preferences reset to defaults');
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : 'Failed to reset navigation preferences';
      setError(errorMessage);
      console.warn('Failed to reset navigation preferences:', err);
    }
  };

  // Context value
  const contextValue: NavigationPreferencesContextType = {
    preferences,
    updatePreferences,
    resetToDefaults,
    isLoading,
    error,
  };

  return (
    <NavigationPreferencesContext.Provider value={contextValue}>
      {children}
    </NavigationPreferencesContext.Provider>
  );
};

// Custom hook to use navigation preferences
export const useNavigationPreferences = () => {
  const context = useContext(NavigationPreferencesContext);

  if (context === defaultContextValue) {
    console.warn(
      'useNavigationPreferences must be used within a NavigationPreferencesProvider'
    );
  }

  return context;
};

// Utility hooks for specific preference access
export const useHapticPreference = () => {
  const { preferences, updatePreferences } = useNavigationPreferences();

  return {
    hapticEnabled: preferences?.hapticEnabled ?? true,
    setHapticEnabled: (enabled: boolean) =>
      updatePreferences({ hapticEnabled: enabled }),
  };
};

export const useStartScreenPreference = () => {
  const { preferences, updatePreferences } = useNavigationPreferences();

  return {
    startScreen: preferences?.startScreen ?? 2, // Default to Habit screen
    setStartScreen: (screenIndex: number) =>
      updatePreferences({ startScreen: screenIndex }),
  };
};

export const useRememberLastScreenPreference = () => {
  const { preferences, updatePreferences } = useNavigationPreferences();

  return {
    rememberLastScreen: preferences?.rememberLastScreen ?? false, // Disabled by default to prevent crashes
    setRememberLastScreen: (remember: boolean) =>
      updatePreferences({ rememberLastScreen: remember }),
  };
};

export const useSwipeSensitivityPreference = () => {
  const { preferences, updatePreferences } = useNavigationPreferences();

  return {
    swipeSensitivity: preferences?.swipeSensitivity ?? 1.0,
    setSwipeSensitivity: (sensitivity: number) => {
      // Clamp between 0.5 and 2.0
      const clampedSensitivity = Math.max(0.5, Math.min(2.0, sensitivity));
      updatePreferences({ swipeSensitivity: clampedSensitivity });
    },
  };
};

export const useScrollPositionPreference = () => {
  const { preferences, updatePreferences } = useNavigationPreferences();

  return {
    autoSaveScrollPosition: preferences?.autoSaveScrollPosition ?? true,
    setAutoSaveScrollPosition: (enabled: boolean) =>
      updatePreferences({ autoSaveScrollPosition: enabled }),
  };
};

// Export the context for advanced usage
export { NavigationPreferencesContext };
export default NavigationPreferencesProvider;
