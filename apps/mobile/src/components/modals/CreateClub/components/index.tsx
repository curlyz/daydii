import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';

// Simple placeholder components
export const FormHeader: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <View>
    <TouchableOpacity onPress={onClose}>
      <Text>Close</Text>
    </TouchableOpacity>
  </View>
);

export const BasicInfoSection: React.FC<{ validation: unknown }> = ({
  validation: _validation,
}) => (
  <View>
    <Text>Basic Info</Text>
  </View>
);

export const SportSelectionSection: React.FC<{
  selectedSport: string;
  setSelectedSport: (sport: string) => void;
}> = ({
  selectedSport: _selectedSport,
  setSelectedSport: _setSelectedSport,
}) => (
  <View>
    <Text>Sport Selection</Text>
  </View>
);

export const LocationSection: React.FC<{ validation: unknown }> = ({
  validation: _validation,
}) => (
  <View>
    <Text>Location</Text>
  </View>
);

export const SettingsSection: React.FC<{
  isPublic: boolean;
  setIsPublic: (value: boolean) => void;
  requiresApproval: boolean;
  setRequiresApproval: (value: boolean) => void;
  validation: unknown;
}> = ({
  isPublic: _isPublic,
  setIsPublic: _setIsPublic,
  requiresApproval: _requiresApproval,
  setRequiresApproval: _setRequiresApproval,
  validation: _validation,
}) => (
  <View>
    <Text>Settings</Text>
  </View>
);

export const ImageSection: React.FC<{
  selectedImages: string[];
  setSelectedImages: (images: string[]) => void;
  imageLoading: boolean;
}> = ({
  selectedImages: _selectedImages,
  setSelectedImages: _setSelectedImages,
  imageLoading: _imageLoading,
}) => (
  <View>
    <Text>Images</Text>
  </View>
);

export const ActionButtons: React.FC<{
  onClose: () => void;
  onSubmit: () => Promise<void>;
  isValid: boolean;
}> = ({ onClose, onSubmit, isValid: _isValid }) => (
  <View>
    <TouchableOpacity onPress={onClose}>
      <Text>Cancel</Text>
    </TouchableOpacity>
    <TouchableOpacity onPress={onSubmit}>
      <Text>Create</Text>
    </TouchableOpacity>
  </View>
);
