import React, {
  createContext,
  useState,
  useContext,
  useCallback,
  ReactNode,
  useRef,
} from 'react';
import { View, StyleSheet } from 'react-native';
import GlassAlert, {
  AlertSeverity,
  AlertPosition,
} from '../components/ui/feedback/Alert';
import GlassToast, { ToastData } from '../components/ui/feedback/Toast';

export interface AlertData {
  id: string;
  title?: string;
  message: string;
  severity?: AlertSeverity;
  position?: AlertPosition;
  duration?: number;
  dismissible?: boolean;
  showIcon?: boolean;
  onDismiss?: () => void;
}

export interface NotificationContextType {
  // Alert methods
  showAlert: (alert: Omit<AlertData, 'id'>) => string;
  hideAlert: (id: string) => void;
  hideAllAlerts: () => void;

  // Toast methods
  showToast: (toast: Omit<ToastData, 'id'>) => string;
  hideToast: (id: string) => void;
  hideAllToasts: () => void;

  // Convenience methods
  showSuccess: (
    message: string,
    title?: string,
    options?: Partial<Omit<AlertData, 'id' | 'message' | 'title' | 'severity'>>
  ) => string;
  showError: (
    message: string,
    title?: string,
    options?: Partial<Omit<AlertData, 'id' | 'message' | 'title' | 'severity'>>
  ) => string;
  showWarning: (
    message: string,
    title?: string,
    options?: Partial<Omit<AlertData, 'id' | 'message' | 'title' | 'severity'>>
  ) => string;
  showInfo: (
    message: string,
    title?: string,
    options?: Partial<Omit<AlertData, 'id' | 'message' | 'title' | 'severity'>>
  ) => string;

  // Toast convenience methods
  toastSuccess: (
    message: string,
    title?: string,
    options?: Partial<Omit<ToastData, 'id' | 'message' | 'title' | 'severity'>>
  ) => string;
  toastError: (
    message: string,
    title?: string,
    options?: Partial<Omit<ToastData, 'id' | 'message' | 'title' | 'severity'>>
  ) => string;
  toastWarning: (
    message: string,
    title?: string,
    options?: Partial<Omit<ToastData, 'id' | 'message' | 'title' | 'severity'>>
  ) => string;
  toastInfo: (
    message: string,
    title?: string,
    options?: Partial<Omit<ToastData, 'id' | 'message' | 'title' | 'severity'>>
  ) => string;

  // Queue management
  clearAll: () => void;
  getActiveNotifications: () => { alerts: AlertData[]; toasts: ToastData[] };
}

const NotificationContext = createContext<NotificationContextType | undefined>(
  undefined
);

export interface NotificationProviderProps {
  children: ReactNode;
  maxAlerts?: number;
  maxToasts?: number;
  defaultAlertDuration?: number;
  defaultToastDuration?: number;
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({
  children,
  maxAlerts = 3,
  maxToasts = 5,
  defaultAlertDuration = 0, // No auto-dismiss for alerts by default
  defaultToastDuration = 4000,
}) => {
  const [alerts, setAlerts] = useState<AlertData[]>([]);
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const alertIdCounter = useRef(0);
  const toastIdCounter = useRef(0);

  const generateAlertId = useCallback(() => {
    alertIdCounter.current += 1;
    return `alert-${alertIdCounter.current}`;
  }, []);

  const generateToastId = useCallback(() => {
    toastIdCounter.current += 1;
    return `toast-${toastIdCounter.current}`;
  }, []);

  // Alert methods
  const showAlert = useCallback(
    (alertData: Omit<AlertData, 'id'>) => {
      const id = generateAlertId();
      const newAlert: AlertData = {
        ...alertData,
        id,
        duration: alertData.duration ?? defaultAlertDuration,
      };

      setAlerts(currentAlerts => {
        const updatedAlerts = [...currentAlerts, newAlert];
        // Limit number of alerts and remove oldest if exceeded
        if (updatedAlerts.length > maxAlerts) {
          return updatedAlerts.slice(-maxAlerts);
        }
        return updatedAlerts;
      });

      return id;
    },
    [generateAlertId, defaultAlertDuration, maxAlerts]
  );

  const hideAlert = useCallback((id: string) => {
    setAlerts(currentAlerts => currentAlerts.filter(alert => alert.id !== id));
  }, []);

  const hideAllAlerts = useCallback(() => {
    setAlerts([]);
  }, []);

  // Toast methods
  const showToast = useCallback(
    (toastData: Omit<ToastData, 'id'>) => {
      const id = generateToastId();
      const newToast: ToastData = {
        ...toastData,
        id,
        duration: toastData.duration ?? defaultToastDuration,
      };

      setToasts(currentToasts => {
        const updatedToasts = [...currentToasts, newToast];
        // Limit number of toasts and remove oldest if exceeded
        if (updatedToasts.length > maxToasts) {
          return updatedToasts.slice(-maxToasts);
        }
        return updatedToasts;
      });

      return id;
    },
    [generateToastId, defaultToastDuration, maxToasts]
  );

  const hideToast = useCallback((id: string) => {
    setToasts(currentToasts => currentToasts.filter(toast => toast.id !== id));
  }, []);

  const hideAllToasts = useCallback(() => {
    setToasts([]);
  }, []);

  // Convenience methods for alerts
  const showSuccess = useCallback(
    (
      message: string,
      title?: string,
      options?: Partial<
        Omit<AlertData, 'id' | 'message' | 'title' | 'severity'>
      >
    ) => {
      const alertData: Omit<AlertData, 'id'> = {
        message,
        severity: 'success',
        ...options,
      };
      if (title !== undefined) {
        alertData.title = title;
      }
      return showAlert(alertData);
    },
    [showAlert]
  );

  const showError = useCallback(
    (
      message: string,
      title?: string,
      options?: Partial<
        Omit<AlertData, 'id' | 'message' | 'title' | 'severity'>
      >
    ) => {
      const alertData: Omit<AlertData, 'id'> = {
        message,
        severity: 'error',
        ...options,
      };
      if (title !== undefined) {
        alertData.title = title;
      }
      return showAlert(alertData);
    },
    [showAlert]
  );

  const showWarning = useCallback(
    (
      message: string,
      title?: string,
      options?: Partial<
        Omit<AlertData, 'id' | 'message' | 'title' | 'severity'>
      >
    ) => {
      const alertData: Omit<AlertData, 'id'> = {
        message,
        severity: 'warning',
        ...options,
      };
      if (title !== undefined) {
        alertData.title = title;
      }
      return showAlert(alertData);
    },
    [showAlert]
  );

  const showInfo = useCallback(
    (
      message: string,
      title?: string,
      options?: Partial<
        Omit<AlertData, 'id' | 'message' | 'title' | 'severity'>
      >
    ) => {
      const alertData: Omit<AlertData, 'id'> = {
        message,
        severity: 'info',
        ...options,
      };
      if (title !== undefined) {
        alertData.title = title;
      }
      return showAlert(alertData);
    },
    [showAlert]
  );

  // Convenience methods for toasts
  const toastSuccess = useCallback(
    (
      message: string,
      title?: string,
      options?: Partial<
        Omit<ToastData, 'id' | 'message' | 'title' | 'severity'>
      >
    ) => {
      const toastData: Omit<ToastData, 'id'> = {
        message,
        severity: 'success',
        ...options,
      };
      if (title !== undefined) {
        toastData.title = title;
      }
      return showToast(toastData);
    },
    [showToast]
  );

  const toastError = useCallback(
    (
      message: string,
      title?: string,
      options?: Partial<
        Omit<ToastData, 'id' | 'message' | 'title' | 'severity'>
      >
    ) => {
      const toastData: Omit<ToastData, 'id'> = {
        message,
        severity: 'error',
        ...options,
      };
      if (title !== undefined) {
        toastData.title = title;
      }
      return showToast(toastData);
    },
    [showToast]
  );

  const toastWarning = useCallback(
    (
      message: string,
      title?: string,
      options?: Partial<
        Omit<ToastData, 'id' | 'message' | 'title' | 'severity'>
      >
    ) => {
      const toastData: Omit<ToastData, 'id'> = {
        message,
        severity: 'warning',
        ...options,
      };
      if (title !== undefined) {
        toastData.title = title;
      }
      return showToast(toastData);
    },
    [showToast]
  );

  const toastInfo = useCallback(
    (
      message: string,
      title?: string,
      options?: Partial<
        Omit<ToastData, 'id' | 'message' | 'title' | 'severity'>
      >
    ) => {
      const toastData: Omit<ToastData, 'id'> = {
        message,
        severity: 'info',
        ...options,
      };
      if (title !== undefined) {
        toastData.title = title;
      }
      return showToast(toastData);
    },
    [showToast]
  );

  // Queue management
  const clearAll = useCallback(() => {
    setAlerts([]);
    setToasts([]);
  }, []);

  const getActiveNotifications = useCallback(() => {
    return { alerts, toasts };
  }, [alerts, toasts]);

  const contextValue: NotificationContextType = {
    showAlert,
    hideAlert,
    hideAllAlerts,
    showToast,
    hideToast,
    hideAllToasts,
    showSuccess,
    showError,
    showWarning,
    showInfo,
    toastSuccess,
    toastError,
    toastWarning,
    toastInfo,
    clearAll,
    getActiveNotifications,
  };

  return (
    <NotificationContext.Provider value={contextValue}>
      {children}

      {/* Render Alerts */}
      <View style={styles.alertContainer} pointerEvents="box-none">
        {alerts.map(alert => (
          <GlassAlert
            key={alert.id}
            {...alert}
            visible={true}
            onDismiss={() => {
              alert.onDismiss?.();
              hideAlert(alert.id);
            }}
          />
        ))}
      </View>

      {/* Render Toasts */}
      <View style={styles.toastContainer} pointerEvents="box-none">
        {toasts.map((toast, index) => (
          <GlassToast
            key={toast.id}
            {...toast}
            visible={true}
            onDismiss={() => hideToast(toast.id)}
            style={index > 0 ? styles.marginBottom8 : styles.marginBottom0}
          />
        ))}
      </View>
    </NotificationContext.Provider>
  );
};

// Hook to use the notification context
export const useNotification = (): NotificationContextType => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error(
      'useNotification must be used within a NotificationProvider'
    );
  }
  return context;
};

// Hook for alert-specific operations
export const useAlert = () => {
  const {
    showAlert,
    hideAlert,
    hideAllAlerts,
    showSuccess,
    showError,
    showWarning,
    showInfo,
  } = useNotification();

  return {
    showAlert,
    hideAlert,
    hideAllAlerts,
    showSuccess,
    showError,
    showWarning,
    showInfo,
  };
};

// Hook for toast-specific operations
export const useToast = () => {
  const {
    showToast,
    hideToast,
    hideAllToasts,
    toastSuccess,
    toastError,
    toastWarning,
    toastInfo,
  } = useNotification();

  return {
    showToast,
    hideToast,
    hideAllToasts,
    success: toastSuccess,
    error: toastError,
    warning: toastWarning,
    info: toastInfo,
  };
};

const styles = StyleSheet.create({
  alertContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
  },
  toastContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9998,
  },
  marginBottom8: {
    marginBottom: 8,
  },
  marginBottom0: {
    marginBottom: 0,
  },
});

export default NotificationProvider;
