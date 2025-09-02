import { Component, OnInit, OnDestroy, Input, Output, EventEmitter } from '@angular/core';
import { BehaviorSubject, Observable, Subscription } from 'rxjs';
import { BotViolationTrackingService, VoiceTrackingViolation } from '../../../../shared/services/bot-violationtracking.service';

interface VoiceDetectionDataLocal {
  isVoiceDetected: boolean;
  audioLevel: number;
  confidence: number;
  duration: number;
  timestamp: Date;
}

@Component({
  selector: 'hb-voicetracking',
  templateUrl: './voicetracking.component.html',
  styleUrls: ['./voicetracking.component.scss']
})
export class VoicetrackingComponent implements OnInit, OnDestroy {
  @Input() userID: string = '';
  @Input() candidateId: string = '';
  @Input() interviewScheduleID: string = '';
  @Input() sessionId: string = '';
  @Input() isEnabled: boolean = false;
  
  @Output() violationDetected = new EventEmitter<any>();
  @Output() warningTriggered = new EventEmitter<string>();
  
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private microphone: MediaStreamAudioSourceNode | null = null;
  private dataArray: Uint8Array | null = null;
  private animationFrame: number | null = null;
  
  private isDetecting = new BehaviorSubject<boolean>(false);
  private voiceDetectionData = new BehaviorSubject<VoiceDetectionDataLocal>({
    isVoiceDetected: false,
    audioLevel: 0,
    confidence: 0,
    duration: 0,
    timestamp: new Date()
  });
  
  private lastWarningTime = 0;
  private readonly WARNING_COOLDOWN = 2000; // Changed from 5000 to 2000 for faster response
  
  private readonly VOICE_THRESHOLD = 50; // Changed from 70 to 50 for more sensitive detection
  private readonly SILENCE_THRESHOLD = 25;
  private readonly VOICE_DURATION_THRESHOLD = 2000;
  private readonly CONSECUTIVE_FRAMES_THRESHOLD = 1; // Changed from 20 to 1 for immediate detection
  
  private readonly MULTIPLE_VOICE_SENSITIVITY = 0.6; // Changed from 0.75 to 0.6 for more sensitive detection
  private readonly SUSPICIOUS_PATTERN_THRESHOLD = 5; // Changed from 10 to 5 for more sensitive detection
  
  private consecutiveVoiceFrames = 0;
  private voiceStartTime = 0;
  private totalVoiceDetections = 0;
  private isVoiceActive = false;
  
  private multipleVoiceViolations = 0;
  private suspiciousPatternViolations = 0;
  private suspiciousPatternCount = 0;
  private voiceFrequencyHistory: number[] = [];
  private readonly FREQUENCY_HISTORY_SIZE = 50;
  
  public isDetecting$ = this.isDetecting.asObservable();
  public voiceDetectionData$ = this.voiceDetectionData.asObservable();

  private multipleVoiceDetectedLastDetected = 0;
  private suspiciousPatternLastDetected = 0;
  private multipleVoiceDetectedViolationsSent = 0;
  private suspiciousPatternViolationsSent = 0;
  private readonly DETECTION_INTERVAL = 1000; // Changed from 12000 to 1000 for immediate detection

  private lastDataProcessTime = 0;
  private readonly DATA_PROCESSING_THROTTLE = 100;
  private dataProcessingQueue: VoiceDetectionDataLocal[] = [];
  private isProcessingData = false;

  private lastAnalysisTime = 0;
  private readonly ANALYSIS_THROTTLE = 50;
  private analysisFrameCount = 0;
  private readonly MAX_FRAMES_PER_SECOND = 20;

  private readonly AGGRESSIVE_THROTTLE = 100; // Changed from 200 to 100 for faster response
  private readonly MAX_QUEUE_SIZE = 10;
  private readonly VIOLATION_CHECK_THROTTLE = 500; // Changed from 1000 to 500 for faster response
  private lastViolationCheckTime = 0;

  private performanceMetrics = {
    totalFrames: 0,
    processedFrames: 0,
    skippedFrames: 0,
    lastPerformanceCheck: 0
  };

  public showWarning: boolean = false;
  public currentWarning: string = '';

  private subscriptions: Subscription[] = [];

  constructor(private botViolationTrackingService: BotViolationTrackingService) {}

  ngOnInit(): void {
    if (this.isEnabled) {
      this.initializeVoiceTracking();
      if (this.candidateId && this.sessionId && this.interviewScheduleID) {
        this.botViolationTrackingService.initializeSession(
          Number(this.interviewScheduleID),
          Number(this.userID || this.candidateId),
          Number(this.candidateId),
          Number(this.sessionId)
        );
      }
    }
  }

  ngOnDestroy(): void {
    this.stopVoiceDetection();
    if (this.botViolationTrackingService.isSessionActive()) {
      this.botViolationTrackingService.endSession('PANEL_CLOSED');
    }
    
    this.dataProcessingQueue = [];
    this.isProcessingData = false;
    this.analysisFrameCount = 0;
    
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  async startVoiceDetection(): Promise<void> {
    if (!this.isEnabled) {
      return;
    }

    try {
      
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 44100
        } 
      });
      
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      
      this.microphone = this.audioContext.createMediaStreamSource(stream);
      this.microphone.connect(this.analyser);
      
      this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
      
      this.isDetecting.next(true);
      this.startAnalysis();
      
      if (this.candidateId && this.sessionId) {
      }
      
    } catch (error) {
      this.triggerWarning('Failed to access microphone');
    }
  }

  stopVoiceDetection(): void {
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
    
    if (this.microphone) {
      this.microphone.disconnect();
      this.microphone = null;
    }
    
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
    
    this.isDetecting.next(false);
    
    if (this.candidateId && this.sessionId) {
    }
  }

  private startAnalysis(): void {
    if (!this.analyser || !this.dataArray) return;
    
    const analyze = () => {
      if (!this.isDetecting.value) return;
      
      const now = Date.now();
      this.performanceMetrics.totalFrames++;
      
      if (now - this.lastAnalysisTime < this.ANALYSIS_THROTTLE) {
        this.performanceMetrics.skippedFrames++;
        this.animationFrame = requestAnimationFrame(analyze);
        return;
      }
      
      this.analysisFrameCount++;
      if (this.analysisFrameCount > this.MAX_FRAMES_PER_SECOND) {
        this.analysisFrameCount = 0;
        this.performanceMetrics.skippedFrames++;
        this.animationFrame = requestAnimationFrame(analyze);
        return;
      }
      
      this.lastAnalysisTime = now;
      this.performanceMetrics.processedFrames++;
      
      if ('requestIdleCallback' in window) {
        (window as any).requestIdleCallback(() => {
          this.processAudioFrame();
        }, { timeout: 100 });
      } else {
        this.processAudioFrame();
      }
      
      this.animationFrame = requestAnimationFrame(analyze);
    };
    
    analyze();
  }

  private processAudioFrame(): void {
    if (!this.analyser || !this.dataArray) return;
    
    this.analyser!.getByteFrequencyData(this.dataArray!);
    const audioLevel = this.calculateAudioLevel(this.dataArray!);
    
    const characteristics = this.analyzeVoiceCharacteristics(this.dataArray!);
    if (characteristics.dominantFrequency > 0) {
      this.voiceFrequencyHistory.push(characteristics.dominantFrequency);
      if (this.voiceFrequencyHistory.length > this.FREQUENCY_HISTORY_SIZE) {
        this.voiceFrequencyHistory.shift();
      }
    }
    
    const isVoiceDetected = this.isVoiceInAudioLevel(audioLevel, characteristics);
    
    this.updateVoiceTracking(isVoiceDetected, audioLevel);
    
    this.checkVoiceViolations(isVoiceDetected, audioLevel, characteristics);
  }

  private calculateAudioLevel(dataArray: Uint8Array): number {
    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
      sum += dataArray[i];
    }
    return sum / dataArray.length;
  }

  private analyzeVoiceCharacteristics(dataArray: Uint8Array): { 
    confidence: number; 
    hasVoiceFrequencies: boolean; 
    multipleVoices: boolean; 
    suspiciousPattern: boolean;
    dominantFrequency: number;
  } {
    const frequencyPeaks: { frequency: number; amplitude: number }[] = [];
    const binSize = this.audioContext!.sampleRate / (this.analyser!.fftSize * 2);
    
    for (let i = 0; i < dataArray.length; i++) {
      if (dataArray[i] > this.VOICE_THRESHOLD) {
        const frequency = i * binSize;
        if (frequency >= 85 && frequency <= 255) {
          frequencyPeaks.push({
            frequency,
            amplitude: dataArray[i]
          });
        }
      }
    }
    
    const confidence = Math.min(100, (frequencyPeaks.length / 10) * 100);
    
    const multipleVoices = this.detectMultipleVoices(frequencyPeaks, confidence / 100);
    
    const suspiciousPattern = this.detectSuspiciousPatterns();
    
    const dominantPeak = frequencyPeaks.reduce(
              (best, cur) => (cur.amplitude > best.amplitude ? cur : best),
             { frequency: 0, amplitude: 0 }
            );
      const dominantFrequency = dominantPeak.frequency;
    
    return {
      confidence,
      hasVoiceFrequencies: frequencyPeaks.length > 0,
      multipleVoices,
      suspiciousPattern,
      dominantFrequency
    };
  }

  private detectMultipleVoices(frequencyPeaks: { frequency: number; amplitude: number }[], voiceRatio: number): boolean {
    if (frequencyPeaks.length < 3) return false;
    
    const lowFreq = frequencyPeaks.filter(p => p.frequency < 150);
    const midFreq = frequencyPeaks.filter(p => p.frequency >= 150 && p.frequency < 300);
    const highFreq = frequencyPeaks.filter(p => p.frequency >= 300);
    
    const hasLow = lowFreq.length > 0 && Math.max(...lowFreq.map(p => p.amplitude)) > this.VOICE_THRESHOLD * 0.8;
    const hasMid = midFreq.length > 0 && Math.max(...midFreq.map(p => p.amplitude)) > this.VOICE_THRESHOLD * 0.8;
    const hasHigh = highFreq.length > 0 && Math.max(...highFreq.map(p => p.amplitude)) > this.VOICE_THRESHOLD * 0.8;
    
    const activeRanges = [hasLow, hasMid, hasHigh].filter(Boolean).length;
    
    return activeRanges >= 2 && voiceRatio > this.MULTIPLE_VOICE_SENSITIVITY;
  }

  private detectSuspiciousPatterns(): boolean {
    if (this.voiceFrequencyHistory.length < this.FREQUENCY_HISTORY_SIZE) return false;
    
    let patternCount = 0;
    for (let i = 1; i < this.voiceFrequencyHistory.length; i++) {
      const diff = Math.abs(this.voiceFrequencyHistory[i] - this.voiceFrequencyHistory[i - 1]);
      if (diff > 50) {
        patternCount++;
      }
    }
    
    return patternCount > this.SUSPICIOUS_PATTERN_THRESHOLD;
  }

  private isVoiceInAudioLevel(audioLevel: number, characteristics: { 
    confidence: number; 
    hasVoiceFrequencies: boolean; 
    multipleVoices: boolean; 
    suspiciousPattern: boolean;
    dominantFrequency: number;
  }): boolean {
    const { confidence, hasVoiceFrequencies } = characteristics;
    
    if (audioLevel < this.VOICE_THRESHOLD) return false;
    
    if (!hasVoiceFrequencies) return false;
    
    if (confidence < 30) return false;
    
    return true;
  }

  private updateVoiceTracking(isVoiceDetected: boolean, audioLevel: number): void {
    const now = Date.now();
    
    if (isVoiceDetected) {
      if (!this.isVoiceActive) {
        this.voiceStartTime = now;
        this.isVoiceActive = true;
      }
      
      this.consecutiveVoiceFrames++;
      this.totalVoiceDetections++;
      
    } else {
      this.consecutiveVoiceFrames = 0;
      this.isVoiceActive = false;
    }
    
    this.throttledUpdateDetectionData(isVoiceDetected, audioLevel, now);
  }

  private throttledUpdateDetectionData(isVoiceDetected: boolean, audioLevel: number, timestamp: number): void {
    const now = Date.now();
    
    if (now - this.lastDataProcessTime < this.AGGRESSIVE_THROTTLE) {
      return;
    }
    
    if (this.dataProcessingQueue.length >= this.MAX_QUEUE_SIZE) {
      this.dataProcessingQueue.shift();
    }
    
    this.lastDataProcessTime = now;
    
    this.voiceDetectionData.next({
      isVoiceDetected,
      audioLevel,
      confidence: this.calculateConfidence(audioLevel, isVoiceDetected),
      duration: this.isVoiceActive ? now - this.voiceStartTime : 0,
      timestamp: new Date(timestamp)
    });
  }

  private calculateConfidence(audioLevel: number, isVoiceDetected: boolean): number {
    if (!isVoiceDetected) return 0;
    
    let confidence = 50;
    
    if (audioLevel > this.VOICE_THRESHOLD) {
      confidence += Math.min(30, (audioLevel - this.VOICE_THRESHOLD) / 2);
    }
    
    if (this.consecutiveVoiceFrames > this.CONSECUTIVE_FRAMES_THRESHOLD) {
      confidence += Math.min(20, this.consecutiveVoiceFrames / 2);
    }
    
    return Math.min(100, confidence);
  }

  private checkVoiceViolations(
    isVoiceDetected: boolean, 
    audioLevel: number, 
    characteristics: { 
      confidence: number; 
      hasVoiceFrequencies: boolean; 
      multipleVoices: boolean; 
      suspiciousPattern: boolean;
      dominantFrequency: number;
    }
  ): void {
    const now = Date.now();
    
    if (now - this.lastViolationCheckTime < this.VIOLATION_CHECK_THROTTLE) {
      return;
    }
    
    this.lastViolationCheckTime = now;
    
    if (characteristics.multipleVoices && 
        now - this.multipleVoiceDetectedLastDetected > this.DETECTION_INTERVAL) {
      this.captureMultipleVoiceDetectedViolation(audioLevel, characteristics.confidence);
      this.multipleVoiceDetectedLastDetected = now;
    }
    
    if (isVoiceDetected && this.consecutiveVoiceFrames >= 1) { // Changed from CONSECUTIVE_FRAMES_THRESHOLD to 1
      const duration = now - this.voiceStartTime;
      if (duration > 0) { // Changed from VOICE_DURATION_THRESHOLD to 0 for immediate detection
        this.captureVoiceViolation(audioLevel, characteristics.confidence, duration);
      }
    }
  }

  private captureVoiceViolation(audioLevel: number, confidence: number, duration: number): void {
    const violation = {
      violationType: 'VOICE_DETECTED',
      violationDetails: 'Voice detected during exam',
      severity: 'medium',
      timestamp: new Date(),
      audioLevelDb: audioLevel,
      durationSeconds: duration / 1000,
      confidenceScore: confidence,
      voiceCharacteristics: 'Voice detected'
    };
    
    const violationPayload = {
      userID: this.getCurrentUserID(),
      candidateId: this.candidateId,
      interviewScheduleID: this.getInterviewScheduleID(),
      sessionId: this.sessionId,
      trackingSystem: 'VOICE_TRACKING',
      violationType: 'VOICE_DETECTED',
      violationDescription: 'Voice detected during exam - speaking detected',
      severityLevel: 'MEDIUM',
      detectedAt: new Date(),
      violationData: {
        audioLevel: audioLevel,
        durationSeconds: duration / 1000,
        confidenceScore: confidence,
        voiceCharacteristics: 'Voice detected',
        timestamp: new Date().toISOString(),
        attemptCount: this.getAttemptCount('VOICE_DETECTED'),
        windowTitle: this.getCurrentWindowTitle(),
        applicationName: this.getCurrentApplication(),
        userAgent: navigator.userAgent,
        screenResolution: `${screen.width}x${screen.height}`,
        audioContext: {
          sampleRate: this.audioContext?.sampleRate || 0,
          channelCount: this.audioContext?.destination?.channelCount || 0,
          audioWorkletSupport: typeof AudioWorklet !== 'undefined'
        },
        voiceDetection: {
          isVoiceActive: this.isVoiceActive,
          consecutiveVoiceFrames: this.consecutiveVoiceFrames,
          totalVoiceDetections: this.totalVoiceDetections,
          averageAudioLevel: this.calculateAverageAudioLevel(),
          peakAudioLevel: this.calculatePeakAudioLevel()
        },
        browserInfo: {
          userAgent: navigator.userAgent,
          platform: navigator.platform,
          language: navigator.language,
          cookieEnabled: navigator.cookieEnabled
        },
        systemInfo: {
          screenWidth: screen.width,
          screenHeight: screen.height,
          colorDepth: screen.colorDepth,
          pixelDepth: screen.pixelDepth
        }
      }
    };

    this.sendViolationToBackend(violationPayload);
    
    this.violationDetected.emit(violation);
    this.triggerWarning('Voice detected. Please remain silent during the exam.');
  }

  private captureMultipleVoiceDetectedViolation(audioLevel: number, confidence: number): void {
    const violation = {
      violationType: 'MULTIPLE_VOICE_DETECTED',
      violationDetails: 'Multiple voices detected. Only one person should be present.',
      severity: 'critical',
      timestamp: new Date(),
      audioLevelDb: audioLevel,
      confidenceScore: confidence
    };

    const violationPayload = {
      userID: this.getCurrentUserID(),
      candidateId: this.candidateId,
      interviewScheduleID: this.getInterviewScheduleID(),
      sessionId: this.sessionId,
      trackingSystem: 'VOICE_TRACKING',
      violationType: 'MULTIPLE_VOICE_DETECTED',
      violationDescription: 'Multiple voices detected during exam',
      severityLevel: 'CRITICAL',
      detectedAt: new Date(),
      violationData: {
        audioLevel: audioLevel,
        confidenceScore: confidence,
        timestamp: new Date().toISOString(),
        attemptCount: this.getAttemptCount('MULTIPLE_VOICE_DETECTED'),
        windowTitle: this.getCurrentWindowTitle(),
        applicationName: this.getCurrentApplication(),
        userAgent: navigator.userAgent,
        screenResolution: `${screen.width}x${screen.height}`,
        audioContext: {
          sampleRate: this.audioContext?.sampleRate || 0,
          channelCount: this.audioContext?.destination?.channelCount || 0
        },
        voiceDetection: {
          isVoiceActive: this.isVoiceActive,
          consecutiveVoiceFrames: this.consecutiveVoiceFrames,
          totalVoiceDetections: this.totalVoiceDetections,
          averageAudioLevel: this.calculateAverageAudioLevel(),
          peakAudioLevel: this.calculatePeakAudioLevel()
        },
        browserInfo: {
          userAgent: navigator.userAgent,
          platform: navigator.platform,
          language: navigator.language,
          cookieEnabled: navigator.cookieEnabled
        },
        systemInfo: {
          screenWidth: screen.width,
          screenHeight: screen.height,
          colorDepth: screen.colorDepth,
          pixelDepth: screen.pixelDepth
        }
      }
    };

    this.sendViolationToBackend(violationPayload);
    
    this.violationDetected.emit(violation);
    this.triggerWarning('Multiple voices detected. Only one person should be present.');
  }

  private mapAudioLevelToSeverity(audioLevel: number): 'low' | 'medium' | 'high' | 'critical' {
    if (audioLevel > 90) return 'critical';
    if (audioLevel > 80) return 'high';
    if (audioLevel > 70) return 'medium';
    return 'low';
  }

  private calculateDominantFrequency(): number {
    if (this.voiceFrequencyHistory.length === 0) return 0;
    
    const sum = this.voiceFrequencyHistory.reduce((acc, val) => acc + val, 0);
    return sum / this.voiceFrequencyHistory.length;
  }

  private triggerWarning(message: string): void {
    if (Date.now() - this.lastWarningTime < this.WARNING_COOLDOWN) return;
    
    this.currentWarning = message;
    this.showWarning = true;
    this.warningTriggered.emit(message);
    this.lastWarningTime = Date.now();
    
    setTimeout(() => {
      this.closeWarning();
    }, 5000);
  }

  public closeWarning(): void {
    this.showWarning = false;
    this.currentWarning = '';
  }

  public toggleVoiceDetection(): void {
    if (this.isDetecting.value) {
      this.stopVoiceDetection();
    } else {
      this.startVoiceDetection();
    }
  }

  public disableTracking(): void {
    this.isEnabled = false;
    this.stopVoiceDetection();
  }

  public getDetectionStats(): {
    isActive: boolean;
    totalDetections: number;
    currentAudioLevel: number;
    isVoiceActive: boolean;
  } {
    return {
      isActive: this.isDetecting.value,
      totalDetections: this.totalVoiceDetections,
      currentAudioLevel: this.voiceDetectionData.value.audioLevel,
      isVoiceActive: this.isVoiceActive
    };
  }

  public getPerformanceMetrics(): any {
    const now = Date.now();
    const timeSinceLastCheck = now - this.performanceMetrics.lastPerformanceCheck;
    
    const processedRatio = this.performanceMetrics.totalFrames > 0 ? 
      (this.performanceMetrics.processedFrames / this.performanceMetrics.totalFrames) * 100 : 0;
    
    const skippedRatio = this.performanceMetrics.totalFrames > 0 ? 
      (this.performanceMetrics.skippedFrames / this.performanceMetrics.totalFrames) * 100 : 0;
    
    return {
      totalFrames: this.performanceMetrics.totalFrames,
      processedFrames: this.performanceMetrics.processedFrames,
      skippedFrames: this.performanceMetrics.skippedFrames,
      processedRatio: processedRatio.toFixed(2) + '%',
      skippedRatio: skippedRatio.toFixed(2) + '%',
      isPerformanceOptimal: processedRatio > 80 && skippedRatio < 20
    };
  }

  public calibrateVoiceThreshold(newThreshold: number): void {
    if (newThreshold >= 0 && newThreshold <= 100) {
    }
  }

  private initializeVoiceTracking(): void {
  }

  private sendViolationToBackend(violationPayload: any): void {
    const violation: VoiceTrackingViolation = {
      violationType: violationPayload.violationType,
      timestamp: new Date(),
      severity: this.mapSeverityLevel(violationPayload.severityLevel),
      audioLevel: violationPayload.violationData.audioLevel,
      confidenceScore: violationPayload.violationData.confidenceScore,
      durationSeconds: violationPayload.violationData.durationSeconds,
      voiceCharacteristics: violationPayload.violationData.voiceCharacteristics
    };
    
    this.botViolationTrackingService.recordVoiceTrackingViolation(violation).subscribe({
      next: (response) => {
        this.updateViolationStatus(violationPayload.violationType, 'SENT');
      },
      error: (error) => {
        this.updateViolationStatus(violationPayload.violationType, 'FAILED');
        this.retryViolationSubmission(violationPayload);
      }
    });
  }

  private retryViolationSubmission(violationPayload: any): void {
    setTimeout(() => {
      this.sendViolationToBackend(violationPayload);
    }, 2000);
  }

  private getCurrentUserID(): number {
    if (typeof this.userID === 'number' && !isNaN(this.userID)) {
      return this.userID;
    }
    if (typeof this.candidateId === 'number' && !isNaN(this.candidateId)) {
      return this.candidateId;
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

  private getAttemptCount(violationType: string): number {
    return 1;
  }

  private getCurrentWindowTitle(): string {
    return document.title || 'Unknown';
  }

  private getCurrentApplication(): string {
    return 'Web Browser - ' + (navigator.appName || 'Unknown');
  }

  private calculateAverageAudioLevel(): number {
    return this.voiceDetectionData.value.audioLevel;
  }

  private calculatePeakAudioLevel(): number {
    return this.voiceDetectionData.value.audioLevel;
  }

  private updateViolationStatus(violationType: string, status: 'SENT' | 'FAILED' | 'PENDING' | 'RECORDED'): void {
  }

  private mapSeverityLevel(severity: string): 'low' | 'medium' | 'high' | 'critical' {
    switch (severity.toLowerCase()) {
      case 'critical': return 'critical';
      case 'high': return 'high';
      case 'medium': return 'medium';
      case 'low': return 'low';
      default: return 'medium';
    }
  }
} 