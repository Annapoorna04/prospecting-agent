import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, ReplaySubject } from 'rxjs';
import { 
  PERFORMANCE_PROFILES, 
  RESOURCE_LIMITS, 
  ADAPTIVE_THRESHOLDS,
  PerformanceProfile,
  detectDeviceCapability,
  calculateOptimalProfile
} from '../../core/config/performance.config';

interface PerformanceMetrics {
  fps: number;
  averageProcessingTime: number;
  droppedFrames: number;
  memoryUsage: number;
  activeTrackers: number;
  timestamp: number;
}

@Injectable({
  providedIn: 'root'
})
export class AdaptivePerformanceService {
  private currentProfile$ = new ReplaySubject<PerformanceProfile>(1);
  private currentProfile: PerformanceProfile | null = null;
  private performanceMetrics$ = new BehaviorSubject<PerformanceMetrics>({
    fps: 0,
    averageProcessingTime: 0,
    droppedFrames: 0,
    memoryUsage: 0,
    activeTrackers: 0,
    timestamp: Date.now()
  });

  private metricsHistory: PerformanceMetrics[] = [];
  private adaptiveAdjustmentEnabled = true;
  private lastAdjustmentTime = 0;
  private readonly ADJUSTMENT_COOLDOWN = 5000; // Don't adjust more than once per 5s
  private monitoringInterval: any;

  private initializationPromise: Promise<void>;

  constructor() {
    this.initializationPromise = this.initializeProfile();
    this.startPerformanceMonitoring();
  }

  /**
   * Initialize with device-appropriate profile
   */
  private async initializeProfile(): Promise<void> {
    try {
      const deviceCapability = await detectDeviceCapability();
      const profile = PERFORMANCE_PROFILES[deviceCapability] || PERFORMANCE_PROFILES['MEDIUM'];
      this.setCurrentProfile(profile);
      console.log('🎯 Initialized performance profile:', profile.name);
    } catch (error) {
      console.warn('Failed to detect device capability, using MEDIUM profile:', error);
      this.setCurrentProfile(PERFORMANCE_PROFILES['MEDIUM']);
    }
  }

  /**
   * Expose initialization lifecycle
   */
  public whenReady(): Promise<void> {
    return this.initializationPromise;
  }

  /**
   * Get current performance profile
   */
  public getCurrentProfile(): Observable<PerformanceProfile> {
    return this.currentProfile$.asObservable();
  }

  /**
   * Get current profile value
   */
  public getCurrentProfileValue(): PerformanceProfile {
    return this.currentProfile ?? PERFORMANCE_PROFILES['MEDIUM'];
  }

  /**
   * Update performance metrics
   */
  public updateMetrics(metrics: Partial<PerformanceMetrics>): void {
    const current = this.performanceMetrics$.value;
    const updated = { ...current, ...metrics, timestamp: Date.now() };
    this.performanceMetrics$.next(updated);

    // Store in history
    this.metricsHistory.push(updated);
    if (this.metricsHistory.length > RESOURCE_LIMITS.maxMetricsHistorySize) {
      this.metricsHistory.shift();
    }

    // Trigger adaptive adjustment if enabled
    if (this.adaptiveAdjustmentEnabled) {
      this.maybeAdjustProfile();
    }
  }

  /**
   * Adaptive profile adjustment based on metrics
   */
  private maybeAdjustProfile(): void {
    const now = Date.now();
    if (now - this.lastAdjustmentTime < this.ADJUSTMENT_COOLDOWN) {
      return; // Too soon to adjust again
    }

    const metrics = this.performanceMetrics$.value;
    const optimalProfile = calculateOptimalProfile({
      averageProcessingTime: metrics.averageProcessingTime,
      currentFPS: metrics.fps,
      droppedFrames: metrics.droppedFrames
    });

    const currentProfileKey = this.getProfileKey(this.getCurrentProfileValue());
    if (optimalProfile !== currentProfileKey) {
      console.log(`🔄 Adjusting performance profile: ${currentProfileKey} → ${optimalProfile}`);
      this.setProfile(optimalProfile);
      this.lastAdjustmentTime = now;
    }
  }

  /**
   * Get profile key from profile object
   */
  private getProfileKey(profile: PerformanceProfile): string {
    for (const [key, value] of Object.entries(PERFORMANCE_PROFILES)) {
      if (value.name === profile.name) {
        return key;
      }
    }
    return 'MEDIUM';
  }

  /**
   * Manually set performance profile
   */
  public setProfile(profileKey: string): void {
    const profile = PERFORMANCE_PROFILES[profileKey];
    if (profile) {
      this.setCurrentProfile(profile);
      console.log('✅ Performance profile set to:', profile.name);
    }
  }

  /**
   * Enable/disable adaptive adjustment
   */
  public setAdaptiveAdjustment(enabled: boolean): void {
    this.adaptiveAdjustmentEnabled = enabled;
    console.log(`🎛️ Adaptive adjustment: ${enabled ? 'ENABLED' : 'DISABLED'}`);
  }

  /**
   * Start performance monitoring
   */
  private startPerformanceMonitoring(): void {
    this.monitoringInterval = setInterval(() => {
      this.checkMemoryUsage();
      this.cleanupOldMetrics();
    }, RESOURCE_LIMITS.memoryCheckInterval);
  }

  /**
   * Check memory usage (if available)
   */
  private checkMemoryUsage(): void {
    if ((performance as any).memory) {
      const memInfo = (performance as any).memory;
      const usedMemory = memInfo.usedJSHeapSize / memInfo.jsHeapSizeLimit;
      
      if (usedMemory > 0.9) {
        console.warn('⚠️ High memory usage detected:', (usedMemory * 100).toFixed(1) + '%');
        // Downgrade profile if memory is high
        const currentKey = this.getProfileKey(this.getCurrentProfileValue());
        if (currentKey === 'HIGH') {
          this.setProfile('MEDIUM');
        } else if (currentKey === 'MEDIUM') {
          this.setProfile('LOW');
        }
      }
    }
  }

  /**
   * Cleanup old metrics
   */
  private cleanupOldMetrics(): void {
    const now = Date.now();
    this.metricsHistory = this.metricsHistory.filter(
      m => now - m.timestamp < 60000 // Keep last 60 seconds
    );
  }

  /**
   * Get average metrics over time window
   */
  public getAverageMetrics(windowMs: number = 10000): PerformanceMetrics | null {
    const now = Date.now();
    const recentMetrics = this.metricsHistory.filter(m => now - m.timestamp < windowMs);
    
    if (recentMetrics.length === 0) return null;

    const sum = recentMetrics.reduce((acc, m) => ({
      fps: acc.fps + m.fps,
      averageProcessingTime: acc.averageProcessingTime + m.averageProcessingTime,
      droppedFrames: acc.droppedFrames + m.droppedFrames,
      memoryUsage: acc.memoryUsage + m.memoryUsage,
      activeTrackers: acc.activeTrackers + m.activeTrackers,
      timestamp: now
    }), {
      fps: 0,
      averageProcessingTime: 0,
      droppedFrames: 0,
      memoryUsage: 0,
      activeTrackers: 0,
      timestamp: now
    });

    const count = recentMetrics.length;
    return {
      fps: sum.fps / count,
      averageProcessingTime: sum.averageProcessingTime / count,
      droppedFrames: sum.droppedFrames / count,
      memoryUsage: sum.memoryUsage / count,
      activeTrackers: sum.activeTrackers / count,
      timestamp: now
    };
  }

  /**
   * Get performance recommendation
   */
  public getPerformanceRecommendation(): string {
    const metrics = this.performanceMetrics$.value;
    const profile = this.getCurrentProfileValue();

    if (metrics.averageProcessingTime > 100) {
      return 'Consider reducing video quality or disabling unnecessary features';
    }
    if (metrics.fps < 10) {
      return 'Low frame rate detected. System may be overloaded.';
    }
    if (metrics.droppedFrames > 20) {
      return 'Many frames are being dropped. Consider lowering quality settings.';
    }
    if (profile.name === 'Battery Saver') {
      return 'Running in battery saver mode. Some features may be limited.';
    }

    return 'Performance is optimal';
  }

  /**
   * Cleanup on destroy
   */
  public ngOnDestroy(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
    }
  }

  /**
   * Force garbage collection hint (if available)
   */
  public hintGarbageCollection(): void {
    // Modern browsers will ignore this, but it's a hint
    if ((window as any).gc) {
      try {
        (window as any).gc();
      } catch (e) {
        // Ignore
      }
    }
  }

  /**
   * Get resource usage statistics
   */
  public getResourceStats(): {
    memoryUsageMB: number;
    metricsHistorySize: number;
    currentProfile: string;
  } {
    let memoryUsageMB = 0;
    if ((performance as any).memory) {
      const memInfo = (performance as any).memory;
      memoryUsageMB = memInfo.usedJSHeapSize / (1024 * 1024);
    }

    return {
      memoryUsageMB,
      metricsHistorySize: this.metricsHistory.length,
      currentProfile: this.getCurrentProfileValue().name
    };
  }

  private setCurrentProfile(profile: PerformanceProfile): void {
    this.currentProfile = profile;
    this.currentProfile$.next(profile);
  }
}

