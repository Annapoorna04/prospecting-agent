import { Component, OnInit, OnDestroy, Input, Output, EventEmitter, ViewChild, AfterViewInit, OnChanges, SimpleChanges } from '@angular/core';
import { BehaviorSubject, Observable, Subscription } from 'rxjs';
import { BotViolationTrackingService } from '../../../../shared/services/bot-violationtracking.service';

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

  constructor(
    private botViolationTrackingService: BotViolationTrackingService
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isFacialTracking'] && !changes['isFacialTracking'].firstChange) {
      const currentValue = changes['isFacialTracking'].currentValue;
      const previousValue = changes['isFacialTracking'].previousValue;
      
      console.log(`🔄 Facial tracking changed: ${previousValue} → ${currentValue}`);
      
      if (this.eyeTrackingComponent && this.voiceTrackingComponent && this.keyboardTrackingComponent) {
        if (currentValue) {
          this.enableTrackingComponents();
        } else {
          this.disableAllTracking();
        }
      }
    }
  }

  ngOnInit(): void {
    // Only initialize tracking if facial tracking is enabled
    if (this.isFacialTracking && this.candidateId && this.sessionId) {
      this.initializeProctoringSystem();
      if (this.candidateId && this.sessionId && this.interviewScheduleID) {
        this.botViolationTrackingService.initializeSession(
          Number(this.interviewScheduleID),
          Number(this.userID || this.candidateId),
          Number(this.candidateId),
          Number(this.sessionId)
        );
      }
    } else {
      // If facial tracking is disabled, disable all tracking components
      this.disableAllTracking();
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
    this.terminateProctoringSession();
    if (this.botViolationTrackingService.isSessionActive()) {
      this.botViolationTrackingService.endSession('PANEL_CLOSED');
    }
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      // Only start tracking if facial tracking is enabled
      if (this.isFacialTracking && this.candidateId && this.sessionId) {
        this.startAllTracking();
      } else {
        // If facial tracking is disabled, ensure all components are disabled
        this.disableAllTracking();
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
    
    if (this.eyeTrackingComponent) {
      try {
        this.eyeTrackingComponent.isEnabled = true;
        
        // Try multiple ways to find video element
        let videoElement: HTMLVideoElement | null = null;
        
        // Method 1: Try to find by ID first
        videoElement = document.querySelector('#videoElement') as HTMLVideoElement;
        
        // Method 2: Try to find any video element with srcObject (active stream)
        if (!videoElement) {
          const videos = document.querySelectorAll('video');
          for (let i = 0; i < videos.length; i++) {
            const video = videos[i] as HTMLVideoElement;
            if (video.srcObject && video.videoWidth > 0 && video.videoHeight > 0) {
              videoElement = video;
              console.log('Found video element with active stream:', video);
              break;
            }
          }
        }
        
        // Method 3: Try first video element
        if (!videoElement) {
          videoElement = document.querySelector('video') as HTMLVideoElement;
        }
        
        if (videoElement) {
          console.log('Starting eye tracking with video element:', {
            width: videoElement.videoWidth,
            height: videoElement.videoHeight,
            readyState: videoElement.readyState
          });
          this.eyeTrackingComponent.startTrackingWithRetry(videoElement, 3);
        } else {
          console.warn('Video element not found. Retrying...');
          setTimeout(() => {
            this.attemptStartWithAvailableComponents();
          }, 2000);
        }
      } catch (error) {
        console.error('Error starting eye tracking:', error);
      }
    }
    
    if (this.voiceTrackingComponent) {
      try {
        this.voiceTrackingComponent.isEnabled = true;
        this.voiceTrackingComponent.startVoiceDetection();
      } catch (error) {
        console.error('Error starting voice tracking:', error);
      }
    }
    
    if (this.keyboardTrackingComponent) {
      try {
        this.keyboardTrackingComponent.isEnabled = true;
        this.keyboardTrackingComponent.activate();
      } catch (error) {
        console.error('Error starting keyboard tracking:', error);
      }
    }
  }

  public manuallyStartIndividualComponents(): void {
    this.enableTrackingComponents();
    
    if (this.eyeTrackingComponent) {
      try {
        this.eyeTrackingComponent.isEnabled = true;
        
        const videoElement = document.querySelector('video') as HTMLVideoElement;
        if (videoElement) {
          this.eyeTrackingComponent.startTrackingWithRetry(videoElement, 3);
        } else {
          const botInterviewVideo = document.querySelector('#videoElement') as HTMLVideoElement;
          if (botInterviewVideo) {
            this.eyeTrackingComponent.startTrackingWithRetry(botInterviewVideo, 3);
          }
        }
      } catch (error) {
        // Error manually starting eye tracking
      }
    }
    
    if (this.voiceTrackingComponent) {
      try {
        this.voiceTrackingComponent.isEnabled = true;
        this.voiceTrackingComponent.startVoiceDetection();
      } catch (error) {
        // Error manually starting voice tracking
      }
    }
    
    if (this.keyboardTrackingComponent) {
      try {
        this.keyboardTrackingComponent.isEnabled = true;
        this.keyboardTrackingComponent.activate();
      } catch (error) {
        // Error manually starting keyboard tracking
      }
    }
  }

  private waitForComponentsAndStart(): void {
    const maxAttempts = 10;
    let attempts = 0;
    
    const checkComponents = () => {
      attempts++;
      
      if (this.eyeTrackingComponent && this.voiceTrackingComponent && this.keyboardTrackingComponent) {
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
    if (!this.eyeTrackingComponent) {
      // console.warn(' Eye tracking component is not available');
    } else {
      // console.log(' Eye tracking component is available');
    }
    
    if (!this.voiceTrackingComponent) {
      // console.warn(' Voice tracking component is not available');
    } else {
      // console.log(' Voice tracking component is available');
    }
    
    if (!this.keyboardTrackingComponent) {
      // console.warn(' Keyboard tracking component is not available');
    } else {
      // console.log(' Keyboard tracking component is available');
    }
  }

  public checkTrackingComponentStatus(): void {
    if (!this.eyeTrackingComponent) {
      // console.warn(' Eye tracking component is not available');
    } else {
      // console.log(' Eye tracking component is available');
    }
    
    if (!this.voiceTrackingComponent) {
      // console.warn(' Voice tracking component is not available');
    } else {
      // console.log(' Voice tracking component is available');
    }
    
    if (!this.keyboardTrackingComponent) {
      // console.warn(' Keyboard tracking component is not available');
    } else {
      // console.log(' Keyboard tracking component is available');
    }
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
    
    const videoStatus = [];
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
    if (!this.isFacialTracking) {
      console.warn('Facial tracking not enabled');
      return;
    }

    console.log('Starting all tracking components...');
    console.log('ViewChild components:', {
      eyeTracking: !!this.eyeTrackingComponent,
      voiceTracking: !!this.voiceTrackingComponent,
      keyboardTracking: !!this.keyboardTrackingComponent
    });

    // Check if all components are available
    if (!this.eyeTrackingComponent || !this.voiceTrackingComponent || !this.keyboardTrackingComponent) {
      console.error('Some tracking components are not available');
      console.log('Eye tracking:', !!this.eyeTrackingComponent);
      console.log('Voice tracking:', !!this.voiceTrackingComponent);
      console.log('Keyboard tracking:', !!this.keyboardTrackingComponent);
      
      // Try to wait for components and retry
      console.log('Waiting for components to be available...');
      setTimeout(() => {
        if (this.eyeTrackingComponent && this.voiceTrackingComponent && this.keyboardTrackingComponent) {
          console.log('Components now available, retrying startAllTracking...');
          this.startAllTracking();
        } else {
          console.error('Components still not available after retry');
        }
      }, 500);
      return;
    }

    console.log('All components available, starting tracking...');

    this.updateTrackingStatus({
      eyeTracking: true,
      voiceTracking: true,
      keyboardTracking: true
    });

    // Start Eye Tracking - Find video element more reliably
    if (this.eyeTrackingComponent) {
      try {
        this.eyeTrackingComponent.isEnabled = true;
        
        // Pass preloaded MediaPipe if available
        if (this.preloadedMediaPipe) {
          this.eyeTrackingComponent.setPreloadedMediaPipe(this.preloadedMediaPipe);
        }
        
        // Try multiple ways to find video element
        let videoElement: HTMLVideoElement | null = null;
        
        // Method 1: Try to find by ID first
        videoElement = document.querySelector('#videoElement') as HTMLVideoElement;
        
        // Method 2: Try to find any video element with srcObject (active stream)
        if (!videoElement) {
          const videos = document.querySelectorAll('video');
          for (let i = 0; i < videos.length; i++) {
            const video = videos[i] as HTMLVideoElement;
            if (video.srcObject && video.videoWidth > 0 && video.videoHeight > 0) {
              videoElement = video;
              console.log('Found video element with active stream:', video);
              break;
            }
          }
        }
        
        // Method 3: Try first video element
        if (!videoElement) {
          videoElement = document.querySelector('video') as HTMLVideoElement;
        }
        
        if (videoElement) {
          console.log('Starting eye tracking with video element:', {
            width: videoElement.videoWidth,
            height: videoElement.videoHeight,
            readyState: videoElement.readyState,
            hasSrcObject: !!videoElement.srcObject
          });
          
          // Wait for video to be ready if needed
          const isVideoReady = videoElement.videoWidth > 0 && 
                               videoElement.videoHeight > 0 && 
                               videoElement.readyState >= 2 &&
                               !!videoElement.srcObject;
          
          if (!isVideoReady) {
            console.log('Video element not ready, waiting for stream and metadata...');
            this.waitForVideoStreamReady(videoElement).then(() => {
              console.log('✅ Video stream ready, starting tracking...');
              this.eyeTrackingComponent.startTrackingWithRetry(videoElement!, 3);
            }).catch((error) => {
              console.error('❌ Timeout waiting for video stream:', error);
              // Try anyway as fallback
              this.eyeTrackingComponent.startTrackingWithRetry(videoElement!, 3);
            });
          } else {
            this.eyeTrackingComponent.startTrackingWithRetry(videoElement, 3);
          }
        } else {
          console.warn('Video element not found for eye tracking. Will retry...');
          // Retry after a delay
          setTimeout(() => {
            this.startAllTracking();
          }, 2000);
        }
      } catch (error) {
        console.error('Error starting eye tracking:', error);
      }
    } else {
      console.warn('Eye tracking component not available');
    }
    
    // Start Voice Tracking
    if (this.voiceTrackingComponent) {
      try {
        this.voiceTrackingComponent.isEnabled = true;
        console.log('Starting voice tracking...');
        this.voiceTrackingComponent.startVoiceDetection();
      } catch (error) {
        console.error('Error starting voice tracking:', error);
      }
    } else {
      console.warn('Voice tracking component not available');
    }
    
    // Start Keyboard Tracking
    if (this.keyboardTrackingComponent) {
      try {
        this.keyboardTrackingComponent.isEnabled = true;
        console.log('Starting keyboard tracking...');
        this.keyboardTrackingComponent.activate();
      } catch (error) {
        console.error('Error starting keyboard tracking:', error);
      }
    } else {
      console.warn('Keyboard tracking component not available');
    }

    this.trackingStatusChanged.emit(this.trackingStatus.value);
  }

  public enableTrackingComponents(): void {
    // console.log('Enabling tracking components...');
    
    if (this.eyeTrackingComponent) {
      this.eyeTrackingComponent.isEnabled = true;
      // console.log('Eye tracking component enabled');
    }
    
    if (this.voiceTrackingComponent) {
      this.voiceTrackingComponent.isEnabled = true;
      // console.log('Voice tracking component enabled');
    }
    
    if (this.keyboardTrackingComponent) {
      this.keyboardTrackingComponent.isEnabled = true;
      // console.log('Keyboard tracking component enabled');
    }
  }

  public stopAllTracking(): void {
    this.updateTrackingStatus({
      eyeTracking: false,
      voiceTracking: false,
      keyboardTracking: false
    });


    if (this.eyeTrackingComponent) {
      this.eyeTrackingComponent.stopTracking();
    }
    if (this.voiceTrackingComponent) {
      this.voiceTrackingComponent.stopVoiceDetection();
    }
    if (this.keyboardTrackingComponent) {
      this.keyboardTrackingComponent.deactivate();
    }

    this.trackingStatusChanged.emit(this.trackingStatus.value);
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


    this.violations.push(violationEvent);
    this.updateViolationCount(violationEvent.violationType);
    this.updateTrackingStatus({ totalViolations: this.violations.length });


    this.violationDetected.emit(violationEvent);


    this.captureViolationInBackend(violationEvent, serviceTrackingSystem);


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

    console.log('📤 Tracking integration capturing violation in backend:', {
      violationType: violationEvent.violationType,
      trackingSystem: serviceTrackingSystem,
      severity: violationEvent.severityLevel
    });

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
            console.log('✅ Eye tracking violation recorded successfully:', response);
          },
          error: (error: any) => {
            console.error('❌ Failed to record eye tracking violation:', error);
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
            console.log('✅ Voice tracking violation recorded successfully:', response);
          },
          error: (error: any) => {
            console.error('❌ Failed to record voice tracking violation:', error);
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
            console.log('✅ Keyboard tracking violation recorded successfully:', response);
          },
          error: (error: any) => {
            console.error('❌ Failed to record keyboard tracking violation:', error);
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
    console.log('🔄 Ending tracking session...');
    this.stopAllTracking();
    this.terminateProctoringSession();
    
    // Ensure the violation tracking session is ended
    if (this.botViolationTrackingService.isSessionActive()) {
      console.log('📊 Ending violation tracking session...');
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

    console.log('🔄 Terminating tracking session and sending final violation data...');

    try {
      // End the violation tracking session and send final data to backend
      if (this.botViolationTrackingService.isSessionActive()) {
        console.log('📊 Sending final session summary to backend...');
        
        // Send final violation data to backend
        this.botViolationTrackingService.sendUnifiedViolationData('INTERVIEW_COMPLETED').subscribe({
          next: (response: any) => {
            console.log('✅ Final violation data sent successfully:', response);
          },
          error: (error: any) => {
            console.error('❌ Failed to send final violation data:', error);
          }
        });

        // End the session
        this.botViolationTrackingService.endSession('INTERVIEW_COMPLETED');
        console.log('✅ Tracking session ended successfully');
      } else {
        console.log('ℹ️ No active tracking session to end');
      }

      // Also send audit history data
      try {
        this.botViolationTrackingService.sendDetailedAuditHistoryData().subscribe({
          next: (response: any) => {
            console.log('✅ Audit history data sent successfully:', response);
          },
          error: (error: any) => {
            console.error('❌ Failed to send audit history data:', error);
          }
        });
      } catch (error) {
        console.error('❌ Error sending audit history data:', error);
      }

    } catch (error) {
      console.error('❌ Error terminating tracking session:', error);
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
    console.log(`🔄 Updating facial tracking: ${enabled ? 'ENABLED' : 'DISABLED'}`);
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
        
        console.log('🔍 Checking video ready state:', {
          hasStream,
          hasDimensions,
          readyState: videoElement.readyState,
          videoWidth: videoElement.videoWidth,
          videoHeight: videoElement.videoHeight
        });
        
        if (hasStream && hasDimensions && isReady) {
          console.log('✅ Video is ready!');
          resolve();
          return true;
        }
        
        if (Date.now() - startTime > maxWaitTime) {
          console.warn('⚠️ Video ready timeout after', maxWaitTime, 'ms');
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
          console.log('📹 loadedmetadata event fired');
          if (checkVideoReady()) {
            cleanup();
          }
        };
        
        const onCanPlay = () => {
          console.log('📹 canplay event fired');
          if (checkVideoReady()) {
            cleanup();
          }
        };
        
        const onLoadedData = () => {
          console.log('📹 loadeddata event fired');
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
   */
  private disableAllTracking(): void {
    console.log('🔄 Disabling all tracking components - facial tracking is disabled');
    
    // Update tracking status
    this.updateTrackingStatus({
      eyeTracking: false,
      voiceTracking: false,
      keyboardTracking: false
    });

    // Stop eye tracking
    if (this.eyeTrackingComponent) {
      this.eyeTrackingComponent.isEnabled = false;
      this.eyeTrackingComponent.stopTracking();
    }

    // Stop voice tracking
    if (this.voiceTrackingComponent) {
      this.voiceTrackingComponent.isEnabled = false;
      this.voiceTrackingComponent.stopVoiceDetection();
    }

    // Stop keyboard tracking
    if (this.keyboardTrackingComponent) {
      this.keyboardTrackingComponent.isEnabled = false;
      this.keyboardTrackingComponent.deactivate();
    }

    // Emit status change
    this.trackingStatusChanged.emit(this.trackingStatus.value);
  }
} 