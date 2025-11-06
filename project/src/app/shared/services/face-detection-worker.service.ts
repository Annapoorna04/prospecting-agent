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
      // ALWAYS use inline worker for now to avoid MIME type issues in dev/production
      // The module worker approach causes issues with Angular's dev server
      console.log('Initializing face detection worker using inline fallback (avoids MIME type issues)');
      const workerCode = this.getInlineWorkerCode();
      const blob = new Blob([workerCode], { type: 'application/javascript' });
      const blobUrl = URL.createObjectURL(blob);
      this.worker = new Worker(blobUrl); // Standard worker, not module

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

  /**
   * Generate inline worker code as fallback for production builds
   * This ensures the worker works even when import.meta.url is not available
   */
  private getInlineWorkerCode(): string {
    return `
      function isSkinTone(r, g, b) {
        return (
          r > 60 && g > 30 && b > 15 &&
          r > g && r > b &&
          Math.abs(r - g) > 8 &&
          Math.abs(r - b) > 8 &&
          r < 250 && g < 250 && b < 250 &&
          (r + g + b) > 100 && (r + g + b) < 700 &&
          r / (r + g + b) > 0.35 &&
          g / (r + g + b) > 0.25 &&
          b / (r + g + b) < 0.4
        );
      }

      function detectSkinTone(data, width, height) {
        let skinPixels = 0;
        let totalX = 0;
        let totalY = 0;
        const totalPixels = width * height;
        const sampleSize = 8;
        
        for (let i = 0; i < data.length; i += (sampleSize * 4)) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          
          if (isSkinTone(r, g, b)) {
            const pixelIndex = i / 4;
            const x = pixelIndex % width;
            const y = Math.floor(pixelIndex / width);
            
            skinPixels++;
            totalX += x;
            totalY += y;
          }
        }
        
        const skinRatio = (skinPixels * sampleSize * sampleSize) / totalPixels;
        
        return {
          detected: skinRatio > 0.05,
          faceCenter: skinPixels > 0 ? {
            x: totalX / skinPixels,
            y: totalY / skinPixels
          } : { x: width / 2, y: height / 2 },
          skinRatio
        };
      }

      function detectGazeDirection(data, width, height, faceCenter) {
        const centerX = width / 2;
        const centerY = height / 2;
        
        const gazeX = (faceCenter.x - centerX) / centerX;
        const gazeY = (faceCenter.y - centerY) / centerY;
        
        return { x: gazeX, y: gazeY };
      }

      self.onmessage = function(e) {
        const { type, imageData, width, height } = e.data;
        
        if (type === 'configure') {
          return;
        }
        
        if (type === 'detect' && imageData && width && height) {
          try {
            const detection = detectSkinTone(imageData.data, width, height);
            
            const result = {
              type: 'result',
              faceDetected: detection.detected,
              confidence: Math.min(1.0, detection.skinRatio * 2),
              faceCenter: detection.faceCenter,
              gazeDirection: detection.detected 
                ? detectGazeDirection(imageData.data, width, height, detection.faceCenter)
                : { x: 0, y: 0 }
            };
            
            self.postMessage(result);
          } catch (error) {
            self.postMessage({
              type: 'error',
              faceDetected: false,
              error: error.message || String(error)
            });
          }
        }
      };
    `;
  }
}

