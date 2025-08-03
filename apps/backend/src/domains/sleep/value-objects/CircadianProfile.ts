/**
 * Circadian Profile Value Object
 * Represents immutable circadian rhythm characteristics and chronotype
 */

export type Chronotype =
  | 'extreme_morning'
  | 'moderate_morning'
  | 'slight_morning'
  | 'intermediate'
  | 'slight_evening'
  | 'moderate_evening'
  | 'extreme_evening';

export type TimeString = string; // HH:mm format

export class CircadianProfile {
  private static readonly CIRCADIAN_PERIOD_HOURS = 24.2;
  private static readonly TIME_REGEX = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;

  constructor(
    public readonly chronotype: Chronotype,
    public readonly melatoninOnset: TimeString,
    public readonly coreBodyTempMin: TimeString,
    public readonly optimalBedtime: TimeString,
    public readonly optimalWakeTime: TimeString,
    public readonly alertnessPeak: TimeString,
    public readonly sleepDrive: number, // 0-100
  ) {
    this.validate();
  }

  private validate(): void {
    const timeFields = [
      this.melatoninOnset,
      this.coreBodyTempMin,
      this.optimalBedtime,
      this.optimalWakeTime,
      this.alertnessPeak,
    ];

    for (const time of timeFields) {
      if (!CircadianProfile.TIME_REGEX.test(time)) {
        throw new Error(`Invalid time format: ${time}. Must be HH:mm`);
      }
    }

    if (this.sleepDrive < 0 || this.sleepDrive > 100) {
      throw new Error(
        `Sleep drive must be between 0 and 100, got: ${this.sleepDrive}`,
      );
    }
  }

  static fromChronotype(chronotype: Chronotype): CircadianProfile {
    switch (chronotype) {
      case 'extreme_morning':
        return new CircadianProfile(
          chronotype,
          '19:30', // Early melatonin onset
          '03:30', // Early core body temperature minimum
          '21:00', // Early optimal bedtime
          '05:00', // Early optimal wake time
          '09:00', // Morning alertness peak
          85, // High sleep drive in evening
        );

      case 'moderate_morning':
        return new CircadianProfile(
          chronotype,
          '20:30',
          '04:30',
          '22:00',
          '06:00',
          '10:00',
          80,
        );

      case 'slight_morning':
        return new CircadianProfile(
          chronotype,
          '21:00',
          '05:00',
          '22:30',
          '06:30',
          '10:30',
          75,
        );

      case 'intermediate':
        return new CircadianProfile(
          chronotype,
          '21:30',
          '05:30',
          '23:00',
          '07:00',
          '11:00',
          70,
        );

      case 'slight_evening':
        return new CircadianProfile(
          chronotype,
          '22:00',
          '06:00',
          '23:30',
          '07:30',
          '14:00',
          65,
        );

      case 'moderate_evening':
        return new CircadianProfile(
          chronotype,
          '22:30',
          '06:30',
          '00:00',
          '08:00',
          '15:00',
          60,
        );

      case 'extreme_evening':
        return new CircadianProfile(
          chronotype,
          '23:30',
          '07:30',
          '01:00',
          '09:00',
          '16:00',
          55,
        );
    }
  }

  isMorningType(): boolean {
    return this.chronotype.includes('morning');
  }

  isEveningType(): boolean {
    return this.chronotype.includes('evening');
  }

  getOptimalBedtimeWindow(): { earliest: TimeString; latest: TimeString } {
    const bedtimeMinutes = this.timeToMinutes(this.optimalBedtime);
    const windowMinutes = 30; // 30-minute window

    return {
      earliest: this.minutesToTime(bedtimeMinutes - windowMinutes),
      latest: this.minutesToTime(bedtimeMinutes + windowMinutes),
    };
  }

  calculateAlignment(actualBedtime: Date): number {
    const actualTime = this.dateToTimeString(actualBedtime);
    const actualMinutes = this.timeToMinutes(actualTime);
    const optimalMinutes = this.timeToMinutes(this.optimalBedtime);

    // Calculate difference accounting for day boundary
    let difference = Math.abs(actualMinutes - optimalMinutes);
    if (difference > 12 * 60) {
      // More than 12 hours apart
      difference = 24 * 60 - difference; // Use shorter route around the clock
    }

    // Convert to alignment score (0-100)
    const maxDifference = 4 * 60; // 4 hours max difference
    const alignment = Math.max(0, 100 - (difference / maxDifference) * 100);

    return Math.round(alignment);
  }

  getRecommendations(): string[] {
    const recommendations: string[] = [];

    if (this.isMorningType()) {
      recommendations.push('Get bright light exposure early in the morning');
      recommendations.push('Avoid caffeine after 12 PM');
      recommendations.push('Wind down 2 hours before bedtime');
    } else if (this.isEveningType()) {
      recommendations.push('Use light therapy in the morning if possible');
      recommendations.push('Avoid bright screens 2 hours before bed');
      recommendations.push(
        'Consider melatonin supplementation (consult doctor)',
      );
    } else {
      recommendations.push('Maintain consistent sleep schedule');
      recommendations.push('Get natural light exposure during the day');
    }

    return recommendations;
  }

  private timeToMinutes(time: TimeString): number {
    const parts = time.split(':').map(Number);
    if (parts.length !== 2 || parts.some(isNaN)) {
      throw new Error(`Invalid time format: ${time}`);
    }
    const hours = parts[0]!;
    const minutes = parts[1]!;
    return hours * 60 + minutes;
  }

  private minutesToTime(minutes: number): TimeString {
    const normalizedMinutes = ((minutes % (24 * 60)) + 24 * 60) % (24 * 60);
    const hours = Math.floor(normalizedMinutes / 60);
    const mins = normalizedMinutes % 60;
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  }

  private dateToTimeString(date: Date): TimeString {
    return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  }
}
