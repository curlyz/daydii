import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { SportType } from '../../types/sport';
import { useUIColors } from '../../hooks/useUIColors.hook';
import GlassSportBadge from './SportBadge';

interface SportCategory {
  id: string;
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
  sports: SportType[];
  color: string;
}

interface GlassSportFilterProps {
  selectedSports: SportType[];
  onSportToggle: (sport: SportType) => void;
  onCategoryToggle?: (category: string) => void;
  onClearAll: () => void;
  showCategories?: boolean;
  maxSelections?: number;
  style?: ViewStyle;
}

const GlassSportFilter: React.FC<GlassSportFilterProps> = ({
  selectedSports,
  onSportToggle,
  onCategoryToggle,
  onClearAll,
  showCategories = true,
  maxSelections,
  style,
}) => {
  const uiColors = useUIColors();
  const [expandedCategories, setExpandedCategories] = useState<string[]>([
    'popular',
  ]);

  // Sport categories
  const categories: SportCategory[] = useMemo(
    () => [
      {
        id: 'popular',
        name: 'Popular',
        icon: 'trending-up',
        sports: ['running', 'cycling', 'swimming', 'tennis', 'basketball'],
        color: '#FF6B35',
      },
      {
        id: 'team',
        name: 'Team Sports',
        icon: 'people',
        sports: ['basketball', 'volleyball', 'soccer'],
        color: '#4ECDC4',
      },
      {
        id: 'individual',
        name: 'Individual',
        icon: 'person',
        sports: [
          'running',
          'cycling',
          'swimming',
          'hiking',
          'tennis',
          'badminton',
          'table_tennis',
        ],
        color: '#FFE66D',
      },
      {
        id: 'fitness',
        name: 'Fitness & Wellness',
        icon: 'fitness',
        sports: ['yoga', 'running', 'cycling', 'hiking'],
        color: '#95E1D3',
      },
      {
        id: 'racket',
        name: 'Racket Sports',
        icon: 'tennisball',
        sports: ['tennis', 'badminton', 'table_tennis'],
        color: '#DDA0DD',
      },
    ],
    []
  );

  const allSports: SportType[] = [
    'running',
    'cycling',
    'tennis',
    'basketball',
    'volleyball',
    'swimming',
    'hiking',
    'yoga',
    'soccer',
    'badminton',
    'table_tennis',
    'other',
  ];

  const handleSportPress = (sport: SportType) => {
    if (
      maxSelections &&
      selectedSports.length >= maxSelections &&
      !selectedSports.includes(sport)
    ) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSportToggle(sport);
  };

  const handleCategoryToggle = (categoryId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    if (expandedCategories.includes(categoryId)) {
      setExpandedCategories(prev => prev.filter(id => id !== categoryId));
    } else {
      setExpandedCategories(prev => [...prev, categoryId]);
    }

    onCategoryToggle?.(categoryId);
  };

  const isCategorySelected = (category: SportCategory): boolean => {
    return category.sports.some(sport => selectedSports.includes(sport));
  };

  const getCategorySelectionCount = (category: SportCategory): number => {
    return category.sports.filter(sport => selectedSports.includes(sport))
      .length;
  };

  const renderSportItem = (sport: SportType, inCategory = false) => {
    const isSelected = selectedSports.includes(sport);
    const isDisabled =
      maxSelections && selectedSports.length >= maxSelections && !isSelected;

    return (
      <TouchableOpacity
        key={sport}
        onPress={() => handleSportPress(sport)}
        disabled={isDisabled}
        style={[
          styles.sportItem,
          inCategory && styles.categorySportItem,
          isSelected && styles.selectedSportItem,
          isDisabled && styles.disabledSportItem,
        ]}
        activeOpacity={0.8}
      >
        <GlassSportBadge
          sportType={sport}
          size="medium"
          variant={isSelected ? 'solid' : 'default'}
          style={isDisabled ? styles.disabledBadge : undefined}
        />
      </TouchableOpacity>
    );
  };

  const renderCategory = (category: SportCategory) => {
    const isExpanded = expandedCategories.includes(category.id);
    const isSelected = isCategorySelected(category);
    const selectionCount = getCategorySelectionCount(category);

    return (
      <View key={category.id} style={styles.categoryContainer}>
        <TouchableOpacity
          style={[
            styles.categoryHeader,
            isSelected && { borderColor: category.color },
          ]}
          onPress={() => handleCategoryToggle(category.id)}
          activeOpacity={0.8}
        >
          <View style={styles.categoryTitleSection}>
            <Ionicons
              name={category.icon}
              size={18}
              color={isSelected ? category.color : 'rgba(255, 255, 255, 0.7)'}
            />
            <Text
              style={[
                styles.categoryTitle,
                isSelected && { color: category.color },
              ]}
            >
              {category.name}
            </Text>
            {selectionCount > 0 && (
              <View
                style={[
                  styles.selectionCounter,
                  { backgroundColor: category.color },
                ]}
              >
                <Text style={styles.selectionCounterText}>
                  {selectionCount}
                </Text>
              </View>
            )}
          </View>
          <Ionicons
            name={isExpanded ? 'chevron-up' : 'chevron-down'}
            size={16}
            color="rgba(255, 255, 255, 0.6)"
          />
        </TouchableOpacity>

        {isExpanded && (
          <View style={styles.categoryContent}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.categorySportsScroll}
            >
              <View style={styles.categorySportsContainer}>
                {category.sports.map(sport => renderSportItem(sport, true))}
              </View>
            </ScrollView>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={[styles.container, style]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Filter by Sports</Text>
        {selectedSports.length > 0 && (
          <TouchableOpacity
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onClearAll();
            }}
            style={styles.clearButton}
          >
            <Text style={[styles.clearButtonText, { color: uiColors.primary }]}>
              Clear All ({selectedSports.length})
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Selection Limit Warning */}
      {maxSelections && selectedSports.length >= maxSelections && (
        <View style={styles.warningContainer}>
          <Ionicons name="warning" size={16} color="#FFB347" />
          <Text style={styles.warningText}>
            Maximum {maxSelections} sports can be selected
          </Text>
        </View>
      )}

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Categories */}
        {showCategories && (
          <View style={styles.categoriesSection}>
            {categories.map(renderCategory)}
          </View>
        )}

        {/* All Sports */}
        <View style={styles.allSportsSection}>
          <Text style={styles.sectionTitle}>All Sports</Text>
          <View style={styles.allSportsGrid}>
            {allSports.map(sport => renderSportItem(sport))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  clearButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  clearButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  warningContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: 'rgba(255, 179, 71, 0.1)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 179, 71, 0.3)',
  },
  warningText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#FFB347',
    flex: 1,
  },
  categoriesSection: {
    marginBottom: 24,
  },
  categoryContainer: {
    marginBottom: 12,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  categoryTitleSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  categoryTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
  },
  selectionCounter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectionCounterText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  categoryContent: {
    marginTop: 8,
    marginLeft: 16,
  },
  categorySportsScroll: {
    flexDirection: 'row',
  },
  categorySportsContainer: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 16,
  },
  allSportsSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  allSportsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sportItem: {
    marginBottom: 8,
  },
  categorySportItem: {
    marginBottom: 0,
  },
  selectedSportItem: {
    transform: [{ scale: 1.05 }],
  },
  disabledSportItem: {
    opacity: 0.4,
  },
  disabledBadge: {
    opacity: 0.5,
  },
});

export default GlassSportFilter;
