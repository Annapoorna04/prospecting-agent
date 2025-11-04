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

  // Asset path configuration - points to local assets (NO CDN)
  private readonly ASSETS_BASE_PATH = MEDIAPIPE_CONFIG.ASSETS_BASE_PATH;

  constructor(@Inject(PLATFORM_ID) private platformId: Object) {}

  /**
   * Get the path to MediaPipe assets
   * Returns local path from npm package assets
   */
  private getAssetPath(file: string): string {
    if (!isPlatformBrowser(this.platformId)) {
      return `${this.ASSETS_BASE_PATH}/face_mesh/${file}`;
    }

    // In browser, use local assets path (no CDN)
    return `${this.ASSETS_BASE_PATH}/face_mesh/${file}`;
  }

  /**
   * Initialize MediaPipe FaceMesh
   * Uses npm package - no CDN dependency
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
        // Dynamically import MediaPipe only in browser
        const { FaceMesh } = await import('@mediapipe/face_mesh');
        
        // Import from npm package - NOT window.FaceMesh from CDN
        const faceMesh = new FaceMesh({
          locateFile: (file: string) => {
            return this.getAssetPath(file);
          }
        });

        // Set configuration options
        faceMesh.setOptions({
          maxNumFaces: options?.maxNumFaces ?? MEDIAPIPE_CONFIG.DETECTION.MAX_NUM_FACES,
          refineLandmarks: options?.refineLandmarks ?? MEDIAPIPE_CONFIG.DETECTION.REFINE_LANDMARKS,
          minDetectionConfidence: options?.minDetectionConfidence ?? MEDIAPIPE_CONFIG.DETECTION.MIN_DETECTION_CONFIDENCE,
          minTrackingConfidence: options?.minTrackingConfidence ?? MEDIAPIPE_CONFIG.DETECTION.MIN_TRACKING_CONFIDENCE
        });

        // Wait a bit for FaceMesh to initialize
        setTimeout(() => {
          resolve(faceMesh);
        }, 100);
      } catch (error) {
        reject(error);
      }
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
   * Cleanup MediaPipe resources
   */
  cleanup(): void {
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
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

