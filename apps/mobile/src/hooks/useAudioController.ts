import { useState, useEffect, useCallback } from 'react';
import {
  audioController,
  AudioState,
  AudioMethodType,
} from '@/services/AudioController';

interface AudioControllerHook {
  audioState: AudioState;
  playPreview: (method: AudioMethodType) => Promise<void>;
  stopPreview: () => Promise<void>;
  emergencyStop: () => Promise<void>;
  isMethodPlaying: (method: AudioMethodType) => boolean;
  isSessionActive: (
    sessionType: 'preview' | 'wakeup' | 'background'
  ) => boolean;
}

export const useAudioController = (): AudioControllerHook => {
  const [audioState, setAudioState] = useState<AudioState>(
    audioController.getState()
  );

  useEffect(() => {
    // Listen to audio state changes
    const handleStateChange = (newState: AudioState) => {
      setAudioState(newState);
    };

    audioController.on('stateChange', handleStateChange);

    // Cleanup listener on unmount
    return () => {
      audioController.off('stateChange', handleStateChange);
    };
  }, []);

  const playPreview = useCallback(
    async (method: AudioMethodType): Promise<void> => {
      try {
        await audioController.play(method, 'preview', {
          fadeInDuration: 1000,
          volume: 0.3,
        });
      } catch (error) {
        console.error('Failed to start preview:', error);
        throw error;
      }
    },
    []
  );

  const stopPreview = useCallback(async (): Promise<void> => {
    try {
      await audioController.stop(500);
    } catch (error) {
      console.error('Failed to stop preview:', error);
      throw error;
    }
  }, []);

  const emergencyStop = useCallback(async (): Promise<void> => {
    try {
      await audioController.emergencyStop();
    } catch (error) {
      console.error('Failed to emergency stop audio:', error);
      throw error;
    }
  }, []);

  const isMethodPlaying = useCallback(
    (method: AudioMethodType): boolean => {
      return audioController.isMethodPlaying(method);
    },
    [audioState.currentMethod, audioState.isPlaying]
  );

  const isSessionActive = useCallback(
    (sessionType: 'preview' | 'wakeup' | 'background'): boolean => {
      return audioController.isSessionActive(sessionType);
    },
    [audioState.currentSession, audioState.isPlaying]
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
