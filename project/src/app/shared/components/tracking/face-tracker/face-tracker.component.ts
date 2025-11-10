import {
  Component,
  OnInit,
  OnDestroy,
  Input,
  Output,
  EventEmitter,
  NgZone,
  Inject,
  PLATFORM_ID
} from '@angular/core';
import { BehaviorSubject, Observable, Subscription } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';
import {
  FaceTrackingConfig,
  FaceTrackingData,
  FaceTrackingViolation,
  FaceViolationType,
  DEFAULT_FACE_TRACKING_CONFIG
} from '../tracking.types';
import { MediaPipeService } from '../../../services/mediapipe.service';
import { FaceDetectionWorkerService, FaceDetectionResult } from '../../../services/face-detection-worker.service';

@Component({
  selector: 'hb-face-tracker',
  template: `
    <div class="face-tracker-container" [style.display]="'none'">
      <canvas #trackingCanvas></canvas>
    </div>
  `,
  styles: [`
    .face-tracker-container {
      position: absolute;
      pointer-events: none;
      opacity: 0;
    }
  `]
})
export class FaceTrackerComponent implements OnInit, OnDestroy {
  
  @Input() config: FaceTrackingConfig = DEFAULT_FACE_TRACKING_CONFIG;
  @Input() videoElement: HTMLVideoElement | null = null;
  @Input() enabled: boolean = true;
  @Input() preloadedMediaPipe: any = null;
  
  @Output() trackingData = new EventEmitter<FaceTrackingData>();
  @Output() violation = new EventEmitter<FaceTrackingViolation>();
  @Output() warning = new EventEmitter<string>();
  @Output() statusChange = new EventEmitter<'starting' | 'active' | 'stopped' | 'error'>();
  
  private isTrackingSubject = new BehaviorSubject<boolean>(false);
  public isTracking$ = this.isTrackingSubject.asObservable();
  
  private trackingDataSubject = new BehaviorSubject<FaceTrackingData | null>(null);
  public trackingData$ = this.trackingDataSubject.asObservable();
  
  private faceMesh: any = null;
  private canvasElement: HTMLCanvasElement | null = null;
  private canvasContext: CanvasRenderingContext2D | null = null;
  private animationFrameId: number | null = null;
  private subscriptions: Subscription[] = [];
  
  private frameCount = 0;
  private lastProcessTime = 0;
  private processingInterval: number;
  
  private consecutiveNoFaceFrames = 0;
  private consecutiveLookingAwayFrames = 0;
  private consecutiveMultipleFacesFrames = 0;
  private lastViolationTime = 0;
  private noFaceStartTime = 0;
  private lookingAwayStartTime = 0;
  
  private consecutiveGazeUpFrames = 0;
  private consecutiveGazeDownFrames = 0;
  private consecutiveGazeLeftFrames = 0;
  private consecutiveGazeRightFrames = 0;
  
  constructor(
    private mediaPipeService: MediaPipeService,
    private faceDetectionWorker: FaceDetectionWorkerService,
    private ngZone: NgZone,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.processingInterval = DEFAULT_FACE_TRACKING_CONFIG.faceDetectionInterval;
  }
  
  async ngOnInit(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    
    if (this.config.enabled && this.enabled && this.videoElement) {
      await this.startTracking();
    }
  }
  
  ngOnDestroy(): void {
    this.stopTracking();
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }
  
  public async startTracking(customVideoElement?: HTMLVideoElement): Promise<void> {
    if (this.isTrackingSubject.value) {
      return;
    }
    
    if (customVideoElement) {
      this.videoElement = customVideoElement;
    }
    
    if (!this.videoElement) {
      this.emitWarning('No video element provided');
      this.statusChange.emit('error');
      return;
    }
    
    try {
      this.statusChange.emit('starting');
      
      if (this.preloadedMediaPipe) {
        this.faceMesh = this.preloadedMediaPipe;
      } else {
        await this.initializeMediaPipe();
      }
      
      this.createProcessingCanvas();
      this.startProcessingLoop();
      
      this.isTrackingSubject.next(true);
      this.statusChange.emit('active');
      
    } catch (error) {
      this.emitWarning('Failed to start face tracking');
      this.statusChange.emit('error');
    }
  }
  
  public stopTracking(): void {
    if (!this.isTrackingSubject.value) {
      return;
    }
    
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    
    this.isTrackingSubject.next(false);
    this.statusChange.emit('stopped');
  }
  
  public updateConfig(newConfig: Partial<FaceTrackingConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.processingInterval = this.config.faceDetectionInterval;
  }
  
  public isTracking(): boolean {
    return this.isTrackingSubject.value;
  }
  
  public getLatestData(): FaceTrackingData | null {
    return this.trackingDataSubject.value;
  }
  
  private async initializeMediaPipe(): Promise<void> {
    try {
      this.faceMesh = await this.mediaPipeService.initializeFaceMesh({
        maxNumFaces: 3,
        refineLandmarks: true,
        minDetectionConfidence: this.config.confidenceThreshold,
        minTrackingConfidence: this.config.confidenceThreshold
      });
    } catch (error) {
      throw new Error('Failed to initialize MediaPipe');
    }
  }
  
  private createProcessingCanvas(): void {
    if (!this.videoElement) return;
    
    this.canvasElement = document.createElement('canvas');
    this.canvasElement.width = this.videoElement.videoWidth || 640;
    this.canvasElement.height = this.videoElement.videoHeight || 480;
    this.canvasContext = this.canvasElement.getContext('2d', { willReadFrequently: true });
  }
  
  private startProcessingLoop(): void {
    const processFrame = async () => {
      if (!this.isTrackingSubject.value || !this.videoElement) {
        return;
      }
      
      const now = performance.now();
      
      if (this.frameCount % this.config.skipFrames === 0) {
        const timeSinceLastProcess = now - this.lastProcessTime;
        
        if (timeSinceLastProcess >= this.processingInterval) {
          await this.processFrame();
          this.lastProcessTime = now;
        }
      }
      
      this.frameCount++;
      this.animationFrameId = requestAnimationFrame(processFrame);
    };
    
    this.ngZone.runOutsideAngular(() => {
      this.animationFrameId = requestAnimationFrame(processFrame);
    });
  }
  
  private async processFrame(): Promise<void> {
    if (!this.videoElement || !this.faceMesh) {
      return;
    }
    
    try {
      const result = await this.faceDetectionWorker.detectFaces(
        this.videoElement,
        this.faceMesh
      );
      
      this.handleDetectionResult(result);
      
    } catch (error) {
    }
  }
  
  private handleDetectionResult(result: FaceDetectionResult): void {
    const trackingData: FaceTrackingData = {
      faceDetected: result.faceDetected,
      multipleFaces: result.multipleFaces,
      faceCount: result.faceCount,
      isLookingAtScreen: result.isLookingAtScreen,
      gazeDirection: result.gazeDirection,
      eyesOpen: result.eyesOpen,
      confidence: result.confidence,
      gazeDeviation: result.gazeDeviation,
      headPose: result.headPose,
      gazeDirectionViolation: result.gazeDirectionViolation,
      consecutiveGazeDirectionFrames: 0,
      attentionScore: this.calculateAttentionScore(result),
      timestamp: new Date()
    };
    
    this.trackingData.emit(trackingData);
    this.trackingDataSubject.next(trackingData);
    
    this.checkViolations(trackingData);
  }
  
  private calculateAttentionScore(result: FaceDetectionResult): number {
    let score = 100;
    
    if (!result.faceDetected) {
      score -= 50;
    }
    
    if (!result.isLookingAtScreen) {
      score -= 30;
    }
    
    if (result.multipleFaces) {
      score -= 20;
    }
    
    if (!result.eyesOpen) {
      score -= 15;
    }
    
    if (result.gazeDeviation) {
      const deviationPenalty = Math.min(25, result.gazeDeviation / 2);
      score -= deviationPenalty;
    }
    
    return Math.max(0, Math.min(100, score));
  }
  
  private checkViolations(data: FaceTrackingData): void {
    const now = Date.now();
    
    if (!data.faceDetected) {
      this.consecutiveNoFaceFrames++;
      if (this.noFaceStartTime === 0) {
        this.noFaceStartTime = now;
      }
      
      const noFaceDuration = now - this.noFaceStartTime;
      if (noFaceDuration >= this.config.noFaceDurationThreshold) {
        this.emitViolation('NO_FACE', 'medium', data);
        this.noFaceStartTime = now;
      }
    } else {
      this.consecutiveNoFaceFrames = 0;
      this.noFaceStartTime = 0;
    }
    
    if (data.multipleFaces) {
      this.consecutiveMultipleFacesFrames++;
      if (this.consecutiveMultipleFacesFrames >= this.config.consecutiveFramesForViolation) {
        this.emitViolation('MULTIPLE_FACES', 'high', data);
        this.consecutiveMultipleFacesFrames = 0;
      }
    } else {
      this.consecutiveMultipleFacesFrames = 0;
    }
    
    if (data.faceDetected && !data.isLookingAtScreen) {
      this.consecutiveLookingAwayFrames++;
      if (this.lookingAwayStartTime === 0) {
        this.lookingAwayStartTime = now;
      }
      
      const lookingAwayDuration = now - this.lookingAwayStartTime;
      if (lookingAwayDuration >= this.config.lookingAwayDurationThreshold) {
        if (data.gazeDirectionViolation && data.gazeDirectionViolation !== 'none') {
          const violationType = `LOOKING_${data.gazeDirectionViolation.toUpperCase()}` as FaceViolationType;
          this.emitViolation(violationType, 'medium', data);
        } else {
          this.emitViolation('LOOKING_AWAY', 'medium', data);
        }
        this.lookingAwayStartTime = now;
      }
    } else {
      this.consecutiveLookingAwayFrames = 0;
      this.lookingAwayStartTime = 0;
    }
  }
  
  private emitViolation(
    type: FaceViolationType,
    severity: 'low' | 'medium' | 'high' | 'critical',
    data: FaceTrackingData
  ): void {
    const now = Date.now();
    
    const cooldown = 3000;
    if (now - this.lastViolationTime < cooldown) {
      return;
    }
    
    const violationEvent: FaceTrackingViolation = {
      type,
      timestamp: new Date(),
      severity,
      confidenceScore: data.confidence,
      eyePosition: data.gazeDirection,
      gazeDeviation: data.gazeDeviation,
      headPose: data.headPose,
      focusScore: data.attentionScore,
      description: this.getViolationDescription(type)
    };
    
    this.violation.emit(violationEvent);
    
    if (this.config.customViolationHandler) {
      this.config.customViolationHandler(violationEvent);
    }
    
    this.lastViolationTime = now;
  }
  
  private getViolationDescription(type: FaceViolationType): string {
    const descriptions: Record<FaceViolationType, string> = {
      'NO_FACE': 'Face not detected in frame',
      'MULTIPLE_FACES': 'Multiple faces detected',
      'LOOKING_AWAY': 'User looking away from screen',
      'LOOKING_UP': 'User looking up',
      'LOOKING_DOWN': 'User looking down',
      'LOOKING_LEFT': 'User looking left',
      'LOOKING_RIGHT': 'User looking right',
      'EYES_CLOSED': 'Eyes closed detected',
      'FACE_OBSCURED': 'Face partially obscured'
    };
    
    return descriptions[type] || 'Unknown violation';
  }
  
  private emitWarning(message: string): void {
    this.warning.emit(message);
  }
}
