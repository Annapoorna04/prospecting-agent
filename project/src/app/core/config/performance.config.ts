/**
 * Performance Configuration for Scalable Facial Tracking
 * Defines adaptive performance profiles based on device capabilities
 */

export interface PerformanceProfile {
  name: string;
  frameRate: number;
  processingInterval: number;
  violationCheckInterval: number;
  maxQueueSize: number;
  enableFrameSkipping: boolean;
  skipEveryNFrames: number;
  enableAdaptiveQuality: boolean;
}

export const PERFORMANCE_PROFILES: Record<string, PerformanceProfile> = {
  HIGH: {
    name: 'High Performance',
    frameRate: 30,
    processingInterval: 33, // ~30 FPS
    violationCheckInterval: 500,
    maxQueueSize: 3,
    enableFrameSkipping: false,
    skipEveryNFrames: 1,
    enableAdaptiveQuality: true
  },
  MEDIUM: {
    name: 'Balanced',
    frameRate: 15,
    processingInterval: 66, // ~15 FPS
    violationCheckInterval: 1000,
    maxQueueSize: 2,
    enableFrameSkipping: true,
    skipEveryNFrames: 2,
    enableAdaptiveQuality: true
  },
  LOW: {
    name: 'Low Performance',
    frameRate: 10,
    processingInterval: 100, // ~10 FPS
    violationCheckInterval: 1500,
    maxQueueSize: 1,
    enableFrameSkipping: true,
    skipEveryNFrames: 3,
    enableAdaptiveQuality: true
  },
  BATTERY_SAVER: {
    name: 'Battery Saver',
    frameRate: 5,
    processingInterval: 200, // ~5 FPS
    violationCheckInterval: 2000,
    maxQueueSize: 1,
    enableFrameSkipping: true,
    skipEveryNFrames: 4,
    enableAdaptiveQuality: true
  }
};

export interface ResourceLimits {
  maxViolationHistorySize: number;
  maxMetricsHistorySize: number;
  imageDataPoolSize: number;
  workerTimeout: number;
  memoryCheckInterval: number;
}

export const RESOURCE_LIMITS: ResourceLimits = {
  maxViolationHistorySize: 100,
  maxMetricsHistorySize: 50,
  imageDataPoolSize: 5,
  workerTimeout: 5000,
  memoryCheckInterval: 30000 // Check memory every 30s
};

export interface AdaptiveThresholds {
  cpuThresholdHigh: number; // Switch to lower profile
  cpuThresholdLow: number;  // Switch to higher profile
  fpsThresholdLow: number;  // Minimum acceptable FPS
  processingTimeThresholdHigh: number; // Max acceptable processing time (ms)
}

export const ADAPTIVE_THRESHOLDS: AdaptiveThresholds = {
  cpuThresholdHigh: 80, // 80% CPU usage
  cpuThresholdLow: 40,  // 40% CPU usage
  fpsThresholdLow: 10,  // Minimum 10 FPS
  processingTimeThresholdHigh: 100 // Max 100ms per frame
};

/**
 * Detect device capability and return appropriate performance profile
 */
export async function detectDeviceCapability(): Promise<string> {
  // FORCE LOW performance mode 
  return 'LOW';
  
  /*
  // Check hardware concurrency (CPU cores)
  const cores = navigator.hardwareConcurrency || 2;
  
  // Check memory (if available)
  const memory = (navigator as any).deviceMemory || 4; // GB
  
  // Check if mobile device
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  
  // Check if battery saver mode (if available)
  let isBatterySaver = false;
  try {
    if ((navigator as any).getBattery) {
      const battery = await (navigator as any).getBattery();
      isBatterySaver = battery.charging === false && battery.level < 0.2;
    }
  } catch (error) {
    // Battery API not available or failed, continue without it
    console.debug('Battery API not available:', error);
  }
  
  // If in battery saver mode, return lowest profile
  if (isBatterySaver) {
    return 'BATTERY_SAVER';
  }
  
  if (isMobile && memory <= 2) {
    return 'LOW';
  } else if (isMobile || cores <= 2 || memory <= 4) {
    return 'MEDIUM';
  } else if (cores >= 4 && memory >= 8) {
    return 'HIGH';
  } else {
    return 'MEDIUM';
  }
  */
}

/**
 * Calculate optimal profile based on current performance metrics
 */
export function calculateOptimalProfile(metrics: {
  averageProcessingTime: number;
  currentFPS: number;
  droppedFrames: number;
}): string {
  return 'LOW';
  
  /*
  const { averageProcessingTime, currentFPS, droppedFrames } = metrics;
  
  // If processing is taking too long, downgrade
  if (averageProcessingTime > ADAPTIVE_THRESHOLDS.processingTimeThresholdHigh) {
    return 'LOW';
  }
  
  // If FPS is too low, downgrade
  if (currentFPS < ADAPTIVE_THRESHOLDS.fpsThresholdLow) {
    return 'LOW';
  }
  
  // If dropping many frames, downgrade
  if (droppedFrames > 10) {
    return 'MEDIUM';
  }
  
  // If performance is good, can use higher profile
  if (averageProcessingTime < 33 && currentFPS >= 25) {
    return 'HIGH';
  }
  
  return 'MEDIUM';
  */
}

