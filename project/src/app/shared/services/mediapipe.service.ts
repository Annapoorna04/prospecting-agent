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
        if (typeof (window as any).Module === 'undefined') {
          (window as any).Module = {};
        }
        (window as any).Module.arguments = [];
        (window as any).arguments_ = [];

        // Load CDN scripts first
        await this.loadMediaPipeScripts();

        // Wait for window.FaceMesh to be available
        await this.ensureMediaPipeModelsLoaded();
        
        (window as any).Module.arguments = (window as any).Module.arguments || [];
        (window as any).arguments_ = (window as any).arguments_ || [];

        if (typeof (window as any).Module === 'undefined') {
          (window as any).Module = {};
        }        
        if (typeof (window as any).Module.arguments === 'undefined') {
          (window as any).Module.arguments = [];
        }
        
        if (typeof (window as any).arguments_ === 'undefined') {
          (window as any).arguments_ = [];
        }

        if (!(window as any).mediaPipeAbortHandlerInstalled) {
          const originalAbort = (window as any).abort;
          (window as any).abort = function(message: string) {
            if (message && (message.includes('Module.arguments') || message.includes('arguments_') || 
                message.includes('has been replaced with plain arguments'))) {
              console.warn('MediaPipe WASM Module.arguments error intercepted:', message);
              
              if (typeof (window as any).Module !== 'undefined') {
                (window as any).Module.arguments = [];
              }
              (window as any).arguments_ = [];
              
              console.log('MediaPipe Module.arguments recovery applied, continuing initialization...');
            }

            console.error('MediaPipe WASM abort (non-arguments):', message);
            // Don't call original abort to prevent crashes
          };
          (window as any).mediaPipeAbortHandlerInstalled = true;
        }

        if (!(window as any).mediaPipeXHRPatched && typeof XMLHttpRequest !== 'undefined') {
          const OriginalXHR = XMLHttpRequest;
          const self = this;
          
          (window as any).__mediaPipeAssetState = (window as any).__mediaPipeAssetState || {};
          
          (window as any).XMLHttpRequest = function() {
            const xhr = new OriginalXHR();
            const originalOnProgress = Object.getOwnPropertyDescriptor(OriginalXHR.prototype, 'onprogress')?.set;
            
            Object.defineProperty(xhr, 'onprogress', {
              set: function(handler: any) {
                if (handler && typeof handler === 'function') {
                  const wrappedHandler = function(this: XMLHttpRequest, event: ProgressEvent) {
                    try {
                      if (typeof (window as any).__mediaPipeAssetState === 'undefined') {
                        (window as any).__mediaPipeAssetState = {};
                      }
                      
                      try {
                        return handler.call(this, event);
                      } catch (error: any) {
                        const errorMsg = error?.message || String(error);
                        if (errorMsg.includes('Cannot read properties of undefined') || 
                            errorMsg.includes('reading') && errorMsg.includes('undefined')) {
                          console.warn('MediaPipe XHR progress handler error (recovered):', errorMsg);
                          return;
                        }
                        throw error;
                      }
                    } catch (outerError: any) {
                      const errorMsg = outerError?.message || String(outerError);
                      if (errorMsg.includes('Cannot read properties of undefined')) {
                        console.warn('MediaPipe XHR wrapper error (recovered):', errorMsg);
                        return;
                      }
                      console.warn('MediaPipe XHR wrapper unexpected error:', outerError);
                      return;
                    }
                  };
                  
                  if (originalOnProgress) {
                    try {
                      originalOnProgress.call(xhr, wrappedHandler);
                    } catch (setError) {
                      (xhr as any)._onprogress = wrappedHandler;
                    }
                  } else {
                    (xhr as any)._onprogress = wrappedHandler;
                  }
                } else if (originalOnProgress) {
                  originalOnProgress.call(xhr, handler);
                }
              },
              get: function() {
                return (xhr as any)._onprogress;
              },
              configurable: true
            });
            
            ['onerror', 'onload', 'onloadend'].forEach(eventName => {
              const originalDescriptor = Object.getOwnPropertyDescriptor(OriginalXHR.prototype, eventName)?.set;
              if (originalDescriptor) {
                Object.defineProperty(xhr, eventName, {
                  set: function(handler: any) {
                    if (handler && typeof handler === 'function') {
                      const wrappedHandler = function(this: XMLHttpRequest, event: Event) {
                        try {
                          return handler.call(this, event);
                        } catch (error: any) {
                          const errorMsg = error?.message || String(error);
                          if (errorMsg.includes('Cannot read properties of undefined')) {
                            console.warn(`MediaPipe XHR ${eventName} handler error (recovered):`, errorMsg);
                            return;
                          }
                          throw error;
                        }
                      };
                      originalDescriptor.call(xhr, wrappedHandler);
                    } else {
                      originalDescriptor.call(xhr, handler);
                    }
                  },
                  get: function() {
                    return (xhr as any)[`_${eventName}`];
                  },
                  configurable: true
                });
              }
            });
            
            return xhr;
          };
          
          // Copy static properties
          Object.setPrototypeOf((window as any).XMLHttpRequest, OriginalXHR);
          Object.setPrototypeOf((window as any).XMLHttpRequest.prototype, OriginalXHR.prototype);
          
          (window as any).mediaPipeXHRPatched = true;
        }


        // Use window.FaceMesh from CDN
        const basePath = '/assets/mediapipe/face_mesh/';
        const serviceInstance = this; // Capture service instance in closure
        
        const locateFileCallback = function(file: string): string {
          try {
            if (serviceInstance && typeof serviceInstance.getAssetPath === 'function') {
              try {
                const result = serviceInstance.getAssetPath(file);
                if (result && typeof result === 'string') {
                  return result;
                }
              } catch (serviceError) {
              }
            }
            
            if (!file || typeof file !== 'string') {
              return basePath;
            }
            
            if (file.startsWith(basePath) || file.startsWith('/assets/mediapipe/')) {
              return file;
            }
            
            const cleanFile = file.startsWith('/') ? file.substring(1) : file;
            return `${basePath}${cleanFile}`;
          } catch (error) {
            const cleanFile = (file && typeof file === 'string') 
              ? (file.startsWith('/') ? file.substring(1) : file)
              : '';
            return cleanFile ? `${basePath}${cleanFile}` : basePath;
          }
        };

        if (typeof window !== 'undefined') {
          (window as any).__mediaPipeLocateFile = locateFileCallback;
        }

        if (typeof (window as any).Module === 'undefined') {
          (window as any).Module = {};
        }
        (window as any).Module.arguments = (window as any).Module.arguments || [];
        (window as any).arguments_ = (window as any).arguments_ || [];

        let faceMesh: FaceMesh;
        try {
          faceMesh = new (window as any).FaceMesh({
            locateFile: locateFileCallback
          });
        } catch (initError: any) {
          if (initError && (initError.message?.includes('Module.arguments') || 
              initError.message?.includes('arguments_') ||
              initError.toString().includes('Module.arguments'))) {
            console.warn('MediaPipe initialization caught Module.arguments error, attempting recovery...');
            
            (window as any).Module.arguments = [];
            (window as any).arguments_ = [];
            
            await this.delay(100);
            
            try {
              faceMesh = new (window as any).FaceMesh({
                locateFile: locateFileCallback
              });
            } catch (retryError) {
              console.error('MediaPipe FaceMesh creation failed even after recovery:', retryError);
              throw retryError;
            }
          } else {
            throw initError;
          }
        }

        (window as any).Module.arguments = (window as any).Module.arguments || [];
        (window as any).arguments_ = (window as any).arguments_ || [];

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
   * CRITICAL: This method actually verifies readiness by checking Module.runDependencies
   * and performing a test operation, not just waiting with delays
   */
  private async ensureWasmFullyReady(): Promise<void> {
    if (!this.faceMesh) {
      return;
    }

    // Initial wait for WASM to start initializing
    await this.delay(300);

    // CRITICAL: Check MediaPipe's internal Module state for runDependencies
    // MediaPipe's WASM module tracks pending dependencies via Module.runDependencies
    let attempts = 0;
    const maxAttempts = 60; // Increased to allow more time for slow networks (6 seconds total)
    const checkInterval = 100; // Check every 100ms
    let lastRunDeps = -1;
    let depsSettledAt = -1; // Track when dependencies first became 0
    
    while (attempts < maxAttempts) {
      try {
        const module = (window as any).Module;
        if (module) {
          const runDeps = module.runDependencies;
          
          if (runDeps !== lastRunDeps && runDeps !== undefined) {
            console.log(`⏳ MediaPipe WASM loading dependencies (runDependencies: ${runDeps}, attempt ${attempts}/${maxAttempts})`);
            lastRunDeps = runDeps;
          }
          
          const pendingDeps = module.pendingDependencies || 0;
          
          if ((runDeps === undefined || runDeps === 0) && pendingDeps === 0) {
            if (depsSettledAt === -1) {
              depsSettledAt = attempts;
            }
            
            const cyclesSinceSettled = attempts - depsSettledAt;
            if (cyclesSinceSettled < 3) {
              attempts++;
              await this.delay(checkInterval);
              continue;
            }
            
            const testReady = await this.verifyWasmReadinessWithTest();
            
            if (testReady) {
              console.log('✅ MediaPipe WASM verified ready (dependencies loaded and test passed)');
              return; 
            } else {
              if (attempts % 5 === 0) { 
                console.log(`⏳ MediaPipe WASM test failed, retrying (attempt ${attempts}/${maxAttempts})`);
              }
            }
          } else {
            // Dependencies not ready yet, reset settled counter
            depsSettledAt = -1;
            // Still waiting for dependencies
            if (attempts % 10 === 0 && (runDeps > 0 || pendingDeps > 0)) {
              console.log(`⏳ MediaPipe WASM still loading dependencies (runDeps: ${runDeps}, pendingDeps: ${pendingDeps}, attempt ${attempts}/${maxAttempts})`);
            }
          }
        } else {
          if (attempts % 10 === 0) {
            console.log(`⏳ MediaPipe Module not available yet (attempt ${attempts}/${maxAttempts})`);
          }
        }
        
        attempts++;
        if (attempts < maxAttempts) {
          await this.delay(checkInterval);
        }
      } catch (error) {
        // Error during check, but continue trying
        attempts++;
        if (attempts >= maxAttempts) {
          console.warn('MediaPipe WASM readiness check: Max attempts reached after error, proceeding anyway');
          console.warn('Error during readiness check:', error);
          break;
        }
        await this.delay(checkInterval);
      }
    }
    
    console.warn(`⚠️ MediaPipe WASM readiness check: Exhausted ${maxAttempts} attempts. Proceeding, but WASM may not be fully ready.`);
    console.warn('This may cause "buffer" errors if send() is called too early. The system will retry automatically.');
  }

  private async verifyWasmReadinessWithTest(): Promise<boolean> {
    if (!this.faceMesh) {
      return false;
    }

    try {
      const testCanvas = document.createElement('canvas');
      testCanvas.width = 1;
      testCanvas.height = 1;
      const testCtx = testCanvas.getContext('2d');
      
      if (!testCtx) {
        return false;
      }

      testCtx.fillStyle = 'black';
      testCtx.fillRect(0, 0, 1, 1);
      
      const testPromise = this.faceMesh.send({ image: testCanvas });
      const timeoutPromise = new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error('Test send timeout')), 1500)
      );
      
      await Promise.race([testPromise, timeoutPromise]);
      
      return true;
    } catch (testError: any) {
      const errorMsg = String(testError);
      
      if (errorMsg.includes('buffer') || errorMsg.includes('undefined') || 
          errorMsg.includes('Cannot read properties')) {
        return false; // Not ready
      } else if (errorMsg.includes('timeout')) {
        return false;
      } else {
        return false;
      }
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

