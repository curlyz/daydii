import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { useDebug } from '@/contexts/Debug.context';
import { useUIColors, UIColors } from '@/hooks/useUIColors.hook';

// Types for debug components
interface DebugInfo {
  appName?: string;
  appVersion?: string;
  buildNumber?: string;
  deviceName?: string;
  deviceModel?: string;
  osName?: string;
  osVersion?: string;
  isDevice?: boolean;
  timestamp: number | string; // Allow both number and string timestamps
}

// Debug header component
const DebugHeader: React.FC<{
  colors: UIColors;
  toggleDebugMode: () => void;
}> = ({ colors, toggleDebugMode }) => (
  <View style={[styles.header, { borderBottomColor: colors.accent }]}>
    <Text style={[styles.title, { color: colors.primary }]}>DEBUG MODE</Text>
    <Pressable
      onPress={toggleDebugMode}
      style={[styles.closeButton, { backgroundColor: colors.error }]}
    >
      <Text style={styles.closeButtonText}>×</Text>
    </Pressable>
  </View>
);

// App info section component
const AppInfoSection: React.FC<{ debugInfo: DebugInfo; colors: UIColors }> = ({
  debugInfo,
  colors,
}) => (
  <View style={styles.section}>
    <Text style={[styles.sectionTitle, { color: colors.accent }]}>
      App Info
    </Text>
    <DebugRow label="Name" value={debugInfo.appName || 'N/A'} />
    <DebugRow label="Version" value={debugInfo.appVersion || 'N/A'} />
    <DebugRow label="Build" value={debugInfo.buildNumber || 'N/A'} />
  </View>
);

// Device info section component
const DeviceInfoSection: React.FC<{
  debugInfo: DebugInfo;
  colors: UIColors;
}> = ({ debugInfo, colors }) => (
  <View style={styles.section}>
    <Text style={[styles.sectionTitle, { color: colors.accent }]}>
      Device Info
    </Text>
    <DebugRow label="Name" value={debugInfo.deviceName || 'N/A'} />
    <DebugRow label="Model" value={debugInfo.deviceModel || 'N/A'} />
    <DebugRow
      label="OS"
      value={`${debugInfo.osName} ${debugInfo.osVersion}` || 'N/A'}
    />
    <DebugRow
      label="Physical Device"
      value={debugInfo.isDevice ? 'Yes' : 'No'}
    />
  </View>
);

// System info section component
const SystemInfoSection: React.FC<{
  debugInfo: DebugInfo;
  colors: UIColors;
}> = ({ debugInfo, colors }) => (
  <View style={styles.section}>
    <Text style={[styles.sectionTitle, { color: colors.accent }]}>System</Text>
    <DebugRow
      label="Timestamp"
      value={new Date(debugInfo.timestamp).toLocaleString()}
    />
  </View>
);

// Debug actions section component
const DebugActionsSection: React.FC<{
  colors: UIColors;
  showDebugAlert: () => void;
}> = ({ colors, showDebugAlert }) => (
  <View style={styles.actions}>
    <Pressable
      onPress={showDebugAlert}
      style={[styles.actionButton, { backgroundColor: colors.accent }]}
    >
      <Text style={styles.actionButtonText}>Show Alert</Text>
    </Pressable>
  </View>
);

export const DebugOverlay = () => {
  const { isDebugMode, debugInfo, toggleDebugMode, showDebugAlert } =
    useDebug();
  const colors = useUIColors();

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: withSpring(isDebugMode ? 1 : 0, { damping: 20 }),
    transform: [{ scale: withSpring(isDebugMode ? 1 : 0.8, { damping: 20 }) }],
  }));

  if (!isDebugMode || !debugInfo) {
    return null;
  }

  return (
    <Animated.View
      style={[styles.overlay, overlayStyle]}
      pointerEvents={isDebugMode ? 'auto' : 'none'}
    >
      <BlurView intensity={80} style={styles.container}>
        <DebugHeader colors={colors} toggleDebugMode={toggleDebugMode} />
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <AppInfoSection debugInfo={debugInfo} colors={colors} />
          <DeviceInfoSection debugInfo={debugInfo} colors={colors} />
          <SystemInfoSection debugInfo={debugInfo} colors={colors} />
          <DebugActionsSection
            colors={colors}
            showDebugAlert={showDebugAlert}
          />
        </ScrollView>
      </BlurView>
    </Animated.View>
  );
};

interface DebugRowProps {
  label: string;
  value: string;
}

const DebugRow = ({ label, value }: DebugRowProps) => {
  const colors = useUIColors();

  return (
    <View style={styles.row}>
      <Text style={[styles.label, { color: colors.subtle }]}>{label}:</Text>
      <Text style={styles.value} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 80,
    right: 20,
    width: 280,
    maxHeight: '70%',
    zIndex: 9999,
    borderRadius: 16,
    overflow: 'hidden',
  },
  container: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  closeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 20,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  value: {
    fontSize: 13,
    fontWeight: '400',
    flex: 2,
    textAlign: 'right',
    color: '#ffffff',
  },
  actions: {
    marginTop: 16,
  },
  actionButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },
});
