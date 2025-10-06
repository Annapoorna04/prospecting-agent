import { Component, OnInit, OnDestroy, Input, Output, EventEmitter, ViewChild, ElementRef } from '@angular/core';
import { BehaviorSubject, Observable, Subscription } from 'rxjs';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { BotViolationTrackingService, EyeTrackingViolation } from '../../../../shared/services/bot-violationtracking.service';

declare global {
  interface Window {
    FaceMesh: any;
    Camera: any;
  }
}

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
  
  @Output() violationDetected = new EventEmitter<any>();
  @Output() warningTriggered = new EventEmitter<string>();
  
  @ViewChild('videoElement') videoElement!: ElementRef<HTMLVideoElement>;
  @ViewChild('canvasElement') canvasElement!: ElementRef<HTMLCanvasElement>;

  private faceMesh: any;
  private camera: any;
  private canvas: HTMLCanvasElement | null = null;
  private canvasCtx: CanvasRenderingContext2D | null = null;
  private mediaPipeLoaded = false;
  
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
  private readonly BLINK_HISTORY_SIZE = 15;
  
  private lastDataProcessTime = 0;
  private lastViolationCheckTime = 0;
  private lastAnalysisTime = 0;
  private lastWarningTime = 0;
  private lastViolationTime = 0;
  private lastGazeDirectionViolationTime = 0;
  private readonly WARNING_COOLDOWN = 5000; // Increased to prevent excessive warnings and looping alerts
  
  private isCalibrated = false;
  private calibrationFrames = 0;
  private readonly CALIBRATION_FRAMES = 30;
  private centerGaze = { x: 0.5, y: 0.5 };
  private gazeCalibrationSamples: { x: number; y: number }[] = [];
  
  private readonly HORIZONTAL_GAZE_THRESHOLD = 0.08;
  private readonly VERTICAL_GAZE_THRESHOLD = 0.06;
  private readonly HEAD_TURN_THRESHOLD = 25;
  private readonly EYE_ASPECT_RATIO_THRESHOLD = 0.25;
  private readonly BLINK_CONFIDENCE_THRESHOLD = 0.6;
  private readonly MAX_BLINK_FRAMES = 8;
  private readonly MIN_OPEN_FRAMES = 3;
  
  // Gaze direction violation thresholds - Made less sensitive to reduce false positives and looping
  private readonly GAZE_DIRECTION_VIOLATION_THRESHOLD = 0.20; // Slightly relaxed to detect real eye movements
  private readonly GAZE_DIRECTION_VIOLATION_FRAMES = 4; // Reduced for faster detection
  private readonly GAZE_DIRECTION_WARNING_COOLDOWN = 5000; // Increased to prevent spam and looping
  // Calibration and stability tracking
  private calibrationData: { x: number; y: number }[] = [];
  private calibrationCenter: { x: number; y: number } = { x: 0, y: 0 };
  private readonly CALIBRATION_SAMPLES = 30; // Number of samples for calibration
  private readonly CALIBRATION_THRESHOLD_MULTIPLIER = 1.5; // Keep calibrated threshold modest to avoid missing violations
  
  // Head-pose based violation thresholds with hysteresis (degrees)
  private readonly HEAD_YAW_VIOLATION_DEG_ENTER = 18;
  private readonly HEAD_YAW_VIOLATION_DEG_EXIT = 12;
  private readonly HEAD_PITCH_VIOLATION_DEG_ENTER = 12; // for down
  private readonly HEAD_PITCH_VIOLATION_DEG_EXIT = 8;  // for down
  // More sensitive thresholds for UP (pitch negative)
  private readonly HEAD_PITCH_UP_VIOLATION_DEG_ENTER = 6;
  private readonly HEAD_PITCH_UP_VIOLATION_DEG_EXIT = 3;
  private readonly HEAD_DIRECTION_VIOLATION_FRAMES = 4; // faster detection
  private dataProcessingInterval: any;
  private trackingInterval: any;
  private animationFrame: any;
  
  // Processing cadence and temporal smoothing
  private readonly PROCESSING_INTERVAL_MS = 66; // ~15 FPS for stability and accuracy
  private readonly SMOOTHING_ALPHA = 0.35; // More responsive smoothing
  private readonly HEAD_SMOOTHING_ALPHA = 0.25; // Separate, even more responsive for head pose
  private smoothedGazeDirection: { x: number; y: number } = { x: 0, y: 0 };
  private smoothedHeadPose: { yaw: number; pitch: number } = { yaw: 0, pitch: 0 };
  
  // Eye-corner proximity (extreme eye movement) detection
  private readonly EYE_CORNER_PROXIMITY_THRESHOLD = 0.60; // 0..1 of half eye width
  private readonly EYE_CORNER_DURATION_MS = 5000; // 5 seconds sustained
  private readonly EYE_CORNER_WARNING_COOLDOWN = 5000;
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

  // Pin MediaPipe FaceMesh base to a known-good version to avoid asset load failures
  private readonly MEDIAPIPE_FACEMESH_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@0.4.1633559619';

  private subscriptions: Subscription[] = [];

  constructor(private botViolationTrackingService: BotViolationTrackingService) {}

  ngOnInit(): void {
    // Check if MediaPipe is already preloaded from parent component
    this.checkForPreloadedMediaPipe();
    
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
      }
    } else {
    }
  }

  ngOnDestroy(): void {
    this.stopTracking();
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
    
    // Stop face mesh
    if (this.faceMesh) {
      try {
        this.faceMesh.close();
        this.faceMesh = null;
      } catch (error) {
      }
    }
    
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

  public async startTracking(videoElement: HTMLVideoElement): Promise<void> {

    
    if (!this.isEnabled) {

      return;
    }

    if (!this.validateVideoElement(videoElement)) {
     
      // Wait for video to be ready
      await this.waitForVideoReady(videoElement);
    }

    try {
      this.currentVideoElement = videoElement;
      
      this.createTrackingCanvas();
      
      if (!this.canvas || !this.canvasCtx) {

        return;
      }

      this.canvas.width = videoElement.videoWidth || 640;
      this.canvas.height = videoElement.videoHeight || 480;


      this.isTracking.next(true);
      this.startCalibration();

      // Try to start MediaPipe processing only if video is ready
      if (this.mediaPipeLoaded && this.faceMesh && this.validateVideoElement(videoElement)) {

        await this.forceStartMediaPipeProcessing();
      } else {
       
      }

      // Non-blocking processing interval to prevent freezing
      this.dataProcessingInterval = setInterval(() => {
        // Use setTimeout to make processing non-blocking
        setTimeout(() => {
          this.processFallbackFaceDetection();
        }, 0);
      }, 5000); // Increased to 5 seconds to prevent blinking

      // Eye tracking started successfully

    } catch (error) {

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
      
      const checkVideo = () => {
        if (this.validateVideoElement(videoElement)) {
          resolve();
          return;
        }
        
        if (Date.now() - startTime > maxWaitTime) {
          console.warn('Video ready timeout, proceeding with fallback detection');
          resolve();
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
      console.warn('Video dimensions not available, waiting for video to be ready:', {
        width: videoElement.videoWidth,
        height: videoElement.videoHeight,
        readyState: videoElement.readyState
      });
      return false; // Don't allow MediaPipe processing with invalid dimensions
    }

    if (videoElement.readyState < 2) {
      console.warn('Video not ready for processing:', {
        readyState: videoElement.readyState,
        width: videoElement.videoWidth,
        height: videoElement.videoHeight
      });
      return false;
    }

    // Ensure minimum dimensions for MediaPipe
    if (videoElement.videoWidth < 64 || videoElement.videoHeight < 64) {
      console.warn('Video dimensions too small for MediaPipe:', {
        width: videoElement.videoWidth,
        height: videoElement.videoHeight
      });
      return false;
    }

    return true;
  }

  stopTracking(): void {
    this.isTracking.next(false);
    this.showCalibrationMessage = false;

    if (this.camera) {
      try {
        this.camera.stop();
        this.camera = null;
      } catch (error) {
      }
    }
    
    if (this.faceMesh) {
      try {
        this.faceMesh.close();
        this.faceMesh = null;
      } catch (error) {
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

  private checkForPreloadedMediaPipe(): void {
    // Check if MediaPipe is already loaded globally
    if (typeof window !== 'undefined' && window.FaceMesh && window.Camera) {
      try {
        this.faceMesh = new window.FaceMesh({
          locateFile: (file: string) => {
            return `${this.MEDIAPIPE_FACEMESH_BASE}/${file}`;
          }
        });

        this.faceMesh.setOptions({
          maxNumFaces: 2,
          refineLandmarks: true,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5
        });

        this.faceMesh.onResults(this.onFaceMeshResults.bind(this));
        
        this.mediaPipeLoaded = true;
        console.log('Using preloaded MediaPipe FaceMesh');
      } catch (error) {
        console.error('Error using preloaded MediaPipe:', error);
        // Fallback to normal initialization
        this.initializeMediaPipe();
      }
    } else {
      // MediaPipe not preloaded, initialize normally
      this.initializeMediaPipe();
    }
  }

  private async initializeMediaPipe(): Promise<void> {
    try {
      await this.loadMediaPipeScripts();
      await this.ensureMediaPipeModelsLoaded();
      this.mediaPipeLoaded = true;
    } catch (error) {
      this.mediaPipeLoaded = false;
      
      setTimeout(() => {
        this.initializeMediaPipe();
      }, 3000);
    }
  }

  public isMediaPipeReady(): boolean {
    return this.mediaPipeLoaded && !!this.faceMesh;
  }

  public setPreloadedMediaPipe(preloadedFaceMesh: any): void {
    if (preloadedFaceMesh) {
      this.faceMesh = preloadedFaceMesh;
      this.faceMesh.onResults(this.onFaceMeshResults.bind(this));
      this.mediaPipeLoaded = true;
      console.log('Using preloaded MediaPipe from parent component');
    }
  }

  public getMediaPipeStatus(): any {
    return {
      mediaPipeLoaded: this.mediaPipeLoaded,
      faceMesh: !!this.faceMesh,
      isTracking: this.isTracking.value,
      isEnabled: this.isEnabled,
      canvas: !!this.canvas,
      canvasCtx: !!this.canvasCtx
    };
  }

  public async forceInitializeMediaPipe(): Promise<void> {
    try {
      this.mediaPipeLoaded = false;
      await this.initializeMediaPipe();
      
      if (this.mediaPipeLoaded) {
      } else {
      }
    } catch (error) {
    }
  }

  public debugEyeTracking(): void {
  }

  // Attempt to gracefully recover when WASM pipeline aborts due to asset load or graph issues
  private async recoverMediaPipeAfterAbort(): Promise<void> {
    try {
      this.mediaPipeLoaded = false;
      if (this.faceMesh) {
        try { this.faceMesh.close(); } catch {}
        this.faceMesh = null;
      }
      // Small backoff before re-init
      await new Promise(res => setTimeout(res, 300));
      await this.ensureMediaPipeModelsLoaded();
      if (this.mediaPipeLoaded && this.currentVideoElement) {
        await this.forceStartMediaPipeProcessing();
      }
    } catch (e) {
      console.error('Failed to recover MediaPipe after abort:', e);
    }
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

  private async loadMediaPipeScripts(): Promise<void> {
    const scripts = [
      'https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils@0.3.1675466862/camera_utils.js',
      'https://cdn.jsdelivr.net/npm/@mediapipe/control_utils@0.6.1675466862/control_utils.js',
      'https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils@0.3.1675466862/drawing_utils.js',
      `${this.MEDIAPIPE_FACEMESH_BASE}/face_mesh.js`
    ];

    for (const src of scripts) {
      await this.loadScript(src);
    }
  }

  private loadScript(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) {
        resolve();
        return;
      }
      
      const script = document.createElement('script');
      script.src = src;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Failed to load script: ${src}`));
      document.head.appendChild(script);
    });
  }

  private async ensureMediaPipeModelsLoaded(): Promise<void> {
    if (this.mediaPipeLoaded && this.faceMesh) {
      return;
    }

    return new Promise((resolve, reject) => {
      const maxAttempts = 50;
      let attempts = 0;

      const checkMediaPipe = () => {
        attempts++;
        
        if (typeof window !== 'undefined' && window.FaceMesh && window.Camera) {
          try {
            this.faceMesh = new window.FaceMesh({
              locateFile: (file: string) => {
                return `${this.MEDIAPIPE_FACEMESH_BASE}/${file}`;
              }
            });

            this.faceMesh.setOptions({
              maxNumFaces: 2,
              refineLandmarks: true,
              minDetectionConfidence: 0.5,
              minTrackingConfidence: 0.5
            });

            this.faceMesh.onResults(this.onFaceMeshResults.bind(this));
            
            this.mediaPipeLoaded = true;
            resolve();
          } catch (error) {
            console.error('Error initializing MediaPipe models:', error);
            reject(error);
          }
        } else if (attempts >= maxAttempts) {
          const error = new Error('MediaPipe models failed to load within timeout period');
          console.error(error.message);
          reject(error);
        } else {
          setTimeout(checkMediaPipe, 100);
        }
      };

      checkMediaPipe();
    });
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
        
        // Prefer head-pose-based detection to reduce eye-jitter false positives
        this.detectHeadDirectionViolations(this.smoothedHeadPose, gazeData.confidence, newData.faceDetected);
        // Also check eye-based gaze direction violations using smoothed gaze
        this.detectGazeDirectionViolations(this.smoothedGazeDirection);

        // Eye-corner proximity (sustained extreme eyeball to corner)
        this.checkExtremeEyeCorner(landmarks, this.smoothedGazeDirection);
        const smoothedGazeData = {
          ...gazeData,
          direction: this.smoothedGazeDirection,
          headPose: this.smoothedHeadPose
        };
        // For attentiveness, prefer head pose; gaze used secondarily
        newData.isLookingAtScreen = this.isLookingAtScreenProduction(smoothedGazeData) && !this.isBlinking;

        if (!newData.isLookingAtScreen && newData.faceDetected && (newData.confidence >= 0.75)) {
          this.consecutiveFramesLookingAway++;
        } else {
          this.consecutiveFramesLookingAway = 0;
        }

        this.updateFaceMetrics(landmarks, gazeData);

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

  public async forceStartMediaPipeProcessing(): Promise<void> {
    
    if (!this.faceMesh || !this.currentVideoElement || !this.canvas) {
      return;
    }

    try {
      if (window.Camera) {
        
        this.camera = new window.Camera(this.currentVideoElement, {
          onFrame: async () => {
            if (this.faceMesh && this.isTracking.value) {
              try {
                // Validate video element before processing
                if (!this.currentVideoElement || !this.validateVideoElement(this.currentVideoElement)) {
                  console.warn('Skipping MediaPipe processing - invalid video element');
                  return;
                }

                // Check video dimensions are valid
                if (this.currentVideoElement && (this.currentVideoElement.videoWidth === 0 || this.currentVideoElement.videoHeight === 0)) {
                  console.warn('Skipping MediaPipe processing - invalid video dimensions');
                  return;
                }

                // Non-blocking MediaPipe processing at a stable cadence
                const now = Date.now();
                if (now - this.lastMediaPipeProcessTime > this.PROCESSING_INTERVAL_MS) {
                  this.lastMediaPipeProcessTime = now;
                  
                  // Non-blocking processing using setTimeout
                  setTimeout(async () => {
                    try {
                      // Double-check dimensions before sending to MediaPipe
                      if (this.currentVideoElement && this.currentVideoElement.videoWidth > 0 && this.currentVideoElement.videoHeight > 0 && this.currentVideoElement.readyState >= 2) {
                        try {
                          await this.faceMesh.send({ image: this.currentVideoElement });
                        } catch (err) {
                          console.error('MediaPipe processing error (send) caught:', err);
                          // Attempt a one-time reinit on WASM abort-related errors
                          const message = (typeof err === 'object' && err !== null && 'toString' in err)
                            ? String(err)
                            : String(err);
                          if (message.includes('abort') || message.includes('Graph has errors') || message.includes('Failed to read file')) {
                            await this.recoverMediaPipeAfterAbort();
                          }
                        }
                      } else {
                        console.warn('Skipping MediaPipe send - invalid dimensions');
                      }
                    } catch (error) {
                      console.error('MediaPipe processing error:', error);
                    }
                  }, 0);
                }
              } catch (error) {
                console.error('Camera frame processing error:', error);
              }
            }
          }
        });
        
        await this.camera.start();
      } else {
      }
    } catch (error) {
      console.error('Error force starting MediaPipe processing:', error);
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
    console.log('Triggering gaze direction warning:', message);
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
    const leftEyeIndices = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246];
    const rightEyeIndices = [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398];
    const leftIrisIndices = [468, 469, 470, 471, 472];
    const rightIrisIndices = [473, 474, 475, 476, 477];

    const leftEyeCenter = this.getAveragePoint(landmarks, leftEyeIndices);
    const rightEyeCenter = this.getAveragePoint(landmarks, rightEyeIndices);
    const leftIrisCenter = this.getAveragePoint(landmarks, leftIrisIndices);
    const rightIrisCenter = this.getAveragePoint(landmarks, rightIrisIndices);

    const leftGaze = {
      x: (leftIrisCenter.x - leftEyeCenter.x) * 3.5,
      y: (leftIrisCenter.y - leftEyeCenter.y) * 4.5
    };
    
    const rightGaze = {
      x: (rightIrisCenter.x - rightEyeCenter.x) * 3.5,
      y: (rightIrisCenter.y - rightEyeCenter.y) * 4.5
    };

    const avgGaze = {
      x: (leftGaze.x + rightGaze.x) / 2,
      y: (leftGaze.y + rightGaze.y) / 2
    };

    // Gaze movement tracking (silent)

    const leftEAR = this.calculateEyeAspectRatio(landmarks, leftEyeIndices);
    const rightEAR = this.calculateEyeAspectRatio(landmarks, rightEyeIndices);
    const avgEAR = (leftEAR + rightEAR) / 2;
    const eyesOpen = avgEAR > this.EYE_ASPECT_RATIO_THRESHOLD;

    const landmarkQuality = this.calculateLandmarkQuality(landmarks);
    const gazeDistance = Math.sqrt(avgGaze.x * avgGaze.x + avgGaze.y * avgGaze.y);
    const confidence = Math.min(1.0, Math.max(0.0, landmarkQuality * (1.0 - gazeDistance * 0.5)));

    const headPose = this.calculateHeadPose(landmarks);

    return {
      direction: avgGaze,
      eyesOpen,
      confidence,
      gazeDeviation: gazeDistance,
      headPose
    };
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

    const horizontalOK = horizontalDeviation < (this.HORIZONTAL_GAZE_THRESHOLD * (headTurnedAway ? 1 : 2.1));
    const verticalOK = verticalDeviation < (this.VERTICAL_GAZE_THRESHOLD * (headTurnedAway ? 1 : 2.1));

    // Require eyes open OR high confidence to avoid spurious no-movement alerts
    const eyeOrConfidenceOK = gazeData.eyesOpen || gazeData.confidence > 0.7;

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
    
    console.log('🎯 Capturing eye tracking violation:', {
      warningMessage,
      violationType,
      backendViolationType,
      severity,
      currentData: {
        confidence: currentData.confidence,
        gazeDirection: currentData.gazeDirection,
        eyesOpen: currentData.eyesOpen
      },
      sessionStatus: {
        isSessionActive: this.botViolationTrackingService.isSessionActive(),
        candidateId: this.candidateId,
        sessionId: this.sessionId,
        interviewScheduleID: this.interviewScheduleID
      }
    });
    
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
      console.log('Warning throttled:', message, 'Last warning:', now - this.lastWarningTime, 'ms ago');
      return;
    }
    
    this.lastWarningTime = now;
    
    // Force warning display immediatel
    this.currentWarning = message;
    this.showWarning = true;
    this.warningTriggered.emit(message);
    
    // Auto-close warning after 5 seconds
    setTimeout(() => {
      this.closeWarning();
    }, 5000);
    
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

  public closeWarning(): void {
    this.showWarning = false;
    this.currentWarning = '';
  }

  private getCurrentWindowTitle(): string {
    return document.title || 'Unknown';
  }

  private getCurrentApplication(): string {
    return 'Web Browser - ' + (navigator.appName || 'Unknown');
  }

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
    
    if (!isSessionActive) {
      this.initializeViolationTrackingSession();
      
      // Check again after reinitialization
      const isSessionActiveAfterReinit = this.botViolationTrackingService.isSessionActive();
      if (!isSessionActiveAfterReinit) {
        return;
      }
    }
    
    console.log('📤 Sending violation to backend:', {
      violationType: violation.violationType,
      severity: violation.severity,
      confidenceScore: violation.confidenceScore,
      eyePosition: violation.eyePosition,
      facePosition: violation.facePosition,
      eyeClosureRatio: violation.eyeClosureRatio,
      focusScore: violation.focusScore,
      timestamp: violation.timestamp,
      candidateId: this.candidateId,
      sessionId: this.sessionId,
      interviewScheduleID: this.interviewScheduleID
    });
    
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
      this.initializeMediaPipe();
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
    console.log('Testing video blinking fix...');
    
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
        console.log(`Testing warning ${index + 1}: ${warning}`);
        this.triggerWarning(warning);
      }, index * 3000); // 3 second intervals
    });
    
    console.log('Video blinking test completed. Check that video remains smooth during warnings.');
  }

  /**
   * Test gaze direction violations manually for debugging
   */
  public testGazeDirectionDetection(): void {
    console.log('Testing gaze direction detection...');
    
    const testDirections = [
      { name: 'Looking Up', x: 0, y: -0.03 },
      { name: 'Looking Down', x: 0, y: 0.03 },
      { name: 'Looking Left', x: -0.03, y: 0 },
      { name: 'Looking Right', x: 0.03, y: 0 }
    ];
    
    testDirections.forEach((direction, index) => {
      setTimeout(() => {
        console.log(`Testing ${direction.name}...`);
        
        // Reset counters first
        this.resetGazeDirectionCounters();
        
        // Simulate multiple frames to trigger violation
        for (let i = 0; i < this.GAZE_DIRECTION_VIOLATION_FRAMES + 1; i++) {
          this.detectGazeDirectionViolations(direction);
        }
        
        // Log the results
        const stats = this.getGazeDirectionStats();
        console.log(`${direction.name} detection result:`, stats);
        
        // Reset counters for next test
        setTimeout(() => {
          this.resetGazeDirectionCounters();
        }, 1000);
      }, index * 3000);
    });
    
    console.log('Gaze direction detection test completed.');
  }

  /**
   * Test non-freezing detection - ensures UI remains responsive
   */
  public testNonFreezingDetection(): void {
    console.log('Testing non-freezing detection...');
    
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
      console.log(`Non-freezing test completed in ${duration}ms. UI should remain responsive.`);
    }, 2000);
    
    console.log('Non-freezing detection test started. Check that UI remains responsive.');
  }

  /**
   * Force show alert message for testing
   */
  public forceShowAlert(message: string = 'Test Alert: Please look at the screen'): void {
    console.log('Force showing alert:', message);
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
    console.log('Testing all alert types...');
    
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
        console.log(`Testing alert ${index + 1}: ${message}`);
        this.forceShowAlert(message);
      }, index * 2000); // 2 second intervals
    });
    
    console.log('All alert tests completed.');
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
    
    console.log('Gaze direction counters reset');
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
    console.log('Starting comprehensive eye tracking test...');
    
    // Test 1: Video validation
    console.log('Test 1: Video validation');
    if (this.currentVideoElement) {
      const isValid = this.validateVideoElement(this.currentVideoElement);
      console.log('Video validation result:', isValid);
      console.log('Video dimensions:', {
        width: this.currentVideoElement.videoWidth,
        height: this.currentVideoElement.videoHeight,
        readyState: this.currentVideoElement.readyState
      });
    }
    
    // Test 2: Alert system
    console.log('Test 2: Alert system');
    this.testAllAlerts();
    
    // Test 3: Gaze direction detection
    console.log('Test 3: Gaze direction detection');
    setTimeout(() => {
      this.testGazeDirectionDetection();
    }, 2000);
    
    // Test 4: No-face detection
    console.log('Test 4: No-face detection');
    setTimeout(() => {
      this.triggerWarning('No face detected. Please ensure your face is visible in the camera.');
    }, 4000);
    
    // Test 5: Fallback detection
    console.log('Test 5: Fallback detection');
    setTimeout(() => {
      this.processFallbackFaceDetection();
    }, 6000);
    
    console.log('Comprehensive eye tracking test completed. Check console for results.');
  }

  /**
   * Manually trigger calibration for better accuracy
   */
  public triggerCalibration(): void {
    console.log('Manual calibration triggered');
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
    console.log('Calibration reset');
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
