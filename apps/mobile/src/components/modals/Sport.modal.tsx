import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { SportType, SportTypeInfo } from '../../types/sport';
import { useUIColors } from '../../hooks/useUIColors.hook';

interface GlassSportModalProps {
  visible: boolean;
  selectedSports: SportType[];
  onSportToggle: (sport: SportType) => void;
  onClose: () => void;
  onClearAll: () => void;
}

// Sport type information with proper typing
const SPORT_TYPES: SportTypeInfo[] = [
  {
    id: 'running',
    name: 'Running',
    icon: 'walk',
    description: 'Running groups and communities',
    typicalDuration: 60,
    groupSizeRange: [5, 20],
  },
  {
    id: 'cycling',
    name: 'Cycling',
    icon: 'bicycle',
    description: 'Cycling clubs and bike tours',
    typicalDuration: 90,
    groupSizeRange: [8, 25],
  },
  {
    id: 'tennis',
    name: 'Tennis',
    icon: 'tennisball',
    description: 'Tennis courts and partners',
    typicalDuration: 90,
    groupSizeRange: [2, 8],
  },
  {
    id: 'basketball',
    name: 'Basketball',
    icon: 'basketball',
    description: 'Basketball leagues and pickup games',
    typicalDuration: 90,
    groupSizeRange: [6, 12],
  },
  {
    id: 'volleyball',
    name: 'Volleyball',
    icon: 'american-football',
    description: 'Beach and indoor volleyball',
    typicalDuration: 120,
    groupSizeRange: [8, 16],
  },
  {
    id: 'swimming',
    name: 'Swimming',
    icon: 'water',
    description: 'Swimming groups and training',
    typicalDuration: 60,
    groupSizeRange: [5, 15],
  },
  {
    id: 'hiking',
    name: 'Hiking',
    icon: 'trail-sign',
    description: 'Hiking trails and adventures',
    typicalDuration: 180,
    groupSizeRange: [6, 20],
  },
  {
    id: 'yoga',
    name: 'Yoga',
    icon: 'leaf',
    description: 'Yoga classes and meditation',
    typicalDuration: 75,
    groupSizeRange: [8, 25],
  },
  {
    id: 'soccer',
    name: 'Soccer',
    icon: 'football',
    description: 'Soccer teams and leagues',
    typicalDuration: 90,
    groupSizeRange: [10, 22],
  },
  {
    id: 'badminton',
    name: 'Badminton',
    icon: 'tennisball',
    description: 'Badminton courts and clubs',
    typicalDuration: 60,
    groupSizeRange: [2, 8],
  },
  {
    id: 'table_tennis',
    name: 'Table Tennis',
    icon: 'tennisball',
    description: 'Ping pong tournaments and clubs',
    typicalDuration: 60,
    groupSizeRange: [2, 8],
  },
  {
    id: 'other',
    name: 'Other Sports',
    icon: 'fitness',
    description: 'Fitness and various activities',
    typicalDuration: 60,
    groupSizeRange: [5, 20],
  },
];

const GlassSportModal: React.FC<GlassSportModalProps> = ({
  visible,
  selectedSports,
  onSportToggle,
  onClose,
  onClearAll,
}) => {
  const uiColors = useUIColors();

  const handleSportToggle = (sport: SportType) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSportToggle(sport);
  };

  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onClose();
  };

  const handleClearAll = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onClearAll();
  };

  const renderSportItem = ({ item }: { item: SportTypeInfo }) => {
    const isSelected = selectedSports.includes(item.id);

    return (
      <TouchableOpacity
        style={[
          styles.sportItem,
          isSelected && [
            styles.sportItemSelected,
            { borderColor: uiColors.primary },
          ],
        ]}
        onPress={() => handleSportToggle(item.id)}
        activeOpacity={0.8}
      >
        <View style={styles.sportIconContainer}>
          <Ionicons
            name={item.icon as keyof typeof Ionicons.glyphMap}
            size={24}
            color={isSelected ? uiColors.primary : 'rgba(255, 255, 255, 0.8)'}
          />
        </View>
        <View style={styles.sportInfo}>
          <Text
            style={[
              styles.sportName,
              isSelected && { color: uiColors.primary },
            ]}
          >
            {item.name}
          </Text>
          <Text style={styles.sportDescription}>{item.description}</Text>
          <View style={styles.sportMeta}>
            <Text style={styles.sportMetaText}>
              {item.typicalDuration} min • {item.groupSizeRange[0]}-
              {item.groupSizeRange[1]} people
            </Text>
          </View>
        </View>
        <View style={styles.checkboxContainer}>
          {isSelected ? (
            <View
              style={[
                styles.checkbox,
                styles.checkboxSelected,
                { backgroundColor: uiColors.primary },
              ]}
            >
              <Ionicons name="checkmark" size={16} color="#FFFFFF" />
            </View>
          ) : (
            <View style={styles.checkbox} />
          )}
        </View>
      </TouchableOpacity>
    );
  };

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
          <Text style={styles.headerTitle}>Filter by Sports</Text>
          <TouchableOpacity
            style={styles.clearButton}
            onPress={handleClearAll}
            activeOpacity={0.8}
          >
            <Text style={[styles.clearButtonText, { color: uiColors.primary }]}>
              Clear All
            </Text>
          </TouchableOpacity>
        </View>

        {/* Selection Summary */}
        <View style={styles.summaryContainer}>
          <Text style={styles.summaryText}>
            {selectedSports.length > 0
              ? `${selectedSports.length} sport${selectedSports.length !== 1 ? 's' : ''} selected`
              : 'No sports selected - all clubs will be shown'}
          </Text>
        </View>

        {/* Sports List */}
        <View style={styles.listContainer}>
          <FlatList
            data={SPORT_TYPES}
            renderItem={renderSportItem}
            keyExtractor={item => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
          />
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.applyButton, { backgroundColor: uiColors.primary }]}
            onPress={handleClose}
            activeOpacity={0.8}
          >
            <Text style={styles.applyButtonText}>
              Apply Filter
              {selectedSports.length > 0 ? ` (${selectedSports.length})` : ''}
            </Text>
          </TouchableOpacity>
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
  clearButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  clearButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  summaryContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  summaryText: {
    fontSize: 14,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  listContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  listContent: {
    paddingBottom: 20,
  },
  sportItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  sportIconContainer: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    marginRight: 12,
  },
  sportInfo: {
    flex: 1,
  },
  sportName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  sportDescription: {
    fontSize: 14,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 4,
  },
  sportMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sportMetaText: {
    fontSize: 12,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.6)',
  },
  checkboxContainer: {
    marginLeft: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    borderColor: 'transparent',
  },
  separator: {
    height: 8,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    paddingBottom: 40,
  },
  applyButton: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  sportItemSelected: {
    backgroundColor: 'rgba(255, 107, 53, 0.2)',
  },
});

export default GlassSportModal;
