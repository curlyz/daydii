import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useBackground } from '../contexts/Background.context';
import { useShakeDetection } from '../hooks/useShakeDetection.hook';
import { useMusicPlayer } from '../contexts/MusicPlayer.context';
import { MusicDownloadManager } from '../components/integrations/MusicDownloadManager';
import { MusicAsset } from '../services/data/LocalStore.service';
import { getMusicByCategory } from '../services/audio/MusicLibrary.service';
import GlassCard from '../components/ui/layout/Card';

const HealingScreen: React.FC = () => {
  // Tab navigator handles gradient changes
  const { setBackground } = useBackground();
  const { play, pause, state, getProgress, formatTime } = useMusicPlayer();

  const [showMusicManager, setShowMusicManager] = useState(false);
  const [healingMusic] = useState<MusicAsset[]>(() =>
    getMusicByCategory('healing')
  );

  // 🔥 SHAKE FOR HEALING COLORS! - DISABLED DUE TO BACKGROUND CRASHES
  // useShakeDetection({
  //   threshold: 1.3,
  //   debounce: 1200, // Slower for peaceful healing vibes
  //   onShake: () => {
  //     if (__DEV__)
  //       console.log('🌸 SHAKE in HealingScreen! New healing colors...');
  //     setBackground('healing');
  //   },
  // });

  const handlePlayMusic = async (asset: MusicAsset) => {
    try {
      await play(asset);
    } catch (error) {
      console.error('❌ Failed to play music:', error);
    }
  };

  return (
    <ScrollView
      style={styles.screenContent}
      showsVerticalScrollIndicator={false}
    >
      <StatusBar style="light" />

      {/* Music Player Controls */}
      {state.currentTrack && (
        <GlassCard variant="lighter" depth={3} style={styles.musicPlayerCard}>
          <View style={styles.musicPlayerHeader}>
            <View style={styles.musicPlayerInfo}>
              <Text style={styles.musicPlayerTitle}>
                {state.currentTrack.title}
              </Text>
              <Text style={styles.musicPlayerArtist}>
                {state.currentTrack.artist}
              </Text>
            </View>
            <View style={styles.musicPlayerControls}>
              <TouchableOpacity
                onPress={() => (state.isPlaying ? pause() : play())}
                style={styles.playButton}
              >
                <Ionicons
                  name={state.isPlaying ? 'pause' : 'play'}
                  size={24}
                  color="#FFFFFF"
                />
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${getProgress() * 100}%` },
                ]}
              />
            </View>
            <View style={styles.timeContainer}>
              <Text style={styles.timeText}>{formatTime(state.position)}</Text>
              <Text style={styles.timeText}>{formatTime(state.duration)}</Text>
            </View>
          </View>
        </GlassCard>
      )}

      <View style={styles.content}>
        <GlassCard variant="lighter" depth={3} style={styles.card}>
          <Text style={styles.cardTitle}>Mindful Moment</Text>
          <Text style={styles.cardContent}>
            Take a deep breath. You are exactly where you need to be right now.
          </Text>
          <View style={styles.breathingIndicator}>
            <Text style={styles.breathingText}>
              Breathe in... Breathe out...
            </Text>
          </View>
        </GlassCard>

        <GlassCard variant="default" depth={2} style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Healing Sounds</Text>
            <TouchableOpacity
              onPress={() => setShowMusicManager(!showMusicManager)}
              style={styles.musicToggleButton}
            >
              <Ionicons
                name={showMusicManager ? 'chevron-up' : 'musical-notes'}
                size={20}
                color="#FFFFFF"
              />
            </TouchableOpacity>
          </View>
          <Text style={styles.cardContent}>
            Immerse yourself in peaceful sounds designed for healing and
            relaxation.
          </Text>

          {!showMusicManager && (
            <View style={styles.musicPreview}>
              {healingMusic.slice(0, 2).map(music => (
                <TouchableOpacity
                  key={music.id}
                  style={styles.musicPreviewItem}
                  onPress={() => handlePlayMusic(music)}
                >
                  <Ionicons
                    name="play-circle"
                    size={24}
                    color="rgba(255, 255, 255, 0.8)"
                  />
                  <View style={styles.musicPreviewInfo}>
                    <Text style={styles.musicPreviewTitle}>{music.title}</Text>
                    <Text style={styles.musicPreviewMeta}>
                      {Math.floor(music.duration / 60)} min • {music.artist}
                    </Text>
                  </View>
                  {music.isPremium && (
                    <Ionicons name="star" size={14} color="#FFD700" />
                  )}
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={styles.viewAllButton}
                onPress={() => setShowMusicManager(true)}
              >
                <Text style={styles.viewAllText}>View All Sounds</Text>
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color="rgba(255, 255, 255, 0.7)"
                />
              </TouchableOpacity>
            </View>
          )}
        </GlassCard>

        {showMusicManager && (
          <GlassCard
            variant="default"
            depth={2}
            style={styles.musicManagerCard}
          >
            <MusicDownloadManager
              availableMusic={healingMusic}
              category="healing"
              onPlayMusic={handlePlayMusic}
            />
          </GlassCard>
        )}

        <GlassCard variant="default" depth={2} style={styles.card}>
          <Text style={styles.cardTitle}>Wellness Check</Text>
          <Text style={styles.cardContent}>
            How are you feeling today? Remember to be kind to yourself.
          </Text>
        </GlassCard>

        <GlassCard variant="default" depth={2} style={styles.card}>
          <Text style={styles.cardTitle}>Today&apos;s Intention</Text>
          <Text style={styles.cardContent}>
            &ldquo;I choose peace and allow healing into my life.&rdquo;
          </Text>
        </GlassCard>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screenContent: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 100,
  },
  card: {
    padding: 24,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  cardContent: {
    fontSize: 16,
    fontWeight: '400',
    color: '#FFFFFF',
    lineHeight: 24,
  },
  breathingIndicator: {
    marginTop: 16,
    paddingVertical: 12,
    alignItems: 'center',
  },
  breathingText: {
    fontSize: 16,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
  },

  // Music Player Styles
  musicPlayerCard: {
    margin: 16,
    padding: 16,
  },
  musicPlayerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  musicPlayerInfo: {
    flex: 1,
  },
  musicPlayerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  musicPlayerArtist: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  musicPlayerControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  playButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  progressContainer: {
    marginTop: 8,
  },
  progressBar: {
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4ADE80',
    borderRadius: 2,
  },
  timeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  timeText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
  },

  // Music Section Styles
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  musicToggleButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  musicPreview: {
    marginTop: 16,
    gap: 12,
  },
  musicPreviewItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    gap: 12,
  },
  musicPreviewInfo: {
    flex: 1,
  },
  musicPreviewTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  musicPreviewMeta: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    backgroundColor: 'rgba(255, 107, 53, 0.2)',
    borderRadius: 8,
    gap: 4,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  musicManagerCard: {
    padding: 0,
    marginBottom: 16,
  },
});

export default HealingScreen;
