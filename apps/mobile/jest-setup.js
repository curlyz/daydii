// React Native Testing Library setup
// Note: @testing-library/jest-native is deprecated, built-in matchers in RTL v12.4+

// Set up global process.env variables for Expo
process.env.EXPO_OS = 'ios';
global.process.env.EXPO_OS = 'ios';

// Mock react-native-reanimated
jest.mock('react-native-reanimated', () => {
  const Reanimated = require('react-native-reanimated/mock');

  // The mock for `call` immediately calls the callback which is incorrect
  // So we override it with a no-op
  Reanimated.default.call = () => {};

  return Reanimated;
});

// Mock React Native modules - use optional chaining to avoid missing module errors
try {
  jest.mock('react-native/Libraries/Animated/NativeAnimatedHelper');
} catch (e) {
  // Module might not exist in newer React Native versions
}

// Mock Expo modules
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  selectionAsync: jest.fn(),
  notificationAsync: jest.fn(),
}));

jest.mock('expo-linking', () => ({
  createURL: jest.fn(),
  openURL: jest.fn(),
  canOpenURL: jest.fn(() => Promise.resolve(true)),
  addEventListener: jest.fn(() => ({ remove: jest.fn() })),
  getInitialURL: jest.fn(() => Promise.resolve(null)),
  parse: jest.fn(url => {
    try {
      const parsedUrl = new URL(url);
      return {
        scheme: parsedUrl.protocol.replace(':', ''),
        hostname: parsedUrl.hostname,
        path: parsedUrl.pathname,
        queryParams: Object.fromEntries(parsedUrl.searchParams),
      };
    } catch (error) {
      return {
        scheme: null,
        hostname: null,
        path: null,
        queryParams: {},
      };
    }
  }),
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
  setItemAsync: jest.fn(),
  getItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

jest.mock('expo-linear-gradient', () => {
  const React = require('react');
  return {
    LinearGradient: ({ children, ...props }) =>
      React.createElement(
        'div',
        { ...props, testID: 'linear-gradient' },
        children
      ),
  };
});

jest.mock('expo-blur', () => {
  const React = require('react');
  return {
    BlurView: ({ children, ...props }) =>
      React.createElement('div', { ...props, testID: 'blur-view' }, children),
  };
});

jest.mock('expo-status-bar', () => {
  const React = require('react');
  return {
    StatusBar: ({ children, ...props }) =>
      React.createElement('div', { ...props, testID: 'status-bar' }, children),
  };
});

jest.mock('@expo/vector-icons', () => ({
  Ionicons: ({ children, ...props }) => {
    const React = require('react');
    return React.createElement(
      'div',
      { ...props, testID: 'ionicons' },
      children
    );
  },
}));

// Mock PostHog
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

// Mock React Navigation
jest.mock('@react-navigation/native', () => {
  const actualNav = jest.requireActual('@react-navigation/native');
  return {
    ...actualNav,
    useNavigation: () => ({
      navigate: jest.fn(),
      goBack: jest.fn(),
      addListener: jest.fn(),
    }),
    useRoute: () => ({
      params: {},
    }),
    useFocusEffect: jest.fn(),
  };
});

// Mock react-native-pager-view
jest.mock('react-native-pager-view', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: React.forwardRef(({ children, ...props }, ref) =>
      React.createElement(
        'div',
        { ...props, ref, testID: 'pager-view' },
        children
      )
    ),
  };
});

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(() => Promise.resolve()),
  getItem: jest.fn(() => Promise.resolve(null)),
  removeItem: jest.fn(() => Promise.resolve()),
  getAllKeys: jest.fn(() => Promise.resolve([])),
  clear: jest.fn(() => Promise.resolve()),
}));

// Mock react-native-gesture-handler
jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  return {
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
  };
});

// Mock Drizzle ORM - Enhanced for realistic query patterns
jest.mock('./src/db/database', () => {
  const mockDb = {
    initialize: jest.fn(() => Promise.resolve()),
    getStats: jest.fn(() => Promise.resolve({ tables: [], databaseSize: 0 })),
    healthCheck: jest.fn(() => Promise.resolve(true)),
    transaction: jest.fn(callback => callback(mockDb)),
    // Enhanced query builder mocking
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
    insert: jest.fn(table => ({
      values: jest.fn(() => Promise.resolve({ insertId: 1, changes: 1 })),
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
  };

  return {
    db: mockDb,
    getDb: jest.fn(() => mockDb),
    schema: {},
  };
});

// Mock Clerk Authentication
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

// Mock Expo Audio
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

// Mock Expo Notifications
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

// Mock React Native DateTimePicker
jest.mock('@react-native-community/datetimepicker', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: ({ ...props }) =>
      React.createElement('div', { ...props, testID: 'datetime-picker' }),
  };
});

// Mock NetInfo
jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: jest.fn(() => ({ remove: jest.fn() })),
  fetch: jest.fn(() => Promise.resolve({ isConnected: true, type: 'wifi' })),
}));

// Global test helpers
global.mockTestID = testID => ({ testID });

// Helper to create mock navigation props
global.createMockNavigation = () => ({
  navigate: jest.fn(),
  goBack: jest.fn(),
  addListener: jest.fn(() => ({ remove: jest.fn() })),
  setOptions: jest.fn(),
  getState: jest.fn(() => ({ routes: [] })),
});

// Helper to create mock route props
global.createMockRoute = (params = {}) => ({
  params,
  key: 'test-route-key',
  name: 'TestScreen',
});

// Suppress console warnings in tests unless debugging
const originalWarn = console.warn;
console.warn = (...args) => {
  if (
    args[0] &&
    typeof args[0] === 'string' &&
    (args[0].includes('Warning: ReactDOM.render is deprecated') ||
      args[0].includes('Warning: Each child in a list should have a unique'))
  ) {
    return;
  }
  originalWarn(...args);
};

// Mock timers - REMOVED global fake timers (dangerous for async tests)
// Use jest.useFakeTimers() in individual test files when needed
