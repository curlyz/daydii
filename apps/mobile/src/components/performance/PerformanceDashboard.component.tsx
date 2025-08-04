/**
 * PERFORMANCE ANALYTICS DASHBOARD COMPONENT
 *
 * Comprehensive performance monitoring dashboard with real-time metrics,
 * historical trending, alerting status, and actionable insights.
 *
 * Features:
 * - Real-time performance metrics display
 * - Historical trend charts
 * - Alert status and management
 * - Memory leak detection status
 * - FPS and animation performance tracking
 * - Startup performance analysis
 * - Actionable performance recommendations
 * - Export and reporting capabilities
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import type { JSX } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Dimensions,
  Platform,
} from 'react-native';
import { performanceMonitor } from '@/services/performance/PerformanceMonitor.service';
import { memoryLeakDetector } from '@/services/performance/MemoryLeakDetector.service';
import { startupMonitor } from '@/services/performance/StartupMonitor.service';
import { fpsMonitor } from '@/services/performance/FPSMonitor.service';
import { performanceAlerting } from '@/services/performance/PerformanceAlerting.service';
import { useUIColors } from '@/hooks/useUIColors.hook';
import { analytics } from '@/services/analytics/PostHog.service';
import { logger } from '@/services/logger';

// ===== INTERFACES =====

interface DashboardTab {
  id: string;
  title: string;
  icon: string;
  color: string;
}

interface MetricCard {
  title: string;
  value: string | number;
  unit?: string;
  trend?: 'up' | 'down' | 'stable';
  status: 'good' | 'warning' | 'critical';
  description?: string;
}

interface ChartData {
  labels: string[];
  values: number[];
  color: string;
}

// ===== PERFORMANCE DASHBOARD COMPONENT =====

const PerformanceDashboard: React.FC = () => {
  const uiColors = useUIColors();
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [refreshing, setRefreshing] = useState(false);
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  // Dashboard tabs
  const tabs: DashboardTab[] = [
    { id: 'overview', title: 'Overview', icon: '📊', color: uiColors.primary },
    { id: 'memory', title: 'Memory', icon: '🧠', color: '#FF6B6B' },
    { id: 'performance', title: 'FPS', icon: '📈', color: '#4ECDC4' },
    { id: 'startup', title: 'Startup', icon: '🚀', color: '#45B7D1' },
    { id: 'alerts', title: 'Alerts', icon: '🚨', color: '#FFA07A' },
  ];

  useEffect(() => {
    initializeDashboard();
  }, []);

  useEffect(() => {
    if (isInitialized) {
      loadDashboardData();

      // Auto-refresh every 30 seconds
      const interval = setInterval(loadDashboardData, 30000);
      return () => clearInterval(interval);
    }
  }, [isInitialized, loadDashboardData]);

  const initializeDashboard = async (): Promise<void> => {
    try {
      // Initialize all performance monitoring services
      await Promise.all([
        performanceMonitor.initialize(),
        memoryLeakDetector.initialize(),
        startupMonitor.initialize(),
        fpsMonitor.initialize(),
        performanceAlerting.initialize(),
      ]);

      setIsInitialized(true);

      analytics.track('performance_dashboard_opened', {
        platform: Platform.OS,
      });
    } catch (error) {
      logger.error(
        'Failed to initialize performance dashboard',
        error as Error
      );
      Alert.alert(
        'Dashboard Error',
        'Failed to initialize performance monitoring. Some features may not work correctly.',
        [{ text: 'OK' }]
      );
    }
  };

  const loadDashboardData = useCallback(async (): Promise<void> => {
    if (!isInitialized) {
      return;
    }

    try {
      const [
        performanceSummary,
        memoryMetrics,
        startupMetrics,
        fpsMetrics,
        alertStats,
        leakSuspects,
      ] = await Promise.all([
        performanceMonitor.getPerformanceSummary(),
        memoryLeakDetector.getMemorySnapshots(),
        startupMonitor.getStartupSummary(),
        fpsMonitor.getAllFPSMetrics(),
        performanceAlerting.getAlertStats(),
        memoryLeakDetector.getActiveLeakSuspects(),
      ]);

      setDashboardData({
        performance: performanceSummary,
        memory: {
          snapshots: memoryMetrics.slice(-20), // Last 20 snapshots
          leakSuspects,
        },
        startup: startupMetrics,
        fps: {
          metrics: fpsMetrics.slice(-20), // Last 20 measurements
          current: fpsMonitor.getCurrentFPSMetrics(),
        },
        alerts: alertStats,
      });
    } catch (error) {
      logger.error('Failed to load dashboard data', error as Error);
    }
  }, [isInitialized]);

  const handleRefresh = async (): Promise<void> => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  };

  const generateReport = (): void => {
    try {
      const reports = [
        performanceMonitor.generateReport(),
        memoryLeakDetector.generateLeakReport(),
        startupMonitor.generateStartupReport(),
        fpsMonitor.generateFPSReport(),
        performanceAlerting.generateAlertingReport(),
      ];

      const fullReport = `
COMPREHENSIVE PERFORMANCE REPORT
================================
Generated: ${new Date().toLocaleString()}
Platform: ${Platform.OS}

${reports.join('\n\n' + '='.repeat(50) + '\n\n')}
      `.trim();

      // In a real app, this would export or share the report
      if (__DEV__) {
        logger.debug('Performance Report Generated', { fullReport });
      }

      Alert.alert(
        'Report Generated',
        'Performance report has been generated and logged.',
        [{ text: 'OK' }]
      );

      analytics.track('performance_report_generated', {
        report_sections: reports.length,
      });
    } catch (error) {
      logger.error('Failed to generate report', error as Error);
      Alert.alert('Error', 'Failed to generate performance report.');
    }
  };

  // Render methods for different tabs
  const renderOverviewTab = (): JSX.Element => {
    if (!dashboardData) {
      return <LoadingView />;
    }

    const overviewMetrics: MetricCard[] = [
      {
        title: 'Overall Score',
        value: dashboardData.performance.performanceScore,
        unit: '/100',
        status:
          dashboardData.performance.performanceScore > 80
            ? 'good'
            : dashboardData.performance.performanceScore > 60
              ? 'warning'
              : 'critical',
        description: 'Overall app performance score',
      },
      {
        title: 'Memory Usage',
        value: dashboardData.performance.memoryUsage,
        unit: 'MB',
        trend:
          dashboardData.performance.memoryTrend === 'increasing'
            ? 'up'
            : dashboardData.performance.memoryTrend === 'decreasing'
              ? 'down'
              : 'stable',
        status:
          dashboardData.performance.memoryUsage > 200
            ? 'critical'
            : dashboardData.performance.memoryUsage > 150
              ? 'warning'
              : 'good',
        description: 'Current memory consumption',
      },
      {
        title: 'Average FPS',
        value: dashboardData.fps.current?.fps || 0,
        status:
          (dashboardData.fps.current?.fps || 0) > 55
            ? 'good'
            : (dashboardData.fps.current?.fps || 0) > 45
              ? 'warning'
              : 'critical',
        description: 'Current frame rate',
      },
      {
        title: 'Active Alerts',
        value: dashboardData.alerts.activeAlerts,
        status:
          dashboardData.alerts.activeAlerts === 0
            ? 'good'
            : dashboardData.alerts.activeAlerts < 3
              ? 'warning'
              : 'critical',
        description: 'Unresolved performance issues',
      },
    ];

    return (
      <View style={styles.tabContent}>
        <Text style={[styles.sectionTitle, { color: uiColors.text.primary }]}>
          Performance Overview
        </Text>

        <View style={styles.metricsGrid}>
          {overviewMetrics.map((metric, index) => (
            <MetricCardComponent
              key={index}
              metric={metric}
              uiColors={uiColors}
            />
          ))}
        </View>

        {dashboardData.memory.leakSuspects.length > 0 && (
          <View
            style={[
              styles.alertSection,
              { backgroundColor: uiColors.surface.primary },
            ]}
          >
            <Text style={[styles.alertTitle, { color: uiColors.error }]}>
              🚨 Memory Leak Suspects:{' '}
              {dashboardData.memory.leakSuspects.length}
            </Text>
            {dashboardData.memory.leakSuspects
              .slice(0, 3)
              .map((suspect, index) => (
                <Text
                  key={index}
                  style={[styles.alertText, { color: uiColors.text.primary }]}
                >
                  • {suspect.name} ({suspect.suspicionScore}% suspicion)
                </Text>
              ))}
          </View>
        )}

        <TouchableOpacity
          style={[styles.reportButton, { backgroundColor: uiColors.primary }]}
          onPress={generateReport}
        >
          <Text style={[styles.reportButtonText, { color: uiColors.surface }]}>
            📊 Generate Full Report
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderMemoryTab = (): JSX.Element => {
    if (!dashboardData) {
      return <LoadingView />;
    }

    const memoryChart: ChartData = {
      labels: dashboardData.memory.snapshots.map((_, index) => `${index + 1}`),
      values: dashboardData.memory.snapshots.map(
        snapshot => snapshot.totalMemory
      ),
      color: '#FF6B6B',
    };

    return (
      <View style={styles.tabContent}>
        <Text style={[styles.sectionTitle, { color: uiColors.text }]}>
          Memory Analysis
        </Text>

        <View
          style={[styles.chartContainer, { backgroundColor: uiColors.surface }]}
        >
          <Text style={[styles.chartTitle, { color: uiColors.text }]}>
            Memory Usage Trend (Last 20 measurements)
          </Text>
          <SimpleLineChart data={memoryChart} uiColors={uiColors} />
        </View>

        <View style={styles.leakSuspectsSection}>
          <Text style={[styles.sectionTitle, { color: uiColors.text }]}>
            Memory Leak Suspects
          </Text>
          {dashboardData.memory.leakSuspects.length === 0 ? (
            <Text
              style={[styles.noDataText, { color: uiColors.textSecondary }]}
            >
              ✅ No memory leaks detected
            </Text>
          ) : (
            dashboardData.memory.leakSuspects.map((suspect, index) => (
              <View
                key={index}
                style={[
                  styles.suspectCard,
                  { backgroundColor: uiColors.surface },
                ]}
              >
                <Text style={[styles.suspectName, { color: uiColors.text }]}>
                  {suspect.name}
                </Text>
                <Text
                  style={[
                    styles.suspectDetails,
                    { color: uiColors.textSecondary },
                  ]}
                >
                  Suspicion: {suspect.suspicionScore}% | Impact:{' '}
                  {suspect.memoryImpact}MB
                </Text>
                <Text style={[styles.suspectType, { color: uiColors.primary }]}>
                  Type: {suspect.type}
                </Text>
              </View>
            ))
          )}
        </View>
      </View>
    );
  };

  const renderFPSTab = (): JSX.Element => {
    if (!dashboardData) {
      return <LoadingView />;
    }

    const fpsChart: ChartData = {
      labels: dashboardData.fps.metrics.map((_, index) => `${index + 1}`),
      values: dashboardData.fps.metrics.map(metric => metric.fps),
      color: '#4ECDC4',
    };

    const currentFPS = dashboardData.fps.current;
    const avgFPS =
      dashboardData.fps.metrics.length > 0
        ? dashboardData.fps.metrics.reduce((sum, m) => sum + m.fps, 0) /
          dashboardData.fps.metrics.length
        : 0;

    return (
      <View style={styles.tabContent}>
        <Text style={[styles.sectionTitle, { color: uiColors.text }]}>
          FPS Performance
        </Text>

        <View style={styles.metricsRow}>
          <View
            style={[styles.metricBox, { backgroundColor: uiColors.surface }]}
          >
            <Text style={[styles.metricValue, { color: uiColors.text }]}>
              {currentFPS?.fps || 0}
            </Text>
            <Text
              style={[styles.metricLabel, { color: uiColors.textSecondary }]}
            >
              Current FPS
            </Text>
          </View>
          <View
            style={[styles.metricBox, { backgroundColor: uiColors.surface }]}
          >
            <Text style={[styles.metricValue, { color: uiColors.text }]}>
              {avgFPS.toFixed(1)}
            </Text>
            <Text
              style={[styles.metricLabel, { color: uiColors.textSecondary }]}
            >
              Average FPS
            </Text>
          </View>
          <View
            style={[styles.metricBox, { backgroundColor: uiColors.surface }]}
          >
            <Text style={[styles.metricValue, { color: uiColors.text }]}>
              {currentFPS?.jankFrames || 0}
            </Text>
            <Text
              style={[styles.metricLabel, { color: uiColors.textSecondary }]}
            >
              Jank Frames
            </Text>
          </View>
        </View>

        <View
          style={[styles.chartContainer, { backgroundColor: uiColors.surface }]}
        >
          <Text style={[styles.chartTitle, { color: uiColors.text }]}>
            FPS Trend (Last 20 measurements)
          </Text>
          <SimpleLineChart data={fpsChart} uiColors={uiColors} />
        </View>

        {currentFPS && currentFPS.fps < 45 && (
          <View
            style={[styles.alertSection, { backgroundColor: uiColors.surface }]}
          >
            <Text style={[styles.alertTitle, { color: uiColors.error }]}>
              ⚠️ Low FPS Detected
            </Text>
            <Text style={[styles.alertText, { color: uiColors.text }]}>
              Current FPS ({currentFPS.fps}) is below recommended levels.
            </Text>
            <Text style={[styles.alertText, { color: uiColors.text }]}>
              • Check for heavy animations or UI blocking operations
            </Text>
            <Text style={[styles.alertText, { color: uiColors.text }]}>
              • Consider optimizing recent code changes
            </Text>
          </View>
        )}
      </View>
    );
  };

  const renderStartupTab = (): JSX.Element => {
    if (!dashboardData) {
      return <LoadingView />;
    }

    const startup = dashboardData.startup;

    return (
      <View style={styles.tabContent}>
        <Text style={[styles.sectionTitle, { color: uiColors.text }]}>
          Startup Performance
        </Text>

        <View style={styles.metricsRow}>
          <View
            style={[styles.metricBox, { backgroundColor: uiColors.surface }]}
          >
            <Text style={[styles.metricValue, { color: uiColors.text }]}>
              {startup.averageColdStart}ms
            </Text>
            <Text
              style={[styles.metricLabel, { color: uiColors.textSecondary }]}
            >
              Cold Start
            </Text>
          </View>
          <View
            style={[styles.metricBox, { backgroundColor: uiColors.surface }]}
          >
            <Text style={[styles.metricValue, { color: uiColors.text }]}>
              {startup.averageWarmStart}ms
            </Text>
            <Text
              style={[styles.metricLabel, { color: uiColors.textSecondary }]}
            >
              Warm Start
            </Text>
          </View>
        </View>

        <View
          style={[styles.trendIndicator, { backgroundColor: uiColors.surface }]}
        >
          <Text style={[styles.trendTitle, { color: uiColors.text }]}>
            Startup Trend: {startup.startupTrend}
          </Text>
          <Text
            style={[
              styles.trendIcon,
              {
                color:
                  startup.startupTrend === 'improving'
                    ? '#4CAF50'
                    : startup.startupTrend === 'degrading'
                      ? '#F44336'
                      : '#FFC107',
              },
            ]}
          >
            {startup.startupTrend === 'improving'
              ? '📈'
              : startup.startupTrend === 'degrading'
                ? '📉'
                : '➡️'}
          </Text>
        </View>

        {startup.commonBottlenecks.length > 0 && (
          <View
            style={[
              styles.bottlenecksSection,
              { backgroundColor: uiColors.surface },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: uiColors.text }]}>
              Identified Bottlenecks
            </Text>
            {startup.commonBottlenecks.map((bottleneck, index) => (
              <Text
                key={index}
                style={[styles.bottleneckText, { color: uiColors.error }]}
              >
                • {bottleneck}
              </Text>
            ))}
          </View>
        )}

        {startup.recommendedOptimizations.length > 0 && (
          <View
            style={[
              styles.optimizationsSection,
              { backgroundColor: uiColors.surface },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: uiColors.text }]}>
              Recommended Optimizations
            </Text>
            {startup.recommendedOptimizations.map((optimization, index) => (
              <Text
                key={index}
                style={[styles.optimizationText, { color: uiColors.primary }]}
              >
                💡 {optimization}
              </Text>
            ))}
          </View>
        )}
      </View>
    );
  };

  const renderAlertsTab = (): JSX.Element => {
    if (!dashboardData) {
      return <LoadingView />;
    }

    const alerts = dashboardData.alerts;
    const activeAlerts = performanceAlerting.getActiveAlerts();

    return (
      <View style={styles.tabContent}>
        <Text style={[styles.sectionTitle, { color: uiColors.text }]}>
          Performance Alerts
        </Text>

        <View style={styles.alertStatsGrid}>
          <View
            style={[
              styles.alertStatCard,
              { backgroundColor: uiColors.surface },
            ]}
          >
            <Text style={[styles.alertStatValue, { color: uiColors.text }]}>
              {alerts.activeAlerts}
            </Text>
            <Text
              style={[styles.alertStatLabel, { color: uiColors.textSecondary }]}
            >
              Active
            </Text>
          </View>
          <View
            style={[
              styles.alertStatCard,
              { backgroundColor: uiColors.surface },
            ]}
          >
            <Text style={[styles.alertStatValue, { color: uiColors.text }]}>
              {alerts.totalAlerts}
            </Text>
            <Text
              style={[styles.alertStatLabel, { color: uiColors.textSecondary }]}
            >
              Total
            </Text>
          </View>
          <View
            style={[
              styles.alertStatCard,
              { backgroundColor: uiColors.surface },
            ]}
          >
            <Text style={[styles.alertStatValue, { color: uiColors.text }]}>
              {Math.round(alerts.averageResolutionTime / 1000)}s
            </Text>
            <Text
              style={[styles.alertStatLabel, { color: uiColors.textSecondary }]}
            >
              Avg Resolution
            </Text>
          </View>
        </View>

        {activeAlerts.length === 0 ? (
          <View
            style={[
              styles.noAlertsSection,
              { backgroundColor: uiColors.surface },
            ]}
          >
            <Text style={[styles.noAlertsText, { color: uiColors.success }]}>
              ✅ No active performance alerts
            </Text>
          </View>
        ) : (
          <View style={styles.activeAlertsSection}>
            <Text style={[styles.sectionTitle, { color: uiColors.text }]}>
              Active Alerts
            </Text>
            {activeAlerts.slice(0, 5).map((alert, index) => (
              <View
                key={index}
                style={[
                  styles.alertCard,
                  { backgroundColor: uiColors.surface },
                ]}
              >
                <View style={styles.alertHeader}>
                  <Text
                    style={[
                      styles.alertSeverity,
                      {
                        color:
                          alert.severity === 'critical'
                            ? '#F44336'
                            : alert.severity === 'high'
                              ? '#FF9800'
                              : alert.severity === 'medium'
                                ? '#FFC107'
                                : '#4CAF50',
                      },
                    ]}
                  >
                    {alert.severity.toUpperCase()}
                  </Text>
                  <Text
                    style={[styles.alertSource, { color: uiColors.primary }]}
                  >
                    {alert.source}
                  </Text>
                </View>
                <Text style={[styles.alertMessage, { color: uiColors.text }]}>
                  {alert.message}
                </Text>
                <Text
                  style={[styles.alertTime, { color: uiColors.textSecondary }]}
                >
                  {new Date(alert.timestamp).toLocaleTimeString()}
                </Text>
              </View>
            ))}
          </View>
        )}

        {alerts.topIssues.length > 0 && (
          <View
            style={[
              styles.topIssuesSection,
              { backgroundColor: uiColors.surface },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: uiColors.text }]}>
              Most Common Issues
            </Text>
            {alerts.topIssues.map((issue, index) => (
              <View key={index} style={styles.issueRow}>
                <Text style={[styles.issueType, { color: uiColors.text }]}>
                  {issue.type}
                </Text>
                <Text style={[styles.issueCount, { color: uiColors.primary }]}>
                  {issue.count}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>
    );
  };

  const renderTabContent = (): JSX.Element => {
    switch (activeTab) {
      case 'overview':
        return renderOverviewTab();
      case 'memory':
        return renderMemoryTab();
      case 'performance':
        return renderFPSTab();
      case 'startup':
        return renderStartupTab();
      case 'alerts':
        return renderAlertsTab();
      default:
        return renderOverviewTab();
    }
  };

  if (!isInitialized) {
    return <LoadingView />;
  }

  return (
    <View style={[styles.container, { backgroundColor: uiColors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: uiColors.surface }]}>
        <Text style={[styles.headerTitle, { color: uiColors.text }]}>
          Performance Dashboard
        </Text>
        <TouchableOpacity onPress={handleRefresh} disabled={refreshing}>
          <Text style={[styles.refreshButton, { color: uiColors.primary }]}>
            {refreshing ? '⏳' : '🔄'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tab Navigation */}
      <View style={[styles.tabBar, { backgroundColor: uiColors.surface }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {tabs.map(tab => (
            <TouchableOpacity
              key={tab.id}
              style={[
                styles.tab,
                activeTab === tab.id && { backgroundColor: tab.color },
              ]}
              onPress={() => setActiveTab(tab.id)}
            >
              <Text style={styles.tabIcon}>{tab.icon}</Text>
              <Text
                style={[
                  styles.tabTitle,
                  {
                    color:
                      activeTab === tab.id ? '#FFFFFF' : uiColors.textSecondary,
                  },
                ]}
              >
                {tab.title}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Tab Content */}
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={uiColors.primary}
          />
        }
      >
        {renderTabContent()}
      </ScrollView>
    </View>
  );
};

// ===== HELPER COMPONENTS =====

const LoadingView: React.FC = () => (
  <View style={styles.loadingContainer}>
    <Text style={styles.loadingText}>Loading performance data...</Text>
  </View>
);

interface MetricCardProps {
  metric: MetricCard;
  uiColors: any;
}

const MetricCardComponent: React.FC<MetricCardProps> = ({
  metric,
  uiColors,
}) => (
  <View style={[styles.metricCard, { backgroundColor: uiColors.surface }]}>
    <View style={styles.metricHeader}>
      <Text style={[styles.metricTitle, { color: uiColors.text }]}>
        {metric.title}
      </Text>
      <View
        style={[
          styles.statusIndicator,
          {
            backgroundColor:
              metric.status === 'good'
                ? '#4CAF50'
                : metric.status === 'warning'
                  ? '#FFC107'
                  : '#F44336',
          },
        ]}
      />
    </View>
    <View style={styles.metricValueRow}>
      <Text style={[styles.metricValueText, { color: uiColors.text }]}>
        {metric.value}
      </Text>
      {metric.unit && (
        <Text style={[styles.metricUnit, { color: uiColors.textSecondary }]}>
          {metric.unit}
        </Text>
      )}
      {metric.trend && (
        <Text style={styles.metricTrend}>
          {metric.trend === 'up' ? '📈' : metric.trend === 'down' ? '📉' : '➡️'}
        </Text>
      )}
    </View>
    {metric.description && (
      <Text
        style={[styles.metricDescription, { color: uiColors.textSecondary }]}
      >
        {metric.description}
      </Text>
    )}
  </View>
);

interface SimpleLineChartProps {
  data: ChartData;
  uiColors: any;
}

const SimpleLineChart: React.FC<SimpleLineChartProps> = ({
  data,
  uiColors,
}) => {
  const maxValue = Math.max(...data.values);
  const minValue = Math.min(...data.values);
  const range = maxValue - minValue || 1;

  return (
    <View style={styles.chartArea}>
      <View style={styles.chartGrid}>
        {data.values.map((value, index) => {
          const height = ((value - minValue) / range) * 100;
          return (
            <View
              key={index}
              style={[
                styles.chartBar,
                {
                  height: `${height}%`,
                  backgroundColor: data.color,
                },
              ]}
            />
          );
        })}
      </View>
      <View style={styles.chartLabels}>
        <Text style={[styles.chartLabel, { color: uiColors.textSecondary }]}>
          Min: {minValue.toFixed(1)}
        </Text>
        <Text style={[styles.chartLabel, { color: uiColors.textSecondary }]}>
          Max: {maxValue.toFixed(1)}
        </Text>
      </View>
    </View>
  );
};

// ===== STYLES =====

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  refreshButton: {
    fontSize: 20,
  },
  tabBar: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 4,
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 80,
  },
  tabIcon: {
    fontSize: 16,
    marginBottom: 4,
  },
  tabTitle: {
    fontSize: 12,
    fontWeight: '500',
  },
  scrollView: {
    flex: 1,
  },
  tabContent: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 24,
  },
  metricCard: {
    width: (width - 48) / 2,
    margin: 4,
    padding: 16,
    borderRadius: 12,
    minHeight: 100,
  },
  metricHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  metricTitle: {
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  metricValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 4,
  },
  metricValueText: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  metricUnit: {
    fontSize: 14,
    marginLeft: 4,
  },
  metricTrend: {
    fontSize: 16,
    marginLeft: 8,
  },
  metricDescription: {
    fontSize: 12,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  metricBox: {
    flex: 1,
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    marginHorizontal: 4,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  metricLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  chartContainer: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 16,
  },
  chartArea: {
    height: 120,
  },
  chartGrid: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  chartBar: {
    width: 4,
    minHeight: 2,
    borderRadius: 2,
  },
  chartLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  chartLabel: {
    fontSize: 12,
  },
  alertSection: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  alertTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  alertText: {
    fontSize: 14,
    marginBottom: 4,
  },
  reportButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  reportButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
  },
  leakSuspectsSection: {
    marginTop: 20,
  },
  noDataText: {
    fontSize: 16,
    textAlign: 'center',
    padding: 20,
  },
  suspectCard: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  suspectName: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  suspectDetails: {
    fontSize: 12,
    marginBottom: 2,
  },
  suspectType: {
    fontSize: 12,
    fontWeight: '500',
  },
  trendIndicator: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  trendTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  trendIcon: {
    fontSize: 24,
  },
  bottlenecksSection: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  bottleneckText: {
    fontSize: 14,
    marginBottom: 8,
  },
  optimizationsSection: {
    padding: 16,
    borderRadius: 12,
  },
  optimizationText: {
    fontSize: 14,
    marginBottom: 8,
  },
  alertStatsGrid: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  alertStatCard: {
    flex: 1,
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    marginHorizontal: 4,
  },
  alertStatValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  alertStatLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  noAlertsSection: {
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  noAlertsText: {
    fontSize: 16,
    fontWeight: '500',
  },
  activeAlertsSection: {
    marginBottom: 20,
  },
  alertCard: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  alertSeverity: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  alertSource: {
    fontSize: 12,
    fontWeight: '500',
  },
  alertMessage: {
    fontSize: 14,
    marginBottom: 4,
  },
  alertTime: {
    fontSize: 12,
  },
  topIssuesSection: {
    padding: 16,
    borderRadius: 12,
  },
  issueRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  issueType: {
    fontSize: 14,
  },
  issueCount: {
    fontSize: 14,
    fontWeight: 'bold',
  },
});

export default PerformanceDashboard;
