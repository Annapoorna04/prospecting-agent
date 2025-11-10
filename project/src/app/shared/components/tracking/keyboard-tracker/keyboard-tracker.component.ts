import {
  Component,
  OnInit,
  OnDestroy,
  Input,
  Output,
  EventEmitter,
  HostListener,
  Inject,
  PLATFORM_ID
} from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';
import {
  KeyboardTrackingConfig,
  KeyboardTrackingData,
  KeyboardTrackingViolation,
  KeyboardViolationType,
  DEFAULT_KEYBOARD_TRACKING_CONFIG
} from '../tracking.types';

@Component({
  selector: 'hb-keyboard-tracker',
  template: `
    <div class="keyboard-tracker-container" [style.display]="'none'"></div>
  `,
  styles: [`
    .keyboard-tracker-container {
      position: absolute;
      pointer-events: none;
      opacity: 0;
    }
  `]
})
export class KeyboardTrackerComponent implements OnInit, OnDestroy {
  
  @Input() config: KeyboardTrackingConfig = DEFAULT_KEYBOARD_TRACKING_CONFIG;
  @Input() enabled: boolean = true;
  
  @Output() trackingData = new EventEmitter<KeyboardTrackingData>();
  @Output() violation = new EventEmitter<KeyboardTrackingViolation>();
  @Output() warning = new EventEmitter<string>();
  @Output() statusChange = new EventEmitter<'starting' | 'active' | 'stopped' | 'error'>();
  
  private isActiveSubject = new BehaviorSubject<boolean>(false);
  public isActive$ = this.isActiveSubject.asObservable();
  
  private trackingDataSubject = new BehaviorSubject<KeyboardTrackingData | null>(null);
  public trackingData$ = this.trackingDataSubject.asObservable();
  
  private violationCounts = new Map<KeyboardViolationType, number>();
  private lastViolationTimes = new Map<string, number>();
  private listeners: (() => void)[] = [];
  
  private lastBlurTime = 0;
  private blurCount = 0;
  private readonly BLUR_SCREENSHOT_THRESHOLD = 500;
  private readonly MAX_BLUR_COUNT = 3;
  private clipboardImageDetected = false;
  
  constructor(
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}
  
  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    
    if (this.config.enabled && this.enabled) {
      this.startTracking();
    }
  }
  
  ngOnDestroy(): void {
    this.stopTracking();
  }
  
  @HostListener('window:keydown', ['$event'])
  handleKeyDown(event: KeyboardEvent): void {
    if (!this.isActiveSubject.value || !this.enabled) return;
    
    if (this.config.preventRefresh && this.isRefreshAttempt(event)) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      
      this.emitViolation(
        'FORBIDDEN_KEY',
        this.getRefreshKeyCombination(event),
        true,
        'high'
      );
      return;
    }
    
    let violationType: KeyboardViolationType | null = null;
    let keyCombination = '';
    let shouldPrevent = false;
    
    if (this.config.detectTabSwitching) {
      if (event.altKey && event.key === 'Tab') {
        violationType = 'TAB_SWITCHING';
        keyCombination = 'Alt+Tab';
      } else if (event.key === 'Meta' || event.key === 'Win' || event.metaKey) {
        violationType = 'TAB_SWITCHING';
        keyCombination = 'Win key';
      }
    }
    
    if (this.config.detectScreenshots) {
      if (event.metaKey && event.shiftKey && event.key === 'S') {
        violationType = 'SCREENSHOT_ATTEMPT';
        keyCombination = 'Win+Shift+S';
        shouldPrevent = this.config.preventScreenshots;
      } else if (event.key === 'PrintScreen' || event.key === 'Print') {
        violationType = 'SCREENSHOT_ATTEMPT';
        keyCombination = 'Print Screen';
        shouldPrevent = this.config.preventScreenshots;
      }
    }
    
    if (this.config.detectCopyPaste) {
      if (event.ctrlKey && event.key === 'c') {
        violationType = 'COPYING_ATTEMPT';
        keyCombination = 'Ctrl+C';
        shouldPrevent = this.config.preventCopyPaste;
      } else if (event.ctrlKey && event.key === 'v') {
        violationType = 'PASTE_ATTEMPT';
        keyCombination = 'Ctrl+V';
        shouldPrevent = this.config.preventCopyPaste;
      }
    }
    
    if (this.config.detectDevTools) {
      if (event.key === 'F12' || (event.ctrlKey && event.shiftKey && event.key === 'I')) {
        violationType = 'DEVELOPER_TOOLS';
        keyCombination = event.key === 'F12' ? 'F12' : 'Ctrl+Shift+I';
        shouldPrevent = true;
      }
    }
    
    if (event.ctrlKey && event.key === 's') {
      violationType = 'SAVE_ATTEMPT';
      keyCombination = 'Ctrl+S';
      shouldPrevent = true;
    } else if (event.ctrlKey && event.key === 'p') {
      violationType = 'PRINT_ATTEMPT';
      keyCombination = 'Ctrl+P';
      shouldPrevent = true;
    }
    
    if (this.config.detectForbiddenKeys && this.isForbiddenKey(event)) {
      violationType = 'FORBIDDEN_KEY';
      keyCombination = this.getKeyCombination(event);
      shouldPrevent = true;
    }
    
    if (violationType && keyCombination) {
      if (shouldPrevent) {
        event.preventDefault();
        event.stopPropagation();
      }
      
      this.emitViolation(
        violationType,
        keyCombination,
        shouldPrevent,
        this.getSeverity(violationType)
      );
    }
    
    this.updateTrackingData(keyCombination || event.key);
  }
  
  @HostListener('window:contextmenu', ['$event'])
  handleRightClick(event: MouseEvent): void {
    if (!this.isActiveSubject.value || !this.enabled) return;
    
    event.preventDefault();
    event.stopPropagation();
    
    this.emitViolation('FORBIDDEN_KEY', 'Right Click', true, 'low');
  }
  
  public startTracking(): void {
    if (this.isActiveSubject.value) {
      return;
    }
    
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    
    this.statusChange.emit('starting');
    
    this.setupEnhancedScreenshotDetection();
    
    if (this.config.preventRefresh) {
      this.setupBeforeUnloadProtection();
    }
    
    this.isActiveSubject.next(true);
    this.statusChange.emit('active');
  }
  
  public stopTracking(): void {
    if (!this.isActiveSubject.value) {
      return;
    }
    
    this.listeners.forEach(cleanup => cleanup());
    this.listeners = [];
    
    this.isActiveSubject.next(false);
    this.statusChange.emit('stopped');
  }
  
  public updateConfig(newConfig: Partial<KeyboardTrackingConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }
  
  public isActive(): boolean {
    return this.isActiveSubject.value;
  }
  
  public getLatestData(): KeyboardTrackingData | null {
    return this.trackingDataSubject.value;
  }
  
  public getViolationStats(): { total: number; byType: Map<KeyboardViolationType, number> } {
    const total = Array.from(this.violationCounts.values()).reduce((sum, count) => sum + count, 0);
    return {
      total,
      byType: new Map(this.violationCounts)
    };
  }
  
  private setupEnhancedScreenshotDetection(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    
    const handlePaste = (event: ClipboardEvent) => {
      if (!this.isActiveSubject.value || !this.enabled) return;
      this.detectClipboardImagePaste(event);
    };
    window.addEventListener('paste', handlePaste);
    this.listeners.push(() => window.removeEventListener('paste', handlePaste));
    
    const handleBlur = () => {
      if (!this.isActiveSubject.value || !this.enabled) return;
      this.detectSuspiciousBlur();
    };
    window.addEventListener('blur', handleBlur);
    this.listeners.push(() => window.removeEventListener('blur', handleBlur));
    
    const handleFocus = () => {
      if (!this.isActiveSubject.value || !this.enabled) return;
      this.resetBlurTracking();
    };
    window.addEventListener('focus', handleFocus);
    this.listeners.push(() => window.removeEventListener('focus', handleFocus));
    
    const handleVisibilityChange = () => {
      if (!this.isActiveSubject.value || !this.enabled) return;
      if (document.hidden) {
        this.detectVisibilityHidden();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    this.listeners.push(() => document.removeEventListener('visibilitychange', handleVisibilityChange));
  }
  
  private detectClipboardImagePaste(event: ClipboardEvent): void {
    if (!event.clipboardData) return;
    
    const items = event.clipboardData.items;
    let hasImage = false;
    
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        hasImage = true;
        break;
      }
    }
    
    if (hasImage) {
      this.clipboardImageDetected = true;
      this.emitViolation('SCREENSHOT_ATTEMPT', 'Clipboard Paste', false, 'critical');
    }
  }
  
  private detectSuspiciousBlur(): void {
    const now = Date.now();
    const timeSinceLastBlur = now - this.lastBlurTime;
    
    if (timeSinceLastBlur < 3000) {
      this.blurCount++;
    } else {
      this.blurCount = 1;
    }
    
    this.lastBlurTime = now;
    
    if (this.blurCount >= this.MAX_BLUR_COUNT) {
      this.emitViolation('SCREENSHOT_ATTEMPT', 'Multiple Window Blurs', false, 'critical');
      this.blurCount = 0;
    }
  }
  
  private resetBlurTracking(): void {
    setTimeout(() => {
      if (!this.clipboardImageDetected) {
        this.blurCount = Math.max(0, this.blurCount - 1);
      } else {
        this.clipboardImageDetected = false;
      }
    }, 1000);
  }
  
  private detectVisibilityHidden(): void {
    const now = Date.now();
    const timeSinceBlur = now - this.lastBlurTime;
    
    const isLikelyScreenshot = 
      timeSinceBlur < this.BLUR_SCREENSHOT_THRESHOLD && 
      (this.clipboardImageDetected || this.blurCount >= this.MAX_BLUR_COUNT);
    
    if (isLikelyScreenshot) {
      this.emitViolation('SCREENSHOT_ATTEMPT', 'Visibility Hidden', false, 'critical');
    } else {
      this.emitViolation('TAB_SWITCHING', 'Visibility Change', false, 'high');
    }
  }
  
  private setupBeforeUnloadProtection(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!this.isActiveSubject.value || !this.enabled) return;
      
      event.preventDefault();
      event.returnValue = 'Your session is in progress. Leaving this page may end your session.';
      return event.returnValue;
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload);
    this.listeners.push(() => window.removeEventListener('beforeunload', handleBeforeUnload));
  }
  
  private isRefreshAttempt(event: KeyboardEvent): boolean {
    const key = event.key.toLowerCase();
    
    if (key === 'f5' || event.keyCode === 116) {
      return true;
    }
    
    if ((event.ctrlKey || event.metaKey) && key === 'r') {
      return true;
    }
    
    return false;
  }
  
  private getRefreshKeyCombination(event: KeyboardEvent): string {
    const key = event.key.toLowerCase();
    
    if (key === 'f5') {
      if (event.ctrlKey || event.metaKey) {
        return event.shiftKey ? 'Ctrl+Shift+F5 (Hard Refresh)' : 'Ctrl+F5 (Hard Refresh)';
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
  
  private isForbiddenKey(event: KeyboardEvent): boolean {
    const forbiddenKeys = this.config.forbiddenKeys || [
      'F1', 'F2', 'F3', 'F4', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11'
    ];
    
    return forbiddenKeys.includes(event.key) || 
           (event.ctrlKey && event.altKey) ||
           (event.altKey && event.shiftKey) ||
           (event.ctrlKey && event.shiftKey && !this.isAllowedCtrlShift(event));
  }
  
  private isAllowedCtrlShift(event: KeyboardEvent): boolean {
    return event.key.startsWith('Arrow');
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
  
  private getSeverity(type: KeyboardViolationType): 'low' | 'medium' | 'high' | 'critical' {
    const severityMap: Record<KeyboardViolationType, 'low' | 'medium' | 'high' | 'critical'> = {
      'TAB_SWITCHING': 'high',
      'COPYING_ATTEMPT': 'high',
      'PASTE_ATTEMPT': 'high',
      'SCREENSHOT_ATTEMPT': 'critical',
      'DEVELOPER_TOOLS': 'critical',
      'FORBIDDEN_KEY': 'low',
      'SAVE_ATTEMPT': 'medium',
      'PRINT_ATTEMPT': 'medium',
      'FULLSCREEN_EXIT': 'high'
    };
    
    return severityMap[type] || 'medium';
  }
  
  private emitViolation(
    type: KeyboardViolationType,
    keyCombination: string,
    prevented: boolean,
    severity: 'low' | 'medium' | 'high' | 'critical'
  ): void {
    const now = Date.now();
    const violationKey = `${type}_${keyCombination}`;
    
    const lastTime = this.lastViolationTimes.get(violationKey) || 0;
    if (now - lastTime < this.config.violationCooldown) {
      return;
    }
    
    const currentCount = this.violationCounts.get(type) || 0;
    this.violationCounts.set(type, currentCount + 1);
    this.lastViolationTimes.set(violationKey, now);
    
    const violationEvent: KeyboardTrackingViolation = {
      type,
      timestamp: new Date(),
      severity,
      keyCombination,
      prevented,
      attemptCount: currentCount + 1,
      description: `${type.replace('_', ' ')} detected: ${keyCombination}`
    };
    
    this.violation.emit(violationEvent);
    
    if (this.config.customViolationHandler) {
      this.config.customViolationHandler(violationEvent);
    }
    
    this.updateTrackingData(keyCombination);
  }
  
  private updateTrackingData(lastKeyEvent: string): void {
    const trackingData: KeyboardTrackingData = {
      lastKeyEvent,
      isActive: this.isActiveSubject.value,
      violationCount: Array.from(this.violationCounts.values()).reduce((sum, count) => sum + count, 0),
      violationsByType: new Map(this.violationCounts),
      timestamp: new Date()
    };
    
    this.trackingData.emit(trackingData);
    this.trackingDataSubject.next(trackingData);
  }
}
