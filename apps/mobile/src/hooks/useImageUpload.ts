import { useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../lib/supabase';

export interface ImageUploadResult {
  success: boolean;
  url?: string;
  error?: string;
}

export interface ImageUploadHook {
  uploadImage: (clubId: string, imageUri: string) => Promise<ImageUploadResult>;
  deleteImage: (imagePath: string) => Promise<boolean>;
  pickImage: () => Promise<string | null>;
  loading: boolean;
  error: string | null;
}

export function useImageUpload(): ImageUploadHook {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pickImage = async (): Promise<string | null> => {
    try {
      // Request permission
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (!permissionResult.granted) {
        setError('Permission to access camera roll is required');
        return null;
      }

      // Launch image picker
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.8,
        exif: false,
      });

      if (!result.canceled && result.assets[0]) {
        return result.assets[0].uri;
      }

      return null;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to pick image');
      return null;
    }
  };

  const uploadImage = async (clubId: string, imageUri: string): Promise<ImageUploadResult> => {
    try {
      setLoading(true);
      setError(null);

      // Convert image to blob
      const response = await fetch(imageUri);
      const blob = await response.blob();
      
      // Generate unique filename
      const timestamp = Date.now();
      const fileName = `club-${clubId}-${timestamp}.jpg`;
      const filePath = `clubs/${clubId}/images/${fileName}`;

      // Upload to Supabase storage
      const { error: uploadError } = await supabase.storage
        .from('club-images')
        .upload(filePath, blob, {
          contentType: 'image/jpeg',
          upsert: false,
        });

      if (uploadError) {
        throw new Error(uploadError.message);
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('club-images')
        .getPublicUrl(filePath);

      return {
        success: true,
        url: urlData.publicUrl,
      };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to upload image';
      setError(errorMessage);
      return {
        success: false,
        error: errorMessage,
      };
    } finally {
      setLoading(false);
    }
  };

  const deleteImage = async (imagePath: string): Promise<boolean> => {
    try {
      setLoading(true);
      setError(null);

      // Extract path from URL if full URL is provided
      const pathMatch = imagePath.match(/club-images\/(.+)/);
      const path = pathMatch ? pathMatch[1] : imagePath;
      
      if (!path) {
        throw new Error('Invalid image path');
      }

      const { error: deleteError } = await supabase.storage
        .from('club-images')
        .remove([path]);

      if (deleteError) {
        throw new Error(deleteError.message);
      }

      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete image');
      return false;
    } finally {
      setLoading(false);
    }
  };

  return {
    uploadImage,
    deleteImage,
    pickImage,
    loading,
    error,
  };
}