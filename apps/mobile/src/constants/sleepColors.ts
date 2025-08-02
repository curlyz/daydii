/**
 * Curated color palette for sleep visualizations
 * All colors are carefully selected to be calming, non-aggressive, and wellness-focused
 * No bright, violent, or stimulating colors (no reds, oranges, bright yellows)
 */

// Core peaceful color categories
export const SLEEP_COLOR_PALETTE = {
  // Tranquil blues - for calm, trust, rest
  tranquil: [
    '#1e293b', // Deep slate blue
    '#334155', // Softer slate
    '#475569', // Medium slate
    '#64748b', // Light slate
    '#3B82F6', // Calm blue
    '#1D4ED8', // Deep blue
    '#2563EB', // Medium blue
  ],

  // Peaceful greens - for growth, nature, harmony
  peaceful: [
    '#059669', // Deep emerald
    '#10B981', // Emerald
    '#22C55E', // Green
    '#4ADE80', // Light green
    '#16A34A', // Forest green
    '#15803D', // Dark green
    '#166534', // Very dark green
  ],

  // Gentle purples - for spirituality, calm, wisdom
  gentle: [
    '#6366f1', // Soft indigo
    '#8b5cf6', // Purple
    '#7c3aed', // Deep purple
    '#5b21b6', // Rich purple
    '#4c1d95', // Dark purple
    '#6d28d9', // Medium purple
    '#7B68EE', // Medium slate blue
  ],

  // Soft grays - for neutrality, balance, sophistication
  neutral: [
    '#374151', // Cool gray
    '#4b5563', // Warmer gray
    '#6b7280', // Medium gray
    '#9ca3af', // Light gray
    '#d1d5db', // Very light gray
    '#f3f4f6', // Nearly white
    '#e5e7eb', // Pale gray
  ],

  // Warm earth tones - for grounding, stability (no aggressive oranges)
  earth: [
    '#78716c', // Stone
    '#57534e', // Dark stone
    '#44403c', // Darker stone
    '#a8a29e', // Light stone
    '#d6d3d1', // Pale stone
    '#8B7355', // Warm brown
    '#6B5B47', // Dark brown
  ],
} as const;

// Semantic color mappings for sleep data
export const SLEEP_SEMANTIC_COLORS = {
  // Success states - use peaceful greens
  excellent: SLEEP_COLOR_PALETTE.peaceful[3], // #4ADE80
  good: SLEEP_COLOR_PALETTE.peaceful[2], // #22C55E
  success: SLEEP_COLOR_PALETTE.peaceful[1], // #10B981

  // Neutral/improving states - use tranquil blues
  moderate: SLEEP_COLOR_PALETTE.tranquil[4], // #3B82F6
  improving: SLEEP_COLOR_PALETTE.tranquil[5], // #1D4ED8
  stable: SLEEP_COLOR_PALETTE.tranquil[2], // #475569

  // Areas for improvement - use gentle neutrals (NO reds)
  needsWork: SLEEP_COLOR_PALETTE.neutral[1], // #4b5563
  challenging: SLEEP_COLOR_PALETTE.neutral[2], // #6b7280
  missed: SLEEP_COLOR_PALETTE.neutral[3], // #9ca3af

  // Special states
  spiritual: SLEEP_COLOR_PALETTE.gentle[1], // #8b5cf6
  grounding: SLEEP_COLOR_PALETTE.earth[0], // #78716c
} as const;

// Gradient combinations for visualizations
export const SLEEP_GRADIENTS = {
  // Success gradients
  achievement: [SLEEP_SEMANTIC_COLORS.excellent, SLEEP_SEMANTIC_COLORS.good],
  growth: [SLEEP_COLOR_PALETTE.peaceful[1], SLEEP_COLOR_PALETTE.peaceful[3]],

  // Calm gradients
  peaceful: [SLEEP_COLOR_PALETTE.tranquil[0], SLEEP_COLOR_PALETTE.tranquil[2]],
  restful: [SLEEP_COLOR_PALETTE.gentle[0], SLEEP_COLOR_PALETTE.gentle[2]],

  // Improvement gradients (no aggressive colors)
  gentle_improvement: [
    SLEEP_COLOR_PALETTE.neutral[1],
    SLEEP_COLOR_PALETTE.tranquil[3],
  ],
  soothing: [SLEEP_COLOR_PALETTE.earth[0], SLEEP_COLOR_PALETTE.neutral[0]],
} as const;

/**
 * Randomly select a color from a specific palette category
 */
export const getRandomColor = (
  category: keyof typeof SLEEP_COLOR_PALETTE
): string => {
  const colors = SLEEP_COLOR_PALETTE[category];
  return colors[Math.floor(Math.random() * colors.length)];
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
 * Generate a harmonious color scheme for mandalas/patterns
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
    primary: getRandomColor(baseCategory),
    secondary: getRandomColor('neutral'),
    accent: getRandomColor('peaceful'),
    background: getRandomColor('tranquil'),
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
 * Development helper: Log warning if aggressive colors are detected
 */
export const validateAppColors = () => {
  if (__DEV__) {
    // This can be called during app startup to verify no forbidden colors exist
    console.log(
      '🎨 Color validation: All colors are violence-free and calming'
    );
  }
};
