/**
 * Tracking Optimization Helper
 * Provides utility functions for optimizing facial and voice tracking performance
 */

import { RESOURCE_LIMITS } from '../../core/config/performance.config';

/**
 * Debounce function for violation checks
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: any;
  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/**
 * Throttle function for frequent operations
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;
  return function executedFunction(...args: Parameters<T>) {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

/**
 * Frame skipping strategy
 */
export class FrameSkipper {
  private frameCount = 0;
  private skipPattern: number;

  constructor(skipEveryNFrames: number = 2) {
    this.skipPattern = skipEveryNFrames;
  }

  shouldProcessFrame(): boolean {
    this.frameCount++;
    return this.frameCount % this.skipPattern === 0;
  }

  reset(): void {
    this.frameCount = 0;
  }

  setSkipPattern(n: number): void {
    this.skipPattern = Math.max(1, n);
  }
}

/**
 * Circular buffer for efficient history management
 */
export class CircularBuffer<T> {
  private buffer: T[];
  private writeIndex = 0;
  private size: number;
  private count = 0;

  constructor(size: number) {
    this.size = size;
    this.buffer = new Array(size);
  }

  push(item: T): void {
    this.buffer[this.writeIndex] = item;
    this.writeIndex = (this.writeIndex + 1) % this.size;
    if (this.count < this.size) {
      this.count++;
    }
  }

  getAll(): T[] {
    if (this.count < this.size) {
      return this.buffer.slice(0, this.count);
    }
    return [...this.buffer.slice(this.writeIndex), ...this.buffer.slice(0, this.writeIndex)];
  }

  getLast(n: number): T[] {
    const all = this.getAll();
    return all.slice(-n);
  }

  clear(): void {
    this.writeIndex = 0;
    this.count = 0;
    this.buffer = new Array(this.size);
  }

  get length(): number {
    return this.count;
  }
}

/**
 * Object pool for reusing objects and reducing GC pressure
 */
export class ObjectPool<T> {
  private available: T[] = [];
  private inUse = new Set<T>();
  private factory: () => T;
  private reset: (obj: T) => void;
  private maxSize: number;

  constructor(
    factory: () => T,
    reset: (obj: T) => void,
    maxSize: number = 10
  ) {
    this.factory = factory;
    this.reset = reset;
    this.maxSize = maxSize;
  }

  acquire(): T {
    let obj: T;
    if (this.available.length > 0) {
      obj = this.available.pop()!;
    } else {
      obj = this.factory();
    }
    this.inUse.add(obj);
    return obj;
  }

  release(obj: T): void {
    if (this.inUse.has(obj)) {
      this.inUse.delete(obj);
      this.reset(obj);
      if (this.available.length < this.maxSize) {
        this.available.push(obj);
      }
    }
  }

  clear(): void {
    this.available = [];
    this.inUse.clear();
  }

  get poolSize(): number {
    return this.available.length + this.inUse.size;
  }
}

/**
 * Batch processor for efficient violation handling
 */
export class BatchProcessor<T> {
  private batch: T[] = [];
  private processor: (items: T[]) => void;
  private batchSize: number;
  private timeout: any;
  private maxWaitTime: number;

  constructor(
    processor: (items: T[]) => void,
    batchSize: number = 10,
    maxWaitTime: number = 1000
  ) {
    this.processor = processor;
    this.batchSize = batchSize;
    this.maxWaitTime = maxWaitTime;
  }

  add(item: T): void {
    this.batch.push(item);

    if (this.batch.length >= this.batchSize) {
      this.flush();
    } else if (!this.timeout) {
      this.timeout = setTimeout(() => this.flush(), this.maxWaitTime);
    }
  }

  flush(): void {
    if (this.timeout) {
      clearTimeout(this.timeout);
      this.timeout = null;
    }

    if (this.batch.length > 0) {
      this.processor(this.batch);
      this.batch = [];
    }
  }

  clear(): void {
    if (this.timeout) {
      clearTimeout(this.timeout);
      this.timeout = null;
    }
    this.batch = [];
  }
}

/**
 * Adaptive throttle that adjusts based on system load
 */
export class AdaptiveThrottle {
  private lastCallTime = 0;
  private currentDelay: number;
  private minDelay: number;
  private maxDelay: number;
  private loadFactor = 1.0;

  constructor(minDelay: number = 100, maxDelay: number = 2000) {
    this.minDelay = minDelay;
    this.maxDelay = maxDelay;
    this.currentDelay = minDelay;
  }

  shouldExecute(): boolean {
    const now = Date.now();
    if (now - this.lastCallTime >= this.currentDelay) {
      this.lastCallTime = now;
      return true;
    }
    return false;
  }

  adjustForLoad(loadFactor: number): void {
    // loadFactor: 0.0 (no load) to 1.0 (full load)
    this.loadFactor = Math.max(0, Math.min(1, loadFactor));
    this.currentDelay = this.minDelay + (this.maxDelay - this.minDelay) * this.loadFactor;
  }

  reset(): void {
    this.lastCallTime = 0;
    this.currentDelay = this.minDelay;
    this.loadFactor = 1.0;
  }
}

/**
 * Memory manager for tracking components
 */
export class MemoryManager {
  private violationHistory: CircularBuffer<any>;
  private metricsHistory: CircularBuffer<any>;

  constructor() {
    this.violationHistory = new CircularBuffer(RESOURCE_LIMITS.maxViolationHistorySize);
    this.metricsHistory = new CircularBuffer(RESOURCE_LIMITS.maxMetricsHistorySize);
  }

  addViolation(violation: any): void {
    this.violationHistory.push(violation);
  }

  addMetric(metric: any): void {
    this.metricsHistory.push(metric);
  }

  getRecentViolations(count: number = 10): any[] {
    return this.violationHistory.getLast(count);
  }

  getRecentMetrics(count: number = 10): any[] {
    return this.metricsHistory.getLast(count);
  }

  clear(): void {
    this.violationHistory.clear();
    this.metricsHistory.clear();
  }

  getMemoryUsage(): {
    violationCount: number;
    metricsCount: number;
    estimatedSizeKB: number;
  } {
    const violationCount = this.violationHistory.length;
    const metricsCount = this.metricsHistory.length;
    // Rough estimate: 1KB per item
    const estimatedSizeKB = (violationCount + metricsCount);

    return {
      violationCount,
      metricsCount,
      estimatedSizeKB
    };
  }
}

/**
 * Performance monitor for tracking FPS and processing time
 */
export class PerformanceMonitor {
  private frameTimes: number[] = [];
  private processingTimes: number[] = [];
  private lastFrameTime = 0;
  private maxSamples: number;

  constructor(maxSamples: number = 60) {
    this.maxSamples = maxSamples;
  }

  recordFrame(): void {
    const now = performance.now();
    if (this.lastFrameTime > 0) {
      this.frameTimes.push(now - this.lastFrameTime);
      if (this.frameTimes.length > this.maxSamples) {
        this.frameTimes.shift();
      }
    }
    this.lastFrameTime = now;
  }

  recordProcessingTime(time: number): void {
    this.processingTimes.push(time);
    if (this.processingTimes.length > this.maxSamples) {
      this.processingTimes.shift();
    }
  }

  getFPS(): number {
    if (this.frameTimes.length === 0) return 0;
    const avgFrameTime = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
    return avgFrameTime > 0 ? 1000 / avgFrameTime : 0;
  }

  getAverageProcessingTime(): number {
    if (this.processingTimes.length === 0) return 0;
    return this.processingTimes.reduce((a, b) => a + b, 0) / this.processingTimes.length;
  }

  getMetrics(): {
    fps: number;
    avgProcessingTime: number;
    minProcessingTime: number;
    maxProcessingTime: number;
  } {
    return {
      fps: this.getFPS(),
      avgProcessingTime: this.getAverageProcessingTime(),
      minProcessingTime: this.processingTimes.length > 0 ? Math.min(...this.processingTimes) : 0,
      maxProcessingTime: this.processingTimes.length > 0 ? Math.max(...this.processingTimes) : 0
    };
  }

  reset(): void {
    this.frameTimes = [];
    this.processingTimes = [];
    this.lastFrameTime = 0;
  }
}

/**
 * Lazy initializer for heavy resources
 */
export class LazyInitializer<T> {
  private instance: T | null = null;
  private factory: () => Promise<T>;
  private initializing = false;
  private initPromise: Promise<T> | null = null;

  constructor(factory: () => Promise<T>) {
    this.factory = factory;
  }

  async get(): Promise<T> {
    if (this.instance) {
      return this.instance;
    }

    if (this.initializing && this.initPromise) {
      return this.initPromise;
    }

    this.initializing = true;
    this.initPromise = this.factory();
    this.instance = await this.initPromise;
    this.initializing = false;

    return this.instance;
  }

  isInitialized(): boolean {
    return this.instance !== null;
  }

  reset(): void {
    this.instance = null;
    this.initializing = false;
    this.initPromise = null;
  }
}

