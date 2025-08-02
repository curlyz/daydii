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
  private volumeInterval: NodeJS.Timeout | null = null;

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
      console.log(`Starting wake-up with ${method.type} (${commitmentLevel} mode)`);
      
      switch (method.type) {
        case 'music':
          await this.playMusic(method.settings, commitmentLevel);
          break;
        case 'podcast':
          await this.playPodcast(method.settings, commitmentLevel);
          break;
        case 'rain_sounds':
          await this.playRainSounds(method.settings, commitmentLevel);
          break;
        default:
          throw new Error(`Unsupported wake-up method: ${method.type}`);
      }
    } catch (error) {
      console.error('Wake-up execution failed:', error);
      throw error;
    }
  }

  private async playMusic(settings: WakeUpMethod['settings'], commitment: CommitmentLevel): Promise<void> {
    try {
      // Load sample music (placeholder for now)
      const { sound } = await Audio.Sound.createAsync(
        require('@/assets/audio/wake-up-music.mp3'),
        {
          shouldPlay: true,
          isLooping: true,
          volume: 0.1, // Start at 10%
        }
      );
      
      this.sound = sound;
      await this.startVolumeRamp(commitment);
    } catch (error) {
      console.warn('Music file not found, using fallback');
      // TODO: Add fallback or default music
    }
  }

  private async playPodcast(settings: WakeUpMethod['settings'], commitment: CommitmentLevel): Promise<void> {
    try {
      // Load sample podcast (placeholder for now)
      const { sound } = await Audio.Sound.createAsync(
        require('@/assets/audio/wake-up-podcast.mp3'),
        {
          shouldPlay: true,
          isLooping: false,
          volume: 0.2, // Start slightly higher for speech clarity
        }
      );
      
      this.sound = sound;
      await this.startVolumeRamp(commitment);
    } catch (error) {
      console.warn('Podcast file not found, using fallback');
      // TODO: Add fallback or default podcast
    }
  }

  private async playRainSounds(settings: WakeUpMethod['settings'], commitment: CommitmentLevel): Promise<void> {
    try {
      // Load rain sounds (placeholder for now)
      const { sound } = await Audio.Sound.createAsync(
        require('@/assets/audio/rain-sounds.mp3'),
        {
          shouldPlay: true,
          isLooping: true,
          volume: 0.05, // Start very low for gentle awakening
        }
      );
      
      this.sound = sound;
      await this.startVolumeRamp(commitment);
    } catch (error) {
      console.warn('Rain sounds file not found, using fallback');
      // TODO: Add fallback or default rain sounds
    }
  }

  private async startVolumeRamp(commitment: CommitmentLevel): Promise<void> {
    if (!this.sound) return;

    const rampSettings = this.getVolumeRampSettings(commitment);
    const stepSize = rampSettings.maxVolume / rampSettings.steps;
    const intervalMs = (rampSettings.durationMs / rampSettings.steps);
    
    let currentStep = 0;
    
    this.volumeInterval = setInterval(async () => {
      if (!this.sound || currentStep >= rampSettings.steps) {
        if (this.volumeInterval) {
          clearInterval(this.volumeInterval);
          this.volumeInterval = null;
        }
        return;
      }
      
      const targetVolume = Math.min(stepSize * (currentStep + 1), rampSettings.maxVolume);
      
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
      // Stop any existing preview
      await this.stopPreview();
      
      let audioSource;
      switch (methodType) {
        case 'music':
          audioSource = require('@/assets/audio/wake-up-music.mp3');
          break;
        case 'podcast':
          audioSource = require('@/assets/audio/wake-up-podcast.mp3');
          break;
        case 'rain_sounds':
          audioSource = require('@/assets/audio/rain-sounds.mp3');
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
        await this.previewSound.stopAsync();
        await this.previewSound.unloadAsync();
        this.previewSound = null;
      }
    } catch (error) {
      console.error('Failed to stop preview:', error);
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