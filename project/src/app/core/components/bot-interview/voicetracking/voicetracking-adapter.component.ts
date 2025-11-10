import {
  Component,
  OnInit,
  OnDestroy,
  Input,
  Output,
  EventEmitter,
  ViewChild
} from '@angular/core';
import { BehaviorSubject, Observable, Subscription } from 'rxjs';
import { BotViolationTrackingService, VoiceTrackingViolation } from '../../../../shared/services/bot-violationtracking.service';
import { VoiceProcessingService } from '../../../../shared/services/voice-processing.service';
import { VoiceTrackerComponent } from '../../../../shared/components/tracking/voice-tracker/voice-tracker.component';
import {
  VoiceTrackingConfig,
  VoiceTrackingData,
  VoiceTrackingViolation as GenericVoiceViolation,
  DEFAULT_VOICE_TRACKING_CONFIG
} from '../../../../shared/components/tracking/tracking.types';

@Component({
  selector: 'hb-voicetracking',
  template: `
    <hb-voice-tracker
      #voiceTracker
      [config]="voiceTrackingConfig"
      [enabled]="isEnabled"
      (trackingData)="onTrackingData($event)"
      (violation)="onViolation($event)"
      (warning)="onWarning($event)"
      (statusChange)="onStatusChange($event)">
    </hb-voice-tracker>
  `,
  styles: []
})
export class VoicetrackingAdapterComponent implements OnInit, OnDestroy {
  
  @ViewChild('voiceTracker') voiceTrackerComponent!: VoiceTrackerComponent;
  
  @Input() userID: string = '';
  @Input() candidateId: string = '';
  @Input() interviewScheduleID: string = '';
  @Input() sessionId: string = '';
  @Input() isEnabled: boolean = false;
  
  @Output() violationDetected = new EventEmitter<any>();
  @Output() warningTriggered = new EventEmitter<string>();
  
  public isDetecting = new BehaviorSubject<boolean>(false);
  public isDetecting$ = this.isDetecting.asObservable();
  
  public voiceDetectionData = new BehaviorSubject<any>(null);
  public voiceDetectionData$ = this.voiceDetectionData.asObservable();
  
  private subscriptions: Subscription[] = [];
  private sessionInitialized = false;
  
  public voiceTrackingConfig: VoiceTrackingConfig = {
    ...DEFAULT_VOICE_TRACKING_CONFIG,
    enabled: false
  };
  
  constructor(
    private botViolationTrackingService: BotViolationTrackingService,
    private voiceProcessingService: VoiceProcessingService
  ) {}
  
  ngOnInit(): void {
    if (this.candidateId && this.sessionId && this.interviewScheduleID) {
      this.initializeSession();
    }
    
    this.voiceTrackingConfig = {
      ...this.voiceTrackingConfig,
      enabled: this.isEnabled
    };
  }
  
  ngOnDestroy(): void {
    if (this.voiceTrackerComponent) {
      this.voiceTrackerComponent.stopTracking();
    }
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }
  
  public async startVoiceDetection(): Promise<void> {
    if (this.voiceTrackerComponent) {
      await this.voiceTrackerComponent.startTracking();
    }
  }
  
  public stopVoiceDetection(): void {
    if (this.voiceTrackerComponent) {
      this.voiceTrackerComponent.stopTracking();
    }
  }
  
  public setViolationCheckInterval(interval: number): void {
    this.voiceTrackingConfig = {
      ...this.voiceTrackingConfig,
      analysisInterval: interval
    };
    
    if (this.voiceTrackerComponent) {
      this.voiceTrackerComponent.updateConfig({
        analysisInterval: interval
      });
    }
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
  
  public onTrackingData(data: VoiceTrackingData): void {
    const adaptedData = {
      isVoiceDetected: data.isVoiceDetected,
      audioLevel: data.audioLevel,
      confidence: data.confidence,
      duration: data.duration,
      timestamp: data.timestamp,
      multipleVoices: data.multipleVoices,
      characteristics: data.characteristics
    };
    
    this.voiceDetectionData.next(adaptedData);
  }
  
  public onViolation(violation: GenericVoiceViolation): void {
    if (this.sessionInitialized) {
      const backendViolation: VoiceTrackingViolation = {
        violationType: violation.type,
        timestamp: violation.timestamp,
        severity: violation.severity,
        audioLevel: violation.audioLevel,
        confidenceScore: violation.confidence,
        duration: violation.duration
      };
      
      this.botViolationTrackingService.recordVoiceTrackingViolation(backendViolation).subscribe({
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
      audioLevel: violation.audioLevel,
      confidence: violation.confidence,
      duration: violation.duration,
      characteristics: violation.voiceCharacteristics
    };
    
    this.violationDetected.emit(adaptedViolation);
  }
  
  public onWarning(message: string): void {
    this.warningTriggered.emit(message);
  }
  
  public onStatusChange(status: 'starting' | 'active' | 'stopped' | 'error'): void {
    this.isDetecting.next(status === 'active');
  }
}
