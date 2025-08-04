import { useState, useEffect, useCallback } from 'react';
import { logger } from '@/services/logger';
import {
  alarmAudioService,
  AlarmAudioState,
  AlarmMethodType,
  AlarmSessionType,
} from '../services/audio/AlarmAudio.service';

interface AudioControllerHook {
  audioState: AlarmAudioState;
  playPreview: (method: AlarmMethodType) => Promise<void>;
  stopPreview: () => Promise<void>;
  emergencyStop: () => Promise<void>;
  isMethodPlaying: (method: AlarmMethodType) => boolean;
  isSessionActive: (sessionType: AlarmSessionType) => boolean;
}

export const useAudioController = (): AudioControllerHook => {
  const [audioState, setAudioState] = useState<AlarmAudioState>(() =>
    alarmAudioService.getState()
  );

  useEffect(() => {
    // Initialize alarm audio service
    const initialize = async () => {
      try {
        await alarmAudioService.initialize();
      } catch (error) {
        logger.error('Failed to initialize alarm audio service', error);
      }
    };

    initialize();
  }, []);

  useEffect(() => {
    // Listen to alarm audio state changes
    const unsubscribe = alarmAudioService.subscribe(
      (newState: AlarmAudioState) => {
        setAudioState(newState);
      }
    );

    // Cleanup listener on unmount
    return unsubscribe;
  }, []);

  const playPreview = useCallback(
    async (method: AlarmMethodType): Promise<void> => {
      try {
        await alarmAudioService.play(method, 'preview', {
          fadeInDuration: 1000,
          volume: 0.3,
        });
      } catch (error) {
        if (__DEV__) {
          logger.error('Failed to start preview', error);
        }
        throw error;
      }
    },
    []
  );

  const stopPreview = useCallback(async (): Promise<void> => {
    try {
      await alarmAudioService.stop(500);
    } catch (error) {
      if (__DEV__) {
        logger.error('Failed to stop preview', error);
      }
      throw error;
    }
  }, []);

  const emergencyStop = useCallback(async (): Promise<void> => {
    try {
      await alarmAudioService.emergencyStop();
    } catch (error) {
      if (__DEV__) {
        logger.error('Failed to emergency stop audio', error);
      }
      throw error;
    }
  }, []);

  const isMethodPlaying = useCallback((method: AlarmMethodType): boolean => {
    return alarmAudioService.isMethodPlaying(method);
  }, []);

  const isSessionActive = useCallback(
    (sessionType: AlarmSessionType): boolean => {
      return alarmAudioService.isSessionActive(sessionType);
    },
    []
  );

  return {
    audioState,
    playPreview,
    stopPreview,
    emergencyStop,
    isMethodPlaying,
    isSessionActive,
  };
};
