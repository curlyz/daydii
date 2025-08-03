/**
 * Stub implementation for image upload hook
 * TODO: Implement actual image upload functionality
 */

// Stub implementation to prevent build errors
export const useImageUpload = () => {
  return {
    uploadImage: async (_clubId: string, _imageUri: string) =>
      Promise.resolve('stub-image-url'),
    pickImage: async () => Promise.resolve('stub-picked-image-url'),
    loading: false,
    error: null,
  };
};
