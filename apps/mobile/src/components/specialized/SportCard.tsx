import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { SportClub, SportType } from '../../types/sport';
import { useUIColors } from '../../hooks/useUIColors.hook';
import GlassSportBadge from './SportBadge';
import GlassClubMemberCounter from './ClubMemberCounter';

interface GlassSportCardProps {
  club: SportClub;
  onPress?: (club: SportClub) => void;
  onLongPress?: (club: SportClub) => void;
  style?: ViewStyle;
  showDistance?: boolean;
  showLastActive?: boolean;
}

const GlassSportCard: React.FC<GlassSportCardProps> = ({
  club,
  onPress,
  onLongPress,
  style,
  showDistance = true,
  showLastActive = false,
}) => {
  const uiColors = useUIColors();

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress?.(club);
  };

  const handleLongPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onLongPress?.(club);
  };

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

  const formatLastActive = (date: Date): string => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Active today';
    if (diffDays === 1) return 'Active yesterday';
    if (diffDays < 7) return `Active ${diffDays} days ago`;
    if (diffDays < 30) return `Active ${Math.floor(diffDays / 7)} weeks ago`;
    return 'Inactive';
  };

  const formatDistance = (distance: number): string => {
    if (distance < 1) return `${Math.round(distance * 1000)}m`;
    return `${distance.toFixed(1)}km`;
  };

  return (
    <TouchableOpacity
      style={[styles.card, style]}
      onPress={handlePress}
      onLongPress={handleLongPress}
      activeOpacity={0.8}
    >
      {/* Main Card Content */}
      <View style={styles.cardContent}>
        {/* Header Section */}
        <View style={styles.header}>
          <View style={styles.titleSection}>
            <View style={styles.titleRow}>
              <Ionicons
                name={getSportIcon(club.sportType)}
                size={24}
                color={uiColors.primary}
                style={styles.sportIcon}
              />
              <Text style={styles.clubName} numberOfLines={1}>
                {club.name}
              </Text>
            </View>
            <GlassSportBadge sportType={club.sportType} size="small" />
          </View>

          {/* Quick Stats */}
          <View style={styles.statsSection}>
            {showDistance && club.distance !== undefined && (
              <View style={styles.statItem}>
                <Ionicons
                  name="location-outline"
                  size={14}
                  color={uiColors.primary}
                />
                <Text style={[styles.statText, { color: uiColors.primary }]}>
                  {formatDistance(club.distance)}
                </Text>
              </View>
            )}
            <GlassClubMemberCounter count={club.memberCount} />
          </View>
        </View>

        {/* Description */}
        <Text style={styles.description} numberOfLines={2}>
          {club.description}
        </Text>

        {/* Location & Details */}
        <View style={styles.detailsSection}>
          <View style={styles.locationRow}>
            <Ionicons
              name="location"
              size={16}
              color="rgba(255, 255, 255, 0.7)"
            />
            <Text style={styles.locationText} numberOfLines={1}>
              {club.location.description}
            </Text>
          </View>

          {/* Meeting Times or Last Active */}
          {showLastActive ? (
            <View style={styles.activityRow}>
              <Ionicons
                name="time-outline"
                size={16}
                color="rgba(255, 255, 255, 0.7)"
              />
              <Text style={styles.activityText}>
                {formatLastActive(club.lastActive)}
              </Text>
            </View>
          ) : (
            club.meetingTimes.length > 0 && (
              <View style={styles.activityRow}>
                <Ionicons
                  name="calendar-outline"
                  size={16}
                  color="rgba(255, 255, 255, 0.7)"
                />
                <Text style={styles.activityText} numberOfLines={1}>
                  {club.meetingTimes
                    .slice(0, 2)
                    .map(mt => {
                      const days = [
                        'Sun',
                        'Mon',
                        'Tue',
                        'Wed',
                        'Thu',
                        'Fri',
                        'Sat',
                      ];
                      return `${days[mt.dayOfWeek]} ${mt.startTime}`;
                    })
                    .join(', ')}
                  {club.meetingTimes.length > 2 && '...'}
                </Text>
              </View>
            )
          )}
        </View>

        {/* Privacy Indicators */}
        {(!club.isPublic || club.requiresApproval) && (
          <View style={styles.privacySection}>
            {!club.isPublic && (
              <View style={styles.privacyChip}>
                <Ionicons
                  name="lock-closed"
                  size={12}
                  color="rgba(255, 255, 255, 0.8)"
                />
                <Text style={styles.privacyText}>Private</Text>
              </View>
            )}
            {club.requiresApproval && (
              <View style={styles.privacyChip}>
                <Ionicons
                  name="checkmark-circle"
                  size={12}
                  color="rgba(255, 255, 255, 0.8)"
                />
                <Text style={styles.privacyText}>Approval Required</Text>
              </View>
            )}
          </View>
        )}
      </View>

      {/* Chevron Arrow */}
      <View style={styles.chevronContainer}>
        <Ionicons
          name="chevron-forward"
          size={20}
          color="rgba(255, 255, 255, 0.6)"
        />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    marginBottom: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  cardContent: {
    flex: 1,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  titleSection: {
    flex: 1,
    marginRight: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  sportIcon: {
    marginRight: 8,
  },
  clubName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    flex: 1,
  },
  statsSection: {
    alignItems: 'flex-end',
    gap: 8,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 14,
    fontWeight: '600',
  },
  description: {
    fontSize: 15,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.85)',
    lineHeight: 22,
  },
  detailsSection: {
    gap: 6,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  locationText: {
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.7)',
    flex: 1,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  activityText: {
    fontSize: 13,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.6)',
    flex: 1,
  },
  privacySection: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  privacyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  privacyText: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.8)',
  },
  chevronContainer: {
    marginLeft: 12,
    padding: 4,
  },
});

export default GlassSportCard;
