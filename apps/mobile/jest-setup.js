// React Native Testing Library setup
// Note: @testing-library/jest-native is deprecated, built-in matchers in RTL v12.4+

// Set up global process.env variables for Expo
process.env.EXPO_OS = 'ios';
global.process.env.EXPO_OS = 'ios';

// Mock React Native modules - use optional chaining to avoid missing module errors
try {
  jest.mock('react-native/Libraries/Animated/NativeAnimatedHelper');
} catch (e) {
  // Module might not exist in newer React Native versions
}

// Mock Expo modules with comprehensive coverage
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  selectionAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: {
    Light: 'light',
    Medium: 'medium',
    Heavy: 'heavy',
  },
  NotificationFeedbackType: {
    Success: 'success',
    Warning: 'warning',
    Error: 'error',
  },
}));

// Mock Expo web browser and auth session
jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(() => Promise.resolve({ type: 'opened' })),
  dismissBrowser: jest.fn(() => Promise.resolve()),
  WebBrowserResultType: {
    CANCELLED: 'cancelled',
    DISMISSED: 'dismissed',
    OPENED: 'opened',
  },
}));

jest.mock('expo-auth-session', () => ({
  makeRedirectUri: jest.fn(() => 'test://redirect'),
  useAuthRequest: jest.fn(() => [
    null,
    { type: 'success', authentication_token: 'test-token' },
    jest.fn(),
  ]),
  ResponseType: { Code: 'code' },
  CodeChallengeMethod: { S256: 'S256' },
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

// Mock Analytics Service
jest.mock('./src/services/analytics', () => ({
  analytics: {
    track: jest.fn(),
    screen: jest.fn(),
    identify: jest.fn(),
    error: jest.fn(),
    group: jest.fn(),
    alias: jest.fn(),
    reset: jest.fn(),
  },
  default: {
    track: jest.fn(),
    screen: jest.fn(),
    identify: jest.fn(),
    error: jest.fn(),
    group: jest.fn(),
    alias: jest.fn(),
    reset: jest.fn(),
  },
}));

// Mock Drizzle ORM React Native
jest.mock('drizzle-orm/expo-sqlite', () => ({
  drizzle: jest.fn(() => ({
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
      values: jest.fn(() => Promise.resolve({ insertId: 1, changes: 1 })),
    })),
    update: jest.fn(() => ({
      table: jest.fn(() => ({
        set: jest.fn(() => ({
          where: jest.fn(() => Promise.resolve({ changes: 1 })),
        })),
      })),
      set: jest.fn(() => ({
        where: jest.fn(() => Promise.resolve({ changes: 1 })),
      })),
    })),
    delete: jest.fn(() => ({
      from: jest.fn(() => ({
        where: jest.fn(() => Promise.resolve({ changes: 1 })),
      })),
    })),
    transaction: jest.fn(callback => callback({})),
  })),
  useLiveQuery: jest.fn(() => ({
    data: [],
    error: null,
    isLoading: false,
    isError: false,
  })),
}));

// Mock Drizzle ORM operators
jest.mock('drizzle-orm', () => ({
  eq: jest.fn((column, value) => ({ column, value, operator: 'eq' })),
  ne: jest.fn((column, value) => ({ column, value, operator: 'ne' })),
  gt: jest.fn((column, value) => ({ column, value, operator: 'gt' })),
  gte: jest.fn((column, value) => ({ column, value, operator: 'gte' })),
  lt: jest.fn((column, value) => ({ column, value, operator: 'lt' })),
  lte: jest.fn((column, value) => ({ column, value, operator: 'lte' })),
  like: jest.fn((column, value) => ({ column, value, operator: 'like' })),
  ilike: jest.fn((column, value) => ({ column, value, operator: 'ilike' })),
  inArray: jest.fn((column, value) => ({ column, value, operator: 'inArray' })),
  and: jest.fn((...conditions) => ({ conditions, operator: 'and' })),
  or: jest.fn((...conditions) => ({ conditions, operator: 'or' })),
  not: jest.fn(condition => ({ condition, operator: 'not' })),
  isNull: jest.fn(column => ({ column, operator: 'isNull' })),
  isNotNull: jest.fn(column => ({ column, operator: 'isNotNull' })),
  desc: jest.fn(column => ({ column, direction: 'desc' })),
  asc: jest.fn(column => ({ column, direction: 'asc' })),
  sql: jest.fn((strings, ...values) => ({ strings, values, type: 'sql' })),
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

// Mock react-native-gesture-handler with comprehensive components
jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const { View, Text, ScrollView } = require('react-native');

  return {
    TouchableOpacity: ({ children, onPress, ...props }) =>
      React.createElement(
        View,
        {
          ...props,
          onTouchEnd: onPress,
          testID: props.testID || 'touchable-opacity',
          accessibilityRole: 'button',
        },
        children
      ),
    TouchableWithoutFeedback: ({ children, onPress, ...props }) =>
      React.createElement(
        View,
        {
          ...props,
          onTouchEnd: onPress,
          testID: props.testID || 'touchable-without-feedback',
        },
        children
      ),
    PanGestureHandler: ({ children, ...props }) =>
      React.createElement(
        View,
        { ...props, testID: 'pan-gesture-handler' },
        children
      ),
    TapGestureHandler: ({ children, ...props }) =>
      React.createElement(
        View,
        { ...props, testID: 'tap-gesture-handler' },
        children
      ),
    ScrollView: ({ children, ...props }) =>
      React.createElement(
        ScrollView,
        { ...props, testID: 'gesture-scroll-view' },
        children
      ),
    State: {
      UNDETERMINED: 0,
      FAILED: 1,
      BEGAN: 2,
      CANCELLED: 3,
      ACTIVE: 4,
      END: 5,
    },
    Directions: {
      RIGHT: 1,
      LEFT: 2,
      UP: 4,
      DOWN: 8,
    },
    gestureHandlerRootHOC: Component => Component,
  };
});

// Mock Drizzle ORM and Database Service - Enhanced for realistic query patterns
jest.mock('./src/db/database', () => {
  // Mock SQLite database instance
  const mockSQLiteDb = {
    execAsync: jest.fn(() => Promise.resolve()),
    runAsync: jest.fn(() => Promise.resolve({ insertId: 1, changes: 1 })),
    getAllAsync: jest.fn(() => Promise.resolve([])),
    getFirstAsync: jest.fn(() => Promise.resolve(null)),
    closeAsync: jest.fn(() => Promise.resolve()),
  };

  // Mock query builders
  const mockQueryBuilder = {
    from: jest.fn(() => ({
      where: jest.fn(() => ({
        orderBy: jest.fn(() => Promise.resolve([])),
        limit: jest.fn(() => Promise.resolve([])),
      })),
      orderBy: jest.fn(() => Promise.resolve([])),
      limit: jest.fn(() => Promise.resolve([])),
    })),
  };

  const mockInsertBuilder = {
    into: jest.fn(() => ({
      values: jest.fn(() => Promise.resolve({ insertId: 1, changes: 1 })),
    })),
    values: jest.fn(() => Promise.resolve({ insertId: 1, changes: 1 })),
  };

  const mockUpdateBuilder = {
    table: jest.fn(() => ({
      set: jest.fn(() => ({
        where: jest.fn(() => Promise.resolve({ changes: 1 })),
      })),
    })),
    set: jest.fn(() => ({
      where: jest.fn(() => Promise.resolve({ changes: 1 })),
    })),
  };

  const mockDeleteBuilder = {
    from: jest.fn(() => ({
      where: jest.fn(() => Promise.resolve({ changes: 1 })),
    })),
  };

  // Mock Drizzle database instance
  const mockDrizzleDb = {
    select: jest.fn(() => mockQueryBuilder),
    insert: jest.fn(() => mockInsertBuilder),
    update: jest.fn(() => mockUpdateBuilder),
    delete: jest.fn(() => mockDeleteBuilder),
    transaction: jest.fn(callback => callback(mockDrizzleDb)),
  };

  const mockDb = {
    // DatabaseService methods
    initialize: jest.fn(() => Promise.resolve()),
    getStats: jest.fn(() => Promise.resolve({ tables: [], databaseSize: 0 })),
    healthCheck: jest.fn(() => Promise.resolve(true)),
    close: jest.fn(() => Promise.resolve()),
    getRawDb: jest.fn(() => mockSQLiteDb),
    getDb: jest.fn(() => mockDrizzleDb),

    // Drizzle ORM methods (exposed through proxy)
    select: jest.fn(() => mockQueryBuilder),
    insert: jest.fn(() => mockInsertBuilder),
    update: jest.fn(() => mockUpdateBuilder),
    delete: jest.fn(() => mockDeleteBuilder),
    transaction: jest.fn(callback => callback(mockDb)),
  };

  return {
    db: mockDb,
    getDb: jest.fn(() => mockDrizzleDb),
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
  setNotificationCategoryAsync: jest.fn(() => Promise.resolve()),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve()),
  AndroidImportance: {
    DEFAULT: 3,
    HIGH: 4,
    LOW: 2,
    MAX: 5,
    MIN: 1,
  },
  AndroidNotificationPriority: {
    DEFAULT: 0,
    HIGH: 1,
    LOW: -1,
    MAX: 2,
    MIN: -2,
  },
}));

// Mock Expo Task Manager
jest.mock('expo-task-manager', () => ({
  defineTask: jest.fn(),
  isTaskDefined: jest.fn(() => false),
  unregisterTaskAsync: jest.fn(() => Promise.resolve()),
  getRegisteredTasksAsync: jest.fn(() => Promise.resolve([])),
  isAvailableAsync: jest.fn(() => Promise.resolve(true)),
  getTaskOptionsAsync: jest.fn(() => Promise.resolve({})),
}));

// Mock Expo File System
jest.mock('expo-file-system', () => ({
  documentDirectory: 'file:///mock/document/',
  cacheDirectory: 'file:///mock/cache/',
  bundleDirectory: 'file:///mock/bundle/',
  getInfoAsync: jest.fn(() =>
    Promise.resolve({ exists: true, isDirectory: false, size: 1024 })
  ),
  readAsStringAsync: jest.fn(() => Promise.resolve('mock file content')),
  writeAsStringAsync: jest.fn(() => Promise.resolve()),
  deleteAsync: jest.fn(() => Promise.resolve()),
  moveAsync: jest.fn(() => Promise.resolve()),
  copyAsync: jest.fn(() => Promise.resolve()),
  makeDirectoryAsync: jest.fn(() => Promise.resolve()),
  readDirectoryAsync: jest.fn(() => Promise.resolve([])),
  downloadAsync: jest.fn(() =>
    Promise.resolve({
      uri: 'file:///mock/downloaded',
      status: 200,
      headers: {},
    })
  ),
  createDownloadResumable: jest.fn(() => ({
    downloadAsync: jest.fn(() =>
      Promise.resolve({
        uri: 'file:///mock/downloaded',
        status: 200,
        headers: {},
      })
    ),
    pauseAsync: jest.fn(() => Promise.resolve()),
    resumeAsync: jest.fn(() => Promise.resolve()),
    savable: jest.fn(() => ({})),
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

// Note: Skia is not installed in this project, so we don't mock it

// Mock React Native SVG
jest.mock('react-native-svg', () => {
  const React = require('react');
  const { View } = require('react-native');

  return {
    Svg: ({ children, ...props }) =>
      React.createElement(View, { ...props, testID: 'svg' }, children),
    Circle: () => React.createElement(View, { testID: 'svg-circle' }),
    Rect: () => React.createElement(View, { testID: 'svg-rect' }),
    Path: () => React.createElement(View, { testID: 'svg-path' }),
    G: ({ children, ...props }) =>
      React.createElement(View, { ...props, testID: 'svg-group' }, children),
    Defs: ({ children, ...props }) =>
      React.createElement(View, { ...props, testID: 'svg-defs' }, children),
    LinearGradient: ({ children, ...props }) =>
      React.createElement(
        View,
        { ...props, testID: 'svg-linear-gradient' },
        children
      ),
    Stop: () => React.createElement(View, { testID: 'svg-stop' }),
  };
});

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

// Test utility to create context wrapper
global.createContextWrapper = (ContextProvider, value) => {
  return ({ children }) =>
    React.createElement(ContextProvider, { value }, children);
};

// Helper to mock useUIColors hook with default values
global.mockUIColors = {
  glass: {
    background: 'rgba(255, 255, 255, 0.1)',
    border: 'rgba(255, 255, 255, 0.2)',
    text: '#FFFFFF',
    accent: '#007AFF',
  },
  text: {
    primary: '#FFFFFF',
    secondary: 'rgba(255, 255, 255, 0.7)',
  },
  background: {
    primary: '#000000',
    secondary: 'rgba(0, 0, 0, 0.8)',
  },
};

// Mock useUIColors hook globally
jest.mock('./src/hooks/useUIColors.hook', () => ({
  useUIColors: () => global.mockUIColors,
}));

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

// Mock utils directory
jest.mock('./src/utils/idGenerator', () => ({
  generateId: jest.fn(
    type =>
      `mock_${type}_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`
  ),
  generateUUID: jest.fn(
    () => 'mock-uuid-' + Math.random().toString(36).substr(2, 9)
  ),
  generateShortId: jest.fn(() => Math.random().toString(36).substr(2, 8)),
  isValidId: jest.fn(() => true),
  getIdTimestamp: jest.fn(() => new Date()),
  generateDateId: jest.fn(type => `mock_date_${type}_${Date.now()}`),
}));

// HapticFeedback utility is mocked per-test as needed

// Enhanced react-native-reanimated mock for worklet support
jest.mock('react-native-reanimated', () => {
  const Reanimated = require('react-native-reanimated/mock');

  // The mock for `call` immediately calls the callback which is incorrect
  // So we override it with a no-op
  Reanimated.default.call = () => {};

  // Enhanced mocking for better worklet support
  Reanimated.useSharedValue = value => ({ value });
  Reanimated.useAnimatedStyle = styleFunction => {
    try {
      if (typeof styleFunction === 'function') {
        return styleFunction();
      }
      return {};
    } catch (error) {
      return {};
    }
  };
  Reanimated.useAnimatedGestureHandler = () => ({});
  Reanimated.withTiming = (value, config, callback) => {
    if (callback) {
      setTimeout(() => callback(true), 0);
    }
    return value;
  };
  Reanimated.withSpring = (value, config, callback) => {
    if (callback) {
      setTimeout(() => callback(true), 0);
    }
    return value;
  };
  Reanimated.runOnJS = fn => fn;
  Reanimated.interpolate = (value, inputRange, outputRange) => {
    // Simple linear interpolation for testing
    return outputRange[0];
  };

  return Reanimated;
});

// Mock timers - REMOVED global fake timers (dangerous for async tests)
// Use jest.useFakeTimers() in individual test files when needed
