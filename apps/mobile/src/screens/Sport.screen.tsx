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
import { SportClub, SportType, ClubFilter, UserLocation } from '../types/sport';
import { sportController } from '../controllers/Sport.controller';
import GlassLocationModal from '../components/modals/Location.modal';
import GlassSportModal from '../components/modals/Sport.modal';
import CreateClubModal from '../components/modals/CreateClub.modal';
import { useUIColors } from '../hooks/useUIColors.hook';

const SportScreen: React.FC = () => {
  // Dynamic colors based on background
  const uiColors = useUIColors();
  // Note: Removed ModalNavigationContext usage for direct modal management

  // State management
  const [nearbyClubs, setNearbyClubs] = useState<SportClub[]>([]);
  const [myClubs, setMyClubs] = useState<SportClub[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [activeFilter, setActiveFilter] = useState<ClubFilter>({});
  const [showMyClubs, setShowMyClubs] = useState(false);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [showSportModal, setShowSportModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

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
        sportController.getNearbyClubs(userLocation || undefined, activeFilter),
        sportController.getMyClubs(MOCK_USER_ID),
      ]);
      setNearbyClubs(nearby);
      setMyClubs(my);
    } catch (error) {
      if (__DEV__) console.error('Error loading clubs:', error);
      Alert.alert('Error', 'Failed to load clubs. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [userLocation, activeFilter]);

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

  // Location selection handler
  const handleLocationSelect = (location: UserLocation) => {
    subtleHaptic();
    setUserLocation(location);
    const newFilter: ClubFilter = {
      ...activeFilter,
      country: location.country,
      city: location.city,
    };
    if (location.ward) {
      newFilter.ward = location.ward;
    }
    setActiveFilter(newFilter);
  };

  // Clear filters
  const clearFilters = () => {
    subtleHaptic();
    setActiveFilter({});
    setUserLocation(null);
  };

  // Handle sport filter toggle
  const handleSportToggle = (sport: SportType) => {
    const currentSports = activeFilter.sportTypes || [];
    const updatedSports = currentSports.includes(sport)
      ? currentSports.filter(s => s !== sport)
      : [...currentSports, sport];

    setActiveFilter({
      ...activeFilter,
      sportTypes: updatedSports.length > 0 ? updatedSports : undefined,
    } as ClubFilter);
  };

  // Handle clear all sports
  const handleClearAllSports = () => {
    const newFilter = { ...activeFilter };
    delete newFilter.sportTypes;
    setActiveFilter(newFilter);
  };

  // Handle create club
  const handleCreateClub = () => {
    subtleHaptic();
    setShowCreateModal(true);
  };

  // Get sport icon
  const getSportIcon = (
    sportType: SportType
  ): keyof typeof Ionicons.glyphMap => {
    const iconMap: Record<SportType, keyof typeof Ionicons.glyphMap> = {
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

  // Render club card
  const renderClubCard = (club: SportClub) => (
    <TouchableOpacity
      key={club.id}
      activeOpacity={0.8}
      onPress={() => {
        subtleHaptic();
        Alert.alert('Club Details', `Opening details for ${club.name}`);
      }}
    >
      <View style={styles.clubCard}>
        {/* Club Header */}
        <View style={styles.clubHeader}>
          <View style={styles.clubInfo}>
            <View style={styles.clubTitleRow}>
              <Ionicons
                name={getSportIcon(club.sportType)}
                size={20}
                color={uiColors.primary}
              />
              <Text style={styles.clubName}>{club.name}</Text>
            </View>
            <Text style={styles.clubDescription} numberOfLines={2}>
              {club.description}
            </Text>
          </View>
          <View style={styles.clubMeta}>
            <Text style={[styles.distanceText, { color: uiColors.primary }]}>
              {club.distance ? `${club.distance}km` : 'Nearby'}
            </Text>
            <Text style={styles.memberCountText}>
              {club.memberCount} member{club.memberCount !== 1 ? 's' : ''}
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

        {/* Clickable Arrow */}
        <View style={styles.clubArrow}>
          <Ionicons
            name="chevron-forward"
            size={20}
            color="rgba(255, 255, 255, 0.6)"
          />
        </View>
      </View>
    </TouchableOpacity>
  );

  const clubsToShow = showMyClubs ? myClubs : nearbyClubs;
  const hasActiveFilters = Object.keys(activeFilter).some(
    key => activeFilter[key as keyof ClubFilter] !== undefined
  );

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={uiColors.primary}
          colors={[uiColors.primary]}
        />
      }
    >
      <StatusBar style="light" />

      {/* Filter Section - Full Screen Height */}
      <View style={styles.filterSection}>
        {/* Hero Section */}
        <View style={styles.heroSection}>
          <Text style={styles.heroTitle}>Find Your Pack</Text>
          <Text style={styles.heroSubtitle}>
            Discover sports clubs and communities near you
          </Text>
        </View>

        {/* Location Selector */}
        <View style={styles.locationSection}>
          <Text style={styles.filterSectionTitle}>Choose Your Location</Text>
          <TouchableOpacity
            style={styles.locationButton}
            onPress={() => {
              subtleHaptic();
              setShowLocationModal(true);
            }}
            activeOpacity={0.8}
          >
            <Ionicons
              name="location"
              size={20}
              color={
                userLocation ? uiColors.primary : 'rgba(255, 255, 255, 0.6)'
              }
            />
            <Text
              style={[
                styles.locationButtonText,
                !userLocation && styles.locationButtonPlaceholder,
              ]}
              numberOfLines={1}
            >
              {userLocation?.displayName || 'Search for your city or area...'}
            </Text>
            <Ionicons
              name="chevron-forward"
              size={20}
              color="rgba(255, 255, 255, 0.6)"
            />
          </TouchableOpacity>
        </View>

        {/* Sport Filters Button */}
        {userLocation && (
          <View style={styles.sportFilterSection}>
            <Text style={styles.filterSectionTitle}>Filter by Sports</Text>
            <TouchableOpacity
              style={styles.sportFilterButton}
              onPress={() => {
                subtleHaptic();
                setShowSportModal(true);
              }}
              activeOpacity={0.8}
            >
              <Ionicons
                name="options"
                size={20}
                color={
                  activeFilter.sportTypes?.length
                    ? uiColors.primary
                    : 'rgba(255, 255, 255, 0.6)'
                }
              />
              <Text
                style={[
                  styles.sportFilterButtonText,
                  !activeFilter.sportTypes?.length &&
                    styles.sportFilterButtonPlaceholder,
                ]}
                numberOfLines={1}
              >
                {activeFilter.sportTypes?.length
                  ? `${activeFilter.sportTypes.length} sport${activeFilter.sportTypes.length !== 1 ? 's' : ''} selected`
                  : 'All sports - tap to filter'}
              </Text>
              <Ionicons
                name="chevron-forward"
                size={20}
                color="rgba(255, 255, 255, 0.6)"
              />
            </TouchableOpacity>
          </View>
        )}

        {/* Quick Filters - Only show when location is selected */}
        {userLocation && (
          <View style={styles.quickFiltersSection}>
            <Text style={styles.filterSectionTitle}>Quick Actions</Text>
            <View style={styles.quickFiltersRow}>
              <TouchableOpacity
                style={[
                  styles.quickFilterButton,
                  showMyClubs && [styles.activeQuickFilter, styles.whiteButton],
                ]}
                onPress={() => {
                  subtleHaptic();
                  setShowMyClubs(!showMyClubs);
                }}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="people"
                  size={16}
                  color={showMyClubs ? uiColors.backgroundPrimary : '#FFFFFF'}
                />
                <Text
                  style={[
                    styles.quickFilterText,
                    showMyClubs && { color: uiColors.backgroundPrimary },
                  ]}
                >
                  My Clubs
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickFilterButton}
                onPress={() => {
                  subtleHaptic();
                  Alert.alert('Filter', 'This week activities coming soon!');
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="calendar" size={16} color="#FFFFFF" />
                <Text style={styles.quickFilterText}>This Week</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Create Club Button - Only show when location is selected */}
        {userLocation && (
          <TouchableOpacity
            style={[styles.createClubButton, styles.whiteButton]}
            onPress={handleCreateClub}
            activeOpacity={0.8}
          >
            <Ionicons name="add" size={20} color={uiColors.backgroundPrimary} />
            <Text
              style={[
                styles.createClubText,
                { color: uiColors.backgroundPrimary },
              ]}
            >
              Create New Club
            </Text>
          </TouchableOpacity>
        )}

        {/* Results Summary - Only show when location is selected */}
        {userLocation && (
          <View style={styles.resultsSummary}>
            <Text style={styles.resultsText}>
              {isLoading
                ? 'Loading...'
                : `${clubsToShow.length} clubs in ${userLocation.displayName}`}
            </Text>
            {hasActiveFilters && (
              <TouchableOpacity onPress={clearFilters} activeOpacity={0.8}>
                <Text
                  style={[styles.clearFiltersText, { color: uiColors.primary }]}
                >
                  Clear filters
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      {/* Clubs List Section */}
      <View style={styles.clubsSection}>
        {!userLocation ? (
          <View style={styles.welcomeContainer}>
            <Ionicons
              name="location"
              size={64}
              color="rgba(255, 255, 255, 0.3)"
            />
            <Text style={styles.welcomeTitle}>Find Sports Clubs Near You</Text>
            <Text style={styles.welcomeSubtitle}>
              Start by selecting your location above to discover local sports
              communities and clubs
            </Text>
          </View>
        ) : isLoading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>
              Finding clubs in {userLocation.displayName}...
            </Text>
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
                : `Try adjusting your filters or explore other areas near ${userLocation.city}`}
            </Text>
          </View>
        ) : (
          clubsToShow.map(club => renderClubCard(club))
        )}
      </View>

      {/* Location Modal */}
      <GlassLocationModal
        visible={showLocationModal}
        value={userLocation}
        onLocationSelect={handleLocationSelect}
        onClose={() => setShowLocationModal(false)}
      />

      {/* Sport Filter Modal */}
      <GlassSportModal
        visible={showSportModal}
        selectedSports={activeFilter.sportTypes || []}
        onSportToggle={handleSportToggle}
        onClose={() => setShowSportModal(false)}
        onClearAll={handleClearAllSports}
      />

      {/* Create Club Modal */}
      <CreateClubModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onClubCreated={clubId => {
          if (__DEV__) console.log('New club created:', clubId);
          // Refresh clubs list to show new club
          loadClubs();
          // Close modal after successful creation
          setShowCreateModal(false);
        }}
        defaultLocation={
          userLocation
            ? {
                city: userLocation.city,
                ward: userLocation.ward,
              }
            : undefined
        }
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  // Filter Section - Full Screen Height
  filterSection: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 20,
  },

  // Hero Section
  heroSection: {
    alignItems: 'center',
    marginBottom: 24,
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
    fontSize: 16,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 24,
  },

  // Location Section
  locationSection: {
    marginBottom: 20,
  },
  locationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    gap: 12,
  },
  locationButtonText: {
    flex: 1,
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  locationButtonPlaceholder: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontWeight: '400',
  },

  // Sport Filter Section
  sportFilterSection: {
    marginBottom: 20,
  },
  sportFilterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    gap: 12,
  },
  sportFilterButtonText: {
    flex: 1,
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  sportFilterButtonPlaceholder: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontWeight: '400',
  },

  // Section Titles
  filterSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 12,
  },

  // Quick Filters Section
  quickFiltersSection: {
    marginBottom: 20,
  },
  quickFiltersRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickFilterButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    gap: 4,
  },
  activeQuickFilter: {
    backgroundColor: 'rgba(255, 107, 53, 0.2)',
    // borderColor will be set inline
  },
  quickFilterText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  // Create Club Button
  createClubButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    backgroundColor: 'rgba(255, 107, 53, 0.3)',
    borderRadius: 12,
    borderWidth: 1,
    // borderColor will be set inline
    marginBottom: 16,
    gap: 6,
  },
  createClubText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  // Results Summary
  resultsSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  resultsText: {
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.8)',
  },
  clearFiltersText: {
    fontSize: 14,
    fontWeight: '600',
    // color will be set inline
  },

  // Clubs Section
  clubsSection: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 20,
  },

  // Club Card
  clubCard: {
    padding: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    marginBottom: 12,
    position: 'relative',
  },
  clubHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  clubInfo: {
    flex: 1,
    marginRight: 12,
  },
  clubTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 6,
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
    // color will be set inline
    marginBottom: 2,
  },
  memberCountText: {
    fontSize: 12,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.6)',
  },

  // Club Details
  clubDetails: {
    marginBottom: 0,
    gap: 6,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailText: {
    fontSize: 13,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.7)',
    flex: 1,
  },

  // Club Arrow
  clubArrow: {
    position: 'absolute',
    top: '50%',
    right: 20,
    transform: [{ translateY: -10 }],
  },

  // Loading and Empty States
  welcomeContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: 40,
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    marginTop: 20,
    marginBottom: 12,
  },
  welcomeSubtitle: {
    fontSize: 16,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    lineHeight: 24,
  },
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
  whiteButton: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
});

export default SportScreen;
