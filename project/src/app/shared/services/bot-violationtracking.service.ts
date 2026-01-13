import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

// ==================== UNIFIED VIOLATION TRACKING INTERFACES ====================

export interface UnifiedViolationPayload {
  InterviewScheduledID: number;
  UserID?: number; // Optional: For freelancer interviews when InterviewScheduledID is 0
  
  // Eye Tracking Violations - never null, always numbers
  LookingAway: number;
  NoFace: number;
  MultipleFaces: number;
  
  // New Gaze Direction Violations
  LookingUp: number;
  LookingDown: number;
  LookingLeft: number;
  LookingRight: number;
  
  // Voice Tracking Violations
  VoiceDetected: number;
  MultipleVoiceDetected: number;
  
  // Keyboard Tracking Violations
  CopyingAttempt: number;
  ScreenshotAttempt: number;
  TabSwitching: number;
  ForbiddenKey: number;
  
  // Additional metadata
  SessionEndReason?: string;
  TotalViolations: number;
  SessionDurationMinutes?: number;
}

export interface UnifiedViolationResponse {
  success: boolean;
  message: string;
  data?: any;
  violationId?: string;
  sessionId?: string;
}

// ==================== AUDIT HISTORY INTERFACES ====================

export interface AuditHistoryPayload {
  InterviewScheduleID: number;
  VoiceTracking: string;
  EyeTracking: string;
  Keyboardtracking: string;
}

export interface AuditHistoryResponse {
  success: boolean;
  message: string;
  data?: any;
  auditId?: string;
}

// ==================== INDIVIDUAL VIOLATION TYPES ====================

export interface EyeTrackingViolation {
  violationType: 'NO_FACE' | 'MULTIPLE_FACES' | 'LOOKING_AWAY' | 'LOOKING_UP' | 'LOOKING_DOWN' | 'LOOKING_LEFT' | 'LOOKING_RIGHT';
  timestamp: Date;
  severity: 'low' | 'medium' | 'high' | 'critical';
  confidenceScore: number;
  eyePosition?: { x: number; y: number };
  facePosition?: { x: number; y: number };
  eyeClosureRatio?: number;
  focusScore?: number;
}

export interface VoiceTrackingViolation {
  violationType: 'VOICE_DETECTED' | 'MULTIPLE_VOICE_DETECTED';
  timestamp: Date;
  severity: 'low' | 'medium' | 'high' | 'critical';
  audioLevel: number;
  confidenceScore: number;
  durationSeconds?: number;
  voiceCharacteristics?: string;
}

export interface KeyboardTrackingViolation {
  violationType: 'TAB_SWITCHING' | 'COPYING_ATTEMPT' | 'PASTE_ATTEMPT' | 'DEVELOPER_TOOLS' | 'SCREENSHOT_ATTEMPT' | 'SAVE_ATTEMPT' | 'PRINT_ATTEMPT' | 'FORBIDDEN_KEY';
  timestamp: Date;
  severity: 'low' | 'medium' | 'high' | 'critical';
  keyCombination: string;
  prevented: boolean;
}

// ==================== VIOLATION COUNTERS ====================

export interface ViolationCounters {
  // Eye tracking counters
  LookingAway: number;
  NoFace: number;
  MultipleFaces: number;
  
  // New Gaze Direction Violations
  LookingUp: number;
  LookingDown: number;
  LookingLeft: number;
  LookingRight: number;
  
  // Voice tracking counters
  VoiceDetected: number;
  MultipleVoiceDetected: number;
  
  // Keyboard tracking counters
  CopyingAttempt: number;
  ScreenshotAttempt: number;
  TabSwitching: number;
  ForbiddenKey: number;
  
  // Prevention flags (for internal tracking only)
  CopyingPrevented: boolean;
  ScreenshotPrevented: boolean;
  TabPrevented: boolean;
  ForbiddenPrevented: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class BotViolationTrackingService {
  private baseUrl = environment.aggBaseUrl;
  
  
  private batchIntervalMinutes: number = 5; 
  private batchTimer: any = null;
  private pendingViolations: ViolationCounters = {
    LookingAway: 0,
    NoFace: 0,
    MultipleFaces: 0,
    LookingUp: 0,
    LookingDown: 0,
    LookingLeft: 0,
    LookingRight: 0,
    VoiceDetected: 0,
    MultipleVoiceDetected: 0,
    CopyingAttempt: 0,
    ScreenshotAttempt: 0,
    TabSwitching: 0,
    ForbiddenKey: 0,
    CopyingPrevented: false,
    ScreenshotPrevented: false,
    TabPrevented: false,
    ForbiddenPrevented: false
  };
  private isFlushing: boolean = false;
  
  // Current session metadata only (no violation storage)
  private currentSession: {
    interviewScheduledID: number;
    userID: number;
    candidateId: number;
    sessionId: number;
    startTime: Date;
    isActive: boolean;
  } | null = null;


  private violationCounters: ViolationCounters = {
    LookingAway: 0,
    NoFace: 0,
    MultipleFaces: 0,
    LookingUp: 0,
    LookingDown: 0,
    LookingLeft: 0,
    LookingRight: 0,
    VoiceDetected: 0,
    MultipleVoiceDetected: 0,
    CopyingAttempt: 0,
    ScreenshotAttempt: 0,
    TabSwitching: 0,
    ForbiddenKey: 0,
    CopyingPrevented: false,
    ScreenshotPrevented: false,
    TabPrevented: false,
    ForbiddenPrevented: false
  };

  constructor(private http: HttpClient) {}

  // ==================== SESSION MANAGEMENT ====================
  
  /**
   * Initialize a new tracking session
   */
  initializeSession(interviewScheduledID: number, userID: number, candidateId: number, sessionId: number, batchIntervalMinutes?: number): void {
    this.currentSession = {
      interviewScheduledID,
      userID,
      candidateId,
      sessionId,
      startTime: new Date(),
      isActive: true
    };
    
  
    if (batchIntervalMinutes && batchIntervalMinutes > 0) {
      this.batchIntervalMinutes = batchIntervalMinutes;
    }
    
   
    this.resetViolationCounters();
    this.resetPendingViolations();
    

    this.startBatchTimer();
    
    console.log('🚀 Bot violation tracking session initialized:', {
      interviewScheduledID,
      userID,
      candidateId,
      sessionId,
      startTime: this.currentSession.startTime,
      batchIntervalMinutes: this.batchIntervalMinutes,
      initialCounters: { ...this.violationCounters }
    });
  }

 
  endSession(reason: 'PANEL_CLOSED' | 'INTERVIEW_COMPLETED' | 'SESSION_EXPIRED' | 'VIOLATION_THRESHOLD' | 'MANUAL_SUBMIT'): void {
    if (!this.currentSession) {
      console.warn('No active session to end');
      return;
    }
    
  
    this.stopBatchTimer();
    

    this.flushPendingViolations(true);
    
    this.currentSession.isActive = false;
    
    // Send final session summary to backend
    this.sendUnifiedViolationData(reason);
    
    console.log(' Bot violation tracking session ended:', reason);
  }

  isSessionActive(): boolean {
    return this.currentSession?.isActive || false;
  }

  recordEyeTrackingViolation(violation: EyeTrackingViolation): Observable<UnifiedViolationResponse> {
    if (!this.isSessionActive()) {
      throw new Error('Cannot record violation: No active session');
    }
    
    // Update both total counter and pending violations
    this.updateViolationCounter('eye', violation.violationType);
    this.updatePendingViolation('eye', violation.violationType);
    
    console.log('👁️ Eye tracking violation recorded (batch mode):', violation);
    

    return new Observable(observer => {
      observer.next({
        success: true,
        message: 'Violation recorded for batch sending'
      });
      observer.complete();
    });
  }


  recordVoiceTrackingViolation(violation: VoiceTrackingViolation): Observable<UnifiedViolationResponse> {
    if (!this.isSessionActive()) {
      throw new Error('Cannot record violation: No active session');
    }
    
    this.updateViolationCounter('voice', violation.violationType);
    this.updatePendingViolation('voice', violation.violationType);
    
    
    return new Observable(observer => {
      observer.next({
        success: true,
        message: 'Violation recorded for batch sending'
      });
      observer.complete();
    });
  }

  /**
   */
  recordKeyboardTrackingViolation(violation: KeyboardTrackingViolation): Observable<UnifiedViolationResponse> {
    if (!this.isSessionActive()) {
      throw new Error('Cannot record violation: No active session');
    }
    
    this.updateViolationCounter('keyboard', violation.violationType);
    this.updatePendingViolation('keyboard', violation.violationType);
    
    console.log('⌨️ Keyboard tracking violation recorded (batch mode):', violation);
    
    return new Observable(observer => {
      observer.next({
        success: true,
        message: 'Violation recorded for batch sending'
      });
      observer.complete();
    });
  }

  
  /**
   */
  private startBatchTimer(): void {
    this.stopBatchTimer();
    
    const intervalMs = this.batchIntervalMinutes * 60 * 1000;
    
    this.batchTimer = setInterval(() => {
      this.flushPendingViolations(false);
    }, intervalMs);
    
  }
  
  private stopBatchTimer(): void {
    if (this.batchTimer) {
      clearInterval(this.batchTimer);
      this.batchTimer = null;
      console.log('⏰ Batch timer stopped');
    }
  }
  
  flushPendingViolations(synchronous: boolean = false): void {
    if (!this.currentSession || !this.isSessionActive()) {
      return;
    }
    
    const hasPendingViolations = this.hasPendingViolations();
    
    if (!hasPendingViolations) {
      console.log('📦 No pending violations to flush');
      return;
    }
    
    if (this.isFlushing) {
      console.log('⚠️ Flush already in progress, skipping');
      return;
    }
    
    this.isFlushing = true;
    
    try {
      const payload: UnifiedViolationPayload = {
        InterviewScheduledID: this.currentSession.interviewScheduledID,
        ...(this.currentSession.interviewScheduledID === 0 && this.currentSession.userID > 0 
            ? { UserID: this.currentSession.userID } 
            : {}),
        
        LookingAway: this.pendingViolations.LookingAway,
        NoFace: this.pendingViolations.NoFace,
        MultipleFaces: this.pendingViolations.MultipleFaces,
        LookingUp: this.pendingViolations.LookingUp,
        LookingDown: this.pendingViolations.LookingDown,
        LookingLeft: this.pendingViolations.LookingLeft,
        LookingRight: this.pendingViolations.LookingRight,
        
        VoiceDetected: this.pendingViolations.VoiceDetected,
        MultipleVoiceDetected: this.pendingViolations.MultipleVoiceDetected,
        
        CopyingAttempt: this.pendingViolations.CopyingAttempt,
        ScreenshotAttempt: this.pendingViolations.ScreenshotAttempt,
        TabSwitching: this.pendingViolations.TabSwitching,
        ForbiddenKey: this.pendingViolations.ForbiddenKey,
        
        // Additional metadata
        SessionEndReason: synchronous ? 'FLUSH_SYNCHRONOUS' : 'FLUSH_BATCH',
        TotalViolations: this.getPendingViolationCount(),
        SessionDurationMinutes: this.getSessionDurationMinutes()
      };
      
      console.log('📦 Flushing pending violations to backend:', {
        pendingCounts: { ...this.pendingViolations },
        totalPending: this.getPendingViolationCount(),
        synchronous
      });
      
      const request = this.http.post<UnifiedViolationResponse>(
        `${this.baseUrl}/scheduleinterview/bot-violationtracking`, 
        payload
      );
      
      request.subscribe({
        next: () => {
          this.resetPendingViolations();
        },
        error: (err) => {
          console.error('❌ Error flushing pending violations:', err);
        }
      });
      
      if (synchronous) {
      }
    } catch (error) {
      console.error('❌ Exception during flush:', error);
    } finally {
      this.isFlushing = false;
    }
  }
  
  private hasPendingViolations(): boolean {
    return this.pendingViolations.LookingAway > 0 ||
           this.pendingViolations.NoFace > 0 ||
           this.pendingViolations.MultipleFaces > 0 ||
           this.pendingViolations.LookingUp > 0 ||
           this.pendingViolations.LookingDown > 0 ||
           this.pendingViolations.LookingLeft > 0 ||
           this.pendingViolations.LookingRight > 0 ||
           this.pendingViolations.VoiceDetected > 0 ||
           this.pendingViolations.MultipleVoiceDetected > 0 ||
           this.pendingViolations.CopyingAttempt > 0 ||
           this.pendingViolations.ScreenshotAttempt > 0 ||
           this.pendingViolations.TabSwitching > 0 ||
           this.pendingViolations.ForbiddenKey > 0;
  }
  
  /**
   * Get total count of pending violations
   */
  private getPendingViolationCount(): number {
    return this.pendingViolations.LookingAway + 
           this.pendingViolations.NoFace + 
           this.pendingViolations.MultipleFaces + 
           this.pendingViolations.LookingUp +
           this.pendingViolations.LookingDown +
           this.pendingViolations.LookingLeft +
           this.pendingViolations.LookingRight +
           this.pendingViolations.VoiceDetected + 
           this.pendingViolations.MultipleVoiceDetected + 
           this.pendingViolations.CopyingAttempt + 
           this.pendingViolations.ScreenshotAttempt + 
           this.pendingViolations.TabSwitching + 
           this.pendingViolations.ForbiddenKey;
  }
  
  private updatePendingViolation(trackingType: 'eye' | 'voice' | 'keyboard', violationType: string): void {
    const counterKey = this.getCounterKey(violationType) as keyof ViolationCounters;
    
    if (counterKey && typeof this.pendingViolations[counterKey] === 'number') {
      (this.pendingViolations[counterKey] as number)++;
      
      // Also update prevention flags for keyboard violations
      if (trackingType === 'keyboard') {
        switch (violationType) {
          case 'COPYING_ATTEMPT':
            this.pendingViolations.CopyingPrevented = true;
            break;
          case 'SCREENSHOT_ATTEMPT':
            this.pendingViolations.ScreenshotPrevented = true;
            break;
          case 'TAB_SWITCHING':
            this.pendingViolations.TabPrevented = true;
            break;
          case 'FORBIDDEN_KEY':
            this.pendingViolations.ForbiddenPrevented = true;
            break;
        }
      }
    }
  }
  
  private resetPendingViolations(): void {
    this.pendingViolations = {
      LookingAway: 0,
      NoFace: 0,
      MultipleFaces: 0,
      LookingUp: 0,
      LookingDown: 0,
      LookingLeft: 0,
      LookingRight: 0,
      VoiceDetected: 0,
      MultipleVoiceDetected: 0,
      CopyingAttempt: 0,
      ScreenshotAttempt: 0,
      TabSwitching: 0,
      ForbiddenKey: 0,
      CopyingPrevented: false,
      ScreenshotPrevented: false,
      TabPrevented: false,
      ForbiddenPrevented: false
    };
  }
  
  setBatchInterval(minutes: number): void {
    if (minutes > 0) {
      this.batchIntervalMinutes = minutes;
      
      if (this.isSessionActive()) {
        this.startBatchTimer();
      }
      
    }
  }

  getBatchInterval(): number {
    return this.batchIntervalMinutes;
  }

  // ==================== VIOLATION COUNTER MANAGEMENT ====================

  /**
   * Get the counter key for a violation type
   */
  private getCounterKey(violationType: string): string {
    switch (violationType) {
      case 'LOOKING_AWAY': return 'LookingAway';
      case 'NO_FACE': return 'NoFace';
      case 'MULTIPLE_FACES': return 'MultipleFaces';
      case 'LOOKING_UP': return 'LookingUp';
      case 'LOOKING_DOWN': return 'LookingDown';
      case 'LOOKING_LEFT': return 'LookingLeft';
      case 'LOOKING_RIGHT': return 'LookingRight';
      case 'VOICE_DETECTED': return 'VoiceDetected';
      case 'MULTIPLE_VOICE_DETECTED': return 'MultipleVoiceDetected';
      case 'COPYING_ATTEMPT': return 'CopyingAttempt';
      case 'SCREENSHOT_ATTEMPT': return 'ScreenshotAttempt';
      case 'TAB_SWITCHING': return 'TabSwitching';
      case 'FORBIDDEN_KEY': return 'ForbiddenKey';
      default: return 'LookingAway';
    }
  }

  /**
   * Update violation counter for a specific type
   */
  private updateViolationCounter(trackingType: 'eye' | 'voice' | 'keyboard', violationType: string): void {
    const beforeCount = this.violationCounters[this.getCounterKey(violationType) as keyof ViolationCounters] as number;
    
    switch (trackingType) {
      case 'eye':
        switch (violationType) {
          case 'LOOKING_AWAY': 
            this.violationCounters.LookingAway++; 
            console.log('📊 Updated LookingAway counter:', beforeCount, '→', this.violationCounters.LookingAway);
            break;
          case 'NO_FACE': 
            this.violationCounters.NoFace++; 
            console.log('📊 Updated NoFace counter:', beforeCount, '→', this.violationCounters.NoFace);
            break;
          case 'MULTIPLE_FACES': 
            this.violationCounters.MultipleFaces++; 
            console.log('📊 Updated MultipleFaces counter:', beforeCount, '→', this.violationCounters.MultipleFaces);
            break;
          case 'LOOKING_UP': 
            this.violationCounters.LookingUp++; 
            console.log('📊 Updated LookingUp counter:', beforeCount, '→', this.violationCounters.LookingUp);
            break;
          case 'LOOKING_DOWN': 
            this.violationCounters.LookingDown++; 
            console.log('📊 Updated LookingDown counter:', beforeCount, '→', this.violationCounters.LookingDown);
            break;
          case 'LOOKING_LEFT': 
            this.violationCounters.LookingLeft++; 
            console.log('📊 Updated LookingLeft counter:', beforeCount, '→', this.violationCounters.LookingLeft);
            break;
          case 'LOOKING_RIGHT': 
            this.violationCounters.LookingRight++; 
            console.log('📊 Updated LookingRight counter:', beforeCount, '→', this.violationCounters.LookingRight);
            break;
        }
        break;
      case 'voice':
        switch (violationType) {
          case 'VOICE_DETECTED': 
            this.violationCounters.VoiceDetected++; 
            console.log('📊 Updated VoiceDetected counter:', beforeCount, '→', this.violationCounters.VoiceDetected);
            break;
          case 'MULTIPLE_VOICE_DETECTED': 
            this.violationCounters.MultipleVoiceDetected++; 
            console.log('📊 Updated MultipleVoiceDetected counter:', beforeCount, '→', this.violationCounters.MultipleVoiceDetected);
            break;
        }
        break;
      case 'keyboard':
        switch (violationType) {
          case 'COPYING_ATTEMPT': 
            this.violationCounters.CopyingAttempt++; 
            this.violationCounters.CopyingPrevented = true;
            console.log('📊 Updated CopyingAttempt counter:', beforeCount, '→', this.violationCounters.CopyingAttempt);
            break;
          case 'SCREENSHOT_ATTEMPT': 
            this.violationCounters.ScreenshotAttempt++; 
            this.violationCounters.ScreenshotPrevented = true;
            console.log('📊 Updated ScreenshotAttempt counter:', beforeCount, '→', this.violationCounters.ScreenshotAttempt);
            break;
          case 'TAB_SWITCHING': 
            this.violationCounters.TabSwitching++; 
            this.violationCounters.TabPrevented = true;
            console.log('📊 Updated TabSwitching counter:', beforeCount, '→', this.violationCounters.TabSwitching);
            break;
          case 'FORBIDDEN_KEY': 
            this.violationCounters.ForbiddenKey++; 
            this.violationCounters.ForbiddenPrevented = true;
            console.log('📊 Updated ForbiddenKey counter:', beforeCount, '→', this.violationCounters.ForbiddenKey);
            break;
        }
        break;
    }
  }

  /**
   * Reset violation counters
   */
  private resetViolationCounters(): void {
    console.log('🔄 Resetting violation counters to 0');
    
    this.violationCounters = {
      LookingAway: 0,
      NoFace: 0,
      MultipleFaces: 0,
      LookingUp: 0,
      LookingDown: 0,
      LookingLeft: 0,
      LookingRight: 0,
      VoiceDetected: 0,
      MultipleVoiceDetected: 0,
      CopyingAttempt: 0,
      ScreenshotAttempt: 0,
      TabSwitching: 0,
      ForbiddenKey: 0,
      CopyingPrevented: false,
      ScreenshotPrevented: false,
      TabPrevented: false,
      ForbiddenPrevented: false
    };
    
    console.log('✅ Violation counters reset:', { ...this.violationCounters });
  }

  // ==================== BACKEND API INTEGRATION ====================
  
  /**
   * Send unified violation data to backend (for session summary)
   */
  sendUnifiedViolationData(sessionEndReason?: 'PANEL_CLOSED' | 'INTERVIEW_COMPLETED' | 'SESSION_EXPIRED' | 'VIOLATION_THRESHOLD' | 'MANUAL_SUBMIT'): Observable<UnifiedViolationResponse> {
    if (!this.currentSession) {
      throw new Error('No active session to send violation data');
    }
    
    const totalViolations = this.getTotalViolationCount();
    
    const payload: UnifiedViolationPayload = {
      InterviewScheduledID: this.currentSession.interviewScheduledID,
      // Include UserID for freelancer interviews when InterviewScheduledID is 0
      ...(this.currentSession.interviewScheduledID === 0 && this.currentSession.userID > 0 
          ? { UserID: this.currentSession.userID } 
          : {}),
      
      // Use current violation counters - never send null values
      LookingAway: this.violationCounters.LookingAway,
      NoFace: this.violationCounters.NoFace,
      MultipleFaces: this.violationCounters.MultipleFaces,
      LookingUp: this.violationCounters.LookingUp,
      LookingDown: this.violationCounters.LookingDown,
      LookingLeft: this.violationCounters.LookingLeft,
      LookingRight: this.violationCounters.LookingRight,
      
      VoiceDetected: this.violationCounters.VoiceDetected,
      MultipleVoiceDetected: this.violationCounters.MultipleVoiceDetected,
      
      CopyingAttempt: this.violationCounters.CopyingAttempt,
      ScreenshotAttempt: this.violationCounters.ScreenshotAttempt,
      TabSwitching: this.violationCounters.TabSwitching,
      ForbiddenKey: this.violationCounters.ForbiddenKey,
      
      // Additional metadata
      SessionEndReason: sessionEndReason,
      TotalViolations: totalViolations,
      SessionDurationMinutes: this.getSessionDurationMinutes()
    };
    
    console.log('📊 Sending unified violation data to backend:', {
      sessionEndReason,
      totalViolations,
      payload
    });
    
    // Send to backend API
    return this.http.post<UnifiedViolationResponse>(`${this.baseUrl}/scheduleinterview/bot-violationtracking`, payload);
  }

  /**
   * Get total violation count from counters
   */
  getTotalViolationCount(): number {
    return this.violationCounters.LookingAway + 
           this.violationCounters.NoFace + 
           this.violationCounters.MultipleFaces + 
           this.violationCounters.VoiceDetected + 
           this.violationCounters.MultipleVoiceDetected + 
           this.violationCounters.CopyingAttempt + 
           this.violationCounters.ScreenshotAttempt + 
           this.violationCounters.TabSwitching + 
           this.violationCounters.ForbiddenKey +
           this.violationCounters.LookingUp +
           this.violationCounters.LookingDown +
           this.violationCounters.LookingLeft +
           this.violationCounters.LookingRight;
  }

  /**
   * Get session duration in minutes
   */
  getSessionDurationMinutes(): number {
    if (!this.currentSession?.startTime) return 0;
    
    const durationMs = Date.now() - this.currentSession.startTime.getTime();
    return Math.round(durationMs / (1000 * 60));
  }

  // ==================== UTILITY METHODS ====================

  /**
   * Get current session info
   */
  getCurrentSessionInfo(): any {
    if (!this.currentSession) return null;
    
    return {
      ...this.currentSession,
      totalViolations: this.getTotalViolationCount(),
      sessionDurationMinutes: this.getSessionDurationMinutes(),
      violationCounters: { ...this.violationCounters }
    };
  }

  /**
   * Force send violation data (for manual triggers)
   */
  forceSendViolationData(): Observable<UnifiedViolationResponse> {
    return this.sendUnifiedViolationData('MANUAL_SUBMIT');
  }

  // ==================== AUDIT HISTORY API ====================
  
  /**
   * Send audit history data with current violation counters
   */
  sendAuditHistoryData(): Observable<AuditHistoryResponse> {
    if (!this.currentSession) {
      throw new Error('No active session to send audit history data');
    }
    
    // Create formatted strings from current counters
    const voiceTrackingString = this.formatCountersToString('voice');
    const eyeTrackingString = this.formatCountersToString('eye');
    const keyboardTrackingString = this.formatCountersToString('keyboard');
    
    const payload: AuditHistoryPayload = {
      InterviewScheduleID: this.currentSession.interviewScheduledID,
      VoiceTracking: voiceTrackingString,
      EyeTracking: eyeTrackingString,
      Keyboardtracking: keyboardTrackingString
    };
    
    console.log('📋 Sending audit history data to backend:', payload);
    
    // Send to backend API
    return this.http.post<AuditHistoryResponse>(`${this.baseUrl}/scheduleinterview/audit-history`, payload);
  }

  /**
   * Format violation counters to detailed readable string format
   */
  private formatCountersToString(type: 'voice' | 'eye' | 'keyboard'): string {
    let violations: string[] = [];
    
    switch (type) {
      case 'voice':
        if (this.violationCounters.VoiceDetected > 0) {
          violations.push(`VOICE_DETECTED: Voice detected during exam - speaking detected (${this.violationCounters.VoiceDetected} times)`);
        }
        if (this.violationCounters.MultipleVoiceDetected > 0) {
          violations.push(`MULTIPLE_VOICE_DETECTED: Multiple voices detected in audio stream (${this.violationCounters.MultipleVoiceDetected} times)`);
        }
        break;
      case 'eye':
        if (this.violationCounters.LookingAway > 0) {
          violations.push(`LOOKING_AWAY: Candidate looking away from screen (${this.violationCounters.LookingAway} times)`);
        }
        if (this.violationCounters.NoFace > 0) {
          violations.push(`NO_FACE: No face detected in camera view (${this.violationCounters.NoFace} times)`);
        }
        if (this.violationCounters.MultipleFaces > 0) {
          violations.push(`MULTIPLE_FACES: Multiple faces detected in camera view (${this.violationCounters.MultipleFaces} times)`);
        }
        if (this.violationCounters.LookingUp > 0) {
          violations.push(`LOOKING_UP: Candidate looking up from screen (${this.violationCounters.LookingUp} times)`);
        }
        if (this.violationCounters.LookingDown > 0) {
          violations.push(`LOOKING_DOWN: Candidate looking down from screen (${this.violationCounters.LookingDown} times)`);
        }
        if (this.violationCounters.LookingLeft > 0) {
          violations.push(`LOOKING_LEFT: Candidate looking left from screen (${this.violationCounters.LookingLeft} times)`);
        }
        if (this.violationCounters.LookingRight > 0) {
          violations.push(`LOOKING_RIGHT: Candidate looking right from screen (${this.violationCounters.LookingRight} times)`);
        }
        break;
      case 'keyboard':
        if (this.violationCounters.CopyingAttempt > 0) {
          violations.push(`COPYING_ATTEMPT: Copy attempt detected - Ctrl+C pressed (${this.violationCounters.CopyingAttempt} times)`);
        }
        if (this.violationCounters.ScreenshotAttempt > 0) {
          violations.push(`SCREENSHOT_ATTEMPT: Screenshot attempt detected (${this.violationCounters.ScreenshotAttempt} times)`);
        }
        if (this.violationCounters.TabSwitching > 0) {
          violations.push(`TAB_SWITCHING: Tab switching attempt detected (${this.violationCounters.TabSwitching} times)`);
        }
        if (this.violationCounters.ForbiddenKey > 0) {
          violations.push(`FORBIDDEN_KEY: Forbidden key combination pressed (${this.violationCounters.ForbiddenKey} times)`);
        }
        break;
    }
    
    if (violations.length === 0) {
      return `No ${type} violations detected during this session`;
    }
    
    // Add session summary header
    const totalViolations = violations.length;
    const sessionDuration = this.getSessionDurationMinutes();
    
    let summary = `=== ${type.toUpperCase()} TRACKING VIOLATIONS SUMMARY ===\n`;
    summary += `Total Violations: ${totalViolations}\n`;
    summary += `Session Duration: ${sessionDuration} minutes\n`;
    summary += `Detection Rate: ${(totalViolations / Math.max(sessionDuration, 1)).toFixed(2)} violations/minute\n\n`;
    
    // Add detailed violation descriptions
    summary += `VIOLATION DETAILS:\n`;
    summary += violations.join('\n');
    
    // Add prevention statistics for keyboard tracking
    if (type === 'keyboard') {
      summary += `\n\nPREVENTION STATISTICS:\n`;
      summary += `Copying Attempts Prevented: ${this.violationCounters.CopyingPrevented ? 'Yes' : 'No'}\n`;
      summary += `Screenshot Attempts Prevented: ${this.violationCounters.ScreenshotPrevented ? 'Yes' : 'No'}\n`;
      summary += `Tab Switching Prevented: ${this.violationCounters.TabPrevented ? 'Yes' : 'No'}\n`;
      summary += `Forbidden Keys Prevented: ${this.violationCounters.ForbiddenPrevented ? 'Yes' : 'No'}`;
    }
    
    return summary;
  }

  /**
   * Get violation statistics for current session
   */
  getViolationStatistics(): any {
    const totalViolations = this.getTotalViolationCount();
    
    return {
      totalViolations,
      sessionDurationMinutes: this.getSessionDurationMinutes(),
      violationBreakdown: {
        eye: {
          total: this.violationCounters.LookingAway + this.violationCounters.NoFace + this.violationCounters.MultipleFaces + this.violationCounters.LookingUp + this.violationCounters.LookingDown + this.violationCounters.LookingLeft + this.violationCounters.LookingRight,
          breakdown: {
            LookingAway: this.violationCounters.LookingAway,
            NoFace: this.violationCounters.NoFace,
            MultipleFaces: this.violationCounters.MultipleFaces,
            LookingUp: this.violationCounters.LookingUp,
            LookingDown: this.violationCounters.LookingDown,
            LookingLeft: this.violationCounters.LookingLeft,
            LookingRight: this.violationCounters.LookingRight
          }
        },
        voice: {
          total: this.violationCounters.VoiceDetected + this.violationCounters.MultipleVoiceDetected,
          breakdown: {
            VoiceDetected: this.violationCounters.VoiceDetected,
            MultipleVoiceDetected: this.violationCounters.MultipleVoiceDetected
          }
        },
        keyboard: {
          total: this.violationCounters.CopyingAttempt + this.violationCounters.ScreenshotAttempt + this.violationCounters.TabSwitching + this.violationCounters.ForbiddenKey,
          breakdown: {
            CopyingAttempt: this.violationCounters.CopyingAttempt,
            ScreenshotAttempt: this.violationCounters.ScreenshotAttempt,
            TabSwitching: this.violationCounters.TabSwitching,
            ForbiddenKey: this.violationCounters.ForbiddenKey
          }
        }
      },
      preventionStats: {
        CopyingPrevented: this.violationCounters.CopyingPrevented,
        ScreenshotPrevented: this.violationCounters.ScreenshotPrevented,
        TabPrevented: this.violationCounters.TabPrevented,
        ForbiddenPrevented: this.violationCounters.ForbiddenPrevented
      }
    };
  }

  /**
   * Send formatted audit history data
   */
  sendFormattedAuditHistoryData(): Observable<AuditHistoryResponse> {
    return this.sendAuditHistoryData();
  }

  /**
   * Create detailed audit history data with rich formatting
   */
  private createDetailedAuditString(type: 'voice' | 'eye' | 'keyboard'): string {
    const timestamp = new Date().toISOString();
    const sessionDuration = this.getSessionDurationMinutes();
    
    // Get system information
    const systemInfo = this.getSystemInfo();
    const browserInfo = this.getBrowserInfo();
    
    let detailedString = `=== DETAILED ${type.toUpperCase()} TRACKING AUDIT ===\n`;
    detailedString += `Session Duration: ${sessionDuration} minutes\n`;
    detailedString += `Audit Generated: ${timestamp}\n\n`;
    
    // Add system information
    detailedString += `SYSTEM INFORMATION:\n`;
    detailedString += `Screen Resolution: ${systemInfo.screenWidth}x${systemInfo.screenHeight}\n`;
    detailedString += `Color Depth: ${systemInfo.colorDepth} bit\n`;
    detailedString += `Platform: ${browserInfo.platform}\n`;
    detailedString += `Language: ${browserInfo.language}\n`;
    detailedString += `User Agent: ${browserInfo.userAgent}\n\n`;
    
    // Add violation details based on type
    switch (type) {
      case 'voice':
        detailedString += this.createDetailedVoiceAudit();
        break;
      case 'eye':
        detailedString += this.createDetailedEyeAudit();
        break;
      case 'keyboard':
        detailedString += this.createDetailedKeyboardAudit();
        break;
    }
    
    return detailedString;
  }

  /**
   * Create detailed voice tracking audit
   */
  private createDetailedVoiceAudit(): string {
    let audit = `VOICE TRACKING VIOLATIONS:\n`;
    
    if (this.violationCounters.VoiceDetected > 0) {
      audit += `\nVOICE_DETECTED:\n`;
      audit += `  Description: Voice detected during exam - speaking detected\n`;
      audit += `  Occurrences: ${this.violationCounters.VoiceDetected} times\n`;
      audit += `  Severity: MEDIUM\n`;
      audit += `  Typical Duration: 2-5 seconds per detection\n`;
    }
    
    if (this.violationCounters.MultipleVoiceDetected > 0) {
      audit += `\nMULTIPLE_VOICE_DETECTED:\n`;
      audit += `  Description: Multiple voices detected in audio stream\n`;
      audit += `  Occurrences: ${this.violationCounters.MultipleVoiceDetected} times\n`;
      audit += `  Severity: HIGH\n`;
      audit += `  Indicates: Potential collaboration or external communication\n`;
    }
    
    if (this.violationCounters.VoiceDetected === 0 && 
        this.violationCounters.MultipleVoiceDetected === 0) {
      audit += `\nNo voice tracking violations detected during this session.\n`;
      audit += `Audio monitoring was active and no suspicious activity was recorded.\n`;
    }
    
    return audit;
  }

  /**
   * Create detailed eye tracking audit
   */
  private createDetailedEyeAudit(): string {
    let audit = `EYE TRACKING VIOLATIONS:\n`;
    
    if (this.violationCounters.LookingAway > 0) {
      audit += `\nLOOKING_AWAY:\n`;
      audit += `  Description: Candidate looking away from screen\n`;
      audit += `  Occurrences: ${this.violationCounters.LookingAway} times\n`;
      audit += `  Severity: MEDIUM\n`;
      audit += `  Typical Duration: 3-10 seconds per detection\n`;
      audit += `  Detection Method: Gaze tracking and head position analysis\n`;
    }
    
    if (this.violationCounters.NoFace > 0) {
      audit += `\nNO_FACE:\n`;
      audit += `  Description: No face detected in camera view\n`;
      audit += `  Occurrences: ${this.violationCounters.NoFace} times\n`;
      audit += `  Severity: HIGH\n`;
      audit += `  Possible Causes: Left camera view, camera covered, technical issues\n`;
    }
    
    if (this.violationCounters.MultipleFaces > 0) {
      audit += `\nMULTIPLE_FACES:\n`;
      audit += `  Description: Multiple faces detected in camera view\n`;
      audit += `  Occurrences: ${this.violationCounters.MultipleFaces} times\n`;
      audit += `  Severity: HIGH\n`;
      audit += `  Indicates: Potential collaboration or unauthorized presence\n`;
    }
    
    if (this.violationCounters.LookingUp > 0) {
      audit += `\nLOOKING_UP:\n`;
      audit += `  Description: Candidate looking up from screen\n`;
      audit += `  Occurrences: ${this.violationCounters.LookingUp} times\n`;
      audit += `  Severity: MEDIUM\n`;
      audit += `  Detection Method: Advanced gaze direction tracking\n`;
      audit += `  Possible Causes: Looking at ceiling, wall, or above screen\n`;
    }
    
    if (this.violationCounters.LookingDown > 0) {
      audit += `\nLOOKING_DOWN:\n`;
      audit += `  Description: Candidate looking down from screen\n`;
      audit += `  Occurrences: ${this.violationCounters.LookingDown} times\n`;
      audit += `  Severity: MEDIUM\n`;
      audit += `  Detection Method: Advanced gaze direction tracking\n`;
      audit += `  Possible Causes: Looking at desk, phone, or below screen\n`;
    }
    
    if (this.violationCounters.LookingLeft > 0) {
      audit += `\nLOOKING_LEFT:\n`;
      audit += `  Description: Candidate looking left from screen\n`;
      audit += `  Occurrences: ${this.violationCounters.LookingLeft} times\n`;
      audit += `  Severity: MEDIUM\n`;
      audit += `  Detection Method: Advanced gaze direction tracking\n`;
      audit += `  Possible Causes: Looking at left side, another person, or left window\n`;
    }
    
    if (this.violationCounters.LookingRight > 0) {
      audit += `\nLOOKING_RIGHT:\n`;
      audit += `  Description: Candidate looking right from screen\n`;
      audit += `  Occurrences: ${this.violationCounters.LookingRight} times\n`;
      audit += `  Severity: MEDIUM\n`;
      audit += `  Detection Method: Advanced gaze direction tracking\n`;
      audit += `  Possible Causes: Looking at right side, another person, or right window\n`;
    }
    
    if (this.violationCounters.LookingAway === 0 && 
        this.violationCounters.NoFace === 0 && 
        this.violationCounters.MultipleFaces === 0 &&
        this.violationCounters.LookingUp === 0 &&
        this.violationCounters.LookingDown === 0 &&
        this.violationCounters.LookingLeft === 0 &&
        this.violationCounters.LookingRight === 0) {
      audit += `\nNo eye tracking violations detected during this session.\n`;
      audit += `Face detection and eye tracking were active throughout the session.\n`;
    }
    
    return audit;
  }

  /**
   * Create detailed keyboard tracking audit
   */
  private createDetailedKeyboardAudit(): string {
    let audit = `KEYBOARD TRACKING VIOLATIONS:\n`;
    
    if (this.violationCounters.CopyingAttempt > 0) {
      audit += `\nCOPYING_ATTEMPT:\n`;
      audit += `  Description: Copy attempt detected - Ctrl+C pressed\n`;
      audit += `  Occurrences: ${this.violationCounters.CopyingAttempt} times\n`;
      audit += `  Severity: HIGH\n`;
      audit += `  Prevention: ${this.violationCounters.CopyingPrevented ? 'SUCCESSFUL' : 'FAILED'}\n`;
      audit += `  Key Combination: Ctrl+C\n`;
    }
    
    if (this.violationCounters.ScreenshotAttempt > 0) {
      audit += `\nSCREENSHOT_ATTEMPT:\n`;
      audit += `  Description: Screenshot attempt detected\n`;
      audit += `  Occurrences: ${this.violationCounters.ScreenshotAttempt} times\n`;
      audit += `  Severity: HIGH\n`;
      audit += `  Prevention: ${this.violationCounters.ScreenshotPrevented ? 'SUCCESSFUL' : 'FAILED'}\n`;
      audit += `  Methods Detected: Print Screen, Win+Shift+S, Snipping Tool\n`;
    }
    
    if (this.violationCounters.TabSwitching > 0) {
      audit += `\nTAB_SWITCHING:\n`;
      audit += `  Description: Tab switching attempt detected\n`;
      audit += `  Occurrences: ${this.violationCounters.TabSwitching} times\n`;
      audit += `  Severity: MEDIUM\n`;
      audit += `  Prevention: ${this.violationCounters.TabPrevented ? 'SUCCESSFUL' : 'FAILED'}\n`;
      audit += `  Methods Detected: Alt+Tab, Win+Tab, Ctrl+Tab\n`;
    }
    
    if (this.violationCounters.ForbiddenKey > 0) {
      audit += `\nFORBIDDEN_KEY:\n`;
      audit += `  Description: Forbidden key combination pressed\n`;
      audit += `  Occurrences: ${this.violationCounters.ForbiddenKey} times\n`;
      audit += `  Severity: MEDIUM\n`;
      audit += `  Prevention: ${this.violationCounters.ForbiddenPrevented ? 'SUCCESSFUL' : 'FAILED'}\n`;
      audit += `  Keys Detected: F12, F10, Right Click, Context Menu\n`;
    }
    
    if (this.violationCounters.CopyingAttempt === 0 && 
        this.violationCounters.ScreenshotAttempt === 0 && 
        this.violationCounters.TabSwitching === 0 && 
        this.violationCounters.ForbiddenKey === 0) {
      audit += `\nNo keyboard tracking violations detected during this session.\n`;
      audit += `All keyboard activity was within acceptable parameters.\n`;
    }
    
    // Add prevention summary
    audit += `\nPREVENTION SUMMARY:\n`;
    audit += `Copying Attempts Prevented: ${this.violationCounters.CopyingPrevented ? 'Yes' : 'No'}\n`;
    audit += `Screenshot Attempts Prevented: ${this.violationCounters.ScreenshotPrevented ? 'Yes' : 'No'}\n`;
    audit += `Tab Switching Prevented: ${this.violationCounters.TabPrevented ? 'Yes' : 'No'}\n`;
    audit += `Forbidden Keys Prevented: ${this.violationCounters.ForbiddenPrevented ? 'Yes' : 'No'}`;
    
    return audit;
  }

  /**
   * Get system information
   */
  private getSystemInfo(): any {
    return {
      screenWidth: window.screen.width || 1920,
      screenHeight: window.screen.height || 1080,
      colorDepth: window.screen.colorDepth || 24,
      pixelDepth: window.screen.pixelDepth || 24
    };
  }

  /**
   * Get browser information
   */
  private getBrowserInfo(): any {
    return {
      userAgent: navigator.userAgent || 'Unknown',
      platform: navigator.platform || 'Unknown',
      language: navigator.language || 'en-US',
      cookieEnabled: navigator.cookieEnabled || false
    };
  }

  /**
   * Send detailed audit history data with rich formatting
   */
  sendDetailedAuditHistoryData(): Observable<AuditHistoryResponse> {
    if (!this.currentSession) {
      throw new Error('No active session to send audit history data');
    }
    
    // Create detailed audit strings for each tracking type
    const voiceTrackingString = this.createDetailedAuditString('voice');
    const eyeTrackingString = this.createDetailedAuditString('eye');
    const keyboardTrackingString = this.createDetailedAuditString('keyboard');
    
    const payload: AuditHistoryPayload = {
      InterviewScheduleID: this.currentSession.interviewScheduledID,
      VoiceTracking: voiceTrackingString,
      EyeTracking: eyeTrackingString,
      Keyboardtracking: keyboardTrackingString
    };
    
    console.log('📋 Sending detailed audit history data to backend:', payload);
    
    // Send to backend API
    return this.http.post<AuditHistoryResponse>(`${this.baseUrl}/scheduleinterview/audit-history`, payload);
  }
} 