import React, { useState, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  Modal,
  Dimensions,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Fuse from 'fuse.js';
import { LocationOption, UserLocation } from '../types/sport';
import { VIETNAM_LOCATIONS, formatLocationDisplay } from '../data/vietnamLocations';
import { useUIColors } from '../hooks/useUIColors';

const { height: screenHeight } = Dimensions.get('window');

interface GlassLocationModalProps {
  visible: boolean;
  value: UserLocation | null;
  onLocationSelect: (location: UserLocation) => void;
  onClose: () => void;
}

interface FlattenedLocationOption extends LocationOption {
  displayName: string;
  hierarchy: string; // "Ward 1, Ho Chi Minh City"
}

const GlassLocationModal: React.FC<GlassLocationModalProps> = ({
  visible,
  value,
  onLocationSelect,
  onClose,
}) => {
  const uiColors = useUIColors();
  const [searchQuery, setSearchQuery] = useState('');
  
  // Refs
  const inputRef = useRef<TextInput>(null);

  // Flatten location hierarchy for search
  const flattenedLocations = useMemo(() => {
    const flattened: FlattenedLocationOption[] = [];

    VIETNAM_LOCATIONS.forEach(location => {
      if (location.type === 'city' || location.type === 'province') {
        // Add the city/province itself
        flattened.push({
          ...location,
          displayName: location.name,
          hierarchy: location.name,
        });

        // Add all its wards
        const wards = VIETNAM_LOCATIONS.filter(l => l.parentId === location.id);
        wards.forEach(ward => {
          flattened.push({
            ...ward,
            displayName: formatLocationDisplay(ward),
            hierarchy: `${ward.name}, ${location.name}`,
          });
        });
      }
    });

    return flattened;
  }, []);

  // Fuzzy search configuration
  const fuse = useMemo(() => {
    return new Fuse(flattenedLocations, {
      keys: [
        { name: 'name', weight: 0.4 },
        { name: 'searchTerms', weight: 0.3 },
        { name: 'hierarchy', weight: 0.2 },
        { name: 'displayName', weight: 0.1 },
      ],
      threshold: 0.4, // More lenient matching
      includeScore: true,
      minMatchCharLength: 2,
    });
  }, [flattenedLocations]);

  // Search results
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) {
      // Show popular locations when no search
      return flattenedLocations
        .filter(location => 
          ['VN-HN', 'VN-HCM', 'VN-DN', 'VN-HP', 'VN-CT', 'VN-HUE'].includes(location.id) ||
          location.searchTerms?.some(term => 
            ['central', 'district 1', 'downtown', 'center'].includes(term)
          )
        )
        .slice(0, 12);
    }

    const results = fuse.search(searchQuery);
    return results
      .sort((a, b) => (a.score || 0) - (b.score || 0))
      .slice(0, 15)
      .map(result => result.item);
  }, [searchQuery, fuse, flattenedLocations]);

  // Handle location selection
  const handleLocationSelect = (location: FlattenedLocationOption) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Determine parent location if it's a ward
    let parentLocation: LocationOption | undefined;
    if (location.parentId) {
      parentLocation = VIETNAM_LOCATIONS.find(l => l.id === location.parentId);
    }

    // Create UserLocation object
    const userLocation: UserLocation = {
      country: 'Vietnam',
      city: parentLocation?.name || location.name,
      ward: location.parentId ? location.name : '', // If it's a city/province, no ward
      displayName: location.displayName,
    };

    onLocationSelect(userLocation);
    onClose();
  };

  // Handle search input
  const handleSearchChange = (text: string) => {
    setSearchQuery(text);
  };

  // Clear search
  const clearSearch = () => {
    setSearchQuery('');
    inputRef.current?.focus();
  };

  // Render location item
  const renderLocationItem = ({ item }: { item: FlattenedLocationOption }) => {
    const isWard = !!item.parentId;
    const isSelected = value && value.displayName === item.displayName;

    return (
      <TouchableOpacity
        style={[
          styles.locationItem,
          isSelected && { backgroundColor: 'rgba(255, 107, 53, 0.2)', borderColor: uiColors.primary },
        ]}
        onPress={() => handleLocationSelect(item)}
        activeOpacity={0.8}
      >
        <View style={styles.locationItemContent}>
          <Ionicons
            name={isWard ? 'location-outline' : 'business-outline'}
            size={20}
            color={isSelected ? uiColors.primary : 'rgba(255, 255, 255, 0.7)'}
            style={styles.locationIcon}
          />
          <View style={styles.locationTextContainer}>
            <Text style={[
              styles.locationName,
              isSelected && { color: uiColors.primary }
            ]} numberOfLines={1}>
              {item.name}
            </Text>
            {isWard && (
              <Text style={styles.locationHierarchy} numberOfLines={1}>
                {item.hierarchy}
              </Text>
            )}
          </View>
        </View>
        {isSelected && (
          <Ionicons
            name="checkmark-circle"
            size={20}
            color={uiColors.primary}
          />
        )}
      </TouchableOpacity>
    );
  };

  // Handle modal open
  const handleModalOpen = () => {
    setTimeout(() => {
      inputRef.current?.focus();
    }, 300);
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onShow={handleModalOpen}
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
              <Text style={styles.modalTitle}>Choose Location</Text>
              <Text style={styles.modalSubtitle}>
                Select your city or area to find nearby sports clubs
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

          {/* Search Bar */}
          <View style={styles.searchContainer}>
            <Ionicons
              name="search"
              size={20}
              color="rgba(255, 255, 255, 0.6)"
              style={styles.searchIcon}
            />
            <TextInput
              ref={inputRef}
              style={styles.searchInput}
              placeholder="Type to search cities, wards..."
              placeholderTextColor="rgba(255, 255, 255, 0.5)"
              value={searchQuery}
              onChangeText={handleSearchChange}
              autoCapitalize="none"
              autoCorrect={false}
              autoFocus={false}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                style={styles.clearButton}
                onPress={clearSearch}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="close-circle"
                  size={20}
                  color="rgba(255, 255, 255, 0.6)"
                />
              </TouchableOpacity>
            )}
          </View>

          {/* Results Header */}
          <View style={styles.resultsHeader}>
            <Text style={styles.resultsTitle}>
              {searchQuery ? `Results for "${searchQuery}"` : 'Popular Locations'}
            </Text>
            <Text style={styles.resultsCount}>
              {searchResults.length} location{searchResults.length !== 1 ? 's' : ''}
            </Text>
          </View>

          {/* Results List */}
          <FlatList
            data={searchResults}
            keyExtractor={(item) => item.id}
            renderItem={renderLocationItem}
            style={styles.resultsList}
            contentContainerStyle={styles.resultsContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={() => (
              <View style={styles.emptyContainer}>
                <Ionicons
                  name="search"
                  size={48}
                  color="rgba(255, 255, 255, 0.3)"
                />
                <Text style={styles.emptyTitle}>No locations found</Text>
                <Text style={styles.emptyText}>
                  Try searching with different keywords
                </Text>
              </View>
            )}
          />

          {/* Current Selection (if any) */}
          {value && (
            <View style={styles.currentSelection}>
              <View style={styles.currentSelectionContent}>
                <Ionicons
                  name="location"
                  size={18}
                  color={uiColors.primary}
                />
                <Text style={styles.currentSelectionText}>
                  Current: {value.displayName}
                </Text>
              </View>
            </View>
          )}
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

  // Search
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 24,
    marginTop: 16,
    marginBottom: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },

  searchIcon: {
    marginRight: 12,
  },

  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '400',
  },

  clearButton: {
    marginLeft: 8,
    padding: 4,
  },

  // Results
  resultsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    marginBottom: 12,
  },

  resultsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  resultsCount: {
    fontSize: 14,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.6)',
  },

  resultsList: {
    flex: 1,
  },

  resultsContent: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },

  // Location Item
  locationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },

  locationItemContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },

  locationIcon: {
    marginRight: 12,
  },

  locationTextContainer: {
    flex: 1,
  },

  locationName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 2,
  },

  locationHierarchy: {
    fontSize: 13,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.6)',
  },

  // Empty State
  emptyContainer: {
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

  emptyText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    lineHeight: 20,
  },

  // Current Selection
  currentSelection: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
  },

  currentSelectionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  currentSelectionText: {
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.8)',
  },
});

export default GlassLocationModal;