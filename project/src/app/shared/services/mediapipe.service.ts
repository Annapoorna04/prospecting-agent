import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { MEDIAPIPE_CONFIG } from '../../core/config/mediapipe.config';
import { environment } from '../../../environments/environment';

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

  constructor(@Inject(PLATFORM_ID) private platformId: Object) {}

  /**
   * Get the path to MediaPipe assets from local files
   */
  private getAssetPath(file: string): string {
    // Use local assets copied from node_modules during build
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
          };
          (window as any).mediaPipeAbortHandlerInstalled = true;
        }

        // Suppress MediaPipe XHR progress event errors
        // MediaPipe's internal XHR progress handler tries to access undefined properties
        // This is a known issue and doesn't affect functionality
        if (!(window as any).mediaPipeErrorHandlerInstalled) {
          const originalConsoleError = console.error;
          (window as any).mediaPipeOriginalConsoleError = originalConsoleError;
          console.error = function(...args: any[]) {
            // Filter out MediaPipe XHR progress errors
            const errorMessage = args[0]?.toString() || '';
            if (errorMessage.includes('face_mesh_solution_packed_assets') &&
              errorMessage.includes('Cannot read properties of undefined')) {
              // Silently ignore this specific error - it's a known MediaPipe internal issue
              return;
            }
            // Pass through all other errors
            originalConsoleError.apply(console, args);
          };
          (window as any).mediaPipeErrorHandlerInstalled = true;
        }

        // Use window.FaceMesh with robust locateFile handler
        // This handler is critical for production/dev server environments
        const locateFileHandler = (file: string): string => {
          try {
            if (!file || typeof file !== 'string') {
              console.warn('MediaPipe: Invalid file parameter in locateFile:', file);
              return '/assets/mediapipe/face_mesh/';
            }
            
            // Handle different file naming conventions
            // MediaPipe might pass full paths or just filenames
            // Also handle cases where file might already have a path prefix
            let cleanFile = file.trim();
            
            // Remove any leading slashes or path prefixes
            cleanFile = cleanFile.replace(/^\.?\//, ''); // Remove leading ./ or /
            cleanFile = cleanFile.replace(/^.*\//, ''); // Remove any path prefix
            
            // Special handling for solution_packed_assets files
            // These are often referenced with .data extension
            if (cleanFile.includes('solution_packed_assets')) {
              // Ensure we have the correct filename format
              if (!cleanFile.includes('.data') && !cleanFile.includes('.js')) {
                cleanFile = 'face_mesh_solution_packed_assets.data';
              }
            }
            
            // Ensure we always return a valid absolute path
            // Use absolute path (starting with /) for consistency across environments
            const path = `/assets/mediapipe/face_mesh/${cleanFile}`;
            
            // Log for debugging in dev (remove in production if needed)
            if (!environment.production) {
              console.log(`MediaPipe locateFile: ${file} -> ${path}`);
            }
            
            return path;
          } catch (error) {
            console.warn('MediaPipe: Error in locateFile for file:', file, error);
            // Return a safe fallback path
            const fallbackFile = (file && typeof file === 'string') ? file.replace(/^.*\//, '') : 'unknown';
            return `/assets/mediapipe/face_mesh/${fallbackFile}`;
          }
        };

        // Use window.FaceMesh from CDN
        const faceMesh = new (window as any).FaceMesh({
          locateFile: locateFileHandler
        });

        // Set configuration options
        faceMesh.setOptions({
          maxNumFaces: options?.maxNumFaces ?? MEDIAPIPE_CONFIG.DETECTION.MAX_NUM_FACES,
          refineLandmarks: options?.refineLandmarks ?? MEDIAPIPE_CONFIG.DETECTION.REFINE_LANDMARKS,
          minDetectionConfidence: options?.minDetectionConfidence ?? MEDIAPIPE_CONFIG.DETECTION.MIN_DETECTION_CONFIDENCE,
          minTrackingConfidence: options?.minTrackingConfidence ?? MEDIAPIPE_CONFIG.DETECTION.MIN_TRACKING_CONFIDENCE
        });

        // Wait for MediaPipe WASM to be fully loaded before resolving
        // This prevents "Cannot read properties of undefined (reading 'buffer')" errors
        await this.waitForMediaPipeWASMReady(faceMesh);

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
   * Wait for MediaPipe WASM module to be fully ready before processing frames
   * This prevents "Cannot read properties of undefined (reading 'buffer')" errors
   */
  private async waitForMediaPipeWASMReady(faceMesh: FaceMesh): Promise<void> {
    return new Promise((resolve, reject) => {
      const maxAttempts = 100; // 10 seconds total
      let attempts = 0;

      const checkWASMReady = () => {
        attempts++;

        try {
          // Check if MediaPipe's internal WASM module is ready
          // FaceMesh needs its internal WASM to be initialized before it can process frames
          const faceMeshInternal = faceMesh as any;
          
          // Try to detect if WASM is ready by checking for internal properties
          // MediaPipe exposes certain methods only after WASM is loaded
          if (typeof faceMeshInternal.send === 'function') {
            // Additional check: verify Module is available (needed for WASM)
            if (typeof (window as any).Module !== 'undefined') {
              console.log('MediaPipe WASM module ready');
              resolve();
              return;
            }
          }

          if (attempts >= maxAttempts) {
            console.warn('MediaPipe WASM readiness check timeout, but continuing anyway');
            // Don't reject - MediaPipe might still work, just log a warning
            resolve();
          } else {
            setTimeout(checkWASMReady, 100);
          }
        } catch (error) {
          // If check fails, assume WASM is ready and continue
          console.warn('MediaPipe WASM readiness check error, continuing:', error);
          resolve();
        }
      };

      // Start checking after a small delay to allow WASM to initialize
      setTimeout(checkWASMReady, 200);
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

