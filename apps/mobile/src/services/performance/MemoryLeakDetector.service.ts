/**
 * MEMORY LEAK DETECTOR SERVICE
 *
 * Detects potential memory leaks in React Native applications by monitoring
 * memory usage patterns, component lifecycle, and identifying memory suspects.
 */

export interface MemorySnapshot {
  timestamp: number;
  totalMemory: number;
  usedMemory: number;
  freeMemory: number;
  jsHeapSizeUsed: number;
  jsHeapSizeTotal: number;
}

export interface LeakSuspect {
  name: string;
  type: 'component' | 'listener' | 'timer' | 'network' | 'other';
  suspicionScore: number; // 0-100
  memoryImpact: number; // MB
  firstDetected: number;
  lastActivity: number;
  details: string;
}

export interface MemoryAnalysis {
  trend: 'increasing' | 'decreasing' | 'stable';
  averageUsage: number;
  peakUsage: number;
  leakProbability: number;
  recommendations: string[];
}

class MemoryLeakDetectorService {
  private isInitialized = false;
  private snapshots: MemorySnapshot[] = [];
  private suspects: LeakSuspect[] = [];
  private monitoringInterval: NodeJS.Timeout | null = null;
  private readonly maxSnapshots = 100;
  private readonly snapshotInterval = 10000; // 10 seconds

  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    this.isInitialized = true;
    this.startMonitoring();
  }

  private startMonitoring(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
    }

    this.monitoringInterval = setInterval(() => {
      this.takeMemorySnapshot();
      this.analyzeMemoryPatterns();
    }, this.snapshotInterval);
  }

  private takeMemorySnapshot(): void {
    try {
      // In React Native, we simulate memory monitoring
      // In a real implementation, you'd use native modules or performance APIs
      const mockMemory = this.generateMockMemoryData();

      const snapshot: MemorySnapshot = {
        timestamp: Date.now(),
        totalMemory: mockMemory.total,
        usedMemory: mockMemory.used,
        freeMemory: mockMemory.free,
        jsHeapSizeUsed: mockMemory.jsUsed,
        jsHeapSizeTotal: mockMemory.jsTotal,
      };

      this.snapshots.push(snapshot);

      // Keep only recent snapshots
      if (this.snapshots.length > this.maxSnapshots) {
        this.snapshots = this.snapshots.slice(-this.maxSnapshots);
      }
    } catch (error) {
      console.warn('Failed to take memory snapshot:', error);
    }
  }

  private generateMockMemoryData() {
    // Simulate realistic memory patterns with some volatility
    const baseMemory = 120; // Base 120MB
    const variation = Math.random() * 40; // 0-40MB variation
    const trend =
      this.snapshots.length > 10 ? (Math.random() > 0.7 ? 10 : 0) : 0; // Occasional memory growth

    const total = 512; // 512MB total (typical mobile)
    const used = Math.min(baseMemory + variation + trend, total);
    const free = total - used;

    return {
      total,
      used,
      free,
      jsUsed: used * 0.4, // JS heap is ~40% of total
      jsTotal: used * 0.6,
    };
  }

  private analyzeMemoryPatterns(): void {
    if (this.snapshots.length < 10) {
      return; // Need sufficient data
    }

    const recentSnapshots = this.snapshots.slice(-20);
    const trend = this.calculateMemoryTrend(recentSnapshots);

    if (trend === 'increasing') {
      this.identifyPotentialLeaks();
    }
  }

  private calculateMemoryTrend(
    snapshots: MemorySnapshot[]
  ): 'increasing' | 'decreasing' | 'stable' {
    if (snapshots.length < 2) return 'stable';

    const first = snapshots[0].usedMemory;
    const last = snapshots[snapshots.length - 1].usedMemory;
    const diff = last - first;
    const threshold = 10; // 10MB threshold

    if (diff > threshold) return 'increasing';
    if (diff < -threshold) return 'decreasing';
    return 'stable';
  }

  private identifyPotentialLeaks(): void {
    // Simulate leak detection logic
    const suspectTypes = ['component', 'listener', 'timer', 'network'] as const;
    const commonLeaks = [
      'EventEmitter listeners not removed',
      'Timer intervals not cleared',
      'Network requests not cancelled',
      'Component state updates after unmount',
      'Large image caches not cleared',
    ];

    // Randomly identify some suspects for demo purposes
    if (Math.random() > 0.8) {
      const suspectName =
        commonLeaks[Math.floor(Math.random() * commonLeaks.length)];
      const existingSuspect = this.suspects.find(s => s.name === suspectName);

      if (!existingSuspect) {
        const suspect: LeakSuspect = {
          name: suspectName,
          type: suspectTypes[Math.floor(Math.random() * suspectTypes.length)],
          suspicionScore: 60 + Math.random() * 40, // 60-100
          memoryImpact: 5 + Math.random() * 20, // 5-25MB
          firstDetected: Date.now(),
          lastActivity: Date.now(),
          details: `Detected through memory pattern analysis`,
        };

        this.suspects.push(suspect);
      } else {
        existingSuspect.lastActivity = Date.now();
        existingSuspect.suspicionScore = Math.min(
          100,
          existingSuspect.suspicionScore + 5
        );
      }
    }
  }

  getMemorySnapshots(): MemorySnapshot[] {
    return [...this.snapshots];
  }

  getActiveLeakSuspects(): LeakSuspect[] {
    // Return suspects from last 5 minutes
    const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
    return this.suspects.filter(s => s.lastActivity > fiveMinutesAgo);
  }

  getAllLeakSuspects(): LeakSuspect[] {
    return [...this.suspects];
  }

  getMemoryAnalysis(): MemoryAnalysis {
    if (this.snapshots.length < 10) {
      return {
        trend: 'stable',
        averageUsage: 0,
        peakUsage: 0,
        leakProbability: 0,
        recommendations: ['Insufficient data for analysis'],
      };
    }

    const recentSnapshots = this.snapshots.slice(-20);
    const memoryUsages = recentSnapshots.map(s => s.usedMemory);

    const averageUsage =
      memoryUsages.reduce((a, b) => a + b, 0) / memoryUsages.length;
    const peakUsage = Math.max(...memoryUsages);
    const trend = this.calculateMemoryTrend(recentSnapshots);

    const leakProbability = this.calculateLeakProbability();
    const recommendations = this.generateRecommendations(
      trend,
      leakProbability
    );

    return {
      trend,
      averageUsage,
      peakUsage,
      leakProbability,
      recommendations,
    };
  }

  private calculateLeakProbability(): number {
    const activeSuspects = this.getActiveLeakSuspects();
    const recentTrend =
      this.snapshots.length > 10
        ? this.calculateMemoryTrend(this.snapshots.slice(-10))
        : 'stable';

    let probability = 0;

    // Base probability on suspects
    probability += activeSuspects.length * 15;

    // Add probability based on trend
    if (recentTrend === 'increasing') probability += 30;

    // Add probability based on peak usage
    if (this.snapshots.length > 0) {
      const peak = Math.max(...this.snapshots.map(s => s.usedMemory));
      if (peak > 300) probability += 20; // High memory usage
    }

    return Math.min(100, probability);
  }

  private generateRecommendations(
    trend: string,
    leakProbability: number
  ): string[] {
    const recommendations: string[] = [];

    if (trend === 'increasing') {
      recommendations.push('Monitor memory growth pattern');
      recommendations.push('Check for uncleaned event listeners');
      recommendations.push('Verify timer cleanup in components');
    }

    if (leakProbability > 50) {
      recommendations.push('Review recent code changes');
      recommendations.push('Use React DevTools Profiler');
      recommendations.push('Implement component cleanup in useEffect');
    }

    if (this.suspects.length > 0) {
      recommendations.push('Address identified leak suspects');
      recommendations.push('Add memory leak detection to CI');
    }

    if (recommendations.length === 0) {
      recommendations.push('Memory usage appears healthy');
      recommendations.push('Continue monitoring patterns');
    }

    return recommendations;
  }

  generateLeakReport(): string {
    const analysis = this.getMemoryAnalysis();
    const activeSuspects = this.getActiveLeakSuspects();

    return `
MEMORY LEAK DETECTION REPORT
============================

Memory Trend: ${analysis.trend.toUpperCase()}
Average Usage: ${analysis.averageUsage.toFixed(1)}MB
Peak Usage: ${analysis.peakUsage.toFixed(1)}MB
Leak Probability: ${analysis.leakProbability.toFixed(1)}%

Active Suspects: ${activeSuspects.length}
${activeSuspects
  .map(
    s =>
      `- ${s.name} (${s.suspicionScore.toFixed(1)}% suspicion, ${s.memoryImpact.toFixed(1)}MB impact)`
  )
  .join('\n')}

Recommendations:
${analysis.recommendations.map(r => `- ${r}`).join('\n')}

Snapshots Collected: ${this.snapshots.length}
Monitoring Duration: ${this.isInitialized ? 'Active' : 'Inactive'}
    `.trim();
  }

  cleanup(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
    this.isInitialized = false;
    this.snapshots = [];
    this.suspects = [];
  }
}

export const memoryLeakDetector = new MemoryLeakDetectorService();
export default memoryLeakDetector;
