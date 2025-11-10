import {
  Component,
  OnInit,
  OnDestroy,
  Input,
  Output,
  EventEmitter,
  ViewChild,
  Inject,
  PLATFORM_ID
} from '@angular/core';
import { BehaviorSubject, Observable, Subscription } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';
import { BotViolationTrackingService, EyeTrackingViolation } from '../../../../shared/services/bot-violationtracking.service';
import { MediaPipeService } from '../../../../shared/services/mediapipe.service';
import { FaceDetectionWorkerService } from '../../../../shared/services/face-detection-worker.service';
import { FaceTrackerComponent } from '../../../../shared/components/tracking/face-tracker/face-tracker.component';
import {
  FaceTrackingConfig,
  FaceTrackingData,
  FaceTrackingViolation,
  FaceViolationType,
  DEFAULT_FACE_TRACKING_CONFIG
} from '../../../../shared/components/tracking/tracking.types';

@Component({
  selector: 'hb-eyetracking',
  template: `
    <hb-face-tracker
      #faceTracker
      [config]="faceTrackingConfig"
      [videoElement]="currentVideoElement"
      [enabled]="isEnabled"
      [preloadedMediaPipe]="preloadedMediaPipe"
      (trackingData)="onTrackingData($event)"
      (violation)="onViolation($event)"
      (warning)="onWarning($event)"
      (statusChange)="onStatusChange($event)">
    </hb-face-tracker>
  `,
  styles: []
})
export class EyetrackingAdapterComponent implements OnInit, OnDestroy {
  
  @ViewChild('faceTracker') faceTrackerComponent!: FaceTrackerComponent;
  
  @Input() userID: string = '';
  @Input() candidateId: string = '';
  @Input() interviewScheduleID: string = '';
  @Input() sessionId: string = '';
  @Input() isEnabled: boolean = false;
  @Input() examDurationMinutes: number = 30;
  @Input() preloadedMediaPipe: any = null;
  
  @Output() violationDetected = new EventEmitter<any>();
  @Output() warningTriggered = new EventEmitter<string>();
  
  public isTracking = new BehaviorSubject<boolean>(false);
  public isTracking$ = this.isTracking.asObservable();
  
  public eyeTrackingData = new BehaviorSubject<any>(null);
  public eyeTrackingData$ = this.eyeTrackingData.asObservable();
  
  private subscriptions: Subscription[] = [];
  private currentVideoElement: HTMLVideoElement | null = null;
  private sessionInitialized = false;
  
  public faceTrackingConfig: FaceTrackingConfig = {
    ...DEFAULT_FACE_TRACKING_CONFIG,
    enabled: false
  };
  
  constructor(
    private botViolationTrackingService: BotViolationTrackingService,
    private mediaPipeService: MediaPipeService,
    private faceDetectionWorker: FaceDetectionWorkerService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}
  
  async ngOnInit(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    
    if (this.candidateId && this.sessionId && this.interviewScheduleID) {
      this.initializeSession();
    }
    
    this.faceTrackingConfig = {
      ...this.faceTrackingConfig,
      enabled: this.isEnabled
    };
  }
  
  ngOnDestroy(): void {
    if (this.faceTrackerComponent) {
      this.faceTrackerComponent.stopTracking();
    }
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }
  
  public async startTracking(videoElement: HTMLVideoElement): Promise<void> {
    this.currentVideoElement = videoElement;
    
    if (this.faceTrackerComponent) {
      await this.faceTrackerComponent.startTracking(videoElement);
    }
  }
  
  public async startTrackingWithRetry(videoElement: HTMLVideoElement, maxRetries: number = 3): Promise<void> {
    let attempts = 0;
    
    while (attempts < maxRetries) {
      try {
        await this.startTracking(videoElement);
        return;
      } catch (error) {
        attempts++;
        if (attempts >= maxRetries) {
          throw error;
        }
        await new Promise(resolve => setTimeout(resolve, 1000 * attempts));
      }
    }
  }
  
  public stopTracking(): void {
    if (this.faceTrackerComponent) {
      this.faceTrackerComponent.stopTracking();
    }
  }
  
  public setPreloadedMediaPipe(mediaPipe: any): void {
    this.preloadedMediaPipe = mediaPipe;
  }
  
  public async forceInitializeMediaPipe(): Promise<void> {
  }
  
  public checkMediaPipeDetection(): void {
  }
  
  public checkMediaPipeProcessing(): void {
  }
  
  public async testMediaPipeDetection(): Promise<void> {
  }
  
  public async forceStartMediaPipeProcessing(): Promise<void> {
  }
  
  private initializeSession(): void {
    if (this.sessionInitialized) return;
    
    this.botViolationTrackingService.initializeSession(
      Number(this.interviewScheduleID),
      Number(this.userID || this.candidateId),
      Number(this.candidateId),
      Number(this.sessionId)
    );
    
    this.sessionInitialized = true;
  }
  
  public onTrackingData(data: FaceTrackingData): void {
    const adaptedData = {
      isLookingAtScreen: data.isLookingAtScreen,
      gazeDirection: data.gazeDirection,
      faceDetected: data.faceDetected,
      multipleFaces: data.multipleFaces,
      eyesOpen: data.eyesOpen,
      confidence: data.confidence,
      gazeDeviation: data.gazeDeviation,
      headPose: data.headPose,
      gazeDirectionViolation: data.gazeDirectionViolation,
      consecutiveGazeDirectionFrames: data.consecutiveGazeDirectionFrames,
      attentionScore: data.attentionScore,
      timestamp: data.timestamp
    };
    
    this.eyeTrackingData.next(adaptedData);
  }
  
  public onViolation(violation: FaceTrackingViolation): void {
    if (this.sessionInitialized) {
      const backendViolation: EyeTrackingViolation = {
        violationType: violation.type,
        timestamp: violation.timestamp,
        severity: violation.severity,
        confidenceScore: violation.confidenceScore,
        eyePosition: violation.eyePosition,
        facePosition: violation.facePosition,
        eyeClosureRatio: violation.eyeClosureRatio,
        focusScore: violation.focusScore
      };
      
      this.botViolationTrackingService.recordEyeTrackingViolation(backendViolation).subscribe({
        next: (response: any) => {
        },
        error: (error: any) => {
        }
      });
    }
    
    const adaptedViolation = {
      type: violation.type,
      violationType: violation.type,
      timestamp: violation.timestamp,
      severity: violation.severity,
      violationDetails: violation.description,
      message: violation.description,
      confidence: violation.confidenceScore,
      eyePosition: violation.eyePosition,
      gazeDeviation: violation.gazeDeviation,
      headPose: violation.headPose
    };
    
    this.violationDetected.emit(adaptedViolation);
  }
  
  public onWarning(message: string): void {
    this.warningTriggered.emit(message);
  }
  
  public onStatusChange(status: 'starting' | 'active' | 'stopped' | 'error'): void {
    this.isTracking.next(status === 'active');
  }
}
