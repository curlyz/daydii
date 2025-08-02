import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Dimensions,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { SportType } from '../types/sport';
import { useUIColors } from '../hooks/useUIColors';

const { height: screenHeight } = Dimensions.get('window');

interface GlassSportModalProps {
  visible: boolean;
  selectedSports: SportType[];
  onSportToggle: (sport: SportType) => void;
  onClose: () => void;
  onClearAll: () => void;
}

// Sport type definitions with icons and descriptions
const SPORT_OPTIONS: Array<{
  id: SportType;
  name: string;
  icon: string;
  description: string;
  category: 'popular' | 'individual' | 'team' | 'fitness';
}> = [
  // Popular Sports
  { id: 'running', name: 'Running', icon: 'walk', description: 'Jogging and running groups', category: 'popular' },
  { id: 'cycling', name: 'Cycling', icon: 'bicycle', description: 'Road and trail cycling', category: 'popular' },
  { id: 'swimming', name: 'Swimming', icon: 'water', description: 'Pool and open water', category: 'popular' },
  { id: 'yoga', name: 'Yoga', icon: 'leaf', description: 'Mindful movement', category: 'popular' },
  
  // Team Sports
  { id: 'soccer', name: 'Soccer', icon: 'football', description: 'Football matches', category: 'team' },
  { id: 'basketball', name: 'Basketball', icon: 'basketball', description: 'Court games', category: 'team' },
  { id: 'volleyball', name: 'Volleyball', icon: 'american-football', description: 'Beach and court', category: 'team' },
  
  // Racquet Sports
  { id: 'tennis', name: 'Tennis', icon: 'tennisball', description: 'Court tennis', category: 'individual' },
  { id: 'badminton', name: 'Badminton', icon: 'tennisball', description: 'Indoor and outdoor', category: 'individual' },
  { id: 'table_tennis', name: 'Table Tennis', icon: 'tennisball', description: 'Ping pong matches', category: 'individual' },
  
  // Outdoor Activities
  { id: 'hiking', name: 'Hiking', icon: 'trail-sign', description: 'Nature walks', category: 'fitness' },
  { id: 'other', name: 'Other Sports', icon: 'fitness', description: 'Various activities', category: 'fitness' },
];

const CATEGORIES = [
  { id: 'popular', name: 'Popular', icon: 'star' },
  { id: 'team', name: 'Team Sports', icon: 'people' },
  { id: 'individual', name: 'Individual', icon: 'person' },
  { id: 'fitness', name: 'Fitness', icon: 'fitness' },
] as const;

const GlassSportModal: React.FC<GlassSportModalProps> = ({
  visible,
  selectedSports,
  onSportToggle,
  onClose,
  onClearAll,
}) => {
  const uiColors = useUIColors();
  const [activeCategory, setActiveCategory] = useState<string>('popular');

  // Filter sports by category
  const filteredSports = SPORT_OPTIONS.filter(sport => sport.category === activeCategory);

  // Handle sport selection
  const handleSportToggle = (sport: SportType) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSportToggle(sport);
  };

  // Handle category change
  const handleCategoryChange = (categoryId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActiveCategory(categoryId);
  };

  // Handle clear all
  const handleClearAll = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onClearAll();
  };

  // Handle apply filters (close modal)
  const handleApply = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onClose();
  };

  // Render sport item
  const renderSportItem = (sport: typeof SPORT_OPTIONS[0]) => {
    const isSelected = selectedSports.includes(sport.id);

    return (
      <TouchableOpacity
        key={sport.id}
        style={[
          styles.sportItem,
          isSelected && { 
            backgroundColor: '#FFFFFF', 
            borderColor: '#FFFFFF' 
          },
        ]}
        onPress={() => handleSportToggle(sport.id)}
        activeOpacity={0.8}
      >
        <View style={styles.sportItemContent}>
          <View style={styles.sportIconContainer}>
            <Ionicons
              name={sport.icon as any}
              size={24}
              color={isSelected ? uiColors.backgroundPrimary : 'rgba(255, 255, 255, 0.7)'}
            />
          </View>
          <View style={styles.sportTextContainer}>
            <Text style={[
              styles.sportName,
              isSelected && { color: uiColors.backgroundPrimary }
            ]}>
              {sport.name}
            </Text>
            <Text style={[
              styles.sportDescription,
              isSelected && { color: 'rgba(0, 0, 0, 0.6)' }
            ]}>
              {sport.description}
            </Text>
          </View>
        </View>
        {isSelected && (
          <Ionicons
            name="checkmark-circle"
            size={20}
            color={uiColors.backgroundPrimary}
          />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      statusBarTranslucent={true}
    >
      <View style={styles.modalOverlay}>
        {/* Background blur effect */}
        <TouchableOpacity 
          style={styles.backdrop} 
          onPress={onClose}
          activeOpacity={1}
        />
        
        {/* Modal Content */}
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <View style={styles.headerContent}>
              <Text style={styles.modalTitle}>Filter by Sports</Text>
              <Text style={styles.modalSubtitle}>
                Choose the sports you're interested in
              </Text>
            </View>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={onClose}
              activeOpacity={0.8}
            >
              <Ionicons name="close" size={24} color="rgba(255, 255, 255, 0.8)" />
            </TouchableOpacity>
          </View>

          {/* Category Tabs */}
          <View style={styles.categoryContainer}>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryScrollContent}
            >
              {CATEGORIES.map((category) => {
                const isActive = activeCategory === category.id;
                return (
                  <TouchableOpacity
                    key={category.id}
                    style={[
                      styles.categoryTab,
                      isActive && { 
                        backgroundColor: '#FFFFFF',
                        borderColor: '#FFFFFF',
                      },
                    ]}
                    onPress={() => handleCategoryChange(category.id)}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name={category.icon as any}
                      size={18}
                      color={isActive ? uiColors.backgroundPrimary : 'rgba(255, 255, 255, 0.7)'}
                    />
                    <Text style={[
                      styles.categoryTabText,
                      isActive && { color: uiColors.backgroundPrimary, fontWeight: '600' }
                    ]}>
                      {category.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Sports List */}
          <ScrollView 
            style={styles.sportsList}
            contentContainerStyle={styles.sportsContent}
            showsVerticalScrollIndicator={false}
          >
            {filteredSports.map(renderSportItem)}
          </ScrollView>

          {/* Footer Actions */}
          <View style={styles.modalFooter}>
            {/* Selection Summary */}
            <View style={styles.selectionSummary}>
              <Text style={styles.selectionText}>
                {selectedSports.length > 0 
                  ? `${selectedSports.length} sport${selectedSports.length !== 1 ? 's' : ''} selected`
                  : 'No sports selected'
                }
              </Text>
            </View>

            {/* Action Buttons */}
            <View style={styles.actionButtons}>
              {selectedSports.length > 0 && (
                <TouchableOpacity
                  style={styles.clearButton}
                  onPress={handleClearAll}
                  activeOpacity={0.8}
                >
                  <Text style={styles.clearButtonText}>Clear All</Text>
                </TouchableOpacity>
              )}
              
              <TouchableOpacity
                style={[
                  styles.applyButton,
                  { backgroundColor: '#FFFFFF' }
                ]}
                onPress={handleApply}
                activeOpacity={0.8}
              >
                <Text style={[styles.applyButtonText, { color: uiColors.backgroundPrimary }]}>
                  Apply {selectedSports.length > 0 ? `(${selectedSports.length})` : ''}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },

  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },

  modalContainer: {
    height: screenHeight * 0.85,
    backgroundColor: 'rgba(15, 15, 15, 0.95)',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
      },
      android: {
        elevation: 16,
      },
    }),
  },

  // Header
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },

  headerContent: {
    flex: 1,
    marginRight: 16,
  },

  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },

  modalSubtitle: {
    fontSize: 14,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.7)',
    lineHeight: 20,
  },

  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Categories
  categoryContainer: {
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },

  categoryScrollContent: {
    paddingHorizontal: 24,
    gap: 12,
  },

  categoryTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    gap: 6,
  },

  categoryTabText: {
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.7)',
  },

  // Sports List
  sportsList: {
    flex: 1,
  },

  sportsContent: {
    padding: 24,
    gap: 12,
  },

  sportItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },

  sportItemContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },

  sportIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },

  sportTextContainer: {
    flex: 1,
  },

  sportName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 2,
  },

  sportDescription: {
    fontSize: 13,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.6)',
  },

  // Footer
  modalFooter: {
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
  },

  selectionSummary: {
    marginBottom: 16,
    alignItems: 'center',
  },

  selectionText: {
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.8)',
  },

  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },

  clearButton: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
  },

  clearButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.8)',
  },

  applyButton: {
    flex: 2,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
  },

  applyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    // color will be set inline based on selection state
  },
});

export default GlassSportModal;