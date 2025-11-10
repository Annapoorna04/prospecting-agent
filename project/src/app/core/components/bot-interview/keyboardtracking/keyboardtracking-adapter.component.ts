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
import { BotViolationTrackingService, KeyboardTrackingViolation } from '../../../../shared/services/bot-violationtracking.service';
import { KeyboardTrackerComponent } from '../../../../shared/components/tracking/keyboard-tracker/keyboard-tracker.component';
import {
  KeyboardTrackingConfig,
  KeyboardTrackingData,
  KeyboardTrackingViolation as GenericKeyboardViolation,
  DEFAULT_KEYBOARD_TRACKING_CONFIG
} from '../../../../shared/components/tracking/tracking.types';

@Component({
  selector: 'hb-keyboardtracking',
  template: `
    <hb-keyboard-tracker
      #keyboardTracker
      [config]="keyboardTrackingConfig"
      [enabled]="isEnabled"
      (trackingData)="onTrackingData($event)"
      (violation)="onViolation($event)"
      (warning)="onWarning($event)"
      (statusChange)="onStatusChange($event)">
    </hb-keyboard-tracker>
  `,
  styles: []
})
export class KeyboardtrackingAdapterComponent implements OnInit, OnDestroy {
  
  @ViewChild('keyboardTracker') keyboardTrackerComponent!: KeyboardTrackerComponent;
  
  @Input() userID: string = '';
  @Input() candidateId: string = '';
  @Input() interviewScheduleID: string = '';
  @Input() sessionId: string = '';
  @Input() isEnabled: boolean = false;
  
  @Output() violationDetected = new EventEmitter<any>();
  @Output() warningTriggered = new EventEmitter<string>();
  
  public isActive$ = new BehaviorSubject<boolean>(false);
  public violations$ = new BehaviorSubject<any[]>([]);
  
  public get isActive(): boolean {
    return this.isActive$.value;
  }
  
  private subscriptions: Subscription[] = [];
  private sessionInitialized = false;
  private violations: any[] = [];
  
  public keyboardTrackingConfig: KeyboardTrackingConfig = {
    ...DEFAULT_KEYBOARD_TRACKING_CONFIG,
    enabled: false
  };
  
  constructor(
    private botViolationTrackingService: BotViolationTrackingService
  ) {}
  
  ngOnInit(): void {
    if (this.candidateId && this.sessionId && this.interviewScheduleID) {
      this.initializeSession();
    }
    
    this.keyboardTrackingConfig = {
      ...this.keyboardTrackingConfig,
      enabled: this.isEnabled
    };
  }
  
  ngOnDestroy(): void {
    if (this.keyboardTrackerComponent) {
      this.keyboardTrackerComponent.stopTracking();
    }
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }
  
  public activate(): void {
    if (this.keyboardTrackerComponent) {
      this.keyboardTrackerComponent.startTracking();
    }
  }
  
  public deactivate(): void {
    if (this.keyboardTrackerComponent) {
      this.keyboardTrackerComponent.stopTracking();
    }
  }
  
  public getViolations(): any[] {
    return [...this.violations];
  }
  
  public getViolationCount(): number {
    return this.violations.length;
  }
  
  public getViolationStats(): any {
    if (this.keyboardTrackerComponent) {
      return this.keyboardTrackerComponent.getViolationStats();
    }
    return { total: 0, byType: new Map() };
  }
  
  public clearViolations(): void {
    this.violations = [];
    this.violations$.next([]);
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
  
  public onTrackingData(data: KeyboardTrackingData): void {
  }
  
  public onViolation(violation: GenericKeyboardViolation): void {
    if (this.sessionInitialized) {
      const backendViolation: KeyboardTrackingViolation = {
        violationType: violation.type,
        timestamp: violation.timestamp,
        severity: violation.severity,
        keyCombination: violation.keyCombination,
        application: 'Browser',
        url: window.location.href
      };
      
      this.botViolationTrackingService.recordKeyboardTrackingViolation(backendViolation).subscribe({
        next: (response: any) => {
        },
        error: (error: any) => {
        }
      });
    }
    
    const adaptedViolation = {
      type: violation.type,
      violationType: violation.type,
      keyCombination: violation.keyCombination,
      timestamp: violation.timestamp,
      prevented: violation.prevented,
      severity: violation.severity,
      detectionMethod: violation.detectionMethod,
      attemptCount: violation.attemptCount
    };
    
    this.violations.push(adaptedViolation);
    this.violations$.next([...this.violations]);
    
    this.violationDetected.emit(adaptedViolation);
  }
  
  public onWarning(message: string): void {
    this.warningTriggered.emit(message);
  }
  
  public onStatusChange(status: 'starting' | 'active' | 'stopped' | 'error'): void {
    this.isActive$.next(status === 'active');
  }
}
