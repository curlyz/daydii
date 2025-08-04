import * as React from 'react';
import { logger } from '@/services/logger';
import {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
  useMemo,
  useRef,
} from 'react';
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
  // Ensure we have at least 2 colors by duplicating if needed
  const safeColors =
    colors.length >= 2 ? colors : [...colors, ...colors].slice(0, 2);

  // Type assertion with runtime guarantee
  if (safeColors.length < 2) {
    // Fallback to default colors if still insufficient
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

// Calculate perceived brightness using luminance formula
// Uses the standard luminance formula: 0.299*R + 0.587*G + 0.114*B
const calculateBrightness = (hex: string): number => {
  const rgb = hexToRgb(hex);
  if (!rgb) {
    return 0;
  }

  return 0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b;
};

// Filter colors by brightness threshold (0-255, lower = darker)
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
  isLiving?: boolean; // Enable continuous organic animation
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
    '#7C2D12', // dark red
    '#92400E', // dark orange
    '#B45309', // dark amber
    '#A16207', // dark yellow
    '#4D7C0F', // dark lime
    '#166534', // dark green
    '#0F766E', // dark teal
    '#0E7490', // dark cyan
    '#0369A1', // dark sky
    '#1D4ED8', // dark blue
    '#4338CA', // dark indigo
    '#6B21A8', // dark purple
    '#A21CAF', // dark fuchsia
    '#BE185D', // dark pink
  ],
  deepPurples: [
    '#1E1B4B', // deep navy
    '#312E81', // deep indigo
    '#3730A3', // rich purple
    '#4F46E5', // vibrant indigo
    '#5B21B6', // deep violet
    '#7C3AED', // bright purple
    '#8B5CF6', // light purple
    '#6D28D9', // royal purple
  ],
  crimsonFire: [
    '#7F1D1D', // dark red
    '#991B1B', // deeper red
    '#B91C1C', // rich red
    '#DC2626', // vibrant red
    '#EF4444', // bright red
    '#F97316', // red-orange
    '#EA580C', // deep orange
    '#C2410C', // burnt orange
  ],
  oceanDepths: [
    '#0C4A6E', // deep blue
    '#075985', // ocean blue
    '#0369A1', // sky blue
    '#0284C7', // bright blue
    '#0891B2', // cyan blue
    '#0D9488', // teal
    '#059669', // emerald
    '#047857', // dark emerald
  ],
  cosmicNight: [
    '#0F172A', // slate 900
    '#1E293B', // slate 800
    '#334155', // slate 700
    '#475569', // slate 600
    '#64748B', // slate 500
    '#4C1D95', // violet 800
    '#5B21B6', // violet 700
    '#7C3AED', // violet 600
  ],
  mysticForest: [
    '#14532D', // green 900
    '#166534', // green 800
    '#15803D', // green 700
    '#16A34A', // green 600
    '#065F46', // emerald 800
    '#047857', // emerald 700
    '#059669', // emerald 600
    '#10B981', // emerald 500
  ],
};

// Maximum brightness threshold (0-255, where 255 is pure white)
// 100 = very dark, 120 = dark, 140 = medium-dark
const MAX_BRIGHTNESS_THRESHOLD = 100;

// PERFORMANCE OPTIMIZATION: Pre-calculate COLOR_PALETTES at module load time
// This prevents expensive filtering calculations on every component render
const createFilteredPalettes = () => {
  const result = {} as Record<keyof typeof RAW_COLOR_PALETTES, string[]>;

  for (const [key, colors] of Object.entries(RAW_COLOR_PALETTES)) {
    const filteredColors = filterByBrightness(colors, MAX_BRIGHTNESS_THRESHOLD);

    // Ensure we have at least 4 colors per palette for gradient variety
    if (filteredColors.length < 4) {
      logger.warn('Palette has too few colors after brightness filtering', {
        palette: key,
        colorCount: filteredColors.length,
      });
      // If too few colors after filtering, use a slightly higher threshold for this palette
      result[key as keyof typeof RAW_COLOR_PALETTES] = filterByBrightness(
        colors,
        MAX_BRIGHTNESS_THRESHOLD + 20
      );
    } else {
      result[key as keyof typeof RAW_COLOR_PALETTES] = filteredColors;
    }
  }

  return result;
};

// Pre-calculated palettes - computed once at module load
const COLOR_PALETTES = createFilteredPalettes();

const GRADIENT_DIRECTIONS = [
  { start: { x: 0, y: 0 }, end: { x: 0, y: 1 } }, // top to bottom
  { start: { x: 0, y: 0 }, end: { x: 1, y: 0 } }, // left to right
  { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } }, // top-left to bottom-right
  { start: { x: 1, y: 0 }, end: { x: 0, y: 1 } }, // top-right to bottom-left
  { start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } }, // center top to bottom
];

const BACKGROUND_PRESETS: Record<BackgroundType, BackgroundGradient> = {
  // Morning sunrise - warm oranges (2 colors only)
  morning: {
    colors: ['#F16529', '#F89541'] as const,
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },

  // Sleep - calming evening colors (2 colors only)
  sleep: {
    colors: ['#FF6B35', '#F16529'] as const,
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },

  // Focus - warm lofi colors (dusty rose to soft brown)
  focus: {
    colors: ['#D4A574', '#8B6F47'] as const,
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },

  // Habit - growth greens (2 colors only)
  habit: {
    colors: ['#059669', '#10B981'] as const,
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },

  // Sport - energetic orange (2 colors only)
  sport: {
    colors: ['#FF6B35', '#F7931E'] as const,
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },

  // Healing - soothing and therapeutic colors (2 colors only)
  healing: {
    colors: ['#A7C2A9', '#7A9E7E'] as const,
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },

  // Progress - motivational blues (2 colors only)
  progress: {
    colors: ['#2563eb', '#1d4ed8'] as const,
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },

  // Celebration - vibrant celebration colors (2 colors only)
  celebration: {
    colors: ['#dc2626', '#ea580c'] as const,
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
  },

  // Default - gentle morning theme (2 colors only)
  default: {
    colors: ['#87CEEB', '#98D8E8'] as const,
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
  const [currentBackground, setCurrentBackground] = useState<BackgroundType>(
    initialBackground as BackgroundType
  );
  const [customGradient, setCustomGradient] =
    useState<AnimatedBackgroundGradient | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const lastUsedColors = useRef<Set<string>>(new Set());
  const animationProgress = useSharedValue(0);
  const currentColors = useRef<
    readonly [ColorValue, ColorValue, ...ColorValue[]]
  >(BACKGROUND_PRESETS[initialBackground].colors);

  // PERFORMANCE OPTIMIZATION: Stable reference to gradient generation function
  // Pre-calculate palette names to avoid repeated Object.keys() calls
  const paletteNames = useMemo(
    () => Object.keys(COLOR_PALETTES) as (keyof typeof COLOR_PALETTES)[],
    []
  );

  // Generate random gradient with smart color selection and brightness validation
  const generateRandomGradient = useCallback((): BackgroundGradient => {
    // Select random palette (using pre-calculated names)
    const paletteIndex = Math.floor(Math.random() * paletteNames.length);
    const selectedPaletteName = paletteNames[paletteIndex];
    if (!selectedPaletteName) {
      logger.warn('No palette found, using fallback colors');
      const fallbackColors = ['#1E1B4B', '#312E81', '#0F172A', '#1E293B'];
      return {
        colors: createColorTuple(fallbackColors.slice(0, 3)),
        start: { x: 0, y: 0 },
        end: { x: 0, y: 1 },
      };
    }
    const randomPalette = COLOR_PALETTES[selectedPaletteName];

    // Ensure palette has enough colors (fallback to darkest colors if empty)
    if (randomPalette.length === 0) {
      logger.warn(
        'Selected palette is empty after brightness filtering, using fallback colors'
      );
      const fallbackColors = ['#1E1B4B', '#312E81', '#0F172A', '#1E293B'];
      return {
        colors: createColorTuple(fallbackColors.slice(0, 3)),
        start: { x: 0, y: 0 },
        end: { x: 0, y: 1 },
      };
    }

    // Avoid recently used colors
    const availableColors = randomPalette.filter(
      (color: string) => !lastUsedColors.current.has(color)
    );
    const colorsToUse =
      availableColors.length >= 3 ? availableColors : randomPalette;

    // Always select exactly 2 colors for gradient
    const selectedColors: string[] = [];

    // Pick first color randomly
    const firstIndex = Math.floor(Math.random() * colorsToUse.length);
    const firstColor = colorsToUse[firstIndex];
    if (firstColor) {
      selectedColors.push(firstColor);

      // Pick second color from nearby indices for harmony
      const nearbyIndices: number[] = [];
      const range = 2; // Look within 2 positions for similar colors

      for (let i = -range; i <= range; i++) {
        const nearbyIndex = firstIndex + i;
        if (
          nearbyIndex >= 0 &&
          nearbyIndex < colorsToUse.length &&
          nearbyIndex !== firstIndex
        ) {
          nearbyIndices.push(nearbyIndex);
        }
      }

      // If we have nearby colors, pick one; otherwise pick any other color
      let secondIndex: number;
      if (nearbyIndices.length > 0) {
        secondIndex =
          nearbyIndices[Math.floor(Math.random() * nearbyIndices.length)]!;
      } else {
        // Fallback: pick any color except the first one
        do {
          secondIndex = Math.floor(Math.random() * colorsToUse.length);
        } while (secondIndex === firstIndex);
      }

      const secondColor = colorsToUse[secondIndex];
      if (secondColor) {
        selectedColors.push(secondColor);
      }
    }

    // Ensure we have exactly 2 colors, fallback if needed
    let finalColors = selectedColors;
    if (finalColors.length < 2) {
      // Fallback: use first two colors from palette
      finalColors = colorsToUse.slice(0, 2);
    } else if (finalColors.length > 2) {
      // Trim to exactly 2 colors
      finalColors = finalColors.slice(0, 2);
    }

    // Update last used colors (keep only last 5)
    finalColors.forEach(color => lastUsedColors.current.add(color));
    if (lastUsedColors.current.size > 5) {
      const colorsArray = Array.from(lastUsedColors.current);
      lastUsedColors.current = new Set(colorsArray.slice(-5));
    }

    // Select random gradient direction
    const directionIndex = Math.floor(
      Math.random() * GRADIENT_DIRECTIONS.length
    );
    const direction = GRADIENT_DIRECTIONS[directionIndex];
    if (!direction) {
      // Fallback to default direction
      return {
        colors: finalColors as unknown as readonly [
          ColorValue,
          ColorValue,
          ...ColorValue[],
        ],
        start: { x: 0, y: 0 },
        end: { x: 0, y: 1 },
        isLiving: true,
        animationType: 'heartbeat',
      };
    }

    // Random animation type for organic feeling
    const animationTypes: NonNullable<BackgroundGradient['animationType']>[] = [
      'heartbeat',
      'wave',
      'wind',
      'breathing',
    ];
    const animationTypeIndex = Math.floor(
      Math.random() * animationTypes.length
    );
    const randomAnimationType =
      animationTypes[animationTypeIndex] || 'heartbeat';

    return {
      colors: createColorTuple(finalColors),
      start: direction.start,
      end: direction.end,
      isLiving: true,
      animationType: randomAnimationType,
    };
  }, [paletteNames]);

  // Optimize animation with react-native-reanimated
  const animateToGradient = useCallback(
    (newGradient: BackgroundGradient) => {
      // Cancel any existing animation
      animationProgress.value = 0;

      setIsTransitioning(true);
      const previousColors = currentColors.current;

      // Set up animated gradient with transition data
      const animatedGradient: AnimatedBackgroundGradient = {
        ...newGradient,
        animationProgress,
        previousColors,
      };

      setCustomGradient(animatedGradient);

      // Animate transition with react-native-reanimated
      animationProgress.value = withTiming(
        1,
        {
          duration: 1000, // 1 second for smooth performance
        },
        finished => {
          'worklet';
          if (finished) {
            // Update current colors and clean up on JS thread
            runOnJS(
              (colors: readonly [ColorValue, ColorValue, ...ColorValue[]]) => {
                currentColors.current = colors;
                setIsTransitioning(false);

                // Clean up animation data
                const cleanedGradient: AnimatedBackgroundGradient = {
                  colors: newGradient.colors,
                  start: newGradient.start,
                  end: newGradient.end,
                  isLiving: newGradient.isLiving,
                  animationType: newGradient.animationType,
                };
                // Explicitly remove optional properties for exactOptionalPropertyTypes compatibility
                delete (cleanedGradient as Partial<AnimatedBackgroundGradient>)
                  .animationProgress;
                delete (cleanedGradient as Partial<AnimatedBackgroundGradient>)
                  .previousColors;
                setCustomGradient(cleanedGradient);
              }
            )(newGradient.colors);
          }
        }
      );
    },
    [animationProgress]
  );

  // PERFORMANCE OPTIMIZATION: Stable function references with proper memoization
  const contextActions = useMemo(
    () => ({
      setBackground: (type: BackgroundType) => {
        setCurrentBackground(type);
        // Generate random gradient with smooth transition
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
    }),
    [generateRandomGradient, animateToGradient]
  );

  // PERFORMANCE OPTIMIZATION: Separate state from actions to minimize re-renders
  const contextState = useMemo(
    () => ({
      currentBackground,
      currentGradient: customGradient || BACKGROUND_PRESETS[currentBackground],
      isTransitioning,
    }),
    [currentBackground, customGradient, isTransitioning]
  );

  // Combine state and actions with stable references
  const value: BackgroundContextType = useMemo(
    () => ({
      ...contextState,
      ...contextActions,
    }),
    [contextState, contextActions]
  );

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

// Simple hook for accessing background context
// Color changes are now handled by TabNavigator on tab press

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
