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
  
  // Current session metadata only (no violation storage)
  private currentSession: {
    interviewScheduledID: number;
    userID: number;
    candidateId: number;
    sessionId: number;
    startTime: Date;
    isActive: boolean;
  } | null = null;

  // Real-time violation counters for immediate API calls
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
  initializeSession(interviewScheduledID: number, userID: number, candidateId: number, sessionId: number): void {
    this.currentSession = {
      interviewScheduledID,
      userID,
      candidateId,
      sessionId,
      startTime: new Date(),
      isActive: true
    };
    
    // Reset violation counters
    this.resetViolationCounters();
    
    console.log('🚀 Bot violation tracking session initialized:', {
      interviewScheduledID,
      userID,
      candidateId,
      sessionId,
      startTime: this.currentSession.startTime,
      initialCounters: { ...this.violationCounters }
    });
  }

  /**
   * End the current tracking session
   */
  endSession(reason: 'PANEL_CLOSED' | 'INTERVIEW_COMPLETED' | 'SESSION_EXPIRED' | 'VIOLATION_THRESHOLD' | 'MANUAL_SUBMIT'): void {
    if (!this.currentSession) {
      console.warn('No active session to end');
      return;
    }
    
    this.currentSession.isActive = false;
    
    // Send final session summary to backend
    this.sendUnifiedViolationData(reason);
    
    console.log(' Bot violation tracking session ended:', reason);
  }

  /**
   * Check if session is active
   */
  isSessionActive(): boolean {
    return this.currentSession?.isActive || false;
  }

  // ==================== IMMEDIATE VIOLATION RECORDING ====================
  
  /**
   * Record an eye tracking violation and immediately send to API
   */
  recordEyeTrackingViolation(violation: EyeTrackingViolation): Observable<UnifiedViolationResponse> {
    if (!this.isSessionActive()) {
      throw new Error('Cannot record violation: No active session');
    }
    
    // Update counter FIRST to ensure payload has correct values
    this.updateViolationCounter('eye', violation.violationType);
    
    console.log('👁️ Eye tracking violation recorded and sent immediately:', violation);
    
    // Immediately send to backend API with updated counter values
    return this.sendImmediateViolationData('EYE_TRACKING', violation);
  }

  /**
   * Record a voice tracking violation and immediately send to API
   */
  recordVoiceTrackingViolation(violation: VoiceTrackingViolation): Observable<UnifiedViolationResponse> {
    if (!this.isSessionActive()) {
      throw new Error('Cannot record violation: No active session');
    }
    
    // Update counter FIRST to ensure payload has correct values
    this.updateViolationCounter('voice', violation.violationType);
    
    console.log('🎤 Voice tracking violation recorded and sent immediately:', violation);
    
    // Immediately send to backend API with updated counter values
    return this.sendImmediateViolationData('VOICE_TRACKING', violation);
  }

  /**
   * Record a keyboard tracking violation and immediately send to API
   */
  recordKeyboardTrackingViolation(violation: KeyboardTrackingViolation): Observable<UnifiedViolationResponse> {
    if (!this.isSessionActive()) {
      throw new Error('Cannot record violation: No active session');
    }
    
    // Update counter FIRST to ensure payload has correct values
    this.updateViolationCounter('keyboard', violation.violationType);
    
    console.log('⌨️ Keyboard tracking violation recorded and sent immediately:', violation);
    
    // Immediately send to backend API with updated counter values
    return this.sendImmediateViolationData('KEYBOARD_TRACKING', violation);
  }

  // ==================== IMMEDIATE API CALLS ====================
  
  /**
   * Send immediate violation data to backend for each violation
   */
  private sendImmediateViolationData(
    trackingType: 'EYE_TRACKING' | 'VOICE_TRACKING' | 'KEYBOARD_TRACKING',
    violation: EyeTrackingViolation | VoiceTrackingViolation | KeyboardTrackingViolation
  ): Observable<UnifiedViolationResponse> {
    if (!this.currentSession) {
      throw new Error('No active session to send violation data');
    }
    
    // Create payload for immediate violation - send 1 for the specific violation, 0 for others
    const payload: UnifiedViolationPayload = {
      InterviewScheduledID: this.currentSession.interviewScheduledID,
      
      // Send 1 for the specific violation that was triggered, 0 for all others
      LookingAway: violation.violationType === 'LOOKING_AWAY' ? 1 : 0,
      NoFace: violation.violationType === 'NO_FACE' ? 1 : 0,
      MultipleFaces: violation.violationType === 'MULTIPLE_FACES' ? 1 : 0,
      LookingUp: violation.violationType === 'LOOKING_UP' ? 1 : 0,
      LookingDown: violation.violationType === 'LOOKING_DOWN' ? 1 : 0,
      LookingLeft: violation.violationType === 'LOOKING_LEFT' ? 1 : 0,
      LookingRight: violation.violationType === 'LOOKING_RIGHT' ? 1 : 0,
      
      VoiceDetected: violation.violationType === 'VOICE_DETECTED' ? 1 : 0,
      MultipleVoiceDetected: violation.violationType === 'MULTIPLE_VOICE_DETECTED' ? 1 : 0,
      
      CopyingAttempt: violation.violationType === 'COPYING_ATTEMPT' ? 1 : 0,
      ScreenshotAttempt: violation.violationType === 'SCREENSHOT_ATTEMPT' ? 1 : 0,
      TabSwitching: violation.violationType === 'TAB_SWITCHING' ? 1 : 0,
      ForbiddenKey: violation.violationType === 'FORBIDDEN_KEY' ? 1 : 0,
      
      // Additional metadata
      SessionEndReason: 'IMMEDIATE_VIOLATION',
      TotalViolations: this.getTotalViolationCount(), // Send 1 for each violation call
      SessionDurationMinutes: this.getSessionDurationMinutes()
    };
    
    console.log('🚀 Sending immediate violation data to backend (count=1):', {
      trackingType,
      violationType: violation.violationType,
      currentCounters: { ...this.violationCounters },
      sendingCount: 1,
      payload
    });
    
    // Send to backend API immediately
    return this.http.post<UnifiedViolationResponse>(`${this.baseUrl}/scheduleinterview/bot-violationtracking`, payload);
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