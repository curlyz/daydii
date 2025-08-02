/* eslint-env node */
import { Audio } from 'expo-av';

export type WakeUpMethodType = 'music' | 'podcast' | 'rain_sounds';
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
  private sound: Audio.Sound | null = null;
  private previewSound: Audio.Sound | null = null;
  private volumeInterval: ReturnType<typeof setInterval> | null = null;

  constructor() {
    // Configure audio session
    this.initializeAudio();
  }

  private async initializeAudio() {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        staysActiveInBackground: true,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });
    } catch (error) {
      console.error('Failed to initialize audio:', error);
    }
  }

  async executeWakeUp(config: WakeUpConfig): Promise<void> {
    const { method, commitmentLevel } = config;

    try {
      console.log(
        `Starting wake-up with ${method.type} (${commitmentLevel} mode)`
      );

      switch (method.type) {
        case 'music':
          await this.playMusic(commitmentLevel);
          break;
        case 'podcast':
          await this.playPodcast(commitmentLevel);
          break;
        case 'rain_sounds':
          await this.playRainSounds(commitmentLevel);
          break;
        default:
          throw new Error(`Unsupported wake-up method: ${method.type}`);
      }
    } catch (error) {
      console.error('Wake-up execution failed:', error);
      throw error;
    }
  }

  private async playMusic(
    commitment: CommitmentLevel
  ): Promise<void> {
    try {
      // Use expo-av sample sound for now
      const { sound } = await Audio.Sound.createAsync(
        { uri: 'https://www.soundjay.com/misc/sounds/bell-ringing-05.wav' },
        {
          shouldPlay: true,
          isLooping: true,
          volume: 0.1, // Start at 10%
        }
      );

      this.sound = sound;
      await this.startVolumeRamp(commitment);
    } catch (error) {
      console.warn('Music playback failed:', error);
      throw new Error('Music wake-up method is not available');
    }
  }

  private async playPodcast(
    commitment: CommitmentLevel
  ): Promise<void> {
    try {
      // Use a sample speech sound for now
      const { sound } = await Audio.Sound.createAsync(
        { uri: 'https://www.soundjay.com/misc/sounds/chime-01.wav' },
        {
          shouldPlay: true,
          isLooping: false,
          volume: 0.2, // Start slightly higher for speech clarity
        }
      );

      this.sound = sound;
      await this.startVolumeRamp(commitment);
    } catch (error) {
      console.warn('Podcast playback failed:', error);
      throw new Error('Podcast wake-up method is not available');
    }
  }

  private async playRainSounds(
    commitment: CommitmentLevel
  ): Promise<void> {
    try {
      // Use a nature sound for now
      const { sound } = await Audio.Sound.createAsync(
        { uri: 'https://www.soundjay.com/nature/sounds/rain-02.wav' },
        {
          shouldPlay: true,
          isLooping: true,
          volume: 0.05, // Start very low for gentle awakening
        }
      );

      this.sound = sound;
      await this.startVolumeRamp(commitment);
    } catch (error) {
      console.warn('Rain sounds playback failed:', error);
      throw new Error('Rain sounds wake-up method is not available');
    }
  }

  private async startVolumeRamp(commitment: CommitmentLevel): Promise<void> {
    if (!this.sound) return;

    const rampSettings = this.getVolumeRampSettings(commitment);
    const stepSize = rampSettings.maxVolume / rampSettings.steps;
    const intervalMs = rampSettings.durationMs / rampSettings.steps;

    let currentStep = 0;

    this.volumeInterval = setInterval(async () => {
      if (!this.sound || currentStep >= rampSettings.steps) {
        if (this.volumeInterval) {
          clearInterval(this.volumeInterval);
          this.volumeInterval = null;
        }
        return;
      }

      const targetVolume = Math.min(
        stepSize * (currentStep + 1),
        rampSettings.maxVolume
      );

      try {
        await this.sound.setVolumeAsync(targetVolume);
        currentStep++;
      } catch (error) {
        console.error('Volume adjustment failed:', error);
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

      if (this.sound) {
        await this.sound.stopAsync();
        await this.sound.unloadAsync();
        this.sound = null;
      }
    } catch (error) {
      console.error('Failed to stop wake-up:', error);
    }
  }

  async startPreview(methodType: WakeUpMethodType): Promise<void> {
    try {
      // Ensure any existing preview is fully stopped first
      await this.stopPreview();
      
      // Add a small delay to ensure cleanup is complete
      await new Promise(resolve => setTimeout(resolve, 100));

      let audioSource;
      switch (methodType) {
        case 'music':
          audioSource = {
            uri: 'https://www.soundjay.com/misc/sounds/bell-ringing-05.wav',
          };
          break;
        case 'podcast':
          audioSource = {
            uri: 'https://www.soundjay.com/misc/sounds/chime-01.wav',
          };
          break;
        case 'rain_sounds':
          audioSource = {
            uri: 'https://www.soundjay.com/nature/sounds/rain-02.wav',
          };
          break;
        default:
          throw new Error(`Unsupported preview method: ${methodType}`);
      }

      const { sound } = await Audio.Sound.createAsync(audioSource, {
        shouldPlay: true,
        isLooping: true,
        volume: 0.3, // Preview at moderate volume
      });

      this.previewSound = sound;
    } catch (error) {
      console.warn(`Preview for ${methodType} not available:`, error);
      throw error;
    }
  }

  async stopPreview(): Promise<void> {
    try {
      if (this.previewSound) {
        // First stop the sound
        await this.previewSound.stopAsync();
        // Then unload it to free resources
        await this.previewSound.unloadAsync();
        // Clear the reference
        this.previewSound = null;
      }
    } catch (error) {
      console.error('Failed to stop preview:', error);
      // Force clear the reference even if cleanup failed
      this.previewSound = null;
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
