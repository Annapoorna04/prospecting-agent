import { Component, OnInit, OnDestroy, Input, Output, EventEmitter, HostListener } from '@angular/core';
import { BehaviorSubject, Observable, Subscription } from 'rxjs';
import { BotViolationTrackingService, KeyboardTrackingViolation } from '../../../../shared/services/bot-violationtracking.service';
import { trigger, state, style, transition, animate } from '@angular/animations';

export interface KeyboardViolationEvent {
  type: 'DEVELOPER_TOOLS' | 'SCREENSHOT_ATTEMPT' | 'TAB_SWITCHING' | 'COPYING_ATTEMPT' | 'SAVE_ATTEMPT' | 'PRINT_ATTEMPT' | 'PASTE_ATTEMPT' | 'FORBIDDEN_KEY';
  keyCombination: string;
  timestamp: Date;
  prevented: boolean;
}

@Component({
  selector: 'hb-keyboardtracking',
  templateUrl: './keyboardtracking.component.html',
  styleUrls: ['./keyboardtracking.component.scss'],
  animations: [
    trigger('warningAnimation', [
      state('void', style({
        opacity: 0,
        transform: 'translate(-50%, -50%) scale(0.8)'
      })),
      state('*', style({
        opacity: 1,
        transform: 'translate(-50%, -50%) scale(1)'
      })),
      transition('void => *', [
        animate('300ms ease-out')
      ]),
      transition('* => void', [
        animate('200ms ease-in')
      ])
    ])
  ]
})
export class KeyboardtrackingComponent implements OnInit, OnDestroy {
  @Input() userID: string = '';
  @Input() candidateId: string = '';
  @Input() interviewScheduleID: string = '';
  @Input() sessionId: string = '';
  @Input() isEnabled: boolean = false;
  
  @Output() violationDetected = new EventEmitter<KeyboardViolationEvent>();
  @Output() warningTriggered = new EventEmitter<string>();
  @Output() activityDetected = new EventEmitter<void>();
  
  private isActive = false;
  public violations: KeyboardViolationEvent[] = [];
  private listeners: (() => void)[] = [];

  private readonly VIOLATION_COOLDOWN = 3000;
  private lastViolationTimes: Map<string, number> = new Map();

  private lastWarningTime = 0;
  private readonly WARNING_COOLDOWN = 3000;

  public showWarning: boolean = false;
  public currentWarning: string = '';

  private totalViolations = 0;
  private violationsByType = new Map<string, number>();

  public isActive$ = new BehaviorSubject<boolean>(false);
  public violations$ = new BehaviorSubject<KeyboardViolationEvent[]>([]);

  private subscriptions: Subscription[] = [];

  // Enhanced screenshot detection
  private lastBlurTime = 0;
  private blurCount = 0;
  private readonly BLUR_SCREENSHOT_THRESHOLD = 500;
  private readonly MAX_BLUR_COUNT = 3; 
  private clipboardImageDetected = false;
  private lastActivityEmit = 0;
  private readonly ACTIVITY_EMIT_COOLDOWN = 200; // ms

  constructor(private botViolationTrackingService: BotViolationTrackingService) {}

  ngOnInit(): void {
    if (this.isEnabled) {
      this.activate();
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
    this.deactivate();
    if (this.botViolationTrackingService.isSessionActive()) {
      this.botViolationTrackingService.endSession('PANEL_CLOSED');
    }
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  @HostListener('window:keydown', ['$event'])
  handleKeyDown(event: KeyboardEvent): void {
    if (!this.isActive || !this.isEnabled) return;
    this.emitActivitySignal();

    // PRIORITY: Prevent refresh attempts FIRST (before other checks)
    // Check for all refresh combinations and prevent immediately
    const isRefreshAttempt = this.isRefreshAttempt(event);
    if (isRefreshAttempt) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      
      const refreshKey = this.getRefreshKeyCombination(event);
      this.handleViolation('FORBIDDEN_KEY', refreshKey, true, event);
      return; // Exit early after handling refresh
    }

    let violationType: KeyboardViolationEvent['type'] | null = null;
    let keyCombination = '';
    let shouldPrevent = true;

    if (event.altKey && event.key === 'Tab') {
      violationType = 'TAB_SWITCHING';
      keyCombination = 'Alt+Tab';
    }

    else if (event.key === 'Meta' || event.key === 'Win' || event.metaKey) {
      violationType = 'TAB_SWITCHING';
      keyCombination = 'Win key';
    }

    else if (event.metaKey && event.shiftKey && event.key === 'S') {
      violationType = 'SCREENSHOT_ATTEMPT';
      keyCombination = 'Win+Shift+S';
    }

    else if (event.ctrlKey && event.key === 'c') {
      violationType = 'COPYING_ATTEMPT';
      keyCombination = 'Ctrl+C';
    }

    else if (event.ctrlKey && event.key === 'v') {
      violationType = 'PASTE_ATTEMPT';
      keyCombination = 'Ctrl+V';
    }

    else if (event.ctrlKey && event.key === 's') {
      violationType = 'SAVE_ATTEMPT';
      keyCombination = 'Ctrl+S';
    }

    else if (event.ctrlKey && event.key === 'p') {
      violationType = 'PRINT_ATTEMPT';
      keyCombination = 'Ctrl+P';
    }

    else if (event.ctrlKey && event.key === 'k') {
      violationType = 'FORBIDDEN_KEY';
      keyCombination = 'Ctrl+K';
    }

    else if (event.key === 'F12' || (event.ctrlKey && event.shiftKey && event.key === 'I')) {
      violationType = 'DEVELOPER_TOOLS';
      keyCombination = event.key === 'F12' ? 'F12' : 'Ctrl+Shift+I';
    }

    else if (event.key === 'F10') {
      violationType = 'FORBIDDEN_KEY';
      keyCombination = 'F10';
    }

    else if (event.key === 'PrintScreen' || event.key === 'Print') {
      violationType = 'SCREENSHOT_ATTEMPT';
      keyCombination = 'Print Screen';
    }

    else if (this.isForbiddenCombination(event)) {
      violationType = 'FORBIDDEN_KEY';
      keyCombination = this.getKeyCombination(event);
    }

    if (violationType && keyCombination) {
      this.handleViolation(violationType, keyCombination, shouldPrevent, event);
    }
  }

  @HostListener('window:contextmenu', ['$event'])
  handleRightClick(event: MouseEvent): void {
    if (!this.isActive || !this.isEnabled) return;
    
    event.preventDefault();
    event.stopPropagation();
    
    const violationType: KeyboardViolationEvent['type'] = 'FORBIDDEN_KEY';
    const keyCombination = 'Right Click';
    
    this.handleViolation(violationType, keyCombination, true, null);
  }

  @HostListener('window:click', ['$event'])
  handleLeftClick(event: MouseEvent): void {
    if (!this.isActive || !this.isEnabled) return;
    
    if (this.isForbiddenClickTarget(event.target as Element)) {
      const violationType: KeyboardViolationEvent['type'] = 'FORBIDDEN_KEY';
      const keyCombination = 'Left Click (Forbidden Target)';
      
      this.handleViolation(violationType, keyCombination, false, null);
    }
  }

  @HostListener('window:keyup', ['$event'])
  handleKeyUp(event: KeyboardEvent): void {
    if (!this.isActive || !this.isEnabled) return;

  }

  public toggleKeyboardTracking(): void {
    if (this.isActive) {
      this.deactivate();
    } else {
      this.activate();
    }
  }

  public activate(): void {
    if (this.isActive) return;
    
    this.isActive = true;
    this.isActive$.next(true);
    this.setupKeyboardListeners();
    
    // Enhanced screenshot detection: Add blur/focus and clipboard listeners
    this.setupEnhancedScreenshotDetection();
    
    // Add beforeunload protection to prevent page refresh
    this.setupBeforeUnloadProtection();
  }

  public deactivate(): void {
    if (!this.isActive) return;
    
    this.isActive = false;
    this.isActive$.next(false);
    this.listeners.forEach(cleanup => cleanup());
    this.listeners = [];
    
    // Remove enhanced screenshot detection listeners
    this.removeEnhancedScreenshotDetection();
  }

  private setupKeyboardListeners(): void {
  }

  private isForbiddenCombination(event: KeyboardEvent): boolean {
    const forbiddenKeys = [
      'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11',
      'Insert', 'Delete', 'Home', 'End', 'PageUp', 'PageDown',
      'ScrollLock', 'Pause', 'Break', 'Escape', 'Tab'
    ];

    if (forbiddenKeys.includes(event.key)) {
      return true;
    }

    if (event.ctrlKey && event.altKey) {
      return true;
    }

    if (event.altKey && event.shiftKey) {
      return true;
    }

    if (event.ctrlKey && event.shiftKey) {
      return true;
    }

    if (event.metaKey && event.shiftKey) {
      return true;
    }

    if (event.metaKey && event.ctrlKey) {
      return true;
    }

    return false;
  }

  private isForbiddenClickTarget(target: Element): boolean {
    const forbiddenSelectors = [
      'button[aria-label*="menu"]',
      'button[aria-label*="Menu"]',
      'button[aria-label*="settings"]',
      'button[aria-label*="Settings"]',
      'button[aria-label*="more"]',
      'button[aria-label*="More"]',
      'button[aria-label*="options"]',
      'button[aria-label*="Options"]',
      '[role="menuitem"]',
      '[role="menubar"]',
      '[role="toolbar"]',
      '.browser-controls',
      '.navigation-controls',
      '.menu-button',
      '.settings-button'
    ];

    return forbiddenSelectors.some(selector => {
      try {
        return target.matches(selector) || target.closest(selector);
      } catch {
        return false;
      }
    });
  }

  private getKeyCombination(event: KeyboardEvent): string {
    const modifiers: string[] = [];
    
    if (event.ctrlKey) modifiers.push('Ctrl');
    if (event.altKey) modifiers.push('Alt');
    if (event.shiftKey) modifiers.push('Shift');
    if (event.metaKey) modifiers.push('Meta');
    
    if (modifiers.length > 0) {
      return `${modifiers.join('+')}+${event.key.toUpperCase()}`;
    }
    
    return event.key.toUpperCase();
  }

  /**
   * Check if the event is a page refresh attempt
   */
  private isRefreshAttempt(event: KeyboardEvent): boolean {
    const key = event.key.toLowerCase();
    
    // F5 (with or without modifiers)
    if (key === 'f5') {
      return true;
    }
    
    // Ctrl+R or Cmd+R
    if ((event.ctrlKey || event.metaKey) && key === 'r') {
      return true;
    }
    
    // Check for browser-specific refresh keys
    if (event.keyCode === 116) { // F5 keycode
      return true;
    }
    
    return false;
  }

  /**
   * Get descriptive key combination for refresh attempt
   */
  private getRefreshKeyCombination(event: KeyboardEvent): string {
    const key = event.key.toLowerCase();
    
    if (key === 'f5') {
      if (event.ctrlKey || event.metaKey) {
        if (event.shiftKey) {
          return 'Ctrl+Shift+F5 (Hard Refresh)';
        }
        return 'Ctrl+F5 (Hard Refresh)';
      }
      return 'F5 (Refresh)';
    }
    
    if (key === 'r') {
      if (event.shiftKey) {
        return event.metaKey ? 'Cmd+Shift+R (Hard Refresh)' : 'Ctrl+Shift+R (Hard Refresh)';
      }
      return event.metaKey ? 'Cmd+R (Refresh)' : 'Ctrl+R (Refresh)';
    }
    
    return 'Refresh Attempt';
  }

  /**
   * Setup beforeunload event to prevent page refresh/close
   */
  private setupBeforeUnloadProtection(): void {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!this.isActive || !this.isEnabled) return;
      
      // Modern browsers require returnValue to be set
      event.preventDefault();
      event.returnValue = 'Your exam is in progress. Leaving this page will end your session and your progress may be lost.';
      
      return event.returnValue;
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload);
    this.listeners.push(() => window.removeEventListener('beforeunload', handleBeforeUnload));
  }

  private handleViolation(
    violationType: KeyboardViolationEvent['type'], 
    keyCombination: string, 
    shouldPrevent: boolean, 
    event: KeyboardEvent | null
  ): void {
    const now = Date.now();
    const violationKey = `${violationType}_${keyCombination}`;
    
    if (this.lastViolationTimes.has(violationKey)) {
      const timeSinceLastViolation = now - this.lastViolationTimes.get(violationKey)!;
      if (timeSinceLastViolation < this.VIOLATION_COOLDOWN) {
        return;
      }
    }
    
    if (shouldPrevent && event) {
      event.preventDefault();
      event.stopPropagation();
    }
    
    const violation: KeyboardViolationEvent = {
      type: violationType,
      keyCombination,
      timestamp: new Date(),
      prevented: shouldPrevent
    };
    
    this.violations.push(violation);
    this.violations$.next([...this.violations]);
    
    this.totalViolations++;
    const currentCount = this.violationsByType.get(violationType) || 0;
    this.violationsByType.set(violationType, currentCount + 1);
    
    this.lastViolationTimes.set(violationKey, now);
    
    this.logViolation(violation);
    
    this.captureViolation(violation);
    
    this.triggerWarning(violation);
  }

  private emitActivitySignal(): void {
    const now = Date.now();
    if (now - this.lastActivityEmit >= this.ACTIVITY_EMIT_COOLDOWN) {
      this.lastActivityEmit = now;
      this.activityDetected.emit();
    }
  }

  private logViolation(violation: KeyboardViolationEvent): void {
  }

  private captureViolation(violation: KeyboardViolationEvent): void {
    if (!this.candidateId || !this.sessionId) return;

    const violationPayload = {
      userID: this.getCurrentUserID(),
      candidateId: this.getCurrentUserID(),
      interviewScheduleID: this.getInterviewScheduleID(),
      trackingSystem: 'KEYBOARD_TRACKING',
      violationType: violation.type,
      violationDescription: this.getViolationDescription(violation),
      severityLevel: this.mapViolationTypeToSeverity(violation.type).toUpperCase(),
      detectedAt: violation.timestamp,
      violationData: {
        keyCombination: violation.keyCombination,
        prevented: violation.prevented,
        attemptCount: this.getAttemptCount(violation.type),
        timestamp: violation.timestamp.toISOString(),
        windowTitle: this.getCurrentWindowTitle(),
        applicationName: this.getCurrentApplication(),
        userAgent: navigator.userAgent,
        screenResolution: `${screen.width}x${screen.height}`,
        mousePosition: this.getMousePosition(),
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
  }

  private sendViolationToBackend(violationPayload: any): void {
    const violation: KeyboardTrackingViolation = {
      violationType: violationPayload.violationType,
      timestamp: new Date(),
      severity: this.mapSeverityLevel(violationPayload.severityLevel),
      keyCombination: violationPayload.violationData.keyCombination,
      prevented: violationPayload.violationData.prevented
    };
    
    this.botViolationTrackingService.recordKeyboardTrackingViolation(violation).subscribe({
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

  private getViolationDescription(violation: KeyboardViolationEvent): string {
    switch (violation.type) {
      case 'TAB_SWITCHING':
        return `Tab switching attempt detected using ${violation.keyCombination}`;
      case 'COPYING_ATTEMPT':
        return `Copy attempt detected using ${violation.keyCombination}`;
      case 'PASTE_ATTEMPT':
        return `Paste attempt detected using ${violation.keyCombination}`;
      case 'DEVELOPER_TOOLS':
        return `Developer tools access attempt using ${violation.keyCombination}`;
      case 'SCREENSHOT_ATTEMPT':
        return `Screenshot attempt detected using ${violation.keyCombination}`;
      case 'SAVE_ATTEMPT':
        return `Save attempt detected using ${violation.keyCombination}`;
      case 'PRINT_ATTEMPT':
        return `Print attempt detected using ${violation.keyCombination}`;
      case 'FORBIDDEN_KEY':
        return `Forbidden key combination detected: ${violation.keyCombination}`;
      default:
        return `Unauthorized keyboard activity: ${violation.keyCombination}`;
    }
  }

  private getAttemptCount(violationType: string): number {
    return this.violationsByType.get(violationType) || 1;
  }

  private getCurrentWindowTitle(): string {
    return document.title || 'Unknown';
  }

  private getCurrentApplication(): string {
    return 'Web Browser - ' + (navigator.appName || 'Unknown');
  }

  private getMousePosition(): { x: number; y: number } {
    return { x: 0, y: 0 };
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

  public getDetailedViolationData(): any[] {
    return this.violations.map(violation => ({
      ...violation,
      severity: this.mapViolationTypeToSeverity(violation.type),
      description: this.getViolationDescription(violation),
      systemInfo: {
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        screenResolution: `${screen.width}x${screen.height}`,
        timestamp: violation.timestamp.toISOString()
      }
    }));
  }

  public exportViolationsForBackend(): any[] {
    return this.violations.map(violation => ({
      userID: this.getCurrentUserID(),
      candidateId: this.candidateId,
      interviewScheduleID: this.getInterviewScheduleID(),
      sessionId: this.sessionId,
      trackingSystem: 'KEYBOARD_TRACKING',
      violationType: violation.type,
      violationDescription: this.getViolationDescription(violation),
      severityLevel: this.mapViolationTypeToSeverity(violation.type).toUpperCase(),
      detectedAt: violation.timestamp,
      violationData: {
        keyCombination: violation.keyCombination,
        prevented: violation.prevented,
        attemptCount: this.getAttemptCount(violation.type),
        windowTitle: this.getCurrentWindowTitle(),
        applicationName: this.getCurrentApplication(),
        userAgent: navigator.userAgent,
        screenResolution: `${screen.width}x${screen.height}`
      }
    }));
  }

  private mapViolationTypeToSeverity(violationType: KeyboardViolationEvent['type']): 'low' | 'medium' | 'high' | 'critical' {
    switch (violationType) {
      case 'DEVELOPER_TOOLS':
      case 'SCREENSHOT_ATTEMPT':
        return 'critical';
      case 'TAB_SWITCHING':
      case 'COPYING_ATTEMPT':
      case 'PASTE_ATTEMPT':
        return 'high';
      case 'SAVE_ATTEMPT':
      case 'PRINT_ATTEMPT':
        return 'medium';
      case 'FORBIDDEN_KEY':
        return 'low';
      default:
        return 'medium';
    }
  }

  private extractModifierKeys(keyCombination: string): string[] {
    const modifiers: string[] = [];
    if (keyCombination.includes('Ctrl')) modifiers.push('Ctrl');
    if (keyCombination.includes('Alt')) modifiers.push('Alt');
    if (keyCombination.includes('Shift')) modifiers.push('Shift');
    if (keyCombination.includes('Meta')) modifiers.push('Meta');
    return modifiers;
  }

  private triggerWarning(violation: KeyboardViolationEvent): void {
    const now = Date.now();
    if (now - this.lastWarningTime < this.WARNING_COOLDOWN) return;

    let warningMessage = '';
    
    // Check if it's a refresh attempt
    if (violation.keyCombination.includes('Refresh') || violation.keyCombination.includes('F5')) {
      warningMessage = 'Refreshing the page is not allowed during the exam. Your progress will be lost.';
    } else {
      switch (violation.type) {
        case 'TAB_SWITCHING':
          warningMessage = 'Tab switching is not allowed during the exam.';
          break;
        case 'COPYING_ATTEMPT':
          warningMessage = 'Copying content is not allowed during the exam.';
          break;
        case 'PASTE_ATTEMPT':
          warningMessage = 'Pasting content is not allowed during the exam.';
          break;
        case 'DEVELOPER_TOOLS':
          warningMessage = 'Developer tools access is not allowed during the exam.';
          break;
        case 'SCREENSHOT_ATTEMPT':
          warningMessage = 'Screenshot attempts are not allowed during the exam.';
          break;
        case 'SAVE_ATTEMPT':
          warningMessage = 'Saving content is not allowed during the exam.';
          break;
        case 'PRINT_ATTEMPT':
          warningMessage = 'Printing is not allowed during the exam.';
          break;
        case 'FORBIDDEN_KEY':
          warningMessage = 'This key combination is not allowed during the exam.';
          break;
        default:
          warningMessage = 'Unauthorized keyboard activity detected.';
      }
    }

    this.currentWarning = warningMessage;
    this.showWarning = true;
    this.warningTriggered.emit(warningMessage);
    this.lastWarningTime = now;

    setTimeout(() => {
      this.closeWarning();
    }, 5000);
  }

  public closeWarning(): void {
    this.showWarning = false;
    this.currentWarning = '';
  }

  public enableTracking(): void {
    this.isEnabled = true;
    this.activate();
  }

  public disableTracking(): void {
    this.isEnabled = false;
    this.deactivate();
  }

  public getViolations(): KeyboardViolationEvent[] {
    return [...this.violations];
  }

  public getViolationCount(): number {
    return this.totalViolations;
  }

  public getViolationCountByType(violationType: KeyboardViolationEvent['type']): number {
    return this.violationsByType.get(violationType) || 0;
  }

  public clearViolations(): void {
    this.violations = [];
    this.violations$.next([]);
    this.totalViolations = 0;
    this.violationsByType.clear();
    this.lastViolationTimes.clear();
  }

  public getViolationStats(): {
    totalViolations: number;
    violationsByType: Map<string, number>;
    isActive: boolean;
    lastViolationTime?: Date;
  } {
    return {
      totalViolations: this.totalViolations,
      violationsByType: new Map(this.violationsByType),
      isActive: this.isActive,
      lastViolationTime: this.violations.length > 0 ? this.violations[this.violations.length - 1].timestamp : undefined
    };
  }

  public simulateViolation(type: KeyboardViolationEvent['type']): void {
    const violation: KeyboardViolationEvent = {
      type,
      keyCombination: this.getSimulatedKeyCombination(type),
      timestamp: new Date(),
      prevented: true
    };
    
    this.handleViolation(type, violation.keyCombination, true, null);
  }

  private getSimulatedKeyCombination(type: KeyboardViolationEvent['type']): string {
    switch (type) {
      case 'TAB_SWITCHING': return 'Alt+Tab';
      case 'COPYING_ATTEMPT': return 'Ctrl+C';
      case 'PASTE_ATTEMPT': return 'Ctrl+V';
      case 'DEVELOPER_TOOLS': return 'F12';
      case 'SCREENSHOT_ATTEMPT': return 'Print Screen';
      case 'SAVE_ATTEMPT': return 'Ctrl+S';
      case 'PRINT_ATTEMPT': return 'Ctrl+P';
      case 'FORBIDDEN_KEY': return 'F1';
      default: return 'Unknown';
    }
  }

  public trackViolation(index: number, violation: KeyboardViolationEvent): string {
    return violation.timestamp.getTime().toString();
  }

  public getViolationIcon(violationType: KeyboardViolationEvent['type']): string {
    switch (violationType) {
      case 'TAB_SWITCHING': return 'fa-window-restore';
      case 'COPYING_ATTEMPT': return 'fa-copy';
      case 'PASTE_ATTEMPT': return 'fa-paste';
      case 'DEVELOPER_TOOLS': return 'fa-code';
      case 'SCREENSHOT_ATTEMPT': return 'fa-camera';
      case 'SAVE_ATTEMPT': return 'fa-save';
      case 'PRINT_ATTEMPT': return 'fa-print';
      case 'FORBIDDEN_KEY': return 'fa-ban';
      default: return 'fa-exclamation-triangle';
    }
  }

  public getMostCommonViolationType(): string {
    if (this.violationsByType.size === 0) return 'None';
    
    let maxCount = 0;
    let mostCommonType = '';
    
    this.violationsByType.forEach((count, type) => {
      if (count > maxCount) {
        maxCount = count;
        mostCommonType = type;
      }
    });
    
    return mostCommonType.replace('_', ' ');
  }

  // ==================== ENHANCED SCREENSHOT DETECTION ====================

  /**
   * Setup enhanced screenshot detection using multiple methods:
   * 1. Clipboard image monitoring (most reliable)
   * 2. Window blur/focus tracking (screenshot tools cause focus loss)
   * 3. Visibility API (detects when page is hidden)
   */
  private setupEnhancedScreenshotDetection(): void {
    // Method 1: Clipboard image detection (MOST RELIABLE)
    // Detects when screenshot is pasted or copied to clipboard
    const handlePaste = (event: ClipboardEvent) => {
      if (!this.isActive || !this.isEnabled) return;
      this.detectClipboardImagePaste(event);
    };
    window.addEventListener('paste', handlePaste);
    this.listeners.push(() => window.removeEventListener('paste', handlePaste));

    const handleCopy = (event: ClipboardEvent) => {
      if (!this.isActive || !this.isEnabled) return;
      this.detectClipboardImageCopy(event);
    };
    window.addEventListener('copy', handleCopy);
    this.listeners.push(() => window.removeEventListener('copy', handleCopy));

    // Method 2: Window blur detection (screenshot tools often steal focus)
    const handleBlur = () => {
      if (!this.isActive || !this.isEnabled) return;
      this.detectSuspiciousBlur();
    };
    window.addEventListener('blur', handleBlur);
    this.listeners.push(() => window.removeEventListener('blur', handleBlur));

    const handleFocus = () => {
      if (!this.isActive || !this.isEnabled) return;
      this.resetBlurTracking();
    };
    window.addEventListener('focus', handleFocus);
    this.listeners.push(() => window.removeEventListener('focus', handleFocus));

    // Method 3: Visibility API (detects when tab/window is hidden)
    const handleVisibilityChange = () => {
      if (!this.isActive || !this.isEnabled) return;
      if (document.hidden) {
        this.detectVisibilityHidden();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    this.listeners.push(() => document.removeEventListener('visibilitychange', handleVisibilityChange));

    // Method 4: Enhanced Print Screen detection with timing
    // Store original handlers to prevent conflicts
    const handleKeyDownEnhanced = (event: KeyboardEvent) => {
      if (!this.isActive || !this.isEnabled) return;
      this.detectScreenshotKeyWithTiming(event);
    };
    document.addEventListener('keydown', handleKeyDownEnhanced);
    this.listeners.push(() => document.removeEventListener('keydown', handleKeyDownEnhanced));
  }

  /**
   * Remove enhanced screenshot detection listeners
   */
  private removeEnhancedScreenshotDetection(): void {
    // Listeners are already cleaned up by the listeners array in deactivate()
    // This method is here for explicit cleanup if needed
    this.lastBlurTime = 0;
    this.blurCount = 0;
    this.clipboardImageDetected = false;
  }

  /**
   * Method 1: Detect clipboard image paste (MOST RELIABLE)
   * When user pastes, check if clipboard contains an image (likely a screenshot)
   */
  private detectClipboardImagePaste(event: ClipboardEvent): void {
    if (!event.clipboardData) return;

    const items = event.clipboardData.items;
    let hasImage = false;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      
      // Check if clipboard item is an image
      if (item.type.indexOf('image') !== -1) {
        hasImage = true;
        break;
      }
    }

    if (hasImage) {
      this.clipboardImageDetected = true;
      this.captureScreenshotViolation(
        'SCREENSHOT_ATTEMPT',
        'Clipboard Paste',
        'Screenshot image detected in paste operation'
      );
    }
  }

  /**
   * Method 1B: Detect clipboard image copy
   * Some screenshot tools trigger copy events
   */
  private detectClipboardImageCopy(event: ClipboardEvent): void {
    // Check if something was copied to clipboard recently after blur
    const timeSinceBlur = Date.now() - this.lastBlurTime;
    
    if (timeSinceBlur < this.BLUR_SCREENSHOT_THRESHOLD) {
      this.captureScreenshotViolation(
        'SCREENSHOT_ATTEMPT',
        'Copy After Blur',
        'Copy operation detected immediately after window blur - possible screenshot tool'
      );
    }
  }

  /**
   * Method 2: Detect suspicious window blur patterns
   * Screenshot tools (Snipping Tool, Lightshot, etc.) cause window to lose focus
   */
  private detectSuspiciousBlur(): void {
    const now = Date.now();
    const timeSinceLastBlur = now - this.lastBlurTime;

    // Track blur pattern
    if (timeSinceLastBlur < 3000) { // Multiple blurs within 3 seconds
      this.blurCount++;
    } else {
      this.blurCount = 1; // Reset if too much time passed
    }

    this.lastBlurTime = now;

    // Detect suspicious patterns
    if (this.blurCount >= this.MAX_BLUR_COUNT) {
      this.captureScreenshotViolation(
        'SCREENSHOT_ATTEMPT',
        'Multiple Window Blurs',
        `${this.blurCount} rapid window blur events - suspicious screenshot tool activity`
      );
      
      this.blurCount = 0; // Reset counter after violation
    }
  }

  /**
   * Reset blur tracking when focus returns
   */
  private resetBlurTracking(): void {
    // Don't immediately reset - give time to detect if clipboard image appears
    setTimeout(() => {
      if (!this.clipboardImageDetected) {
        // No clipboard image detected, was likely legitimate blur
        // Decay blur count slowly instead of resetting completely
        this.blurCount = Math.max(0, this.blurCount - 1);
      } else {
        // Clipboard image was detected, keep blur count for correlation
        this.clipboardImageDetected = false;
      }
    }, 1000);
  }

  /**
   * Method 3: Detect when page visibility is hidden
   * Can indicate screenshot tool or task switching
   */
  private detectVisibilityHidden(): void {
    const now = Date.now();
    const timeSinceBlur = now - this.lastBlurTime;

    // Only treat as screenshot if:
    // 1. Recent blur (< 500ms) AND
    // 2. Clipboard image was detected (most reliable indicator) OR
    // 3. Multiple rapid blur events (screenshot tool pattern)
    const isLikelyScreenshot = 
      timeSinceBlur < this.BLUR_SCREENSHOT_THRESHOLD && 
      (this.clipboardImageDetected || this.blurCount >= this.MAX_BLUR_COUNT);

    if (isLikelyScreenshot) {
      this.captureScreenshotViolation(
        'SCREENSHOT_ATTEMPT',
        'Visibility Hidden',
        'Page visibility hidden after window blur - screenshot tool pattern detected'
      );
    } else {
      // Normal tab switch or window switch (including fullscreen tab switching)
      this.captureTabSwitchingViolation();
    }
  }
  
  /**
   * Capture tab switching violation when user switches tabs or windows
   */
  private captureTabSwitchingViolation(): void {
    const now = Date.now();
    const lastTabSwitchTime = this.lastViolationTimes.get('TAB_SWITCHING') || 0;
    
    // Check cooldown to avoid spam
    if (now - lastTabSwitchTime < this.VIOLATION_COOLDOWN) {
      return;
    }
    
    const violation: KeyboardViolationEvent = {
      type: 'TAB_SWITCHING',
      keyCombination: 'Visibility Change',
      timestamp: new Date(),
      prevented: false
    };
    
    // Add to violations list
    this.violations.push(violation);
    this.violations$.next([...this.violations]);
    
    // Update counters
    this.totalViolations++;
    const currentCount = this.violationsByType.get('TAB_SWITCHING') || 0;
    this.violationsByType.set('TAB_SWITCHING', currentCount + 1);
    
    // Update last violation time
    this.lastViolationTimes.set('TAB_SWITCHING', now);
    
    // Create payload for backend
    const violationPayload = {
      userID: this.getCurrentUserID(),
      candidateId: this.getCurrentUserID(),
      interviewScheduleID: this.getInterviewScheduleID(),
      trackingSystem: 'KEYBOARD_TRACKING',
      violationType: 'TAB_SWITCHING',
      violationDescription: 'Tab or window switching detected via visibility change',
      severityLevel: 'HIGH',
      detectedAt: violation.timestamp,
      violationData: {
        keyCombination: 'Visibility Change',
        prevented: false,
        detectionMethod: 'Visibility API',
        attemptCount: currentCount + 1,
        timestamp: violation.timestamp.toISOString(),
        windowTitle: this.getCurrentWindowTitle(),
        applicationName: this.getCurrentApplication(),
        userAgent: navigator.userAgent,
        screenResolution: `${screen.width}x${screen.height}`
      }
    };
    
    // Send to backend
    this.sendViolationToBackend(violationPayload);
    
    // Emit violation event
    this.violationDetected.emit(violation);
    
    // Show warning to user
    const warningMessage = 'Tab switching detected. Please stay on the interview page.';
    this.currentWarning = warningMessage;
    this.showWarning = true;
    this.warningTriggered.emit(warningMessage);
    this.lastWarningTime = now;
    
    setTimeout(() => {
      this.closeWarning();
    }, 5000);
  }

  /**
   * Method 4: Enhanced Print Screen key detection with timing correlation
   */
  private detectScreenshotKeyWithTiming(event: KeyboardEvent): void {
    let isScreenshotKey = false;
    let keyCombination = '';

    // Try to detect Print Screen (rarely works, but worth trying)
    if (event.key === 'PrintScreen' || event.key === 'Print') {
      isScreenshotKey = true;
      keyCombination = 'Print Screen';
    }
    // Detect Win+Shift+S (Snipping Tool)
    else if (event.metaKey && event.shiftKey && (event.key === 'S' || event.key === 's')) {
      isScreenshotKey = true;
      keyCombination = 'Win+Shift+S';
    }
    // Detect Ctrl+Shift+S (some screenshot tools)
    else if (event.ctrlKey && event.shiftKey && (event.key === 'S' || event.key === 's')) {
      isScreenshotKey = true;
      keyCombination = 'Ctrl+Shift+S';
    }

    if (isScreenshotKey) {
      // Try to prevent (usually won't work for OS-level keys, but worth trying)
      event.preventDefault();
      event.stopPropagation();

      this.captureScreenshotViolation(
        'SCREENSHOT_ATTEMPT',
        keyCombination,
        `Screenshot keyboard shortcut detected: ${keyCombination}`
      );
    }
  }

  /**
   * Unified method to capture and report screenshot violations
   */
  private captureScreenshotViolation(
    violationType: 'SCREENSHOT_ATTEMPT',
    method: string,
    description: string
  ): void {
    // Check cooldown to avoid spam
    const now = Date.now();
    const lastScreenshotTime = this.lastViolationTimes.get('SCREENSHOT_ATTEMPT') || 0;
    
    if (now - lastScreenshotTime < this.VIOLATION_COOLDOWN) {
      return;
    }

    const violation: KeyboardViolationEvent = {
      type: 'SCREENSHOT_ATTEMPT',
      keyCombination: method,
      timestamp: new Date(),
      prevented: false // Usually can't prevent OS-level screenshots
    };

    // Add to violations list
    this.violations.push(violation);
    this.violations$.next([...this.violations]);

    // Update counters
    this.totalViolations++;
    const currentCount = this.violationsByType.get('SCREENSHOT_ATTEMPT') || 0;
    this.violationsByType.set('SCREENSHOT_ATTEMPT', currentCount + 1);

    // Update last violation time
    this.lastViolationTimes.set('SCREENSHOT_ATTEMPT', now);

    // Create payload for backend
    const violationPayload = {
      userID: this.getCurrentUserID(),
      candidateId: this.getCurrentUserID(),
      interviewScheduleID: this.getInterviewScheduleID(),
      trackingSystem: 'KEYBOARD_TRACKING',
      violationType: 'SCREENSHOT_ATTEMPT',
      violationDescription: description,
      severityLevel: 'HIGH',
      detectedAt: violation.timestamp,
      violationData: {
        keyCombination: method,
        prevented: false,
        detectionMethod: method,
        description: description,
        attemptCount: currentCount + 1,
        timestamp: violation.timestamp.toISOString(),
        recentBlurEvents: this.blurCount,
        timeSinceLastBlur: now - this.lastBlurTime,
        correlationData: {
          hadRecentBlur: (now - this.lastBlurTime) < this.BLUR_SCREENSHOT_THRESHOLD,
          blurCount: this.blurCount,
          clipboardImageDetected: this.clipboardImageDetected
        },
        windowTitle: this.getCurrentWindowTitle(),
        applicationName: this.getCurrentApplication(),
        userAgent: navigator.userAgent,
        screenResolution: `${screen.width}x${screen.height}`,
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

    // Send to backend
    this.sendViolationToBackend(violationPayload);

    // Emit violation event
    this.violationDetected.emit(violation);

    // Show warning to user
    const warningMessage = `Screenshot attempt detected via ${method}. Screenshots are not allowed during the exam.`;
    this.currentWarning = warningMessage;
    this.showWarning = true;
    this.warningTriggered.emit(warningMessage);
    this.lastWarningTime = now;

    setTimeout(() => {
      this.closeWarning();
    }, 5000);
  }
} 