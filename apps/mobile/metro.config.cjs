/* eslint-env node */
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Performance optimizations
config.cacheStores = [
  // Enable persistent caching
  new (require('metro-cache/src/stores/FileStore'))({
    root: path.join(__dirname, '.metro-cache'),
  }),
];

// Enable advanced caching and optimization
config.transformer.minifierConfig = {
  // Reduce bundle size
  keep_classnames: true,
  keep_fnames: true,
  mangle: {
    keep_classnames: true,
    keep_fnames: true,
  },
};

// Add path alias resolution
config.resolver.alias = {
  '@': path.resolve(__dirname, 'src'),
  '@/components': path.resolve(__dirname, 'src/components'),
  '@/screens': path.resolve(__dirname, 'src/screens'),
  '@/services': path.resolve(__dirname, 'src/services'),
  '@/contexts': path.resolve(__dirname, 'src/contexts'),
  '@/navigation': path.resolve(__dirname, 'src/navigation'),
  '@/hooks': path.resolve(__dirname, 'src/hooks'),
  '@/utils': path.resolve(__dirname, 'src/utils'),
  '@/assets': path.resolve(__dirname, 'src/assets'),
};

module.exports = config;
