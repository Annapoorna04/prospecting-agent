import { Component, OnInit, OnDestroy, Input, Output, EventEmitter, ViewChild, ElementRef, Inject, PLATFORM_ID, NgZone } from '@angular/core';
import { BehaviorSubject, Observable, Subscription } from 'rxjs';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { isPlatformBrowser } from '@angular/common';
import { BotViolationTrackingService, EyeTrackingViolation } from '../../../../shared/services/bot-violationtracking.service';
import { MediaPipeService } from '../../../../shared/services/mediapipe.service';
import { FaceDetectionWorkerService, FaceDetectionResult } from '../../../../shared/services/face-detection-worker.service';
import { EYETRACKING_CONFIG } from '../../../config/eyetracking.config';
import { MEDIAPIPE_CONFIG } from '../../../config/mediapipe.config';

type FaceMesh = any;
type Camera = any;

interface EyeTrackingData {
  isLookingAtScreen: boolean;
  gazeDirection: { x: number; y: number };
  faceDetected: boolean;
  multipleFaces: boolean;
  eyesOpen: boolean;
  confidence: number;
  gazeDeviation?: number;
  headPose?: { yaw: number; pitch: number };
  // Add specific gaze direction tracking
  gazeDirectionViolation?: 'up' | 'right' | 'down' | 'left' | 'none';
  consecutiveGazeDirectionFrames: number;
}

export interface EyePosition {
  x: number;
  y: number;
}

export interface FaceMetrics {
  leftEye: EyePosition;
  rightEye: EyePosition;
  faceDirection: 'center' | 'left' | 'right' | 'up' | 'down';
  gazeDirection: string;
  attentionScore: number;
  timestamp: number;
}

@Component({
  selector: 'hb-eyetracking',
  templateUrl: './eyetracking.component.html',
  styleUrls: ['./eyetracking.component.scss'],
  animations: [
    trigger('bannerAnimation', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-100%)' }),
        animate('300ms ease-in', style({ opacity: 1, transform: 'translateY(0)' }))
      ]),
      transition(':leave', [
        animate('300ms ease-out', style({ opacity: 0, transform: 'translateY(-100%)' }))
      ])
    ]),
    trigger('warningAnimation', [
      transition(':enter', [
        style({ opacity: 0, transform: 'scale(0.8)' }),
        animate('200ms ease-out', style({ opacity: 1, transform: 'scale(1)' }))
      ]),
      transition(':leave', [
        animate('200ms ease-in', style({ opacity: 0, transform: 'scale(0.8)' }))
      ])
    ])
  ]
})
export class EyetrackingComponent implements OnInit, OnDestroy {
  @Input() userID: string = '';
  @Input() candidateId: string = '';
  @Input() interviewScheduleID: string = '';
  @Input() sessionId: string = '';
  @Input() isEnabled: boolean = false;
  @Input() examDurationMinutes: number = 30;
  @Input() allowKeyboardGlance: boolean = false;
  @Input() keyboardActive: boolean = false;


  @Output() violationDetected = new EventEmitter<any>();
  @Output() warningTriggered = new EventEmitter<string>();


  @ViewChild('videoElement') videoElement!: ElementRef<HTMLVideoElement>;
  @ViewChild('canvasElement') canvasElement!: ElementRef<HTMLCanvasElement>;

  private faceMesh: FaceMesh | null = null;
  private camera: Camera | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private canvasCtx: CanvasRenderingContext2D | null = null;
  private offscreenCanvas: OffscreenCanvas | null = null;
  private offscreenCtx: OffscreenCanvasRenderingContext2D | null = null;
  private mediaPipeLoaded = false;


  // Performance optimization: Frame queue
  private frameQueue: Array<{
    videoElement: HTMLVideoElement;
    timestamp: number;
    priority: 'high' | 'normal' | 'low';
  }> = [];
  private isProcessingQueue = false;
  private frameProcessor: AbortController | null = null;
  private animationFrameId: number | null = null;


  // Performance optimization: Object pooling
  private imageDataPool: ImageData[] = [];


  // Performance monitoring
  private performanceMonitor = {
    frameProcessingTimes: [] as number[],
    lastProcessingTime: 0,
    averageProcessingTime: 0,
    fps: 0
  };




  private frameSkipCounter = 0;
  private shouldSkipFrames = false;
  private frameCount = 0;

  private frameCount = 0;

  // WASM abort recovery
  private wasmAbortRetryCount = 0;


  // Circuit breaker for frame processing errors
  private consecutiveFrameErrors = 0;
  private readonly MAX_CONSECUTIVE_ERRORS = 10;
  private errorCircuitBreakerActive = false;


  private isTracking = new BehaviorSubject<boolean>(false);
  private eyeTrackingData = new BehaviorSubject<EyeTrackingData>({
    isLookingAtScreen: true,
    gazeDirection: { x: 0, y: 0 },
    faceDetected: false,
    multipleFaces: false,
    eyesOpen: true,
    confidence: 0,
    consecutiveGazeDirectionFrames: 0,
    gazeDirectionViolation: 'none'
  });

  private eyeClosedFrames = 0;
  private eyeOpenFrames = 0;
  private isBlinking = false;
  private blinkHistory: boolean[] = [];
  private readonly BLINK_HISTORY_SIZE = EYETRACKING_CONFIG.BLINK.HISTORY_SIZE;


  private lastDataProcessTime = 0;
  private lastViolationCheckTime = 0;
  private lastAnalysisTime = 0;
  private lastWarningTime = 0;
  private lastViolationTime = 0;
  private lastGazeDirectionViolationTime = 0;
  private readonly WARNING_COOLDOWN = EYETRACKING_CONFIG.GAZE.WARNING_COOLDOWN;


  private isCalibrated = false;
  private calibrationFrames = 0;
  private readonly CALIBRATION_FRAMES = EYETRACKING_CONFIG.CALIBRATION.FRAMES;
  private centerGaze = { x: 0.5, y: 0.5 };
  private gazeCalibrationSamples: { x: number; y: number }[] = [];


  // Use configuration constants instead of magic numbers
  private readonly HORIZONTAL_GAZE_THRESHOLD = EYETRACKING_CONFIG.GAZE.HORIZONTAL_THRESHOLD;
  private readonly VERTICAL_GAZE_THRESHOLD = EYETRACKING_CONFIG.GAZE.VERTICAL_THRESHOLD;
  private readonly HEAD_TURN_THRESHOLD = EYETRACKING_CONFIG.HEAD_POSE.TURN_THRESHOLD;
  private readonly EYE_ASPECT_RATIO_THRESHOLD = EYETRACKING_CONFIG.BLINK.ASPECT_RATIO_THRESHOLD;
  private readonly BLINK_CONFIDENCE_THRESHOLD = EYETRACKING_CONFIG.BLINK.CONFIDENCE_THRESHOLD;
  private readonly MAX_BLINK_FRAMES = EYETRACKING_CONFIG.BLINK.MAX_BLINK_FRAMES;
  private readonly MIN_OPEN_FRAMES = EYETRACKING_CONFIG.BLINK.MIN_OPEN_FRAMES;


  // Gaze direction violation thresholds
  private readonly GAZE_DIRECTION_VIOLATION_THRESHOLD = EYETRACKING_CONFIG.GAZE.DIRECTION_VIOLATION_THRESHOLD;
  private readonly GAZE_DIRECTION_VIOLATION_FRAMES = EYETRACKING_CONFIG.GAZE.DIRECTION_VIOLATION_FRAMES;
  private readonly GAZE_DIRECTION_WARNING_COOLDOWN = EYETRACKING_CONFIG.GAZE.WARNING_COOLDOWN;


  // Calibration and stability tracking
  private calibrationData: { x: number; y: number }[] = [];
  private calibrationCenter: { x: number; y: number } = { x: 0, y: 0 };
  private readonly CALIBRATION_SAMPLES = EYETRACKING_CONFIG.CALIBRATION.SAMPLES;
  private readonly CALIBRATION_THRESHOLD_MULTIPLIER = EYETRACKING_CONFIG.CALIBRATION.THRESHOLD_MULTIPLIER;


  // Head-pose based violation thresholds with hysteresis (degrees)
  private readonly HEAD_YAW_VIOLATION_DEG_ENTER = EYETRACKING_CONFIG.HEAD_POSE.YAW_VIOLATION_DEG_ENTER;
  private readonly HEAD_YAW_VIOLATION_DEG_EXIT = EYETRACKING_CONFIG.HEAD_POSE.YAW_VIOLATION_DEG_EXIT;
  private readonly HEAD_PITCH_VIOLATION_DEG_ENTER = EYETRACKING_CONFIG.HEAD_POSE.PITCH_VIOLATION_DEG_ENTER;
  private readonly HEAD_PITCH_VIOLATION_DEG_EXIT = EYETRACKING_CONFIG.HEAD_POSE.PITCH_VIOLATION_DEG_EXIT;
  private readonly HEAD_PITCH_UP_VIOLATION_DEG_ENTER = EYETRACKING_CONFIG.HEAD_POSE.PITCH_UP_VIOLATION_DEG_ENTER;
  private readonly HEAD_PITCH_UP_VIOLATION_DEG_EXIT = EYETRACKING_CONFIG.HEAD_POSE.PITCH_UP_VIOLATION_DEG_EXIT;
  private readonly HEAD_DIRECTION_VIOLATION_FRAMES = EYETRACKING_CONFIG.HEAD_POSE.DIRECTION_VIOLATION_FRAMES;


  private dataProcessingInterval: any;
  private trackingInterval: any;
  private animationFrame: any;


  // Processing cadence and temporal smoothing
  private PROCESSING_INTERVAL_MS: number = EYETRACKING_CONFIG.PROCESSING.INTERVAL_MS; // Can be adjusted adaptively
  private readonly SMOOTHING_ALPHA = EYETRACKING_CONFIG.PROCESSING.SMOOTHING_ALPHA;
  private readonly HEAD_SMOOTHING_ALPHA = EYETRACKING_CONFIG.PROCESSING.HEAD_SMOOTHING_ALPHA;
  private smoothedGazeDirection: { x: number; y: number } = { x: 0, y: 0 };
  private smoothedHeadPose: { yaw: number; pitch: number } = { yaw: 0, pitch: 0 };


  // Eye-corner proximity (extreme eye movement) detection
  private readonly EYE_CORNER_PROXIMITY_THRESHOLD = EYETRACKING_CONFIG.EYE_CORNER.PROXIMITY_THRESHOLD;
  private readonly EYE_CORNER_DURATION_MS = EYETRACKING_CONFIG.EYE_CORNER.DURATION_MS;
  private readonly EYE_CORNER_WARNING_COOLDOWN = EYETRACKING_CONFIG.EYE_CORNER.WARNING_COOLDOWN;
  private extremeEyeCornerActive: boolean = false;
  private extremeEyeCornerStartTime: number = 0;
  private lastEyeCornerWarningTime: number = 0;
  public showWarning: boolean = false;
  public currentWarning: string = '';
  public showCalibrationMessage: boolean = false;
  public calibrationMessage: string = '';


  private faceMetrics$ = new BehaviorSubject<FaceMetrics | null>(null);


  private detectionQuality = {
    frameCount: 0,
    frameRate: 0,
    lastFrameTime: 0,
    averageProcessingTime: 0
  };


  private consecutiveFramesLookingAway = 0;
  private isFaceDetected = false;
  private consecutiveViolations = 0;
  private totalViolations = 0;
  private consecutiveFramesNoFace = 0;
  private consecutiveFramesMultipleFaces = 0;
  private multipleFaceWarningActive = false;
  private noFaceWarningActive = false;


  // Gaze direction violation tracking
  private consecutiveFramesLookingUp = 0;
  private consecutiveFramesLookingDown = 0;
  private consecutiveFramesLookingLeft = 0;
  private consecutiveFramesLookingRight = 0;
  private lastGazeDirectionWarningTime = 0;
  private lastMediaPipeProcessTime = 0; // Throttle MediaPipe processing


  private currentVideoElement: HTMLVideoElement | null = null;


  public isTracking$ = this.isTracking.asObservable();
  public eyeTrackingData$ = this.eyeTrackingData.asObservable();

  // NO CDN dependency - uses MediaPipe service with npm packages
  private subscriptions: Subscription[] = [];

  constructor(
    private botViolationTrackingService: BotViolationTrackingService,
    private mediaPipeService: MediaPipeService,
    private faceDetectionWorker: FaceDetectionWorkerService,
    private ngZone: NgZone,
    // @ts-ignore - Decorator syntax is valid here
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  async ngOnInit(): Promise<void> {
    // Initialize MediaPipe from npm package via service (NO CDN)
    if (isPlatformBrowser(this.platformId)) {
      try {
        await this.mediaPipeService.initialize({
          maxNumFaces: EYETRACKING_CONFIG.FACE_DETECTION.MAX_FACES,
          refineLandmarks: MEDIAPIPE_CONFIG.DETECTION.REFINE_LANDMARKS,
          minDetectionConfidence: MEDIAPIPE_CONFIG.EYETRACKING.MIN_DETECTION_CONFIDENCE,
          minTrackingConfidence: MEDIAPIPE_CONFIG.EYETRACKING.MIN_TRACKING_CONFIDENCE
        });


        this.faceMesh = this.mediaPipeService.getInstance();
        this.mediaPipeLoaded = !!this.faceMesh;


        if (this.faceMesh) {
          this.faceMesh.onResults(this.onFaceMeshResults.bind(this));
        }
      } catch (error) {
        console.error('MediaPipe initialization failed:', error);
        this.mediaPipeLoaded = false;
      }


      // Initialize worker service for fallback detection
      try {
        await this.faceDetectionWorker.initialize();
        this.faceDetectionWorker.detectionResults$.subscribe(result => {
          this.handleFaceDetectionResult(result);
        });
      } catch (error) {
        console.error('Face detection worker initialization failed:', error);
      }
    }


    // Initialize session with proper validation and debugging
    this.initializeViolationTrackingSession();
  }

  private initializeViolationTrackingSession(): void {

    if (this.candidateId && this.sessionId && this.interviewScheduleID) {
      try {
        this.botViolationTrackingService.initializeSession(
          Number(this.interviewScheduleID),
          Number(this.userID || this.candidateId),
          Number(this.candidateId),
          Number(this.sessionId)
        );
      } catch (error) {
      } catch (error) {
      }
    } else {
    }
  }

  ngOnDestroy(): void {
    this.stopTracking();


    // Cleanup async processors
    if (this.frameProcessor) {
      this.frameProcessor.abort();
      this.frameProcessor = null;
    }

    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }


    // Cleanup MediaPipe via service
    if (this.mediaPipeService.isInitialized()) {
      this.mediaPipeService.cleanup();
    }


    // Terminate worker
    this.faceDetectionWorker.terminate();


    if (this.botViolationTrackingService.isSessionActive()) {
      this.botViolationTrackingService.endSession('PANEL_CLOSED');
    }
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  // Emergency method to prevent page unresponsive
  public emergencyStopDetection(): void {


    // Stop all detection processes
    if (this.dataProcessingInterval) {
      clearInterval(this.dataProcessingInterval);
      this.dataProcessingInterval = null;
    }


    // Stop MediaPipe camera
    if (this.camera) {
      try {
        this.camera.stop();
        this.camera = null;
      } catch (error) {
      }
    }


    // Stop face mesh via service
    if (this.mediaPipeService.isInitialized()) {
      this.mediaPipeService.cleanup();
      this.faceMesh = null;
      this.faceMesh = null;
    }


    // Terminate worker
    this.faceDetectionWorker.terminate();


    // Reset tracking state
    this.isTracking.next(false);
    this.mediaPipeLoaded = false;
  }

  // Method to restart detection with ultra-light settings
  public restartDetectionLight(): void {



    // Use minimal detection only
    this.dataProcessingInterval = setInterval(() => {
      this.processFallbackFaceDetection();
    }, 10000); // Very light detection every 10 seconds


  }

  private isStartingTracking = false;

  private isStartingTracking = false;

  public async startTracking(videoElement: HTMLVideoElement): Promise<void> {
    // Prevent multiple simultaneous tracking starts
    if (this.isStartingTracking || this.isTracking.value) {
      console.warn('Tracking already starting or active, skipping duplicate call');
      return;
    }

    // Prevent multiple simultaneous tracking starts
    if (this.isStartingTracking || this.isTracking.value) {
      console.warn('Tracking already starting or active, skipping duplicate call');
      return;
    }

    if (!this.isEnabled) {
      console.warn('Eye tracking is disabled');
      return;
    }

    this.isStartingTracking = true;

    try {
      // Validate video element first
      if (!this.validateVideoElement(videoElement)) {
        // Wait for video to be ready
        await this.waitForVideoReady(videoElement);
      }
    this.isStartingTracking = true;

    try {
      // Validate video element first
      if (!this.validateVideoElement(videoElement)) {
        // Wait for video to be ready
        await this.waitForVideoReady(videoElement);
      }

      // Final validation after waiting
      if (!this.validateVideoElement(videoElement)) {
        console.error('Video element validation failed after waiting. Starting with fallback detection only.');
        // Don't proceed with MediaPipe if video is not stable
        return;
      }
      // Final validation after waiting
      if (!this.validateVideoElement(videoElement)) {
        console.error('Video element validation failed after waiting. Starting with fallback detection only.');
        // Don't proceed with MediaPipe if video is not stable
        return;
      }

      this.currentVideoElement = videoElement;


      this.createTrackingCanvas();


      if (!this.canvas || !this.canvasCtx) {
        console.error('Failed to create tracking canvas');
        return;
      }

      this.canvas.width = videoElement.videoWidth || 640;
      this.canvas.height = videoElement.videoHeight || 480;

      this.isTracking.next(true);
      this.startCalibration();

      // Wait a bit more to ensure video is completely stable before starting MediaPipe
      await new Promise(resolve => setTimeout(resolve, 500));

      // Final validation before starting MediaPipe
      if (!this.validateVideoElement(videoElement)) {
        console.warn('Video element validation failed after delay. Will retry when video is ready.');
        // Set up a retry mechanism
        const retryMediaPipeStart = async () => {
          if (this.validateVideoElement(videoElement) && this.mediaPipeLoaded && this.faceMesh) {
            await this.forceStartMediaPipeProcessing();
          } else {
            setTimeout(retryMediaPipeStart, 1000);
          }
        };
        setTimeout(retryMediaPipeStart, 1000);
      } else {
        // Try to start MediaPipe processing only if video is ready AND MediaPipe is loaded
        if (this.mediaPipeLoaded && this.faceMesh) {
          await this.forceStartMediaPipeProcessing();
        } else {
      // Wait a bit more to ensure video is completely stable before starting MediaPipe
      await new Promise(resolve => setTimeout(resolve, 500));

      // Final validation before starting MediaPipe
      if (!this.validateVideoElement(videoElement)) {
        console.warn('Video element validation failed after delay. Will retry when video is ready.');
        // Set up a retry mechanism
        const retryMediaPipeStart = async () => {
          if (this.validateVideoElement(videoElement) && this.mediaPipeLoaded && this.faceMesh) {
            await this.forceStartMediaPipeProcessing();
          } else {
            setTimeout(retryMediaPipeStart, 1000);
          }
        };
        setTimeout(retryMediaPipeStart, 1000);
      } else {
        // Try to start MediaPipe processing only if video is ready AND MediaPipe is loaded
        if (this.mediaPipeLoaded && this.faceMesh) {
          await this.forceStartMediaPipeProcessing();
        } else {
        console.warn('MediaPipe not ready. FaceMesh:', !!this.faceMesh, 'MediaPipeLoaded:', this.mediaPipeLoaded, 'VideoValid:', this.validateVideoElement(videoElement));
          // Try to initialize MediaPipe if not loaded
          if (!this.mediaPipeLoaded) {
            try {
              await this.forceInitializeMediaPipe();
              // Wait for MediaPipe to be ready
              await new Promise(resolve => setTimeout(resolve, 300));
              if (this.mediaPipeLoaded && this.faceMesh && this.validateVideoElement(videoElement)) {
                await this.forceStartMediaPipeProcessing();
              }
            } catch (error) {
              console.error('Failed to initialize MediaPipe:', error);
            }
          // Try to initialize MediaPipe if not loaded
          if (!this.mediaPipeLoaded) {
            try {
              await this.forceInitializeMediaPipe();
              // Wait for MediaPipe to be ready
              await new Promise(resolve => setTimeout(resolve, 300));
              if (this.mediaPipeLoaded && this.faceMesh && this.validateVideoElement(videoElement)) {
                await this.forceStartMediaPipeProcessing();
              }
            } catch (error) {
              console.error('Failed to initialize MediaPipe:', error);
            }
          }
        }
      }

      // Non-blocking processing interval to prevent freezing
      this.dataProcessingInterval = setInterval(() => {
        // Use setTimeout to make processing non-blocking
        setTimeout(() => {
          this.processFallbackFaceDetection();
        }, 0);
      }, 5000); // Increased to 5 seconds to prevent blinking


    } catch (error) {
      console.error('Error starting eye tracking:', error);
    } finally {
      this.isStartingTracking = false;
    } finally {
      this.isStartingTracking = false;
    }
  }

  public async startTrackingWithRetry(videoElement: HTMLVideoElement, maxRetries: number = 3): Promise<void> {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        await this.startTracking(videoElement);


        if (this.isTracking.value) {
          return;
        } else {

        }
      } catch (error) {

      }


      if (attempt < maxRetries) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }



  }

  private createTrackingCanvas(): void {
    try {
      this.canvas = document.createElement('canvas');
      this.canvas.style.display = 'none';
      this.canvas.style.position = 'absolute';
      this.canvas.style.top = '0';
      this.canvas.style.left = '0';
      this.canvas.style.pointerEvents = 'none';
      this.canvas.style.visibility = 'hidden'; // Additional optimization to prevent blinking


      document.body.appendChild(this.canvas);

      this.canvasCtx = this.canvas.getContext('2d', {

      this.canvasCtx = this.canvas.getContext('2d', {
        willReadFrequently: true, // Optimize for frequent readback operations
        alpha: false // Disable alpha channel for better performance
      });


      if (this.canvasCtx) {
        // Optimize canvas context for better performance
        this.canvasCtx.imageSmoothingEnabled = false;
        this.canvasCtx.imageSmoothingQuality = 'low';
      } else {
      }
    } catch (error) {

    }
  }

  private async waitForVideoReady(videoElement: HTMLVideoElement, maxWaitTime: number = 10000): Promise<void> {
    return new Promise((resolve, reject) => {
      const startTime = Date.now();
      let eventListenersAdded = false;


      const cleanup = () => {
        if (eventListenersAdded) {
          videoElement.removeEventListener('loadedmetadata', onReady);
          videoElement.removeEventListener('loadeddata', onReady);
          videoElement.removeEventListener('canplay', onReady);
        }
      };


      const onReady = () => {
        if (this.validateVideoElement(videoElement)) {
          cleanup();
          resolve();
        }
      };


      const checkVideo = () => {
        if (this.validateVideoElement(videoElement)) {
          cleanup();
          resolve();
          return;
        }


        // Add event listeners if not already added
        if (!eventListenersAdded && videoElement) {
          videoElement.addEventListener('loadedmetadata', onReady);
          videoElement.addEventListener('loadeddata', onReady);
          videoElement.addEventListener('canplay', onReady);
          eventListenersAdded = true;
        }


        if (Date.now() - startTime > maxWaitTime) {
          cleanup();
          console.warn('Video ready timeout after', maxWaitTime, 'ms. Current state:', {
            readyState: videoElement.readyState,
            videoWidth: videoElement.videoWidth,
            videoHeight: videoElement.videoHeight,
            srcObject: !!videoElement.srcObject
          });
          resolve(); // Resolve anyway to proceed with fallback
          return;
        }


        setTimeout(checkVideo, 100);
      };


      checkVideo();
    });
  }

  private validateVideoElement(videoElement: HTMLVideoElement): boolean {
    if (!videoElement) {
      return false;
    }

    if (!videoElement.srcObject && !videoElement.src) {
      return false;
    }

    // Strict validation for MediaPipe - must have valid dimensions
    if (videoElement.videoWidth === 0 || videoElement.videoHeight === 0) {
      return false; // Don't log repeatedly - only log when actually needed
    }

    // Require readyState >= 3 (HAVE_FUTURE_DATA) for stable processing
    // This prevents flickering caused by processing frames before video is stable
    if (videoElement.readyState < 3) {
      return false; // Don't log repeatedly - only log when actually needed
    }

    // Require readyState >= 3 (HAVE_FUTURE_DATA) for stable processing
    // This prevents flickering caused by processing frames before video is stable
    if (videoElement.readyState < 3) {
      return false;
    }

    // Ensure minimum dimensions for MediaPipe
    if (videoElement.videoWidth < 64 || videoElement.videoHeight < 64) {
      return false;
    }

    return true;
  }

  stopTracking(): void {
    this.isTracking.next(false);
    this.showCalibrationMessage = false;
    this.isMediaPipeProcessingActive = false;
    this.isMediaPipeProcessingStarting = false;
    this.isStartingTracking = false;
    this.isMediaPipeProcessingActive = false;
    this.isMediaPipeProcessingStarting = false;
    this.isStartingTracking = false;

    if (this.camera) {
      try {
        this.camera.stop();
        this.camera = null;
      } catch (error) {
      }
    }


    // Cleanup via service (no direct faceMesh access)
    if (this.mediaPipeService.isInitialized()) {
      try {
        this.mediaPipeService.cleanup();
        this.faceMesh = null;
      } catch (error) {
        console.error('Error cleaning up MediaPipe:', error);
      }
    }


    if (this.trackingInterval) {
      clearInterval(this.trackingInterval);
      this.trackingInterval = null;
    }


    if (this.dataProcessingInterval) {
      clearInterval(this.dataProcessingInterval);
      this.dataProcessingInterval = null;
    }

    this.consecutiveFramesLookingAway = 0;
    this.consecutiveFramesNoFace = 0;
    this.consecutiveFramesMultipleFaces = 0;

    // Reset gaze direction violation counters
    this.consecutiveFramesLookingUp = 0;
    this.consecutiveFramesLookingDown = 0;
    this.consecutiveFramesLookingLeft = 0;
    this.consecutiveFramesLookingRight = 0;
    this.lastGazeDirectionWarningTime = 0;

    if (this.canvas && this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
      this.canvas = null;
      this.canvasCtx = null;
    }

    if (this.candidateId && this.sessionId) {
    }
  }

  // CDN loading methods removed - now using npm packages via MediaPipeService

  public isMediaPipeReady(): boolean {
    return this.mediaPipeLoaded && !!this.faceMesh;
  }


  public checkVideoElementStatus(): any {
    if (!this.currentVideoElement) {
      return { available: false, error: 'No video element set' };
    }

    const video = this.currentVideoElement;
    return {
      available: true,
      videoWidth: video.videoWidth,
      videoHeight: video.videoHeight,
      readyState: video.readyState,
      paused: video.paused,
      ended: video.ended,
      currentTime: video.currentTime,
      duration: video.duration,
      src: video.src,
      srcObject: !!video.srcObject
    };
  }

  public setPreloadedMediaPipe(preloadedFaceMesh: any): void {
    // Backward compatibility: accept preloaded instance but prefer service
    if (preloadedFaceMesh) {
      this.faceMesh = preloadedFaceMesh;
      if (this.faceMesh) {
        this.faceMesh.onResults(this.onFaceMeshResults.bind(this));
        this.faceMesh.onResults(this.onFaceMeshResults.bind(this));
      }
      this.mediaPipeLoaded = true;
    }
  }

  public getMediaPipeStatus(): any {
    return {
      mediaPipeLoaded: this.mediaPipeLoaded,
      faceMesh: !!this.faceMesh,
      isTracking: this.isTracking.value,
      isEnabled: this.isEnabled,
      canvas: !!this.canvas,
      canvasCtx: !!this.canvasCtx,
      serviceInitialized: this.mediaPipeService.isInitialized(),
      workerReady: this.faceDetectionWorker.isReady()
    };
  }

  public async forceInitializeMediaPipe(): Promise<void> {
    try {
      await this.mediaPipeService.initialize();
      this.faceMesh = this.mediaPipeService.getInstance();
      this.mediaPipeLoaded = !!this.faceMesh;
      if (this.faceMesh) {
        this.faceMesh.onResults(this.onFaceMeshResults.bind(this));
      }
    } catch (error) {
      console.error('Failed to force initialize MediaPipe:', error);
      this.mediaPipeLoaded = false;
    }
  }

  // Attempt to gracefully recover when WASM pipeline aborts
  private async recoverMediaPipeAfterAbort(): Promise<void> {
    if (this.wasmAbortRetryCount >= MEDIAPIPE_CONFIG.WASM_RECOVERY.MAX_RETRIES) {
      console.error('MediaPipe WASM abort: Max retries reached. Falling back to canvas detection.');
      this.mediaPipeLoaded = false;
      return;
    }


    try {
      const delay = MEDIAPIPE_CONFIG.WASM_RECOVERY.RETRY_DELAYS[this.wasmAbortRetryCount];
      console.warn(`MediaPipe WASM abort: Retrying in ${delay}ms (attempt ${this.wasmAbortRetryCount + 1}/${MEDIAPIPE_CONFIG.WASM_RECOVERY.MAX_RETRIES})`);


      await new Promise(resolve => setTimeout(resolve, delay));


      this.mediaPipeLoaded = false;
      if (this.faceMesh) {
        try {
          this.faceMesh.close();
        } catch (e) {
          console.error('Error closing MediaPipe on retry:', e);
        }
        this.faceMesh = null;
      }


      // Reinitialize via service
      await this.mediaPipeService.initialize();
      this.faceMesh = this.mediaPipeService.getInstance();


      if (this.faceMesh) {
        this.faceMesh.onResults(this.onFaceMeshResults.bind(this));
        this.mediaPipeLoaded = true;
      }


      if (this.mediaPipeLoaded && this.currentVideoElement) {
        await this.forceStartMediaPipeProcessing();
        this.wasmAbortRetryCount = 0; // Reset on success
      }
    } catch (e) {
      this.wasmAbortRetryCount++;
      console.error(`MediaPipe recovery attempt ${this.wasmAbortRetryCount} failed:`, e);
    }
  }

  /**
   * Queue frame for async processing (performance optimization)
   */
  private queueFrame(videoElement: HTMLVideoElement): void {
    // Only queue if video element is valid and processing is active
    if (!this.isMediaPipeProcessingActive || !this.validateVideoElement(videoElement)) {
      return; // Don't queue invalid frames - prevents flickering
    }

    // Only queue if video element is valid and processing is active
    if (!this.isMediaPipeProcessingActive || !this.validateVideoElement(videoElement)) {
      return; // Don't queue invalid frames - prevents flickering
    }

    if (this.frameQueue.length >= EYETRACKING_CONFIG.FRAME_QUEUE.MAX_SIZE) {
      // Remove oldest low-priority frame
      const lowPriorityIndex = this.frameQueue.findIndex(f => f.priority === 'low');
      if (lowPriorityIndex >= 0) {
        this.frameQueue.splice(lowPriorityIndex, 1);
      } else {
        this.frameQueue.shift(); // Remove oldest
      }
    }

    // Determine priority based on violation state
    const priority = this.hasActiveViolation() ? 'high' : 'normal';

    this.frameQueue.push({
      videoElement,
      timestamp: Date.now(),
      priority
    });
  }

  /**
   * Start async frame processor with adaptive throttling (performance optimization)
   */
  private startAsyncFrameProcessor(): void {
    if (this.isProcessingQueue) {
      return;
    }

    const processQueue = async () => {
      if (this.isProcessingQueue || this.frameQueue.length === 0 || !this.isTracking.value) {
        return;
      }

      this.isProcessingQueue = true;

      try {
        // Sort by priority and timestamp
        this.frameQueue.sort((a, b) => {
          if (a.priority !== b.priority) {
            return a.priority === 'high' ? -1 : 1;
          }
          return a.timestamp - b.timestamp;
        });

        const frame = this.frameQueue.shift();

        // Skip processing if circuit breaker is active, frame is invalid, or processing is not active
        const shouldSkipFrame = !this.isMediaPipeProcessingActive ||
          this.errorCircuitBreakerActive ||
          !frame ||
          !this.faceMesh ||
          !this.validateVideoElement(frame.videoElement);


        // Skip processing if circuit breaker is active, frame is invalid, or processing is not active
        const shouldSkipFrame = !this.isMediaPipeProcessingActive ||
          this.errorCircuitBreakerActive ||
          !frame ||
          !this.faceMesh ||
          !this.validateVideoElement(frame.videoElement);

        if (this.errorCircuitBreakerActive) {
          console.warn('⚠️ Skipping frame processing: Circuit breaker active');
        }

        if (!this.isMediaPipeProcessingActive) {
          return; // Exit early if processing was stopped
        }


        if (!this.isMediaPipeProcessingActive) {
          return; // Exit early if processing was stopped
        }

        if (!shouldSkipFrame && frame) {
          // Process with abort controller for cancellation
          this.frameProcessor = new AbortController();


          try {
            const startTime = performance.now();
            // Use async processing with timeout (longer timeout for dev/prod servers)
            // Increased timeout: 10s for initial frames, 5s after warmup to handle slower servers
            const timeoutMs = this.performanceMonitor.frameProcessingTimes.length < 10 ? 10000 : 5000;
            await Promise.race([
              this.processMediaPipeFrame(frame.videoElement),
              this.createTimeoutPromise(timeoutMs)
            ]);


            // Monitor performance
            const processingTime = performance.now() - startTime;
            this.updatePerformanceMetrics(processingTime);


            // Reset error counter on success
            this.consecutiveFrameErrors = 0;
          } catch (error) {
            if (!this.frameProcessor?.signal.aborted) {
              this.consecutiveFrameErrors++;


              console.error('❌ Frame processing error:', {
                error: error,
                errorMessage: error instanceof Error ? error.message : String(error),
                errorStack: error instanceof Error ? error.stack : undefined,
                faceMeshLoaded: this.mediaPipeLoaded,
                faceMeshInstance: !!this.faceMesh,
                videoReady: this.validateVideoElement(frame.videoElement),
                consecutiveErrors: this.consecutiveFrameErrors
              });


              // Circuit breaker: Stop processing if too many consecutive errors
              if (this.consecutiveFrameErrors >= this.MAX_CONSECUTIVE_ERRORS && !this.errorCircuitBreakerActive) {
                this.errorCircuitBreakerActive = true;
                console.error('🔴 Circuit breaker triggered: Too many consecutive frame processing errors. Attempting full MediaPipe reinitialization...');


                // Try to recover
                this.consecutiveFrameErrors = 0;
                this.recoverMediaPipeAfterAbort().then(() => {
                  this.errorCircuitBreakerActive = false;
                }).catch((err) => {
                  console.error('❌ MediaPipe recovery failed:', err);
                  this.errorCircuitBreakerActive = false;
                });
              }
            }
          } finally {
            this.frameProcessor = null;
          }
        }
      } catch (error) {
        console.error('Queue processing error:', error);
      } finally {
        this.isProcessingQueue = false;
      }
    };

    // Adaptive processing interval based on queue size and performance
    const getProcessingInterval = () => {
      const queueSize = this.frameQueue.length;
      const avgTime = this.performanceMonitor.averageProcessingTime;


      // Aggressive throttling when queue is backing up
      if (queueSize >= EYETRACKING_CONFIG.FRAME_QUEUE.MAX_SIZE) return 33;  // Clear queue fast
      if (queueSize > 1) return 66;  // Moderate speed


      // CPU-based adaptive throttling
      if (avgTime > 100) return 150;  // Very slow device → 6-7 FPS
      if (avgTime > 80) return 133;   // Slow device → 7-8 FPS
      if (avgTime > 50) return 100;   // Medium device → 10 FPS


      return this.PROCESSING_INTERVAL_MS; // Default (100ms = 10 FPS)
    };

    // Process with requestAnimationFrame for smooth scheduling
    const scheduleNextProcess = () => {
      if (!this.isTracking.value) return;

      requestAnimationFrame(async () => {
        await processQueue();
        if (this.isTracking.value) {
          setTimeout(scheduleNextProcess, getProcessingInterval());
        }
      });
    };

    scheduleNextProcess();
  }

  /**
   * Process MediaPipe frame asynchronously (performance optimization)
   */
  private async processMediaPipeFrame(videoElement: HTMLVideoElement): Promise<void> {
    if (!this.faceMesh || this.frameProcessor?.signal.aborted) {
      return;
    }

    const now = Date.now();
    if (now - this.lastMediaPipeProcessTime < this.PROCESSING_INTERVAL_MS) {
      return;
    }

    // Performance optimization: Skip frames when CPU is under heavy load
    if (EYETRACKING_CONFIG.PERFORMANCE.SKIP_FRAMES_ON_HIGH_LOAD) {
      const avgProcessingTime = this.performanceMonitor.averageProcessingTime;


      if (avgProcessingTime > EYETRACKING_CONFIG.PERFORMANCE.HIGH_LOAD_THRESHOLD_MS) {
        this.frameSkipCounter++;
        // Skip 2 out of 3 frames when under load
        if (this.frameSkipCounter % 3 !== 0) {
          return;
        }
      } else {
        this.frameSkipCounter = 0; // Reset when performance is good
      }
    }

    this.lastMediaPipeProcessTime = now;


    // Validate video element first
    if (!this.validateVideoElement(videoElement)) {
      console.warn('⚠️ Video element not valid, skipping frame');
      return;
    }

    // Check if faceMesh is available and properly initialized
    if (!this.faceMesh) {
      console.error('❌ FaceMesh instance is null when trying to send frame');
      throw new Error('FaceMesh instance is null');
    }

    // Validate MediaPipe is fully initialized - check for WASM module
    // MediaPipe may throw "Cannot read properties of undefined (reading 'buffer')" if WASM isn't ready
    if (!this.mediaPipeLoaded || typeof (this.faceMesh as any).send !== 'function') {
      console.warn('⚠️ MediaPipe not fully initialized, skipping frame');
      throw new Error('MediaPipe not fully initialized');
    }

    try {
      // Send frame to MediaPipe
      await this.faceMesh.send({ image: videoElement });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      
      // Handle specific buffer error - MediaPipe WASM not ready
      if (errorMessage.includes('buffer') || errorMessage.includes('undefined')) {
        console.warn('⚠️ MediaPipe WASM not ready, will retry after reinitialization');
        // Don't log as error - this is recoverable
        // Try to reinitialize MediaPipe
        if (!this.isMediaPipeProcessingStarting) {
          this.isMediaPipeProcessingStarting = true;
          setTimeout(async () => {
            try {
              await this.recoverMediaPipeAfterAbort();
            } catch (recoveryError) {
              console.error('❌ MediaPipe recovery failed:', recoveryError);
            } finally {
              this.isMediaPipeProcessingStarting = false;
            }
          }, 1000);
        }
        throw new Error('MediaPipe WASM not ready');
      }

      console.error('❌ MediaPipe send() error:', {
        error: err,
        errorMessage: errorMessage,
        faceMeshLoaded: this.mediaPipeLoaded,
        videoState: {
          readyState: videoElement.readyState,
          videoWidth: videoElement.videoWidth,
          videoHeight: videoElement.videoHeight,
          srcObject: !!videoElement.srcObject
        }
      });

      if (errorMessage.includes('abort') || errorMessage.includes('Graph has errors') || errorMessage.includes('Failed to read file')) {
        console.warn('⚠️ Attempting MediaPipe recovery after error');
        await this.recoverMediaPipeAfterAbort();
      }


      throw err;
    }
  }

  /**
   * Create timeout promise for frame processing
   */
  private createTimeoutPromise(ms: number): Promise<never> {
    return new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Frame processing timeout')), ms);
    });
  }

  /**
   * Check if there's an active violation (for frame priority)
   */
  private hasActiveViolation(): boolean {
    return this.consecutiveFramesLookingAway > 0 ||
      this.consecutiveFramesNoFace > 0 ||
      this.consecutiveFramesMultipleFaces > 0;
      this.consecutiveFramesNoFace > 0 ||
      this.consecutiveFramesMultipleFaces > 0;
  }

  /**
   * Update performance metrics (adaptive throttling)
   */
  private updatePerformanceMetrics(processingTime: number): void {
    if (!EYETRACKING_CONFIG.PERFORMANCE.MONITORING_ENABLED) return;

    this.performanceMonitor.frameProcessingTimes.push(processingTime);


    // Keep smaller buffer (30 instead of 60) for faster adaptation
    if (this.performanceMonitor.frameProcessingTimes.length > 30) {
      this.performanceMonitor.frameProcessingTimes.shift();
    }

    const avgTime = this.performanceMonitor.frameProcessingTimes.reduce((a, b) => a + b, 0) /
      this.performanceMonitor.frameProcessingTimes.length;
      this.performanceMonitor.frameProcessingTimes.length;
    this.performanceMonitor.averageProcessingTime = avgTime;
    this.performanceMonitor.fps = 1000 / (avgTime || 1);

    // Performance logging every 100 frames
    if (this.frameCount % 100 === 0) {
  
  
    }

    // Adaptive throttling with more aggressive adjustments
    if (EYETRACKING_CONFIG.PERFORMANCE.ADAPTIVE_THROTTLING) {
      if (this.performanceMonitor.fps < EYETRACKING_CONFIG.PERFORMANCE.LOW_FPS_THRESHOLD) {
        // Reduce processing rate if FPS drops too low
        this.PROCESSING_INTERVAL_MS = Math.min(200, this.PROCESSING_INTERVAL_MS * 1.3);
        console.warn('⚠️ Low FPS detected, throttling to', this.PROCESSING_INTERVAL_MS, 'ms');
      } else if (this.performanceMonitor.fps > EYETRACKING_CONFIG.PERFORMANCE.HIGH_FPS_THRESHOLD) {
        // Increase processing rate if FPS is high (but keep minimum at 66ms)
        this.PROCESSING_INTERVAL_MS = Math.max(66, this.PROCESSING_INTERVAL_MS * 0.85);
      }
    }
  }

  /**
   * Handle face detection results from worker (fallback detection)
   */
  private handleFaceDetectionResult(result: FaceDetectionResult): void {
    const currentData = this.eyeTrackingData.value;
    const newData: EyeTrackingData = {
      ...currentData,
      faceDetected: result.faceDetected,
      confidence: result.confidence,
      gazeDirection: result.gazeDirection,
      isLookingAtScreen: result.faceDetected
    };

    if (result.faceDetected) {
      this.consecutiveFramesNoFace = 0;
      this.detectGazeDirectionViolations(result.gazeDirection);
    } else {
      this.consecutiveFramesNoFace++;
      if (this.consecutiveFramesNoFace > EYETRACKING_CONFIG.FACE_DETECTION.NO_FACE_FRAMES) {
        if (!this.noFaceWarningActive) {
          this.noFaceWarningActive = true;
          this.triggerWarning('No face detected. Please ensure your face is visible in the camera.');
          setTimeout(() => {
            this.noFaceWarningActive = false;
          }, EYETRACKING_CONFIG.FACE_DETECTION.WARNING_COOLDOWN);
        }
      }
    }

    this.eyeTrackingData.next(newData);
    this.checkAndTriggerWarnings();
  }

  private startCalibration(): void {
    this.isCalibrated = false;
    this.calibrationFrames = 0;
    this.gazeCalibrationSamples = [];
    this.calibrationData = []; // Reset calibration data

    this.showCalibrationMessage = true;
    this.calibrationMessage = 'Calibrating eye tracking… Please look at the center of the screen.';


    this.consecutiveFramesLookingAway = 0;
    this.consecutiveFramesNoFace = 0;
    this.consecutiveFramesMultipleFaces = 0;


    // Reset gaze direction violation counters
    this.consecutiveFramesLookingUp = 0;
    this.consecutiveFramesLookingDown = 0;
    this.consecutiveFramesLookingLeft = 0;
    this.consecutiveFramesLookingRight = 0;
    this.lastGazeDirectionWarningTime = 0;


    // Start calibration data collection
    setTimeout(() => {
      this.completeCalibration();
    }, 5000); // 5 second calibration period
  }

  private updateCalibration(gazeDirection: { x: number; y: number }): void {
    if (this.calibrationFrames < this.CALIBRATION_FRAMES) {
      this.gazeCalibrationSamples.push(gazeDirection);
      this.calibrationFrames++;


      // Also collect calibration data for our new system
      this.calibrationData.push(gazeDirection);


      if (this.calibrationFrames === this.CALIBRATION_FRAMES) {
        this.centerGaze = this.calculateAverageGaze(this.gazeCalibrationSamples);
        this.isCalibrated = true;
      }
    }
  }

  private completeCalibration(): void {
    this.showCalibrationMessage = false;
    if (this.calibrationData.length > 0) {
      // Calculate calibration center
      const sumX = this.calibrationData.reduce((sum, point) => sum + point.x, 0);
      const sumY = this.calibrationData.reduce((sum, point) => sum + point.y, 0);


      this.calibrationCenter = {
        x: sumX / this.calibrationData.length,
        y: sumY / this.calibrationData.length
      };


      this.isCalibrated = true;
    } else {
      // Fallback calibration
      this.calibrationCenter = { x: 0, y: 0 };
      this.isCalibrated = true;
    }
  }

  private calculateAverageGaze(samples: { x: number; y: number }[]): { x: number; y: number } {
    const sumX = samples.reduce((sum, sample) => sum + sample.x, 0);
    const sumY = samples.reduce((sum, sample) => sum + sample.y, 0);
    return {
      x: sumX / samples.length,
      y: sumY / samples.length
    };
  }

  private onFaceMeshResults(results: any): void {
    // Direct processing for better face detection
    if (!this.canvas || !this.canvasCtx || !this.isTracking.value) {
      return;
    }

    // Process directly without requestAnimationFrame for better detection
    this.processFaceMeshResultsSmoothly(results);
  }

  private processFaceMeshResultsSmoothly(results: any): void {
    // Increment frame counter for performance tracking
    this.frameCount++;


    // Skip canvas operations to prevent video flickering
    const currentData = this.eyeTrackingData.value;
    const newData: EyeTrackingData = { ...currentData };

    if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
      const faces = results.multiFaceLandmarks;


      newData.multipleFaces = faces.length > 1;
      newData.faceDetected = true;

      // Track face detection status
      if (!this.isFaceDetected) {
        this.isFaceDetected = true;
      }

      if (faces.length === 1) {
        const landmarks = faces[0];


        const gazeData = this.calculateProductionGaze(landmarks);

        // Temporal smoothing to reduce jitter
        this.smoothedGazeDirection = {
          x: this.SMOOTHING_ALPHA * this.smoothedGazeDirection.x + (1 - this.SMOOTHING_ALPHA) * gazeData.direction.x,
          y: this.SMOOTHING_ALPHA * this.smoothedGazeDirection.y + (1 - this.SMOOTHING_ALPHA) * gazeData.direction.y
        };
        this.smoothedHeadPose = {
          yaw: this.HEAD_SMOOTHING_ALPHA * this.smoothedHeadPose.yaw + (1 - this.HEAD_SMOOTHING_ALPHA) * gazeData.headPose.yaw,
          pitch: this.HEAD_SMOOTHING_ALPHA * this.smoothedHeadPose.pitch + (1 - this.HEAD_SMOOTHING_ALPHA) * gazeData.headPose.pitch
        };


        newData.gazeDirection = this.smoothedGazeDirection;
        newData.eyesOpen = gazeData.eyesOpen;
        newData.confidence = gazeData.confidence;
        newData.gazeDeviation = gazeData.gazeDeviation;
        newData.headPose = this.smoothedHeadPose;

        if (!this.isCalibrated) {
          this.updateCalibration(gazeData.direction);
        }

        this.updateAdvancedBlinkDetection(gazeData.eyesOpen, gazeData.confidence);


        // Performance optimization: Create smoothed gaze object once
        const smoothedGazeData = {
          ...gazeData,
          direction: this.smoothedGazeDirection,
          headPose: this.smoothedHeadPose
        };


        // For attentiveness, prefer head pose; gaze used secondarily
        newData.isLookingAtScreen = this.isLookingAtScreenProduction(smoothedGazeData) && !this.isBlinking;

        // Performance: Only check violations if confidence is high enough
        if (gazeData.confidence >= 0.6) {
          // Prefer head-pose-based detection to reduce eye-jitter false positives
          this.detectHeadDirectionViolations(this.smoothedHeadPose, gazeData.confidence, newData.faceDetected);
          // Also check eye-based gaze direction violations using smoothed gaze
          this.detectGazeDirectionViolations(this.smoothedGazeDirection);
          // Eye-corner proximity (sustained extreme eyeball to corner)
          this.checkExtremeEyeCorner(landmarks, this.smoothedGazeDirection);
        }

        if (!newData.isLookingAtScreen && newData.faceDetected && (newData.confidence >= 0.75)) {
          this.consecutiveFramesLookingAway++;
        } else {
          this.consecutiveFramesLookingAway = 0;
        }

        // Performance: Update face metrics less frequently (every 5 frames)
        if (this.frameCount % 5 === 0) {
          this.updateFaceMetrics(landmarks, gazeData);
        }

        this.consecutiveFramesNoFace = 0;
        this.consecutiveFramesMultipleFaces = 0;


      } else {
        // Enhanced multiple faces detection and warning - add threshold to prevent false positives
        this.consecutiveFramesMultipleFaces++;
        this.consecutiveFramesNoFace = 0;
        newData.isLookingAtScreen = false;


        // Only trigger warning if multiple faces persist for enough consecutive frames (15 frames = ~0.5 second at 30fps)
        if (!this.multipleFaceWarningActive && this.consecutiveFramesMultipleFaces > 15) {
          this.multipleFaceWarningActive = true;
          // Direct warning trigger for better responsiveness
          this.triggerWarning(`Multiple faces detected (${faces.length}). Please ensure only one person is visible.`);


          // Also emit violation for bot-interview component
          if (this.candidateId && this.sessionId && this.interviewScheduleID) {
            const isServiceSessionActive = this.botViolationTrackingService.isSessionActive();
            if (isServiceSessionActive) {
              this.captureEyeTrackingViolation(`Multiple faces detected (${faces.length}). Please ensure only one person is visible.`, 'multiple-faces');
            }
          }


          // Reset warning flag after 5 seconds
          setTimeout(() => {
            this.multipleFaceWarningActive = false;
          }, 5000);
        }
      }
    } else {
      // Enhanced no face detection logging
      newData.faceDetected = false;
      newData.multipleFaces = false;
      newData.isLookingAtScreen = false;
      newData.confidence = 0;


      // Track face detection status
      if (this.isFaceDetected) {
        this.isFaceDetected = false;
      }


      this.consecutiveFramesNoFace++;
      this.consecutiveFramesLookingAway = 0;
      this.consecutiveFramesMultipleFaces = 0;


      // Trigger no face warning if it persists - increased threshold to prevent false positives
      if (!this.noFaceWarningActive && this.consecutiveFramesNoFace > 30) { // ~1 second at 30fps
        this.noFaceWarningActive = true;
        // Direct warning trigger for better responsiveness
        this.triggerWarning('No face detected. Please ensure your face is visible in the camera.');


        // Also emit violation for bot-interview component
        if (this.candidateId && this.sessionId && this.interviewScheduleID) {
          const isServiceSessionActive = this.botViolationTrackingService.isSessionActive();
          if (isServiceSessionActive) {
            this.captureEyeTrackingViolation('No face detected. Please ensure your face is visible in the camera.', 'no-face');
          }
        }


        // Reset warning flag after 5 seconds
        setTimeout(() => {
          this.noFaceWarningActive = false;
        }, 5000);
      }
    }

    this.eyeTrackingData.next(newData);


    // Direct warning checking for better responsiveness
    this.checkAndTriggerWarnings();
  }

  /**
   * Check if iris is extremely close to eye corner for sustained duration (eye movement violation)
   */
  private checkExtremeEyeCorner(landmarks: any[], smoothedGaze: { x: number; y: number }): void {
    try {
      const proximity = this.computeEyeCornerProximity(landmarks);
      const now = Date.now();

      if (proximity >= this.EYE_CORNER_PROXIMITY_THRESHOLD) {
        if (!this.extremeEyeCornerActive) {
          this.extremeEyeCornerActive = true;
          this.extremeEyeCornerStartTime = now;
        }
        // If sustained for required duration and cooldown passed, warn user
        if ((now - this.extremeEyeCornerStartTime) >= this.EYE_CORNER_DURATION_MS &&
          (now - this.lastEyeCornerWarningTime) >= this.EYE_CORNER_WARNING_COOLDOWN &&
          (now - this.lastWarningTime) >= this.WARNING_COOLDOWN) {
          (now - this.lastEyeCornerWarningTime) >= this.EYE_CORNER_WARNING_COOLDOWN &&
          (now - this.lastWarningTime) >= this.WARNING_COOLDOWN) {
          this.triggerGazeDirectionWarning('Please look at the screen during the assessment.',
            smoothedGaze.x > 0 ? 'eye-corner-right' : (smoothedGaze.x < 0 ? 'eye-corner-left' : 'eye-corner-extreme'));
          this.lastEyeCornerWarningTime = now;
        }
      } else {
        // Reset when proximity is back to normal
        this.extremeEyeCornerActive = false;
        this.extremeEyeCornerStartTime = 0;
      }
    } catch {
      // No-op on errors to avoid affecting main flow
    }
  }

  /**
   * Returns max normalized horizontal iris-to-eye-center offset across both eyes (0..1 of half width)
   */
  private computeEyeCornerProximity(landmarks: any[]): number {
    // Left eye corners (MediaPipe): outer 33, inner 133; right eye corners: inner 362, outer 263
    const leftOuter = landmarks[33];
    const leftInner = landmarks[133];
    const rightInner = landmarks[362];
    const rightOuter = landmarks[263];
    const leftIrisIndices = [468, 469, 470, 471, 472];
    const rightIrisIndices = [473, 474, 475, 476, 477];

    if (!leftOuter || !leftInner || !rightInner || !rightOuter) return 0;

    const leftEyeCenter = { x: (leftOuter.x + leftInner.x) / 2, y: (leftOuter.y + leftInner.y) / 2 };
    const rightEyeCenter = { x: (rightInner.x + rightOuter.x) / 2, y: (rightInner.y + rightOuter.y) / 2 };

    const leftIrisCenter = this.getAveragePoint(landmarks, leftIrisIndices);
    const rightIrisCenter = this.getAveragePoint(landmarks, rightIrisIndices);

    const leftWidth = Math.abs(leftOuter.x - leftInner.x);
    const rightWidth = Math.abs(rightOuter.x - rightInner.x);
    if (leftWidth === 0 || rightWidth === 0) return 0;

    const leftOffset = Math.abs(leftIrisCenter.x - leftEyeCenter.x) / (leftWidth / 2);
    const rightOffset = Math.abs(rightIrisCenter.x - rightEyeCenter.x) / (rightWidth / 2);

    // Clamp to [0, 1.5] then normalize to [0,1] by min(1, value)
    const proximity = Math.min(1, Math.max(leftOffset, rightOffset));
    return proximity;
  }

  private processFaceLandmarks(landmarks: any[]): void {
    try {
      const leftEye = landmarks[33];
      const rightEye = landmarks[263];
      const nose = landmarks[1];


      if (leftEye && rightEye && nose) {
        const gazeDirection = this.calculateGazeDirection(leftEye, rightEye, nose);


        this.updateTrackingData({
          isLookingAtScreen: this.isLookingAtScreen(gazeDirection),
          gazeDirection: gazeDirection,
          faceDetected: true,
          multipleFaces: false,
          eyesOpen: true,
          confidence: 0.8,
          consecutiveGazeDirectionFrames: 0,
          gazeDirectionViolation: 'none'
        });


      }
    } catch (error) {
      console.error('Error processing face landmarks:', error);
    }
  }

  private calculateGazeDirection(leftEye: any, rightEye: any, nose: any): { x: number; y: number } {
    const eyeCenterX = (leftEye.x + rightEye.x) / 2;
    const eyeCenterY = (leftEye.y + rightEye.y) / 2;

    const normalizedX = (eyeCenterX - nose.x);
    const normalizedX = (eyeCenterX - nose.x);
    const normalizedY = (eyeCenterY - nose.y);


    return { x: normalizedX, y: normalizedY };
  }



  private isLookingAtScreen(gazeDirection: { x: number; y: number }): boolean {
    const xThreshold = 0.1;
    const yThreshold = 0.1;


    return Math.abs(gazeDirection.x) < xThreshold && Math.abs(gazeDirection.y) < yThreshold;
  }

  private drawFaceMesh(landmarks: any[]): void {
    if (!this.canvas || !this.canvasCtx) return;


    try {
      this.canvasCtx.strokeStyle = '#00FF00';
      this.canvasCtx.lineWidth = 2;


      for (let i = 0; i < landmarks.length - 1; i++) {
        const current = landmarks[i];
        const next = landmarks[i + 1];


        if (current && next) {
          this.canvasCtx.beginPath();
          this.canvasCtx.moveTo(current.x * this.canvas.width, current.y * this.canvas.height);
          this.canvasCtx.lineTo(next.x * this.canvas.width, next.y * this.canvas.height);
          this.canvasCtx.stroke();
        }
      }
    } catch (error) {
      console.error('Error drawing face mesh:', error);
    }
  }

  private updateTrackingData(data: EyeTrackingData): void {
    this.eyeTrackingData.next(data);
  }

  public checkMediaPipeDetection(): void {
  }

  public async testMediaPipeDetection(): Promise<void> {
  }

  public checkMediaPipeProcessing(): void {
  }

  private isMediaPipeProcessingStarting = false;
  private isMediaPipeProcessingActive = false;

  private isMediaPipeProcessingStarting = false;
  private isMediaPipeProcessingActive = false;

  public async forceStartMediaPipeProcessing(): Promise<void> {
    // Prevent multiple simultaneous initializations
    if (this.isMediaPipeProcessingStarting || this.isMediaPipeProcessingActive) {
      console.warn('MediaPipe processing already starting or active, skipping duplicate call');
      return;
    }

    // Prevent multiple simultaneous initializations
    if (this.isMediaPipeProcessingStarting || this.isMediaPipeProcessingActive) {
      console.warn('MediaPipe processing already starting or active, skipping duplicate call');
      return;
    }

    if (!this.faceMesh || !this.currentVideoElement || !this.canvas) {
      console.warn('MediaPipe processing cannot start: missing required components', {
        faceMesh: !!this.faceMesh,
        videoElement: !!this.currentVideoElement,
        canvas: !!this.canvas
      });
      console.warn('MediaPipe processing cannot start: missing required components', {
        faceMesh: !!this.faceMesh,
        videoElement: !!this.currentVideoElement,
        canvas: !!this.canvas
      });
      return;
    }

    // Ensure video element is stable before starting
    if (!this.validateVideoElement(this.currentVideoElement)) {
      console.warn('Video element not stable, waiting before starting MediaPipe processing');
      // Wait for video to be ready
      await this.waitForVideoReady(this.currentVideoElement, 5000);
      
      // Double check after waiting
      if (!this.validateVideoElement(this.currentVideoElement)) {
        console.error('Video element still not stable after waiting');
        return;
      }
    }

    // Ensure video has valid dimensions and is playing
    if (this.currentVideoElement.videoWidth === 0 || this.currentVideoElement.videoHeight === 0) {
      console.error('Video dimensions invalid, cannot start MediaPipe processing');
      return;
    }

    if (this.currentVideoElement.paused) {
      try {
        await this.currentVideoElement.play();
      } catch (error) {
        console.error('Failed to play video element:', error);
        return;
      }
    }

    this.isMediaPipeProcessingStarting = true;

    try {
      // Clean up existing camera instance if any
      if (this.camera) {
        try {
          this.camera.stop();
        } catch (e) {
          // Ignore errors when stopping
        }
        this.camera = null;
      }

    // Ensure video element is stable before starting
    if (!this.validateVideoElement(this.currentVideoElement)) {
      console.warn('Video element not stable, waiting before starting MediaPipe processing');
      // Wait for video to be ready
      await this.waitForVideoReady(this.currentVideoElement, 5000);
      
      // Double check after waiting
      if (!this.validateVideoElement(this.currentVideoElement)) {
        console.error('Video element still not stable after waiting');
        return;
      }
    }

    // Ensure video has valid dimensions and is playing
    if (this.currentVideoElement.videoWidth === 0 || this.currentVideoElement.videoHeight === 0) {
      console.error('Video dimensions invalid, cannot start MediaPipe processing');
      return;
    }

    if (this.currentVideoElement.paused) {
      try {
        await this.currentVideoElement.play();
      } catch (error) {
        console.error('Failed to play video element:', error);
        return;
      }
    }

    this.isMediaPipeProcessingStarting = true;

    try {
      // Clean up existing camera instance if any
      if (this.camera) {
        try {
          this.camera.stop();
        } catch (e) {
          // Ignore errors when stopping
        }
        this.camera = null;
      }

      // Use Camera from window object (loaded via CDN)
      const Camera = (window as any).Camera;


      if (!Camera) {
        throw new Error('Camera not available. MediaPipe scripts may not be loaded.');
      }

      // Small delay to ensure video element is fully stable
      await new Promise(resolve => setTimeout(resolve, 200));

      // Final validation before creating camera
      if (!this.validateVideoElement(this.currentVideoElement)) {
        throw new Error('Video element became invalid during initialization');
      }


      // Small delay to ensure video element is fully stable
      await new Promise(resolve => setTimeout(resolve, 200));

      // Final validation before creating camera
      if (!this.validateVideoElement(this.currentVideoElement)) {
        throw new Error('Video element became invalid during initialization');
      }

      // Use Camera from CDN
      this.camera = new Camera(this.currentVideoElement, {
        onFrame: async (): Promise<void> => {
          // Only queue frame if video is still valid and processing is active
          if (this.isMediaPipeProcessingActive && this.validateVideoElement(this.currentVideoElement!)) {
            this.queueFrame(this.currentVideoElement!);
          }
          // Only queue frame if video is still valid and processing is active
          if (this.isMediaPipeProcessingActive && this.validateVideoElement(this.currentVideoElement!)) {
            this.queueFrame(this.currentVideoElement!);
          }
        }
      });

      // Start async frame processor (performance optimization)
      this.startAsyncFrameProcessor();


      await this.camera.start();
      this.isMediaPipeProcessingActive = true;
      this.isMediaPipeProcessingActive = true;
    } catch (error) {
      console.error('Error starting MediaPipe processing:', error);
      this.isMediaPipeProcessingActive = false;
    } finally {
      this.isMediaPipeProcessingStarting = false;
      this.isMediaPipeProcessingActive = false;
    } finally {
      this.isMediaPipeProcessingStarting = false;
    }
  }

  private updateAdvancedBlinkDetection(eyesOpen: boolean, confidence: number): void {
    this.blinkHistory.push(eyesOpen);
    if (this.blinkHistory.length > this.BLINK_HISTORY_SIZE) {
      this.blinkHistory.shift();
    }

    if (!eyesOpen && confidence > this.BLINK_CONFIDENCE_THRESHOLD) {
      this.eyeClosedFrames++;
      this.eyeOpenFrames = 0;


      if (this.eyeClosedFrames > this.MAX_BLINK_FRAMES) {
        this.isBlinking = false;
      } else {
        const recentOpenFrames = this.blinkHistory.slice(-this.MAX_BLINK_FRAMES).filter(open => open).length;
        if (recentOpenFrames > this.MAX_BLINK_FRAMES * 0.3) {
          this.isBlinking = true;
        }
      }
    } else if (eyesOpen && confidence > this.BLINK_CONFIDENCE_THRESHOLD) {
      this.eyeOpenFrames++;


      if (this.eyeClosedFrames > 0 && this.eyeClosedFrames <= this.MAX_BLINK_FRAMES) {
        this.isBlinking = true;


        if (this.eyeOpenFrames >= this.MIN_OPEN_FRAMES) {
          this.isBlinking = false;
          this.eyeClosedFrames = 0;
        }
      } else {
        this.eyeClosedFrames = 0;
        if (this.eyeOpenFrames >= this.MIN_OPEN_FRAMES) {
          this.isBlinking = false;
        }
      }
    }
  }

  /**
   * Detect and track gaze direction violations - Balanced performance and detection
   */
  private detectGazeDirectionViolations(gazeDirection: { x: number; y: number }): void {
    // Non-blocking throttling to prevent freezing
    const now = Date.now();
    if (now - this.lastViolationCheckTime < 200) { // Increased to 200ms to prevent freezing
      return;
    }
    this.lastViolationCheckTime = now;


    // Non-blocking violation processing
    setTimeout(() => {
      this.processGazeDirectionViolationsSmoothly(gazeDirection);
    }, 0);
  }

  private processGazeDirectionViolationsSmoothly(gazeDirection: { x: number; y: number }): void {
    // Use calibrated thresholds if available
    const threshold = this.isCalibrated ?
      this.GAZE_DIRECTION_VIOLATION_THRESHOLD * this.CALIBRATION_THRESHOLD_MULTIPLIER :
    const threshold = this.isCalibrated ?
      this.GAZE_DIRECTION_VIOLATION_THRESHOLD * this.CALIBRATION_THRESHOLD_MULTIPLIER :
      this.GAZE_DIRECTION_VIOLATION_THRESHOLD;


    // Adjust gaze direction based on calibration center
    const adjustedGaze = this.isCalibrated ? {
      x: gazeDirection.x - this.calibrationCenter.x,
      y: gazeDirection.y - this.calibrationCenter.y
    } : gazeDirection;


    const x = adjustedGaze.x;
    const y = adjustedGaze.y;

    // Only process if calibrated to avoid false positives
    if (!this.isCalibrated) {
      return;
    }

    // Default: no violation in this frame
    let currentViolation: 'up' | 'right' | 'down' | 'left' | 'none' = 'none';

    // Check horizontal gaze direction first
    if (x > threshold) {
      this.consecutiveFramesLookingRight++;
      this.consecutiveFramesLookingLeft = 0;
      currentViolation = 'right';
    } else if (x < -threshold) {
      this.consecutiveFramesLookingLeft++;
      this.consecutiveFramesLookingRight = 0;
      currentViolation = 'left';
    } else {
      this.consecutiveFramesLookingLeft = 0;
      this.consecutiveFramesLookingRight = 0;
    }

    // Check vertical gaze direction
    if (y > threshold) {
      this.consecutiveFramesLookingDown++;
      this.consecutiveFramesLookingUp = 0;
      currentViolation = 'down';
    } else if (y < -threshold) {
      this.consecutiveFramesLookingUp++;
      this.consecutiveFramesLookingDown = 0;
      currentViolation = 'up';
    } else {
      this.consecutiveFramesLookingUp = 0;
      this.consecutiveFramesLookingDown = 0;
    }

    if (this.allowKeyboardGlance && this.keyboardActive) {
      const downwardGaze =
        currentViolation === 'down' &&
        y >= 0 &&
        y <= (this.VERTICAL_GAZE_THRESHOLD * 2.2) &&
        Math.abs(x) <= (this.HORIZONTAL_GAZE_THRESHOLD * 2.2);

      if (downwardGaze) {
        currentViolation = 'none';
        this.consecutiveFramesLookingDown = 0;
      }
    }

    // Update tracking data smoothly
    const currentData = this.eyeTrackingData.value;
    const newData: EyeTrackingData = {
      ...currentData,
      gazeDirectionViolation: currentViolation,
      consecutiveGazeDirectionFrames: Math.max(
        this.consecutiveFramesLookingUp,
        this.consecutiveFramesLookingDown,
        this.consecutiveFramesLookingLeft,
        this.consecutiveFramesLookingRight
      )
    };

    this.eyeTrackingData.next(newData);

    // Optimized violation checking - direct processing to reduce overhead
    this.checkGazeDirectionViolations(currentViolation);
  }

  /**
   * Check for gaze direction violations and trigger appropriate warnings - Fixed looping issue
   */
  private checkGazeDirectionViolations(violation: 'up' | 'right' | 'down' | 'left' | 'none'): void {
    const now = Date.now();
    const current = this.eyeTrackingData.value;
    // Gate by reliable detection to avoid false positives
    if (!current.faceDetected || (current.confidence ?? 0) < 0.65) {
      return;
    }


    // Check if we have enough consecutive frames for this violation
    const consecutiveFrames = Math.max(
      this.consecutiveFramesLookingUp,
      this.consecutiveFramesLookingDown,
      this.consecutiveFramesLookingLeft,
      this.consecutiveFramesLookingRight
    );


    // Only trigger if we have enough consecutive frames AND cooldown has passed
    if (consecutiveFrames < this.GAZE_DIRECTION_VIOLATION_FRAMES ||
      now - this.lastGazeDirectionWarningTime < this.GAZE_DIRECTION_WARNING_COOLDOWN) {
    if (consecutiveFrames < this.GAZE_DIRECTION_VIOLATION_FRAMES ||
      now - this.lastGazeDirectionWarningTime < this.GAZE_DIRECTION_WARNING_COOLDOWN) {
      return;
    }


    // Use the same user-facing message as generic looking-away
    let warningMessage = 'Please look at the screen during the assessment.';
    let violationType = '';


    switch (violation) {
      case 'up':
        violationType = 'looking-up';
        break;
      case 'down':
        violationType = 'looking-down';
        break;
      case 'left':
        violationType = 'looking-left';
        break;
      case 'right':
        violationType = 'looking-right';
        break;
      default:
        return; // No violation
    }


    if (warningMessage && violationType) {
      this.triggerGazeDirectionWarning(warningMessage, violationType);
      this.lastGazeDirectionWarningTime = now;


      // Reset the specific violation counter to prevent immediate re-triggering
      this.resetSpecificGazeDirectionCounter(violation);
    }
  }

  // New: head pose based directional violations
  private detectHeadDirectionViolations(headPose: { yaw: number; pitch: number }, confidence: number, faceDetected: boolean): void {
    const now = Date.now();
    if (now - this.lastViolationCheckTime < 100) { // check more frequently
      return;
    }
    this.lastViolationCheckTime = now;

    // Early exit if confidence is low or face is not detected
    if (!faceDetected || confidence < 0.6) {
      this.consecutiveFramesLookingUp = 0;
      this.consecutiveFramesLookingDown = 0;
      this.consecutiveFramesLookingLeft = 0;
      this.consecutiveFramesLookingRight = 0;
      return;
    }

    if (this.allowKeyboardGlance && this.keyboardActive) {
      const gazeDirection = this.eyeTrackingData.value.gazeDirection ?? { x: 0, y: 0 };
      const horizontalOffset = Math.abs(gazeDirection.x - this.calibrationCenter.x);
      const verticalOffset = gazeDirection.y - this.calibrationCenter.y;
      const downwardPitch = headPose.pitch > 0;

      const keyboardGlance =
        downwardPitch &&
        headPose.pitch <= (this.HEAD_PITCH_VIOLATION_DEG_ENTER + 6) &&
        horizontalOffset <= (this.HORIZONTAL_GAZE_THRESHOLD * 2.2) &&
        verticalOffset >= 0 &&
        verticalOffset <= (this.VERTICAL_GAZE_THRESHOLD * 2.2);

      if (keyboardGlance) {
        this.consecutiveFramesLookingDown = 0;
        return;
      }
    }

    // Determine current head direction violation based on yaw/pitch
    let violation: 'up' | 'right' | 'down' | 'left' | 'none' = 'none';

    // Yaw: positive -> left turn (subject's left), negative -> right
    const yawAbs = Math.abs(headPose.yaw);
    const yawEntering = yawAbs >= this.HEAD_YAW_VIOLATION_DEG_ENTER;
    const yawExiting = yawAbs <= this.HEAD_YAW_VIOLATION_DEG_EXIT;
    if (yawEntering) {
      if (headPose.yaw > 0) {
        this.consecutiveFramesLookingLeft++;
        this.consecutiveFramesLookingRight = 0;
        violation = 'left';
      } else {
        this.consecutiveFramesLookingRight++;
        this.consecutiveFramesLookingLeft = 0;
        violation = 'right';
      }
    } else if (yawExiting) {
      this.consecutiveFramesLookingLeft = 0;
      this.consecutiveFramesLookingRight = 0;
    }

    // Pitch: positive -> down, negative -> up
    const pitchAbs = Math.abs(headPose.pitch);
    // Enter/exit thresholds depend on direction (up uses more sensitive thresholds)
    const pitchEnteringDown = headPose.pitch > 0 && pitchAbs >= this.HEAD_PITCH_VIOLATION_DEG_ENTER;
    const pitchExitingDown = headPose.pitch > 0 && pitchAbs <= this.HEAD_PITCH_VIOLATION_DEG_EXIT;
    const pitchEnteringUp = headPose.pitch < 0 && pitchAbs >= this.HEAD_PITCH_UP_VIOLATION_DEG_ENTER;
    const pitchExitingUp = headPose.pitch < 0 && pitchAbs <= this.HEAD_PITCH_UP_VIOLATION_DEG_EXIT;
    if (pitchEnteringDown || pitchEnteringUp) {
      if (headPose.pitch > 0) {
        this.consecutiveFramesLookingDown++;
        this.consecutiveFramesLookingUp = 0;
        violation = 'down';
      } else {
        this.consecutiveFramesLookingUp++;
        this.consecutiveFramesLookingDown = 0;
        violation = 'up';
      }
    } else if (pitchExitingDown || pitchExitingUp) {
      this.consecutiveFramesLookingUp = 0;
      this.consecutiveFramesLookingDown = 0;
    }

    // Stability for head-based detection
    const consecutiveFrames = Math.max(
      this.consecutiveFramesLookingUp,
      this.consecutiveFramesLookingDown,
      this.consecutiveFramesLookingLeft,
      this.consecutiveFramesLookingRight
    );

    // Near-threshold aid: if close to enter threshold and gaze deviation is high, count as violation
    const nearYaw = yawAbs >= (this.HEAD_YAW_VIOLATION_DEG_ENTER - 3);
    const nearPitch = headPose.pitch > 0
      ? pitchAbs >= (this.HEAD_PITCH_VIOLATION_DEG_ENTER - 2)
      : pitchAbs >= (this.HEAD_PITCH_UP_VIOLATION_DEG_ENTER - 2);
    const gazeDeviation = this.eyeTrackingData.value.gazeDeviation ?? 0;
    // Aid for UP detection: if gaze Y indicates looking up (negative), lower requirement
    const gazeY = this.eyeTrackingData.value.gazeDirection?.y ?? 0;
    const combinedEligible = (nearYaw || nearPitch) && (gazeDeviation > (gazeY < -0.02 ? 0.05 : 0.08));

    if (violation !== 'none' && (consecutiveFrames >= this.HEAD_DIRECTION_VIOLATION_FRAMES || combinedEligible)) {
      this.checkGazeDirectionViolations(violation);
    }
  }

  /**
   * Trigger gaze direction specific warnings - Fixed looping with additional safeguards
   */
  private triggerGazeDirectionWarning(message: string, violationType: string): void {
    const now = Date.now();


    // Additional safeguard: prevent multiple warnings of the same type within short time
    if (now - this.lastWarningTime < 4000) { // 4 second minimum between any warning
      return;
    }


    // Force warning display immediately
    this.currentWarning = message;
    this.showWarning = true;
    this.warningTriggered.emit(message);
    this.lastWarningTime = now; // Update last warning time


    // Simple timeout for warning dismissal
    setTimeout(() => {
      this.closeWarning();
    }, 5000);


    // Capture violation for backend - throttled to prevent spam
    if (now - this.lastGazeDirectionViolationTime > 2000) { // Increased to 2 seconds to prevent spam
      this.lastGazeDirectionViolationTime = now;
      if (this.candidateId && this.sessionId && this.interviewScheduleID) {
        const isServiceSessionActive = this.botViolationTrackingService.isSessionActive();


        if (isServiceSessionActive) {
          this.captureEyeTrackingViolation(message, violationType);
        }
      }
    }
  }

  private checkAndTriggerWarnings(): void {
    const now = Date.now();


    // FIXED: Only handle looking away warnings here
    // Face detection warnings (noFace, multipleFaces) are handled directly in the face detection logic
    // to prevent duplicate warnings and conflicts
    const current = this.eyeTrackingData.value;

    // Debug log every 60 frames (~2 seconds at 30fps)
    if (this.consecutiveFramesLookingAway % 60 === 0 && this.consecutiveFramesLookingAway > 0) {
     
    }


    // Debug log every 60 frames (~2 seconds at 30fps)
    if (this.consecutiveFramesLookingAway % 60 === 0 && this.consecutiveFramesLookingAway > 0) {
     
    }

    if (this.consecutiveFramesLookingAway >= 30 && !this.isBlinking && current.faceDetected && current.confidence >= 0.65) { // ~1 second at 30fps, gated
      if (now - this.lastWarningTime > this.WARNING_COOLDOWN) {
       
       
        this.triggerWarning('Please look at the screen during the assessment.');
        this.lastWarningTime = now;
        this.consecutiveFramesLookingAway = 0; // Reset counter after warning
      }
    }

    // REMOVED: Face detection warnings are handled directly in the face detection logic
    // This prevents duplicate warnings and conflicts between the two warning systems
    // - No face detection: handled in processFaceMeshResultsSmoothly() with proper cooldowns
    // - Multiple faces detection: handled in processFaceMeshResultsSmoothly() with proper cooldowns
  }

  private calculateProductionGaze(landmarks: any[]): {
    direction: { x: number; y: number };
    eyesOpen: boolean;
    confidence: number;
    gazeDeviation: number;
    headPose: { yaw: number; pitch: number };
  } {
    // Optimized: Use direct array access instead of creating arrays each time
    // Left eye: reduced from 16 to 6 key points for performance
    const leftEyeX = (landmarks[33].x + landmarks[133].x + landmarks[159].x + landmarks[145].x + landmarks[173].x + landmarks[157].x) / 6;
    const leftEyeY = (landmarks[33].y + landmarks[133].y + landmarks[159].y + landmarks[145].y + landmarks[173].y + landmarks[157].y) / 6;


    // Right eye: reduced from 16 to 6 key points
    const rightEyeX = (landmarks[362].x + landmarks[263].x + landmarks[386].x + landmarks[374].x + landmarks[398].x + landmarks[388].x) / 6;
    const rightEyeY = (landmarks[362].y + landmarks[263].y + landmarks[386].y + landmarks[374].y + landmarks[398].y + landmarks[388].y) / 6;


    // Iris centers (keep all 5 points for accuracy)
    const leftIrisX = (landmarks[468].x + landmarks[469].x + landmarks[470].x + landmarks[471].x + landmarks[472].x) / 5;
    const leftIrisY = (landmarks[468].y + landmarks[469].y + landmarks[470].y + landmarks[471].y + landmarks[472].y) / 5;


    const rightIrisX = (landmarks[473].x + landmarks[474].x + landmarks[475].x + landmarks[476].x + landmarks[477].x) / 5;
    const rightIrisY = (landmarks[473].y + landmarks[474].y + landmarks[475].y + landmarks[476].y + landmarks[477].y) / 5;

    // Calculate gaze direction (optimized with direct calculation)
    const leftGazeX = (leftIrisX - leftEyeX) * 3.5;
    const leftGazeY = (leftIrisY - leftEyeY) * 4.5;
    const rightGazeX = (rightIrisX - rightEyeX) * 3.5;
    const rightGazeY = (rightIrisY - rightEyeY) * 4.5;

    const avgGazeX = (leftGazeX + rightGazeX) * 0.5;
    const avgGazeY = (leftGazeY + rightGazeY) * 0.5;

    // Simplified eye aspect ratio (use only 4 key points per eye)
    const leftEAR = this.calculateSimplifiedEAR(landmarks, 33, 133, 159, 145);
    const rightEAR = this.calculateSimplifiedEAR(landmarks, 362, 263, 386, 374);
    const avgEAR = (leftEAR + rightEAR) * 0.5;
    const eyesOpen = avgEAR > this.EYE_ASPECT_RATIO_THRESHOLD;

    // Optimized quality calculation (use fewer landmarks)
    const landmarkQuality = this.calculateOptimizedLandmarkQuality(landmarks);
    const gazeDistance = Math.sqrt(avgGazeX * avgGazeX + avgGazeY * avgGazeY);
    const confidence = Math.min(1.0, Math.max(0.0, landmarkQuality * (1.0 - gazeDistance * 0.5)));

    // Calculate head pose (already optimized)
    const headPose = this.calculateHeadPose(landmarks);

    return {
      direction: { x: avgGazeX, y: avgGazeY },
      eyesOpen,
      confidence,
      gazeDeviation: gazeDistance,
      headPose
    };
  }


  /**
   * Simplified Eye Aspect Ratio calculation using only 4 key points
   * Much faster than the full 16-point calculation
   */
  private calculateSimplifiedEAR(landmarks: any[], p1: number, p2: number, p3: number, p4: number): number {
    const v = Math.abs(landmarks[p2].y - landmarks[p4].y);
    const h = Math.abs(landmarks[p1].x - landmarks[p3].x);
    return v / (h + 0.0001); // Avoid division by zero
  }


  /**
   * Optimized landmark quality check using fewer points
   */
  private calculateOptimizedLandmarkQuality(landmarks: any[]): number {
    // Check only key facial points instead of all 468
    const keyPoints = [1, 33, 133, 362, 263, 10, 152]; // Nose, eyes, forehead, chin
    let validPoints = 0;


    for (const idx of keyPoints) {
      const point = landmarks[idx];
      if (point && point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1) {
        validPoints++;
      }
    }


    return validPoints / keyPoints.length;
  }

  private getAveragePoint(landmarks: any[], indices: number[]): { x: number; y: number } {
    let sumX = 0, sumY = 0;
    indices.forEach(index => {
      sumX += landmarks[index].x;
      sumY += landmarks[index].y;
    });
    return {
      x: sumX / indices.length,
      y: sumY / indices.length
    };
  }

  private calculateEyeAspectRatio(landmarks: any[], eyeIndices: number[]): number {
    const eyePoints = eyeIndices.map(index => landmarks[index]);


    const v1 = Math.sqrt(Math.pow(eyePoints[1].y - eyePoints[5].y, 2) + Math.pow(eyePoints[1].x - eyePoints[5].x, 2));
    const v2 = Math.sqrt(Math.pow(eyePoints[2].y - eyePoints[4].y, 2) + Math.pow(eyePoints[2].x - eyePoints[4].x, 2));


    const h = Math.sqrt(Math.pow(eyePoints[0].x - eyePoints[3].x, 2) + Math.pow(eyePoints[0].y - eyePoints[3].y, 2));


    return (v1 + v2) / (2 * h);
  }

  private calculateHeadPose(landmarks: any[]): { yaw: number; pitch: number } {
    const noseTip = landmarks[1];
    const noseBase = landmarks[168];
    const leftEar = landmarks[234];
    const rightEar = landmarks[454];
    const chin = landmarks[175];
    const forehead = landmarks[10];

    if (!noseTip || !noseBase || !leftEar || !rightEar || !chin || !forehead) {
      return { yaw: 0, pitch: 0 };
    }

    const earDistance = Math.abs(leftEar.x - rightEar.x);
    const noseOffset = (noseTip.x - (leftEar.x + rightEar.x) / 2) / earDistance;
    const yaw = Math.max(-50, Math.min(50, noseOffset * 100));

    const faceHeight = Math.abs(forehead.y - chin.y);
    const noseVerticalOffset = (noseTip.y - (forehead.y + chin.y) / 2) / faceHeight;
    const pitch = Math.max(-40, Math.min(40, noseVerticalOffset * 80));

    return { yaw, pitch };
  }

  private calculateLandmarkQuality(landmarks: any[]): number {
    const keyIndices = [1, 33, 362, 468, 473];
    let validLandmarks = 0;


    for (const index of keyIndices) {
      if (landmarks[index] &&
        landmarks[index].x >= 0 && landmarks[index].x <= 1 &&
        landmarks[index].y >= 0 && landmarks[index].y <= 1) {
      if (landmarks[index] &&
        landmarks[index].x >= 0 && landmarks[index].x <= 1 &&
        landmarks[index].y >= 0 && landmarks[index].y <= 1) {
        validLandmarks++;
      }
    }


    return validLandmarks / keyIndices.length;
  }

  private isLookingAtScreenProduction(gazeData: any): boolean {
    // Our gaze direction is a delta around 0, so default reference must be {0,0}
    const referenceGaze = this.isCalibrated ? this.calibrationCenter : { x: 0, y: 0 };


    const horizontalDeviation = Math.abs(gazeData.direction.x - referenceGaze.x);
    const verticalDeviation = Math.abs(gazeData.direction.y - referenceGaze.y);

    // Prefer head pose for attentiveness; allow relaxed gaze if head is centered
    const headTurnedAway = Math.abs(gazeData.headPose.yaw) > this.HEAD_TURN_THRESHOLD ||
      Math.abs(gazeData.headPose.pitch) > this.HEAD_TURN_THRESHOLD;
    const headTurnedAway = Math.abs(gazeData.headPose.yaw) > this.HEAD_TURN_THRESHOLD ||
      Math.abs(gazeData.headPose.pitch) > this.HEAD_TURN_THRESHOLD;

    const horizontalOK = horizontalDeviation < (this.HORIZONTAL_GAZE_THRESHOLD * (headTurnedAway ? 1 : 2.1));
    const verticalOK = verticalDeviation < (this.VERTICAL_GAZE_THRESHOLD * (headTurnedAway ? 1 : 2.1));

    // Require eyes open OR high confidence to avoid spurious no-movement alerts
    const eyeOrConfidenceOK = gazeData.eyesOpen || gazeData.confidence > 0.7;

    return horizontalOK &&
      verticalOK &&
      eyeOrConfidenceOK &&
      !headTurnedAway;
    return horizontalOK &&
      verticalOK &&
      eyeOrConfidenceOK &&
      !headTurnedAway;
  }

  private updateFaceMetrics(landmarks: any[], gazeData: any): void {
    const leftEyeIndices = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246];
    const rightEyeIndices = [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398];


    const leftEye = this.getAveragePoint(landmarks, leftEyeIndices);
    const rightEye = this.getAveragePoint(landmarks, rightEyeIndices);


    const faceDirection = this.calculateFaceDirectionFromHeadPose(gazeData.headPose);
    const gazeDirection = this.calculateGazeDirectionString(gazeData.direction);
    const attentionScore = this.calculateAttentionScore(gazeData);


    const metrics: FaceMetrics = {
      leftEye,
      rightEye,
      faceDirection,
      gazeDirection,
      attentionScore,
      timestamp: Date.now()
    };


    this.faceMetrics$.next(metrics);
  }

  private calculateFaceDirectionFromHeadPose(headPose: { yaw: number; pitch: number }): 'center' | 'left' | 'right' | 'up' | 'down' {
    if (Math.abs(headPose.yaw) > 15) {
      return headPose.yaw > 0 ? 'left' : 'right';
    }
    if (Math.abs(headPose.pitch) > 15) {
      return headPose.pitch > 0 ? 'down' : 'up';
    }
    return 'center';
  }

  private calculateGazeDirectionString(gazeDirection: { x: number; y: number }): string {
    if (Math.abs(gazeDirection.x) > 0.05) {
      return gazeDirection.x > 0 ? 'Looking Right' : 'Looking Left';
    }
    if (Math.abs(gazeDirection.y) > 0.04) {
      return gazeDirection.y > 0 ? 'Looking Down' : 'Looking Up';
    }
    return 'Looking Center';
  }

  private calculateAttentionScore(gazeData: any): number {
    let score = 100;


    if (gazeData.gazeDeviation) {
      score -= gazeData.gazeDeviation * 50;
    }


    if (gazeData.headPose) {
      score -= Math.abs(gazeData.headPose.yaw) * 0.5;
      score -= Math.abs(gazeData.headPose.pitch) * 0.5;
    }


    score *= gazeData.confidence;


    return Math.max(0, Math.min(100, score));
  }

  private updateFrameRate(): void {
    const now = Date.now();
    this.detectionQuality.frameCount++;


    if (this.detectionQuality.lastFrameTime > 0) {
      const frameTime = now - this.detectionQuality.lastFrameTime;
      this.detectionQuality.frameRate = 1000 / frameTime;
    }


    this.detectionQuality.lastFrameTime = now;
  }

  private captureEyeTrackingViolation(warningMessage: string, violationType: string): void {
    const now = Date.now();


    if (this.lastViolationTime && (now - this.lastViolationTime) < 200) {

      return;
    }
    this.lastViolationTime = now;
    const currentData = this.eyeTrackingData.value;


    // Map violation type to backend format - use violation type directly for all violations
    let backendViolationType: string;
    let severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';


    switch (violationType) {
      case 'looking-up':
        backendViolationType = 'LOOKING_UP';
        severity = 'MEDIUM';
        break;
      case 'looking-down':
        backendViolationType = 'LOOKING_DOWN';
        severity = 'MEDIUM';
        break;
      case 'looking-left':
        backendViolationType = 'LOOKING_LEFT';
        severity = 'MEDIUM';
        break;
      case 'looking-right':
        backendViolationType = 'LOOKING_RIGHT';
        severity = 'MEDIUM';
        break;
      case 'no-face':
        backendViolationType = 'NO_FACE';
        severity = 'MEDIUM';
        break;
      case 'multiple-faces':
        backendViolationType = 'MULTIPLE_FACES';
        severity = 'HIGH';
        break;
      case 'looking-away':
        backendViolationType = 'LOOKING_AWAY';
        severity = 'MEDIUM';
        break;
      default:
        // Fallback to message-based mapping for unknown violation types
        const mapped = this.mapWarningToBackendType(warningMessage);
        backendViolationType = mapped.backendViolationType;
        severity = mapped.severity;
        break;
    }

   


   

    let durationSeconds = 0;
    let consecutiveFrames = 0;


    switch (violationType) {
      case 'looking-away':
        durationSeconds = (this.consecutiveFramesLookingAway * 33.33) / 1000;
        consecutiveFrames = this.consecutiveFramesLookingAway;
        break;
      case 'no-face':
        durationSeconds = (this.consecutiveFramesNoFace * 33.33) / 1000;
        consecutiveFrames = this.consecutiveFramesNoFace;
        break;
      case 'multiple-faces':
        durationSeconds = (this.consecutiveFramesMultipleFaces * 33.33) / 1000;
        consecutiveFrames = this.consecutiveFramesMultipleFaces;
        break;
      case 'looking-up':
        durationSeconds = (this.consecutiveFramesLookingUp * 33.33) / 1000;
        consecutiveFrames = this.consecutiveFramesLookingUp;
        break;
      case 'looking-down':
        durationSeconds = (this.consecutiveFramesLookingDown * 33.33) / 1000;
        consecutiveFrames = this.consecutiveFramesLookingDown;
        break;
      case 'looking-left':
        durationSeconds = (this.consecutiveFramesLookingLeft * 33.33) / 1000;
        consecutiveFrames = this.consecutiveFramesLookingLeft;
        break;
      case 'looking-right':
        durationSeconds = (this.consecutiveFramesLookingRight * 33.33) / 1000;
        consecutiveFrames = this.consecutiveFramesLookingRight;
        break;
      default:
        durationSeconds = 1.0;
        consecutiveFrames = 30;
    }

    const violation: EyeTrackingViolation = {
      violationType: backendViolationType as 'NO_FACE' | 'MULTIPLE_FACES' | 'LOOKING_AWAY' | 'LOOKING_UP' | 'LOOKING_DOWN' | 'LOOKING_LEFT' | 'LOOKING_RIGHT',
      timestamp: new Date(),
      severity: this.mapSeverityLevel(severity),
      confidenceScore: currentData.confidence,
      eyePosition: { x: currentData.gazeDirection.x, y: currentData.gazeDirection.y },
      facePosition: { x: 0, y: 0 },
      eyeClosureRatio: currentData.eyesOpen ? 1.0 : 0.0,
      focusScore: this.calculateAttentionScore({ direction: currentData.gazeDirection, confidence: currentData.confidence })
    };


    this.sendViolationToBackend(violation);


    // Emit violation with correct structure for bot-interview component
    const violationForBotInterview = {
      type: this.mapViolationTypeToBotInterview(violationType),
      message: warningMessage,
      violationType: violation.violationType,
      severity: violation.severity,
      timestamp: violation.timestamp,
      confidence: violation.confidenceScore
    };


    this.violationDetected.emit(violationForBotInterview);
  }

  private mapViolationTypeToBotInterview(violationType: string): string {
    switch (violationType) {
      case 'no-face':
        return 'face_not_visible';
      case 'multiple-faces':
        return 'multiple_faces';
      case 'looking-away':
      case 'looking-up':
      case 'looking-down':
      case 'looking-left':
      case 'looking-right':
        return 'looking_away'; // Map all gaze violations to looking_away for bot-interview
      default:
        return 'unknown';
    }
  }

  private mapWarningToBackendType(warningMessage: string): { backendViolationType: string; severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' } {
    if (warningMessage.includes('maintain focus on the screen') || warningMessage.includes('Please look at the screen during the assessment')) {
      return { backendViolationType: 'LOOKING_LEFT', severity: 'MEDIUM' };
    } else if (warningMessage.includes('looking away')) {
      return { backendViolationType: 'LOOKING_LEFT', severity: 'MEDIUM' };
    } else if (warningMessage.includes('face not detected') || warningMessage.includes('face is visible') || warningMessage.includes('ensure your face is visible')) {
      return { backendViolationType: 'NO_FACE', severity: 'MEDIUM' };
    } else if (warningMessage.includes('multiple faces') || warningMessage.includes('alone')) {
      return { backendViolationType: 'MULTIPLE_FACES', severity: 'HIGH' };
    } else if (warningMessage.includes('Looking up is not allowed')) {
      return { backendViolationType: 'LOOKING_UP', severity: 'MEDIUM' };
    } else if (warningMessage.includes('Looking down is not allowed')) {
      return { backendViolationType: 'LOOKING_DOWN', severity: 'MEDIUM' };
    } else if (warningMessage.includes('Looking left is not allowed')) {
      return { backendViolationType: 'LOOKING_LEFT', severity: 'MEDIUM' };
    } else if (warningMessage.includes('Looking right is not allowed')) {
      return { backendViolationType: 'LOOKING_RIGHT', severity: 'MEDIUM' };
    } else {
      return { backendViolationType: 'LOOKING_AWAY', severity: 'MEDIUM' };
    }
  }

  private triggerWarning(message: string): void {
    const now = Date.now();


    // Increased throttling to prevent looping alerts
    if (now - this.lastWarningTime < 5000) { // Increased to 5 seconds to prevent loops
      return;
    }


    this.lastWarningTime = now;




    // Ensure we're in Angular zone for change detection
    this.ngZone.run(() => {
      // Force warning display immediately
      this.currentWarning = message;
      this.showWarning = true;
      this.warningTriggered.emit(message);

     


     

      // Auto-close warning after 5 seconds
      setTimeout(() => {
        this.closeWarning();
      }, 5000);
    });


    let violationType = 'unknown';
    if (message.includes('maintain focus on the screen') || message.includes('Please look at the screen during the assessment')) violationType = 'looking-left';
    else if (message.includes('looking away')) violationType = 'looking-left';
    else if (message.includes('face is visible') || message.includes('face not detected') || message.includes('ensure your face is visible')) violationType = 'no-face';
    else if (message.includes('alone') || message.includes('multiple faces')) violationType = 'multiple-faces';
    else if (message.includes('Looking up is not allowed')) violationType = 'looking-up';
    else if (message.includes('Looking down is not allowed')) violationType = 'looking-down';
    else if (message.includes('Looking left is not allowed')) violationType = 'looking-left';
    else if (message.includes('Looking right is not allowed')) violationType = 'looking-right';




    if (this.candidateId && this.sessionId && this.interviewScheduleID) {
      const isServiceSessionActive = this.botViolationTrackingService.isSessionActive();


      if (isServiceSessionActive) {
        // Direct violation capture for better responsiveness
        this.captureEyeTrackingViolation(message, violationType);
      } else {
        this.initializeViolationTrackingSession();
      }
    } else {


    }
  }

  public closeWarning(): void {
   
   
  }

  private processTrackingData(): void {
    if (!this.isTracking.value || !this.candidateId || !this.sessionId) return;

    const now = Date.now();


    if (now - this.lastDataProcessTime < 500) { // Changed from AGGRESSIVE_THROTTLE to 500
      return;
    }


    if (now - this.lastDataProcessTime < (1000 / 2)) { // Changed from MAX_PROCESSING_PER_SECOND to 2
      return;
    }


    this.lastDataProcessTime = now;


    const currentData = this.eyeTrackingData.value;


  }

  private processFallbackFaceDetection(): void {
    if (!this.currentVideoElement || !this.canvas || !this.canvasCtx) {
      return;
    }

    try {
      if (this.currentVideoElement.readyState < 2) {
        return;
      }

      // Direct processing to reduce overhead
      this.processFallbackDetectionSmoothly();


    } catch (error) {
      console.error('Error in fallback face detection:', error);
    }
  }

  private processFallbackDetectionSmoothly(): void {
    try {
      // Non-blocking fallback detection to prevent freezing
      const currentData = this.eyeTrackingData.value;
      const newData: EyeTrackingData = { ...currentData };


      // Use setTimeout to make detection non-blocking
      setTimeout(() => {
        try {
          // Try to detect face using canvas analysis with optimized operations
          if (this.currentVideoElement && this.canvas && this.canvasCtx &&
            this.currentVideoElement.videoWidth > 0 && this.currentVideoElement.videoHeight > 0) {
          if (this.currentVideoElement && this.canvas && this.canvasCtx &&
            this.currentVideoElement.videoWidth > 0 && this.currentVideoElement.videoHeight > 0) {
            try {
              // Non-blocking canvas operations
              this.canvasCtx.drawImage(this.currentVideoElement, 0, 0, this.canvas.width, this.canvas.height);
              const imageData = this.canvasCtx.getImageData(0, 0, this.canvas.width, this.canvas.height);
              const faceDetected = this.detectFaceBySkinTone(imageData.data, this.canvas.width, this.canvas.height);


              if (faceDetected) {
                newData.faceDetected = true;
                newData.multipleFaces = false;
                newData.isLookingAtScreen = true;
                newData.eyesOpen = true;
                newData.confidence = 0.6;
                this.consecutiveFramesNoFace = 0;
                this.consecutiveFramesMultipleFaces = 0;
                this.consecutiveFramesLookingAway = 0;


                // Enhanced gaze direction detection using canvas analysis
                const gazeDirection = this.detectGazeDirectionFromCanvas(imageData.data, this.canvas.width, this.canvas.height);
                newData.gazeDirection = gazeDirection;


                // Check for gaze direction violations
                this.detectGazeDirectionViolations(gazeDirection);
              } else {
                newData.faceDetected = false;
                newData.isLookingAtScreen = false;
                this.consecutiveFramesNoFace++;


                // Trigger no face warning if it persists - increased threshold to prevent false positives
                if (!this.noFaceWarningActive && this.consecutiveFramesNoFace > 30) { // ~1 second at 30fps
                  this.noFaceWarningActive = true;
                  this.triggerWarning('No face detected. Please ensure your face is visible in the camera.');


                  setTimeout(() => {
                    this.noFaceWarningActive = false;
                  }, 5000);
                }
              }
            } catch (error) {
              // Fallback to basic detection
              newData.faceDetected = true;
              newData.multipleFaces = false;
              newData.isLookingAtScreen = true;
              newData.eyesOpen = true;
              newData.confidence = 0.5;
            }
          } else {
            // Basic fallback when video not ready
            newData.faceDetected = false;
            newData.multipleFaces = false;
            newData.isLookingAtScreen = false;
            newData.eyesOpen = false;
            newData.confidence = 0.3;
            this.consecutiveFramesNoFace++;


            // Trigger no face warning if it persists - increased threshold to prevent false positives
            if (!this.noFaceWarningActive && this.consecutiveFramesNoFace > 30) { // ~1 second at 30fps
              this.noFaceWarningActive = true;
              this.triggerWarning('No face detected. Please ensure your face is visible in the camera.');


              setTimeout(() => {
                this.noFaceWarningActive = false;
              }, 5000);
            }
          }


          // Non-blocking gaze direction detection
          const mockGazeDirection = { x: 0, y: 0 };
          const mockGazeDirection = { x: 0, y: 0 };
          this.detectGazeDirectionViolations(mockGazeDirection);


          this.eyeTrackingData.next(newData);


          // Non-blocking warning checking
          this.checkAndTriggerWarnings();


        } catch (error) {
          console.error('Error in non-blocking fallback detection:', error);
        }
      }, 0);


    } catch (error) {
      console.error('Error in smooth fallback detection:', error);
    }
  }

  /**
   * Detect gaze direction from canvas image data (fallback method)
   */
  private detectGazeDirectionFromCanvas(imageData: Uint8ClampedArray, width: number, height: number): { x: number; y: number } {
    try {
      // Simple gaze direction detection based on face position in frame
      const centerX = width / 2;
      const centerY = height / 2;


      // Find face region (simplified)
      let faceCenterX = centerX;
      let faceCenterY = centerY;


      // Sample pixels to find face region
      const sampleSize = 16;
      let facePixels = 0;
      let totalX = 0;
      let totalY = 0;


      for (let y = 0; y < height; y += sampleSize) {
        for (let x = 0; x < width; x += sampleSize) {
          const pixelIndex = (y * width + x) * 4;
          const r = imageData[pixelIndex];
          const g = imageData[pixelIndex + 1];
          const b = imageData[pixelIndex + 2];


          if (this.isSkinTone(r, g, b)) {
            facePixels++;
            totalX += x;
            totalY += y;
          }
        }
      }


      if (facePixels > 0) {
        faceCenterX = totalX / facePixels;
        faceCenterY = totalY / facePixels;


        // Calculate gaze direction based on face position
        const gazeX = (faceCenterX - centerX) / centerX;
        const gazeY = (faceCenterY - centerY) / centerY;


        return { x: gazeX, y: gazeY };
      }


      return { x: 0, y: 0 };
    } catch (error) {
      console.error('Error detecting gaze direction from canvas:', error);
      return { x: 0, y: 0 };
    }
  }

  private detectFaceBySkinTone(data: Uint8ClampedArray, width: number, height: number): boolean {
    let skinPixels = 0;
    let totalPixels = width * height;


    // Sample every 4th pixel for better performance
    for (let i = 0; i < data.length; i += 16) { // Changed from 8 to 16 for better performance
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];


      if (this.isSkinTone(r, g, b)) {
        skinPixels++;
      }
    }


    const skinRatio = skinPixels / (totalPixels / 16); // Adjusted for sampling


    // More sensitive threshold for better no-face detection
    const isFaceDetected = skinRatio > 0.05; // Reduced from 0.10 to 0.05


    return isFaceDetected;
  }

  private isSkinTone(r: number, g: number, b: number): boolean {
    // More comprehensive skin tone detection
    return (
      // Basic skin tone range
      r > 60 && g > 30 && b > 15 &&
      r > g && r > b &&
      Math.abs(r - g) > 8 &&
      Math.abs(r - b) > 8 &&
      r < 250 && g < 250 && b < 250 &&
      // Additional checks for better accuracy
      (r + g + b) > 100 && // Not too dark
      (r + g + b) < 700 && // Not too bright
      r / (r + g + b) > 0.35 && // Red dominance
      g / (r + g + b) > 0.25 && // Green presence
      b / (r + g + b) < 0.4 // Blue limitation
    );
  }

  private getCurrentWindowTitle(): string {
    return document.title || 'Unknown';
  }

  private getCurrentApplication(): string {
    return 'Web Browser - ' + (navigator.appName || 'Unknown');
  }

  private sendViolationToBackend(violation: EyeTrackingViolation): void {
  private sendViolationToBackend(violation: EyeTrackingViolation): void {
    // Enhanced validation with detailed logging
    if (!this.candidateId || !this.sessionId || !this.interviewScheduleID) {
      console.error('❌ Cannot send violation - missing required IDs:', {
        candidateId: this.candidateId,
        sessionId: this.sessionId,
        interviewScheduleID: this.interviewScheduleID,
        userID: this.userID
      });
      return;
    }


    // Check if session is active
    const isSessionActive = this.botViolationTrackingService.isSessionActive();

    const isSessionActive = this.botViolationTrackingService.isSessionActive();

    if (!isSessionActive) {
      this.initializeViolationTrackingSession();


      // Check again after reinitialization
      const isSessionActiveAfterReinit = this.botViolationTrackingService.isSessionActive();
      if (!isSessionActiveAfterReinit) {
        return;
      }
    }

   


   

    try {
      this.botViolationTrackingService.recordEyeTrackingViolation(violation).subscribe({
        next: (response: any) => {
          this.updateViolationStatus(violation.violationType, 'SENT');
        },
        error: (error: any) => {


          this.updateViolationStatus(violation.violationType, 'FAILED');


          this.retryViolationSubmission(violation);
        }
      });
    } catch (error) {
      this.updateViolationStatus(violation.violationType, 'FAILED');
    }
  }

  private retryViolationSubmission(violation: EyeTrackingViolation): void {
    setTimeout(() => {
      this.sendViolationToBackend(violation);
    }, 2000);
  }

  public toggleTracking(): void {
    if (this.isTracking.value) {
      this.stopTracking();
    } else {
      if (this.currentVideoElement) {
        this.startTracking(this.currentVideoElement);
      } else {
        console.error('Video element not available for tracking.');
      }
    }
  }

  public enableTracking(): void {
    this.isEnabled = true;
    if (!this.mediaPipeLoaded) {
      this.forceInitializeMediaPipe();
    }
  }

  public disableTracking(): void {
    this.isEnabled = false;
    this.stopTracking();
  }

  public getTrackingStats(): {
    isTracking: boolean;
    faceDetected: boolean;
    gazeAccuracy: number;
    warningsTriggered: number;
    isCalibrated: boolean;
  } {
    return {
      isTracking: this.isTracking.value,
      faceDetected: this.eyeTrackingData.value.faceDetected,
      gazeAccuracy: this.eyeTrackingData.value.confidence,
      warningsTriggered: 0,
      isCalibrated: this.isCalibrated
    };
  }

  /**
   * Get detailed gaze direction violation statistics
   */
  public getGazeDirectionStats(): {
    currentViolation: 'up' | 'right' | 'down' | 'left' | 'none';
    consecutiveFrames: number;
    lookingUp: number;
    lookingDown: number;
    lookingLeft: number;
    lookingRight: number;
    totalViolations: number;
  } {
    const currentData = this.eyeTrackingData.value;


    return {
      currentViolation: currentData.gazeDirectionViolation || 'none',
      consecutiveFrames: currentData.consecutiveGazeDirectionFrames || 0,
      lookingUp: this.consecutiveFramesLookingUp,
      lookingDown: this.consecutiveFramesLookingDown,
      lookingLeft: this.consecutiveFramesLookingLeft,
      lookingRight: this.consecutiveFramesLookingRight,
      totalViolations: this.totalViolations
    };
  }

  /**
   * Get comprehensive tracking statistics including gaze direction violations
   */
  public getComprehensiveTrackingStats(): any {
    const basicStats = this.getTrackingStats();
    const gazeStats = this.getGazeDirectionStats();
    const videoStatus = this.checkVideoElementStatus();


    return {
      ...basicStats,
      ...gazeStats,
      videoStatus,
      mediaPipeStatus: this.getMediaPipeStatus(),
      currentWarning: this.currentWarning,
      showWarning: this.showWarning,
      lastWarningTime: this.lastWarningTime,
      lastGazeDirectionWarningTime: this.lastGazeDirectionWarningTime
    };
  }

  /**
   * Manually test gaze direction violations for debugging - Enhanced for better testing
   */
  public testGazeDirectionViolations(): void {


    const testDirections = [
      { name: 'Looking Up', x: 0, y: -0.04 },
      { name: 'Looking Down', x: 0, y: 0.04 },
      { name: 'Looking Left', x: -0.04, y: 0 },
      { name: 'Looking Right', x: 0.04, y: 0 }
    ];


    testDirections.forEach((direction, index) => {
      setTimeout(() => {


        // Reset counters first
        this.resetGazeDirectionCounters();


        // Simulate multiple frames to trigger violation
        for (let i = 0; i < this.GAZE_DIRECTION_VIOLATION_FRAMES + 1; i++) {
          this.detectGazeDirectionViolations(direction);
        }


        // Log the results
        const stats = this.getGazeDirectionStats();


        // Reset counters for next test
        setTimeout(() => {
          this.resetGazeDirectionCounters();
        }, 1000);
      }, index * 3000);
    });
  }

  /**
   * Test warning popup display
   */
  public testWarningPopup(): void {
    this.triggerGazeDirectionWarning('Test warning: Please look at the screen', 'test');
  }

  /**
   * Test video blinking fix - ensures warnings display without affecting video
   */
  public testVideoBlinkingFix(): void {


    // Test different warning scenarios
    const testWarnings = [
      'Please look at the screen during the assessment.',
      'No face detected. Please ensure your face is visible in the camera.',
      'Multiple faces detected. Please ensure only one person is visible.',
      'Please look at the screen. Looking up is not allowed during the assessment.',
      'Please look at the screen. Looking down is not allowed during the assessment.',
      'Please look at the screen. Looking left is not allowed during the assessment.',
      'Please look at the screen. Looking right is not allowed during the assessment.'
    ];


    testWarnings.forEach((warning, index) => {
      setTimeout(() => {
        this.triggerWarning(warning);
      }, index * 3000); // 3 second intervals
    });


  }

  /**
   * Test gaze direction violations manually for debugging
   */
  public testGazeDirectionDetection(): void {


    const testDirections = [
      { name: 'Looking Up', x: 0, y: -0.03 },
      { name: 'Looking Down', x: 0, y: 0.03 },
      { name: 'Looking Left', x: -0.03, y: 0 },
      { name: 'Looking Right', x: 0.03, y: 0 }
    ];


    testDirections.forEach((direction, index) => {
      setTimeout(() => {


        // Reset counters first
        this.resetGazeDirectionCounters();


        // Simulate multiple frames to trigger violation
        for (let i = 0; i < this.GAZE_DIRECTION_VIOLATION_FRAMES + 1; i++) {
          this.detectGazeDirectionViolations(direction);
        }


        // Log the results
        const stats = this.getGazeDirectionStats();


        // Reset counters for next test
        setTimeout(() => {
          this.resetGazeDirectionCounters();
        }, 1000);
      }, index * 3000);
    });


  }

  /**
   * Test non-freezing detection - ensures UI remains responsive
   */
  public testNonFreezingDetection(): void {


    // Test intensive operations to ensure no freezing
    const startTime = Date.now();


    // Simulate heavy detection operations
    for (let i = 0; i < 100; i++) {
      setTimeout(() => {
        this.processFallbackDetectionSmoothly();
        this.detectGazeDirectionViolations({ x: 0.1, y: 0.1 });
      }, i * 10);
    }


    setTimeout(() => {
      const endTime = Date.now();
      const duration = endTime - startTime;
    }, 2000);


  }

  /**
   * Force show alert message for testing
   */
  public forceShowAlert(message: string = 'Test Alert: Please look at the screen'): void {
    this.currentWarning = message;
    this.showWarning = true;
    this.warningTriggered.emit(message);


    setTimeout(() => {
      this.closeWarning();
    }, 5000);
  }

  /**
   * Test all alert types
   */
  public testAllAlerts(): void {


    const testMessages = [
      'No face detected. Please ensure your face is visible in the camera.',
      'Please look at the screen. Looking up is not allowed during the assessment.',
      'Please look at the screen. Looking down is not allowed during the assessment.',
      'Please look at the screen. Looking left is not allowed during the assessment.',
      'Please look at the screen. Looking right is not allowed during the assessment.',
      'Multiple faces detected. Please ensure only one person is visible.',
      'Please look at the screen during the assessment.'
    ];


    testMessages.forEach((message, index) => {
      setTimeout(() => {
        this.forceShowAlert(message);
      }, index * 2000); // 2 second intervals
    });


  }

  /**
   * Get current gaze direction values for debugging
   */
  public getCurrentGazeDirection(): { x: number; y: number; threshold: number } {
    const currentData = this.eyeTrackingData.value;
    return {
      x: currentData.gazeDirection.x,
      y: currentData.gazeDirection.y,
      threshold: this.GAZE_DIRECTION_VIOLATION_THRESHOLD
    };
  }

  /**
   * Reset all gaze direction violation counters
   */
  public resetGazeDirectionCounters(): void {
    this.consecutiveFramesLookingUp = 0;
    this.consecutiveFramesLookingDown = 0;
    this.consecutiveFramesLookingLeft = 0;
    this.consecutiveFramesLookingRight = 0;
    this.lastGazeDirectionWarningTime = 0;


    // Reset the current data
    const currentData = this.eyeTrackingData.value;
    const newData: EyeTrackingData = {
      ...currentData,
      gazeDirectionViolation: 'none',
      consecutiveGazeDirectionFrames: 0
    };
    this.eyeTrackingData.next(newData);


  }

  /**
   * Reset specific gaze direction counter to prevent immediate re-triggering
   */
  private resetSpecificGazeDirectionCounter(violation: 'up' | 'right' | 'down' | 'left' | 'none'): void {
    switch (violation) {
      case 'up':
        this.consecutiveFramesLookingUp = 0;
        break;
      case 'down':
        this.consecutiveFramesLookingDown = 0;
        break;
      case 'left':
        this.consecutiveFramesLookingLeft = 0;
        break;
      case 'right':
        this.consecutiveFramesLookingRight = 0;
        break;
    }


    // Note: We only reset the internal counters, not the tracking data
    // The tracking data should reflect the actual current gaze state
    // The consecutiveGazeDirectionFrames will be updated naturally in the next detection cycle
  }

  public recalibrate(): void {
    this.startCalibration();
  }

  private getCurrentUserID(): number {
    if (typeof this.userID === 'number' && !isNaN(this.userID)) {
      return this.userID;
    }
    if (typeof this.candidateId === 'number' && !isNaN(this.candidateId)) {
      return this.candidateId;
    }
    if (typeof this.candidateId === 'string' && !isNaN(Number(this.candidateId))) {
      return Number(this.candidateId);
    }
    return 0;
  }

  private getInterviewScheduleID(): number {
    if (typeof this.interviewScheduleID === 'number' && !isNaN(this.interviewScheduleID)) {
      return this.interviewScheduleID;
    }
    if (typeof this.sessionId === 'number' && !isNaN(this.sessionId)) {
      return this.sessionId;
    }
    return 0;
  }

  private updateViolationStatus(violationType: string, status: 'SENT' | 'FAILED' | 'PENDING'): void {
  }

  private mapSeverityLevel(severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'): 'low' | 'medium' | 'high' | 'critical' {
    switch (severity) {
      case 'LOW':
        return 'low';
      case 'MEDIUM':
        return 'medium';
      case 'HIGH':
        return 'high';
      case 'CRITICAL':
        return 'critical';
      default:
        return 'low';
    }
  }

  /**
   * Comprehensive test for all eye tracking functionality
   */
  public testCompleteEyeTracking(): void {
    // Test 1: Video validation
    if (this.currentVideoElement) {
      const isValid = this.validateVideoElement(this.currentVideoElement);
     
     
    }


    // Test 2: Alert system
    this.testAllAlerts();


    // Test 3: Gaze direction detection
    setTimeout(() => {
      this.testGazeDirectionDetection();
    }, 2000);


    // Test 4: No-face detection
    setTimeout(() => {
      this.triggerWarning('No face detected. Please ensure your face is visible in the camera.');
    }, 4000);


    // Test 5: Fallback detection
    setTimeout(() => {
      this.processFallbackFaceDetection();
    }, 6000);


  }

  /**
   * Manually trigger calibration for better accuracy
   */
  public triggerCalibration(): void {
    this.startCalibration();
  }

  /**
   * Get calibration status
   */
  public getCalibrationStatus(): { isCalibrated: boolean; center: { x: number; y: number }; samples: number } {
    return {
      isCalibrated: this.isCalibrated,
      center: this.calibrationCenter,
      samples: this.calibrationData.length
    };
  }

  /**
   * Reset calibration and start fresh
   */
  public resetCalibration(): void {
    this.isCalibrated = false;
    this.calibrationData = [];
    this.calibrationCenter = { x: 0, y: 0 };
  }

  /**
   * Test violation sending to backend - for debugging
   */
  public testViolationSending(): void {


    // Check session status
    const isSessionActive = this.botViolationTrackingService.isSessionActive();




    if (!isSessionActive) {
      this.initializeViolationTrackingSession();
    }


    // Create a test violation
    const testViolation: EyeTrackingViolation = {
      violationType: 'LOOKING_AWAY',
      timestamp: new Date(),
      severity: 'medium',
      confidenceScore: 0.8,
      eyePosition: { x: 0.1, y: 0.1 },
      facePosition: { x: 0.5, y: 0.5 },
      eyeClosureRatio: 1.0,
      focusScore: 75
    };


    this.sendViolationToBackend(testViolation);
  }

  /**
   * Get comprehensive debugging information
   */
  public getDebugInfo(): any {
    return {
      sessionStatus: {
        isSessionActive: this.botViolationTrackingService.isSessionActive(),
        candidateId: this.candidateId,
        sessionId: this.sessionId,
        interviewScheduleID: this.interviewScheduleID,
        userID: this.userID
      },
      trackingStatus: {
        isTracking: this.isTracking.value,
        isEnabled: this.isEnabled,
        mediaPipeLoaded: this.mediaPipeLoaded,
        isCalibrated: this.isCalibrated
      },
      currentData: this.eyeTrackingData.value,
      violationStats: {
        lastViolationTime: this.lastViolationTime,
        lastWarningTime: this.lastWarningTime,
        consecutiveFramesLookingAway: this.consecutiveFramesLookingAway,
        consecutiveFramesNoFace: this.consecutiveFramesNoFace,
        consecutiveFramesMultipleFaces: this.consecutiveFramesMultipleFaces
      }
    };
  }
}
