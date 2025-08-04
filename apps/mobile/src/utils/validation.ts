/**
 * Basic validation utilities for Daydii alarm app
 * Simple, practical validation - no enterprise security theater
 */

export const validateAlarmTime = (time: string): boolean => {
  const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
  return timeRegex.test(time);
};

export const validateAlarmName = (name: string): boolean => {
  return name.length > 0 && name.length <= 50;
};

export const validateSleepDuration = (hours: number): boolean => {
  return hours >= 1 && hours <= 12;
};

export const sanitizeInput = (input: string): string => {
  return input.trim().slice(0, 100);
};

export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};
