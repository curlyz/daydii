import { useState } from 'react';
import { useClubValidation } from '../../../../hooks/useValidation.hook';
import type { SportType } from '../../../../types/sport';

export const useCreateClubState = (defaultLocation?: {
  city: string;
  ward?: string;
}) => {
  // Form validation state
  const validation = useClubValidation({
    name: '',
    description: '',
    locationDescription: '',
    city: defaultLocation?.city || 'Thành phố Hồ Chí Minh',
    ward: defaultLocation?.ward || '',
    maxMembers: '',
  });

  // Additional form state not covered by validation
  const [selectedSport, setSelectedSport] = useState<SportType>('running');
  const [isPublic, setIsPublic] = useState(true);
  const [requiresApproval, setRequiresApproval] = useState(false);
  const [selectedImages, setSelectedImages] = useState<string[]>([]);

  // Reset form function
  const resetForm = () => {
    validation.reset({
      name: '',
      description: '',
      locationDescription: '',
      city: defaultLocation?.city || 'Thành phố Hồ Chí Minh',
      ward: defaultLocation?.ward || '',
      maxMembers: '',
    });
    setSelectedSport('running');
    setIsPublic(true);
    setRequiresApproval(false);
    setSelectedImages([]);
  };

  return {
    validation,
    selectedSport,
    setSelectedSport,
    isPublic,
    setIsPublic,
    requiresApproval,
    setRequiresApproval,
    selectedImages,
    setSelectedImages,
    resetForm,
  };
};
