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
import { SportClub, SportType, UserLocation } from '../types/sport';
import { useNearbyClubs, useUserMemberships } from '../hooks/useSupabase';
import { useModalNavigation } from '../contexts/ModalNavigationContext';
import GlassLocationDropdown from '../components/GlassLocationDropdown';
import ClubDetailsModal from '../components/ClubDetailsModal';
import TestScreen from './TestScreen';
import { useUIColors } from '../hooks/useUIColors';
import { PremiumSportsClubsSection } from '../components/PremiumSportsClubsSection';
import { SubscriptionStatus } from '../components/SubscriptionStatus';
import type { SportType as SupabaseSportType, NearbyClubResult } from '../types/supabase';

const SportScreen: React.FC = () => {
  // Dynamic colors based on background
  const uiColors = useUIColors();
  const { presentModal } = useModalNavigation();
  
  // State management
  const [userLocation, setUserLocation] = useState<UserLocation | null>({ 
    country: 'Vietnam', 
    city: 'Thành phố Hồ Chí Minh',
    ward: undefined,
    displayName: 'Thành phố Hồ Chí Minh'
  });
  const [selectedSports, setSelectedSports] = useState<SupabaseSportType[]>([]);
  const [showMyClubs, setShowMyClubs] = useState(false);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);

  // Sample user ID for testing
  const SAMPLE_USER_ID = '11111111-1111-1111-1111-111111111111';
  
  // Supabase hooks
  const { clubs: nearbyClubs, loading: clubsLoading, error: clubsError, refetch } = useNearbyClubs(
    userLocation?.city,
    userLocation?.ward,
    selectedSports.length > 0 ? selectedSports : undefined
  );
  
  const { memberships: myMemberships, loading: membershipsLoading } = useUserMemberships(SAMPLE_USER_ID);

  // Subtle haptic feedback utility
  const subtleHaptic = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Convert Supabase clubs to app format
  const convertSupabaseClub = (club: NearbyClubResult): SportClub => {
    return {
      id: club.id,
      name: club.name,
      description: club.description || 'No description available',
      sportType: club.sport_type as SportType,
      location: {
        city: club.location_city || '',
        ward: club.location_ward,
        description: club.location_description || ''
      },
      memberCount: club.member_count || 0,
      distance: club.distance_score === 1 ? 0 : club.distance_score === 2 ? 5 : 10,
      isPublic: club.is_public || true,
      requiresApproval: club.requires_approval || false,
      meetingTimes: [],
      createdAt: new Date(club.created_at || Date.now()),
      lastActive: new Date(club.created_at || Date.now())
    };
  };
  
  // Convert nearby clubs
  const formattedNearbyClubs = nearbyClubs.map(convertSupabaseClub);
  
  // Convert user memberships to clubs
  const myClubs = myMemberships.map(membership => {
    const club = (membership as any).sport_clubs;
    return convertSupabaseClub(club);
  });


  // Refresh handler
  const onRefresh = useCallback(async () => {
    await refetch();
  }, [refetch]);


  // Location selection handler
  const handleLocationSelect = (location: UserLocation) => {
    subtleHaptic();
    setUserLocation(location);
  };

  // Clear filters
  const clearFilters = () => {
    subtleHaptic();
    setSelectedSports([]);
  };

  const showAccountSettings = () => {
    presentModal(
      <SubscriptionStatus />,
      'subscription-status'
    );
  };

  const showTestScreen = () => {
    presentModal(
      <TestScreen />,
      'test-screen'
    );
  };

  // Handle sport filter toggle
  const handleSportToggle = (sport: SupabaseSportType) => {
    setSelectedSports(prev => 
      prev.includes(sport)
        ? prev.filter(s => s !== sport)
        : [...prev, sport]
    );
  };

  // Available sport types
  const availableSports: SupabaseSportType[] = ['running', 'cycling', 'tennis', 'basketball', 'volleyball', 'swimming', 'hiking', 'yoga', 'soccer', 'badminton', 'table_tennis', 'other'];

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

  // Render club card
  const renderClubCard = (club: SportClub) => (
    <TouchableOpacity
      key={club.id}
      activeOpacity={0.8}
      onPress={() => {
        subtleHaptic();
        setSelectedClubId(club.id);
      }}
    >
      <View style={styles.clubCard}>
        {/* Club Header */}
        <View style={styles.clubHeader}>
          <View style={styles.clubInfo}>
            <View style={styles.clubTitleRow}>
              <Ionicons
                name={getSportIcon(club.sportType) as any}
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

  const clubsToShow = showMyClubs ? myClubs : formattedNearbyClubs;
  const hasActiveFilters = selectedSports.length > 0;
  const isLoading = clubsLoading || membershipsLoading;
  
  // Show error if clubs failed to load
  if (clubsError) {
    console.error('Clubs error:', clubsError);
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
        {/* Header with Account Button */}
        <View style={styles.heroSection}>
          <View style={styles.heroHeader}>
            <Text style={styles.heroTitle}>Find Your Pack</Text>
            <View style={styles.headerButtons}>
              <TouchableOpacity style={styles.headerButton} onPress={showTestScreen}>
                <Ionicons name="flask-outline" size={20} color="rgba(255, 255, 255, 0.8)" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.headerButton} onPress={showAccountSettings}>
                <Ionicons name="person-circle-outline" size={24} color="rgba(255, 255, 255, 0.8)" />
              </TouchableOpacity>
            </View>
          </View>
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
              color={userLocation ? uiColors.primary : 'rgba(255, 255, 255, 0.6)'}
            />
            <Text style={[
              styles.locationButtonText,
              !userLocation && styles.locationButtonPlaceholder,
            ]} numberOfLines={1}>
              {userLocation?.displayName || 'Search for your city or area...'}
            </Text>
            <Ionicons
              name="chevron-forward"
              size={20}
              color="rgba(255, 255, 255, 0.6)"
            />
          </TouchableOpacity>
        </View>

        {/* Sport Filters */}
        {userLocation && (
          <View style={styles.sportFilterSection}>
            <Text style={styles.filterSectionTitle}>Filter by Sports</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
              <View style={{ flexDirection: 'row', gap: 8, paddingRight: 20 }}>
                {availableSports.map(sport => (
                  <TouchableOpacity
                    key={sport}
                    style={[
                      styles.sportChip,
                      selectedSports.includes(sport) && [styles.activeSportChip, { backgroundColor: uiColors.primary }]
                    ]}
                    onPress={() => handleSportToggle(sport)}
                    activeOpacity={0.8}
                  >
                    <Text style={[
                      styles.sportChipText,
                      selectedSports.includes(sport) && styles.activeSportChipText
                    ]}>
                      {sport.replace('_', ' ')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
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
                  showMyClubs && [styles.activeQuickFilter, { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' }]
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
                  color={showMyClubs ? uiColors.backgroundPrimary : "#FFFFFF"} 
                />
                <Text style={[
                  styles.quickFilterText,
                  showMyClubs && { color: uiColors.backgroundPrimary }
                ]}>My Clubs</Text>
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
            style={[styles.createClubButton, { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' }]}
            onPress={() => {
              subtleHaptic();
              Alert.alert('Create Club', 'Create club feature coming soon!');
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="add" size={20} color={uiColors.backgroundPrimary} />
            <Text style={[styles.createClubText, { color: uiColors.backgroundPrimary }]}>Create New Club</Text>
          </TouchableOpacity>
        )}

        {/* Results Summary - Only show when location is selected */}
        {userLocation && (
          <View style={styles.resultsSummary}>
            <Text style={styles.resultsText}>
              {isLoading ? 'Loading...' : `${clubsToShow.length} clubs in ${userLocation.displayName}`}
            </Text>
            {hasActiveFilters && (
              <TouchableOpacity onPress={clearFilters} activeOpacity={0.8}>
                <Text style={[styles.clearFiltersText, { color: uiColors.primary }]}>Clear filters</Text>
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
              Start by selecting your location above to discover local sports communities and clubs
            </Text>
          </View>
        ) : isLoading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Finding clubs in {userLocation.displayName}...</Text>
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
          <>
            {clubsToShow.map(club => renderClubCard(club))}
            
            {/* Premium Sports Clubs Section */}
            {clubsToShow.length > 0 && (
              <PremiumSportsClubsSection clubCount={15}>
                <View style={styles.premiumClubsList}>
                  <Text style={styles.premiumClubsTitle}>Premium Sports Clubs</Text>
                  <Text style={styles.premiumClubsSubtitle}>
                    Exclusive access to 15 premium clubs in {userLocation?.displayName}
                  </Text>
                  
                  {/* Mock Premium Clubs */}
                  <View style={styles.premiumClubCard}>
                    <View style={styles.premiumClubHeader}>
                      <Ionicons name="star" size={18} color="#FFD700" />
                      <Text style={styles.premiumClubName}>Elite Tennis Academy</Text>
                    </View>
                    <Text style={styles.premiumClubDetails}>Professional coaches • Premium courts • Small groups</Text>
                  </View>
                  
                  <View style={styles.premiumClubCard}>
                    <View style={styles.premiumClubHeader}>
                      <Ionicons name="star" size={18} color="#FFD700" />
                      <Text style={styles.premiumClubName}>Platinum Fitness Club</Text>
                    </View>
                    <Text style={styles.premiumClubDetails}>Personal trainers • Advanced equipment • VIP amenities</Text>
                  </View>
                </View>
              </PremiumSportsClubsSection>
            )}
          </>
        )}
      </View>
      
      {/* Location Modal */}
      {showLocationModal && (
        <GlassLocationDropdown
          selectedLocation={userLocation}
          onLocationSelect={handleLocationSelect}
          onClose={() => setShowLocationModal(false)}
        />
      )}
      
      {/* Club Details Modal */}
      {selectedClubId && (
        <ClubDetailsModal
          clubId={selectedClubId}
          visible={!!selectedClubId}
          onClose={() => setSelectedClubId(null)}
          currentUserId={SAMPLE_USER_ID}
        />
      )}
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
    marginBottom: 24,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    flex: 1,
    textShadowColor: 'rgba(255, 107, 53, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerButton: {
    padding: 8,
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

  // Sport Chips
  sportChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  activeSportChip: {
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  sportChipText: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.8)',
    textTransform: 'capitalize',
  },
  activeSportChipText: {
    color: '#FFFFFF',
    fontWeight: '600',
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

  // Premium Clubs Styles
  premiumClubsList: {
    padding: 20,
  },
  premiumClubsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  premiumClubsSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 16,
  },
  premiumClubCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.2)',
  },
  premiumClubHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  premiumClubName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  premiumClubDetails: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
  },

});

export default SportScreen;
