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
    
  }

  public deactivate(): void {
    if (!this.isActive) return;
    
    this.isActive = false;
    this.isActive$.next(false);
    this.listeners.forEach(cleanup => cleanup());
    this.listeners = [];
    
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
} 