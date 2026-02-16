import { Injectable, Inject, PLATFORM_ID, NgZone } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import {
  FilesetResolver,
  FaceLandmarker,
  FaceLandmarkerResult,
  DrawingUtils
} from '@mediapipe/tasks-vision';
import { MEDIAPIPE_CONFIG } from '../../core/config/mediapipe.config';

// Backward-compatible wrapper interface
interface FaceMeshWrapper {
  onResults: (callback: (results: any) => void) => void;
  send: (input: { image: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement }) => Promise<void>;
  setOptions?: (options: any) => void;
  close?: () => void;
}

export interface MediaPipeOptions {
  maxNumFaces?: number;
  refineLandmarks?: boolean; // Maps to outputFaceBlendshapes in new API
  minDetectionConfidence?: number;
  minTrackingConfidence?: number;
  runningMode?: 'IMAGE' | 'VIDEO'; // Running mode for detection
}

// FIX: Task queue item for managing detection requests
interface DetectionTask {
  image: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement;
  imageBitmap?: ImageBitmap; // Converted ImageBitmap for transfer to worker
  timestampMs?: number;
  resolve: (result: FaceLandmarkerResult | null) => void;
  reject: (error: Error) => void;
  streamId?: string; // Track which stream this belongs to
  requestId: string; // Unique ID for correlating worker responses
}

// FIX: Stream metadata for FPS throttling
interface StreamMetadata {
  lastDetectionTime: number;
  pendingDetection: boolean;
  frameSkipCount: number;
}

// FIX: Worker message types
interface WorkerInitConfig {
  modelAssetPath: string;
  wasmPath: string;
  wasmCdnPath?: string;
  maxNumFaces?: number;
  refineLandmarks?: boolean;
  minDetectionConfidence?: number;
  minTrackingConfidence?: number;
  runningMode?: 'IMAGE' | 'VIDEO';
  requestId: string;
}

interface WorkerResponse {
  type: 'ready' | 'result' | 'error' | 'initialized';
  requestId?: string;
  result?: FaceLandmarkerResult;
  error?: string;
}

@Injectable({
  providedIn: 'root'
})
export class MediaPipeService {
  // FIX: WebWorker for offloading detection from main thread
  private worker: Worker | null = null;
  private useWorker = false; // Fallback to main thread if worker unavailable
  private workerReady = false;
  private pendingRequests = new Map<string, DetectionTask>(); // Track requests by ID

  // FIX: Main thread fallback (for when worker unavailable)
  private faceLandmarker: FaceLandmarker | null = null;
  private faceMesh: FaceMeshWrapper | null = null; // Backward-compatible wrapper
  private visionResolver: Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>> | null = null;
  private resultsCallback: ((results: any) => void) | null = null;
  private runningMode: 'IMAGE' | 'VIDEO' = 'VIDEO';
  
  private isLoading = false;
  private loadingPromise: Promise<FaceMeshWrapper> | null = null;
  private retryCount = 0;
  private readonly MAX_RETRIES = MEDIAPIPE_CONFIG.RETRY.MAX_ATTEMPTS;
  private isCleaningUp = false;
  private pendingOperations = 0;
  private cleanupPromise: Promise<void> | null = null;
  private isFullyReady = false;

  // FIX: Stream pooling and queue management
  private readonly MAX_CONCURRENT_STREAMS = MEDIAPIPE_CONFIG.PERFORMANCE.MAX_CONCURRENT_STREAMS;
  private activeStreams = new Set<string>(); // Track active stream IDs
  private detectionQueue: DetectionTask[] = []; // Queue for pending detections
  private isProcessingQueue = false;
  private readonly QUEUE_MAX_SIZE = MEDIAPIPE_CONFIG.PERFORMANCE.QUEUE_MAX_SIZE;

  // FIX: FPS throttling per stream
  private readonly TARGET_FPS = MEDIAPIPE_CONFIG.PERFORMANCE.TARGET_FPS;
  private readonly FPS_THROTTLE_ENABLED = MEDIAPIPE_CONFIG.PERFORMANCE.FPS_THROTTLE_ENABLED;
  private readonly FRAME_INTERVAL_MS = 1000 / this.TARGET_FPS;
  private streamMetadata = new Map<string, StreamMetadata>();

  // FIX: Frame scheduling for queue processing
  private schedulerHandle: number | null = null;
  private isSchedulerRunning = false;

  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private ngZone: NgZone
  ) {}

  /**
   * Get the path to MediaPipe assets from local files
   * @deprecated - Kept for backward compatibility, not used by new API
   */
  getAssetPath(file: string): string {
    if (!file) {
      console.warn('getAssetPath called with empty file parameter');
      return '/assets/mediapipe/face_mesh/';
    }
    return `/assets/mediapipe/face_mesh/${file}`;
  }

  /**
   * FIX: Initialize MediaPipe FaceLandmarker using WebWorker (or fallback to main thread)
   * Returns a backward-compatible wrapper that mimics the old FaceMesh API
   */
  async initialize(options?: MediaPipeOptions): Promise<FaceMeshWrapper> {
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
    this.loadingPromise = this.initializeMediaPipe(options);

    try {
      this.faceMesh = await this.loadingPromise;
      this.isLoading = false;
      this.loadingPromise = null;
      this.retryCount = 0;
      this.isFullyReady = true;
      
      // FIX: Start the queue processor
      this.startQueueProcessor();
      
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

  /**
   * FIX: Initialize MediaPipe - try WebWorker first, fallback to main thread
   */
  private async initializeMediaPipe(options?: MediaPipeOptions): Promise<FaceMeshWrapper> {
    // FIX: Try to initialize WebWorker first
    if (typeof Worker !== 'undefined') {
      try {
        await this.initializeWorker(options);
        if (this.workerReady) {
          this.useWorker = true;
          console.log('MediaPipe initialized in WebWorker - detection will run off main thread');
          return this.createWorkerWrapper();
        }
      } catch (error) {
        console.warn('Failed to initialize MediaPipe in WebWorker, falling back to main thread:', error);
        this.useWorker = false;
      }
    } else {
      console.warn('WebWorkers not supported, using main thread');
      this.useWorker = false;
    }

    // FIX: Fallback to main thread initialization
    return this.initializeMainThread(options);
  }

  /**
   * FIX: Initialize MediaPipe in WebWorker
   */
  private async initializeWorker(options?: MediaPipeOptions): Promise<void> {
    if (this.worker) {
      return; // Already initialized
    }

    try {
      // FIX: Create worker using module worker pattern
      this.worker = new Worker(
        new URL('../../core/workers/mediapipe-face-landmarker.worker', import.meta.url),
        { type: 'module' }
      );

      // FIX: Set up worker message handler
      this.worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
        this.ngZone.run(() => {
          this.handleWorkerMessage(e.data);
        });
      };

      this.worker.onerror = (error) => {
        console.error('MediaPipe worker error:', error);
        this.ngZone.run(() => {
          this.workerReady = false;
        });
      };

      // FIX: Initialize FaceLandmarker in worker
      const requestId = this.generateRequestId();
      const initConfig: WorkerInitConfig = {
        modelAssetPath: '/assets/mediapipe/models/face_landmarker.task',
        wasmPath: '/assets/mediapipe/wasm',
        wasmCdnPath: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm',
        maxNumFaces: options?.maxNumFaces ?? MEDIAPIPE_CONFIG.DETECTION.MAX_NUM_FACES ?? 1,
        refineLandmarks: options?.refineLandmarks ?? MEDIAPIPE_CONFIG.DETECTION.REFINE_LANDMARKS ?? true,
        minDetectionConfidence: options?.minDetectionConfidence ?? MEDIAPIPE_CONFIG.DETECTION.MIN_DETECTION_CONFIDENCE ?? 0.5,
        minTrackingConfidence: options?.minTrackingConfidence ?? MEDIAPIPE_CONFIG.DETECTION.MIN_TRACKING_CONFIDENCE ?? 0.5,
        runningMode: options?.runningMode ?? 'VIDEO',
        requestId
      };

      this.runningMode = initConfig.runningMode || 'VIDEO';

      // FIX: Wait for worker initialization
      const worker = this.worker; // Store reference for type narrowing
      if (!worker) {
        throw new Error('Worker not created');
      }

      return new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Worker initialization timeout'));
        }, 10000); 

        const handler = (response: WorkerResponse) => {
          if (response.type === 'initialized' && response.requestId === requestId) {
            clearTimeout(timeout);
            this.workerReady = true;
            resolve();
          } else if (response.type === 'error' && response.requestId === requestId) {
            clearTimeout(timeout);
            reject(new Error(response.error || 'Worker initialization failed'));
          }
        };

        // Temporarily intercept messages
        const originalHandler = worker.onmessage;
        worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
          handler(e.data);
          if (originalHandler) {
            originalHandler.call(worker, e);
          }
        };

        worker.postMessage({
          type: 'init',
          config: initConfig,
          requestId
        });
      });
    } catch (error) {
      console.error('Failed to create MediaPipe worker:', error);
      if (this.worker) {
        this.worker.terminate();
        this.worker = null;
      }
      throw error;
    }
  }

  /**
   * FIX: Handle messages from WebWorker
   */
  private handleWorkerMessage(response: WorkerResponse): void {
    if (response.type === 'result' && response.requestId) {
      const task = this.pendingRequests.get(response.requestId);
      if (task) {
        this.pendingRequests.delete(response.requestId);
        
        // FIX: Update stream metadata
        if (task.streamId) {
          this.updateStreamMetadata(task.streamId, {
            lastDetectionTime: performance.now(),
            pendingDetection: false
          });
          this.activeStreams.delete(task.streamId);
        }
        
        this.decrementPendingOperations();
        task.resolve(response.result || null);
      }
    } else if (response.type === 'error' && response.requestId) {
      const task = this.pendingRequests.get(response.requestId);
      if (task) {
        this.pendingRequests.delete(response.requestId);
        
        if (task.streamId) {
          this.updateStreamMetadata(task.streamId, { pendingDetection: false });
          this.activeStreams.delete(task.streamId);
        }
        
        this.decrementPendingOperations();
        task.reject(new Error(response.error || 'Detection failed'));
      }
    }
  }

  /**
   * FIX: Initialize MediaPipe on main thread (fallback)
   */
  private async initializeMainThread(options?: MediaPipeOptions): Promise<FaceMeshWrapper> {
    try {
      // FIX: Resolve WASM runtime - use local assets first, fallback to CDN
      try {
        this.visionResolver = await FilesetResolver.forVisionTasks(
          '/assets/mediapipe/wasm'
        );
        console.log('MediaPipe WASM loaded from local assets (main thread)');
      } catch (localError) {
        console.warn('Failed to load WASM from local assets, trying CDN:', localError);
        this.visionResolver = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
        );
        console.log('MediaPipe WASM loaded from CDN (main thread)');
      }

      this.runningMode = options?.runningMode ?? 'VIDEO';

      // FIX: Create FaceLandmarker with local model file
      this.faceLandmarker = await FaceLandmarker.createFromOptions(this.visionResolver, {
        baseOptions: {
          modelAssetPath: '/assets/mediapipe/models/face_landmarker.task',
          delegate: 'GPU'
        },
        runningMode: this.runningMode,
        numFaces: options?.maxNumFaces ?? MEDIAPIPE_CONFIG.DETECTION.MAX_NUM_FACES ?? 1,
        outputFaceBlendshapes: options?.refineLandmarks ?? MEDIAPIPE_CONFIG.DETECTION.REFINE_LANDMARKS ?? true,
        outputFacialTransformationMatrixes: false,
        minFaceDetectionConfidence: options?.minDetectionConfidence ?? MEDIAPIPE_CONFIG.DETECTION.MIN_DETECTION_CONFIDENCE ?? 0.5,
        minFacePresenceConfidence: options?.minDetectionConfidence ?? MEDIAPIPE_CONFIG.DETECTION.MIN_DETECTION_CONFIDENCE ?? 0.5,
        minTrackingConfidence: options?.minTrackingConfidence ?? MEDIAPIPE_CONFIG.DETECTION.MIN_TRACKING_CONFIDENCE ?? 0.5
      });

      console.log('MediaPipe FaceLandmarker initialized successfully (main thread)');

      return this.createMainThreadWrapper();
    } catch (error) {
      console.error('MediaPipe FaceLandmarker initialization error:', error);
      throw error;
    }
  }

  /**
   * FIX: Create backward-compatible wrapper for WebWorker
   */
  private createWorkerWrapper(): FaceMeshWrapper {
    return {
      onResults: (callback: (results: any) => void) => {
        this.resultsCallback = callback;
      },
      send: async (input: { image: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement }) => {
        if (!this.workerReady || !this.isFullyReady) {
          throw new Error('FaceLandmarker not ready');
        }

        try {
          const result = await this.queueDetection(input.image);
          
          if (result && this.resultsCallback) {
            const compatibleResults = this.convertToLegacyFormat(result);
            this.resultsCallback(compatibleResults);
          }
        } catch (error) {
          console.error('FaceLandmarker detection error:', error);
          throw error;
        }
      },
      setOptions: (opts: any) => {
        console.warn('setOptions called but options are set during initialization');
      },
      close: () => {
        this.cleanup();
      }
    };
  }

  /**
   * FIX: Create backward-compatible wrapper for main thread (fallback)
   */
  private createMainThreadWrapper(): FaceMeshWrapper {
    return {
      onResults: (callback: (results: any) => void) => {
        this.resultsCallback = callback;
      },
      send: async (input: { image: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement }) => {
        if (!this.faceLandmarker || !this.isFullyReady) {
          throw new Error('FaceLandmarker not ready');
        }

        try {
          const result = await this.queueDetection(input.image);
          
          if (result && this.resultsCallback) {
            const compatibleResults = this.convertToLegacyFormat(result);
            this.resultsCallback(compatibleResults);
          }
        } catch (error) {
          console.error('FaceLandmarker detection error:', error);
          throw error;
        }
      },
      setOptions: (opts: any) => {
        console.warn('setOptions called but options are set during initialization');
      },
      close: () => {
        this.cleanup();
      }
    };
  }

  /**
   * FIX: Queue a detection request with stream pooling and FPS throttling
   */
  private async queueDetection(
    image: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
    streamId?: string
  ): Promise<FaceLandmarkerResult | null> {
    const effectiveStreamId = streamId || this.generateStreamId(image);

    // FIX: FPS throttling - skip if too soon after last detection
    if (this.FPS_THROTTLE_ENABLED && this.shouldSkipFrame(effectiveStreamId)) {
      const metadata = this.streamMetadata.get(effectiveStreamId);
      if (metadata) {
        metadata.frameSkipCount++;
      }
      return Promise.resolve(null);
    }

    // FIX: Prevent queue overflow
    if (this.detectionQueue.length >= this.QUEUE_MAX_SIZE) {
      console.warn(`MediaPipe queue full (${this.QUEUE_MAX_SIZE}), dropping oldest frame`);
      const oldest = this.detectionQueue.shift();
      if (oldest) {
        oldest.reject(new Error('Queue full, frame dropped'));
      }
    }

    // FIX: Create promise-based task for queue
    return new Promise<FaceLandmarkerResult | null>((resolve, reject) => {
      const requestId = this.generateRequestId();
      const task: DetectionTask = {
        image,
        timestampMs: this.runningMode === 'VIDEO' ? performance.now() : undefined,
        resolve,
        reject,
        streamId: effectiveStreamId,
        requestId
      };

      this.detectionQueue.push(task);
      this.updateStreamMetadata(effectiveStreamId, { pendingDetection: true });
      this.startQueueProcessor();
    });
  }

  /**
   * FIX: Check if frame should be skipped due to FPS throttling
   */
  private shouldSkipFrame(streamId: string): boolean {
    const metadata = this.streamMetadata.get(streamId);
    if (!metadata) {
      return false;
    }

    if (metadata.pendingDetection) {
      return true;
    }

    const timeSinceLastDetection = performance.now() - metadata.lastDetectionTime;
    return timeSinceLastDetection < this.FRAME_INTERVAL_MS;
  }

  /**
   * FIX: Update stream metadata for FPS tracking
   */
  private updateStreamMetadata(streamId: string, updates: Partial<StreamMetadata>): void {
    const existing = this.streamMetadata.get(streamId) || {
      lastDetectionTime: 0,
      pendingDetection: false,
      frameSkipCount: 0
    };
    
    this.streamMetadata.set(streamId, { ...existing, ...updates });
  }

  /**
   * FIX: Generate a unique stream ID from image source
   */
  private generateStreamId(image: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement): string {
    if (image instanceof HTMLVideoElement) {
      return image.src || `video_${Date.now()}_${Math.random()}`;
    }
    if (image instanceof HTMLImageElement) {
      return image.src || `image_${Date.now()}`;
    }
    if (image instanceof HTMLCanvasElement) {
      return image.id || `canvas_${Date.now()}`;
    }
    return `stream_${Date.now()}_${Math.random()}`;
  }

  /**
   * FIX: Generate unique request ID for correlating worker responses
   */
  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * FIX: Start the queue processor
   */
  private startQueueProcessor(): void {
    if (this.isSchedulerRunning || this.isCleaningUp || !this.isFullyReady) {
      return;
    }

    this.isSchedulerRunning = true;
    this.processQueueAsync();
  }

  /**
   * FIX: Process detection queue asynchronously
   */
  private async processQueueAsync(): Promise<void> {
    while (!this.isCleaningUp && this.isFullyReady) {
      const availableSlots = this.MAX_CONCURRENT_STREAMS - this.activeStreams.size;
      
      if (availableSlots <= 0 || this.detectionQueue.length === 0) {
        if (this.detectionQueue.length === 0) {
          this.isSchedulerRunning = false;
          return;
        }
        
        await this.delay(16); // ~60fps check rate
        continue;
      }

      const tasksToProcess = this.detectionQueue.splice(0, availableSlots);
      
      for (const task of tasksToProcess) {
        this.processDetectionTask(task).catch(err => {
          console.error('Error processing detection task:', err);
          task.reject(err);
        });
      }

      await this.delay(0); // Yield to main thread
    }

    this.isSchedulerRunning = false;
  }

  /**
   * FIX: Process a single detection task (WebWorker or main thread)
   */
  private async processDetectionTask(task: DetectionTask): Promise<void> {
    const streamId = task.streamId || 'unknown';
    
    this.activeStreams.add(streamId);
    this.incrementPendingOperations();
    this.pendingRequests.set(task.requestId, task);

    try {
      if (!this.isFullyReady || this.isCleaningUp) {
        throw new Error('FaceLandmarker not ready or cleanup in progress');
      }

      if (this.useWorker && this.worker && this.workerReady) {
        // FIX: Use WebWorker for detection
        await this.detectInWorker(task);
      } else {
        // FIX: Fallback to main thread detection
        await this.detectInMainThread(task);
      }
    } catch (error) {
      this.pendingRequests.delete(task.requestId);
      this.updateStreamMetadata(streamId, { pendingDetection: false });
      this.activeStreams.delete(streamId);
      this.decrementPendingOperations();
      task.reject(error as Error);
    }
  }

  /**
   * FIX: Perform detection in WebWorker using ImageBitmap transfer
   */
  private async detectInWorker(task: DetectionTask): Promise<void> {
    try {
      // FIX: Convert image to ImageBitmap for efficient transfer to worker
      let imageBitmap: ImageBitmap | null = null;

      if (task.image instanceof HTMLVideoElement) {
        // FIX: For video, create ImageBitmap from current frame
        if (task.image.readyState >= 2) {
          imageBitmap = await createImageBitmap(task.image);
        } else {
          throw new Error('Video not ready');
        }
      } else if (task.image instanceof HTMLImageElement || task.image instanceof HTMLCanvasElement) {
        imageBitmap = await createImageBitmap(task.image);
      } else {
        throw new Error('Unsupported image type for worker');
      }

      task.imageBitmap = imageBitmap;

      // FIX: Send to worker for processing
      if (this.worker) {
        this.worker.postMessage({
          type: this.runningMode === 'IMAGE' ? 'detect' : 'detectForVideo',
          imageData: imageBitmap,
          timestampMs: task.timestampMs,
          requestId: task.requestId
        }, [imageBitmap]); // Transfer ownership to worker
      }
    } catch (error) {
      // FIX: Cleanup ImageBitmap on error
      if (task.imageBitmap) {
        task.imageBitmap.close();
      }
      throw error;
    }
  }

  /**
   * FIX: Perform detection on main thread (fallback)
   */
  private async detectInMainThread(task: DetectionTask): Promise<void> {
    if (!this.faceLandmarker) {
      throw new Error('FaceLandmarker not initialized');
    }

    const streamId = task.streamId || 'unknown';

    try {
      let result: FaceLandmarkerResult | null = null;
      
      if (this.runningMode === 'IMAGE') {
        result = await this.faceLandmarker.detect(task.image as any);
      } else {
        const timestamp = task.timestampMs ?? performance.now();
        result = await this.faceLandmarker.detectForVideo(task.image as any, timestamp);
      }

      // FIX: Update stream metadata and resolve
      this.updateStreamMetadata(streamId, {
        lastDetectionTime: performance.now(),
        pendingDetection: false
      });

      this.pendingRequests.delete(task.requestId);
      this.activeStreams.delete(streamId);
      this.decrementPendingOperations();
      
      task.resolve(result);
    } catch (error) {
      this.pendingRequests.delete(task.requestId);
      this.updateStreamMetadata(streamId, { pendingDetection: false });
      this.activeStreams.delete(streamId);
      this.decrementPendingOperations();
      throw error;
    }
  }

  /**
   * Convert FaceLandmarkerResult to legacy format for backward compatibility
   */
  private convertToLegacyFormat(result: FaceLandmarkerResult): any {
    return {
      multiFaceLandmarks: result.faceLandmarks || [],
      faceLandmarks: result.faceLandmarks?.[0] || null,
      faceBlendshapes: result.faceBlendshapes || [],
      facialTransformationMatrixes: result.facialTransformationMatrixes || []
    };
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
   * Get the initialized FaceMesh wrapper instance (backward compatible)
   */
  getInstance(): FaceMeshWrapper | null {
    return this.faceMesh;
  }

  /**
   * Get the underlying FaceLandmarker instance (new API) - only available in main thread mode
   */
  getFaceLandmarker(): FaceLandmarker | null {
    return this.useWorker ? null : this.faceLandmarker;
  }

  /**
   * Get DrawingUtils for drawing landmarks (new API)
   */
  get drawingUtils(): typeof DrawingUtils {
    return DrawingUtils;
  }

  /**
   * FIX: Direct detection method using new API with queue support
   */
  async detect(
    image: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement | ImageBitmap | OffscreenCanvas,
    timestampMs?: number,
    streamId?: string
  ): Promise<FaceLandmarkerResult | null> {
    if (!this.isFullyReady) {
      throw new Error('FaceLandmarker not ready. Call initialize() first.');
    }

    // FIX: Convert ImageBitmap/OffscreenCanvas to HTML element for queue system
    if (image instanceof ImageBitmap || image instanceof OffscreenCanvas) {
      throw new Error('ImageBitmap/OffscreenCanvas not directly supported in detect(), use send() instead');
    }

    return this.queueDetection(image, streamId);
  }

  /**
   * Check if MediaPipe is initialized
   */
  isInitialized(): boolean {
    return this.faceMesh !== null && (this.workerReady || this.faceLandmarker !== null);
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
   * FIX: Check if using WebWorker
   */
  isUsingWorker(): boolean {
    return this.useWorker && this.workerReady;
  }

  /**
   * FIX: Increment pending operations counter
   */
  incrementPendingOperations(): void {
    if (!this.isCleaningUp) {
      this.pendingOperations++;
      
      if (this.pendingOperations >= MEDIAPIPE_CONFIG.PERFORMANCE.PENDING_OPS_WARN_THRESHOLD) {
        console.warn(
          `MediaPipe: ${this.pendingOperations} pending operations (threshold: ${MEDIAPIPE_CONFIG.PERFORMANCE.PENDING_OPS_WARN_THRESHOLD}). ` +
          `This may indicate a memory leak or stuck operations.`
        );
      }
    }
  }

  /**
   * FIX: Decrement pending operations counter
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
   * FIX: Cleanup MediaPipe resources with proper queue draining and worker termination
   */
  async cleanup(): Promise<void> {
    if (this.cleanupPromise) {
      return this.cleanupPromise;
    }

    this.cleanupPromise = this.performCleanup();
    return this.cleanupPromise;
  }

  private async performCleanup(): Promise<void> {
    this.isCleaningUp = true;
    this.isSchedulerRunning = false;

    // FIX: Reject all pending queue tasks
    const pendingTasks = [...this.detectionQueue];
    this.detectionQueue = [];
    for (const task of pendingTasks) {
      if (task.imageBitmap) {
        task.imageBitmap.close();
      }
      task.reject(new Error('MediaPipe cleanup: operation cancelled'));
    }

    // FIX: Reject all pending worker requests
    for (const task of this.pendingRequests.values()) {
      if (task.imageBitmap) {
        task.imageBitmap.close();
      }
      task.reject(new Error('MediaPipe cleanup: operation cancelled'));
    }
    this.pendingRequests.clear();

    // FIX: Wait for pending operations
    const maxWaitTime = MEDIAPIPE_CONFIG.PERFORMANCE.CLEANUP_TIMEOUT_MS;
    const startTime = Date.now();
    
    while (this.pendingOperations > 0 && (Date.now() - startTime) < maxWaitTime) {
      await this.delay(50);
    }

    if (this.pendingOperations > 0) {
      console.warn(
        `MediaPipe cleanup: ${this.pendingOperations} operations still pending after ${maxWaitTime}ms timeout. ` +
        `Active streams: ${Array.from(this.activeStreams).join(', ')}`
      );
    }

    // FIX: Cleanup WebWorker
    if (this.worker) {
      try {
        this.worker.postMessage({ type: 'cleanup' });
        // Give worker time to cleanup before terminating
        await this.delay(100);
      } catch (err) {
        console.warn('Error sending cleanup to worker:', err);
      }
      
      this.worker.terminate();
      this.worker = null;
      this.workerReady = false;
      this.useWorker = false;
    }

    // FIX: Cleanup main thread FaceLandmarker
    if (this.faceLandmarker) {
      try {
        if (typeof (this.faceLandmarker as any).close === 'function') {
          (this.faceLandmarker as any).close();
        }
      } catch (err) {
        console.warn('Error closing FaceLandmarker:', err);
      }
      this.faceLandmarker = null;
    }

    // FIX: Reset all state
    this.faceMesh = null;
    this.resultsCallback = null;
    this.visionResolver = null;
    this.isLoading = false;
    this.loadingPromise = null;
    this.retryCount = 0;
    this.pendingOperations = 0;
    this.isCleaningUp = false;
    this.cleanupPromise = null;
    this.isFullyReady = false;
    this.activeStreams.clear();
    this.streamMetadata.clear();

    if (this.schedulerHandle !== null) {
      cancelAnimationFrame(this.schedulerHandle);
      this.schedulerHandle = null;
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
