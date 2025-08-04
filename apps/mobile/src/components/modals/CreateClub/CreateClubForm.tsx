import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { useUIColors } from '../../../hooks/useUIColors.hook';
import {
  FormHeader,
  BasicInfoSection,
  SportSelectionSection,
  LocationSection,
  SettingsSection,
  ImageSection,
  ActionButtons,
} from './components';
import type { SportType } from '../../../types/sport';
import type { ClubValidation } from '../../../hooks/useValidation.hook';

interface CreateClubFormProps {
  validation: ClubValidation;
  selectedSport: SportType;
  setSelectedSport: (sport: SportType) => void;
  isPublic: boolean;
  setIsPublic: (isPublic: boolean) => void;
  requiresApproval: boolean;
  setRequiresApproval: (requires: boolean) => void;
  selectedImages: string[];
  setSelectedImages: (images: string[]) => void;
  onClose: () => void;
  onSubmit: () => Promise<void>;
  imageLoading: boolean;
}

export const CreateClubForm: React.FC<CreateClubFormProps> = ({
  validation,
  selectedSport,
  setSelectedSport,
  isPublic,
  setIsPublic,
  requiresApproval,
  setRequiresApproval,
  selectedImages,
  setSelectedImages,
  onClose,
  onSubmit,
  imageLoading,
}) => {
  const uiColors = useUIColors();

  return (
    <View style={[styles.container, { backgroundColor: uiColors.background }]}>
      <FormHeader onClose={onClose} />

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.content}>
          <BasicInfoSection validation={validation} />

          <SportSelectionSection
            selectedSport={selectedSport}
            setSelectedSport={setSelectedSport}
          />

          <LocationSection validation={validation} />

          <SettingsSection
            isPublic={isPublic}
            setIsPublic={setIsPublic}
            requiresApproval={requiresApproval}
            setRequiresApproval={setRequiresApproval}
            validation={validation}
          />

          <ImageSection
            selectedImages={selectedImages}
            setSelectedImages={setSelectedImages}
            imageLoading={imageLoading}
          />
        </View>
      </ScrollView>

      <ActionButtons
        onClose={onClose}
        onSubmit={onSubmit}
        isValid={validation.isValid}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 100, // Extra space for action buttons
  },
});
