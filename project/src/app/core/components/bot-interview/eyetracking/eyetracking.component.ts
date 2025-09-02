import { Component, OnInit, OnDestroy, Input, Output, EventEmitter, ViewChild, ElementRef } from '@angular/core';
import { BehaviorSubject, Observable, Subscription } from 'rxjs';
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
  styleUrls: ['./eyetracking.component.scss']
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
  private readonly WARNING_COOLDOWN = 1000; // Changed from 3000 to 1000 for faster response
  
  private isCalibrated = false;
  private calibrationFrames = 0;
  private readonly CALIBRATION_FRAMES = 10; // Changed from 30 to 10 for faster calibration
  private centerGaze = { x: 0.5, y: 0.5 };
  private gazeCalibrationSamples: { x: number; y: number }[] = [];
  
  private readonly HORIZONTAL_GAZE_THRESHOLD = 0.05; // Changed from 0.08 to 0.05 for more sensitive detection
  private readonly VERTICAL_GAZE_THRESHOLD = 0.04; // Changed from 0.06 to 0.04 for more sensitive detection
  private readonly HEAD_TURN_THRESHOLD = 20; // Changed from 25 to 20 for more sensitive detection
  private readonly EYE_ASPECT_RATIO_THRESHOLD = 0.25;
  private readonly BLINK_CONFIDENCE_THRESHOLD = 0.6;
  private readonly MAX_BLINK_FRAMES = 8;
  private readonly MIN_OPEN_FRAMES = 3;
  
  // Gaze direction violation thresholds
  private readonly GAZE_DIRECTION_VIOLATION_THRESHOLD = 0.08; // Threshold for detecting gaze direction violations
  private readonly GAZE_DIRECTION_VIOLATION_FRAMES = 3; // Consecutive frames needed to trigger violation
  private readonly GAZE_DIRECTION_WARNING_COOLDOWN = 2000; // Cooldown between gaze direction warnings
  
  private dataProcessingInterval: any;
  private trackingInterval: any;
  private animationFrame: any;
  
  public showWarning: boolean = false;
  public currentWarning: string = '';
  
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
  
  // Gaze direction violation tracking
  private consecutiveFramesLookingUp = 0;
  private consecutiveFramesLookingDown = 0;
  private consecutiveFramesLookingLeft = 0;
  private consecutiveFramesLookingRight = 0;
  private lastGazeDirectionWarningTime = 0;
  
  private currentVideoElement: HTMLVideoElement | null = null;
  
  public isTracking$ = this.isTracking.asObservable();
  public eyeTrackingData$ = this.eyeTrackingData.asObservable();

  private subscriptions: Subscription[] = [];

  constructor(private botViolationTrackingService: BotViolationTrackingService) {}

  ngOnInit(): void {
    this.initializeMediaPipe();
    
    if (this.candidateId && this.sessionId && this.interviewScheduleID) {
      this.botViolationTrackingService.initializeSession(
        Number(this.interviewScheduleID),
        Number(this.userID || this.candidateId),
        Number(this.candidateId),
        Number(this.sessionId)
      );
    }
  }

  ngOnDestroy(): void {
    this.stopTracking();
    if (this.botViolationTrackingService.isSessionActive()) {
      this.botViolationTrackingService.endSession('PANEL_CLOSED');
    }
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  public async startTracking(videoElement: HTMLVideoElement): Promise<void> {
    if (!this.isEnabled) {
      return;
    }

    if (!this.validateVideoElement(videoElement)) {
      return;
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

      this.dataProcessingInterval = setInterval(() => {
        this.processFallbackFaceDetection();
      }, 500);

    } catch (error) {
      console.error('Failed to start eye tracking:', error);
    }
  }

  public async startTrackingWithRetry(videoElement: HTMLVideoElement, maxRetries: number = 3): Promise<void> {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        await this.startTracking(videoElement);
        
        if (this.isTracking.value) {
          return;
        } else {
          console.warn(`⚠️ Eye tracking start failed on attempt ${attempt}`);
        }
      } catch (error) {
        console.error(`❌ Error starting eye tracking on attempt ${attempt}:`, error);
      }
      
      if (attempt < maxRetries) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    console.error(`❌ Failed to start eye tracking after ${maxRetries} attempts`);
  }

  private createTrackingCanvas(): void {
    try {
      this.canvas = document.createElement('canvas');
      this.canvas.style.display = 'none';
      this.canvas.style.position = 'absolute';
      this.canvas.style.top = '0';
      this.canvas.style.left = '0';
      this.canvas.style.pointerEvents = 'none';
      
      document.body.appendChild(this.canvas);
      
      this.canvasCtx = this.canvas.getContext('2d');
      
      if (this.canvasCtx) {
      } else {
      }
    } catch (error) {
      console.error('Error creating tracking canvas:', error);
    }
  }

  private validateVideoElement(videoElement: HTMLVideoElement): boolean {
    if (!videoElement) {
      console.error('No video element provided');
      return false;
    }

    if (!videoElement.srcObject && !videoElement.src) {
      console.error('Video element has no source');
      return false;
    }

    if (videoElement.videoWidth === 0 || videoElement.videoHeight === 0) {
      console.error('Video dimensions not available:', {
        width: videoElement.videoWidth,
        height: videoElement.videoHeight
      });
      return false;
    }

    if (videoElement.readyState < 2) {
      console.error('Video not ready for playback:', {
        readyState: videoElement.readyState,
        paused: videoElement.paused,
        ended: videoElement.ended
      });
      return false;
    }

    return true;
  }

  stopTracking(): void {
    this.isTracking.next(false);
    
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
      'https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js',
      'https://cdn.jsdelivr.net/npm/@mediapipe/control_utils/control_utils.js',
      'https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils/drawing_utils.js',
      'https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/face_mesh.js'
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
                return `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`;
              }
            });

            this.faceMesh.setOptions({
              maxNumFaces: 2,
              refineLandmarks: true,
              minDetectionConfidence: 0.8,
              minTrackingConfidence: 0.8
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
    
    this.consecutiveFramesLookingAway = 0;
    this.consecutiveFramesNoFace = 0;
    this.consecutiveFramesMultipleFaces = 0;
    
    // Reset gaze direction violation counters
    this.consecutiveFramesLookingUp = 0;
    this.consecutiveFramesLookingDown = 0;
    this.consecutiveFramesLookingLeft = 0;
    this.consecutiveFramesLookingRight = 0;
    this.lastGazeDirectionWarningTime = 0;
  }

  private updateCalibration(gazeDirection: { x: number; y: number }): void {
    if (this.calibrationFrames < this.CALIBRATION_FRAMES) {
      this.gazeCalibrationSamples.push(gazeDirection);
      this.calibrationFrames++;
      
      if (this.calibrationFrames === this.CALIBRATION_FRAMES) {
        this.centerGaze = this.calculateAverageGaze(this.gazeCalibrationSamples);
        this.isCalibrated = true;
      }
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
    if (!this.canvas || !this.canvasCtx || !this.isTracking.value) return;

    this.canvasCtx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    const currentData = this.eyeTrackingData.value;
    const newData: EyeTrackingData = { ...currentData };

    if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
      const faces = results.multiFaceLandmarks;
      
      newData.multipleFaces = faces.length > 1;
      newData.faceDetected = true;

      if (faces.length === 1) {
        const landmarks = faces[0];
        
        const gazeData = this.calculateProductionGaze(landmarks);
        
        newData.gazeDirection = gazeData.direction;
        newData.eyesOpen = gazeData.eyesOpen;
        newData.confidence = gazeData.confidence;
        newData.gazeDeviation = gazeData.gazeDeviation;
        newData.headPose = gazeData.headPose;

        if (!this.isCalibrated) {
          this.updateCalibration(gazeData.direction);
        }

        this.updateAdvancedBlinkDetection(gazeData.eyesOpen, gazeData.confidence);
        this.detectGazeDirectionViolations(gazeData.direction);

        newData.isLookingAtScreen = this.isLookingAtScreenProduction(gazeData) && !this.isBlinking && this.isCalibrated;

        this.updateFaceMetrics(landmarks, gazeData);

        this.consecutiveFramesNoFace = 0;
        this.consecutiveFramesMultipleFaces = 0;
        
      } else {
        this.consecutiveFramesMultipleFaces++;
        this.consecutiveFramesNoFace = 0;
        newData.isLookingAtScreen = false;
      }
    } else {
      newData.faceDetected = false;
      newData.multipleFaces = false;
      newData.isLookingAtScreen = false;
      newData.confidence = 0;
      
      this.consecutiveFramesNoFace++;
      this.consecutiveFramesLookingAway = 0;
      this.consecutiveFramesMultipleFaces = 0;
      
    }

    this.eyeTrackingData.next(newData);
    this.checkAndTriggerWarnings();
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
                await this.faceMesh.send({ image: this.currentVideoElement });
              } catch (error) {
                console.error('Error processing frame with MediaPipe:', error);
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
   * Detect and track gaze direction violations
   */
  private detectGazeDirectionViolations(gazeDirection: { x: number; y: number }): void {
    const x = gazeDirection.x;
    const y = gazeDirection.y;
    
    // Reset all counters first
    this.consecutiveFramesLookingUp = 0;
    this.consecutiveFramesLookingDown = 0;
    this.consecutiveFramesLookingLeft = 0;
    this.consecutiveFramesLookingRight = 0;
    
    // Check horizontal gaze (left/right)
    if (x > this.GAZE_DIRECTION_VIOLATION_THRESHOLD) {
      this.consecutiveFramesLookingRight++;
    } else if (x < -this.GAZE_DIRECTION_VIOLATION_THRESHOLD) {
      this.consecutiveFramesLookingLeft++;
    }
    
    // Check vertical gaze (up/down)
    if (y > this.GAZE_DIRECTION_VIOLATION_THRESHOLD) {
      this.consecutiveFramesLookingDown++;
    } else if (y < -this.GAZE_DIRECTION_VIOLATION_THRESHOLD) {
      this.consecutiveFramesLookingUp++;
    }
    
    // Determine current gaze direction violation
    let currentViolation: 'up' | 'right' | 'down' | 'left' | 'none' = 'none';
    
    if (this.consecutiveFramesLookingUp >= this.GAZE_DIRECTION_VIOLATION_FRAMES) {
      currentViolation = 'up';
    } else if (this.consecutiveFramesLookingDown >= this.GAZE_DIRECTION_VIOLATION_FRAMES) {
      currentViolation = 'down';
    } else if (this.consecutiveFramesLookingLeft >= this.GAZE_DIRECTION_VIOLATION_FRAMES) {
      currentViolation = 'left';
    } else if (this.consecutiveFramesLookingRight >= this.GAZE_DIRECTION_VIOLATION_FRAMES) {
      currentViolation = 'right';
    }
    
    // Update the current data with gaze direction violation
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
    
    // Check for gaze direction violations and trigger warnings
    this.checkGazeDirectionViolations(currentViolation);
  }

  /**
   * Check for gaze direction violations and trigger appropriate warnings
   */
  private checkGazeDirectionViolations(violation: 'up' | 'right' | 'down' | 'left' | 'none'): void {
    const now = Date.now();
    
    if (now - this.lastGazeDirectionWarningTime < this.GAZE_DIRECTION_WARNING_COOLDOWN) {
      return;
    }
    
    let warningMessage = '';
    let violationType = '';
    
    switch (violation) {
      case 'up':
        warningMessage = 'Please look at the screen. Looking up is not allowed during the assessment.';
        violationType = 'looking-up';
        break;
      case 'down':
        warningMessage = 'Please look at the screen. Looking down is not allowed during the assessment.';
        violationType = 'looking-down';
        break;
      case 'left':
        warningMessage = 'Please look at the screen. Looking left is not allowed during the assessment.';
        violationType = 'looking-left';
        break;
      case 'right':
        warningMessage = 'Please look at the screen. Looking right is not allowed during the assessment.';
        violationType = 'looking-right';
        break;
      default:
        return; // No violation
    }
    
    if (warningMessage && violationType) {
      this.triggerGazeDirectionWarning(warningMessage, violationType);
      this.lastGazeDirectionWarningTime = now;
    }
  }

  /**
   * Trigger gaze direction specific warnings
   */
  private triggerGazeDirectionWarning(message: string, violationType: string): void {
    this.currentWarning = message;
    this.showWarning = true;
    this.warningTriggered.emit(message);
    
    setTimeout(() => {
      this.closeWarning();
    }, 5000);
    
    // Capture violation for backend
    if (this.candidateId && this.sessionId && this.interviewScheduleID) {
      const isServiceSessionActive = this.botViolationTrackingService.isSessionActive();
      
      if (isServiceSessionActive) {
        this.captureEyeTrackingViolation(message, violationType);
      } else {
        console.error('❌ Cannot capture gaze direction violation - service session not active');
      }
    } else {
      console.error('❌ Cannot capture gaze direction violation - missing required IDs');
    }
  }

  private checkAndTriggerWarnings(): void {
    const now = Date.now();
    
    if (this.consecutiveFramesLookingAway >= 1 && !this.isBlinking) {
      if (now - this.lastWarningTime > this.WARNING_COOLDOWN) {
        this.triggerWarning('Please look at the screen during the assessment.');
        this.lastWarningTime = now;
        this.consecutiveFramesLookingAway = 0;
      }
    }

    if (this.consecutiveFramesNoFace >= 1) {
      if (now - this.lastWarningTime > this.WARNING_COOLDOWN) {
        this.triggerWarning('Please ensure your face is visible in the camera frame.');
        this.lastWarningTime = now;
      }
    }

    if (this.consecutiveFramesMultipleFaces >= 1) {
      if (now - this.lastWarningTime > this.WARNING_COOLDOWN) {
        this.triggerWarning('Please ensure you are alone during the assessment.');
        this.lastWarningTime = now;
        this.consecutiveFramesMultipleFaces = 0;
      }
    }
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
    const referenceGaze = this.centerGaze;
    
    if (!this.isCalibrated) {
      referenceGaze.x = 0.5;
      referenceGaze.y = 0.5;
    }
    
    const horizontalDeviation = Math.abs(gazeData.direction.x - referenceGaze.x);
    const verticalDeviation = Math.abs(gazeData.direction.y - referenceGaze.y);

    const headTurnedAway = Math.abs(gazeData.headPose.yaw) > this.HEAD_TURN_THRESHOLD || 
                          Math.abs(gazeData.headPose.pitch) > this.HEAD_TURN_THRESHOLD;

    const horizontalOK = horizontalDeviation < this.HORIZONTAL_GAZE_THRESHOLD;
    const verticalOK = verticalDeviation < this.VERTICAL_GAZE_THRESHOLD;

    return horizontalOK && 
           verticalOK && 
           gazeData.eyesOpen && 
           gazeData.confidence > 0.7 && 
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
    
    const { backendViolationType, severity } = this.mapWarningToBackendType(warningMessage);
    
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
      default:
        durationSeconds = 1.0;
        consecutiveFrames = 30;
    }

    const violation: EyeTrackingViolation = {
      violationType: backendViolationType as 'NO_FACE' | 'MULTIPLE_FACES' | 'LOOKING_AWAY',
      timestamp: new Date(),
      severity: this.mapSeverityLevel(severity),
      confidenceScore: currentData.confidence,
      eyePosition: { x: currentData.gazeDirection.x, y: currentData.gazeDirection.y },
      facePosition: { x: 0, y: 0 },
      eyeClosureRatio: currentData.eyesOpen ? 1.0 : 0.0,
      focusScore: this.calculateAttentionScore({ direction: currentData.gazeDirection, confidence: currentData.confidence })
    };
    
    this.sendViolationToBackend(violation);
    
    this.violationDetected.emit(violation);
  }

  private mapWarningToBackendType(warningMessage: string): { backendViolationType: string; severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' } {
    if (warningMessage.includes('maintain focus on the screen')) {
      return { backendViolationType: 'LOOKING_AWAY', severity: 'MEDIUM' };
    } else if (warningMessage.includes('looking away')) {
      return { backendViolationType: 'LOOKING_AWAY', severity: 'MEDIUM' };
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
    
    if (now - this.lastViolationCheckTime < 2000) { // Changed from VIOLATION_CHECK_THROTTLE to 2000
      return;
    }
    
    this.lastViolationCheckTime = now;
    
    this.currentWarning = message;
    this.showWarning = true;
    this.warningTriggered.emit(message);
    
    setTimeout(() => {
      this.closeWarning();
    }, 5000);
    
    let violationType = 'unknown';
    if (message.includes('maintain focus on the screen')) violationType = 'looking-away';
    else if (message.includes('looking away')) violationType = 'looking-away';
    else if (message.includes('face is visible') || message.includes('face not detected') || message.includes('ensure your face is visible')) violationType = 'no-face';
    else if (message.includes('alone') || message.includes('multiple faces')) violationType = 'multiple-faces';
    else if (message.includes('Looking up is not allowed')) violationType = 'looking-up';
    else if (message.includes('Looking down is not allowed')) violationType = 'looking-down';
    else if (message.includes('Looking left is not allowed')) violationType = 'looking-left';
    else if (message.includes('Looking right is not allowed')) violationType = 'looking-right';
    
    if (this.candidateId && this.sessionId && this.interviewScheduleID) {
      
      const isServiceSessionActive = this.botViolationTrackingService.isSessionActive();
      
      if (isServiceSessionActive) {
        this.captureEyeTrackingViolation(message, violationType);
      } else {
        console.error('❌ Cannot capture violation - service session not active');
      }
    } else {
      console.error('❌ Cannot capture violation - missing required IDs:', {
        candidateId: this.candidateId,
        sessionId: this.sessionId,
        interviewScheduleID: this.interviewScheduleID
      });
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

      this.canvasCtx.drawImage(
        this.currentVideoElement,
        0, 0,
        this.canvas.width,
        this.canvas.height
      );

      const imageData = this.canvasCtx.getImageData(0, 0, this.canvas.width, this.canvas.height);
      const data = imageData.data;
      
      const faceDetected = this.detectFaceBySkinTone(data, this.canvas.width, this.canvas.height);
      
      const currentData = this.eyeTrackingData.value;
      const newData: EyeTrackingData = { ...currentData };
      
      if (faceDetected) {
        newData.faceDetected = true;
        newData.multipleFaces = false;
        newData.isLookingAtScreen = true;
        newData.eyesOpen = true;
        newData.confidence = 0.7;
        
        this.consecutiveFramesNoFace = 0;
        this.consecutiveFramesMultipleFaces = 0;
        this.consecutiveFramesLookingAway = 0;
        
      } else {
        newData.faceDetected = false;
        newData.multipleFaces = false;
        newData.isLookingAtScreen = false;
        newData.confidence = 0;
        
        this.consecutiveFramesNoFace++;
        this.consecutiveFramesLookingAway = 0;
        this.consecutiveFramesMultipleFaces = 0;
        
        // Trigger violation immediately when no face is detected
        if (this.candidateId && this.sessionId && this.interviewScheduleID) {
          this.captureEyeTrackingViolation('Please ensure your face is visible in the camera frame.', 'no-face');
        }
      }
      
      this.eyeTrackingData.next(newData);
      
      this.checkAndTriggerWarnings();
      
    } catch (error) {
      console.error('Error in fallback face detection:', error);
    }
  }

  private detectFaceBySkinTone(data: Uint8ClampedArray, width: number, height: number): boolean {
    let skinPixels = 0;
    let totalPixels = width * height;
    
    for (let i = 0; i < data.length; i += 8) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      
      if (this.isSkinTone(r, g, b)) {
        skinPixels++;
      }
    }
    
    const skinRatio = skinPixels / (totalPixels / 8);
    
    const isFaceDetected = skinRatio > 0.10;
    
    return isFaceDetected;
  }

  private isSkinTone(r: number, g: number, b: number): boolean {
    return (
      r > 80 && g > 40 && b > 20 &&
      r > g && r > b &&
      Math.abs(r - g) > 10 &&
      Math.abs(r - b) > 10 &&
      r < 255 && g < 255 && b < 255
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
    if (!this.candidateId || !this.sessionId || !this.interviewScheduleID) {
      console.error('❌ Cannot send violation - missing required IDs:', {
        candidateId: this.candidateId,
        sessionId: this.sessionId,
        interviewScheduleID: this.interviewScheduleID
      });
      return;
    }
    
    this.botViolationTrackingService.recordEyeTrackingViolation(violation).subscribe({
      next: (response: any) => {
        this.updateViolationStatus(violation.violationType, 'SENT');
        
      },
      error: (error: any) => {
        console.error('❌ Failed to send eye tracking violation to API:', error);
        this.updateViolationStatus(violation.violationType, 'FAILED');
        
        this.retryViolationSubmission(violation);
      }
    });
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
   * Manually test gaze direction violations for debugging
   */
  public testGazeDirectionViolations(): void {
    console.log('🧪 Testing gaze direction violations...');
    
    const testDirections = [
      { name: 'Looking Up', x: 0, y: -0.1 },
      { name: 'Looking Down', x: 0, y: 0.1 },
      { name: 'Looking Left', x: -0.1, y: 0 },
      { name: 'Looking Right', x: 0.1, y: 0 }
    ];
    
    testDirections.forEach((direction, index) => {
      setTimeout(() => {
        console.log(`🧪 Testing ${direction.name}...`);
        this.detectGazeDirectionViolations(direction);
        
        // Log the results
        const stats = this.getGazeDirectionStats();
        console.log(`📊 ${direction.name} results:`, stats);
      }, index * 1000);
    });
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
    
    console.log('✅ Gaze direction violation counters reset');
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
} 