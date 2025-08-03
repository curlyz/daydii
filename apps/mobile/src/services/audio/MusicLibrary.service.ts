import { MusicAsset } from '../data/LocalStore.service';

/**
 * Sample music library for testing the download system
 * In production, this would come from your backend/CMS
 */

export const SAMPLE_MUSIC_LIBRARY: MusicAsset[] = [
  // Sleep Category
  {
    id: 'sleep-001',
    title: 'Peaceful Rain',
    artist: 'Nature Sounds',
    category: 'sleep',
    isPremium: false,
    downloadUrl: 'https://sample-music.example.com/peaceful-rain.mp3',
    fileSize: 6 * 1024 * 1024, // 6MB
    duration: 480, // 8 minutes
  },
  {
    id: 'sleep-002',
    title: 'Deep Sleep Waves',
    artist: 'Sleep Studio',
    category: 'sleep',
    isPremium: false,
    downloadUrl: 'https://sample-music.example.com/deep-sleep-waves.mp3',
    fileSize: 12 * 1024 * 1024, // 12MB
    duration: 1800, // 30 minutes
  },
  {
    id: 'sleep-003',
    title: 'Moonlight Lullaby',
    artist: 'Dream Collective',
    category: 'sleep',
    isPremium: true,
    downloadUrl: 'https://sample-music.example.com/moonlight-lullaby.mp3',
    fileSize: 9 * 1024 * 1024, // 9MB
    duration: 720, // 12 minutes
  },

  // Focus Category
  {
    id: 'focus-001',
    title: 'Productivity Flow',
    artist: 'Focus Factory',
    category: 'focus',
    isPremium: false,
    downloadUrl: 'https://sample-music.example.com/productivity-flow.mp3',
    fileSize: 8 * 1024 * 1024, // 8MB
    duration: 900, // 15 minutes
  },
  {
    id: 'focus-002',
    title: 'Concentration Beats',
    artist: 'Study Vibes',
    category: 'focus',
    isPremium: false,
    downloadUrl: 'https://sample-music.example.com/concentration-beats.mp3',
    fileSize: 15 * 1024 * 1024, // 15MB
    duration: 1200, // 20 minutes
  },
  {
    id: 'focus-003',
    title: 'Alpha Waves',
    artist: 'Neural Networks',
    category: 'focus',
    isPremium: true,
    downloadUrl: 'https://sample-music.example.com/alpha-waves.mp3',
    fileSize: 18 * 1024 * 1024, // 18MB
    duration: 1800, // 30 minutes
  },

  // Healing Category
  {
    id: 'healing-001',
    title: 'Forest Whispers',
    artist: 'Nature Sounds',
    category: 'healing',
    isPremium: false,
    downloadUrl: 'https://sample-music.example.com/forest-whispers.mp3',
    fileSize: 8 * 1024 * 1024, // 8MB
    duration: 600, // 10 minutes
  },
  {
    id: 'healing-002',
    title: 'Ocean Meditation',
    artist: 'Calm Waters',
    category: 'healing',
    isPremium: false,
    downloadUrl: 'https://sample-music.example.com/ocean-meditation.mp3',
    fileSize: 12 * 1024 * 1024, // 12MB
    duration: 900, // 15 minutes
  },
  {
    id: 'healing-003',
    title: 'Chakra Alignment',
    artist: 'Spiritual Harmony',
    category: 'healing',
    isPremium: true,
    downloadUrl: 'https://sample-music.example.com/chakra-alignment.mp3',
    fileSize: 15 * 1024 * 1024, // 15MB
    duration: 1200, // 20 minutes
  },
  {
    id: 'healing-004',
    title: 'Tibetan Bowls',
    artist: 'Sacred Sounds',
    category: 'healing',
    isPremium: true,
    downloadUrl: 'https://sample-music.example.com/tibetan-bowls.mp3',
    fileSize: 10 * 1024 * 1024, // 10MB
    duration: 780, // 13 minutes
  },
  {
    id: 'healing-005',
    title: 'Crystal Healing',
    artist: 'Energy Waves',
    category: 'healing',
    isPremium: true,
    downloadUrl: 'https://sample-music.example.com/crystal-healing.mp3',
    fileSize: 14 * 1024 * 1024, // 14MB
    duration: 960, // 16 minutes
  },

  // Ambient Category
  {
    id: 'ambient-001',
    title: 'Space Drifter',
    artist: 'Cosmic Sounds',
    category: 'ambient',
    isPremium: false,
    downloadUrl: 'https://sample-music.example.com/space-drifter.mp3',
    fileSize: 20 * 1024 * 1024, // 20MB
    duration: 2400, // 40 minutes
  },
  {
    id: 'ambient-002',
    title: 'Digital Zen',
    artist: 'Tech Ambient',
    category: 'ambient',
    isPremium: false,
    downloadUrl: 'https://sample-music.example.com/digital-zen.mp3',
    fileSize: 16 * 1024 * 1024, // 16MB
    duration: 1800, // 30 minutes
  },
  {
    id: 'ambient-003',
    title: 'Ethereal Landscapes',
    artist: 'Atmospheric',
    category: 'ambient',
    isPremium: true,
    downloadUrl: 'https://sample-music.example.com/ethereal-landscapes.mp3',
    fileSize: 25 * 1024 * 1024, // 25MB
    duration: 3000, // 50 minutes
  },
];

/**
 * Get music by category
 */
export const getMusicByCategory = (
  category: MusicAsset['category']
): MusicAsset[] => {
  return SAMPLE_MUSIC_LIBRARY.filter(music => music.category === category);
};

/**
 * Get free music by category
 */
export const getFreeMusicByCategory = (
  category: MusicAsset['category']
): MusicAsset[] => {
  return SAMPLE_MUSIC_LIBRARY.filter(
    music => music.category === category && !music.isPremium
  );
};

/**
 * Get premium music by category
 */
export const getPremiumMusicByCategory = (
  category: MusicAsset['category']
): MusicAsset[] => {
  return SAMPLE_MUSIC_LIBRARY.filter(
    music => music.category === category && music.isPremium
  );
};

/**
 * Get all free music (for preloading)
 */
export const getAllFreeMusic = (): MusicAsset[] => {
  return SAMPLE_MUSIC_LIBRARY.filter(music => !music.isPremium);
};

/**
 * Get music by ID
 */
export const getMusicById = (id: string): MusicAsset | undefined => {
  return SAMPLE_MUSIC_LIBRARY.find(music => music.id === id);
};

/**
 * Get recommended music for a category (first 3 items)
 */
export const getRecommendedMusic = (
  category: MusicAsset['category']
): MusicAsset[] => {
  return getMusicByCategory(category).slice(0, 3);
};

/**
 * Get popular music across all categories (non-premium first)
 */
export const getPopularMusic = (limit = 10): MusicAsset[] => {
  return SAMPLE_MUSIC_LIBRARY.sort((a, b) => {
    // Sort by premium status (free first), then by file size (smaller first for faster downloads)
    if (a.isPremium !== b.isPremium) {
      return a.isPremium ? 1 : -1;
    }
    return a.fileSize - b.fileSize;
  }).slice(0, limit);
};
