import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  StyleSheet,
  TextInput,
  Alert,
  Switch,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useClubManagement } from '../hooks/useSupabase';
import { useImageUpload } from '../hooks/useImageUpload';
import { useLocationHierarchy } from '../hooks/useSupabase';
import { useUIColors } from '../hooks/useUIColors';
import type {
  SportType as SupabaseSportType,
  SportClubInsert,
} from '../types/supabase';

interface CreateClubModalProps {
  visible: boolean;
  onClose: () => void;
  onClubCreated?: (clubId: string) => void;
  currentUserId?: string;
  defaultLocation?: {
    city: string;
    ward?: string;
  };
}

export default function CreateClubModal({
  visible,
  onClose,
  onClubCreated,
  currentUserId = '11111111-1111-1111-1111-111111111111', // Sample user for testing
  defaultLocation,
}: CreateClubModalProps) {
  const uiColors = useUIColors();
  const { createClub, loading: clubLoading } = useClubManagement();
  const { uploadImage, pickImage, loading: imageLoading } = useImageUpload();

  // Form state
  const [clubName, setClubName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedSport, setSelectedSport] =
    useState<SupabaseSportType>('running');
  const [locationDescription, setLocationDescription] = useState('');
  const [selectedCity, setSelectedCity] = useState(
    defaultLocation?.city || 'Thành phố Hồ Chí Minh'
  );
  const [selectedWard, setSelectedWard] = useState(defaultLocation?.ward || '');
  const [isPublic, setIsPublic] = useState(true);
  const [requiresApproval, setRequiresApproval] = useState(false);
  const [maxMembers, setMaxMembers] = useState('');
  const [selectedImages, setSelectedImages] = useState<string[]>([]);

  // Available sport types
  const sportTypes: SupabaseSportType[] = [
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

  // Reset form
  const resetForm = () => {
    setClubName('');
    setDescription('');
    setSelectedSport('running');
    setLocationDescription('');
    setSelectedCity(defaultLocation?.city || 'Thành phố Hồ Chí Minh');
    setSelectedWard(defaultLocation?.ward || '');
    setIsPublic(true);
    setRequiresApproval(false);
    setMaxMembers('');
    setSelectedImages([]);
  };

  // Handle form submission
  const handleCreateClub = async () => {
    // Validation
    if (!clubName.trim()) {
      Alert.alert('Error', 'Club name is required');
      return;
    }

    if (!description.trim()) {
      Alert.alert('Error', 'Club description is required');
      return;
    }

    if (!locationDescription.trim()) {
      Alert.alert('Error', 'Location description is required');
      return;
    }

    try {
      // Prepare club data
      const clubData: SportClubInsert = {
        name: clubName.trim(),
        description: description.trim(),
        sport_type: selectedSport,
        location_description: locationDescription.trim(),
        location_country: 'Vietnam',
        location_city: selectedCity,
        location_ward: selectedWard || undefined,
        is_public: isPublic,
        requires_approval: requiresApproval,
        max_members: maxMembers ? parseInt(maxMembers) : undefined,
        created_by: currentUserId,
      };

      // Create club
      const newClub = await createClub(clubData);
      if (!newClub) {
        Alert.alert('Error', 'Failed to create club');
        return;
      }

      // Upload images if any
      if (selectedImages.length > 0) {
        // Note: In a real implementation, you'd want to update the club record
        // with image URLs or create a separate images table
        for (const imageUri of selectedImages) {
          await uploadImage(newClub.id, imageUri);
        }
      }

      Alert.alert(
        'Success',
        `Club "${clubName}" has been created successfully!`,
        [
          {
            text: 'OK',
            onPress: () => {
              resetForm();
              onClose();
              onClubCreated?.(newClub.id);
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error creating club:', error);
      Alert.alert('Error', 'Failed to create club. Please try again.');
    }
  };

  // Handle image selection
  const handleAddImage = async () => {
    try {
      const imageUri = await pickImage();
      if (imageUri) {
        setSelectedImages(prev => [...prev, imageUri]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to select image');
    }
  };

  // Remove image
  const handleRemoveImage = (index: number) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index));
  };

  // Get sport icon
  const getSportIcon = (sport: SupabaseSportType): string => {
    const iconMap: Record<SupabaseSportType, string> = {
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
    return iconMap[sport] || 'fitness';
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView
        style={[
          styles.container,
          { backgroundColor: uiColors.backgroundPrimary },
        ]}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTop}>
              <TouchableOpacity onPress={onClose} style={styles.backButton}>
                <Ionicons name="close" size={24} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Create New Club</Text>
              <TouchableOpacity
                onPress={handleCreateClub}
                disabled={clubLoading || imageLoading}
                style={[
                  styles.createButton,
                  { backgroundColor: uiColors.primary },
                ]}
              >
                <Text style={styles.createButtonText}>
                  {clubLoading ? 'Creating...' : 'Create'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Form Content */}
          <View style={styles.formContainer}>
            {/* Basic Information */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Basic Information</Text>

              {/* Club Name */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Club Name *</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter club name..."
                  placeholderTextColor="rgba(255, 255, 255, 0.5)"
                  value={clubName}
                  onChangeText={setClubName}
                  maxLength={50}
                />
              </View>

              {/* Description */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Description *</Text>
                <TextInput
                  style={[styles.textInput, styles.textArea]}
                  placeholder="Tell people what your club is about..."
                  placeholderTextColor="rgba(255, 255, 255, 0.5)"
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  numberOfLines={4}
                  maxLength={500}
                />
                <Text style={styles.characterCount}>
                  {description.length}/500
                </Text>
              </View>

              {/* Sport Type */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Sport Type</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.sportTypesContainer}
                >
                  {sportTypes.map(sport => (
                    <TouchableOpacity
                      key={sport}
                      style={[
                        styles.sportTypeChip,
                        selectedSport === sport && [
                          styles.activeSportChip,
                          { backgroundColor: uiColors.primary },
                        ],
                      ]}
                      onPress={() => setSelectedSport(sport)}
                    >
                      <Ionicons
                        name={getSportIcon(sport) as any}
                        size={16}
                        color={
                          selectedSport === sport
                            ? '#FFFFFF'
                            : 'rgba(255, 255, 255, 0.7)'
                        }
                      />
                      <Text
                        style={[
                          styles.sportTypeText,
                          selectedSport === sport && styles.activeSportTypeText,
                        ]}
                      >
                        {sport.replace('_', ' ')}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>

            {/* Location */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Location</Text>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Location Description *</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Where do you meet? (e.g., Central Park, Tennis Court 1)"
                  placeholderTextColor="rgba(255, 255, 255, 0.5)"
                  value={locationDescription}
                  onChangeText={setLocationDescription}
                  maxLength={100}
                />
              </View>

              <View style={styles.locationRow}>
                <View style={[styles.inputGroup, styles.locationInput]}>
                  <Text style={styles.inputLabel}>City</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="City"
                    placeholderTextColor="rgba(255, 255, 255, 0.5)"
                    value={selectedCity}
                    onChangeText={setSelectedCity}
                  />
                </View>

                <View style={[styles.inputGroup, styles.locationInput]}>
                  <Text style={styles.inputLabel}>Ward/Area</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="Optional"
                    placeholderTextColor="rgba(255, 255, 255, 0.5)"
                    value={selectedWard}
                    onChangeText={setSelectedWard}
                  />
                </View>
              </View>
            </View>

            {/* Club Photos */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Club Photos</Text>

              <TouchableOpacity
                style={styles.addImageButton}
                onPress={handleAddImage}
                disabled={imageLoading || selectedImages.length >= 5}
              >
                <Ionicons
                  name={imageLoading ? 'hourglass' : 'camera'}
                  size={20}
                  color={uiColors.primary}
                />
                <Text
                  style={[styles.addImageText, { color: uiColors.primary }]}
                >
                  {imageLoading ? 'Uploading...' : 'Add Photo'}
                </Text>
                <Text style={styles.imageLimit}>
                  ({selectedImages.length}/5)
                </Text>
              </TouchableOpacity>

              {selectedImages.length > 0 && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.imagesPreview}
                >
                  {selectedImages.map((imageUri, index) => (
                    <View key={index} style={styles.imagePreviewContainer}>
                      <Image
                        source={{ uri: imageUri }}
                        style={styles.imagePreview}
                        contentFit="cover"
                      />
                      <TouchableOpacity
                        style={styles.removeImageButton}
                        onPress={() => handleRemoveImage(index)}
                      >
                        <Ionicons
                          name="close-circle"
                          size={20}
                          color="#FF3B30"
                        />
                      </TouchableOpacity>
                    </View>
                  ))}
                </ScrollView>
              )}
            </View>

            {/* Settings */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Club Settings</Text>

              {/* Public/Private */}
              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Text style={styles.settingTitle}>Public Club</Text>
                  <Text style={styles.settingDescription}>
                    Anyone can discover and view your club
                  </Text>
                </View>
                <Switch
                  value={isPublic}
                  onValueChange={setIsPublic}
                  trackColor={{
                    false: 'rgba(255, 255, 255, 0.3)',
                    true: uiColors.primary,
                  }}
                  thumbColor="#FFFFFF"
                />
              </View>

              {/* Requires Approval */}
              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Text style={styles.settingTitle}>Approval Required</Text>
                  <Text style={styles.settingDescription}>
                    You'll review join requests before members are added
                  </Text>
                </View>
                <Switch
                  value={requiresApproval}
                  onValueChange={setRequiresApproval}
                  trackColor={{
                    false: 'rgba(255, 255, 255, 0.3)',
                    true: uiColors.primary,
                  }}
                  thumbColor="#FFFFFF"
                />
              </View>

              {/* Max Members */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>
                  Maximum Members (Optional)
                </Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="No limit"
                  placeholderTextColor="rgba(255, 255, 255, 0.5)"
                  value={maxMembers}
                  onChangeText={setMaxMembers}
                  keyboardType="numeric"
                  maxLength={3}
                />
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  createButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  formContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  characterCount: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'right',
    marginTop: 4,
  },
  sportTypesContainer: {
    flexDirection: 'row',
  },
  sportTypeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    marginRight: 8,
    gap: 6,
  },
  activeSportChip: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  sportTypeText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    textTransform: 'capitalize',
  },
  activeSportTypeText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  locationRow: {
    flexDirection: 'row',
    gap: 12,
  },
  locationInput: {
    flex: 1,
  },
  addImageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderStyle: 'dashed',
    gap: 8,
    marginBottom: 16,
  },
  addImageText: {
    fontSize: 16,
    fontWeight: '500',
  },
  imageLimit: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  imagesPreview: {
    flexDirection: 'row',
  },
  imagePreviewContainer: {
    position: 'relative',
    marginRight: 12,
  },
  imagePreview: {
    width: 80,
    height: 80,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  removeImageButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderRadius: 12,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  settingInfo: {
    flex: 1,
    marginRight: 16,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.6)',
    lineHeight: 18,
  },
});
