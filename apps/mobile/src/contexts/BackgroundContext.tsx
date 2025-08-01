import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
  useRef,
  useEffect,
} from 'react';
import { Animated } from 'react-native';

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

export interface AnimatedBackgroundGradient extends BackgroundGradient {
  animationProgress?: Animated.Value;
  previousColors?: string[];
}

export interface BackgroundContextType {
  currentBackground: BackgroundType;
  currentGradient: AnimatedBackgroundGradient;
  setBackground: (type: BackgroundType) => void;
  setCustomGradient: (gradient: BackgroundGradient) => void;
  generateRandomGradient: () => void;
  isTransitioning: boolean;
}

// Comprehensive color palette for random generation
const COLOR_PALETTES = {
  warm: [
    '#FF6B35', '#F16529', '#F89541', '#FFE4B5', '#FF8C42', 
    '#DC2626', '#EA580C', '#F97316', '#FB923C', '#FED7AA'
  ],
  cool: [
    '#2563EB', '#1D4ED8', '#1E40AF', '#3B82F6', '#60A5FA',
    '#059669', '#0891B2', '#10B981', '#34D399', '#6EE7B7'
  ],
  vibrant: [
    '#7C3AED', '#2563EB', '#4F46E5', '#8B5CF6', '#A78BFA',
    '#EC4899', '#F472B6', '#F97316', '#06B6D4', '#0EA5E9'
  ],
  sunset: [
    '#F59E0B', '#F97316', '#EF4444', '#EC4899', '#8B5CF6',
    '#FB7185', '#FBBF24', '#FCD34D', '#FDE047', '#FACC15'
  ],
  nature: [
    '#059669', '#0D9488', '#0891B2', '#0284C7', '#2563EB',
    '#65A30D', '#84CC16', '#A3E635', '#16A34A', '#22C55E'
  ],
  cosmic: [
    '#1E1B4B', '#312E81', '#3730A3', '#4338CA', '#4F46E5',
    '#5B21B6', '#7C2D12', '#92400E', '#B45309', '#D97706'
  ]
};

const GRADIENT_DIRECTIONS = [
  { start: { x: 0, y: 0 }, end: { x: 0, y: 1 } }, // top to bottom
  { start: { x: 0, y: 0 }, end: { x: 1, y: 0 } }, // left to right
  { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } }, // top-left to bottom-right
  { start: { x: 1, y: 0 }, end: { x: 0, y: 1 } }, // top-right to bottom-left
  { start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } }, // center top to bottom
];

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
    useState<AnimatedBackgroundGradient | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const lastUsedColors = useRef<Set<string>>(new Set());
  const animationProgress = useRef(new Animated.Value(0));
  const currentColors = useRef<string[]>(BACKGROUND_PRESETS[initialBackground].colors);

  // Generate random gradient with smart color selection
  const generateRandomGradient = useCallback((): BackgroundGradient => {
    // Select random palette
    const paletteNames = Object.keys(COLOR_PALETTES) as (keyof typeof COLOR_PALETTES)[];
    const randomPalette = COLOR_PALETTES[paletteNames[Math.floor(Math.random() * paletteNames.length)]];
    
    // Avoid recently used colors
    const availableColors = randomPalette.filter(color => !lastUsedColors.current.has(color));
    const colorsToUse = availableColors.length >= 3 ? availableColors : randomPalette;
    
    // Select 2-4 colors for gradient
    const colorCount = Math.floor(Math.random() * 3) + 2; // 2-4 colors
    const selectedColors: string[] = [];
    const usedIndices = new Set<number>();
    
    for (let i = 0; i < colorCount; i++) {
      let randomIndex;
      do {
        randomIndex = Math.floor(Math.random() * colorsToUse.length);
      } while (usedIndices.has(randomIndex));
      
      usedIndices.add(randomIndex);
      selectedColors.push(colorsToUse[randomIndex]);
    }
    
    // Update last used colors (keep only last 5)
    selectedColors.forEach(color => lastUsedColors.current.add(color));
    if (lastUsedColors.current.size > 5) {
      const colorsArray = Array.from(lastUsedColors.current);
      lastUsedColors.current = new Set(colorsArray.slice(-5));
    }
    
    // Select random gradient direction
    const direction = GRADIENT_DIRECTIONS[Math.floor(Math.random() * GRADIENT_DIRECTIONS.length)];
    
    return {
      colors: selectedColors,
      start: direction.start,
      end: direction.end,
    };
  }, []);

  // Animate between two color arrays
  const animateToGradient = useCallback((newGradient: BackgroundGradient) => {
    if (isTransitioning) return; // Prevent overlapping animations
    
    setIsTransitioning(true);
    const previousColors = currentColors.current;
    
    // Reset animation
    animationProgress.current.setValue(0);
    
    // Set up animated gradient with transition data
    const animatedGradient: AnimatedBackgroundGradient = {
      ...newGradient,
      animationProgress: animationProgress.current,
      previousColors,
    };
    
    setCustomGradient(animatedGradient);
    
    // Animate transition
    Animated.timing(animationProgress.current, {
      toValue: 1,
      duration: 1500, // 1.5 second smooth transition
      useNativeDriver: false, // Color animations need JS thread
    }).start(() => {
      // Update current colors and clean up
      currentColors.current = newGradient.colors;
      setIsTransitioning(false);
      
      // Clean up animation data
      setCustomGradient({
        ...newGradient,
        animationProgress: undefined,
        previousColors: undefined,
      });
    });
  }, [isTransitioning]);

  const setBackground = useCallback((type: BackgroundType) => {
    setCurrentBackground(type);
    // Generate random gradient with smooth transition
    const randomGradient = generateRandomGradient();
    animateToGradient(randomGradient);
  }, [generateRandomGradient, animateToGradient]);

  const setCustomGradientCallback = useCallback(
    (gradient: BackgroundGradient) => {
      setCustomGradient(gradient);
      setCurrentBackground('default');
    },
    []
  );

  const generateRandomGradientCallback = useCallback(() => {
    const randomGradient = generateRandomGradient();
    animateToGradient(randomGradient);
  }, [generateRandomGradient, animateToGradient]);

  const currentGradient =
    customGradient || BACKGROUND_PRESETS[currentBackground];

  const value: BackgroundContextType = {
    currentBackground,
    currentGradient,
    setBackground,
    setCustomGradient: setCustomGradientCallback,
    generateRandomGradient: generateRandomGradientCallback,
    isTransitioning,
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
