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
import { useCreateSportsClub } from '../../hooks/useTRPC.hook';
import { useUIColors } from '../../hooks/useUIColors.hook';
import type { SportType, CreateClubRequest } from '../../types/sport';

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
  const createClubMutation = useCreateSportsClub();

  // Image loading state
  const [imageLoading, setImageLoading] = useState(false);

  // Form state
  const [clubName, setClubName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedSport, setSelectedSport] = useState<SportType>('running');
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
  const sportTypes: SportType[] = [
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
      Alert.alert(
        'Hold up!',
        'Your crew needs a name! What should we call this awesome group?'
      );
      return;
    }

    if (!description.trim()) {
      Alert.alert(
        'Tell us more!',
        "We're curious - what makes your group special? Share the vibe!"
      );
      return;
    }

    if (!locationDescription.trim()) {
      Alert.alert(
        "Where's the fun?",
        'Let people know where you usually hang out and play!'
      );
      return;
    }

    try {
      // Prepare club data
      const clubData: CreateClubRequest & { createdBy: string } = {
        name: clubName.trim(),
        description: description.trim(),
        sportType: selectedSport,
        location: {
          description: locationDescription.trim(),
          coordinates: undefined, // TODO: Add coordinate lookup
        },
        meetingTimes: [], // TODO: Add meeting time selection
        isPublic: isPublic,
        requiresApproval: requiresApproval,
        image: selectedImages[0], // Use first image as main image
        createdBy: currentUserId,
      };

      // Create club using tRPC mutation
      createClubMutation.mutate(clubData, {
        onSuccess: response => {
          const newClub = response.data?.club;
          if (!newClub) {
            Alert.alert('Error', 'Failed to create club');
            return;
          }

          // Handle image uploads if any (placeholder implementation)
          if (selectedImages.length > 0) {
            // In a real implementation, you'd upload to cloud storage
            console.log(
              'Would upload images for club:',
              newClub.id,
              selectedImages
            );
          }

          Alert.alert(
            'Welcome to the club!',
            `${clubName} is now live and ready for members to join!`,
            [
              {
                text: 'Awesome!',
                onPress: () => {
                  resetForm();
                  onClose();
                  onClubCreated?.(newClub.id);
                },
              },
            ]
          );
        },
        onError: error => {
          console.error('Error creating club:', error);
          Alert.alert(
            'Oops!',
            'Something went wrong creating your club. Want to try again?'
          );
        },
      });
    } catch (error) {
      if (__DEV__) console.error('Error creating club:', error);
      Alert.alert(
        'Oops!',
        'Something went wrong creating your club. Want to try again?'
      );
    }
  };

  // Handle image selection (placeholder implementation)
  const handleAddImage = async () => {
    try {
      setImageLoading(true);

      // For now, this is a placeholder implementation
      // In a real app, you'd use expo-image-picker or react-native-image-picker
      Alert.alert(
        'Image Upload',
        'Image upload is not yet implemented. This would open your photo library.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Add Placeholder',
            onPress: () => {
              // Add a placeholder image for demo purposes
              const placeholderUri =
                'https://via.placeholder.com/150x150.png?text=Club+Photo';
              setSelectedImages(prev => [...prev, placeholderUri]);
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error with image handling:', error);
      Alert.alert('Photo trouble!', "Couldn't handle that photo. Try again?");
    } finally {
      setImageLoading(false);
    }
  };

  // Remove image
  const handleRemoveImage = (index: number) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index));
  };

  // Get sport icon
  const getSportIcon = (sport: SportType): keyof typeof Ionicons.glyphMap => {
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
    return iconMap[sport] || 'fitness';
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.modalContent}>
        <KeyboardAvoidingView
          style={styles.keyboardView}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Header */}
            <View style={styles.header}>
              <View style={styles.headerTop}>
                <TouchableOpacity onPress={onClose} style={styles.backButton}>
                  <Ionicons name="close" size={24} color="#FFFFFF" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Start Your Squad!</Text>
                <View style={styles.backButton} />
              </View>
            </View>

            {/* Form Content */}
            <View style={styles.formContainer}>
              {/* Tell Us About Your Squad */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  Tell us about your squad!
                </Text>

                {/* Club Name */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>
                    What should we call your crew?
                  </Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="The Sunrise Runners, Weekend Warriors, etc..."
                    placeholderTextColor="rgba(255, 255, 255, 0.5)"
                    value={clubName}
                    onChangeText={setClubName}
                    maxLength={50}
                  />
                </View>

                {/* Description */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>
                    What makes your group special?
                  </Text>
                  <TextInput
                    style={[styles.textInput, styles.textArea]}
                    placeholder="We're all about fun workouts, good vibes, and maybe some post-game coffee! Everyone welcome - beginners to pros. Let's sweat and laugh together!"
                    placeholderTextColor="rgba(255, 255, 255, 0.5)"
                    value={description}
                    onChangeText={setDescription}
                    multiline
                    numberOfLines={4}
                    maxLength={500}
                  />
                  <Text style={styles.characterCount}>
                    {description.length}/500 (tell your story!)
                  </Text>
                </View>

                {/* Sport Type */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Pick your sport!</Text>
                  <View style={styles.sportTypesContainer}>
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
                          name={getSportIcon(sport)}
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
                            selectedSport === sport &&
                              styles.activeSportTypeText,
                          ]}
                        >
                          {sport.replace('_', ' ')}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>

              {/* Where The Magic Happens */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  Where the magic happens!
                </Text>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>
                    Where do you usually meet up?
                  </Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="Central Park entrance, Basketball Court 2, The beach volleyball nets..."
                    placeholderTextColor="rgba(255, 255, 255, 0.5)"
                    value={locationDescription}
                    onChangeText={setLocationDescription}
                    maxLength={100}
                  />
                </View>

                <View style={styles.locationRow}>
                  <View style={[styles.inputGroup, styles.locationInput]}>
                    <Text style={styles.inputLabel}>Your city</Text>
                    <TextInput
                      style={styles.textInput}
                      placeholder="Ho Chi Minh City"
                      placeholderTextColor="rgba(255, 255, 255, 0.5)"
                      value={selectedCity}
                      onChangeText={setSelectedCity}
                    />
                  </View>

                  <View style={[styles.inputGroup, styles.locationInput]}>
                    <Text style={styles.inputLabel}>
                      Neighborhood (optional)
                    </Text>
                    <TextInput
                      style={styles.textInput}
                      placeholder="District 1, etc."
                      placeholderTextColor="rgba(255, 255, 255, 0.5)"
                      value={selectedWard}
                      onChangeText={setSelectedWard}
                    />
                  </View>
                </View>
              </View>

              {/* Show Off Your Crew */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Show off your crew!</Text>

                <TouchableOpacity
                  style={styles.addImageButton}
                  onPress={handleAddImage}
                  disabled={selectedImages.length >= 5}
                >
                  <View style={styles.addImageContent}>
                    <Ionicons
                      name={'camera'}
                      size={20}
                      color={uiColors.primary}
                    />
                    <Text
                      style={[styles.addImageText, { color: uiColors.primary }]}
                    >
                      {false ? 'Adding awesome pics...' : 'Add Some Photos'}
                    </Text>
                  </View>
                  <Text style={styles.imageLimit}>
                    ({selectedImages.length}/5 - action shots welcome!)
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

              {/* The Fine Print (But Fun!) */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  The fine print (but fun!)
                </Text>

                {/* Public/Private */}
                <View style={styles.settingRow}>
                  <View style={styles.settingInfo}>
                    <Text style={styles.settingTitle}>Open to everyone?</Text>
                    <Text style={styles.settingDescription}>
                      Let anyone discover your awesome group!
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
                    <Text style={styles.settingTitle}>
                      Want to meet people first?
                    </Text>
                    <Text style={styles.settingDescription}>
                      You'll get to say hi before they join the fun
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
                    How big should the squad get? (optional)
                  </Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="Sky's the limit! (or pick a number)"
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

        {/* Bottom Action Button - Fixed at bottom */}
        <View style={styles.bottomButtonContainer}>
          <TouchableOpacity
            onPress={handleCreateClub}
            disabled={createClubMutation.isLoading || imageLoading}
            style={[
              styles.bottomCreateButton,
              { backgroundColor: uiColors.primary },
            ]}
          >
            <Text style={styles.bottomCreateButtonText}>
              {createClubMutation.isLoading
                ? 'Making magic happen...'
                : "Let's Go!"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContent: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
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
  formContainer: {
    padding: 20,
    paddingBottom: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  inputGroup: {
    marginBottom: 12,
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
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  sportTypeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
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
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderStyle: 'dashed',
    marginBottom: 12,
  },
  addImageContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  addImageText: {
    fontSize: 16,
    fontWeight: '500',
  },
  imageLimit: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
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
    marginBottom: 8,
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
  bottomButtonContainer: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    paddingBottom: 40,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
  },
  bottomCreateButton: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomCreateButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
