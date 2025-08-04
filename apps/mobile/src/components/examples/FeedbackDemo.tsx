import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import {
  Alert as GlassAlert,
  Toast as GlassToast,
  ActivityIndicator as GlassActivityIndicator,
  ProgressCircle as GlassProgressCircle,
  Badge as GlassNotificationBadge,
} from '../ui/feedback';
import { RefreshControl as GlassRefreshControl } from '../ui/interactive';
import GlassCard from '../ui/layout/Card';

// Custom hook to manage progress animation
const useProgressAnimation = () => {
  const [progress, setProgress] = useState(0.65);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress(prev => {
        const newProgress = prev + 0.1;
        return newProgress > 1 ? 0.1 : newProgress;
      });
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  return progress;
};

// Custom hook to manage refresh state
const useRefreshControl = () => {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
    }, 2000);
  };

  return { refreshing, handleRefresh };
};

// Demo section wrapper component
const DemoSection: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children,
}) => (
  <GlassCard style={styles.section}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {children}
  </GlassCard>
);

// Alert section component
const AlertSection: React.FC<{
  showAlert: boolean;
  setShowAlert: (value: boolean) => void;
}> = ({ showAlert, setShowAlert }) => (
  <DemoSection title="Glass Alerts">
    <View style={styles.row}>
      <TouchableOpacity
        style={styles.button}
        onPress={() => setShowAlert(true)}
      >
        <Text style={styles.buttonText}>Show Alert</Text>
      </TouchableOpacity>
    </View>
    <GlassAlert
      visible={showAlert}
      title="Success!"
      message="Your action was completed successfully."
      severity="success"
      position="top"
      onDismiss={() => setShowAlert(false)}
      duration={3000}
      showIcon={true}
    />
  </DemoSection>
);

// Toast section component
const ToastSection: React.FC<{
  showToast: boolean;
  setShowToast: (value: boolean) => void;
}> = ({ showToast, setShowToast }) => (
  <DemoSection title="Glass Toasts">
    <View style={styles.row}>
      <TouchableOpacity
        style={styles.button}
        onPress={() => setShowToast(true)}
      >
        <Text style={styles.buttonText}>Show Toast</Text>
      </TouchableOpacity>
    </View>
    <GlassToast
      id="demo-toast"
      visible={showToast}
      title="Notification"
      message="This is a swipe-to-dismiss toast notification with progress bar."
      severity="info"
      position="bottom"
      onDismiss={() => setShowToast(false)}
      duration={4000}
      showIcon={true}
    />
  </DemoSection>
);

// Badge section component
const BadgeSection: React.FC<{
  notificationCount: number;
  setNotificationCount: (fn: (prev: number) => number) => void;
}> = ({ notificationCount, setNotificationCount }) => (
  <DemoSection title="Glass Badges">
    <View style={styles.badgeRow}>
      <View style={styles.badgeContainer}>
        <View style={styles.mockButton}>
          <Text style={styles.mockButtonText}>Messages</Text>
        </View>
        <GlassNotificationBadge count={notificationCount} />
      </View>
      <View style={styles.spacer} />
      <View style={styles.badgeContainer}>
        <View style={styles.mockAvatar} />
        <GlassNotificationBadge count={1} variant="success" size="small" />
      </View>
      <View style={styles.spacer} />
      <GlassNotificationBadge
        count={0}
        showZero={false}
        variant="success"
        size="small"
      />
    </View>
    <TouchableOpacity
      style={styles.button}
      onPress={() => setNotificationCount(prev => prev + 1)}
    >
      <Text style={styles.buttonText}>Add Notification</Text>
    </TouchableOpacity>
  </DemoSection>
);

// Activity indicator section component
const ActivityIndicatorSection: React.FC<{
  isLoading: boolean;
  setIsLoading: (value: boolean) => void;
}> = ({ isLoading, setIsLoading }) => (
  <DemoSection title="Activity Indicators">
    <View style={styles.row}>
      <GlassActivityIndicator
        type="spinner"
        size="small"
        variant="info"
        animating={true}
      />
      <GlassActivityIndicator
        type="dots"
        size="medium"
        variant="success"
        animating={true}
      />
      <GlassActivityIndicator
        type="pulse"
        size="large"
        variant="warning"
        animating={true}
        showLabel={true}
        label="Loading..."
      />
    </View>
    <View style={styles.spacer} />
    <TouchableOpacity
      style={styles.button}
      onPress={() => setIsLoading(!isLoading)}
    >
      <Text style={styles.buttonText}>
        {isLoading ? 'Stop' : 'Start'} Loading
      </Text>
    </TouchableOpacity>
    {isLoading && (
      <GlassActivityIndicator
        type="bounce"
        size="medium"
        variant="error"
        animating={isLoading}
        showLabel={true}
        label="Processing..."
      />
    )}
  </DemoSection>
);

// Progress circle section component
const ProgressCircleSection: React.FC<{ progress: number }> = ({
  progress,
}) => (
  <DemoSection title="Progress Circles">
    <View style={styles.row}>
      <GlassProgressCircle
        progress={progress}
        size="small"
        variant="success"
        showPercentage={true}
        animated={true}
      />
      <GlassProgressCircle
        progress={progress}
        size="medium"
        variant="info"
        showPercentage={true}
        showLabel={true}
        label="Upload"
        animated={true}
      />
      <GlassProgressCircle
        progress={-1}
        size="large"
        variant="warning"
        showPercentage={false}
        showLabel={true}
        label="Processing"
        animated={true}
      />
    </View>
    <View style={styles.progressInfo}>
      <Text style={styles.progressText}>
        Progress: {Math.round(progress * 100)}%
      </Text>
    </View>
  </DemoSection>
);

// Refresh control info section component
const RefreshControlSection: React.FC<{ refreshing: boolean }> = ({
  refreshing,
}) => (
  <DemoSection title="Pull to Refresh">
    <Text style={styles.infoText}>
      Pull down from the top of the screen to see the glass refresh control in
      action. The current implementation uses a rotating glass indicator.
    </Text>
    <View style={styles.refreshStatus}>
      <Text style={styles.statusText}>
        Status: {refreshing ? 'Refreshing...' : 'Ready'}
      </Text>
    </View>
  </DemoSection>
);

const FeedbackDemo: React.FC = () => {
  const [showAlert, setShowAlert] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [notificationCount, setNotificationCount] = useState(3);
  const [isLoading, setIsLoading] = useState(false);

  const progress = useProgressAnimation();
  const { refreshing, handleRefresh } = useRefreshControl();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <GlassRefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          variant="info"
          animationType="rotate"
        />
      }
    >
      <AlertSection showAlert={showAlert} setShowAlert={setShowAlert} />
      <ToastSection showToast={showToast} setShowToast={setShowToast} />
      <BadgeSection
        notificationCount={notificationCount}
        setNotificationCount={setNotificationCount}
      />
      <ActivityIndicatorSection
        isLoading={isLoading}
        setIsLoading={setIsLoading}
      />
      <ProgressCircleSection progress={progress} />
      <RefreshControlSection refreshing={refreshing} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  section: {
    marginBottom: 24,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 16,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 16,
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  badgeContainer: {
    position: 'relative',
    alignItems: 'center',
  },
  mockButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  mockButtonText: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 14,
    fontWeight: '500',
  },
  mockAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 122, 255, 0.3)',
    borderWidth: 2,
    borderColor: 'rgba(0, 122, 255, 0.5)',
  },
  button: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: 'rgba(0, 122, 255, 0.2)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 122, 255, 0.4)',
    alignSelf: 'center',
  },
  buttonText: {
    color: '#007AFF',
    fontSize: 14,
    fontWeight: '600',
  },
  spacer: {
    width: 16,
    height: 16,
  },
  progressInfo: {
    alignItems: 'center',
    marginTop: 16,
  },
  progressText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    fontWeight: '500',
  },
  infoText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 16,
  },
  refreshStatus: {
    alignItems: 'center',
  },
  statusText: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default FeedbackDemo;
