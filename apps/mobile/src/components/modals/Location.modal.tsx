import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { UserLocation } from '../../types/sport';
import { useUIColors } from '../../hooks/useUIColors.hook';

interface GlassLocationModalProps {
  visible: boolean;
  value: UserLocation | null;
  onLocationSelect: (location: UserLocation) => void;
  onClose: () => void;
}

// Mock location data for demonstration
const MOCK_LOCATIONS: UserLocation[] = [
  {
    country: 'United States',
    city: 'San Francisco',
    ward: 'Mission District',
    displayName: 'Mission District, San Francisco, CA',
    coordinates: { latitude: 37.7749, longitude: -122.4194 },
  },
  {
    country: 'United States',
    city: 'San Francisco',
    ward: 'Castro',
    displayName: 'Castro, San Francisco, CA',
    coordinates: { latitude: 37.7609, longitude: -122.435 },
  },
  {
    country: 'United States',
    city: 'San Francisco',
    ward: 'Chinatown',
    displayName: 'Chinatown, San Francisco, CA',
    coordinates: { latitude: 37.7941, longitude: -122.4078 },
  },
  {
    country: 'United States',
    city: 'San Francisco',
    displayName: 'San Francisco, CA',
    coordinates: { latitude: 37.7749, longitude: -122.4194 },
  },
  {
    country: 'United States',
    city: 'Oakland',
    displayName: 'Oakland, CA',
    coordinates: { latitude: 37.8044, longitude: -122.2712 },
  },
  {
    country: 'United States',
    city: 'Berkeley',
    displayName: 'Berkeley, CA',
    coordinates: { latitude: 37.8715, longitude: -122.273 },
  },
  {
    country: 'United States',
    city: 'Palo Alto',
    displayName: 'Palo Alto, CA',
    coordinates: { latitude: 37.4419, longitude: -122.143 },
  },
];

const GlassLocationModal: React.FC<GlassLocationModalProps> = ({
  visible,
  value,
  onLocationSelect,
  onClose,
}) => {
  const uiColors = useUIColors();
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredLocations, setFilteredLocations] =
    useState<UserLocation[]>(MOCK_LOCATIONS);

  // Filter locations based on search query
  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredLocations(MOCK_LOCATIONS);
    } else {
      const query = searchQuery.toLowerCase();
      setFilteredLocations(
        MOCK_LOCATIONS.filter(
          location =>
            location.displayName.toLowerCase().includes(query) ||
            location.city.toLowerCase().includes(query) ||
            location.country.toLowerCase().includes(query) ||
            (location.ward && location.ward.toLowerCase().includes(query))
        )
      );
    }
  }, [searchQuery]);

  const handleLocationSelect = (location: UserLocation) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onLocationSelect(location);
    onClose();
  };

  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSearchQuery('');
    onClose();
  };

  const renderLocationItem = ({ item }: { item: UserLocation }) => (
    <TouchableOpacity
      style={[
        styles.locationItem,
        value?.displayName === item.displayName && [
          styles.locationItemSelected,
          { borderColor: uiColors.primary },
        ],
      ]}
      onPress={() => handleLocationSelect(item)}
      activeOpacity={0.8}
    >
      <View style={styles.locationInfo}>
        <Text style={styles.locationName}>{item.displayName}</Text>
        {item.ward && (
          <Text style={styles.locationSubtext}>
            {item.ward}, {item.city}
          </Text>
        )}
        <Text style={styles.locationCountry}>{item.country}</Text>
      </View>
      <Ionicons
        name="chevron-forward"
        size={20}
        color="rgba(255, 255, 255, 0.6)"
      />
    </TouchableOpacity>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={handleClose}
            activeOpacity={0.8}
          >
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Choose Location</Text>
          <View style={styles.closeButton} />
        </View>

        {/* Search Input */}
        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <Ionicons
              name="search"
              size={20}
              color="rgba(255, 255, 255, 0.6)"
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Search cities, areas..."
              placeholderTextColor="rgba(255, 255, 255, 0.6)"
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoFocus={false}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => setSearchQuery('')}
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
        </View>

        {/* Location List */}
        <View style={styles.listContainer}>
          <FlatList
            data={filteredLocations}
            renderItem={renderLocationItem}
            keyExtractor={item => item.displayName}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
          />
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Select your location to find nearby sports clubs
          </Text>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  closeButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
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
  listContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  listContent: {
    paddingBottom: 20,
  },
  locationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  locationItemSelected: {
    backgroundColor: 'rgba(255, 107, 53, 0.2)',
  },
  locationInfo: {
    flex: 1,
  },
  locationName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  locationSubtext: {
    fontSize: 14,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 2,
  },
  locationCountry: {
    fontSize: 12,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.6)',
  },
  separator: {
    height: 8,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    paddingBottom: 40,
  },
  footerText: {
    fontSize: 14,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default GlassLocationModal;
