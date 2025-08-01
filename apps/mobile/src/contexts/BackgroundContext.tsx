import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
} from 'react';

export type BackgroundType =
  | 'morning'
  | 'alarm'
  | 'habit'
  | 'healing'
  | 'progress'
  | 'celebration'
  | 'default';

export interface BackgroundGradient {
  colors: string[];
  start?: { x: number; y: number };
  end?: { x: number; y: number };
}

export interface BackgroundContextType {
  currentBackground: BackgroundType;
  currentGradient: BackgroundGradient;
  setBackground: (type: BackgroundType) => void;
  setCustomGradient: (gradient: BackgroundGradient) => void;
}

const BACKGROUND_PRESETS: Record<BackgroundType, BackgroundGradient> = {
  // Morning sunrise - warm oranges and golds
  morning: {
    colors: ['#F16529', '#F89541', '#FFE4B5'],
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },

  // Alarm - energizing dawn colors
  alarm: {
    colors: ['#FF6B35', '#F16529', '#FF8C42'],
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },

  // Habit - growth greens
  habit: {
    colors: ['#059669', '#0891b2', '#10B981'],
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },

  // Healing - calming purples and blues
  healing: {
    colors: ['#7c3aed', '#2563eb', '#4f46e5'],
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },

  // Progress - motivational blues
  progress: {
    colors: ['#2563eb', '#1d4ed8', '#1e40af'],
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },

  // Celebration - vibrant celebration colors
  celebration: {
    colors: ['#dc2626', '#ea580c', '#f97316'],
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },

  // Default - gentle morning theme
  default: {
    colors: ['#87CEEB', '#98D8E8', '#FFE4B5'],
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },
};

const BackgroundContext = createContext<BackgroundContextType | undefined>(
  undefined
);

export interface BackgroundProviderProps {
  children: ReactNode;
  initialBackground?: BackgroundType;
}

export const BackgroundProvider: React.FC<BackgroundProviderProps> = ({
  children,
  initialBackground = 'default',
}) => {
  const [currentBackground, setCurrentBackground] =
    useState<BackgroundType>(initialBackground);
  const [customGradient, setCustomGradient] =
    useState<BackgroundGradient | null>(null);

  const setBackground = useCallback((type: BackgroundType) => {
    setCurrentBackground(type);
    setCustomGradient(null); // Clear custom gradient when setting preset
  }, []);

  const setCustomGradientCallback = useCallback(
    (gradient: BackgroundGradient) => {
      setCustomGradient(gradient);
      setCurrentBackground('default'); // Set to default when using custom
    },
    []
  );

  const currentGradient =
    customGradient || BACKGROUND_PRESETS[currentBackground];

  const value: BackgroundContextType = {
    currentBackground,
    currentGradient,
    setBackground,
    setCustomGradient: setCustomGradientCallback,
  };

  return (
    <BackgroundContext.Provider value={value}>
      {children}
    </BackgroundContext.Provider>
  );
};

export const useBackground = (): BackgroundContextType => {
  const context = useContext(BackgroundContext);
  if (context === undefined) {
    throw new Error('useBackground must be used within a BackgroundProvider');
  }
  return context;
};

// Background controller for easy access
export const BackgroundController = {
  setMorningBackground: (
    setBackground: BackgroundContextType['setBackground']
  ) => setBackground('morning'),
  setAlarmBackground: (setBackground: BackgroundContextType['setBackground']) =>
    setBackground('alarm'),
  setHabitBackground: (setBackground: BackgroundContextType['setBackground']) =>
    setBackground('habit'),
  setHealingBackground: (
    setBackground: BackgroundContextType['setBackground']
  ) => setBackground('healing'),
  setProgressBackground: (
    setBackground: BackgroundContextType['setBackground']
  ) => setBackground('progress'),
  setCelebrationBackground: (
    setBackground: BackgroundContextType['setBackground']
  ) => setBackground('celebration'),
};

export default BackgroundContext;
