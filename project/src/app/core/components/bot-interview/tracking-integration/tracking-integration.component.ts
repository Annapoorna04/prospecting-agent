import { Component, OnInit, OnDestroy, Input, Output, EventEmitter, ViewChild, AfterViewInit, OnChanges, SimpleChanges } from '@angular/core';
import { BehaviorSubject, Observable, Subscription } from 'rxjs';
import { BotViolationTrackingService } from '../../../../shared/services/bot-violationtracking.service';
import { AdaptivePerformanceService } from '../../../../shared/services/adaptive-performance.service';
import { PerformanceProfile } from '../../../config/performance.config';
import {
  PerformanceMonitor,
  FrameSkipper,
  MemoryManager,
  BatchProcessor,
  CircularBuffer
} from '../../../../shared/helpers/tracking-optimizer.helper';

export interface ProctoringSystemStatus {
  isEnabled: boolean;
  isSessionActive: boolean;
  eyeTracking: boolean;
  voiceTracking: boolean;
  keyboardTracking: boolean;
  totalViolations: number;
  violationsByType: Map<string, number>;
}

export interface ProctoringViolationEvent {
  trackingSystem: 'eye' | 'voice' | 'keyboard';
  violationType: string;
  violationDescription: string;
  severityLevel: 'low' | 'medium' | 'high' | 'critical';
  detectedAt: Date;
  violationData: any;
  type?: string; // Add type field for bot-interview component compatibility
}

@Component({
  selector: 'hb-tracking-integration',
  templateUrl: './tracking-integration.component.html',
  styleUrls: ['./tracking-integration.component.scss']
})
export class ProctoringIntegrationComponent implements OnInit, OnDestroy, AfterViewInit, OnChanges {
  @Input() userID: string = '';
  @Input() candidateId: string = '';
  @Input() interviewScheduleID: string = '';
  @Input() sessionId: string = '';
  @Input() isFacialTracking: boolean = false;
  @Input() examDurationMinutes: number = 30;
  @Input() preloadedMediaPipe: any = null;
  @Input() allowKeyboardGlance: boolean = false;
  
  @Output() violationDetected = new EventEmitter<ProctoringViolationEvent>();
  @Output() warningTriggered = new EventEmitter<string>();
  @Output() trackingStatusChanged = new EventEmitter<ProctoringSystemStatus>();
  
  @ViewChild('eyeTracking') eyeTrackingComponent!: any;
  @ViewChild('voiceTracking') voiceTrackingComponent!: any;
  @ViewChild('keyboardTracking') keyboardTrackingComponent!: any;

  private trackingStatus = new BehaviorSubject<ProctoringSystemStatus>({
    isEnabled: false,
    isSessionActive: false,
    eyeTracking: false,
    voiceTracking: false,
    keyboardTracking: false,
    totalViolations: 0,
    violationsByType: new Map()
  });

  public trackingStatus$ = this.trackingStatus.asObservable();

  public showWarning = false;
  public warningType: string = '';
  public currentWarning: string = '';

  private violations: ProctoringViolationEvent[] = [];
  private violationCounts = new Map<string, number>();

  private subscriptions = new Subscription();

  // Performance optimization tools
  private performanceMonitor = new PerformanceMonitor(60);
  private frameSkipper!: FrameSkipper;
  private memoryManager = new MemoryManager();
  private violationBatchProcessor!: BatchProcessor<ProctoringViolationEvent>;
  private violationHistory = new CircularBuffer<ProctoringViolationEvent>(100);
  
  // Current performance profile
  public currentProfile: PerformanceProfile | null = null;
  public showPerformanceStats = false; // Set to true during development/testing
  public recentKeyboardActivity = false;
  
  // Performance stats for display
  public performanceStats = {
    fps: 0,
    avgProcessing: 0,
    memory: 0,
    profile: 'MEDIUM'
  };
  
  // Tracking intervals (adjusted by performance profile)
  private processingInterval = 66; // Default to MEDIUM profile
  private violationCheckInterval = 1000;
  private statsUpdateHandle: any;
  private keyboardActivityTimeout: any;

  constructor(
    private botViolationTrackingService: BotViolationTrackingService,
    private adaptivePerf: AdaptivePerformanceService
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isFacialTracking'] && !changes['isFacialTracking'].firstChange) {
      const currentValue = changes['isFacialTracking'].currentValue;
      const previousValue = changes['isFacialTracking'].previousValue;
      
      if (this.eyeTrackingComponent && this.voiceTrackingComponent && this.keyboardTrackingComponent) {
        if (currentValue) {
          // Enable all tracking components
          this.enableTrackingComponents();
        } else {
          // Disable only eye and voice tracking, keep keyboard tracking
          this.disableAllTracking();
          // Ensure keyboard tracking remains active
          if (this.keyboardTrackingComponent) {
            this.keyboardTrackingComponent.isEnabled = true;
            this.keyboardTrackingComponent.activate();
          }
        }
      }
    }
  }

  ngOnInit(): void {
    // Initialize performance optimization first
    this.initializePerformanceOptimization();
    
    // Initialize session for all tracking (keyboard works even without facial tracking)
    if (this.candidateId && this.sessionId && this.interviewScheduleID) {
      this.botViolationTrackingService.initializeSession(
        Number(this.interviewScheduleID),
        Number(this.userID || this.candidateId),
        Number(this.candidateId),
        Number(this.sessionId)
      );
    }
    
    // Initialize full proctoring if facial tracking is enabled
    if (this.isFacialTracking && this.candidateId && this.sessionId) {
      this.initializeProctoringSystem();
    }
  }

  ngOnDestroy(): void {
    // Cleanup performance resources
    this.cleanupPerformanceResources();
    
    this.subscriptions.unsubscribe();
    this.terminateProctoringSession();
    if (this.botViolationTrackingService.isSessionActive()) {
      this.botViolationTrackingService.endSession('PANEL_CLOSED');
    }
    if (this.keyboardActivityTimeout) {
      clearTimeout(this.keyboardActivityTimeout);
      this.keyboardActivityTimeout = null;
    }
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      // Start tracking (keyboard tracking works even without facial tracking)
      if (this.candidateId && this.sessionId) {
        this.startAllTracking();
      }
    }, 100);
  }

  private initializeProctoringSystem(): void {
    if (!this.candidateId || !this.sessionId) {
      return;
    }

    const sessionRequest = {
      userID: this.userID,
      candidateId: this.candidateId,
      interviewScheduleID: this.interviewScheduleID,
      sessionId: this.sessionId,
      examDurationMinutes: this.examDurationMinutes,
      trackingConfiguration: {
        enableEyeTracking: true,
        enableVoiceTracking: true,
        enableKeyboardTracking: true
      }
    };

    this.updateTrackingStatus({ isEnabled: true, isSessionActive: true });
    this.startAllTracking();
  }

  public startTracking(): void {
    this.checkComponentInitialization();
    
    if (this.isFacialTracking && this.candidateId && this.sessionId) {
      this.enableTrackingComponents();
      
      if (this.eyeTrackingComponent && this.voiceTrackingComponent && this.keyboardTrackingComponent) {
        this.startAllTracking();
      } else {
        this.waitForComponentsAndStart();
      }
    } else {
      if (this.isFacialTracking) {
        this.attemptStartWithAvailableComponents();
      }
    }
  }

  private attemptStartWithAvailableComponents(): void {
    this.enableTrackingComponents();
    
    this.startEyeTracking();
    this.startVoiceTracking();
    this.startKeyboardTracking();
  }

  private startEyeTracking(): void {
    if (!this.eyeTrackingComponent) return;
    
    try {
      this.eyeTrackingComponent.isEnabled = true;
      const videoElement = this.findVideoElement();
        
        if (videoElement) {
          this.eyeTrackingComponent.startTrackingWithRetry(videoElement, 3);
        } else {
        setTimeout(() => this.attemptStartWithAvailableComponents(), 2000);
        }
      } catch (error) {
      // Error starting eye tracking
      }
    }
    
  private startVoiceTracking(): void {
    if (!this.voiceTrackingComponent) return;
    
      try {
        this.voiceTrackingComponent.isEnabled = true;
        this.voiceTrackingComponent.startVoiceDetection();
      } catch (error) {
      // Error starting voice tracking
      }
    }
    
  private startKeyboardTracking(): void {
    if (!this.keyboardTrackingComponent) return;
    
      try {
        this.keyboardTrackingComponent.isEnabled = true;
        this.keyboardTrackingComponent.activate();
      } catch (error) {
      // Error starting keyboard tracking
    }
  }

  private findVideoElement(): HTMLVideoElement | null {
    // Method 1: Try to find by ID
    let videoElement = document.querySelector('#videoElement') as HTMLVideoElement;
    if (videoElement) return videoElement;
    
    // Method 2: Find video with active stream
    const videos = document.querySelectorAll('video');
    for (let i = 0; i < videos.length; i++) {
      const video = videos[i] as HTMLVideoElement;
      if (video.srcObject && video.videoWidth > 0 && video.videoHeight > 0) {
        return video;
      }
    }
    
    // Method 3: Return first video element
    return document.querySelector('video') as HTMLVideoElement;
  }

  public manuallyStartIndividualComponents(): void {
    this.attemptStartWithAvailableComponents();
  }

  private waitForComponentsAndStart(): void {
    const maxAttempts = 10;
    let attempts = 0;
    
    const checkComponents = () => {
      attempts++;
      
      if (this.areAllComponentsAvailable()) {
        this.startAllTracking();
      } else if (attempts < maxAttempts) {
        setTimeout(checkComponents, 500);
      } else {
        this.attemptStartWithAvailableComponents();
      }
    };
    
    setTimeout(checkComponents, 500);
  }

  public forceStartTracking(): void {
    this.checkComponentInitialization();
    this.attemptStartWithAvailableComponents();
    
    setTimeout(() => {
      if (!this.eyeTrackingComponent || !this.voiceTrackingComponent || !this.keyboardTrackingComponent) {
        this.attemptStartWithAvailableComponents();
      }
    }, 2000);
    
    setTimeout(() => {
      this.manuallyStartIndividualComponents();
    }, 3000);
  }

  public stopTracking(): void {
    this.stopAllTracking();
  }

  public getComponentStatus(): any {
    return {
      eyeTracking: {
        component: this.eyeTrackingComponent,
        enabled: this.eyeTrackingComponent?.isEnabled,
        active: this.eyeTrackingComponent?.isTracking?.value,
        available: !!this.eyeTrackingComponent
      },
      voiceTracking: {
        component: this.voiceTrackingComponent,
        enabled: this.voiceTrackingComponent?.isEnabled,
        active: this.voiceTrackingComponent?.isDetecting?.value,
        available: !!this.voiceTrackingComponent
      },
      keyboardTracking: {
        component: this.keyboardTrackingComponent,
        enabled: this.keyboardTrackingComponent?.isEnabled,
        active: this.keyboardTrackingComponent?.isActive,
        available: !!this.keyboardTrackingComponent
      }
    };
  }

  public checkComponentInitialization(): void {
    const components = this.getTrackingComponents();
    components.forEach(({ name, component }) => {
      // Check component availability
    });
  }

  public checkTrackingComponentStatus(): void {
    this.checkComponentInitialization();
  }

  private getTrackingComponents() {
    return [
      { name: 'Eye', component: this.eyeTrackingComponent },
      { name: 'Voice', component: this.voiceTrackingComponent },
      { name: 'Keyboard', component: this.keyboardTrackingComponent }
    ];
  }

  private areAllComponentsAvailable(): boolean {
    return !!(this.eyeTrackingComponent && this.voiceTrackingComponent && this.keyboardTrackingComponent);
  }

  public checkTrackingComponentActivity(): void {
    

    if (this.eyeTrackingComponent) {
      const eyeTrackingData = this.eyeTrackingComponent.eyeTrackingData$;
      if (eyeTrackingData) {
        eyeTrackingData.subscribe((data: any) => {
          // console.log('Eye tracking data received:', data);
        });
      }
    }
    

    if (this.voiceTrackingComponent) {
      const voiceDetectionData = this.voiceTrackingComponent.voiceDetectionData$;
      if (voiceDetectionData) {
        voiceDetectionData.subscribe((data: any) => {
          // console.log('Voice detection data received:', data);
        });
      }
    }
    

    if (this.keyboardTrackingComponent) {
      const violations = this.keyboardTrackingComponent.violations$;
      if (violations) {
        violations.subscribe((data: any) => {
          // console.log('Keyboard violations data received:', data);
        });
      }
    }
  }

  public checkVideoElementStatus(): any {
    

    const videoElements = document.querySelectorAll('video');
    
    const videoStatus: any[] = [];
    for (let i = 0; i < videoElements.length; i++) {
      const video = videoElements[i];
      const status = {
        index: i,
        id: video.id,
        className: video.className,
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight,
        readyState: video.readyState,
        srcObject: !!video.srcObject,
        src: video.src
      };
      videoStatus.push(status);
      // console.log(`Video ${i}:`, status);
    }
    
    return videoStatus;
  }

  public async forceStartEyeTracking(): Promise<void> {
    
    if (!this.eyeTrackingComponent) {
      // console.warn('Eye tracking component not available');
      return;
    }
    
    try {

      this.eyeTrackingComponent.isEnabled = true;
      
      this.eyeTrackingComponent.checkMediaPipeDetection();
      

      this.eyeTrackingComponent.checkMediaPipeProcessing();
      

      const videoStatus = this.checkVideoElementStatus();
      

      let bestVideoElement: HTMLVideoElement | null = null;
      
      for (const status of videoStatus) {
        if (status.videoWidth > 0 && status.videoHeight > 0 && status.srcObject) {
          const video = document.querySelectorAll('video')[status.index] as HTMLVideoElement;
          if (video) {
            bestVideoElement = video;
            // console.log('Found suitable video element for eye tracking:', status);
            break;
          }
        }
      }
      
      if (bestVideoElement) {
        // console.log('Starting eye tracking with best video element...');
        
        try {
          await this.eyeTrackingComponent.startTracking(bestVideoElement);
          // console.log('✅ Eye tracking started successfully');
        } catch (error) {
          // console.error('❌ Failed to start eye tracking:', error);
        }
      } else {
        // console.warn('No suitable video element found for eye tracking');
        
        await this.eyeTrackingComponent.forceInitializeMediaPipe();
        
        await this.eyeTrackingComponent.testMediaPipeDetection();
        
        await this.eyeTrackingComponent.forceStartMediaPipeProcessing();
      }
    } catch (error) {
      // console.error('Error force starting eye tracking:', error);
    }
  }

  public async diagnoseEyeTrackingIssues(): Promise<void> {
    
    if (!this.eyeTrackingComponent) {
      // console.error('Eye tracking component not available');
      return;
    }

    // console.log('1. Checking component status...');
    // console.log('2. Checking MediaPipe status...');
    this.eyeTrackingComponent.checkMediaPipeDetection();
    
    // console.log('3. Checking MediaPipe processing...');
    this.eyeTrackingComponent.checkMediaPipeProcessing();
    
    // console.log('4. Checking video elements...');
    const videoStatus = this.checkVideoElementStatus();
    
    // console.log('5. Checking component inputs...');
    // console.log('Component inputs:', {
    //   isEnabled: this.eyeTrackingComponent.isEnabled,
    //   candidateId: this.eyeTrackingComponent.candidateId,
    //   sessionId: this.eyeTrackingComponent.sessionId
    // });
    

    // console.log('6. Attempting to force start eye tracking...');
    await this.forceStartEyeTracking();
    

    setTimeout(() => {
      // console.log('7. Final status check...');
      if (this.eyeTrackingComponent) {
        const isTracking = this.eyeTrackingComponent.isTracking$;
        if (isTracking) {
          isTracking.subscribe((tracking: boolean) => {
            // console.log('Eye tracking active:', tracking);
          });
        }
      }
    }, 2000);
  }

  public debugComponentInitialization(): void {
    // Check if components are in DOM
    const eyeTrackingElement = document.querySelector('hb-eyetracking');
    const voiceTrackingElement = document.querySelector('hb-voicetracking');
    const keyboardTrackingElement = document.querySelector('hb-keyboardtracking');
    
    // Check ViewChild references
    // console.log('ViewChild References:', {
    //   eyeTracking: this.eyeTrackingComponent,
    //   voiceTracking: this.voiceTrackingComponent,
    //   keyboardTracking: this.keyboardTrackingComponent
    // });
    
    // Check component properties
    if (this.eyeTrackingComponent) {
      // console.log('Eye Tracking Component Properties:', {
      //   isEnabled: this.eyeTrackingComponent.isEnabled,
      //   isTracking: this.eyeTrackingComponent.isTracking?.value,
      //   candidateId: this.eyeTrackingComponent.candidateId,
      //   sessionId: this.eyeTrackingComponent.sessionId
      // });
    }
    
    if (this.voiceTrackingComponent) {
      // console.log('Voice Tracking Component Properties:', {
      //   isEnabled: this.voiceTrackingComponent.isEnabled,
      //   isDetecting: this.voiceTrackingComponent.isDetecting?.value,
      //   candidateId: this.voiceTrackingComponent.candidateId,
      //   sessionId: this.voiceTrackingComponent.sessionId
      // });
    }
    
    if (this.keyboardTrackingComponent) {
      // console.log('Keyboard Tracking Component Properties:', {
      //   isEnabled: this.keyboardTrackingComponent.isEnabled,
      //   isActive: this.keyboardTrackingComponent.isActive,
      //   candidateId: this.keyboardTrackingComponent.candidateId,
      //   sessionId: this.keyboardTrackingComponent.sessionId
      // });
    }
  }

  public forceComponentInitialization(): void {
    // Try to manually initialize components if they're not available
    if (!this.eyeTrackingComponent) {
      // console.log('Attempting to manually initialize eye tracking component...');
      const eyeTrackingElement = document.querySelector('hb-eyetracking');
      if (eyeTrackingElement) {
        // console.log('Eye tracking element found in DOM, trying to get component instance...');
        // This is a fallback - normally ViewChild should handle this
      }
    }
    
    if (!this.voiceTrackingComponent) {
      // console.log('Attempting to manually initialize voice tracking component...');
      const voiceTrackingElement = document.querySelector('hb-voicetracking');
      if (voiceTrackingElement) {
        // console.log('Voice tracking element found in DOM, trying to get component instance...');
      }
    }
    
    if (!this.keyboardTrackingComponent) {
      // console.log('Attempting to manually initialize keyboard tracking component...');
      const keyboardTrackingElement = document.querySelector('hb-keyboardtracking');
      if (keyboardTrackingElement) {
        // console.log('Keyboard tracking element found in DOM, trying to get component instance...');
      }
    }
  }

  public startAllTracking(): void {
    if (!this.validateFacialTracking()) {
      // Even if facial tracking is disabled, still start keyboard tracking
      if (this.keyboardTrackingComponent) {
        this.startKeyboardTracking();
        this.updateTrackingStatus({
          eyeTracking: false,
          voiceTracking: false,
          keyboardTracking: true
        });
        this.trackingStatusChanged.emit(this.trackingStatus.value);
      }
      return;
    }
    
    if (!this.validateComponents()) return;

    this.updateTrackingStatus({
      eyeTracking: true,
      voiceTracking: true,
      keyboardTracking: true
    });

    this.startEyeTrackingWithVideo();
    this.startVoiceTracking();
    this.startKeyboardTracking();
    this.trackingStatusChanged.emit(this.trackingStatus.value);
  }

  private validateFacialTracking(): boolean {
    if (!this.isFacialTracking) {
      return false;
    }
    return true;
  }

  private validateComponents(): boolean {
    if (!this.areAllComponentsAvailable()) {
      setTimeout(() => {
        if (this.areAllComponentsAvailable()) {
          this.startAllTracking();
        }
      }, 500);
      return false;
    }
    return true;
  }

  private startEyeTrackingWithVideo(): void {
    if (!this.eyeTrackingComponent) return;

      try {
        this.eyeTrackingComponent.isEnabled = true;
        
        if (this.preloadedMediaPipe) {
          this.eyeTrackingComponent.setPreloadedMediaPipe(this.preloadedMediaPipe);
        }
        
      const videoElement = this.findVideoElement();
        if (!videoElement) {
        setTimeout(() => this.startAllTracking(), 2000);
        return;
      }

      this.initializeEyeTracking(videoElement);
      } catch (error) {
      // Error starting eye tracking
    }
  }

  private initializeEyeTracking(videoElement: HTMLVideoElement): void {
    if (this.isVideoReady(videoElement)) {
      this.eyeTrackingComponent.startTrackingWithRetry(videoElement, 3);
    } else {
      this.waitForVideoStreamReady(videoElement)
        .then(() => {
          this.eyeTrackingComponent.startTrackingWithRetry(videoElement, 3);
        })
        .catch((error) => {
          this.eyeTrackingComponent.startTrackingWithRetry(videoElement, 3);
        });
    }
  }

  private isVideoReady(videoElement: HTMLVideoElement): boolean {
    return videoElement.videoWidth > 0 && 
           videoElement.videoHeight > 0 && 
           videoElement.readyState >= 2 &&
           !!videoElement.srcObject;
  }

  public enableTrackingComponents(): void {
    const components = this.getTrackingComponents();
    components.forEach(({ name, component }) => {
      if (component) {
        component.isEnabled = true;
      }
    });
  }

  public stopAllTracking(): void {
    this.updateTrackingStatus({
      eyeTracking: false,
      voiceTracking: false,
      keyboardTracking: false
    });

    this.stopEyeTracking();
    this.stopVoiceTracking();
    this.stopKeyboardTracking();

    this.trackingStatusChanged.emit(this.trackingStatus.value);
  }

  private stopEyeTracking(): void {
    if (this.eyeTrackingComponent) {
      this.eyeTrackingComponent.stopTracking();
    }
  }

  private stopVoiceTracking(): void {
    if (this.voiceTrackingComponent) {
      this.voiceTrackingComponent.stopVoiceDetection();
    }
  }

  private stopKeyboardTracking(): void {
    if (this.keyboardTrackingComponent) {
      this.keyboardTrackingComponent.deactivate();
    }
  }

  public onEyeTrackingViolation(violation: any): void {
    this.handleComponentViolation('eye', violation);
  }

  public onEyeTrackingWarning(warning: string): void {
    this.handleComponentWarning('eye', warning);
  }

  public onVoiceTrackingViolation(violation: any): void {
    this.handleComponentViolation('voice', violation);
  }

  public onVoiceTrackingWarning(warning: string): void {
    this.handleComponentWarning('voice', warning);
  }

  public onKeyboardTrackingViolation(violation: any): void {
    this.handleComponentViolation('keyboard', violation);
  }

  public onKeyboardTrackingWarning(warning: string): void {
    this.handleComponentWarning('keyboard', warning);
  }

  private handleComponentViolation(trackingSystem: 'eye' | 'voice' | 'keyboard', violation: any): void {
    const startTime = performance.now();

    const serviceTrackingSystem = trackingSystem === 'eye' ? 'EYE_TRACKING' : 
                                 trackingSystem === 'voice' ? 'VOICE_TRACKING' : 'KEYBOARD_TRACKING';
    
    const violationEvent: ProctoringViolationEvent = {
      trackingSystem,
      violationType: violation.violationType || 'UNKNOWN',
      violationDescription: violation.violationDetails || violation.message || 'Violation detected',
      severityLevel: violation.severity || 'medium',
      detectedAt: new Date(),
      violationData: violation,
      type: violation.type || violation.violationType || 'UNKNOWN' // Add type field for bot-interview component
    };

    // Store in memory manager (efficient circular buffer)
    this.memoryManager.addViolation(violationEvent);
    this.violationHistory.push(violationEvent);

    // Add to batch processor for efficient backend submission
    this.violationBatchProcessor.add(violationEvent);
    
    // Update counters
    this.updateViolationCount(violationEvent.violationType);
    this.updateTrackingStatus({ totalViolations: this.violationHistory.length });

    // Emit to parent
    this.violationDetected.emit(violationEvent);

    // Record processing time
    const processingTime = performance.now() - startTime;
    this.performanceMonitor.recordProcessingTime(processingTime);

    // Show warning for high severity
    if (violationEvent.severityLevel === 'high' || violationEvent.severityLevel === 'critical') {
      this.showWarningPopup(violationEvent.violationDescription, violationEvent.severityLevel);
    }
  }

  private handleComponentWarning(trackingSystem: 'eye' | 'voice' | 'keyboard', warning: string): void {
    this.warningTriggered.emit(warning);
    this.showWarningPopup(warning, 'medium');
  }

  private captureViolationInBackend(violationEvent: ProctoringViolationEvent, serviceTrackingSystem: 'EYE_TRACKING' | 'VOICE_TRACKING' | 'KEYBOARD_TRACKING'): void {
    if (!this.candidateId || !this.sessionId) return;

    // Create violation object based on tracking system
    let violation: any;
    
    switch (serviceTrackingSystem) {
      case 'EYE_TRACKING':
        violation = {
          violationType: violationEvent.violationType,
          timestamp: violationEvent.detectedAt,
          severity: violationEvent.severityLevel.toLowerCase() as 'low' | 'medium' | 'high' | 'critical',
          confidenceScore: violationEvent.violationData?.confidence || 0.8,
          eyePosition: violationEvent.violationData?.eyePosition || { x: 0, y: 0 },
          facePosition: violationEvent.violationData?.facePosition || { x: 0, y: 0 },
          eyeClosureRatio: violationEvent.violationData?.eyeClosureRatio || 1.0,
          focusScore: violationEvent.violationData?.focusScore || 75
        };
        
        // Call the unified violation tracking service
        this.botViolationTrackingService.recordEyeTrackingViolation(violation).subscribe({
          next: (response: any) => {
            // Eye tracking violation recorded
          },
          error: (error: any) => {
            // Failed to record eye tracking violation
          }
        });
        break;
        
      case 'VOICE_TRACKING':
        violation = {
          violationType: violationEvent.violationType,
          timestamp: violationEvent.detectedAt,
          severity: violationEvent.severityLevel.toLowerCase() as 'low' | 'medium' | 'high' | 'critical',
          audioLevel: violationEvent.violationData?.audioLevel || 0,
          confidence: violationEvent.violationData?.confidence || 0.8,
          duration: violationEvent.violationData?.duration || 1.0
        };
        
        this.botViolationTrackingService.recordVoiceTrackingViolation(violation).subscribe({
          next: (response: any) => {
            // Voice tracking violation recorded
          },
          error: (error: any) => {
            // Failed to record voice tracking violation
          }
        });
        break;
        
      case 'KEYBOARD_TRACKING':
        violation = {
          violationType: violationEvent.violationType,
          timestamp: violationEvent.detectedAt,
          severity: violationEvent.severityLevel.toLowerCase() as 'low' | 'medium' | 'high' | 'critical',
          keyCombination: violationEvent.violationData?.keyCombination || 'Unknown',
          application: violationEvent.violationData?.application || 'Unknown',
          url: violationEvent.violationData?.url || window.location.href
        };
        
        this.botViolationTrackingService.recordKeyboardTrackingViolation(violation).subscribe({
          next: (response: any) => {
            // Keyboard tracking violation recorded
          },
          error: (error: any) => {
            // Failed to record keyboard tracking violation
          }
        });
        break;
    }
  }

  private showWarningPopup(message: string, type: string): void {
    this.currentWarning = message;
    this.warningType = type;
    this.showWarning = true;


    setTimeout(() => {
      this.closeWarning();
    }, 5000);
  }

  public closeWarning(): void {
    this.showWarning = false;
    this.currentWarning = '';
    this.warningType = '';
  }

  public getTrackingStats(): any {
    return {
      isSessionActive: this.trackingStatus.value.isSessionActive,
      totalViolations: this.trackingStatus.value.totalViolations,
      violationsByType: this.violationCounts
    };
  }

  public refreshViolationStats(): void {

    this.updateTrackingStatus({ totalViolations: this.violations.length });
  }

  public clearViolations(): void {
    this.violations = [];
    this.violationCounts.clear();
    this.updateTrackingStatus({ totalViolations: 0 });
  }

  public endSession(): void {
    this.stopAllTracking();
    this.terminateProctoringSession();
    
    // Ensure the violation tracking session is ended
    if (this.botViolationTrackingService.isSessionActive()) {
      this.botViolationTrackingService.endSession('INTERVIEW_COMPLETED');
    }
  }

  public enableTracking(): void {
    if (this.isFacialTracking) {
      this.startAllTracking();
    }
  }

  public getWarningIcon(warningType: string): string {
    switch (warningType) {
      case 'critical': return 'fa-exclamation-triangle';
      case 'high': return 'fa-exclamation-circle';
      case 'medium': return 'fa-info-circle';
      case 'low': return 'fa-info';
      default: return 'fa-info-circle';
    }
  }

  public getWarningTitle(warningType: string): string {
    switch (warningType) {
      case 'critical': return 'Critical Warning';
      case 'high': return 'High Priority Warning';
      case 'medium': return 'Warning';
      case 'low': return 'Notice';
      default: return 'Warning';
    }
  }

  public getRiskLevelClass(): string {
    const totalViolations = this.violations.length;
    if (totalViolations > 20) return 'risk-critical';
    if (totalViolations > 15) return 'risk-high';
    if (totalViolations > 8) return 'risk-medium';
    return 'risk-low';
  }

  public getRiskLevelText(): string {
    const totalViolations = this.violations.length;
    if (totalViolations > 20) return 'CRITICAL RISK';
    if (totalViolations > 15) return 'HIGH RISK';
    if (totalViolations > 8) return 'MEDIUM RISK';
    return 'LOW RISK';
  }

  private updateTrackingStatus(updates: Partial<ProctoringSystemStatus>): void {
    const currentStatus = { ...this.trackingStatus.value };
    Object.assign(currentStatus, updates);
    this.trackingStatus.next(currentStatus);
  }

  private updateViolationCount(violationType: string): void {
    const currentCount = this.violationCounts.get(violationType) || 0;
    this.violationCounts.set(violationType, currentCount + 1);
  }

  private terminateProctoringSession(): void {
    if (!this.candidateId || !this.sessionId) return;

    try {
      // End the violation tracking session and send final data to backend
      if (this.botViolationTrackingService.isSessionActive()) {
        // Send final violation data to backend
        this.botViolationTrackingService.sendUnifiedViolationData('INTERVIEW_COMPLETED').subscribe({
          next: (response: any) => {
            // Final violation data sent
          },
          error: (error: any) => {
            // Failed to send final violation data
          }
        });

        // End the session
        this.botViolationTrackingService.endSession('INTERVIEW_COMPLETED');
      }

      // Also send audit history data
      try {
        this.botViolationTrackingService.sendDetailedAuditHistoryData().subscribe({
          next: (response: any) => {
            // Audit history data sent
          },
          error: (error: any) => {
            // Failed to send audit history data
          }
        });
      } catch (error) {
        // Error sending audit history data
      }

    } catch (error) {
      // Error terminating tracking session
    }
  }

  private calculateRiskAssessment(): 'LOW_RISK' | 'MEDIUM_RISK' | 'HIGH_RISK' | 'CRITICAL_RISK' {
    const totalViolations = this.violations.length;
    const criticalViolations = this.violations.filter(v => v.severityLevel === 'critical').length;
    const highViolations = this.violations.filter(v => v.severityLevel === 'high').length;

    if (criticalViolations > 0 || totalViolations > 20) return 'CRITICAL_RISK';
    if (highViolations > 3 || totalViolations > 15) return 'HIGH_RISK';
    if (totalViolations > 8) return 'MEDIUM_RISK';
    return 'LOW_RISK';
  }

  /**
   * Public method to update facial tracking flag dynamically
   */
  public updateFacialTracking(enabled: boolean): void {
    this.isFacialTracking = enabled;
    // The ngOnChanges will handle the actual enabling/disabling
  }

  /**
   * Wait for video stream to be ready with proper srcObject and dimensions
   */
  private async waitForVideoStreamReady(videoElement: HTMLVideoElement, maxWaitTime: number = 10000): Promise<void> {
    return new Promise((resolve, reject) => {
      const startTime = Date.now();
      let metadataListenerAdded = false;
      
      const checkVideoReady = () => {
        const hasStream = !!videoElement.srcObject;
        const hasDimensions = videoElement.videoWidth > 0 && videoElement.videoHeight > 0;
        const isReady = videoElement.readyState >= 2; // HAVE_CURRENT_DATA or higher
        
        if (hasStream && hasDimensions && isReady) {
          resolve();
          return true;
        }
        
        if (Date.now() - startTime > maxWaitTime) {
          reject(new Error('Video ready timeout'));
          return true;
        }
        
        return false;
      };
      
      // Check immediately
      if (checkVideoReady()) return;
      
      // Add event listeners for video ready events
      if (!metadataListenerAdded) {
        metadataListenerAdded = true;
        
        const onMetadata = () => {
          if (checkVideoReady()) {
            cleanup();
          }
        };
        
        const onCanPlay = () => {
          if (checkVideoReady()) {
            cleanup();
          }
        };
        
        const onLoadedData = () => {
          if (checkVideoReady()) {
            cleanup();
          }
        };
        
        const cleanup = () => {
          videoElement.removeEventListener('loadedmetadata', onMetadata);
          videoElement.removeEventListener('canplay', onCanPlay);
          videoElement.removeEventListener('loadeddata', onLoadedData);
        };
        
        videoElement.addEventListener('loadedmetadata', onMetadata, { once: true });
        videoElement.addEventListener('canplay', onCanPlay, { once: true });
        videoElement.addEventListener('loadeddata', onLoadedData, { once: true });
      }
      
      // Poll every 100ms as fallback
      const pollInterval = setInterval(() => {
        if (checkVideoReady()) {
          clearInterval(pollInterval);
        }
      }, 100);
      
      // Cleanup on timeout
      setTimeout(() => {
        clearInterval(pollInterval);
      }, maxWaitTime);
    });
  }

  /**
   * Disable all tracking components when facial tracking is turned off
   * Note: Keyboard tracking remains active for monitoring tab switches, copy/paste, etc.
   */
  private disableAllTracking(): void {
    this.updateTrackingStatus({
      eyeTracking: false,
      voiceTracking: false,
      keyboardTracking: true // Keep keyboard tracking enabled
    });

    // Disable only eye and voice tracking (facial tracking components)
    if (this.eyeTrackingComponent) {
      this.eyeTrackingComponent.isEnabled = false;
    }
    if (this.voiceTrackingComponent) {
      this.voiceTrackingComponent.isEnabled = false;
    }
    // Keyboard tracking stays enabled

    this.stopEyeTracking();
    this.stopVoiceTracking();
    // Don't stop keyboard tracking - it works independently

    this.trackingStatusChanged.emit(this.trackingStatus.value);
  }

  // ============================================
  // PERFORMANCE OPTIMIZATION METHODS
  // ============================================

  /**
   * Initialize performance optimization
   */
  private initializePerformanceOptimization(): void {
    // Subscribe to performance profile changes
    this.subscriptions.add(
      this.adaptivePerf.getCurrentProfile().subscribe(profile => {
        this.currentProfile = profile;
        this.applyPerformanceProfile(profile);
      })
    );

    // Initialize batch processor for violations
    this.violationBatchProcessor = new BatchProcessor<ProctoringViolationEvent>(
      (violations) => this.sendViolationBatch(violations),
      10,  // Batch size - send when 10 violations accumulated
      2000 // Max wait time - or after 2 seconds, whichever comes first
    );

    // Start stats update
    this.statsUpdateHandle = setInterval(() => {
      this.updatePerformanceStats();
    }, 1000);
  }

  /**
   * Apply performance profile settings to tracking components
   */
  private applyPerformanceProfile(profile: PerformanceProfile): void {
    // Update frame skipper
    this.frameSkipper = new FrameSkipper(profile.skipEveryNFrames);

    // Update processing interval
    this.processingInterval = profile.processingInterval;

    // Update violation check interval
    this.violationCheckInterval = profile.violationCheckInterval;

    // Update stats
    this.performanceStats.profile = profile.name;

    // Apply to eye tracking component if available
    if (this.eyeTrackingComponent && typeof this.eyeTrackingComponent.setProcessingInterval === 'function') {
      this.eyeTrackingComponent.setProcessingInterval(profile.processingInterval);
    }

    // Apply to voice tracking component if available
    if (this.voiceTrackingComponent && typeof this.voiceTrackingComponent.setViolationCheckInterval === 'function') {
      this.voiceTrackingComponent.setViolationCheckInterval(profile.violationCheckInterval);
    }
  }

  /**
   * Update performance stats for display
   */
  private updatePerformanceStats(): void {
    const metrics = this.performanceMonitor.getMetrics();
    const memory = this.memoryManager.getMemoryUsage();

    this.performanceStats = {
      fps: Math.round(metrics.fps),
      avgProcessing: Math.round(metrics.avgProcessingTime),
      memory: memory.estimatedSizeKB,
      profile: this.currentProfile?.name || 'MEDIUM'
    };

    // Update adaptive performance metrics
    this.adaptivePerf.updateMetrics({
      fps: metrics.fps,
      averageProcessingTime: metrics.avgProcessingTime,
      droppedFrames: 0, // Can be calculated if needed
      memoryUsage: memory.estimatedSizeKB,
      activeTrackers: this.getActiveTrackerCount()
    });
  }

  /**
   * Get count of active trackers
   */
  private getActiveTrackerCount(): number {
    let count = 0;
    if (this.eyeTrackingComponent?.isEnabled) count++;
    if (this.voiceTrackingComponent?.isEnabled) count++;
    if (this.keyboardTrackingComponent?.isEnabled) count++;
    return count;
  }

  /**
   * Send violation batch to backend (called by BatchProcessor)
   */
  private sendViolationBatch(violations: ProctoringViolationEvent[]): void {
    if (violations.length === 0) return;

    // Process each violation
    violations.forEach(violationEvent => {
      const serviceTrackingSystem = violationEvent.trackingSystem === 'eye' ? 'EYE_TRACKING' : 
                                   violationEvent.trackingSystem === 'voice' ? 'VOICE_TRACKING' : 'KEYBOARD_TRACKING';
      
      // Send to backend using existing method
      this.captureViolationInBackend(violationEvent, serviceTrackingSystem);
    });
  }

  /**
   * Cleanup performance resources
   */
  private cleanupPerformanceResources(): void {
    // Clear intervals
    if (this.statsUpdateHandle) {
      clearInterval(this.statsUpdateHandle);
    }

    // Flush remaining violations
    if (this.violationBatchProcessor) {
      this.violationBatchProcessor.flush();
      this.violationBatchProcessor.clear();
    }

    // Clear memory
    this.memoryManager.clear();
    this.violationHistory.clear();
    this.performanceMonitor.reset();

    // Hint garbage collection
    this.adaptivePerf.hintGarbageCollection();
  }

  /**
   * Get comprehensive performance and tracking stats
   */
  public getPerformanceStats(): any {
    const perfMetrics = this.performanceMonitor.getMetrics();
    const memoryUsage = this.memoryManager.getMemoryUsage();
    const resourceStats = this.adaptivePerf.getResourceStats();

    return {
      performance: {
        fps: perfMetrics.fps.toFixed(1),
        avgProcessing: perfMetrics.avgProcessingTime.toFixed(2) + 'ms',
        minProcessing: perfMetrics.minProcessingTime.toFixed(2) + 'ms',
        maxProcessing: perfMetrics.maxProcessingTime.toFixed(2) + 'ms'
      },
      memory: {
        violations: memoryUsage.violationCount,
        metrics: memoryUsage.metricsCount,
        estimated: memoryUsage.estimatedSizeKB + 'KB',
        actual: resourceStats.memoryUsageMB.toFixed(2) + 'MB'
      },
      profile: {
        current: resourceStats.currentProfile,
        recommendation: this.adaptivePerf.getPerformanceRecommendation()
      },
      violations: {
        total: this.violationHistory.length,
        recent: this.memoryManager.getRecentViolations(5).map((v: any) => v.violationType),
        byType: Object.fromEntries(this.violationCounts)
      },
      tracking: {
        isSessionActive: this.trackingStatus.value.isSessionActive,
        eyeTracking: this.trackingStatus.value.eyeTracking,
        voiceTracking: this.trackingStatus.value.voiceTracking,
        keyboardTracking: this.trackingStatus.value.keyboardTracking
      }
    };
  }

  /**
   * Get recent violations (useful for analysis)
   */
  public getRecentViolations(count: number = 10): ProctoringViolationEvent[] {
    return this.memoryManager.getRecentViolations(count);
  }

  /**
   * Manually adjust performance profile (for testing)
   */
  public setPerformanceProfile(profileKey: 'HIGH' | 'MEDIUM' | 'LOW' | 'BATTERY_SAVER'): void {
    this.adaptivePerf.setProfile(profileKey);
  }

  /**
   * Enable/disable adaptive mode
   */
  public setAdaptiveMode(enabled: boolean): void {
    this.adaptivePerf.setAdaptiveAdjustment(enabled);
  }

  onKeyboardActivity(): void {
    this.recentKeyboardActivity = true;
    if (this.keyboardActivityTimeout) {
      clearTimeout(this.keyboardActivityTimeout);
    }
    this.keyboardActivityTimeout = setTimeout(() => {
      this.recentKeyboardActivity = false;
    }, 5000);
  }
} 