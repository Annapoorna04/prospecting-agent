import {
  Component,
  OnInit,
  OnDestroy,
  Input,
  Output,
  EventEmitter
} from '@angular/core';
import { BehaviorSubject, Observable, Subscription } from 'rxjs';
import {
  VoiceTrackingConfig,
  VoiceTrackingData,
  VoiceTrackingViolation,
  VoiceViolationType,
  DEFAULT_VOICE_TRACKING_CONFIG
} from '../tracking.types';
import { VoiceProcessingService, VoiceAnalysisResult } from '../../../services/voice-processing.service';

@Component({
  selector: 'hb-voice-tracker',
  template: `
    <div class="voice-tracker-container" [style.display]="'none'"></div>
  `,
  styles: [`
    .voice-tracker-container {
      position: absolute;
      pointer-events: none;
      opacity: 0;
    }
  `]
})
export class VoiceTrackerComponent implements OnInit, OnDestroy {
  
  @Input() config: VoiceTrackingConfig = DEFAULT_VOICE_TRACKING_CONFIG;
  @Input() enabled: boolean = true;
  
  @Output() trackingData = new EventEmitter<VoiceTrackingData>();
  @Output() violation = new EventEmitter<VoiceTrackingViolation>();
  @Output() warning = new EventEmitter<string>();
  @Output() statusChange = new EventEmitter<'starting' | 'active' | 'stopped' | 'error'>();
  
  private isDetectingSubject = new BehaviorSubject<boolean>(false);
  public isDetecting$ = this.isDetectingSubject.asObservable();
  
  private trackingDataSubject = new BehaviorSubject<VoiceTrackingData | null>(null);
  public trackingData$ = this.trackingDataSubject.asObservable();
  
  private subscriptions: Subscription[] = [];
  private audioStream: MediaStream | null = null;
  
  private consecutiveVoiceFrames = 0;
  private voiceStartTime = 0;
  private isVoiceActive = false;
  private lastViolationTime = 0;
  private lastViolationType: VoiceViolationType | null = null;
  
  private voiceDetectionHistory: boolean[] = [];
  private readonly HISTORY_SIZE = 30;
  
  constructor(
    private voiceProcessingService: VoiceProcessingService
  ) {}
  
  async ngOnInit(): Promise<void> {
    if (this.config.enabled && this.enabled) {
      await this.startTracking();
    }
  }
  
  ngOnDestroy(): void {
    this.stopTracking();
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }
  
  public async startTracking(): Promise<void> {
    if (this.isDetectingSubject.value) {
      return;
    }
    
    try {
      this.statusChange.emit('starting');
      
      this.audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      await this.voiceProcessingService.initialize();
      
      this.voiceProcessingService.startProcessing(this.audioStream);
      
      this.subscriptions.push(
        this.voiceProcessingService.analysisResults$.subscribe(result => {
          this.handleAnalysisResult(result);
        })
      );
      
      this.isDetectingSubject.next(true);
      this.statusChange.emit('active');
      
    } catch (error: any) {
      const errorMessage = this.getErrorMessage(error);
      this.emitWarning(errorMessage);
      this.statusChange.emit('error');
    }
  }
  
  public stopTracking(): void {
    if (!this.isDetectingSubject.value) {
      return;
    }
    
    this.voiceProcessingService.stopProcessing();
    
    if (this.audioStream) {
      this.audioStream.getTracks().forEach(track => track.stop());
      this.audioStream = null;
    }
    
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.subscriptions = [];
    
    this.isDetectingSubject.next(false);
    this.statusChange.emit('stopped');
  }
  
  public updateConfig(newConfig: Partial<VoiceTrackingConfig>): void {
    this.config = { ...this.config, ...newConfig };
    
    this.voiceProcessingService.updateConfig({
      voiceThreshold: this.config.voiceThreshold,
      silenceThreshold: this.config.silenceThreshold
    });
  }
  
  public isDetecting(): boolean {
    return this.isDetectingSubject.value;
  }
  
  public getLatestData(): VoiceTrackingData | null {
    return this.trackingDataSubject.value;
  }
  
  private handleAnalysisResult(result: VoiceAnalysisResult): void {
    const now = Date.now();
    
    let duration = 0;
    if (result.isVoiceDetected) {
      if (this.voiceStartTime === 0) {
        this.voiceStartTime = now;
      }
      duration = now - this.voiceStartTime;
    } else {
      this.voiceStartTime = 0;
    }
    
    const trackingData: VoiceTrackingData = {
      isVoiceDetected: result.isVoiceDetected,
      multipleVoices: result.multipleVoices,
      audioLevel: result.audioLevel,
      confidence: result.confidence,
      duration,
      timestamp: new Date(),
      characteristics: result.characteristics
    };
    
    this.voiceDetectionHistory.push(result.isVoiceDetected);
    if (this.voiceDetectionHistory.length > this.HISTORY_SIZE) {
      this.voiceDetectionHistory.shift();
    }
    
    this.trackingData.emit(trackingData);
    this.trackingDataSubject.next(trackingData);
    
    this.checkViolations(trackingData);
  }
  
  private checkViolations(data: VoiceTrackingData): void {
    if (data.isVoiceDetected) {
      this.consecutiveVoiceFrames++;
      
      if (data.duration >= this.config.voiceDurationThreshold) {
        this.emitViolation('VOICE_DETECTED', 'medium', data);
      }
      
      if (this.consecutiveVoiceFrames >= this.config.consecutiveFramesThreshold) {
        if (!this.isVoiceActive) {
          this.emitViolation('VOICE_DETECTED', 'medium', data);
          this.isVoiceActive = true;
        }
      }
    } else {
      this.consecutiveVoiceFrames = 0;
      this.isVoiceActive = false;
    }
    
    if (data.multipleVoices) {
      this.emitViolation('MULTIPLE_VOICES', 'high', data);
    }
    
    if (data.audioLevel > 90) {
      this.emitViolation('LOUD_NOISE', 'low', data);
    }
    
    if (data.audioLevel > 40 && data.audioLevel < 70 && !data.isVoiceDetected) {
      const recentNoise = this.voiceDetectionHistory
        .slice(-10)
        .filter(v => !v).length;
      
      if (recentNoise >= 8) {
        this.emitViolation('BACKGROUND_NOISE', 'low', data);
      }
    }
    
    if (data.characteristics?.suspiciousPattern) {
      this.emitViolation('SUSPICIOUS_PATTERN', 'medium', data);
    }
  }
  
  private emitViolation(
    type: VoiceViolationType,
    severity: 'low' | 'medium' | 'high' | 'critical',
    data: VoiceTrackingData
  ): void {
    const now = Date.now();
    
    const cooldown = 3000;
    if (now - this.lastViolationTime < cooldown && this.lastViolationType === type) {
      return;
    }
    
    const violationEvent: VoiceTrackingViolation = {
      type,
      timestamp: new Date(),
      severity,
      audioLevel: data.audioLevel,
      confidence: data.confidence,
      duration: data.duration,
      voiceCharacteristics: data.characteristics,
      description: this.getViolationDescription(type)
    };
    
    this.violation.emit(violationEvent);
    
    if (this.config.customViolationHandler) {
      this.config.customViolationHandler(violationEvent);
    }
    
    this.lastViolationTime = now;
    this.lastViolationType = type;
  }
  
  private getViolationDescription(type: VoiceViolationType): string {
    const descriptions: Record<VoiceViolationType, string> = {
      'VOICE_DETECTED': 'Voice activity detected',
      'MULTIPLE_VOICES': 'Multiple voices detected',
      'LOUD_NOISE': 'Loud noise detected',
      'BACKGROUND_NOISE': 'Background noise detected',
      'SUSPICIOUS_PATTERN': 'Suspicious audio pattern detected'
    };
    
    return descriptions[type] || 'Unknown violation';
  }
  
  private getErrorMessage(error: any): string {
    if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
      return 'Microphone permission denied. Please allow microphone access.';
    }
    
    if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
      return 'No microphone found. Please connect a microphone.';
    }
    
    return 'Failed to access microphone. Please check your microphone settings.';
  }
  
  private emitWarning(message: string): void {
    this.warning.emit(message);
  }
}
