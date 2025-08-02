import React, { useState, useEffect, useCallback } from 'react';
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
import { SportClub, SportType, ClubFilter } from '../types/sport';
import { sportController } from '../controllers/SportController';
import GlassCard from '../components/GlassCard';

const SportScreen: React.FC = () => {
  // State management
  const [nearbyClubs, setNearbyClubs] = useState<SportClub[]>([]);
  const [myClubs, setMyClubs] = useState<SportClub[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<ClubFilter>({});
  const [showMyClubs, setShowMyClubs] = useState(false);

  // Mock user ID for testing
  const MOCK_USER_ID = 'user-123';

  // Subtle haptic feedback utility
  const subtleHaptic = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Load clubs data
  const loadClubs = useCallback(async () => {
    try {
      setIsLoading(true);
      const [nearby, my] = await Promise.all([
        sportController.getNearbyClubs(undefined, activeFilter),
        sportController.getMyClubs(MOCK_USER_ID),
      ]);
      setNearbyClubs(nearby);
      setMyClubs(my);
    } catch (error) {
      console.error('Error loading clubs:', error);
      Alert.alert('Error', 'Failed to load clubs. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [activeFilter]);

  // Initial load
  useEffect(() => {
    loadClubs();
  }, [loadClubs]);

  // Refresh handler
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadClubs();
    setRefreshing(false);
  }, [loadClubs]);

  // Join club handler
  const handleJoinClub = async (clubId: string) => {
    subtleHaptic();
    try {
      const success = await sportController.joinClub({ clubId }, MOCK_USER_ID);
      if (success) {
        Alert.alert('Success', 'Successfully joined the club!');
        await loadClubs(); // Refresh data
      } else {
        Alert.alert(
          'Error',
          'Failed to join club. You might already be a member.'
        );
      }
    } catch (error) {
      console.error('Error joining club:', error);
      Alert.alert('Error', 'Failed to join club. Please try again.');
    }
  };

  // Leave club handler
  const handleLeaveClub = async (clubId: string) => {
    subtleHaptic();
    Alert.alert('Leave Club', 'Are you sure you want to leave this club?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Leave',
        style: 'destructive',
        onPress: async () => {
          try {
            const success = await sportController.leaveClub(
              clubId,
              MOCK_USER_ID
            );
            if (success) {
              Alert.alert('Success', 'Successfully left the club.');
              await loadClubs();
            } else {
              Alert.alert('Error', 'Failed to leave club.');
            }
          } catch (error) {
            console.error('Error leaving club:', error);
            Alert.alert('Error', 'Failed to leave club. Please try again.');
          }
        },
      },
    ]);
  };

  // Sport type filter
  const handleSportFilter = (sportType: SportType) => {
    subtleHaptic();
    const currentSports = activeFilter.sportTypes || [];
    const updatedSports = currentSports.includes(sportType)
      ? currentSports.filter(s => s !== sportType)
      : [...currentSports, sportType];

    setActiveFilter({
      ...activeFilter,
      sportTypes: updatedSports.length > 0 ? updatedSports : undefined,
    });
  };

  // Clear filters
  const clearFilters = () => {
    subtleHaptic();
    setActiveFilter({});
  };

  // Get sport icon
  const getSportIcon = (sportType: SportType): string => {
    const iconMap: Record<SportType, string> = {
      running: 'walk',
      cycling: 'bicycle',
      tennis: 'tennisball',
      basketball: 'basketball',
      volleyball: 'american-football',
      swimming: 'water',
      hiking: 'trail-sign',
      yoga: 'leaf',
      soccer: 'football',
      badminton: 'tennisball',
      table_tennis: 'tennisball',
      other: 'fitness',
    };
    return iconMap[sportType] || 'fitness';
  };

  // Format meeting times
  const formatMeetingTimes = (club: SportClub): string => {
    if (club.meetingTimes.length === 0) return 'Times TBD';

    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const timeStr = club.meetingTimes
      .slice(0, 2) // Show first 2 meeting times
      .map(mt => `${days[mt.dayOfWeek]} ${mt.startTime}`)
      .join(', ');

    return club.meetingTimes.length > 2 ? `${timeStr}...` : timeStr;
  };

  // Check if user is member
  const isUserMember = (club: SportClub): boolean => {
    return club.members.some(member => member.userId === MOCK_USER_ID);
  };

  // Render club card
  const renderClubCard = (club: SportClub, isMyClub: boolean = false) => (
    <GlassCard
      key={club.id}
      variant="lighter"
      depth={2}
      style={styles.clubCard}
    >
      {/* Club Header */}
      <View style={styles.clubHeader}>
        <View style={styles.clubInfo}>
          <View style={styles.clubTitleRow}>
            <Ionicons
              name={getSportIcon(club.sportType)}
              size={20}
              color="#FF6B35"
            />
            <Text style={styles.clubName}>{club.name}</Text>
          </View>
          <Text style={styles.clubDescription} numberOfLines={2}>
            {club.description}
          </Text>
        </View>
        <View style={styles.clubMeta}>
          <Text style={styles.distanceText}>
            {club.distance ? `${club.distance}km` : 'Nearby'}
          </Text>
          <Text style={styles.memberCountText}>
            👥 {club.memberCount} member{club.memberCount !== 1 ? 's' : ''}
          </Text>
        </View>
      </View>

      {/* Club Details */}
      <View style={styles.clubDetails}>
        <View style={styles.detailRow}>
          <Ionicons
            name="location-outline"
            size={14}
            color="rgba(255, 255, 255, 0.7)"
          />
          <Text style={styles.detailText}>{club.location.description}</Text>
        </View>
        <View style={styles.detailRow}>
          <Ionicons
            name="time-outline"
            size={14}
            color="rgba(255, 255, 255, 0.7)"
          />
          <Text style={styles.detailText}>{formatMeetingTimes(club)}</Text>
        </View>
        {!club.isPublic && (
          <View style={styles.detailRow}>
            <Ionicons
              name="lock-closed-outline"
              size={14}
              color="rgba(255, 255, 255, 0.7)"
            />
            <Text style={styles.detailText}>
              {club.requiresApproval ? 'Approval required' : 'Private club'}
            </Text>
          </View>
        )}
      </View>

      {/* Action Buttons */}
      <View style={styles.clubActions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.viewButton]}
          onPress={() => {
            subtleHaptic();
            Alert.alert('Club Details', `Viewing details for ${club.name}`);
          }}
          activeOpacity={0.8}
        >
          <Text style={styles.actionButtonText}>View Details</Text>
        </TouchableOpacity>

        {isMyClub ? (
          <TouchableOpacity
            style={[styles.actionButton, styles.leaveButton]}
            onPress={() => handleLeaveClub(club.id)}
            activeOpacity={0.8}
          >
            <Text style={styles.actionButtonText}>Leave</Text>
          </TouchableOpacity>
        ) : isUserMember(club) ? (
          <View style={[styles.actionButton, styles.memberButton]}>
            <Text style={styles.actionButtonText}>Member</Text>
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.actionButton, styles.joinButton]}
            onPress={() => handleJoinClub(club.id)}
            activeOpacity={0.8}
          >
            <Text style={styles.actionButtonText}>
              {club.requiresApproval ? 'Request' : 'Join'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </GlassCard>
  );

  const clubsToShow = showMyClubs ? myClubs : nearbyClubs;
  const hasActiveFilters = Object.keys(activeFilter).some(
    key => activeFilter[key as keyof ClubFilter] !== undefined
  );

  return (
    <View style={styles.screenContent}>
      <StatusBar style="light" />

      {/* Hero Section */}
      <View style={styles.heroSection}>
        <Text style={styles.heroTitle}>🏃‍♂️ Find Your Pack</Text>
        <Text style={styles.heroSubtitle}>
          Join {nearbyClubs.length} clubs near you
        </Text>
        <Text style={styles.heroMeta}>📍 Within 15 km • Updated 2 min ago</Text>
      </View>

      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <TouchableOpacity
          style={[styles.quickActionButton, styles.createButton]}
          onPress={() => {
            subtleHaptic();
            Alert.alert('Create Club', 'Create club feature coming soon!');
          }}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={18} color="#FFFFFF" />
          <Text style={styles.quickActionText}>Create</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.quickActionButton,
            showMyClubs && styles.activeQuickAction,
          ]}
          onPress={() => {
            subtleHaptic();
            setShowMyClubs(!showMyClubs);
          }}
          activeOpacity={0.8}
        >
          <Ionicons name="people" size={18} color="#FFFFFF" />
          <Text style={styles.quickActionText}>
            {showMyClubs ? 'All Clubs' : 'My Clubs'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.quickActionButton,
            hasActiveFilters && styles.activeQuickAction,
          ]}
          onPress={() => {
            subtleHaptic();
            Alert.alert('Filters', 'Advanced filtering coming soon!');
          }}
          activeOpacity={0.8}
        >
          <Ionicons name="filter" size={18} color="#FFFFFF" />
          <Text style={styles.quickActionText}>Filter</Text>
        </TouchableOpacity>
      </View>

      {/* Sport Type Filters */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.sportFilters}
        contentContainerStyle={styles.sportFiltersContent}
      >
        {(
          ['running', 'cycling', 'tennis', 'basketball', 'yoga'] as SportType[]
        ).map(sport => {
          const isActive = activeFilter.sportTypes?.includes(sport);
          return (
            <TouchableOpacity
              key={sport}
              style={[styles.sportFilter, isActive && styles.activeSportFilter]}
              onPress={() => handleSportFilter(sport)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={getSportIcon(sport)}
                size={16}
                color={isActive ? '#FF6B35' : 'rgba(255, 255, 255, 0.7)'}
              />
              <Text
                style={[
                  styles.sportFilterText,
                  isActive && styles.activeSportFilterText,
                ]}
              >
                {sport.charAt(0).toUpperCase() + sport.slice(1)}
              </Text>
            </TouchableOpacity>
          );
        })}
        {hasActiveFilters && (
          <TouchableOpacity
            style={styles.clearFiltersButton}
            onPress={clearFilters}
            activeOpacity={0.8}
          >
            <Ionicons name="close" size={16} color="#FF6B35" />
            <Text style={styles.clearFiltersText}>Clear</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Clubs List */}
      <ScrollView
        style={styles.clubsList}
        contentContainerStyle={styles.clubsListContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#FF6B35"
            colors={['#FF6B35']}
          />
        }
      >
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Finding clubs near you...</Text>
          </View>
        ) : clubsToShow.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons
              name="search"
              size={48}
              color="rgba(255, 255, 255, 0.3)"
            />
            <Text style={styles.emptyTitle}>
              {showMyClubs ? 'No clubs joined yet' : 'No clubs found'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {showMyClubs
                ? 'Join some clubs to see them here'
                : 'Try adjusting your filters or create a new club'}
            </Text>
          </View>
        ) : (
          clubsToShow.map(club => renderClubCard(club, showMyClubs))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screenContent: {
    flex: 1,
  },

  // Hero Section
  heroSection: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 24,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 8,
    textShadowColor: 'rgba(255, 107, 53, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  heroSubtitle: {
    fontSize: 18,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    marginBottom: 4,
  },
  heroMeta: {
    fontSize: 14,
    fontWeight: '300',
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    fontStyle: 'italic',
  },

  // Quick Actions
  quickActions: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    paddingBottom: 20,
    gap: 12,
  },
  quickActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    gap: 6,
  },
  createButton: {
    backgroundColor: 'rgba(255, 107, 53, 0.2)',
    borderColor: 'rgba(255, 107, 53, 0.3)',
  },
  activeQuickAction: {
    backgroundColor: 'rgba(255, 107, 53, 0.2)',
    borderColor: '#FF6B35',
  },
  quickActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  // Sport Filters
  sportFilters: {
    paddingBottom: 16,
  },
  sportFiltersContent: {
    paddingHorizontal: 24,
    gap: 8,
  },
  sportFilter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    gap: 6,
  },
  activeSportFilter: {
    backgroundColor: 'rgba(255, 107, 53, 0.15)',
    borderColor: '#FF6B35',
  },
  sportFilterText: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.7)',
  },
  activeSportFilterText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  clearFiltersButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255, 107, 53, 0.1)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FF6B35',
    gap: 4,
  },
  clearFiltersText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FF6B35',
  },

  // Clubs List
  clubsList: {
    flex: 1,
  },
  clubsListContent: {
    paddingHorizontal: 24,
    paddingBottom: 100,
    gap: 16,
  },

  // Club Card
  clubCard: {
    padding: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  clubHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  clubInfo: {
    flex: 1,
    marginRight: 12,
  },
  clubTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 8,
  },
  clubName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    flex: 1,
  },
  clubDescription: {
    fontSize: 14,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.8)',
    lineHeight: 20,
  },
  clubMeta: {
    alignItems: 'flex-end',
  },
  distanceText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FF6B35',
    marginBottom: 2,
  },
  memberCountText: {
    fontSize: 12,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.6)',
  },

  // Club Details
  clubDetails: {
    marginBottom: 16,
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    fontSize: 13,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.7)',
    flex: 1,
  },

  // Club Actions
  clubActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  viewButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  joinButton: {
    backgroundColor: 'rgba(255, 107, 53, 0.2)',
    borderColor: '#FF6B35',
  },
  leaveButton: {
    backgroundColor: 'rgba(255, 59, 48, 0.2)',
    borderColor: '#FF3B30',
  },
  memberButton: {
    backgroundColor: 'rgba(52, 199, 89, 0.2)',
    borderColor: '#34C759',
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  // Loading and Empty States
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default SportScreen;
