import {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
} from 'react';
import { Alert } from 'react-native';
import {
  applicationName,
  nativeApplicationVersion,
  nativeBuildVersion,
} from 'expo-application';
import * as Device from 'expo-device';

interface DebugInfo {
  appName: string | null;
  appVersion: string | null;
  buildNumber: string | null;
  deviceName: string | null;
  deviceModel: string | null;
  osName: string | null;
  osVersion: string | null;
  isDevice: boolean;
  timestamp: string;
}

interface DebugContextType {
  isDebugMode: boolean;
  debugInfo: DebugInfo | null;
  toggleDebugMode: () => void;
  showDebugAlert: () => void;
}

const DebugContext = createContext<DebugContextType | undefined>(undefined);

interface DebugProviderProps {
  children: ReactNode;
}

export const DebugProvider = ({ children }: DebugProviderProps) => {
  const [isDebugMode, setIsDebugMode] = useState(false);
  const [debugInfo, setDebugInfo] = useState<DebugInfo | null>(null);

  const collectDebugInfo = useCallback(async (): Promise<DebugInfo> => {
    return {
      appName: applicationName,
      appVersion: nativeApplicationVersion,
      buildNumber: nativeBuildVersion,
      deviceName: Device.deviceName,
      deviceModel: Device.modelName,
      osName: Device.osName,
      osVersion: Device.osVersion,
      isDevice: Device.isDevice,
      timestamp: new Date().toISOString(),
    };
  }, []);

  const toggleDebugMode = useCallback(async () => {
    const newDebugMode = !isDebugMode;
    setIsDebugMode(newDebugMode);

    if (newDebugMode) {
      const info = await collectDebugInfo();
      setDebugInfo(info);
    } else {
      setDebugInfo(null);
    }
  }, [isDebugMode, collectDebugInfo]);

  const showDebugAlert = useCallback(async () => {
    const info = await collectDebugInfo();
    const debugText = `
App: ${info.appName} v${info.appVersion} (${info.buildNumber})
Device: ${info.deviceName} (${info.deviceModel})
OS: ${info.osName} ${info.osVersion}
Is Physical Device: ${info.isDevice ? 'Yes' : 'No'}
Timestamp: ${new Date(info.timestamp).toLocaleString()}
    `.trim();

    Alert.alert('Debug Information', debugText, [
      { text: 'Copy to Clipboard', onPress: () => {} },
      { text: 'Close', style: 'cancel' },
    ]);
  }, [collectDebugInfo]);

  const value: DebugContextType = {
    isDebugMode,
    debugInfo,
    toggleDebugMode,
    showDebugAlert,
  };

  return (
    <DebugContext.Provider value={value}>{children}</DebugContext.Provider>
  );
};

export const useDebug = (): DebugContextType => {
  const context = useContext(DebugContext);
  if (context === undefined) {
    throw new Error('useDebug must be used within a DebugProvider');
  }
  return context;
};
