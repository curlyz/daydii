import { useSharedValue, SharedValue } from 'react-native-reanimated';

// Chapter color themes that match the story narrative from SleepHistory.screen.tsx
export const CHAPTER_COLORS = [
  { primary: '#6366F1', secondary: '#8B5CF6' }, // Chapter 1: Hero - Purple (Beginning)
  { primary: '#3B82F6', secondary: '#60A5FA' }, // Chapter 2: River - Blue (Flow)
  { primary: '#059669', secondary: '#10B981' }, // Chapter 3: Landscape - Green (Growth)
  { primary: '#78716c', secondary: '#4b5563' }, // Chapter 4: Fortress - Orange (Building)
  { primary: '#7C3AED', secondary: '#A855F7' }, // Chapter 5: Signature - Purple (Personal)
  { primary: '#0EA5E9', secondary: '#38BDF8' }, // Chapter 6: Rhythm - Light Blue (Waves)
  { primary: '#16A34A', secondary: '#22C55E' }, // Chapter 7: Garden - Bright Green (Blooming)
  { primary: '#374151', secondary: '#64748b' }, // Chapter 8: Future - Red (Energy)
];

export interface ChapterColorHook {
  chapterColors: typeof CHAPTER_COLORS;
  getChapterColor: (chapterIndex: number) => {
    primary: string;
    secondary: string;
  };
  backgroundColorAnim: SharedValue<number>;
}

export const useChapterColor = (
  currentChapter: number = 0
): ChapterColorHook => {
  const backgroundColorAnim = useSharedValue(currentChapter);

  const getChapterColor = (chapterIndex: number) => {
    const safeIndex = Math.max(
      0,
      Math.min(chapterIndex, CHAPTER_COLORS.length - 1)
    );
    return CHAPTER_COLORS[safeIndex];
  };

  return {
    chapterColors: CHAPTER_COLORS,
    getChapterColor,
    backgroundColorAnim,
  };
};
