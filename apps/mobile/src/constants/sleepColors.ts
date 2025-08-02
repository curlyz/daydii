/**
 * Curated color palette for sleep visualizations
 * All colors are carefully selected to be calming, non-aggressive, and wellness-focused
 * No bright, violent, or stimulating colors (no reds, oranges, bright yellows)
 */

// Core peaceful color categories - BRIGHTNESS CONTROLLED (Max 40% luminance)
export const SLEEP_COLOR_PALETTE = {
  // Tranquil blues - for calm, trust, rest (DARK ONLY)
  tranquil: [
    '#0f172a', // Very deep slate
    '#1e293b', // Deep slate blue
    '#334155', // Softer slate  
    '#1e3a8a', // Deep blue
    '#1d4ed8', // Rich blue
    '#1e40af', // Ocean blue
    '#312e81', // Deep indigo
  ],

  // Peaceful greens - for growth, nature, harmony (DARK ONLY)
  peaceful: [
    '#064e3b', // Very dark emerald
    '#065f46', // Dark emerald
    '#047857', // Forest green
    '#059669', // Deep emerald
    '#166534', // Very dark green
    '#15803d', // Dark green
    '#134e4a', // Dark teal
  ],

  // Gentle purples - for spirituality, calm, wisdom (DARK ONLY)
  gentle: [
    '#3730a3', // Deep indigo
    '#4c1d95', // Dark purple
    '#5b21b6', // Rich purple
    '#6d28d9', // Medium purple (borderline)
    '#581c87', // Deep violet
    '#6b21a8', // Rich violet
    '#4a044e', // Very deep purple
  ],

  // Soft grays - for neutrality, balance, sophistication (DARK ONLY)
  neutral: [
    '#111827', // Very dark gray
    '#1f2937', // Dark gray
    '#374151', // Cool gray
    '#4b5563', // Warmer gray
    '#6b7280', // Medium gray (borderline)
    '#525252', // Neutral gray
    '#404040', // Darker neutral
  ],

  // Warm earth tones - for grounding, stability (DARK ONLY)
  earth: [
    '#292524', // Very dark stone
    '#44403c', // Darker stone
    '#57534e', // Dark stone
    '#78716c', // Stone (borderline)
    '#451a03', // Dark brown
    '#7c2d12', // Rust brown
    '#92400e', // Amber brown
  ],
} as const;

// Semantic color mappings for sleep data (BRIGHTNESS CONTROLLED)
export const SLEEP_SEMANTIC_COLORS = {
  // Success states - use dark peaceful greens only
  excellent: SLEEP_COLOR_PALETTE.peaceful[3], // #059669 (22.9% brightness)
  good: SLEEP_COLOR_PALETTE.peaceful[2],      // #047857 (Forest green)
  success: SLEEP_COLOR_PALETTE.peaceful[1],   // #065f46 (Dark emerald)

  // Neutral/improving states - use dark tranquil blues only
  moderate: SLEEP_COLOR_PALETTE.tranquil[3],  // #1e3a8a (Deep blue)
  improving: SLEEP_COLOR_PALETTE.tranquil[4], // #1d4ed8 (Rich blue)
  stable: SLEEP_COLOR_PALETTE.tranquil[2],    // #334155 (Softer slate)

  // Areas for improvement - use dark neutrals only
  needsWork: SLEEP_COLOR_PALETTE.neutral[3],  // #4b5563 (Warmer gray)
  challenging: SLEEP_COLOR_PALETTE.neutral[2], // #1f2937 (Dark gray)
  missed: SLEEP_COLOR_PALETTE.neutral[1],     // #111827 (Very dark gray)

  // Special states - use darkest variants
  spiritual: SLEEP_COLOR_PALETTE.gentle[2],   // #5b21b6 (Rich purple)
  grounding: SLEEP_COLOR_PALETTE.earth[1],    // #44403c (Darker stone)
} as const;

// Gradient combinations for visualizations
export const SLEEP_GRADIENTS = {
  // Success gradients
  achievement: [SLEEP_SEMANTIC_COLORS.excellent, SLEEP_SEMANTIC_COLORS.good],
  growth: [SLEEP_COLOR_PALETTE.peaceful[0], SLEEP_COLOR_PALETTE.peaceful[2]], // Very dark to forest green

  // Calm gradients - deep colors only
  peaceful: [SLEEP_COLOR_PALETTE.tranquil[0], SLEEP_COLOR_PALETTE.tranquil[1]], // Very deep slate to deep slate
  restful: [SLEEP_COLOR_PALETTE.gentle[0], SLEEP_COLOR_PALETTE.gentle[1]], // Deep indigo to dark purple

  // Improvement gradients - dark neutrals only
  gentle_improvement: [
    SLEEP_COLOR_PALETTE.neutral[0], // Very dark gray
    SLEEP_COLOR_PALETTE.tranquil[2], // Softer slate
  ],
  soothing: [SLEEP_COLOR_PALETTE.earth[0], SLEEP_COLOR_PALETTE.neutral[1]], // Very dark stone to dark gray
} as const;

/**
 * Randomly select a color with AUTOMATIC RGB ADJUSTMENT
 * Any color exceeding brightness threshold will have RGB values automatically reduced
 */
export const getRandomColor = (
  category: keyof typeof SLEEP_COLOR_PALETTE
): string => {
  return getRandomAutoAdjustedColor(category);
};

/**
 * Randomly select a gradient from available options
 */
export const getRandomGradient = (): [string, string] => {
  const gradientKeys = Object.keys(SLEEP_GRADIENTS) as Array<
    keyof typeof SLEEP_GRADIENTS
  >;
  const randomKey =
    gradientKeys[Math.floor(Math.random() * gradientKeys.length)];
  return SLEEP_GRADIENTS[randomKey];
};

/**
 * Get color based on sleep quality (1-5) using only calm colors
 */
export const getQualityColor = (quality: number): string => {
  if (quality >= 4.5) return SLEEP_SEMANTIC_COLORS.excellent;
  if (quality >= 3.5) return SLEEP_SEMANTIC_COLORS.good;
  if (quality >= 2.5) return SLEEP_SEMANTIC_COLORS.moderate;
  if (quality >= 1.5) return SLEEP_SEMANTIC_COLORS.needsWork;
  return SLEEP_SEMANTIC_COLORS.challenging;
};

/**
 * Get color for success/failure states without aggressive colors
 */
export const getSuccessColor = (success: boolean): string => {
  return success
    ? SLEEP_SEMANTIC_COLORS.success
    : SLEEP_SEMANTIC_COLORS.needsWork;
};

/**
 * Generate a harmonious color scheme for mandalas/patterns (BRIGHTNESS CONTROLLED)
 */
export const generateHarmoniousScheme = (): {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
} => {
  // Pick a random base category
  const categories = Object.keys(SLEEP_COLOR_PALETTE) as Array<
    keyof typeof SLEEP_COLOR_PALETTE
  >;
  const baseCategory =
    categories[Math.floor(Math.random() * categories.length)];

  return {
    primary: getRandomDarkColor(baseCategory),
    secondary: getRandomDarkColor('neutral'),
    accent: getRandomDarkColor('peaceful'),
    background: getRandomDarkColor('tranquil'),
  };
};

/**
 * Ensure no violent colors ever appear in the app
 */
export const FORBIDDEN_COLORS = [
  // No reds
  '#FF0000',
  '#DC2626',
  '#EF4444',
  '#F87171',
  '#FCA5A5',
  // No bright oranges
  '#FF6B35',
  '#F16529',
  '#EA580C',
  '#FB923C',
  '#FDBA74',
  // No bright yellows
  '#FFD700',
  '#FDE047',
  '#FACC15',
  '#EAB308',
  '#F59E0B',
  // No violent purples
  '#8B008B',
  '#FF00FF',
  '#DA70D6',
] as const;

// Validation function
export const isColorAllowed = (color: string): boolean => {
  return !FORBIDDEN_COLORS.includes(color as any);
};

/**
 * Runtime validation for gradients to ensure no aggressive colors slip through
 */
export const validateGradient = (gradient: string[]): boolean => {
  return gradient.every(color => isColorAllowed(color));
};

/**
 * Calculate perceived brightness of a color using the W3C relative luminance formula
 * Returns value between 0 (darkest) and 1 (brightest)
 */
export const calculateBrightness = (hexColor: string): number => {
  // Remove # if present
  const hex = hexColor.replace('#', '');
  
  // Parse RGB values
  const r = parseInt(hex.substr(0, 2), 16) / 255;
  const g = parseInt(hex.substr(2, 2), 16) / 255;
  const b = parseInt(hex.substr(4, 2), 16) / 255;
  
  // Apply gamma correction for sRGB
  const toLinear = (c: number) => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  
  const rLinear = toLinear(r);
  const gLinear = toLinear(g);
  const bLinear = toLinear(b);
  
  // W3C relative luminance formula (accounts for human eye sensitivity)
  return 0.2126 * rLinear + 0.7152 * gLinear + 0.0722 * bLinear;
};

/**
 * Check if a color is too bright for wellness/sleep apps
 * Brightness threshold: 0.4 (40% brightness max for calm colors)
 */
export const isBrightnessSafe = (hexColor: string): boolean => {
  const brightness = calculateBrightness(hexColor);
  const MAX_BRIGHTNESS = 0.4; // 40% max brightness for wellness apps
  return brightness <= MAX_BRIGHTNESS;
};

/**
 * Filter colors by brightness to ensure they're calming and dark enough
 */
export const filterByBrightness = (colors: readonly string[]): string[] => {
  return colors.filter(color => isBrightnessSafe(color));
};

/**
 * Get a random color from palette category that passes brightness check
 */
export const getRandomDarkColor = (category: keyof typeof SLEEP_COLOR_PALETTE): string => {
  const colors = SLEEP_COLOR_PALETTE[category];
  const darkColors = filterByBrightness(colors);
  
  if (darkColors.length === 0) {
    // Fallback to darkest neutral if no colors pass brightness test
    return SLEEP_COLOR_PALETTE.neutral[0]; // #374151
  }
  
  return darkColors[Math.floor(Math.random() * darkColors.length)];
};

/**
 * AUTOMATIC RGB RECALCULATION - Get any color and auto-darken if too bright
 * This function ensures ANY input color will be automatically darkened to meet brightness limits
 */
export const getRandomAutoAdjustedColor = (category: keyof typeof SLEEP_COLOR_PALETTE): string => {
  const colors = SLEEP_COLOR_PALETTE[category];
  const randomColor = colors[Math.floor(Math.random() * colors.length)];
  
  // Automatically adjust RGB values if color exceeds brightness threshold
  return enforceBrightnessLimit(randomColor);
};

/**
 * SAFE COLOR GENERATOR - Takes any hex color and ensures it meets brightness standards
 */
export const makeSafeColor = (hexColor: string): string => {
  // First check if it's a forbidden aggressive color
  if (!isColorAllowed(hexColor)) {
    console.warn(`⚠️  Aggressive color ${hexColor} replaced with safe neutral`);
    return SLEEP_COLOR_PALETTE.neutral[0]; // Use darkest neutral as replacement
  }
  
  // Then automatically adjust brightness if needed
  return enforceBrightnessLimit(hexColor);
};

/**
 * Automatically reduce RGB values to meet brightness threshold
 * If color exceeds maxBrightness, all RGB values are proportionally reduced
 */
export const enforceBrightnessLimit = (hexColor: string, maxBrightness: number = 0.4): string => {
  const currentBrightness = calculateBrightness(hexColor);
  
  // If color is already dark enough, return as-is
  if (currentBrightness <= maxBrightness) {
    return hexColor;
  }
  
  // Calculate reduction factor needed to meet brightness limit
  const reductionFactor = Math.sqrt(maxBrightness / currentBrightness);
  
  const hex = hexColor.replace('#', '');
  const r = Math.floor(parseInt(hex.substr(0, 2), 16) * reductionFactor);
  const g = Math.floor(parseInt(hex.substr(2, 2), 16) * reductionFactor);
  const b = Math.floor(parseInt(hex.substr(4, 2), 16) * reductionFactor);
  
  const newColor = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  
  // Verify the new color meets the brightness requirement
  const newBrightness = calculateBrightness(newColor);
  
  if (__DEV__) {
    console.log(`🔧 Auto-darkened: ${hexColor} (${(currentBrightness * 100).toFixed(1)}%) → ${newColor} (${(newBrightness * 100).toFixed(1)}%)`);
  }
  
  return newColor;
};

/**
 * Create darker versions of existing colors by reducing brightness (LEGACY)
 * @deprecated Use enforceBrightnessLimit for automatic brightness control
 */
export const darkenColor = (hexColor: string, factor: number = 0.7): string => {
  console.warn('⚠️  darkenColor is deprecated, use enforceBrightnessLimit for automatic brightness control');
  return enforceBrightnessLimit(hexColor);
};

/**
 * Development helper: Validate all colors for brightness and aggression
 */
export const validateAppColors = () => {
  if (__DEV__) {
    let brightColorCount = 0;
    let totalColorCount = 0;
    
    console.log('🎨 Sleep Color Validation');
    console.log('=========================');
    
    // Check brightness of all colors in our palette
    Object.entries(SLEEP_COLOR_PALETTE).forEach(([category, colors]) => {
      console.log(`\n📂 ${category.toUpperCase()} category:`);
      colors.forEach((color, index) => {
        const brightness = calculateBrightness(color);
        const percentage = (brightness * 100).toFixed(1);
        const safe = brightness <= 0.4 ? '✅' : '❌';
        
        if (brightness > 0.4) brightColorCount++;
        totalColorCount++;
        
        console.log(`  [${index}] ${color}: ${percentage}% ${safe}`);
      });
    });
    
    console.log(`\n📊 SUMMARY:`);
    console.log(`✅ Safe colors: ${totalColorCount - brightColorCount}/${totalColorCount}`);
    console.log(`❌ Too bright: ${brightColorCount}/${totalColorCount}`);
    
    if (brightColorCount === 0) {
      console.log('🎉 ALL COLORS PASS BRIGHTNESS TEST (≤40%)');
    } else {
      console.warn(`⚠️  ${brightColorCount} colors exceed 40% brightness threshold`);
    }
  }
};
