import { Injectable, NgZone } from '@angular/core';
import { BehaviorSubject, Observable, Subject } from 'rxjs';

export interface FaceDetectionResult {
  faceDetected: boolean;
  gazeDirection: { x: number; y: number };
  confidence: number;
  faceCenter?: { x: number; y: number };
}

@Injectable({
  providedIn: 'root'
})
export class FaceDetectionWorkerService {
  private worker: Worker | null = null;
  private isInitialized = false;
  private workerReady = new BehaviorSubject<boolean>(false);
  private detectionResults = new Subject<FaceDetectionResult>();
  
  public workerReady$ = this.workerReady.asObservable();
  public detectionResults$ = this.detectionResults.asObservable();

  constructor(private ngZone: NgZone) {}

  async initialize(): Promise<void> {
    if (this.isInitialized && this.worker) {
      return;
    }

    if (typeof Worker === 'undefined') {
      console.warn('Web Workers not supported, falling back to main thread');
      this.workerReady.next(false);
      return;
    }

    try {
      // Create worker with proper Angular handling
      // Use relative path from service location
      const workerUrl = new URL('../../core/workers/face-detection.worker', import.meta.url);
      console.log('Initializing face detection worker from:', workerUrl.href);
      
      this.worker = new Worker(workerUrl, { type: 'module' });

      this.worker.onmessage = (e: MessageEvent) => {
        this.ngZone.run(() => {
          if (e.data.type === 'result') {
            this.detectionResults.next({
              faceDetected: e.data.faceDetected,
              gazeDirection: e.data.gazeDirection || { x: 0, y: 0 },
              confidence: e.data.confidence || 0.5,
              faceCenter: e.data.faceCenter
            });
          } else if (e.data.type === 'error') {
            console.error('Face detection worker error:', e.data.error);
            this.detectionResults.next({
              faceDetected: false,
              gazeDirection: { x: 0, y: 0 },
              confidence: 0
            });
          }
        });
      };

      this.worker.onerror = (error) => {
        console.error('Face detection worker initialization error:', error);
        this.ngZone.run(() => {
          this.detectionResults.next({
            faceDetected: false,
            gazeDirection: { x: 0, y: 0 },
            confidence: 0
          });
        });
      };

      // Test worker with a simple message
      this.worker.postMessage({ type: 'configure' });

      this.isInitialized = true;
      this.workerReady.next(true);
      console.log('Face detection worker initialized successfully');
    } catch (error) {
      console.error('Failed to initialize face detection worker:', error);
      this.workerReady.next(false);
      this.isInitialized = false;
    }
  }

  async detectFace(imageData: ImageData): Promise<void> {
    if (!this.worker || !this.isInitialized) {
      await this.initialize();
    }

    if (this.worker && this.isInitialized) {
      // Transfer imageData efficiently (avoid copying)
      try {
        this.worker.postMessage({
          type: 'detect',
          imageData: imageData,
          width: imageData.width,
          height: imageData.height
        }, [imageData.data.buffer]); // Transfer ownership for zero-copy
      } catch (error) {
        // If transfer fails, try without transfer
        this.worker.postMessage({
          type: 'detect',
          imageData: imageData,
          width: imageData.width,
          height: imageData.height
        });
      }
    }
  }

  terminate(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
      this.isInitialized = false;
      this.workerReady.next(false);
    }
  }

  isReady(): boolean {
    return this.isInitialized && this.worker !== null;
  }
}

