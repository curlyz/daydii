import * as React from 'react';
import { createContext, useContext, useState, ReactNode } from 'react';
import { ColorValue } from 'react-native';
import {
  useSharedValue,
  withTiming,
  SharedValue,
  runOnJS,
} from 'react-native-reanimated';

// Type-safe color array conversion utility
const createColorTuple = (
  colors: string[]
): readonly [ColorValue, ColorValue, ...ColorValue[]] => {
  const safeColors =
    colors.length >= 2 ? colors : [...colors, ...colors].slice(0, 2);

  if (safeColors.length < 2) {
    return ['#1E1B4B', '#312E81'] as const;
  }

  return safeColors as unknown as readonly [
    ColorValue,
    ColorValue,
    ...ColorValue[],
  ];
};

// Color brightness calculation utilities
const hexToRgb = (hex: string): { r: number; g: number; b: number } | null => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1]!, 16),
        g: parseInt(result[2]!, 16),
        b: parseInt(result[3]!, 16),
      }
    : null;
};

const calculateBrightness = (hex: string): number => {
  const rgb = hexToRgb(hex);
  if (!rgb) {
    return 0;
  }
  return 0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b;
};

const filterByBrightness = (
  colors: string[],
  maxBrightness = 120
): string[] => {
  return colors.filter(color => calculateBrightness(color) <= maxBrightness);
};

export type BackgroundType =
  | 'morning'
  | 'sleep'
  | 'focus'
  | 'habit'
  | 'sport'
  | 'healing'
  | 'progress'
  | 'celebration'
  | 'default';

export interface BackgroundGradient {
  colors: readonly [ColorValue, ColorValue, ...ColorValue[]];
  start?: { x: number; y: number };
  end?: { x: number; y: number };
  isLiving?: boolean;
  animationType?: 'heartbeat' | 'wave' | 'wind' | 'breathing';
}

export interface AnimatedBackgroundGradient extends BackgroundGradient {
  animationProgress?: SharedValue<number>;
  previousColors?: readonly [ColorValue, ColorValue, ...ColorValue[]];
}

export interface BackgroundContextType {
  currentBackground: BackgroundType;
  currentGradient: AnimatedBackgroundGradient;
  setBackground: (type: BackgroundType) => void;
  setCustomGradient: (gradient: BackgroundGradient) => void;
  generateRandomGradient: () => void;
  isTransitioning: boolean;
}

// Raw color palettes before brightness filtering
const RAW_COLOR_PALETTES = {
  darkVibrant: [
    '#7C2D12',
    '#92400E',
    '#B45309',
    '#A16207',
    '#4D7C0F',
    '#166534',
    '#0F766E',
    '#0E7490',
    '#0369A1',
    '#1D4ED8',
    '#4338CA',
    '#6B21A8',
    '#A21CAF',
    '#BE185D',
  ],
  deepPurples: [
    '#1E1B4B',
    '#312E81',
    '#3730A3',
    '#4F46E5',
    '#5B21B6',
    '#7C3AED',
    '#8B5CF6',
    '#6D28D9',
  ],
  crimsonFire: [
    '#7F1D1D',
    '#991B1B',
    '#B91C1C',
    '#DC2626',
    '#EF4444',
    '#F97316',
    '#EA580C',
    '#C2410C',
  ],
  oceanDepths: [
    '#0C4A6E',
    '#075985',
    '#0369A1',
    '#0284C7',
    '#0891B2',
    '#0D9488',
    '#059669',
    '#047857',
  ],
  cosmicNight: [
    '#0F172A',
    '#1E293B',
    '#334155',
    '#475569',
    '#64748B',
    '#4C1D95',
    '#5B21B6',
    '#7C3AED',
  ],
  mysticForest: [
    '#14532D',
    '#166534',
    '#15803D',
    '#16A34A',
    '#065F46',
    '#047857',
    '#059669',
    '#10B981',
  ],
};

// Pre-calculated palettes - computed once at module load
const COLOR_PALETTES = (() => {
  const result = {} as Record<keyof typeof RAW_COLOR_PALETTES, string[]>;

  for (const [key, colors] of Object.entries(RAW_COLOR_PALETTES)) {
    const filteredColors = filterByBrightness(colors, 100);
    result[key as keyof typeof RAW_COLOR_PALETTES] =
      filteredColors.length >= 4
        ? filteredColors
        : filterByBrightness(colors, 120);
  }

  return result;
})();

const GRADIENT_DIRECTIONS = [
  { start: { x: 0, y: 0 }, end: { x: 0, y: 1 } },
  { start: { x: 0, y: 0 }, end: { x: 1, y: 0 } },
  { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } },
  { start: { x: 1, y: 0 }, end: { x: 0, y: 1 } },
  { start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } },
];

const BACKGROUND_PRESETS: Record<BackgroundType, BackgroundGradient> = {
  morning: {
    colors: ['#F16529', '#F89541'] as const,
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },
  sleep: {
    colors: ['#FF6B35', '#F16529'] as const,
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },
  focus: {
    colors: ['#D4A574', '#8B6F47'] as const,
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },
  habit: {
    colors: ['#059669', '#10B981'] as const,
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },
  sport: {
    colors: ['#FF6B35', '#F7931E'] as const,
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },
  healing: {
    colors: ['#A7C2A9', '#7A9E7E'] as const,
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },
  progress: {
    colors: ['#2563eb', '#1d4ed8'] as const,
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },
  celebration: {
    colors: ['#dc2626', '#ea580c'] as const,
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },
  default: {
    colors: ['#87CEEB', '#98D8E8'] as const,
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },
};

// Simple gradient generator - no complex memoization bullshit
const generateRandomGradient = (): BackgroundGradient => {
  const paletteNames = Object.keys(
    COLOR_PALETTES
  ) as (keyof typeof COLOR_PALETTES)[];
  const selectedPalette =
    COLOR_PALETTES[
      paletteNames[Math.floor(Math.random() * paletteNames.length)]!
    ];

  if (!selectedPalette || selectedPalette.length < 2) {
    return {
      colors: ['#1E1B4B', '#312E81'] as const,
      start: { x: 0, y: 0 },
      end: { x: 0, y: 1 },
    };
  }

  // Simple color selection - pick any 2 different colors
  const firstColor =
    selectedPalette[Math.floor(Math.random() * selectedPalette.length)]!;
  let secondColor =
    selectedPalette[Math.floor(Math.random() * selectedPalette.length)]!;
  while (secondColor === firstColor && selectedPalette.length > 1) {
    secondColor =
      selectedPalette[Math.floor(Math.random() * selectedPalette.length)]!;
  }

  const direction =
    GRADIENT_DIRECTIONS[
      Math.floor(Math.random() * GRADIENT_DIRECTIONS.length)
    ]!;
  const animationTypes = ['heartbeat', 'wave', 'wind', 'breathing'] as const;

  return {
    colors: createColorTuple([firstColor, secondColor]),
    start: direction.start,
    end: direction.end,
    isLiving: true,
    animationType:
      animationTypes[Math.floor(Math.random() * animationTypes.length)],
  };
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
    useState<AnimatedBackgroundGradient | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const animationProgress = useSharedValue(0);
  const currentColors = React.useRef<
    readonly [ColorValue, ColorValue, ...ColorValue[]]
  >(BACKGROUND_PRESETS[initialBackground].colors);

  // Simple animation function - no complex memoization
  const animateToGradient = (newGradient: BackgroundGradient) => {
    animationProgress.value = 0;
    setIsTransitioning(true);
    const previousColors = currentColors.current;

    const animatedGradient: AnimatedBackgroundGradient = {
      ...newGradient,
      animationProgress,
      previousColors,
    };

    setCustomGradient(animatedGradient);

    animationProgress.value = withTiming(1, { duration: 1000 }, finished => {
      'worklet';
      if (finished) {
        runOnJS(
          (colors: readonly [ColorValue, ColorValue, ...ColorValue[]]) => {
            currentColors.current = colors;
            setIsTransitioning(false);
            setCustomGradient({
              colors: newGradient.colors,
              start: newGradient.start,
              end: newGradient.end,
              isLiving: newGradient.isLiving,
              animationType: newGradient.animationType,
            });
          }
        )(newGradient.colors);
      }
    });
  };

  // Simple context value - no triple memoization madness
  const value: BackgroundContextType = {
    currentBackground,
    currentGradient: customGradient || BACKGROUND_PRESETS[currentBackground],
    isTransitioning,
    setBackground: (type: BackgroundType) => {
      setCurrentBackground(type);
      const randomGradient = generateRandomGradient();
      animateToGradient(randomGradient);
    },
    setCustomGradient: (gradient: BackgroundGradient) => {
      setCustomGradient(gradient);
      setCurrentBackground('default');
    },
    generateRandomGradient: () => {
      const randomGradient = generateRandomGradient();
      animateToGradient(randomGradient);
    },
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
  setSleepBackground: (setBackground: BackgroundContextType['setBackground']) =>
    setBackground('sleep'),
  setFocusBackground: (setBackground: BackgroundContextType['setBackground']) =>
    setBackground('focus'),
  setHabitBackground: (setBackground: BackgroundContextType['setBackground']) =>
    setBackground('habit'),
  setSportBackground: (setBackground: BackgroundContextType['setBackground']) =>
    setBackground('sport'),
  setProgressBackground: (
    setBackground: BackgroundContextType['setBackground']
  ) => setBackground('progress'),
  setCelebrationBackground: (
    setBackground: BackgroundContextType['setBackground']
  ) => setBackground('celebration'),
};

export default BackgroundContext;
