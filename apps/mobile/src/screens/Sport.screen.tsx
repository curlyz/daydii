import React, { useState, useCallback } from 'react';
import { logger } from '@/services/logger';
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
import {
  useSportsClubs,
  useCreateSportsClub,
  useJoinSportsClub,
} from '../hooks/useTRPC.hook';
import GlassLocationModal from '../components/modals/Location.modal';
import GlassSportModal from '../components/modals/Sport.modal';
import CreateClubModal from '../components/modals/CreateClub.modal';
import { useUIColors } from '../hooks/useUIColors.hook';

const SportScreen: React.FC = () => {
  // Dynamic colors based on background
  const uiColors = useUIColors();

  // State management
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [activeFilter, setActiveFilter] = useState<ClubFilter>({});
  const [showMyClubs, setShowMyClubs] = useState(false);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [showSportModal, setShowSportModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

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
    // In real implementation, this would check user membership via a separate API call
    return (
      (club.memberCount || 0) > 0 &&
      (club.memberCount || 0) < (club.maxMembers || 20)
    );
  };

  // Extract clubs data - now properly typed from tRPC
  const clubs: SportClub[] = clubsData?.data?.clubs || [];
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
    // For demo purposes - in real app would open modal
    createClub.mutate({
      name: 'My New Club',
      description: 'A great place to stay active',
      sportType: 'fitness',
      locationDescription: userLocation?.displayName || 'Local area',
      locationCountry: 'US',
      locationCity: 'San Francisco',
      locationWard: 'Downtown',
      latitude: userLocation?.coordinates?.latitude || 37.7749,
      longitude: userLocation?.coordinates?.longitude || -122.4194,
      isPublic: true,
      maxMembers: 20,
    });
  };

  // Handle join club
  const handleJoinClub = useCallback(
    (club: SportClub) => {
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
        if (!isUserMember(club)) {
          handleJoinClub(club);
        } else {
          Alert.alert(
            'Club Details',
            `You're already a member of ${club.name}`
          );
        }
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
              {isUserMember(club) && (
                <View style={styles.memberBadge}>
                  <Ionicons name="checkmark-circle" size={16} color="#30D158" />
                </View>
              )}
            </View>
            <Text style={styles.clubDescription} numberOfLines={2}>
              {club.description ||
                'Join us for regular activities and great community!'}
            </Text>
          </View>
          <View style={styles.clubMeta}>
            <Text style={[styles.distanceText, { color: uiColors.primary }]}>
              {club.distance ? `${club.distance}km` : 'Nearby'}
            </Text>
            <Text style={styles.memberCountText}>
              {club.memberCount || 0} member
              {(club.memberCount || 0) !== 1 ? 's' : ''}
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
            <Text style={styles.detailText}>
              {club.location?.description || 'Location TBD'}
            </Text>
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

        {/* Action Indicator */}
        <View style={styles.clubArrow}>
          <Ionicons
            name={isUserMember(club) ? 'person-circle' : 'add-circle'}
            size={20}
            color={isUserMember(club) ? '#30D158' : 'rgba(255, 255, 255, 0.6)'}
          />
        </View>
      </View>
    </TouchableOpacity>
  );

  const clubsToShow = showMyClubs ? myClubs : nearbyClubs;
  const hasActiveFilters = Object.keys(activeFilter).some(
    key => activeFilter[key as keyof ClubFilter] !== undefined
  );

  if (error) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <View style={styles.errorContainer}>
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
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={isLoading}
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
          if (__DEV__) logger.debug('New club created', { clubId });
          // Refresh clubs list to show new club
          refetch();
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

      {/* Health Check for Backend */}
      <View style={styles.debugInfo}>
        <Text style={styles.debugText}>
          Loaded {clubs.length} clubs via tRPC
        </Text>
      </View>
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
  memberBadge: {
    marginLeft: 8,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#EF4444',
    marginBottom: 16,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: '#6366F1',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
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

export default SportScreen;
