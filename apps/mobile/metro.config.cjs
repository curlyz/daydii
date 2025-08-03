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

// Fix for Clerk Expo SDK react-dom dependency issue
// Clerk Expo v2 depends on @clerk/clerk-react which tries to import react-dom
// This resolver configuration prevents the error in React Native
config.resolver.resolverMainFields = ['react-native', 'browser', 'main'];
config.resolver.platforms = ['native', 'android', 'ios'];

// Remove blockList - using custom resolver instead
// config.resolver.blockList conflicts with custom resolveRequest

// Custom resolver to handle react-dom imports from Clerk
config.resolver.resolveRequest = (context, moduleName, platform) => {
  // Handle react-dom imports by providing a proper polyfill
  if (moduleName === 'react-dom' || moduleName === 'react-dom/client') {
    return {
      filePath: path.resolve(__dirname, 'react-dom-polyfill.js'),
      type: 'sourceFile',
    };
  }

  // Use default resolver for everything else
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
