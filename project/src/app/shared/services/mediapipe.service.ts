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
   * Get the base path for assets, accounting for base href in DEV environments
   */
  getBaseAssetPath(): string {
    if (typeof document === 'undefined') {
      return '/assets/mediapipe/face_mesh/';
    }
    
    // Check for base href tag (common in Angular apps deployed to subdirectories)
    const baseTag = document.querySelector('base');
    const baseHref = baseTag?.getAttribute('href') || '';
    
    // Remove trailing slash from baseHref if present
    const cleanBaseHref = baseHref.endsWith('/') ? baseHref.slice(0, -1) : baseHref;
    
    // Build path with base href if it exists
    const basePath = cleanBaseHref 
      ? `${cleanBaseHref}/assets/mediapipe/face_mesh/`
      : '/assets/mediapipe/face_mesh/';
    
    return basePath;
  }

  /**
   * Get the path to MediaPipe assets from local files
   * Handles MediaPipe's internal file paths and maps them to actual asset locations
   */
  
  getAssetPath(file: string): string {
    if (!file || typeof file !== 'string') {
      console.warn('getAssetPath called with empty or invalid file parameter');
      return this.getBaseAssetPath();
    }

    // Extract just the filename from complex MediaPipe internal paths
    // e.g., "third_party/mediapipe/modules/face_detection/face_detection_short_range.tflite"
    // should become "face_detection_short_range.tflite"
    let fileName = file;
    
    // Handle MediaPipe's internal paths that include directory structures
    if (file.includes('/')) {
      const parts = file.split('/');
      fileName = parts[parts.length - 1]; // Get the last part (filename)
    }
    
    // Remove leading slash if present
    fileName = fileName.startsWith('/') ? fileName.substring(1) : fileName;
    
    // Build the full path to the asset using base path
    const basePath = this.getBaseAssetPath();
    const assetPath = `${basePath}${fileName}`;
    
    // Log for debugging in DEV environment
    if (file !== fileName) {
      console.log(`MediaPipe asset path mapping: "${file}" -> "${assetPath}"`);
    }
    
    return assetPath;
  }

  /**
   * Initialize MediaPipe FaceMesh
   * Uses CDN scripts for reliable loading
   */
  async initialize(options?: MediaPipeOptions): Promise<FaceMesh> {
    console.log('🚀 MediaPipe initialization started');
    console.log('📍 Environment check:', {
      isBrowser: isPlatformBrowser(this.platformId),
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'N/A',
      location: typeof window !== 'undefined' ? window.location.href : 'N/A'
    });
    
    if (!isPlatformBrowser(this.platformId)) {
      throw new Error('MediaPipe requires browser environment');
    }

    // Log base path configuration
    const basePath = this.getBaseAssetPath();
    console.log('📂 MediaPipe asset base path:', basePath);
    console.log('📂 Base href detected:', typeof document !== 'undefined' 
      ? (document.querySelector('base')?.getAttribute('href') || 'none')
      : 'N/A');

    // Return existing instance if already initialized
    if (this.faceMesh) {
      console.log('✅ MediaPipe already initialized, returning existing instance');
      return this.faceMesh;
    }

    // Return existing promise if already loading
    if (this.loadingPromise) {
      console.log('⏳ MediaPipe already loading, returning existing promise');
      return this.loadingPromise;
    }

    this.isLoading = true;
    this.loadingPromise = this.initializeFaceMesh(options);

    try {
      this.faceMesh = await this.loadingPromise;
      this.isLoading = false;
      this.loadingPromise = null;
      this.retryCount = 0;
      
      console.log('✅ MediaPipe FaceMesh instance created successfully');
      
      // CRITICAL: Wait for WASM module to fully load assets before marking as ready
      // MediaPipe's WASM module loads assets asynchronously after object creation
      // This prevents "buffer" errors when send() is called too early
      console.log('⏳ Waiting for WASM module to fully load assets...');
      await this.ensureWasmFullyReady();
      this.isFullyReady = true;
      
      console.log('✅ MediaPipe fully initialized and ready to process frames');
      return this.faceMesh;
    } catch (error) {
      this.isLoading = false;
      this.loadingPromise = null;

      console.error('❌ MediaPipe initialization error:', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : 'N/A',
        retryCount: this.retryCount,
        maxRetries: this.MAX_RETRIES
      });

      if (this.retryCount < this.MAX_RETRIES) {
        this.retryCount++;
        const delay = this.calculateRetryDelay(this.retryCount);
        console.warn(`🔄 MediaPipe initialization failed, retrying in ${delay}ms (attempt ${this.retryCount}/${this.MAX_RETRIES})...`);

        await this.delay(delay);
        return this.initialize(options);
      }

      const errorMessage = `MediaPipe initialization failed after ${this.MAX_RETRIES} attempts: ${error}`;
      console.error('❌', errorMessage);
      console.error('💡 Troubleshooting tips:');
      console.error('   1. Check browser console for XHR errors loading .tflite/.wasm files');
      console.error('   2. Verify all MediaPipe assets are available in:', this.getBaseAssetPath());
      console.error('   3. Check network tab for failed asset requests');
      console.error('   4. Verify base href is correctly set in index.html');
      throw new Error(errorMessage);
    }
  }

  private async initializeFaceMesh(options?: MediaPipeOptions): Promise<FaceMesh> {
    return new Promise(async (resolve, reject) => {
      try {
        console.log('🔧 Setting up MediaPipe Module environment...');
        if (typeof (window as any).Module === 'undefined') {
          (window as any).Module = {};
        }
        (window as any).Module.arguments = [];
        (window as any).arguments_ = [];

        // Load CDN scripts first
        console.log('📥 Loading MediaPipe scripts...');
        await this.loadMediaPipeScripts();
        console.log('✅ All MediaPipe scripts loaded');

        // Wait for window.FaceMesh to be available
        console.log('⏳ Waiting for MediaPipe models to be available...');
        await this.ensureMediaPipeModelsLoaded();
        console.log('✅ MediaPipe models available on window object');
        
        // CRITICAL: Verify packed assets file exists before initialization
        // This file is essential - MediaPipe's WASM unpacks it to populate VFS with .tflite files
        const packedAssetsPath = `${this.getBaseAssetPath()}face_mesh_solution_packed_assets.data`;
        console.log('🔍 Verifying packed assets file exists:', packedAssetsPath);
        try {
          const response = await fetch(packedAssetsPath, { method: 'HEAD' });
          if (response.ok) {
            console.log(`✅ Packed assets file verified: ${packedAssetsPath} (${response.status})`);
          } else {
            console.error(`❌ Packed assets file not found: ${packedAssetsPath} (${response.status} ${response.statusText})`);
            console.error('💡 This will cause MediaPipe to fail with "Failed to read file" errors');
            console.error('💡 Ensure face_mesh_solution_packed_assets.data exists in assets directory');
          }
        } catch (error) {
          console.error(`❌ Error verifying packed assets file: ${packedAssetsPath}`, error);
          console.error('💡 This may cause MediaPipe initialization to fail');
        }
        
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
              return; // Don't proceed with abort for arguments errors
            }

            // Check for missing file errors (the main issue in DEV)
            if (message && (
                message.includes('.tflite') || 
                message.includes('Failed to read file') ||
                message.includes('face_detection') ||
                message.includes('face_landmark') ||
                message.includes('third_party/mediapipe')
            )) {
              console.error('❌ MediaPipe WASM abort: Missing asset file detected');
              console.error('📋 Error message:', message);
              console.error('💡 This usually means locateFile is not correctly mapping MediaPipe internal paths to asset locations.');
              console.error('📂 Expected asset location:', this.getBaseAssetPath());
              console.error('🔍 Check the following:');
              console.error('   1. All .tflite and .wasm files are available in the assets directory');
              console.error('   2. locateFile callback is correctly mapping paths');
              console.error('   3. Base href is correctly configured');
              console.error('   4. Network tab shows which files are failing to load');
              
              // Log current Module state for debugging
              if (typeof (window as any).Module !== 'undefined') {
                console.error('📊 Current Module state:', {
                  locateFile: typeof (window as any).Module.locateFile,
                  runDependencies: (window as any).Module.runDependencies,
                  pendingDependencies: (window as any).Module.pendingDependencies
                });
              }
              
              // Don't call original abort - let the retry mechanism handle it
              return;
            }

            console.error('MediaPipe WASM abort:', message);
            // Don't call original abort to prevent crashes - let retry mechanism handle it
          };
          (window as any).mediaPipeAbortHandlerInstalled = true;
        }

        if (!(window as any).mediaPipeXHRPatched && typeof XMLHttpRequest !== 'undefined') {
          const OriginalXHR = XMLHttpRequest;
          const self = this;
          
          (window as any).__mediaPipeAssetState = (window as any).__mediaPipeAssetState || {};
          
          (window as any).XMLHttpRequest = function() {
            const xhr = new OriginalXHR();
            const originalOpen = xhr.open;
            const originalSend = xhr.send;
            
            // Track the URL being requested for better error logging
            let requestUrl = '';
            
            xhr.open = function(method: string, url: string | URL, ...args: any[]) {
              requestUrl = typeof url === 'string' ? url : url.toString();
              
              // CRITICAL: Intercept MediaPipe asset requests and ensure they use correct paths
              // MediaPipe's WASM module loads files via XHR, and we need to ensure paths are correct
              if (requestUrl.includes('.tflite') || requestUrl.includes('.wasm') || 
                  requestUrl.includes('mediapipe') || requestUrl.includes('face_mesh') ||
                  requestUrl.includes('packed_assets') || requestUrl.includes('.data')) {
                console.log(`🔍 MediaPipe XHR request: ${method} ${requestUrl}`);
                
                // If the URL doesn't start with /assets/ and contains mediapipe paths,
                // we may need to resolve it using locateFile
                if (!requestUrl.startsWith('/') && !requestUrl.startsWith('http')) {
                  // This might be a relative path that needs resolution
                  const resolvedUrl = serviceInstance.getAssetPath(requestUrl);
                  if (resolvedUrl !== requestUrl) {
                    console.log(`🔧 Resolving XHR URL: "${requestUrl}" -> "${resolvedUrl}"`);
                    requestUrl = resolvedUrl;
                    url = resolvedUrl;
                  }
                }
              }
              
              return originalOpen.apply(this, [method, url, ...args] as any);
            };
            
            xhr.send = function(body?: XMLHttpRequestBodyInit | null) {
              // Track request status
              const originalOnError = xhr.onerror;
              const originalOnLoad = xhr.onload;
              
              xhr.onerror = function(event) {
                console.error(`❌ MediaPipe XHR failed to load: ${requestUrl}`, {
                  status: xhr.status,
                  statusText: xhr.statusText,
                  readyState: xhr.readyState,
                  event: event
                });
                console.error(`💡 Check if file exists at: ${requestUrl}`);
                
                // CRITICAL: Packed assets file failure is fatal
                if (requestUrl.includes('packed_assets') || requestUrl.includes('.data')) {
                  console.error('❌ CRITICAL: Packed assets file failed to load!');
                  console.error('   This is the ROOT CAUSE of MediaPipe failures');
                  console.error('   MediaPipe needs this file to unpack .tflite models into VFS');
                  console.error('   Expected file:', requestUrl);
                  console.error('   Base path:', serviceInstance.getBaseAssetPath());
                  console.error('   Full URL:', new URL(requestUrl, window.location.href).href);
                  console.error('   Action: Verify file exists in assets directory and is accessible');
                }
                
                if (originalOnError) {
                  originalOnError.call(this, event);
                }
              };
              
              xhr.onload = function(event) {
                if (xhr.status >= 200 && xhr.status < 300) {
                  console.log(`✅ MediaPipe XHR loaded successfully: ${requestUrl} (${xhr.status})`);
                  
                  // CRITICAL: Log packed assets file load - this is essential for MediaPipe to work
                  if (requestUrl.includes('packed_assets') || requestUrl.includes('.data')) {
                    console.log('🎯 CRITICAL: Packed assets file loaded successfully!');
                    console.log('   This file contains all .tflite models that MediaPipe needs');
                    console.log('   File size:', xhr.response ? `${(xhr.response as ArrayBuffer).byteLength} bytes` : 'unknown');
                  }
                } else {
                  console.warn(`⚠️ MediaPipe XHR loaded with non-2xx status: ${requestUrl} (${xhr.status} ${xhr.statusText})`);
                  
                  // CRITICAL: Packed assets file failure is fatal
                  if (requestUrl.includes('packed_assets') || requestUrl.includes('.data')) {
                    console.error('❌ CRITICAL: Packed assets file failed to load!');
                    console.error('   This will cause MediaPipe to fail with "Failed to read file" errors');
                    console.error('   Expected file:', requestUrl);
                    console.error('   Check Network tab to see if file exists at this path');
                  }
                }
                if (originalOnLoad) {
                  originalOnLoad.call(this, event);
                }
              };
              
              return originalSend.call(this, body);
            };
            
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
        const serviceInstance = this; // Capture service instance in closure
        
        const locateFileCallback = function(file: string): string {
          try {
            if (!file || typeof file !== 'string') {
              console.warn('🔍 MediaPipe locateFile called with invalid file parameter:', file);
              return serviceInstance.getBaseAssetPath();
            }
            
            const basePath = serviceInstance.getBaseAssetPath();
            
            // CRITICAL: Handle packed assets file - this is loaded by MediaPipe's WASM module
            // and contains all the .tflite files that get unpacked into VFS
            if (file.includes('packed_assets') || file.includes('.data')) {
              const resolvedPath = `${basePath}face_mesh_solution_packed_assets.data`;
              console.log(`🔍 MediaPipe locateFile (packed assets): "${file}" -> "${resolvedPath}"`);
              return resolvedPath;
            }
            
            // Handle .wasm files
            if (file.includes('.wasm')) {
              // Extract just the filename
              const fileName = file.includes('/') ? file.split('/').pop() : file;
              const resolvedPath = `${basePath}${fileName}`;
              console.log(`🔍 MediaPipe locateFile (.wasm): "${file}" -> "${resolvedPath}"`);
              return resolvedPath;
            }
            
            // If already a full path starting with /assets or containing mediapipe, return as-is
            // (but ensure it uses the correct base path)
            if (file.startsWith('/assets/mediapipe/') || file.includes('/assets/mediapipe/')) {
              // Still need to check if base href adjustment is needed
              if (file.startsWith('/assets/')) {
                // Replace /assets/ with the base path
                const adjustedPath = file.replace('/assets/', basePath.replace('/face_mesh/', '/'));
                console.log(`🔍 MediaPipe locateFile (full path): "${file}" -> "${adjustedPath}"`);
                return adjustedPath;
              }
              console.log(`🔍 MediaPipe locateFile (mediapipe path): "${file}" -> "${file}"`);
              return file;
            }
            
            // Extract filename from MediaPipe's internal paths
            // Examples:
            // - "third_party/mediapipe/modules/face_detection/face_detection_short_range.tflite"
            // - "face_mesh_wasm_internal.wasm"
            // - "face_detection_short_range.tflite"
            let fileName = file;
            if (file.includes('/')) {
              const parts = file.split('/');
              fileName = parts[parts.length - 1];
            }
            
            // Remove leading slash if present
            fileName = fileName.startsWith('/') ? fileName.substring(1) : fileName;
            
            // Build the full asset path using the service's base path method
            const resolvedPath = `${basePath}${fileName}`;
            
            // Log ALL path resolutions for debugging (especially useful in DEV)
            console.log(`🔍 MediaPipe locateFile: "${file}" -> "${resolvedPath}"`);
            
            return resolvedPath;
          } catch (error) {
            console.error('❌ Error in locateFile callback:', error, 'for file:', file);
            // Fallback: try to extract filename and build path
            try {
              const parts = (file || '').split('/');
              const fileName = parts[parts.length - 1] || file || '';
              const basePath = serviceInstance.getBaseAssetPath();
              const fallbackPath = fileName ? `${basePath}${fileName}` : basePath;
              console.log(`🔍 MediaPipe locateFile (fallback): "${file}" -> "${fallbackPath}"`);
              return fallbackPath;
            } catch {
              const basePath = serviceInstance.getBaseAssetPath();
              console.log(`🔍 MediaPipe locateFile (error fallback): "${file}" -> "${basePath}"`);
              return basePath;
            }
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
        
        // CRITICAL: Set locateFile on Module object BEFORE FaceMesh initialization
        // MediaPipe's WASM module uses Module.locateFile to find ALL files including:
        // - .wasm files
        // - .tflite files  
        // - packed assets files (face_mesh_solution_packed_assets.data)
        // This MUST be set before creating FaceMesh instance
        console.log('🔧 Setting Module.locateFile before FaceMesh initialization...');
        const existingLocateFile = (window as any).Module.locateFile;
        if (existingLocateFile) {
          console.log('⚠️ Module.locateFile was already set, replacing with our callback');
          console.log('   Previous locateFile:', typeof existingLocateFile);
        }
        (window as any).Module.locateFile = locateFileCallback;
        console.log('✅ Module.locateFile configured');
        console.log('📋 Module.locateFile type:', typeof (window as any).Module.locateFile);

        // Verify Module.locateFile is set correctly BEFORE creating FaceMesh
        console.log('🔍 Verifying Module.locateFile before FaceMesh creation...');
        if ((window as any).Module.locateFile === locateFileCallback) {
          console.log('✅ Module.locateFile is correctly set');
        } else {
          console.error('❌ Module.locateFile is NOT set correctly!');
          console.error('   Expected:', typeof locateFileCallback);
          console.error('   Actual:', typeof (window as any).Module.locateFile);
          // Force set it again
          (window as any).Module.locateFile = locateFileCallback;
          console.log('🔧 Force-set Module.locateFile');
        }
        
        console.log('🔨 Creating FaceMesh instance...');
        console.log('📋 FaceMesh options:', {
          maxNumFaces: options?.maxNumFaces ?? MEDIAPIPE_CONFIG.DETECTION.MAX_NUM_FACES,
          refineLandmarks: options?.refineLandmarks ?? MEDIAPIPE_CONFIG.DETECTION.REFINE_LANDMARKS,
          minDetectionConfidence: options?.minDetectionConfidence ?? MEDIAPIPE_CONFIG.DETECTION.MIN_DETECTION_CONFIDENCE,
          minTrackingConfidence: options?.minTrackingConfidence ?? MEDIAPIPE_CONFIG.DETECTION.MIN_TRACKING_CONFIDENCE
        });
        console.log('📋 FaceMesh constructor config:', {
          hasLocateFile: typeof locateFileCallback === 'function',
          ModuleLocateFile: typeof (window as any).Module.locateFile,
          ModuleLocateFileMatches: (window as any).Module.locateFile === locateFileCallback
        });

        let faceMesh: FaceMesh;
        try {
          faceMesh = new (window as any).FaceMesh({
            locateFile: locateFileCallback
          });
          console.log('✅ FaceMesh instance created');
          
          // After FaceMesh creation, verify Module.locateFile is still set
          if ((window as any).Module && (window as any).Module.locateFile) {
            console.log('✅ Module.locateFile still set after FaceMesh creation');
          } else {
            console.warn('⚠️ Module.locateFile was removed after FaceMesh creation, resetting...');
            (window as any).Module.locateFile = locateFileCallback;
          }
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
        console.log('⚙️ Setting FaceMesh options...');
        faceMesh.setOptions({
          maxNumFaces: options?.maxNumFaces ?? MEDIAPIPE_CONFIG.DETECTION.MAX_NUM_FACES,
          refineLandmarks: options?.refineLandmarks ?? MEDIAPIPE_CONFIG.DETECTION.REFINE_LANDMARKS,
          minDetectionConfidence: options?.minDetectionConfidence ?? MEDIAPIPE_CONFIG.DETECTION.MIN_DETECTION_CONFIDENCE,
          minTrackingConfidence: options?.minTrackingConfidence ?? MEDIAPIPE_CONFIG.DETECTION.MIN_TRACKING_CONFIDENCE
        });
        console.log('✅ FaceMesh options configured');

        console.log('✅ MediaPipe FaceMesh initialized successfully');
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
    // Get base path to adjust script paths if needed
    const baseHref = typeof document !== 'undefined' 
      ? (document.querySelector('base')?.getAttribute('href') || '')
      : '';
    const cleanBaseHref = baseHref.endsWith('/') ? baseHref.slice(0, -1) : baseHref;
    
    const scripts = [
      '/assets/mediapipe/camera_utils/camera_utils.js',
      '/assets/mediapipe/control_utils/control_utils.js',
      '/assets/mediapipe/drawing_utils/drawing_utils.js',
      '/assets/mediapipe/face_mesh/face_mesh.js'
    ];

    console.log('📜 Loading MediaPipe scripts:', scripts);
    for (const src of scripts) {
      const adjustedSrc = cleanBaseHref ? `${cleanBaseHref}${src}` : src;
      console.log(`   Loading: ${adjustedSrc}`);
      await this.loadScript(adjustedSrc);
    }
  }

  /**
   * Load a single script from CDN
   */
  private loadScript(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
      // Check if script is already loaded
      const existingScript = document.querySelector(`script[src="${src}"]`);
      if (existingScript) {
        console.log(`⏭️  MediaPipe script already loaded: ${src}`);
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = src;
      
      const startTime = Date.now();
      
      script.onload = () => {
        const loadTime = Date.now() - startTime;
        console.log(`✅ MediaPipe script loaded: ${src} (${loadTime}ms)`);
        resolve();
      };
      
      script.onerror = (error) => {
        console.error(`❌ Failed to load MediaPipe script: ${src}`, {
          error: error,
          src: src,
          fullUrl: new URL(src, window.location.href).href
        });
        console.error(`💡 Check if script file exists at: ${src}`);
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
          console.log('✅ MediaPipe models loaded successfully');
          console.log('📦 Available MediaPipe objects:', {
            FaceMesh: typeof (window as any).FaceMesh,
            Camera: typeof (window as any).Camera,
            DrawingUtils: typeof (window as any).DrawingUtils,
            ControlUtils: typeof (window as any).ControlUtils
          });
          resolve();
        } else if (attempts >= maxAttempts) {
          const error = new Error('MediaPipe models failed to load within timeout period');
          console.error('❌', error.message);
          console.error('📊 Current window state:', {
            hasWindow: typeof window !== 'undefined',
            hasFaceMesh: typeof (window as any).FaceMesh,
            hasCamera: typeof (window as any).Camera,
            attempts: attempts,
            maxAttempts: maxAttempts
          });
          reject(error);
        } else {
          if (attempts % 10 === 0) {
            console.log(`⏳ Waiting for MediaPipe models... (attempt ${attempts}/${maxAttempts})`);
          }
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
   * CRITICAL: This method actually verifies readiness by checking Module.runDependencies
   * and performing a test operation, not just waiting with delays
   */
  private async ensureWasmFullyReady(): Promise<void> {
    if (!this.faceMesh) {
      console.warn('⚠️ Cannot ensure WASM ready: faceMesh is null');
      return;
    }

    console.log('⏳ Waiting for WASM module initialization...');
    // Initial wait for WASM to start initializing
    await this.delay(300);

    // CRITICAL: Check MediaPipe's internal Module state for runDependencies
    // MediaPipe's WASM module tracks pending dependencies via Module.runDependencies
    // CRITICAL: Check MediaPipe's internal Module state for runDependencies
    // MediaPipe's WASM module tracks pending dependencies via Module.runDependencies
    let attempts = 0;
    const maxAttempts = 60; // Increased to allow more time for slow networks (6 seconds total)
    const checkInterval = 100; // Check every 100ms
    let lastRunDeps = -1;
    let depsSettledAt = -1; // Track when dependencies first became 0
    
    console.log('🔍 Starting WASM dependency check...');
    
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
        // Error during check, but continue trying
        attempts++;
        if (attempts >= maxAttempts) {
          console.warn('MediaPipe WASM readiness check: Max attempts reached after error, proceeding anyway');
          console.warn('Error during readiness check:', error);
          console.warn('MediaPipe WASM readiness check: Max attempts reached after error, proceeding anyway');
          console.warn('Error during readiness check:', error);
          break;
        }
        await this.delay(checkInterval);
      }
    }
    
    console.warn(`⚠️ MediaPipe WASM readiness check: Exhausted ${maxAttempts} attempts. Proceeding, but WASM may not be fully ready.`);
    console.warn('💡 This may cause "buffer" errors if send() is called too early. The system will retry automatically.');
    console.warn('📊 Final Module state:', {
      runDependencies: (window as any).Module?.runDependencies,
      pendingDependencies: (window as any).Module?.pendingDependencies,
      locateFile: typeof (window as any).Module?.locateFile
    });
  }

  private async verifyWasmReadinessWithTest(): Promise<boolean> {
    if (!this.faceMesh) {
      console.warn('⚠️ Cannot verify WASM readiness: faceMesh is null');
      return false;
    }

    try {
      console.log('🧪 Performing WASM readiness test...');
      const testCanvas = document.createElement('canvas');
      testCanvas.width = 1;
      testCanvas.height = 1;
      const testCtx = testCanvas.getContext('2d');
      
      if (!testCtx) {
        console.warn('⚠️ Cannot verify WASM readiness: failed to get canvas context');
        return false;
      }

      testCtx.fillStyle = 'black';
      testCtx.fillRect(0, 0, 1, 1);
      
      const testPromise = this.faceMesh.send({ image: testCanvas });
      const timeoutPromise = new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error('Test send timeout')), 1500)
      );
      
      await Promise.race([testPromise, timeoutPromise]);
      
      console.log('✅ WASM readiness test passed');
      return true;
    } catch (testError: any) {
      const errorMsg = String(testError);
      
      if (errorMsg.includes('buffer') || errorMsg.includes('undefined') || 
          errorMsg.includes('Cannot read properties')) {
        console.warn('⚠️ WASM readiness test failed (not ready):', errorMsg);
        return false; // Not ready
      } else if (errorMsg.includes('timeout')) {
        console.warn('⚠️ WASM readiness test timed out');
        return false;
      } else {
        console.warn('⚠️ WASM readiness test failed:', errorMsg);
        return false;
      }
    }
  }

  /**
   * Diagnostic method to check MediaPipe asset availability
   * Useful for debugging in DEV environment
   */
  async diagnoseAssetAvailability(): Promise<void> {
    console.log('🔍 MediaPipe Asset Diagnostic Check');
    console.log('=====================================');
    
    const basePath = this.getBaseAssetPath();
    console.log('📂 Base asset path:', basePath);
    
    // List of expected files
    const expectedFiles = [
      'face_detection_short_range.tflite',
      'face_landmark_with_attention.tflite',
      'face_landmark.tflite',
      'geometry_pipeline_metadata_landmarks.binarypb',
      'face_mesh_wasm_internal.wasm',
      'face_mesh_wasm_internal.js'
    ];
    
    console.log('📋 Checking expected files...');
    for (const file of expectedFiles) {
      const fullPath = `${basePath}${file}`;
      try {
        const response = await fetch(fullPath, { method: 'HEAD' });
        if (response.ok) {
          console.log(`✅ ${file} - Available (${response.status})`);
        } else {
          console.error(`❌ ${file} - Not found (${response.status} ${response.statusText})`);
          console.error(`   URL: ${fullPath}`);
        }
      } catch (error) {
        console.error(`❌ ${file} - Error checking:`, error);
        console.error(`   URL: ${fullPath}`);
      }
    }
    
    // Check scripts
    console.log('📜 Checking script files...');
    const scripts = [
      '/assets/mediapipe/camera_utils/camera_utils.js',
      '/assets/mediapipe/control_utils/control_utils.js',
      '/assets/mediapipe/drawing_utils/drawing_utils.js',
      '/assets/mediapipe/face_mesh/face_mesh.js'
    ];
    
    for (const script of scripts) {
      const scriptElement = document.querySelector(`script[src="${script}"]`);
      if (scriptElement) {
        console.log(`✅ ${script} - Loaded in DOM`);
      } else {
        console.warn(`⚠️  ${script} - Not found in DOM`);
      }
    }
    
    // Check Module state
    console.log('📊 Module state:');
    if (typeof (window as any).Module !== 'undefined') {
      console.log('   Module exists:', true);
      console.log('   Module.locateFile:', typeof (window as any).Module.locateFile);
      console.log('   Module.runDependencies:', (window as any).Module.runDependencies);
      console.log('   Module.pendingDependencies:', (window as any).Module.pendingDependencies);
    } else {
      console.warn('   Module does not exist');
    }
    
    // Check FaceMesh availability
    console.log('📦 MediaPipe objects:');
    console.log('   FaceMesh:', typeof (window as any).FaceMesh);
    console.log('   Camera:', typeof (window as any).Camera);
    
    console.log('=====================================');
    console.log('✅ Diagnostic check complete');
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

