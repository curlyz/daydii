import { useState } from 'react';
import { Alert } from 'react-native';
import { useCreateSportsClub } from '../../../../hooks/useTRPC.hook';
import type { SportType, CreateClubRequest } from '../../../../types/sport';
import type { ClubValidation } from '../../../../hooks/useValidation.hook';

interface UseCreateClubSubmissionProps {
  validation: ClubValidation;
  selectedSport: SportType;
  isPublic: boolean;
  requiresApproval: boolean;
  selectedImages: string[];
  currentUserId: string;
  onClose: () => void;
  onClubCreated?: (clubId: string) => void;
  resetForm: () => void;
}

export const useCreateClubSubmission = ({
  validation,
  selectedSport,
  isPublic,
  requiresApproval,
  selectedImages,
  currentUserId,
  onClose,
  onClubCreated,
  resetForm,
}: UseCreateClubSubmissionProps) => {
  const [imageLoading, setImageLoading] = useState(false);
  const createClubMutation = useCreateSportsClub();

  const handleCreateClub = async () => {
    try {
      await validation.handleSubmit(async validatedData => {
        const clubData: CreateClubRequest = {
          name: validatedData.name,
          description: validatedData.description,
          sportType: selectedSport,
          locationDescription:
            `${validatedData.locationDescription}, ${validatedData.ward}, ${validatedData.city}`.trim(),
          isPublic,
          requiresApproval,
          maxMembers: validatedData.maxMembers
            ? parseInt(validatedData.maxMembers, 10)
            : undefined,
          createdBy: currentUserId,
        };

        const result = await createClubMutation.mutateAsync(clubData);

        if (result.success && result.data?.club) {
          Alert.alert('Thành công', 'Câu lạc bộ đã được tạo thành công!', [
            {
              text: 'OK',
              onPress: () => {
                resetForm();
                onClose();
                onClubCreated?.(result.data!.club.id);
              },
            },
          ]);
        } else {
          throw new Error(result.error || 'Failed to create club');
        }
      });
    } catch (error) {
      console.error('Error creating club:', error);
      Alert.alert(
        'Lỗi',
        error instanceof Error
          ? error.message
          : 'Không thể tạo câu lạc bộ. Vui lòng thử lại.',
        [{ text: 'OK' }]
      );
    }
  };

  return {
    handleCreateClub,
    imageLoading,
    setImageLoading,
  };
};
