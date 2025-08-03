import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { ClubFilter, UserLocation } from '../types/sport';
import {
  useSportsClubs,
  useCreateSportsClub,
  useJoinSportsClub,
} from '../hooks/useTRPC.hook';
import GlassCard from '../components/ui/layout/Card';

const SportTRPCScreen: React.FC = () => {
  // State management
  const [userLocation] = useState<UserLocation | null>(null);
  const [activeFilter] = useState<ClubFilter>({});
  const [showMyClubs, setShowMyClubs] = useState(false);

  // tRPC hooks
  const {
    data: clubsData,
    isLoading,
    error,
    refetch,
  } = useSportsClubs({
    ...activeFilter,
    location: userLocation?.coordinates,
  });

  const createClub = useCreateSportsClub();
  const joinClub = useJoinSportsClub();

  // Helper function to check if user is member of a club
  const isUserMember = (club: {
    memberCount?: number;
    maxMembers?: number;
  }): boolean => {
    // Since tRPC response doesn't include full member details,
    // we'll use a placeholder logic based on available data
    return (
      (club.memberCount || 0) > 0 &&
      (club.memberCount || 0) < (club.maxMembers || 20)
    );
  };

  // Extract clubs data
  const clubs = clubsData?.data?.clubs || [];
  const nearbyClubs = clubs.filter(club => !isUserMember(club));
  const myClubs = clubs.filter(club => isUserMember(club));

  // Subtle haptic feedback utility
  const subtleHaptic = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Refresh handler
  const onRefresh = useCallback(async () => {
    subtleHaptic();
    await refetch();
  }, [refetch]);

  // Club join handler
  const handleJoinClub = useCallback(
    (club: { id: string; name: string }) => {
      subtleHaptic();

      Alert.alert('Join Club', `Join ${club.name}?`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Join',
          onPress: () => {
            joinClub.mutate({
              clubId: club.id,
              membershipData: {
                introduction: 'Looking forward to joining!',
                skillLevel: 'beginner',
                availability: [],
                goals: ['Stay active and meet new people'],
                experience: 'New to the sport',
              },
            });
          },
        },
      ]);
    },
    [joinClub]
  );

  // Create club handler (placeholder)
  const handleCreateClub = useCallback(() => {
    subtleHaptic();
    // For demo purposes - in real app would open modal
    createClub.mutate({
      name: 'My New Club',
      description: 'A great place to stay active',
      sportType: 'fitness',
      locationDescription: 'Local gym',
      locationCountry: 'US',
      locationCity: 'San Francisco',
      locationWard: 'Downtown',
      latitude: 37.7749,
      longitude: -122.4194,
      isPublic: true,
      maxMembers: 20,
    });
  }, [createClub]);

  // Filter toggle
  const handleFilterToggle = useCallback(() => {
    subtleHaptic();
    setShowMyClubs(!showMyClubs);
  }, [showMyClubs]);

  if (error) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <View style={styles.errorContainer}>
          <GlassCard variant="lighter" depth={3} style={styles.errorCard}>
            <Ionicons
              name="warning-outline"
              size={48}
              color="rgba(255, 255, 255, 0.6)"
            />
            <Text style={styles.errorTitle}>Unable to load clubs</Text>
            <Text style={styles.errorText}>
              {error.message || 'Please check your connection and try again'}
            </Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => refetch()}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </GlassCard>
        </View>
      </View>
    );
  }

  const displayClubs = showMyClubs ? myClubs : nearbyClubs;

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Header Controls */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={[
              styles.filterButton,
              showMyClubs && styles.filterButtonActive,
            ]}
            onPress={handleFilterToggle}
          >
            <Ionicons
              name={showMyClubs ? 'people' : 'location'}
              size={20}
              color={showMyClubs ? '#6366F1' : 'rgba(255, 255, 255, 0.8)'}
            />
            <Text
              style={[
                styles.filterButtonText,
                showMyClubs && styles.filterButtonTextActive,
              ]}
            >
              {showMyClubs
                ? `My Clubs (${myClubs.length})`
                : `Nearby (${nearbyClubs.length})`}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.createButton}
            onPress={handleCreateClub}
            disabled={createClub.isLoading}
          >
            <Ionicons name="add" size={20} color="#FFFFFF" />
            <Text style={styles.createButtonText}>
              {createClub.isLoading ? 'Creating...' : 'Create'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Clubs List */}
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={onRefresh}
            tintColor="rgba(255, 255, 255, 0.8)"
            colors={['#6366F1']}
          />
        }
      >
        {displayClubs.length > 0 ? (
          <>
            {displayClubs.map(club => (
              <GlassCard
                key={club.id}
                variant="default"
                depth={2}
                style={styles.clubCard}
              >
                <View style={styles.clubHeader}>
                  <View style={styles.clubInfo}>
                    <Text style={styles.clubName}>{club.name}</Text>
                    <Text style={styles.clubSport}>{club.sportType}</Text>
                  </View>
                  <View style={styles.clubMeta}>
                    <Text style={styles.clubMembers}>
                      {club.memberCount || 0} members
                    </Text>
                    <View style={styles.clubDistance}>
                      <Ionicons
                        name="location-outline"
                        size={12}
                        color="rgba(255, 255, 255, 0.6)"
                      />
                      <Text style={styles.clubDistanceText}>
                        {club.location?.description || 'Location TBD'}
                      </Text>
                    </View>
                  </View>
                </View>

                <Text style={styles.clubDescription} numberOfLines={2}>
                  {club.description ||
                    'Join us for regular activities and great community!'}
                </Text>

                <View style={styles.clubFooter}>
                  <View style={styles.clubTags}>
                    <View style={styles.clubTag}>
                      <Text style={styles.clubTagText}>
                        {club.isPublic ? 'Public' : 'Private'}
                      </Text>
                    </View>
                    {/* Meeting times not available in current API response */}
                  </View>

                  {!isUserMember(club) && (
                    <TouchableOpacity
                      style={[
                        styles.joinButton,
                        joinClub.isLoading && styles.joinButtonDisabled,
                      ]}
                      onPress={() => handleJoinClub(club)}
                      disabled={joinClub.isLoading}
                    >
                      <Text style={styles.joinButtonText}>
                        {joinClub.isLoading ? 'Joining...' : 'Join'}
                      </Text>
                    </TouchableOpacity>
                  )}

                  {isUserMember(club) && (
                    <View style={styles.memberBadge}>
                      <Ionicons
                        name="checkmark-circle"
                        size={16}
                        color="#30D158"
                      />
                      <Text style={styles.memberBadgeText}>Member</Text>
                    </View>
                  )}
                </View>
              </GlassCard>
            ))}
          </>
        ) : (
          /* Empty State */
          <GlassCard variant="lighter" depth={3} style={styles.emptyCard}>
            <View style={styles.emptyState}>
              <Ionicons
                name={showMyClubs ? 'people-outline' : 'location-outline'}
                size={64}
                color="rgba(255, 255, 255, 0.5)"
              />
              <Text style={styles.emptyTitle}>
                {showMyClubs ? 'No clubs joined yet' : 'No nearby clubs found'}
              </Text>
              <Text style={styles.emptyDescription}>
                {showMyClubs
                  ? 'Join some clubs to see them here'
                  : 'Be the first to create a club in your area'}
              </Text>
              <TouchableOpacity
                style={styles.emptyButton}
                onPress={showMyClubs ? handleFilterToggle : handleCreateClub}
              >
                <Text style={styles.emptyButtonText}>
                  {showMyClubs ? 'Find Clubs' : 'Create Club'}
                </Text>
              </TouchableOpacity>
            </View>
          </GlassCard>
        )}

        {/* Health Check for Backend */}
        <View style={styles.debugInfo}>
          <Text style={styles.debugText}>
            Loaded {clubs.length} clubs via tRPC
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    gap: 8,
  },
  filterButtonActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.8)',
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#6366F1',
    gap: 6,
  },
  createButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  clubCard: {
    padding: 20,
    marginBottom: 16,
  },
  clubHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  clubInfo: {
    flex: 1,
  },
  clubName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  clubSport: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    textTransform: 'capitalize',
  },
  clubMeta: {
    alignItems: 'flex-end',
  },
  clubMembers: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    marginBottom: 4,
  },
  clubDistance: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  clubDistanceText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  clubDescription: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    lineHeight: 20,
    marginBottom: 16,
  },
  clubFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  clubTags: {
    flexDirection: 'row',
    gap: 8,
    flex: 1,
  },
  clubTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  clubTagText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  joinButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#6366F1',
  },
  joinButtonDisabled: {
    backgroundColor: 'rgba(99, 102, 241, 0.5)',
  },
  joinButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  memberBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(48, 209, 88, 0.2)',
  },
  memberBadgeText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#30D158',
  },
  emptyCard: {
    padding: 32,
    marginTop: 32,
  },
  emptyState: {
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  emptyButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    backgroundColor: '#6366F1',
  },
  emptyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  errorCard: {
    padding: 32,
    alignItems: 'center',
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    backgroundColor: '#6366F1',
  },
  retryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  debugInfo: {
    marginTop: 32,
    marginBottom: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  debugText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.5)',
    textAlign: 'center',
  },
});

export default SportTRPCScreen;
