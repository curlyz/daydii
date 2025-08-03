import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalDataStore } from '../../hooks/useLocalDataStore.hook';
import { MusicAsset } from '../../services/data/LocalStore.service';
import GlassCard from '../ui/layout/Card';

interface MusicDownloadManagerProps {
  availableMusic: MusicAsset[];
  category?: MusicAsset['category'];
  onPlayMusic?: (asset: MusicAsset) => void;
}

export const MusicDownloadManager: React.FC<MusicDownloadManagerProps> = ({
  availableMusic,
  category,
  onPlayMusic,
}) => {
  const {
    downloadMusic,
    downloadedMusic,
    isDownloading,
    isDownloaded,
    deleteMusic,
    downloadProgress,
    storageStats,
    cleanupStorage,
    isLoading,
    error,
    refreshData,
  } = useLocalDataStore(category);

  const [showDownloaded, setShowDownloaded] = useState(false);

  const handleDownload = async (asset: MusicAsset) => {
    if (isDownloading(asset.id)) return;

    const success = await downloadMusic(asset);
    if (success) {
      Alert.alert(
        'Download Complete',
        `${asset.title} is now available offline`,
        [{ text: 'OK' }]
      );
    }
  };

  const handleDelete = (asset: MusicAsset) => {
    Alert.alert(
      'Delete Music',
      `Are you sure you want to delete "${asset.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const success = await deleteMusic(asset.id);
            if (success) {
              Alert.alert('Deleted', `${asset.title} has been removed`);
            }
          },
        },
      ]
    );
  };

  const handleCleanup = () => {
    Alert.alert(
      'Clean Up Storage',
      'This will remove old and unused music files to free up space.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clean Up',
          onPress: async () => {
            await cleanupStorage();
            Alert.alert('Cleanup Complete', 'Storage has been optimized');
          },
        },
      ]
    );
  };

  const formatFileSize = (bytes: number): string => {
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(1)} MB`;
  };

  const formatDuration = (seconds?: number): string => {
    if (!seconds) return '--:--';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getCategoryIcon = (cat: MusicAsset['category']) => {
    switch (cat) {
      case 'sleep':
        return 'moon';
      case 'focus':
        return 'eye';
      case 'healing':
        return 'heart';
      case 'ambient':
        return 'cloudy';
      default:
        return 'musical-notes';
    }
  };

  const renderMusicItem = ({ item }: { item: MusicAsset }) => {
    const downloaded = isDownloaded(item.id);
    const downloading = isDownloading(item.id);
    const progress = downloadProgress.get(item.id);

    return (
      <GlassCard style={styles.musicCard}>
        <View style={styles.musicHeader}>
          <View style={styles.musicInfo}>
            <View style={styles.musicTitleRow}>
              <Ionicons
                name={getCategoryIcon(item.category)}
                size={16}
                color="rgba(255, 255, 255, 0.7)"
              />
              <Text style={styles.musicTitle}>{item.title}</Text>
              {item.isPremium && (
                <Ionicons name="star" size={14} color="#FFD700" />
              )}
            </View>
            {item.artist && (
              <Text style={styles.musicArtist}>{item.artist}</Text>
            )}
            <View style={styles.musicMeta}>
              <Text style={styles.metaText}>
                {formatDuration(item.duration)} •{' '}
                {formatFileSize(item.fileSize)}
              </Text>
            </View>
          </View>

          <View style={styles.musicActions}>
            {downloaded ? (
              <View style={styles.actionGroup}>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => onPlayMusic?.(item)}
                >
                  <Ionicons name="play" size={20} color="#4ADE80" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => handleDelete(item)}
                >
                  <Ionicons name="trash" size={18} color="#EF4444" />
                </TouchableOpacity>
              </View>
            ) : downloading ? (
              <View style={styles.downloadingContainer}>
                <ActivityIndicator size="small" color="#FFD700" />
                {progress && (
                  <Text style={styles.progressText}>
                    {Math.round(progress.progress * 100)}%
                  </Text>
                )}
              </View>
            ) : (
              <TouchableOpacity
                style={styles.downloadButton}
                onPress={() => handleDownload(item)}
              >
                <Ionicons name="download" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {downloading && progress && (
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${progress.progress * 100}%` },
                ]}
              />
            </View>
          </View>
        )}
      </GlassCard>
    );
  };

  const musicToShow = showDownloaded ? downloadedMusic : availableMusic;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Music Library</Text>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={[
              styles.toggleButton,
              showDownloaded && styles.toggleButtonActive,
            ]}
            onPress={() => setShowDownloaded(!showDownloaded)}
          >
            <Ionicons
              name={showDownloaded ? 'cloud-done' : 'cloud-download'}
              size={16}
              color={showDownloaded ? '#4ADE80' : 'rgba(255, 255, 255, 0.7)'}
            />
            <Text
              style={[
                styles.toggleText,
                showDownloaded && styles.toggleTextActive,
              ]}
            >
              {showDownloaded ? 'Downloaded' : 'Available'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Storage Stats */}
      {storageStats && (
        <GlassCard style={styles.statsCard}>
          <View style={styles.statsHeader}>
            <Text style={styles.statsTitle}>Storage</Text>
            <TouchableOpacity
              style={styles.cleanupButton}
              onPress={handleCleanup}
            >
              <Ionicons name="refresh" size={14} color="#FFFFFF" />
              <Text style={styles.cleanupText}>Clean Up</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.statsRow}>
            <Text style={styles.statsLabel}>Music Downloaded:</Text>
            <Text style={styles.statsValue}>
              {storageStats.musicCount} files
            </Text>
          </View>

          <View style={styles.statsRow}>
            <Text style={styles.statsLabel}>Space Used:</Text>
            <Text style={styles.statsValue}>
              {formatFileSize(storageStats.usedSize)}
            </Text>
          </View>

          <View style={styles.storageBar}>
            <View
              style={[
                styles.storageBarFill,
                {
                  width: `${Math.min(
                    (storageStats.usedSize / (500 * 1024 * 1024)) * 100,
                    100
                  )}%`,
                },
              ]}
            />
          </View>
        </GlassCard>
      )}

      {/* Error Message */}
      {error && (
        <GlassCard style={styles.errorCard}>
          <View style={styles.errorContent}>
            <Ionicons name="warning" size={20} color="#EF4444" />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={refreshData}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        </GlassCard>
      )}

      {/* Music List */}
      <FlatList
        data={musicToShow}
        renderItem={renderMusicItem}
        keyExtractor={item => item.id}
        style={styles.musicList}
        showsVerticalScrollIndicator={false}
        refreshing={isLoading}
        onRefresh={refreshData}
        ListEmptyComponent={() => (
          <View style={styles.emptyContainer}>
            <Ionicons
              name={showDownloaded ? 'cloud-done' : 'musical-notes'}
              size={48}
              color="rgba(255, 255, 255, 0.3)"
            />
            <Text style={styles.emptyTitle}>
              {showDownloaded ? 'No Downloaded Music' : 'No Music Available'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {showDownloaded
                ? 'Download some music to listen offline'
                : 'Check back later for new music'}
            </Text>
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    gap: 4,
  },
  toggleButtonActive: {
    backgroundColor: 'rgba(74, 222, 128, 0.2)',
  },
  toggleText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    fontWeight: '500',
  },
  toggleTextActive: {
    color: '#4ADE80',
  },
  statsCard: {
    padding: 16,
    marginBottom: 16,
  },
  statsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  cleanupButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    gap: 4,
  },
  cleanupText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  statsLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  statsValue: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  storageBar: {
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 2,
    marginTop: 8,
    overflow: 'hidden',
  },
  storageBarFill: {
    height: '100%',
    backgroundColor: '#4ADE80',
    borderRadius: 2,
  },
  errorCard: {
    padding: 16,
    marginBottom: 16,
  },
  errorContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    color: '#EF4444',
  },
  retryButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderRadius: 6,
  },
  retryText: {
    fontSize: 12,
    color: '#EF4444',
    fontWeight: '500',
  },
  musicList: {
    flex: 1,
  },
  musicCard: {
    padding: 16,
    marginBottom: 12,
  },
  musicHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  musicInfo: {
    flex: 1,
    marginRight: 12,
  },
  musicTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  musicTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    flex: 1,
  },
  musicArtist: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 4,
  },
  musicMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.5)',
  },
  musicActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  downloadButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 107, 53, 0.8)',
  },
  downloadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressText: {
    fontSize: 12,
    color: '#FFD700',
    fontWeight: '500',
  },
  progressContainer: {
    marginTop: 12,
  },
  progressBar: {
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFD700',
    borderRadius: 2,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    lineHeight: 20,
  },
});
