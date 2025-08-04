/**
 * Simple validation hook - replaces the deleted enterprise validation theater
 */

import { useState, useCallback } from 'react';
import {
  validateAlarmName,
  isValidEmail,
  sanitizeInput,
} from '@/utils/validation';

interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

export interface ClubFormData {
  name: string;
  description: string;
  locationDescription: string;
  city: string;
  ward: string;
  maxMembers: string;
}

export interface ClubValidation {
  values: ClubFormData;
  errors: Partial<Record<keyof ClubFormData, string>>;
  isValid: boolean;
  setValue: (field: keyof ClubFormData, value: string) => void;
  handleSubmit: (
    onSubmit: (data: ClubFormData) => Promise<void>
  ) => Promise<void>;
  reset: () => void;
}

export const useValidation = () => {
  const [errors, setErrors] = useState<string[]>([]);
  const [isValid, setIsValid] = useState(true);

  const validateClubName = useCallback((name: string): ValidationResult => {
    const sanitized = sanitizeInput(name);
    const isValidName = validateAlarmName(sanitized); // Reuse alarm name validation

    const result = {
      isValid: isValidName,
      errors: isValidName ? [] : ['Club name must be between 1-50 characters'],
    };

    setIsValid(result.isValid);
    setErrors(result.errors);
    return result;
  }, []);

  const validateEmail = useCallback((email: string): ValidationResult => {
    const result = {
      isValid: isValidEmail(email),
      errors: isValidEmail(email) ? [] : ['Invalid email format'],
    };

    setIsValid(result.isValid);
    setErrors(result.errors);
    return result;
  }, []);

  const clearErrors = useCallback(() => {
    setErrors([]);
    setIsValid(true);
  }, []);

  return {
    validateClubName,
    validateEmail,
    clearErrors,
    errors,
    isValid,
  };
};

export const useClubValidation = (
  initialValues: ClubFormData
): ClubValidation => {
  const [values, setValues] = useState<ClubFormData>(initialValues);
  const [errors, setErrors] = useState<
    Partial<Record<keyof ClubFormData, string>>
  >({});
  const [isValid, setIsValid] = useState(true);

  const setValue = useCallback(
    (field: keyof ClubFormData, value: string) => {
      setValues(prev => ({ ...prev, [field]: value }));
      // Clear error when user starts typing
      if (errors[field]) {
        setErrors(prev => ({ ...prev, [field]: undefined }));
      }
    },
    [errors]
  );

  const handleSubmit = useCallback(
    async (onSubmit: (data: ClubFormData) => Promise<void>) => {
      const newErrors: Partial<Record<keyof ClubFormData, string>> = {};

      // Basic validation
      if (!values.name.trim()) {
        newErrors.name = 'Club name is required';
      } else if (!validateAlarmName(values.name)) {
        newErrors.name = 'Club name must be between 1-50 characters';
      }

      if (!values.description.trim()) {
        newErrors.description = 'Description is required';
      }

      if (!values.locationDescription.trim()) {
        newErrors.locationDescription = 'Location is required';
      }

      setErrors(newErrors);
      const hasErrors = Object.keys(newErrors).length > 0;
      setIsValid(!hasErrors);

      if (!hasErrors) {
        await onSubmit(values);
      }
    },
    [values]
  );

  const reset = useCallback(() => {
    setValues(initialValues);
    setErrors({});
    setIsValid(true);
  }, [initialValues]);

  return {
    values,
    errors,
    isValid,
    setValue,
    handleSubmit,
    reset,
  };
};
