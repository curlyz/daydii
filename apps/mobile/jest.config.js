export default {
  preset: 'react-native',

  // Test file patterns
  testMatch: [
    '**/__tests__/**/*.(test|spec).(js|jsx|ts|tsx)',
    '**/*.(test|spec).(js|jsx|ts|tsx)',
  ],

  // File extensions to transform
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json'],

  // Transform configuration
  transform: {
    '^.+\\.(js|jsx|ts|tsx)$': [
      'babel-jest',
      { presets: ['@react-native/babel-preset'] },
    ],
  },

  // Module path mapping (matches tsconfig paths)
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@/components/(.*)$': '<rootDir>/src/components/$1',
    '^@/screens/(.*)$': '<rootDir>/src/screens/$1',
    '^@/services/(.*)$': '<rootDir>/src/services/$1',
    '^@/contexts/(.*)$': '<rootDir>/src/contexts/$1',
    '^@/navigation/(.*)$': '<rootDir>/src/navigation/$1',
    '^@/hooks/(.*)$': '<rootDir>/src/hooks/$1',
    '^@/utils/(.*)$': '<rootDir>/src/utils/$1',
    '^@/assets/(.*)$': '<rootDir>/src/assets/$1',
    '^@/db/(.*)$': '<rootDir>/src/db/$1',
    // Mock binary assets (audio, images, videos) - return string path
    '\\.(wav|mp3|mp4|avi|mov|m4a|aac|ogg|flac|png|jpg|jpeg|gif|svg|bmp|webp)$':
      '<rootDir>/src/__mocks__/mockAsset.js',
  },

  // Setup files
  setupFilesAfterEnv: ['<rootDir>/jest-setup.js'],

  // Mock patterns - Transform these packages from node_modules
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|react-native-reanimated|expo|@expo|expo-.*|@react-navigation|react-native-screens|react-native-safe-area-context|react-native-gesture-handler|react-native-pager-view|react-native-svg|posthog-react-native|superjson)/)',
  ],

  // Collect coverage from these files
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/__tests__/**',
    '!src/**/node_modules/**',
    '!src/types/**',
    '!src/**/*.stories.{ts,tsx}',
  ],

  // Coverage thresholds (starting conservative, will tighten later)
  coverageThreshold: {
    global: {
      branches: 50,
      functions: 60,
      lines: 65,
      statements: 65,
    },
  },

  // Coverage reporters
  coverageReporters: ['text', 'lcov', 'html'],

  // Coverage directory
  coverageDirectory: '<rootDir>/coverage',

  // Clear mocks between tests
  clearMocks: true,

  // Verbose output for debugging
  verbose: true,
};
