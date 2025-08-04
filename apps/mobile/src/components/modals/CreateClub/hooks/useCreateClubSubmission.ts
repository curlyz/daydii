import { useState } from 'react';
import { Alert } from 'react-native';
import { useCreateSportsClub } from '../../../../hooks/useTRPC.hook';
import type {
  ClubValidation,
  ClubFormData,
} from '../../../../hooks/useValidation.hook';
import type { SportType } from '../../../../types/sport';

interface CreateClubResponse {
  success: boolean;
  data?: {
    club: {
      id: string;
      [key: string]: unknown;
    };
  };
  error?: string;
}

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
  selectedImages: _selectedImages,
  currentUserId: _currentUserId,
  onClose,
  onClubCreated,
  resetForm,
}: UseCreateClubSubmissionProps) => {
  const [imageLoading, setImageLoading] = useState(false);
  const createClubMutation = useCreateSportsClub();

  const handleCreateClub = async () => {
    try {
      await validation.handleSubmit(async (validatedData: ClubFormData) => {
        const clubData = {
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
        };

        const result = await createClubMutation.mutateAsync(clubData);

        const typedResult = result as CreateClubResponse;
        if (result && typedResult.success && typedResult.data?.club) {
          Alert.alert('Thành công', 'Câu lạc bộ đã được tạo thành công!', [
            {
              text: 'OK',
              onPress: () => {
                resetForm();
                onClose();
                onClubCreated?.(typedResult.data!.club.id);
              },
            },
          ]);
        } else {
          const errorMessage =
            typedResult?.error || 'Có lỗi xảy ra khi tạo câu lạc bộ';
          throw new Error(errorMessage);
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
