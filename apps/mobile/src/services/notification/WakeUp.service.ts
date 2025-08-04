/* eslint-env node */
import {
  alarmAudioService,
  AlarmMethodType,
} from '../audio/AlarmAudio.service';
import { logger } from '@/services/logger';

export type WakeUpMethodType = AlarmMethodType;
export type CommitmentLevel = 'gentle' | 'balanced' | 'strict';

export interface WakeUpMethod {
  type: WakeUpMethodType;
  settings: {
    volume?: number; // 0-100
    duration?: number; // minutes
    intensity?: 'low' | 'medium' | 'high';
    playlist?: string;
  };
}

export interface WakeUpConfig {
  method: WakeUpMethod;
  commitmentLevel: CommitmentLevel;
  targetTime: Date;
  prepTime: Date;
}

class WakeUpService {
  private volumeInterval: ReturnType<typeof setInterval> | null = null;

  constructor() {
    // Audio is now handled by AudioController
  }

  async executeWakeUp(config: WakeUpConfig): Promise<void> {
    const { method, commitmentLevel } = config;

    try {
      if (__DEV__) {
        logger.debug(
          `Starting wake-up with ${method.type} (${commitmentLevel} mode)`
        );
      }

      // Start audio with AlarmAudioService
      await alarmAudioService.play(method.type, 'wakeup', {
        fadeInDuration: 800,
        volume: this.getInitialVolume(method.type),
      });

      // Start volume ramping
      await this.startVolumeRamp(commitmentLevel);
    } catch (error) {
      if (__DEV__) {
        console.error('Wake-up execution failed:', error);
      }
      throw error;
    }
  }

  private getInitialVolume(methodType: WakeUpMethodType): number {
    switch (methodType) {
      case 'music':
        return 0.1;
      case 'podcast':
        return 0.2;
      case 'rain_sounds':
        return 0.05;
      default:
        return 0.1;
    }
  }

  private async startVolumeRamp(commitment: CommitmentLevel): Promise<void> {
    const audioState = alarmAudioService.getState();
    if (!audioState.isPlaying) {
      return;
    }

    const rampSettings = this.getVolumeRampSettings(commitment);
    const stepSize = rampSettings.maxVolume / rampSettings.steps;
    const intervalMs = rampSettings.durationMs / rampSettings.steps;

    let currentStep = 0;
    const currentVolume = audioState.volume;

    this.volumeInterval = setInterval(async () => {
      const audioState = alarmAudioService.getState();
      if (!audioState.isPlaying || currentStep >= rampSettings.steps) {
        if (this.volumeInterval) {
          clearInterval(this.volumeInterval);
          this.volumeInterval = null;
        }
        return;
      }

      const targetVolume = Math.min(
        currentVolume + stepSize * (currentStep + 1),
        rampSettings.maxVolume
      );

      try {
        // Note: This would require extending AudioController to support volume changes
        // For now, we'll log the volume progression
        if (__DEV__) {
          logger.debug(`Volume ramp: ${targetVolume.toFixed(2)}`);
        }
        currentStep++;
      } catch (error) {
        if (__DEV__) {
          console.error('Volume adjustment failed:', error);
        }
      }
    }, intervalMs);
  }

  private getVolumeRampSettings(commitment: CommitmentLevel) {
    switch (commitment) {
      case 'gentle':
        return {
          durationMs: 15 * 60 * 1000, // 15 minutes
          maxVolume: 0.6,
          steps: 30,
        };
      case 'balanced':
        return {
          durationMs: 10 * 60 * 1000, // 10 minutes
          maxVolume: 0.8,
          steps: 20,
        };
      case 'strict':
        return {
          durationMs: 5 * 60 * 1000, // 5 minutes
          maxVolume: 1.0,
          steps: 10,
        };
      default:
        return {
          durationMs: 10 * 60 * 1000,
          maxVolume: 0.8,
          steps: 20,
        };
    }
  }

  async stopWakeUp(): Promise<void> {
    try {
      if (this.volumeInterval) {
        clearInterval(this.volumeInterval);
        this.volumeInterval = null;
      }

      // Stop audio through alarm audio service
      await alarmAudioService.stop(500);
    } catch (error) {
      if (__DEV__) {
        console.error('Failed to stop wake-up:', error);
      }
    }
  }

  async startPreview(methodType: WakeUpMethodType): Promise<void> {
    try {
      // Use alarm audio service for preview
      await alarmAudioService.play(methodType, 'preview', {
        fadeInDuration: 1000,
        volume: 0.3,
      });
    } catch (error) {
      if (__DEV__) {
        console.warn(`Preview for ${methodType} not available:`, error);
      }
      throw error;
    }
  }

  async stopPreview(): Promise<void> {
    try {
      // Stop preview through alarm audio service
      await alarmAudioService.stop(500);
    } catch (error) {
      if (__DEV__) {
        console.error('Failed to stop preview:', error);
      }
    }
  }

  async testWakeUpMethod(methodType: WakeUpMethodType): Promise<void> {
    const testConfig: WakeUpConfig = {
      method: {
        type: methodType,
        settings: { volume: 50 },
      },
      commitmentLevel: 'balanced',
      targetTime: new Date(),
      prepTime: new Date(),
    };

    await this.executeWakeUp(testConfig);

    // Stop after 10 seconds for testing
    setTimeout(() => {
      this.stopWakeUp();
    }, 10000);
  }
}

export const wakeUpService = new WakeUpService();
export default WakeUpService;
