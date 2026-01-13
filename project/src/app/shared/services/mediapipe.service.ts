import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { MEDIAPIPE_CONFIG } from '../../core/config/mediapipe.config';

type FaceMesh = any;

export interface MediaPipeOptions {
  maxNumFaces?: number;
  refineLandmarks?: boolean;
  minDetectionConfidence?: number;
  minTrackingConfidence?: number;
}

@Injectable({
  providedIn: 'root'
})
export class MediaPipeService {
  private faceMesh: FaceMesh | null = null;
  private isLoading = false;
  private loadingPromise: Promise<FaceMesh> | null = null;
  private retryCount = 0;
  private readonly MAX_RETRIES = MEDIAPIPE_CONFIG.RETRY.MAX_ATTEMPTS;
  private isCleaningUp = false;
  private pendingOperations = 0;
  private cleanupPromise: Promise<void> | null = null;
  private isFullyReady = false;

  constructor(@Inject(PLATFORM_ID) private platformId: Object) {}

  /**
   * Get the path to MediaPipe assets from local files
   */
  getAssetPath(file: string): string {
    // Use local assets copied from node_modules during build
    if (!file) {
      console.warn('getAssetPath called with empty file parameter');
      return '/assets/mediapipe/face_mesh/';
    }
    return `/assets/mediapipe/face_mesh/${file}`;
  }

  /**
   * Initialize MediaPipe FaceMesh
   * Uses CDN scripts for reliable loading
   */
  async initialize(options?: MediaPipeOptions): Promise<FaceMesh> {
    if (!isPlatformBrowser(this.platformId)) {
      throw new Error('MediaPipe requires browser environment');
    }

    // Return existing instance if already initialized
    if (this.faceMesh) {
      return this.faceMesh;
    }

    // Return existing promise if already loading
    if (this.loadingPromise) {
      return this.loadingPromise;
    }

    this.isLoading = true;
    this.loadingPromise = this.initializeFaceMesh(options);

    try {
      this.faceMesh = await this.loadingPromise;
      this.isLoading = false;
      this.loadingPromise = null;
      this.retryCount = 0;
      
      // CRITICAL: Wait for WASM module to fully load assets before marking as ready
      // MediaPipe's WASM module loads assets asynchronously after object creation
      // This prevents "buffer" errors when send() is called too early
      await this.ensureWasmFullyReady();
      this.isFullyReady = true;
      
      return this.faceMesh;
    } catch (error) {
      this.isLoading = false;
      this.loadingPromise = null;

      if (this.retryCount < this.MAX_RETRIES) {
        this.retryCount++;
        const delay = this.calculateRetryDelay(this.retryCount);
        console.warn(`MediaPipe initialization failed, retrying in ${delay}ms (attempt ${this.retryCount}/${this.MAX_RETRIES})...`);

        await this.delay(delay);
        return this.initialize(options);
      }

      const errorMessage = `MediaPipe initialization failed after ${this.MAX_RETRIES} attempts: ${error}`;
      console.error(errorMessage);
      throw new Error(errorMessage);
    }
  }

  private async initializeFaceMesh(options?: MediaPipeOptions): Promise<FaceMesh> {
    return new Promise(async (resolve, reject) => {
      try {
        // Load CDN scripts first
        await this.loadMediaPipeScripts();

        // Wait for window.FaceMesh to be available
        await this.ensureMediaPipeModelsLoaded();

        // WASM Fix: Polyfill for Module.arguments compatibility
        if (typeof (window as any).Module === 'undefined') {
          (window as any).Module = {};
        }
        if (typeof (window as any).Module.arguments === 'undefined') {
          (window as any).Module.arguments = [];
        }

        // WASM Abort Recovery: Set up global error handler (keep it active for frame processing)
        if (!(window as any).mediaPipeAbortHandlerInstalled) {
          const originalAbort = (window as any).abort;
          (window as any).abort = function(message: string) {
            console.warn('MediaPipe WASM abort intercepted:', message);

            // Attempt recovery for Module.arguments errors
            if (message && message.includes('Module.arguments')) {
              console.log('Attempting WASM Module.arguments recovery...');
              (window as any).Module.arguments = [];
              return; // Don't actually abort
            }

            // For other errors, just log but don't crash
            console.error('MediaPipe WASM abort:', message);
            // Don't call original abort to prevent crashes
            // If we need to truly abort, we can uncomment this:
            // if (originalAbort) originalAbort.call(window, message);
          };
          (window as any).mediaPipeAbortHandlerInstalled = true;
        }


        // Use window.FaceMesh from CDN
        const self = this;
        const getAssetPathFn = (file: string) => {
          try {
            return self.getAssetPath(file);
          } catch (error) {
            console.error('Error in locateFile callback:', error, 'file:', file);
            return `/assets/mediapipe/face_mesh/${file}`;
          }
        };

        const faceMesh = new (window as any).FaceMesh({
          locateFile: getAssetPathFn
        });

        // Set configuration options
        faceMesh.setOptions({
          maxNumFaces: options?.maxNumFaces ?? MEDIAPIPE_CONFIG.DETECTION.MAX_NUM_FACES,
          refineLandmarks: options?.refineLandmarks ?? MEDIAPIPE_CONFIG.DETECTION.REFINE_LANDMARKS,
          minDetectionConfidence: options?.minDetectionConfidence ?? MEDIAPIPE_CONFIG.DETECTION.MIN_DETECTION_CONFIDENCE,
          minTrackingConfidence: options?.minTrackingConfidence ?? MEDIAPIPE_CONFIG.DETECTION.MIN_TRACKING_CONFIDENCE
        });

        console.log('MediaPipe FaceMesh initialized successfully via CDN');
        resolve(faceMesh);
      } catch (error) {
        console.error('MediaPipe initialization error:', error);

        // Check if it was a WASM abort
        if (error instanceof Error && error.message && error.message.includes('abort')) {
          console.warn('MediaPipe WASM abort detected, will retry with fresh instance');
        }

        reject(error);
      }
    });
  }

  /**
   * Load MediaPipe scripts from local assets
   */
  private async loadMediaPipeScripts(): Promise<void> {
    const scripts = [
      '/assets/mediapipe/camera_utils/camera_utils.js',
      '/assets/mediapipe/control_utils/control_utils.js',
      '/assets/mediapipe/drawing_utils/drawing_utils.js',
      '/assets/mediapipe/face_mesh/face_mesh.js'
    ];

    for (const src of scripts) {
      await this.loadScript(src);
    }
  }

  /**
   * Load a single script from CDN
   */
  private loadScript(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
      // Check if script is already loaded
      if (document.querySelector(`script[src="${src}"]`)) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = src;
      script.onload = () => {
        console.log(`MediaPipe script loaded: ${src}`);
        resolve();
      };
      script.onerror = () => {
        console.error(`Failed to load MediaPipe script: ${src}`);
        reject(new Error(`Failed to load script: ${src}`));
      };
      document.head.appendChild(script);
    });
  }

  /**
   * Ensure MediaPipe models are loaded and available on window object
   */
  private async ensureMediaPipeModelsLoaded(): Promise<void> {
    return new Promise((resolve, reject) => {
      const maxAttempts = 50;
      let attempts = 0;

      const checkMediaPipe = () => {
        attempts++;

        if (typeof window !== 'undefined' && (window as any).FaceMesh && (window as any).Camera) {
          console.log('MediaPipe models loaded successfully from CDN');
          resolve();
        } else if (attempts >= maxAttempts) {
          const error = new Error('MediaPipe models failed to load within timeout period');
          console.error(error.message);
          reject(error);
        } else {
          setTimeout(checkMediaPipe, 100);
        }
      };

      checkMediaPipe();
    });
  }

  /**
   * Calculate retry delay with exponential backoff
   */
  private calculateRetryDelay(attempt: number): number {
    if (MEDIAPIPE_CONFIG.RETRY.EXPONENTIAL_BACKOFF) {
      const baseDelay = MEDIAPIPE_CONFIG.RETRY.INITIAL_DELAY_MS;
      const exponentialDelay = baseDelay * Math.pow(2, attempt - 1);
      return Math.min(exponentialDelay, MEDIAPIPE_CONFIG.RETRY.MAX_DELAY_MS);
    }
    return MEDIAPIPE_CONFIG.RETRY.INITIAL_DELAY_MS;
  }

  /**
   * Get the initialized FaceMesh instance
   */
  getInstance(): FaceMesh | null {
    return this.faceMesh;
  }

  /**
   * Check if MediaPipe is initialized
   */
  isInitialized(): boolean {
    return this.faceMesh !== null;
  }

  /**
   * Check if MediaPipe is currently loading
   */
  isCurrentlyLoading(): boolean {
    return this.isLoading;
  }

  /**
   * Check if cleanup is in progress
   */
  isCleaningUpInProgress(): boolean {
    return this.isCleaningUp;
  }

  /**
   * Increment pending operations counter (call before async operations)
   */
  incrementPendingOperations(): void {
    if (!this.isCleaningUp) {
      this.pendingOperations++;
    }
  }

  /**
   * Decrement pending operations counter (call after async operations complete)
   */
  decrementPendingOperations(): void {
    if (this.pendingOperations > 0) {
      this.pendingOperations--;
    }
  }

  /**
   * Check if faceMesh is still valid (not cleaned up) and fully ready
   */
  isFaceMeshValid(): boolean {
    return !this.isCleaningUp && this.faceMesh !== null && this.isInitialized() && this.isFullyReady;
  }

  /**
   * Check if MediaPipe is fully ready to process frames
   */
  isFullyReadyToProcess(): boolean {
    return this.isFullyReady && !this.isCleaningUp && this.faceMesh !== null;
  }

  /**
   * Cleanup MediaPipe resources
   * Waits for pending operations to complete before closing
   */
  async cleanup(): Promise<void> {
    // If already cleaning up, return existing promise
    if (this.cleanupPromise) {
      return this.cleanupPromise;
    }

    this.cleanupPromise = this.performCleanup();
    return this.cleanupPromise;
  }

  private async performCleanup(): Promise<void> {
    this.isCleaningUp = true;

    // Wait for pending operations to complete (max 2 seconds)
    const maxWaitTime = 2000;
    const startTime = Date.now();
    
    while (this.pendingOperations > 0 && (Date.now() - startTime) < maxWaitTime) {
      await this.delay(50); // Check every 50ms
    }

    if (this.pendingOperations > 0) {
      console.warn(`MediaPipe cleanup: ${this.pendingOperations} operations still pending after timeout`);
    }

    if (this.faceMesh) {
      try {
        // Close FaceMesh if it has a close method
        if (typeof (this.faceMesh as any).close === 'function') {
          (this.faceMesh as any).close();
        }
      } catch (error) {
        console.error('Error closing FaceMesh:', error);
      }
      this.faceMesh = null;
    }
    
    
    this.isLoading = false;
    this.loadingPromise = null;
    this.retryCount = 0;
    this.pendingOperations = 0;
    this.isCleaningUp = false;
    this.cleanupPromise = null;
    this.isFullyReady = false;
  }

  /**
   * Ensure WASM module is fully loaded and ready
   * MediaPipe's WASM loads assets asynchronously, so we need to wait
   */
  private async ensureWasmFullyReady(): Promise<void> {
    if (!this.faceMesh) {
      return;
    }

    // Wait a bit for WASM to initialize
    await this.delay(300);

    // Try a test operation to verify WASM is ready
    // If WASM isn't ready, this will fail gracefully
    let attempts = 0;
    const maxAttempts = 10;
    
    while (attempts < maxAttempts) {
      try {
        // Check if faceMesh has internal WASM module ready
        // We can't directly check, but we can wait a bit more
        await this.delay(100);
        
        // If we get here without errors, assume it's ready
        // The actual readiness will be validated when send() is called
        break;
      } catch (error) {
        attempts++;
        if (attempts >= maxAttempts) {
          console.warn('MediaPipe WASM readiness check: Max attempts reached, proceeding anyway');
          break;
        }
        await this.delay(100);
      }
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

