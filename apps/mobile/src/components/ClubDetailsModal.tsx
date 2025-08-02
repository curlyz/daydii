import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Modal, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useClub, useClubManagement } from '../hooks/useSupabase';
import { useImageUpload } from '../hooks/useImageUpload';
import { useUIColors } from '../hooks/useUIColors';

interface ClubDetailsModalProps {
  clubId: string;
  visible: boolean;
  onClose: () => void;
  currentUserId?: string;
}

export default function ClubDetailsModal({ 
  clubId, 
  visible, 
  onClose, 
  currentUserId = '11111111-1111-1111-1111-111111111111' // Sample user for testing
}: ClubDetailsModalProps) {
  const uiColors = useUIColors();
  const { club, members, loading } = useClub(clubId);
  const { joinClub, leaveClub, loading: actionLoading } = useClubManagement();
  const { uploadImage, deleteImage, pickImage, loading: imageLoading } = useImageUpload();
  
  // Local state for image management
  const [clubImages, setClubImages] = useState<string[]>([]);

  const handleJoinClub = async () => {
    if (!club || !currentUserId) return;
    
    const membership = {
      club_id: club.id,
      user_id: currentUserId,
      role: 'member' as const,
      status: club.requires_approval ? 'pending' as const : 'active' as const,
      join_message: 'Excited to join this group!'
    };
    
    const result = await joinClub(membership);
    if (result) {
      console.log('Successfully joined club!');
    }
  };

  const handleLeaveClub = async () => {
    if (!club || !currentUserId) return;
    
    const success = await leaveClub(club.id, currentUserId);
    if (success) {
      console.log('Successfully left club!');
    }
  };

  if (loading) {
    return (
      <Modal visible={visible} animationType="slide" transparent>
        <View style={[styles.container, { backgroundColor: uiColors.backgroundPrimary }]}>
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading club details...</Text>
          </View>
        </View>
      </Modal>
    );
  }

  if (!club) {
    return (
      <Modal visible={visible} animationType="slide" transparent>
        <View style={[styles.container, { backgroundColor: uiColors.backgroundPrimary }]}>
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle" size={48} color="rgba(255, 255, 255, 0.5)" />
            <Text style={styles.errorText}>Club not found</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Text style={[styles.closeButtonText, { color: uiColors.primary }]}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  }

  const isUserMember = members.some(m => 
    m.user_id === currentUserId && m.status === 'active'
  );
  
  const isUserCreator = members.some(m => 
    m.user_id === currentUserId && m.role === 'creator'
  );

  const getSportIcon = (sportType: string): string => {
    const iconMap: Record<string, string> = {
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
  
  // Handle image upload
  const handleImageUpload = async () => {
    try {
      const imageUri = await pickImage();
      if (!imageUri) return;
      
      const result = await uploadImage(clubId, imageUri);
      if (result.success && result.url) {
        setClubImages(prev => [...prev, result.url!]);
        Alert.alert('Success', 'Image uploaded successfully!');
      } else {
        Alert.alert('Error', result.error || 'Failed to upload image');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to upload image');
    }
  };
  
  // Handle image delete
  const handleImageDelete = async (imageUrl: string, index: number) => {
    Alert.alert(
      'Delete Image',
      'Are you sure you want to delete this image?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const success = await deleteImage(imageUrl);
            if (success) {
              setClubImages(prev => prev.filter((_, i) => i !== index));
              Alert.alert('Success', 'Image deleted successfully!');
            } else {
              Alert.alert('Error', 'Failed to delete image');
            }
          },
        },
      ]
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={[styles.container, { backgroundColor: uiColors.backgroundPrimary }]}>
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTop}>
              <TouchableOpacity onPress={onClose} style={styles.backButton}>
                <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Club Details</Text>
              <View style={styles.placeholder} />
            </View>
          </View>

          {/* Club Info Card */}
          <View style={styles.clubCard}>
            <View style={styles.clubHeader}>
              <View style={styles.clubTitleRow}>
                <Ionicons
                  name={getSportIcon(club.sport_type) as any}
                  size={24}
                  color={uiColors.primary}
                />
                <Text style={styles.clubName}>{club.name}</Text>
              </View>
              <View style={styles.clubMeta}>
                <Text style={[styles.sportType, { color: uiColors.primary }]}>
                  {club.sport_type.replace('_', ' ').toUpperCase()}
                </Text>
                <Text style={styles.memberCount}>
                  {club.member_count} member{club.member_count !== 1 ? 's' : ''}
                </Text>
              </View>
            </View>

            <Text style={styles.clubDescription}>
              {club.description || 'No description available'}
            </Text>

            {/* Location */}
            <View style={styles.infoRow}>
              <Ionicons name="location" size={18} color="rgba(255, 255, 255, 0.7)" />
              <Text style={styles.infoText}>{club.location_description}</Text>
            </View>

            {/* Club Settings */}
            <View style={styles.settingsRow}>
              {!club.is_public && (
                <View style={styles.settingChip}>
                  <Ionicons name="lock-closed" size={14} color="rgba(255, 255, 255, 0.8)" />
                  <Text style={styles.settingText}>Private</Text>
                </View>
              )}
              {club.requires_approval && (
                <View style={styles.settingChip}>
                  <Ionicons name="checkmark-circle" size={14} color="rgba(255, 255, 255, 0.8)" />
                  <Text style={styles.settingText}>Approval Required</Text>
                </View>
              )}
            </View>
          </View>

          {/* Club Images Section */}
          <View style={styles.imagesSection}>
            <View style={styles.imagesSectionHeader}>
              <Text style={styles.sectionTitle}>Club Photos</Text>
              {(isUserMember || isUserCreator) && (
                <TouchableOpacity
                  onPress={handleImageUpload}
                  disabled={imageLoading}
                  style={styles.uploadButton}
                >
                  <Ionicons 
                    name={imageLoading ? "hourglass" : "camera"} 
                    size={16} 
                    color={uiColors.primary} 
                  />
                  <Text style={[styles.uploadButtonText, { color: uiColors.primary }]}>
                    {imageLoading ? 'Uploading...' : 'Add Photo'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
            
            {clubImages.length === 0 ? (
              <View style={styles.noImagesContainer}>
                <Ionicons name="images" size={32} color="rgba(255, 255, 255, 0.3)" />
                <Text style={styles.noImagesText}>No photos yet</Text>
                {(isUserMember || isUserCreator) && (
                  <Text style={styles.noImagesSubtext}>Be the first to share a photo!</Text>
                )}
              </View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imagesScrollView}>
                {clubImages.map((imageUrl, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.imageContainer}
                    onPress={() => {
                      // TODO: Implement full-screen image viewer
                      Alert.alert('Image View', 'Full-screen image viewer coming soon!');
                    }}
                    onLongPress={() => {
                      if (isUserCreator) {
                        handleImageDelete(imageUrl, index);
                      }
                    }}
                  >
                    <Image
                      source={{ uri: imageUrl }}
                      style={styles.clubImage}
                      contentFit="cover"
                    />
                    {isUserCreator && (
                      <View style={styles.imageDeleteOverlay}>
                        <Ionicons name="trash" size={14} color="#FFFFFF" />
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>

          {/* Members Section */}
          <View style={styles.membersSection}>
            <Text style={styles.sectionTitle}>
              Members ({members.length})
            </Text>
            {members.length === 0 ? (
              <Text style={styles.noMembersText}>No members to display</Text>
            ) : (
              members.map(member => (
                <View key={member.id} style={styles.memberItem}>
                  <View style={styles.memberInfo}>
                    <View style={styles.memberAvatar}>
                      <Ionicons name="person" size={20} color="rgba(255, 255, 255, 0.8)" />
                    </View>
                    <View style={styles.memberDetails}>
                      <Text style={styles.memberName}>
                        {(member as any).users?.username || 'Unknown User'}
                      </Text>
                      <Text style={styles.memberRole}>
                        {member.role} • {member.status}
                      </Text>
                    </View>
                  </View>
                  {member.role === 'creator' && (
                    <View style={styles.creatorBadge}>
                      <Ionicons name="star" size={12} color="#FFD700" />
                      <Text style={styles.creatorText}>Creator</Text>
                    </View>
                  )}
                </View>
              ))
            )}
          </View>

          {/* Actions */}
          <View style={styles.actionsSection}>
            {isUserMember ? (
              <TouchableOpacity
                onPress={handleLeaveClub}
                disabled={actionLoading}
                style={[styles.actionButton, styles.leaveButton]}
              >
                <Ionicons name="exit" size={20} color="#FFFFFF" />
                <Text style={styles.actionButtonText}>
                  {actionLoading ? 'Leaving...' : 'Leave Club'}
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                onPress={handleJoinClub}
                disabled={actionLoading}
                style={[
                  styles.actionButton, 
                  styles.joinButton,
                  { backgroundColor: club.requires_approval ? '#FF9500' : uiColors.primary }
                ]}
              >
                <Ionicons 
                  name={club.requires_approval ? "hourglass" : "add-circle"} 
                  size={20} 
                  color="#FFFFFF" 
                />
                <Text style={styles.actionButtonText}>
                  {actionLoading 
                    ? 'Joining...' 
                    : club.requires_approval 
                      ? 'Request to Join' 
                      : 'Join Club'
                  }
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </View>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  errorText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 18,
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 24,
  },
  closeButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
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
  placeholder: {
    width: 32,
  },
  clubCard: {
    marginHorizontal: 20,
    marginBottom: 24,
    padding: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  clubHeader: {
    marginBottom: 16,
  },
  clubTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  clubName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    flex: 1,
  },
  clubMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sportType: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  memberCount: {
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.7)',
  },
  clubDescription: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    lineHeight: 24,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    flex: 1,
  },
  settingsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  settingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
  },
  settingText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '500',
  },
  membersSection: {
    marginHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  noMembersText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 14,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  memberItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    marginBottom: 8,
  },
  memberInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  memberAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  memberDetails: {
    flex: 1,
  },
  memberName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  memberRole: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    textTransform: 'capitalize',
  },
  creatorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    borderRadius: 12,
  },
  creatorText: {
    fontSize: 10,
    color: '#FFD700',
    fontWeight: '600',
  },
  actionsSection: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  joinButton: {
    // backgroundColor set inline
  },
  leaveButton: {
    backgroundColor: '#FF3B30',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },

  // Images Section
  imagesSection: {
    marginHorizontal: 20,
    marginBottom: 24,
  },
  imagesSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  uploadButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  noImagesContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  noImagesText: {
    fontSize: 16,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.6)',
    marginTop: 8,
  },
  noImagesSubtext: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.4)',
    marginTop: 4,
    textAlign: 'center',
  },
  imagesScrollView: {
    flexDirection: 'row',
  },
  imageContainer: {
    position: 'relative',
    marginRight: 12,
  },
  clubImage: {
    width: 120,
    height: 80,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  imageDeleteOverlay: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 12,
    padding: 4,
  },
});