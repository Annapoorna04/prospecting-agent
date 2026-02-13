/// <reference lib="webworker" />

import {
  FilesetResolver,
  FaceLandmarker,
  FaceLandmarkerResult
} from '@mediapipe/tasks-vision';

// FIX: Worker message types for MediaPipe operations
interface MediaPipeWorkerMessage {
  type: 'init' | 'detect' | 'detectForVideo' | 'cleanup' | 'configure';
  config?: MediaPipeInitConfig;
  imageData?: ImageBitmap | OffscreenCanvas;
  timestampMs?: number;
  requestId?: string; // For correlating requests with responses
}

interface MediaPipeInitConfig {
  modelAssetPath: string;
  wasmPath: string;
  wasmCdnPath?: string;
  maxNumFaces?: number;
  refineLandmarks?: boolean;
  minDetectionConfidence?: number;
  minTrackingConfidence?: number;
  runningMode?: 'IMAGE' | 'VIDEO';
}

interface MediaPipeWorkerResponse {
  type: 'ready' | 'result' | 'error' | 'initialized';
  requestId?: string;
  result?: FaceLandmarkerResult;
  error?: string;
}

// FIX: Worker state
let faceLandmarker: FaceLandmarker | null = null;
let visionResolver: Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>> | null = null;
let isInitialized = false;
let runningMode: 'IMAGE' | 'VIDEO' = 'VIDEO';

// FIX: Initialize FaceLandmarker in worker
async function initializeFaceLandmarker(config: MediaPipeInitConfig): Promise<void> {
  try {
    // FIX: Resolve WASM runtime - try local first, fallback to CDN
    try {
      visionResolver = await FilesetResolver.forVisionTasks(config.wasmPath);
      self.postMessage({ type: 'ready', requestId: config.requestId } as MediaPipeWorkerResponse);
    } catch (localError) {
      console.warn('Failed to load WASM from local assets, trying CDN:', localError);
      visionResolver = await FilesetResolver.forVisionTasks(
        config.wasmCdnPath || 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
      );
      self.postMessage({ type: 'ready', requestId: config.requestId } as MediaPipeWorkerResponse);
    }

    runningMode = config.runningMode || 'VIDEO';

    // FIX: Create FaceLandmarker instance
    faceLandmarker = await FaceLandmarker.createFromOptions(visionResolver, {
      baseOptions: {
        modelAssetPath: config.modelAssetPath,
        delegate: 'GPU' // Use GPU if available, falls back to CPU
      },
      runningMode: runningMode,
      numFaces: config.maxNumFaces ?? 1,
      outputFaceBlendshapes: config.refineLandmarks ?? true,
      outputFacialTransformationMatrixes: false,
      minFaceDetectionConfidence: config.minDetectionConfidence ?? 0.5,
      minFacePresenceConfidence: config.minDetectionConfidence ?? 0.5,
      minTrackingConfidence: config.minTrackingConfidence ?? 0.5
    });

    isInitialized = true;
    
    const response: MediaPipeWorkerResponse = {
      type: 'initialized',
      requestId: config.requestId
    };
    self.postMessage(response);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    const response: MediaPipeWorkerResponse = {
      type: 'error',
      requestId: config.requestId,
      error: `MediaPipe initialization failed: ${errorMessage}`
    };
    self.postMessage(response);
    throw error;
  }
}

// FIX: Perform detection in worker
async function performDetection(
  imageData: ImageBitmap | OffscreenCanvas,
  timestampMs?: number,
  requestId?: string
): Promise<void> {
  if (!faceLandmarker || !isInitialized) {
    const response: MediaPipeWorkerResponse = {
      type: 'error',
      requestId,
      error: 'FaceLandmarker not initialized'
    };
    self.postMessage(response);
    return;
  }

  try {
    let result: FaceLandmarkerResult | null = null;

    if (runningMode === 'IMAGE') {
      result = await faceLandmarker.detect(imageData as any);
    } else {
      // FIX: VIDEO mode - use provided timestamp or current time
      const timestamp = timestampMs ?? performance.now();
      result = await faceLandmarker.detectForVideo(imageData as any, timestamp);
    }

    // FIX: Transfer result back to main thread
    // Note: FaceLandmarkerResult is serializable JSON, so we can transfer it directly
    const response: MediaPipeWorkerResponse = {
      type: 'result',
      requestId,
      result: result as any // FaceLandmarkerResult is serializable
    };
    
    self.postMessage(response);
    
    // FIX: Cleanup ImageBitmap after use to prevent memory leaks
    if (imageData instanceof ImageBitmap) {
      imageData.close();
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    const response: MediaPipeWorkerResponse = {
      type: 'error',
      requestId,
      error: `Detection failed: ${errorMessage}`
    };
    self.postMessage(response);
    
    // FIX: Cleanup ImageBitmap on error too
    if (imageData instanceof ImageBitmap) {
      imageData.close();
    }
  }
}

// FIX: Cleanup worker resources
function cleanup(): void {
  if (faceLandmarker) {
    try {
      // FIX: FaceLandmarker may have close() method
      if (typeof (faceLandmarker as any).close === 'function') {
        (faceLandmarker as any).close();
      }
    } catch (err) {
      console.warn('Error closing FaceLandmarker in worker:', err);
    }
    faceLandmarker = null;
  }
  
  visionResolver = null;
  isInitialized = false;
  
  self.postMessage({ type: 'ready' } as MediaPipeWorkerResponse);
}

// FIX: Worker message handler
self.onmessage = async function(e: MessageEvent<MediaPipeWorkerMessage>) {
  const { type, config, imageData, timestampMs, requestId } = e.data;

  try {
    switch (type) {
      case 'init':
        if (config) {
          await initializeFaceLandmarker(config);
        }
        break;

      case 'detect':
      case 'detectForVideo':
        if (imageData) {
          await performDetection(imageData, timestampMs, requestId);
        } else {
          self.postMessage({
            type: 'error',
            requestId,
            error: 'No image data provided'
          } as MediaPipeWorkerResponse);
        }
        break;

      case 'cleanup':
        cleanup();
        break;

      case 'configure':
        // FIX: Handle configuration updates if needed
        self.postMessage({ type: 'ready', requestId } as MediaPipeWorkerResponse);
        break;

      default:
        self.postMessage({
          type: 'error',
          requestId,
          error: `Unknown message type: ${type}`
        } as MediaPipeWorkerResponse);
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    self.postMessage({
      type: 'error',
      requestId,
      error: `Worker error: ${errorMessage}`
    } as MediaPipeWorkerResponse);
  }
};

// FIX: Handle worker errors
self.onerror = function(error: ErrorEvent) {
  self.postMessage({
    type: 'error',
    error: `Worker error: ${error.message}`
  } as MediaPipeWorkerResponse);
};
