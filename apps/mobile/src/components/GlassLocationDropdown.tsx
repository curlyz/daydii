import React, { useState, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  Animated,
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

interface GlassLocationDropdownProps {
  value: UserLocation | null;
  onLocationSelect: (location: UserLocation) => void;
  placeholder?: string;
  style?: any;
}

interface FlattenedLocationOption extends LocationOption {
  displayName: string;
  hierarchy: string; // "Ward 1, Ho Chi Minh City"
}

const GlassLocationDropdown: React.FC<GlassLocationDropdownProps> = ({
  value,
  onLocationSelect,
  placeholder = "Search location...",
  style,
}) => {
  const uiColors = useUIColors();
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [focusedIndex, setFocusedIndex] = useState(0);

  // Animation values
  const dropdownHeight = useRef(new Animated.Value(0)).current;
  const dropdownOpacity = useRef(new Animated.Value(0)).current;

  // Refs
  const inputRef = useRef<TextInput>(null);
  const flatListRef = useRef<FlatList>(null);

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
        .slice(0, 8);
    }

    const results = fuse.search(searchQuery);
    return results
      .sort((a, b) => (a.score || 0) - (b.score || 0))
      .slice(0, 10)
      .map(result => result.item);
  }, [searchQuery, fuse, flattenedLocations]);

  // Animate dropdown
  const animateDropdown = (open: boolean) => {
    const toHeight = open ? Math.min(300, screenHeight * 0.4) : 0;
    const toOpacity = open ? 1 : 0;

    Animated.parallel([
      Animated.spring(dropdownHeight, {
        toValue: toHeight,
        useNativeDriver: false,
        tension: 300,
        friction: 25,
      }),
      Animated.timing(dropdownOpacity, {
        toValue: toOpacity,
        duration: 200,
        useNativeDriver: false,
      }),
    ]).start();
  };

  // Handle dropdown open/close
  const toggleDropdown = () => {
    if (!isOpen) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setIsOpen(true);
      animateDropdown(true);
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      closeDropdown();
    }
  };

  const closeDropdown = () => {
    setIsOpen(false);
    animateDropdown(false);
    inputRef.current?.blur();
    setSearchQuery('');
    setFocusedIndex(0);
  };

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
    closeDropdown();
  };

  // Handle search input
  const handleSearchChange = (text: string) => {
    setSearchQuery(text);
    setFocusedIndex(0);
  };

  // Render location item
  const renderLocationItem = ({ item, index }: { item: FlattenedLocationOption; index: number }) => {
    const isWard = !!item.parentId;
    const isFocused = index === focusedIndex;

    return (
      <TouchableOpacity
        style={[
          styles.locationItem,
          isFocused && { backgroundColor: 'rgba(255, 255, 255, 0.15)' },
        ]}
        onPress={() => handleLocationSelect(item)}
        activeOpacity={0.8}
      >
        <View style={styles.locationItemContent}>
          <Ionicons
            name={isWard ? 'location-outline' : 'business-outline'}
            size={18}
            color={uiColors.primary}
            style={styles.locationIcon}
          />
          <View style={styles.locationTextContainer}>
            <Text style={styles.locationName} numberOfLines={1}>
              {item.name}
            </Text>
            {isWard && (
              <Text style={styles.locationHierarchy} numberOfLines={1}>
                {item.hierarchy}
              </Text>
            )}
          </View>
        </View>
        <Ionicons
          name="chevron-forward"
          size={16}
          color="rgba(255, 255, 255, 0.4)"
        />
      </TouchableOpacity>
    );
  };

  // Get display value
  const getDisplayValue = () => {
    if (value) {
      return value.displayName;
    }
    return '';
  };

  return (
    <View style={[styles.container, style]}>
      {/* Main Input */}
      <TouchableOpacity
        style={[
          styles.inputContainer,
          isOpen && styles.inputContainerOpen,
        ]}
        onPress={toggleDropdown}
        activeOpacity={0.8}
      >
        <Ionicons
          name="location"
          size={20}
          color={value ? uiColors.primary : 'rgba(255, 255, 255, 0.6)'}
        />
        <Text style={[
          styles.inputText,
          !value && styles.placeholderText,
        ]} numberOfLines={1}>
          {getDisplayValue() || placeholder}
        </Text>
        <Ionicons
          name={isOpen ? 'chevron-up' : 'chevron-down'}
          size={20}
          color="rgba(255, 255, 255, 0.6)"
        />
      </TouchableOpacity>

      {/* Dropdown */}
      <Animated.View
        style={[
          styles.dropdown,
          {
            height: dropdownHeight,
            opacity: dropdownOpacity,
          },
        ]}
      >
        {/* Search Input */}
        <View style={styles.searchContainer}>
          <Ionicons
            name="search"
            size={18}
            color="rgba(255, 255, 255, 0.6)"
          />
          <TextInput
            ref={inputRef}
            style={styles.searchInput}
            placeholder="Type to search..."
            placeholderTextColor="rgba(255, 255, 255, 0.5)"
            value={searchQuery}
            onChangeText={handleSearchChange}
            autoCapitalize="none"
            autoCorrect={false}
            clearButtonMode="while-editing"
          />
        </View>

        {/* Results List */}
        <FlatList
          ref={flatListRef}
          data={searchResults}
          keyExtractor={(item) => item.id}
          renderItem={renderLocationItem}
          style={styles.resultsList}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={() => (
            <View style={styles.emptyContainer}>
              <Ionicons
                name="search"
                size={32}
                color="rgba(255, 255, 255, 0.3)"
              />
              <Text style={styles.emptyText}>
                {searchQuery ? 'No locations found' : 'Start typing to search'}
              </Text>
            </View>
          )}
        />
      </Animated.View>

      {/* Backdrop to close dropdown */}
      {isOpen && (
        <TouchableOpacity
          style={styles.backdrop}
          onPress={closeDropdown}
          activeOpacity={1}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    zIndex: 1000,
  },

  // Input Container
  inputContainer: {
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
  inputContainerOpen: {
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderBottomColor: 'transparent',
  },
  inputText: {
    flex: 1,
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  placeholderText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontWeight: '400',
  },

  // Dropdown
  dropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
    }),
  },

  // Search Container
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '400',
  },

  // Results List
  resultsList: {
    flex: 1,
  },

  // Location Item
  locationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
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
    fontWeight: '500',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  locationHierarchy: {
    fontSize: 13,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.7)',
  },

  // Empty State
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  emptyText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    marginTop: 8,
  },

  // Backdrop
  backdrop: {
    position: 'absolute',
    top: '100%',
    left: -1000,
    right: -1000,
    bottom: -1000,
    backgroundColor: 'transparent',
    zIndex: -1,
  },
});

export default GlassLocationDropdown;