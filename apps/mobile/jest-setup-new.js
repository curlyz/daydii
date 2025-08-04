// COMPREHENSIVE REACT NATIVE TESTING SETUP
// =============================================================================

// Set up global process.env variables for Expo
process.env.EXPO_OS = 'ios';
global.process.env.EXPO_OS = 'ios';

// Mock react-native-reanimated with proper synchronous execution for tests
jest.mock('react-native-reanimated', () => {
  const Reanimated = require('react-native-reanimated/mock');

  // Override problematic methods with synchronous versions
  Reanimated.default.call = () => {};
  Reanimated.runOnJS =
    fn =>
    (...args) =>
      fn(...args);
  Reanimated.withTiming = (value, config, callback) => {
    if (callback) callback(true);
    return value;
  };

  return Reanimated;
});

// Mock React Native core modules
try {
  jest.mock('react-native/Libraries/Animated/NativeAnimatedHelper');
} catch (e) {
  // Module might not exist in newer React Native versions
}

// =============================================================================
// EXPO MODULES MOCKING
// =============================================================================

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  selectionAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
}));

jest.mock('expo-sqlite', () => ({
  openDatabase: jest.fn(() => ({
    transaction: jest.fn(),
    executeSql: jest.fn(),
  })),
  openDatabaseSync: jest.fn(() => ({
    execSync: jest.fn(),
    prepareSync: jest.fn(),
    closeSync: jest.fn(),
  })),
}));

jest.mock('expo-secure-store', () => ({
  setItemAsync: jest.fn(() => Promise.resolve()),
  getItemAsync: jest.fn(() => Promise.resolve(null)),
  deleteItemAsync: jest.fn(() => Promise.resolve()),
}));

jest.mock('expo-linking', () => ({
  createURL: jest.fn(
    (path, queryParams) =>
      `rise://test${path || ''}${queryParams ? '?' + new URLSearchParams(queryParams).toString() : ''}`
  ),
  openURL: jest.fn(() => Promise.resolve()),
  canOpenURL: jest.fn(() => Promise.resolve(true)),
  addEventListener: jest.fn(() => ({ remove: jest.fn() })),
  getInitialURL: jest.fn(() => Promise.resolve(null)),
  parse: jest.fn(url => {
    try {
      const urlObj = new URL(url);
      const queryParams = {};
      urlObj.searchParams.forEach((value, key) => {
        queryParams[key] = value;
      });
      return {
        scheme: urlObj.protocol.replace(':', ''),
        hostname: urlObj.hostname,
        path: urlObj.pathname,
        queryParams,
      };
    } catch (error) {
      return {
        scheme: 'rise',
        hostname: 'test',
        path: '/',
        queryParams: {},
      };
    }
  }),
}));

// =============================================================================
// EXPO UI COMPONENTS MOCKING
// =============================================================================

const React = require('react');

jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children, ...props }) =>
    React.createElement(
      'div',
      { ...props, testID: 'linear-gradient' },
      children
    ),
}));

jest.mock('expo-blur', () => ({
  BlurView: ({ children, ...props }) =>
    React.createElement('div', { ...props, testID: 'blur-view' }, children),
}));

jest.mock('expo-image', () => ({
  Image: ({ children, ...props }) =>
    React.createElement('img', { ...props, testID: 'expo-image' }, children),
}));

jest.mock('expo-status-bar', () => ({
  StatusBar: ({ children, ...props }) =>
    React.createElement('div', { ...props, testID: 'status-bar' }, children),
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: ({ children, ...props }) =>
    React.createElement('div', { ...props, testID: 'ionicons' }, children),
}));

jest.mock('expo-audio', () => ({
  Audio: {
    setAudioModeAsync: jest.fn(() => Promise.resolve()),
    Sound: {
      createAsync: jest.fn(() =>
        Promise.resolve({
          sound: {
            playAsync: jest.fn(() => Promise.resolve()),
            pauseAsync: jest.fn(() => Promise.resolve()),
            stopAsync: jest.fn(() => Promise.resolve()),
            unloadAsync: jest.fn(() => Promise.resolve()),
            setVolumeAsync: jest.fn(() => Promise.resolve()),
            getStatusAsync: jest.fn(() => Promise.resolve({ isLoaded: true })),
          },
        })
      ),
    },
    RecordingStatus: {},
    RECORDING_OPTION_IOS_AUDIO_QUALITY_HIGH: 0,
  },
}));

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  scheduleNotificationAsync: jest.fn(() => Promise.resolve('notification-id')),
  cancelScheduledNotificationAsync: jest.fn(() => Promise.resolve()),
  cancelAllScheduledNotificationsAsync: jest.fn(() => Promise.resolve()),
  getAllScheduledNotificationsAsync: jest.fn(() => Promise.resolve([])),
  getPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'granted' })),
  requestPermissionsAsync: jest.fn(() =>
    Promise.resolve({ status: 'granted' })
  ),
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addNotificationResponseReceivedListener: jest.fn(() => ({
    remove: jest.fn(),
  })),
}));

// =============================================================================
// THIRD-PARTY LIBRARY MOCKING
// =============================================================================

jest.mock('posthog-react-native', () => ({
  PostHog: {
    init: jest.fn(),
    capture: jest.fn(),
    identify: jest.fn(),
    screen: jest.fn(),
  },
  usePostHog: () => ({
    capture: jest.fn(),
    identify: jest.fn(),
    screen: jest.fn(),
  }),
}));

jest.mock('@react-navigation/native', () => {
  const actualNav = jest.requireActual('@react-navigation/native');
  return {
    ...actualNav,
    useNavigation: () => ({
      navigate: jest.fn(),
      goBack: jest.fn(),
      addListener: jest.fn(() => ({ remove: jest.fn() })),
      setOptions: jest.fn(),
      getState: jest.fn(() => ({ routes: [] })),
    }),
    useRoute: () => ({
      params: {},
      key: 'test-route-key',
      name: 'TestScreen',
    }),
    useFocusEffect: jest.fn(),
  };
});

jest.mock('react-native-pager-view', () => ({
  __esModule: true,
  default: React.forwardRef(({ children, ...props }, ref) =>
    React.createElement(
      'div',
      { ...props, ref, testID: 'pager-view' },
      children
    )
  ),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(() => Promise.resolve()),
  getItem: jest.fn(() => Promise.resolve(null)),
  removeItem: jest.fn(() => Promise.resolve()),
  getAllKeys: jest.fn(() => Promise.resolve([])),
  clear: jest.fn(() => Promise.resolve()),
}));

jest.mock('react-native-gesture-handler', () => ({
  TouchableOpacity: ({ children, onPress, ...props }) =>
    React.createElement(
      'div',
      {
        ...props,
        onClick: onPress,
        testID: props.testID || 'touchable-opacity',
      },
      children
    ),
  PanGestureHandler: ({ children, ...props }) =>
    React.createElement(
      'div',
      { ...props, testID: 'pan-gesture-handler' },
      children
    ),
  TapGestureHandler: ({ children, ...props }) =>
    React.createElement(
      'div',
      { ...props, testID: 'tap-gesture-handler' },
      children
    ),
  State: {},
  Directions: {},
}));

jest.mock('@react-native-community/datetimepicker', () => ({
  __esModule: true,
  default: ({ ...props }) =>
    React.createElement('div', { ...props, testID: 'datetime-picker' }),
}));

jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: jest.fn(() => ({ remove: jest.fn() })),
  fetch: jest.fn(() => Promise.resolve({ isConnected: true, type: 'wifi' })),
}));

// =============================================================================
// DATABASE & AUTHENTICATION MOCKING
// =============================================================================

jest.mock('./src/db/database', () => ({
  db: {
    initialize: jest.fn(() => Promise.resolve()),
    getStats: jest.fn(() => Promise.resolve({ tables: [], databaseSize: 0 })),
    healthCheck: jest.fn(() => Promise.resolve(true)),
    select: jest.fn(() => ({
      from: jest.fn(() => ({
        where: jest.fn(() => ({
          orderBy: jest.fn(() => Promise.resolve([])),
          limit: jest.fn(() => Promise.resolve([])),
        })),
        orderBy: jest.fn(() => Promise.resolve([])),
        limit: jest.fn(() => Promise.resolve([])),
      })),
    })),
    insert: jest.fn(() => ({
      into: jest.fn(() => ({
        values: jest.fn(() => Promise.resolve({ insertId: 1, changes: 1 })),
      })),
    })),
    update: jest.fn(() => ({
      set: jest.fn(() => ({
        where: jest.fn(() => Promise.resolve({ changes: 1 })),
      })),
    })),
    delete: jest.fn(() => ({
      from: jest.fn(() => ({
        where: jest.fn(() => Promise.resolve({ changes: 1 })),
      })),
    })),
  },
}));

jest.mock('@clerk/clerk-expo', () => ({
  useAuth: () => ({
    isSignedIn: true,
    userId: 'test-user-123',
    sessionId: 'test-session-123',
    signOut: jest.fn(() => Promise.resolve()),
  }),
  useUser: () => ({
    user: {
      id: 'test-user-123',
      emailAddresses: [{ emailAddress: 'test@example.com' }],
      firstName: 'Test',
      lastName: 'User',
    },
    isLoaded: true,
  }),
  ClerkProvider: ({ children }) => children,
  SignedIn: ({ children }) => children,
  SignedOut: ({ children }) => null,
}));

// =============================================================================
// TEST UTILITIES & HELPERS
// =============================================================================

// Global test helpers
global.mockTestID = testID => ({ testID });

global.createMockNavigation = () => ({
  navigate: jest.fn(),
  goBack: jest.fn(),
  addListener: jest.fn(() => ({ remove: jest.fn() })),
  setOptions: jest.fn(),
  getState: jest.fn(() => ({ routes: [] })),
});

global.createMockRoute = (params = {}) => ({
  params,
  key: 'test-route-key',
  name: 'TestScreen',
});

// Suppress specific console warnings during tests
const originalWarn = console.warn;
console.warn = (...args) => {
  if (
    args[0] &&
    typeof args[0] === 'string' &&
    (args[0].includes('Warning: ReactDOM.render is deprecated') ||
      args[0].includes('Warning: Each child in a list should have a unique') ||
      args[0].includes('The "EXNativeModulesProxy" native module') ||
      args[0].includes('The global process.env.EXPO_OS is not defined'))
  ) {
    return;
  }
  originalWarn(...args);
};

// Mock console methods for cleaner test output
const originalError = console.error;
console.error = (...args) => {
  // Suppress React Testing Library act() warnings in tests
  if (
    args[0] &&
    typeof args[0] === 'string' &&
    args[0].includes('An update to') &&
    args[0].includes('inside a test was not wrapped in act')
  ) {
    return;
  }
  originalError(...args);
};

// Set up fake timers helpers (use in individual tests as needed)
global.setupFakeTimers = () => {
  jest.useFakeTimers();
};

global.teardownFakeTimers = () => {
  jest.runOnlyPendingTimers();
  jest.useRealTimers();
};
