/**
 * Asset Optimization Demo Screen
 *
 * Demonstrates all asset optimization features including lazy loading,
 * compression, caching, and performance monitoring.
 */

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Switch, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';

// UI Components
import GlassCard from '@/components/ui/layout/Card';
import GlassButton from '@/components/ui/buttons/Button';
import { GlassText } from '@/components/ui/display/Typography';
import {
  OptimizedImage,
  OptimizedAvatar,
  OptimizedImageGallery,
  SkeletonLoader,
  ImageSkeletonLoader,
  GallerySkeletonLoader,
  ScreenSkeletonLoader,
} from '@/components/ui/display';

// Hooks and services
import { useAssetOptimization } from '@/hooks/useAssetOptimization';
import { assetOptimizationService } from '@/services/AssetOptimizationService';
import { useUIColors } from '@/hooks/useUIColors.hook';

// Demo data
const DEMO_IMAGES = [
  {
    id: '1',
    uri: 'https://picsum.photos/800/600?random=1',
    caption: 'High quality landscape',
  },
  {
    id: '2',
    uri: 'https://picsum.photos/800/600?random=2',
    caption: 'Urban architecture',
  },
  {
    id: '3',
    uri: 'https://picsum.photos/800/600?random=3',
    caption: 'Nature photography',
  },
  {
    id: '4',
    uri: 'https://picsum.photos/800/600?random=4',
    caption: 'Portrait style',
  },
  {
    id: '5',
    uri: 'https://picsum.photos/800/600?random=5',
    caption: 'Abstract art',
  },
  {
    id: '6',
    uri: 'https://picsum.photos/800/600?random=6',
    caption: 'Wildlife capture',
  },
];

const HERO_IMAGE = 'https://picsum.photos/1200/800?random=hero';
const AVATAR_IMAGE = 'https://picsum.photos/200/200?random=avatar';

export default function AssetOptimizationDemoScreen() {
  const uiColors = useUIColors();
  const {
    config,
    stats,
    isInitialized,
    isLowBandwidth,
    updateConfig,
    preloadAssets,
    clearCache,
    refreshStats,
    getOptimizedConfig,
  } = useAssetOptimization();

  const [showSkeletons, setShowSkeletons] = useState(false);
  const [enableLazyLoading, setEnableLazyLoading] = useState(true);
  const [enableCompression, setEnableCompression] = useState(
    config.enableCompression
  );
  const [enableCaching, setEnableCaching] = useState(config.enableCaching);
  const [showOptimizationReport, setShowOptimizationReport] = useState(false);

  // Initialize asset optimization service
  useEffect(() => {
    const initializeService = async () => {
      await assetOptimizationService.initialize();

      // Register demo assets as critical
      const demoAssetUris = [
        HERO_IMAGE,
        AVATAR_IMAGE,
        ...DEMO_IMAGES.map(img => img.uri),
      ];

      await assetOptimizationService.registerScreenAssets(
        'AssetOptimizationDemo',
        demoAssetUris
      );

      // Preload critical assets
      await assetOptimizationService.preloadScreenAssets(
        'AssetOptimizationDemo'
      );
    };

    initializeService();
  }, []);

  // Handle configuration changes
  const handleConfigChange = async (key: keyof typeof config, value: any) => {
    await updateConfig({ [key]: value });
  };

  // Show optimization report
  const showReport = async () => {
    try {
      const report = await assetOptimizationService.getOptimizationReport();

      const reportText = [
        `Total Assets: ${report.totalAssets}`,
        `Optimized Assets: ${report.optimizedAssets}`,
        `Compression Savings: ${(report.compressionSavings / 1024 / 1024).toFixed(2)} MB`,
        `Cache Hit Rate: ${(report.cacheHitRate * 100).toFixed(1)}%`,
        `Average Load Time: ${report.averageLoadTime.toFixed(0)}ms`,
        `Error Rate: ${(report.errorRate * 100).toFixed(1)}%`,
        '',
        'Recommendations:',
        ...report.recommendations.map(rec => `• ${rec}`),
      ].join('\n');

      Alert.alert('Optimization Report', reportText, [{ text: 'OK' }]);
    } catch (error) {
      Alert.alert('Error', 'Failed to generate optimization report');
    }
  };

  // Preload all demo assets
  const handlePreloadAssets = () => {
    const assets = [
      { uri: HERO_IMAGE, priority: 'high' as const },
      { uri: AVATAR_IMAGE, priority: 'high' as const },
      ...DEMO_IMAGES.map(img => ({
        uri: img.uri,
        priority: 'normal' as const,
      })),
    ];

    preloadAssets(assets);
    Alert.alert(
      'Preloading Started',
      'Demo assets are being preloaded in the background'
    );
  };

  // Clear all caches
  const handleClearCache = async () => {
    await clearCache();
    await assetOptimizationService.clearAllOptimizations();
    Alert.alert('Cache Cleared', 'All asset caches have been cleared');
  };

  if (!isInitialized) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: uiColors.background }]}
      >
        <ScreenSkeletonLoader variant="feed" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: uiColors.background }]}
    >
      <StatusBar style="light" />

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <GlassCard variant="darker" depth={2} style={styles.header}>
          <GlassText variant="title" style={styles.title}>
            Asset Optimization Demo
          </GlassText>
          <GlassText variant="body" style={styles.subtitle}>
            Showcasing lazy loading, compression, caching, and performance
            monitoring
          </GlassText>
        </GlassCard>

        {/* Status Card */}
        <GlassCard style={styles.statusCard}>
          <GlassText variant="subtitle" style={styles.sectionTitle}>
            Optimization Status
          </GlassText>

          <View style={styles.statusRow}>
            <GlassText variant="body">Preloaded Assets:</GlassText>
            <GlassText variant="body" style={styles.statusValue}>
              {stats.preloaded}
            </GlassText>
          </View>

          <View style={styles.statusRow}>
            <GlassText variant="body">Queued Assets:</GlassText>
            <GlassText variant="body" style={styles.statusValue}>
              {stats.queued}
            </GlassText>
          </View>

          <View style={styles.statusRow}>
            <GlassText variant="body">Cache Hit Rate:</GlassText>
            <GlassText variant="body" style={styles.statusValue}>
              {(stats.cacheStats.hitRate * 100).toFixed(1)}%
            </GlassText>
          </View>

          <View style={styles.statusRow}>
            <GlassText variant="body">Average Load Time:</GlassText>
            <GlassText variant="body" style={styles.statusValue}>
              {stats.performanceStats.averageLoadTime.toFixed(0)}ms
            </GlassText>
          </View>

          {isLowBandwidth && (
            <View style={styles.warningRow}>
              <GlassText variant="caption" style={styles.warningText}>
                ⚠️ Low bandwidth detected - optimization active
              </GlassText>
            </View>
          )}
        </GlassCard>

        {/* Controls Card */}
        <GlassCard style={styles.controlsCard}>
          <GlassText variant="subtitle" style={styles.sectionTitle}>
            Demo Controls
          </GlassText>

          <View style={styles.controlRow}>
            <GlassText variant="body">Show Skeletons</GlassText>
            <Switch
              value={showSkeletons}
              onValueChange={setShowSkeletons}
              trackColor={{ false: uiColors.border, true: uiColors.primary }}
              thumbColor={uiColors.cardBackground}
            />
          </View>

          <View style={styles.controlRow}>
            <GlassText variant="body">Lazy Loading</GlassText>
            <Switch
              value={enableLazyLoading}
              onValueChange={setEnableLazyLoading}
              trackColor={{ false: uiColors.border, true: uiColors.primary }}
              thumbColor={uiColors.cardBackground}
            />
          </View>

          <View style={styles.controlRow}>
            <GlassText variant="body">Compression</GlassText>
            <Switch
              value={enableCompression}
              onValueChange={value => {
                setEnableCompression(value);
                handleConfigChange('enableCompression', value);
              }}
              trackColor={{ false: uiColors.border, true: uiColors.primary }}
              thumbColor={uiColors.cardBackground}
            />
          </View>

          <View style={styles.controlRow}>
            <GlassText variant="body">Caching</GlassText>
            <Switch
              value={enableCaching}
              onValueChange={value => {
                setEnableCaching(value);
                handleConfigChange('enableCaching', value);
              }}
              trackColor={{ false: uiColors.border, true: uiColors.primary }}
              thumbColor={uiColors.cardBackground}
            />
          </View>

          <View style={styles.actionButtons}>
            <GlassButton
              variant="secondary"
              onPress={handlePreloadAssets}
              style={styles.actionButton}
            >
              Preload Assets
            </GlassButton>

            <GlassButton
              variant="secondary"
              onPress={showReport}
              style={styles.actionButton}
            >
              Show Report
            </GlassButton>

            <GlassButton
              variant="danger"
              onPress={handleClearCache}
              style={styles.actionButton}
            >
              Clear Cache
            </GlassButton>
          </View>
        </GlassCard>

        {/* Hero Image Demo */}
        <GlassCard style={styles.demoCard}>
          <GlassText variant="subtitle" style={styles.sectionTitle}>
            Hero Image (High Priority)
          </GlassText>

          {showSkeletons ? (
            <ImageSkeletonLoader aspectRatio={16 / 9} />
          ) : (
            <OptimizedImage
              source={{ uri: HERO_IMAGE }}
              aspectRatio={16 / 9}
              priority="high"
              lazy={enableLazyLoading}
              enableCache={enableCaching}
              adaptiveQuality={enableCompression}
              placeholder="skeleton"
              enablePerformanceMonitoring={true}
              style={styles.heroImage}
            />
          )}
        </GlassCard>

        {/* Avatar Demo */}
        <GlassCard style={styles.demoCard}>
          <GlassText variant="subtitle" style={styles.sectionTitle}>
            Avatar (Cached & Compressed)
          </GlassText>

          <View style={styles.avatarContainer}>
            {showSkeletons ? (
              <SkeletonLoader width={80} height={80} borderRadius={40} />
            ) : (
              <OptimizedAvatar
                source={{ uri: AVATAR_IMAGE }}
                size={80}
                priority="high"
                lazy={enableLazyLoading}
                enableCache={enableCaching}
                adaptiveQuality={enableCompression}
                initials="AO"
              />
            )}
            <View style={styles.avatarText}>
              <GlassText variant="body">Optimized Avatar</GlassText>
              <GlassText variant="caption">
                Cached • Compressed • Adaptive Quality
              </GlassText>
            </View>
          </View>
        </GlassCard>

        {/* Gallery Demo */}
        <GlassCard style={styles.demoCard}>
          <GlassText variant="subtitle" style={styles.sectionTitle}>
            Image Gallery (Lazy Loading)
          </GlassText>

          {showSkeletons ? (
            <GallerySkeletonLoader columns={2} itemCount={6} />
          ) : (
            <OptimizedImageGallery
              images={DEMO_IMAGES}
              columns={2}
              spacing={12}
              lazy={enableLazyLoading}
              priority="low"
              onImagePress={(image, index) => {
                Alert.alert(
                  'Image Pressed',
                  `${image.caption} (Index: ${index})`
                );
              }}
            />
          )}
        </GlassCard>

        {/* Performance Stats */}
        <GlassCard style={styles.statsCard}>
          <GlassText variant="subtitle" style={styles.sectionTitle}>
            Performance Metrics
          </GlassText>

          <View style={styles.statGrid}>
            <View style={styles.statItem}>
              <GlassText variant="caption">Total Loads</GlassText>
              <GlassText variant="title" style={styles.statValue}>
                {stats.performanceStats.totalLoads}
              </GlassText>
            </View>

            <View style={styles.statItem}>
              <GlassText variant="caption">Total Errors</GlassText>
              <GlassText variant="title" style={styles.statValue}>
                {stats.performanceStats.totalErrors}
              </GlassText>
            </View>

            <View style={styles.statItem}>
              <GlassText variant="caption">Cache Size</GlassText>
              <GlassText variant="title" style={styles.statValue}>
                {(stats.cacheStats.totalSize / 1024 / 1024).toFixed(1)}MB
              </GlassText>
            </View>

            <View style={styles.statItem}>
              <GlassText variant="caption">Cache Files</GlassText>
              <GlassText variant="title" style={styles.statValue}>
                {stats.cacheStats.totalFiles}
              </GlassText>
            </View>
          </View>
        </GlassCard>

        <View style={styles.bottomPadding} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    margin: 16,
    padding: 20,
    alignItems: 'center',
  },
  title: {
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    textAlign: 'center',
    opacity: 0.8,
  },
  statusCard: {
    margin: 16,
    padding: 16,
  },
  sectionTitle: {
    marginBottom: 16,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusValue: {
    fontWeight: '600',
  },
  warningRow: {
    marginTop: 12,
    padding: 12,
    backgroundColor: 'rgba(255, 165, 0, 0.1)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 165, 0, 0.3)',
  },
  warningText: {
    color: '#FFA500',
    textAlign: 'center',
  },
  controlsCard: {
    margin: 16,
    padding: 16,
  },
  controlRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  actionButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  actionButton: {
    flex: 1,
    minWidth: 100,
  },
  demoCard: {
    margin: 16,
    padding: 16,
  },
  heroImage: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  avatarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarText: {
    marginLeft: 16,
    flex: 1,
  },
  statsCard: {
    margin: 16,
    padding: 16,
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  statItem: {
    flex: 1,
    minWidth: 80,
    alignItems: 'center',
    padding: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 8,
  },
  statValue: {
    marginTop: 4,
  },
  bottomPadding: {
    height: 32,
  },
});
