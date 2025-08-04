import React from 'react';
import {
  Modal,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { CreateClubForm } from './CreateClubForm';
import { useCreateClubState } from './hooks/useCreateClubState';
import { useCreateClubSubmission } from './hooks/useCreateClubSubmission';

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
  currentUserId = '11111111-1111-1111-1111-111111111111',
  defaultLocation,
}: CreateClubModalProps) {
  const {
    validation,
    selectedSport,
    setSelectedSport,
    isPublic,
    setIsPublic,
    requiresApproval,
    setRequiresApproval,
    selectedImages: _selectedImages,
    setSelectedImages,
    resetForm,
  } = useCreateClubState(defaultLocation);

  const { handleCreateClub, imageLoading } = useCreateClubSubmission({
    validation,
    selectedSport,
    isPublic,
    requiresApproval,
    selectedImages: _selectedImages,
    currentUserId,
    onClose,
    onClubCreated,
    resetForm,
  });

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingView}
      >
        <CreateClubForm
          validation={validation}
          selectedSport={selectedSport}
          setSelectedSport={setSelectedSport}
          isPublic={isPublic}
          setIsPublic={setIsPublic}
          requiresApproval={requiresApproval}
          setRequiresApproval={setRequiresApproval}
          selectedImages={_selectedImages}
          setSelectedImages={setSelectedImages}
          onClose={onClose}
          onSubmit={handleCreateClub}
          imageLoading={imageLoading}
        />
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  keyboardAvoidingView: {
    flex: 1,
  },
});
