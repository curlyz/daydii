/**
 * Global type declarations for React Native environment
 * This file ensures all React Native and browser globals are properly typed
 */

// React Native development mode global - avoid conflicts
declare global {
  var __DEV__: boolean;
}

// React Native performance API - extend existing interface
declare global {
  // Extend existing Performance interface if it exists
  interface Performance {
    now(): number;
  }

  // Declare performance variable if it doesn't exist
  var performance: Performance | undefined;
}

// Timer and Animation frame globals - React Native specific
declare global {
  function requestAnimationFrame(callback: (timestamp: number) => void): number;
  function cancelAnimationFrame(handle: number): void;

  // React Native timer types - ensure compatibility across environments
  function setTimeout(
    handler: (...args: unknown[]) => void,
    timeout?: number
  ): ReturnType<typeof setTimeout>;
  function setInterval(
    handler: (...args: unknown[]) => void,
    timeout?: number
  ): ReturnType<typeof setInterval>;
  function clearTimeout(handle?: ReturnType<typeof setTimeout>): void;
  function clearInterval(handle?: ReturnType<typeof setInterval>): void;
}

// React Native specific globals without conflicts
declare global {
  var __turboModuleProxy: unknown;
  var nativeFabricUIManager:
    | {
        [key: string]: unknown;
      }
    | undefined;
  var HermesInternal:
    | {
        getInstrumentedStats(): {
          js_VMExperiments: number;
          js_numGCs: number;
          js_gcCPUTime: number;
          js_gcTime: number;
          js_totalAllocatedBytes: number;
          js_allocatedBytes: number;
          js_heapSize: number;
          js_mallocSizeEstimate: number;
          js_vaSize: number;
          js_markStackOverflows: number;
        };
        getRuntimeProperties(): {
          'OSS Release Version': string;
          Build: string;
          'Bytecode Version': number;
        };
        [key: string]: unknown;
      }
    | undefined;
  var __metro_require__: ((moduleId: number) => unknown) | undefined;
  var __d:
    | ((
        factory: () => unknown,
        moduleId: number,
        dependencyMap?: readonly number[]
      ) => void)
    | undefined;
}

// Keyboard event types for React Native
declare namespace Keyboard {
  interface KeyboardEvent {
    endCoordinates: {
      height: number;
      screenX: number;
      screenY: number;
      width: number;
    };
    startCoordinates?: {
      height: number;
      screenX: number;
      screenY: number;
      width: number;
    };
    duration?: number;
    easing?: string;
  }

  interface KeyboardEventListener {
    (event: KeyboardEvent): void;
  }

  interface KeyboardStatic {
    addListener(
      eventType:
        | 'keyboardDidShow'
        | 'keyboardDidHide'
        | 'keyboardWillShow'
        | 'keyboardWillHide',
      listener: KeyboardEventListener
    ): {
      remove(): void;
    };
    removeListener(
      eventType:
        | 'keyboardDidShow'
        | 'keyboardDidHide'
        | 'keyboardWillShow'
        | 'keyboardWillHide',
      listener: KeyboardEventListener
    ): void;
    removeAllListeners(
      eventType?:
        | 'keyboardDidShow'
        | 'keyboardDidHide'
        | 'keyboardWillShow'
        | 'keyboardWillHide'
    ): void;
    dismiss(): void;
  }
}

// Make Keyboard available globally
declare const Keyboard: Keyboard.KeyboardStatic;

// React Native Metro module resolution helpers
declare module '*.png' {
  const value: number;
  export = value;
}

declare module '*.jpg' {
  const value: number;
  export = value;
}

declare module '*.jpeg' {
  const value: number;
  export = value;
}

declare module '*.gif' {
  const value: number;
  export = value;
}

declare module '*.svg' {
  const value: number;
  export = value;
}

// Fix for React Native Animated component type issues
declare module 'react-native' {
  namespace Animated {
    // Override Animated component types to fix JSX compilation issues
    const View: typeof import('react-native').Animated.View;
    const ScrollView: typeof import('react-native').Animated.ScrollView;
    const Text: typeof import('react-native').Animated.Text;
    const Image: typeof import('react-native').Animated.Image;
    const FlatList: typeof import('react-native').Animated.FlatList;
    const SectionList: typeof import('react-native').Animated.SectionList;
  }
}

// React Native Device Info module declaration
declare module 'react-native-device-info' {
  interface DeviceInfo {
    getUniqueId(): string;
    getSystemName(): string;
    getSystemVersion(): string;
    getModel(): string;
    getDeviceId(): string;
    getBundleId(): string;
    getVersion(): string;
    getBuildNumber(): string;
    isEmulator(): Promise<boolean>;
    isTablet(): boolean;
    hasNotch(): boolean;
    hasDynamicIsland(): boolean;
    getFreeDiskStorage(): Promise<number>;
    getTotalDiskCapacity(): Promise<number>;
    getTotalMemory(): Promise<number>;
    getUsedMemory(): Promise<number>;
  }

  const DeviceInfo: DeviceInfo;
  export default DeviceInfo;
}

// Ensure this file is treated as a module to make global declarations work
export {};
