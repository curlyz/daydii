/**
 * Curated color palette for sleep visualizations
 * All colors are carefully selected to be calming, non-aggressive, and wellness-focused
 * No bright, violent, or stimulating colors (no reds, oranges, bright yellows)
 */

import { logger } from '@/services/logger';

// Development mode check for debugging - use __DEV__ directly where needed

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
  good: SLEEP_COLOR_PALETTE.peaceful[2], // #047857 (Forest green)
  success: SLEEP_COLOR_PALETTE.peaceful[1], // #065f46 (Dark emerald)

  // Neutral/improving states - use dark tranquil blues only
  moderate: SLEEP_COLOR_PALETTE.tranquil[3], // #1e3a8a (Deep blue)
  improving: SLEEP_COLOR_PALETTE.tranquil[4], // #1d4ed8 (Rich blue)
  stable: SLEEP_COLOR_PALETTE.tranquil[2], // #334155 (Softer slate)

  // Areas for improvement - use dark neutrals only
  needsWork: SLEEP_COLOR_PALETTE.neutral[3], // #4b5563 (Warmer gray)
  challenging: SLEEP_COLOR_PALETTE.neutral[2], // #1f2937 (Dark gray)
  missed: SLEEP_COLOR_PALETTE.neutral[1], // #111827 (Very dark gray)

  // Special states - use darkest variants
  spiritual: SLEEP_COLOR_PALETTE.gentle[2], // #5b21b6 (Rich purple)
  grounding: SLEEP_COLOR_PALETTE.earth[1], // #44403c (Darker stone)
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
 * Color transition state - tracks last used color for smooth progressions
 */
let lastUsedColor: string | null = null;
let colorTransitionHistory: string[] = [];

/**
 * Current background colors for complementary calculation
 */
let currentBackgroundColors: string[] = [];

/**
 * Update background colors for complementary palette calculation
 */
export const updateBackgroundColors = (colors: string[]): void => {
  currentBackgroundColors = colors.map(color =>
    typeof color === 'string' ? color : String(color)
  );

  if (__DEV__) {
    logger.debug('Background colors updated', {
      colors: currentBackgroundColors,
    });
  }
};

/**
 * Calculate complementary color (180° hue shift)
 */
export const getComplementaryColor = (hexColor: string): string => {
  const hsl = hexToHSL(hexColor);
  const complementaryHue = (hsl.h + 180) % 360;

  return hslToHex(complementaryHue, hsl.s, hsl.l);
};

/**
 * Calculate analogous colors (30° hue shifts)
 */
export const getAnalogousColors = (hexColor: string): [string, string] => {
  const hsl = hexToHSL(hexColor);
  const analogous1 = (hsl.h + 30) % 360;
  const analogous2 = (hsl.h - 30 + 360) % 360;

  return [
    hslToHex(analogous1, hsl.s, hsl.l),
    hslToHex(analogous2, hsl.s, hsl.l),
  ];
};

/**
 * Calculate triadic colors (120° hue shifts)
 */
export const getTriadicColors = (hexColor: string): [string, string] => {
  const hsl = hexToHSL(hexColor);
  const triadic1 = (hsl.h + 120) % 360;
  const triadic2 = (hsl.h + 240) % 360;

  return [hslToHex(triadic1, hsl.s, hsl.l), hslToHex(triadic2, hsl.s, hsl.l)];
};

/**
 * Convert HSL back to hex color
 */
export const hslToHex = (h: number, s: number, l: number): string => {
  const hDecimal = h / 360;
  const sDecimal = s / 100;
  const lDecimal = l / 100;

  const c = (1 - Math.abs(2 * lDecimal - 1)) * sDecimal;
  const x = c * (1 - Math.abs(((hDecimal * 6) % 2) - 1));
  const m = lDecimal - c / 2;

  let r = 0,
    g = 0,
    b = 0;

  if (0 <= hDecimal && hDecimal < 1 / 6) {
    r = c;
    g = x;
    b = 0;
  } else if (1 / 6 <= hDecimal && hDecimal < 2 / 6) {
    r = x;
    g = c;
    b = 0;
  } else if (2 / 6 <= hDecimal && hDecimal < 3 / 6) {
    r = 0;
    g = c;
    b = x;
  } else if (3 / 6 <= hDecimal && hDecimal < 4 / 6) {
    r = 0;
    g = x;
    b = c;
  } else if (4 / 6 <= hDecimal && hDecimal < 5 / 6) {
    r = x;
    g = 0;
    b = c;
  } else if (5 / 6 <= hDecimal && hDecimal < 1) {
    r = c;
    g = 0;
    b = x;
  }

  r = Math.round((r + m) * 255);
  g = Math.round((g + m) * 255);
  b = Math.round((b + m) * 255);

  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
};

/**
 * Generate a palette based on background complementary colors
 */
export const generateComplementaryPalette = (): string[] => {
  if (currentBackgroundColors.length === 0) {
    // Fallback to default palette if no background set
    return Object.values(SLEEP_COLOR_PALETTE).flat();
  }

  const palette: string[] = [];

  currentBackgroundColors.forEach(bgColor => {
    // Ensure bgColor is a string
    const colorString = typeof bgColor === 'string' ? bgColor : String(bgColor);

    // Get complementary color for good contrast
    const complementary = getComplementaryColor(colorString);

    // Get analogous colors for harmony
    const [analogous1, analogous2] = getAnalogousColors(colorString);

    // Get triadic colors for variety
    const [triadic1, triadic2] = getTriadicColors(colorString);

    // Add all calculated colors
    palette.push(complementary, analogous1, analogous2, triadic1, triadic2);
  });

  // Ensure brightness compliance for all generated colors
  const brightnessSafePalette = palette.map(color =>
    enforceBrightnessLimit(color)
  );

  // Remove duplicates
  const uniquePalette = [...new Set(brightnessSafePalette)];

  if (__DEV__) {
    logger.debug('Generated complementary palette', {
      colorCount: uniquePalette.length,
      colors: uniquePalette,
    });
  }

  return uniquePalette;
};

/**
 * Convert hex color to HSL values for harmony analysis
 */
export const hexToHSL = (hex: string): { h: number; s: number; l: number } => {
  const r = parseInt(hex.substr(1, 2), 16) / 255;
  const g = parseInt(hex.substr(3, 2), 16) / 255;
  const b = parseInt(hex.substr(5, 2), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const diff = max - min;
  const sum = max + min;

  const l = sum / 2;
  let s = 0;
  let h = 0;

  if (diff !== 0) {
    s = l > 0.5 ? diff / (2 - sum) : diff / sum;

    switch (max) {
      case r:
        h = (g - b) / diff + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / diff + 2;
        break;
      case b:
        h = (r - g) / diff + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
};

/**
 * Calculate color distance in HSL space for harmony analysis
 */
export const calculateColorDistance = (
  color1: string,
  color2: string
): number => {
  const hsl1 = hexToHSL(color1);
  const hsl2 = hexToHSL(color2);

  // Hue distance (circular, 0-180 degrees max)
  const hueDiff = Math.min(
    Math.abs(hsl1.h - hsl2.h),
    360 - Math.abs(hsl1.h - hsl2.h)
  );

  // Saturation and lightness differences
  const satDiff = Math.abs(hsl1.s - hsl2.s);
  const lightDiff = Math.abs(hsl1.l - hsl2.l);

  // Weighted distance (hue matters most for harmony)
  return hueDiff * 0.6 + satDiff * 0.2 + lightDiff * 0.2;
};

/**
 * Find harmonious colors within acceptable distance range
 */
export const getHarmoniousColors = (
  baseColor: string,
  candidateColors: readonly string[],
  maxDistance = 40
): string[] => {
  return candidateColors.filter(color => {
    const distance = calculateColorDistance(baseColor, color);
    return distance <= maxDistance && distance > 5; // Not too close, not too far
  });
};

/**
 * Get next color with smooth transition from previous selection
 * Now uses complementary palette based on current background
 */
export const getNextHarmoniousColor = (
  category?: keyof typeof SLEEP_COLOR_PALETTE
): string => {
  // Get all available colors - prefer complementary palette if background is set
  let availableColors: string[] = [];

  if (currentBackgroundColors.length > 0) {
    // Use complementary palette based on background
    availableColors = generateComplementaryPalette();
  } else if (category) {
    // Use specified category from static palette
    availableColors = [...SLEEP_COLOR_PALETTE[category]];
  } else {
    // Fallback to all static categories
    availableColors = Object.values(SLEEP_COLOR_PALETTE).flat();
  }

  // If no previous color, start with a random safe color
  if (!lastUsedColor) {
    const randomColor =
      availableColors[Math.floor(Math.random() * availableColors.length)];
    lastUsedColor = enforceBrightnessLimit(randomColor);
    colorTransitionHistory = [lastUsedColor];
    return lastUsedColor;
  }

  // Find harmonious colors near the last used color
  const harmoniousColors = getHarmoniousColors(lastUsedColor, availableColors);

  // Remove recently used colors to prevent immediate repetition
  const recentColors = colorTransitionHistory.slice(-3);
  const freshHarmoniousColors = harmoniousColors.filter(
    color => !recentColors.includes(color)
  );

  let nextColor: string;

  if (freshHarmoniousColors.length > 0) {
    // Select from harmonious colors
    nextColor =
      freshHarmoniousColors[
        Math.floor(Math.random() * freshHarmoniousColors.length)
      ];
  } else if (harmoniousColors.length > 0) {
    // Fallback to any harmonious color
    nextColor =
      harmoniousColors[Math.floor(Math.random() * harmoniousColors.length)];
  } else {
    // Last resort: pick a nearby hue manually
    nextColor = findNearbyHueColor(lastUsedColor, availableColors);
  }

  // Ensure brightness compliance
  nextColor = enforceBrightnessLimit(nextColor);

  // Update transition state
  lastUsedColor = nextColor;
  colorTransitionHistory.push(nextColor);

  // Keep history manageable
  if (colorTransitionHistory.length > 10) {
    colorTransitionHistory = colorTransitionHistory.slice(-5);
  }

  if (__DEV__) {
    const distance = calculateColorDistance(
      colorTransitionHistory[colorTransitionHistory.length - 2] || nextColor,
      nextColor
    );
    const source =
      currentBackgroundColors.length > 0 ? 'complementary' : 'static';
    logger.debug('Color transition', {
      source,
      from: colorTransitionHistory[colorTransitionHistory.length - 2],
      to: nextColor,
      distance: distance.toFixed(1),
    });
  }

  return nextColor;
};

/**
 * Find color with nearby hue when no harmonious matches exist
 */
const findNearbyHueColor = (
  baseColor: string,
  availableColors: string[]
): string => {
  const baseHSL = hexToHSL(baseColor);
  const targetHueRange = 30; // Within 30 degrees

  const nearbyHues = availableColors.filter(color => {
    const colorHSL = hexToHSL(color);
    const hueDiff = Math.min(
      Math.abs(baseHSL.h - colorHSL.h),
      360 - Math.abs(baseHSL.h - colorHSL.h)
    );
    return hueDiff <= targetHueRange;
  });

  if (nearbyHues.length > 0) {
    return nearbyHues[Math.floor(Math.random() * nearbyHues.length)];
  }

  // Final fallback
  return availableColors[Math.floor(Math.random() * availableColors.length)];
};

/**
 * Reset color transition state (useful for testing or new sessions)
 */
export const resetColorTransitionState = (): void => {
  lastUsedColor = null;
  colorTransitionHistory = [];
  if (__DEV__) {
    logger.debug('Color transition state reset');
  }
};

/**
 * DYNAMIC UI COLOR TOKENS - Updates based on current background
 * These replace all hardcoded UI colors throughout the app
 */

/**
 * Get primary action color (buttons, CTAs) - uses dominant complementary
 */
export const getPrimaryActionColor = (): string => {
  if (currentBackgroundColors.length === 0) {
    return SLEEP_SEMANTIC_COLORS.excellent; // Fallback
  }

  // Use the first background color to calculate complementary
  const primaryBg = currentBackgroundColors[0];
  const complementary = getComplementaryColor(primaryBg);

  // Ensure it's dark enough for wellness design
  return enforceBrightnessLimit(complementary, 0.35); // Slightly brighter for actions
};

/**
 * Get secondary action color - uses analogous harmony
 */
export const getSecondaryActionColor = (): string => {
  if (currentBackgroundColors.length === 0) {
    return SLEEP_SEMANTIC_COLORS.moderate; // Fallback
  }

  const primaryBg = currentBackgroundColors[0];
  const [analogous1] = getAnalogousColors(primaryBg);

  return enforceBrightnessLimit(analogous1, 0.4);
};

/**
 * Get active/selected state color - uses triadic for distinction
 */
export const getActiveStateColor = (): string => {
  if (currentBackgroundColors.length === 0) {
    return SLEEP_SEMANTIC_COLORS.good; // Fallback
  }

  const primaryBg = currentBackgroundColors[0];
  const [triadic1] = getTriadicColors(primaryBg);

  return enforceBrightnessLimit(triadic1, 0.3); // Darker for active states
};

/**
 * Get focus/hover state color - lighter version of primary
 */
export const getFocusStateColor = (): string => {
  const primary = getPrimaryActionColor();
  const hsl = hexToHSL(primary);

  // Increase lightness by 10% for hover/focus
  const lighterL = Math.min(hsl.l + 10, 50); // Cap at 50% for wellness

  return enforceBrightnessLimit(hslToHex(hsl.h, hsl.s, lighterL), 0.4);
};

/**
 * Get disabled state color - neutral based on background
 */
export const getDisabledStateColor = (): string => {
  if (currentBackgroundColors.length === 0) {
    return SLEEP_SEMANTIC_COLORS.needsWork; // Fallback
  }

  // Create a very muted version of the background
  const primaryBg = currentBackgroundColors[0];
  const hsl = hexToHSL(primaryBg);

  // Low saturation, low lightness for disabled look
  return enforceBrightnessLimit(
    hslToHex(hsl.h, Math.max(hsl.s - 40, 10), Math.max(hsl.l - 20, 15)),
    0.25
  );
};

/**
 * Get success state color - green harmony with background
 */
export const getSuccessStateColor = (): string => {
  if (currentBackgroundColors.length === 0) {
    return SLEEP_SEMANTIC_COLORS.excellent; // Fallback
  }

  // Force green hue but harmonize saturation/lightness with background
  const primaryBg = currentBackgroundColors[0];
  const hsl = hexToHSL(primaryBg);

  // Use green hue (120°) with background's saturation/lightness characteristics
  return enforceBrightnessLimit(hslToHex(120, hsl.s, hsl.l), 0.35);
};

/**
 * Get warning state color - amber harmony with background
 */
export const getWarningStateColor = (): string => {
  if (currentBackgroundColors.length === 0) {
    return SLEEP_SEMANTIC_COLORS.needsWork; // Fallback
  }

  // Force amber hue but harmonize with background
  const primaryBg = currentBackgroundColors[0];
  const hsl = hexToHSL(primaryBg);

  // Use amber hue (45°) with background's characteristics
  return enforceBrightnessLimit(hslToHex(45, hsl.s, hsl.l), 0.35);
};

/**
 * Get error state color - always neutral to avoid aggression
 */
export const getErrorStateColor = (): string => {
  if (currentBackgroundColors.length === 0) {
    return SLEEP_SEMANTIC_COLORS.challenging; // Fallback
  }

  // Use neutral gray that harmonizes with background
  const primaryBg = currentBackgroundColors[0];
  const hsl = hexToHSL(primaryBg);

  // Low saturation version for calm error states
  return enforceBrightnessLimit(
    hslToHex(hsl.h, Math.max(hsl.s - 60, 5), hsl.l),
    0.3
  );
};

/**
 * GLOBAL UI DESIGN TOKENS - Dynamic color system
 * These update automatically when background changes
 */
/**
 * Get current background colors for use in content (text, icons)
 */
export const getCurrentBackgroundColors = (): string[] => {
  return [...currentBackgroundColors];
};

/**
 * Get primary background color for content styling
 */
export const getPrimaryBackgroundColor = (): string => {
  if (currentBackgroundColors.length === 0) {
    return '#1e293b'; // Default dark color
  }
  return currentBackgroundColors[0];
};

export const getUIColors = () => ({
  // Action colors
  primary: getPrimaryActionColor(),
  secondary: getSecondaryActionColor(),

  // State colors
  active: getActiveStateColor(),
  focus: getFocusStateColor(),
  disabled: getDisabledStateColor(),

  // Semantic colors
  success: getSuccessStateColor(),
  warning: getWarningStateColor(),
  error: getErrorStateColor(),

  // Background colors for content styling
  backgroundPrimary: getPrimaryBackgroundColor(),
  backgroundColors: getCurrentBackgroundColors(),

  // Additional harmony colors
  accent: getNextHarmoniousColor(),
  subtle: getDisabledStateColor(),
});

/**
 * Log current UI color palette for debugging
 */
export const logCurrentUIColors = (): void => {
  if (__DEV__) {
    const colors = getUIColors();
    const colorDetails: Record<
      string,
      { hex: string | string[]; hsl: string; brightness: string }
    > = {};

    Object.entries(colors).forEach(([name, color]) => {
      const colorString = typeof color === 'string' ? color : String(color);
      const hsl = hexToHSL(colorString);
      const brightness = (calculateBrightness(colorString) * 100).toFixed(1);
      colorDetails[name] = {
        hex: color,
        hsl: `H:${hsl.h}° S:${hsl.s}% L:${hsl.l}%`,
        brightness: `${brightness}%`,
      };
    });

    logger.debug('Current UI color palette', {
      background: currentBackgroundColors.join(' → '),
      colors: colorDetails,
    });
  }
};

/**
 * Randomly select a color with SMOOTH TRANSITIONS and automatic brightness adjustment
 * This replaces the old getRandomColor with harmony-aware selection
 */
export const getRandomColor = (
  category?: keyof typeof SLEEP_COLOR_PALETTE
): string => {
  return getNextHarmoniousColor(category);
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
  const gradient = SLEEP_GRADIENTS[randomKey];
  return [gradient[0], gradient[1]];
};

/**
 * Get color based on sleep quality (1-5) using only calm colors
 */
export const getQualityColor = (quality: number): string => {
  if (quality >= 4.5) {
    return SLEEP_SEMANTIC_COLORS.excellent;
  }
  if (quality >= 3.5) {
    return SLEEP_SEMANTIC_COLORS.good;
  }
  if (quality >= 2.5) {
    return SLEEP_SEMANTIC_COLORS.moderate;
  }
  if (quality >= 1.5) {
    return SLEEP_SEMANTIC_COLORS.needsWork;
  }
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
  return !(FORBIDDEN_COLORS as readonly string[]).includes(color);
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
  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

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
export const getRandomDarkColor = (
  category: keyof typeof SLEEP_COLOR_PALETTE
): string => {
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
export const getRandomAutoAdjustedColor = (
  category: keyof typeof SLEEP_COLOR_PALETTE
): string => {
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
    if (__DEV__) {
      logger.warn('Aggressive color replaced with safe neutral', {
        originalColor: hexColor,
      });
    }
    return SLEEP_COLOR_PALETTE.neutral[0]; // Use darkest neutral as replacement
  }

  // Then automatically adjust brightness if needed
  return enforceBrightnessLimit(hexColor);
};

/**
 * Automatically reduce RGB values to meet brightness threshold
 * If color exceeds maxBrightness, all RGB values are proportionally reduced
 */
export const enforceBrightnessLimit = (
  hexColor: string,
  maxBrightness = 0.4
): string => {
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
    logger.debug('Auto-darkened color', {
      original: hexColor,
      originalBrightness: `${(currentBrightness * 100).toFixed(1)}%`,
      new: newColor,
      newBrightness: `${(newBrightness * 100).toFixed(1)}%`,
    });
  }

  return newColor;
};

/**
 * Create darker versions of existing colors by reducing brightness (LEGACY)
 * @deprecated Use enforceBrightnessLimit for automatic brightness control
 */
export const darkenColor = (hexColor: string): string => {
  if (__DEV__) {
    logger.warn(
      'darkenColor is deprecated, use enforceBrightnessLimit for automatic brightness control'
    );
  }
  return enforceBrightnessLimit(hexColor);
};

/**
 * Development helper: Validate all colors for brightness and test transitions
 */
/**
 * Test the color transition system in development
 */
export const testColorTransitions = () => {
  if (__DEV__) {
    resetColorTransitionState();

    // Test 10 color transitions to see the smoothness
    const sequence: string[] = [];
    for (let i = 0; i < 10; i++) {
      const color = getNextHarmoniousColor();
      sequence.push(color);
    }

    let maxDistance = 0;
    let totalDistance = 0;
    let abruptTransitions = 0;
    const sequenceDetails: Array<{
      index: number;
      color: string;
      hsl: string;
      distance?: string;
      smooth?: boolean;
    }> = [];

    sequence.forEach((color, index) => {
      const hsl = hexToHSL(color);
      const colorDetail: {
        index: number;
        color: string;
        hsl: string;
        distance?: string;
        smooth?: boolean;
      } = {
        index: index + 1,
        color,
        hsl: `H:${hsl.h}° S:${hsl.s}% L:${hsl.l}%`,
      };

      if (index > 0) {
        const distance = calculateColorDistance(sequence[index - 1], color);
        totalDistance += distance;
        maxDistance = Math.max(maxDistance, distance);
        if (distance > 40) {
          abruptTransitions++;
        }
        colorDetail.distance = distance.toFixed(1);
        colorDetail.smooth = distance <= 40;
      }

      sequenceDetails.push(colorDetail);
    });

    const avgDistance = totalDistance / (sequence.length - 1);
    const analysisResult = {
      averageDistance: avgDistance.toFixed(1),
      maxDistance: maxDistance.toFixed(1),
      abruptTransitions: `${abruptTransitions}/${sequence.length - 1}`,
      allSmooth: avgDistance <= 40 && abruptTransitions === 0,
      sequence: sequenceDetails,
    };

    logger.debug('Color harmony system test completed', analysisResult);

    if (avgDistance > 40) {
      logger.warn('Color transitions may be too abrupt', { avgDistance });
    }
  }
};

/**
 * Test complementary color generation with sample backgrounds
 */
export const testComplementaryColors = () => {
  if (__DEV__) {
    logger.debug('Testing complementary color system');

    // Test with different background scenarios
    const testBackgrounds = [
      ['#7C2D12', '#92400E'], // Dark red/orange gradient
      ['#1D4ED8', '#4338CA'], // Blue gradient
      ['#166534', '#0F766E'], // Green/teal gradient
      ['#6B21A8', '#A21CAF'], // Purple gradient
    ];

    testBackgrounds.forEach((bg, index) => {
      logger.debug(`Complementary color test ${index + 1}`, {
        background: bg.join(' → '),
      });

      // Update background and generate palette
      updateBackgroundColors(bg);
      const palette = generateComplementaryPalette();

      // Log palette details to structured logging
      palette.slice(0, 8).forEach((_color, _i) => {
        // Show first 8
        // Color details captured in palette object
        // Used to calculate: hexToHSL(color) and calculateBrightness(color)
      });

      // Test color harmony
      resetColorTransitionState();
      const sequence = [];
      for (let i = 0; i < 3; i++) {
        sequence.push(getNextHarmoniousColor());
      }

      logger.debug('Color harmony sequence', {
        sequence: sequence.join(' → '),
      });
    });

    // Reset background
    updateBackgroundColors([]);
    logger.debug('Complementary color system test completed');
  }
};

export const validateAppColors = () => {
  if (__DEV__) {
    let brightColorCount = 0;
    let totalColorCount = 0;

    // Check brightness of all colors in our palette
    const validationResults: Record<
      string,
      Array<{
        index: number;
        color: string;
        brightness: string;
        safe: boolean;
        hsl: string;
      }>
    > = {};

    Object.entries(SLEEP_COLOR_PALETTE).forEach(([category, colors]) => {
      const categoryResults: Array<{
        index: number;
        color: string;
        brightness: string;
        safe: boolean;
        hsl: string;
      }> = [];

      colors.forEach((color, index) => {
        const brightness = calculateBrightness(color);
        const hsl = hexToHSL(color);
        const percentage = (brightness * 100).toFixed(1);
        const safe = brightness <= 0.4;

        if (brightness > 0.4) {
          brightColorCount++;
        }
        totalColorCount++;

        categoryResults.push({
          index,
          color,
          brightness: `${percentage}%`,
          safe,
          hsl: `H:${hsl.h}° S:${hsl.s}% L:${hsl.l}%`,
        });
      });

      validationResults[category] = categoryResults;
    });

    const summary = {
      safeColors: `${totalColorCount - brightColorCount}/${totalColorCount}`,
      tooRight: `${brightColorCount}/${totalColorCount}`,
      allPass: brightColorCount === 0,
      categories: validationResults,
    };

    logger.debug('Sleep color validation completed', summary);

    if (brightColorCount > 0) {
      logger.warn(
        `${brightColorCount} colors exceed 40% brightness threshold`,
        {
          brightColors: brightColorCount,
          totalColors: totalColorCount,
        }
      );
    }

    // Run transition test
    testColorTransitions();

    // Run complementary color test
    testComplementaryColors();
  }
};
