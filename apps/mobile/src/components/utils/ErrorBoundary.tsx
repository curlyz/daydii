import React, { Component, ReactNode } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
// import { analytics } from '@/services/analytics'; // TODO: Implement error reporting analytics
import { logger } from '@/services/logger';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
  errorInfo?: React.ErrorInfo;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    logger.error('React Error Boundary caught crash', error, {
      component_stack: errorInfo.componentStack,
      error_boundary: true,
    });

    this.setState({
      error,
      errorInfo,
    });
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <View style={styles.container}>
          <Text style={styles.title}>💥 App Crashed</Text>
          <Text style={styles.subtitle}>Something went wrong</Text>

          <ScrollView style={styles.errorContainer}>
            <Text style={styles.errorText}>
              {this.state.error?.name}: {this.state.error?.message}
            </Text>

            {__DEV__ && this.state.error?.stack && (
              <Text style={styles.stackTrace}>{this.state.error.stack}</Text>
            )}

            {__DEV__ && this.state.errorInfo?.componentStack && (
              <Text style={styles.componentStack}>
                Component Stack:
                {this.state.errorInfo.componentStack}
              </Text>
            )}
          </ScrollView>

          <Text style={styles.instruction}>
            Close and reopen the app to continue
          </Text>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    padding: 20,
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#EF4444',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    marginBottom: 20,
  },
  errorContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 8,
    padding: 16,
    maxHeight: 400,
    marginBottom: 20,
  },
  errorText: {
    fontSize: 14,
    color: '#FCA5A5',
    fontFamily: 'monospace',
    marginBottom: 12,
  },
  stackTrace: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    fontFamily: 'monospace',
    marginBottom: 12,
  },
  componentStack: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.5)',
    fontFamily: 'monospace',
  },
  instruction: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    marginTop: 20,
  },
});
