import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { Component, ElementRef, HostListener, Inject, PLATFORM_ID, ViewChild, ChangeDetectorRef, OnDestroy, NgZone } from '@angular/core';
import { UserService } from '../../../shared/services/user.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { ScreenRecorderService } from '../../../shared/services/screen-recording.service';
import { VideoConversionService } from '../../../shared/services/video-conversion.service';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Store } from '@ngrx/store';
import { CommonService } from '../../../shared/services/common.service';
import { IAppState } from '../../store/core.state';
import { loadMasterDataAction } from '../../store/master-data/master-data.actions';
import { MediaPipeService } from '../../../shared/services/mediapipe.service';
import { MEDIAPIPE_CONFIG } from '../../config/mediapipe.config';
import { EYETRACKING_CONFIG } from '../../config/eyetracking.config';
import { BotViolationTrackingService } from '../../../shared/services/bot-violationtracking.service';
import { firstValueFrom } from 'rxjs';
interface RuleUI {
  text: string;
  icon: string;
  alt: string;
}
@Component({
  selector: 'hb-bot-interview',
  templateUrl: './bot-interview.component.html',
  styleUrls: ['./bot-interview.component.scss', './video-flicker-fix.scss']
})
export class BotInterviewComponent implements OnDestroy {
  apiresponse: any
  images = {
    logo: `/assets/app-images/logo.png`,
    white_logo: `/assets/app-images/logo-white.png`,
    hiperbrains_logo: `/assets/images-v2/HiperBrainsLogo.svg`,
    stopwatch_icon: `/assets/images-v2/stopwatch.svg`,
  }
  companyLogoUrl: any;
  validCompanyLogo: boolean = false;
  showCompanyInitials: boolean = false;
  companyInitials: string = '';
  companyAvatarColor: string = '#4F8A8B';
  @ViewChild("videoElement") public videoElement!: ElementRef;
  @ViewChild("trackingIntegration") trackingIntegration!: any;
  private mediaPipeLoaded = false;
  private faceMesh: any;
  private stream: MediaStream | null = null;
  private cameraStream: MediaStream | null = null;
  private screenStream: MediaStream | null = null;
  private isScreenSharingActive: boolean = false;
  private recordingStartTime: number = 0;
  viewTermAndConditions: boolean = true;
  TandCChecked: boolean = false;
  termsContent: string = ''
  userName: string = 'User';
  showFacialTrackingTerms: boolean = false;
  facialTrackingTermsChecked: boolean = false;
  facialTrackingTermsContent: string = '';
  rules: RuleUI[] = [];
  showProctoredTestWarning: boolean = false;
  private iconSeq = [
    { src: 'assets/images-v2/camera.svg', alt: 'Camera/Mic/Screen' },
    { src: 'assets/images-v2/multiple-face.svg', alt: 'Multiple faces / DevTools' },
    { src: 'assets/images-v2/keyboard.svg', alt: 'Clipboard/Keyboard' },
    { src: 'assets/images-v2/warning.svg', alt: 'Background sounds' },
    { src: 'assets/images-v2/warning.svg', alt: 'Violations' },
  ];
  skillsSelected = false
  selectedSkillId: any = null
  selectedSkillIdIndex: number = 0
  currentSelectedQuestion = 0
  isCameraOn: boolean = false;
  visible = false
  questionset: any
  token!: string
  currentQuestionID!: number;
  interviewCompleted: boolean = false;
  totalMinutes = 30;
  timeLeft!: number;
  interval: any;
  timerExpired: boolean = false;
  lastQuestion: any
  isExpiredToastDisplayed: boolean = false;
  showWarningPopup: boolean = false;
  warningMessage: string = 'Warning! Unusual activity detected. Please avoid switching tabs or pasting content.';
  private warningAutoHideTimer: any;
  interviewScheduleID: number = 0;
  showSubmitConfirmation: boolean = false;
  isSubmittingInterview: boolean = false;
  private submittingDueToTimerExpiry: boolean = false;
  private readonly DEBUG_MODE = false;
  isFacialTracking: boolean = false;
  candidateId: string = '';
  sessionId: string = '';
  enableVideoConversion: boolean = true;
  private isFullscreen: boolean = false;
  private preventFullscreenExit: boolean = false;
  isLoadingQuestions: boolean = false;
  showInterviewModal: boolean = false;
  showFullscreenWarning: boolean = false;
  isInFullscreenMode: boolean = false;
  showScreenPermissionModal: boolean = false;
  screenPermissionMessage: string = '';
  showScreenShareStoppedWarning: boolean = false;
  showQuestionModuleTooltip: boolean = true;
  @HostListener('window:beforeunload', [ '$event' ])
  unloadNotification($event: any): void {
    if (this.isRecording || this.recordingSavingInProgress) {
      $event.preventDefault();
      $event.returnValue = 'Recording is still saving. Leave anyway?';
      this.sendCompleteOnUnload();
    }
    if (this.botViolationTrackingService?.isSessionActive()) {
      this.botViolationTrackingService.flushPendingViolations(true);
    }
    this.synchronousRecordingCapture();
    if (this.isRecording && !this.recordingSavingInProgress) {
      this.stopRecording();
    }
  }
  @HostListener('document:contextmenu', [ '$event' ])
  onContextMenu(event: Event): void {
    if (this.showInterviewModal && this.interviewStarted) {
      event.preventDefault();
      event.stopPropagation();
    }
  }
  @HostListener('document:mousedown', [ '$event' ])
  onMouseDown(event: MouseEvent): void {
    if (this.showInterviewModal && this.interviewStarted && event.button === 2) {
      event.preventDefault();
      event.stopPropagation();
    }
  }
  @HostListener('document:keydown', [ '$event' ])
  onKeyDownGlobal(event: KeyboardEvent): void {
    if (this.showInterviewModal && this.interviewStarted) {
      if (this.DEBUG_MODE && event.key === 'F12') {
        return;
      }
      if (event.key === 'F12' || event.key === 'F5' ||
        (event.ctrlKey && event.key === 'F5') ||
        (event.ctrlKey && event.shiftKey && (event.key === 'I' || event.key === 'C')) ||
        (event.ctrlKey && (event.key === 'U' || event.key === 'S'))) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
  }
  @HostListener('window:pagehide', [ '$event' ])
  onPageHide($event: any): void {
    if (this.botViolationTrackingService?.isSessionActive()) {
      this.botViolationTrackingService.flushPendingViolations(true);
    }
    if (this.isRecording || this.recordingSavingInProgress) {
      this.sendCompleteOnUnload();
    }
    this.synchronousRecordingCapture();
  }
  @HostListener('window:visibilitychange', [ '$event' ])
  onVisibilityChange($event: any): void {
    if (document.hidden && this.isRecording) {
      if (this.botViolationTrackingService?.isSessionActive()) {
        this.botViolationTrackingService.flushPendingViolations(false);
      }
      this.synchronousRecordingCapture();
    }
  }
  @HostListener('window:unload', [ '$event' ])
  onUnload($event: any): void {
    if (this.botViolationTrackingService?.isSessionActive()) {
      this.botViolationTrackingService.flushPendingViolations(true);
    }
    if (this.isRecording || this.recordingSavingInProgress) {
      this.sendCompleteOnUnload();
    }
    this.synchronousRecordingCapture();
  }
  private synchronousRecordingCapture(): void {
    try {
      if (!this.isRecording || !this.mediaRecorder) {
        return;
      }
      if (this.bufferChunks.length > 0) {
        const recordingBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
        const recordingDuration = (Date.now() - this.recordingStartTime) / 1000;
        if (recordingBlob.size > 0) {
          this.uploadOnRefresh(recordingBlob, recordingDuration);
        }
      }
      this.storeRecordingInSessionStorage();
    } catch (error) {
    }
  }

  /**
   * Call complete API with current multipart state during page unload/refresh.
   * Uses fetch with keepalive so the request can outlive the page.
   * Ensures we complete with whatever parts are already uploaded (partial save).
   */
  private sendCompleteViaBeacon(): void {
    try {
      if (!this.uploadId || !this.uploadKey || !this.uploadedParts?.length) {
        return;
      }
      const parts = this.uploadedParts.slice();
      const token = this.userService.getToken();
      if (!token) {
        return;
      }
      const url = `${this.commonService.aggBaseUrl}/ScheduleInterview/complete`;
      const payload = JSON.stringify({ uploadId: this.uploadId, key: this.uploadKey, parts });
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: payload,
        keepalive: true
      }).catch(() => {});
    } catch (_) {}
  }

  /**
   * Synchronous XHR to complete API during unload. Some browsers allow this to finish before page teardown.
   * Use same payload as normal complete; call when we have at least one part.
   */
  private sendCompleteViaSyncXHR(): void {
    try {
      if (!this.uploadId || !this.uploadKey || !this.uploadedParts?.length) {
        return;
      }
      const parts = this.uploadedParts.slice().filter(p =>
        p && typeof p.PartNumber === 'number' && p.PartNumber > 0 &&
        p.ETag && typeof p.ETag === 'string' && p.ETag.length > 0
      ).sort((a, b) => a.PartNumber - b.PartNumber);
      if (parts.length === 0) {
        return;
      }
      const token = this.userService.getToken();
      if (!token) {
        return;
      }
      const url = `${this.commonService.aggBaseUrl}/ScheduleInterview/complete`;
      const payload = JSON.stringify({ uploadId: this.uploadId, key: this.uploadKey, parts });
      const xhr = new XMLHttpRequest();
      xhr.open('POST', url, false);
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.send(payload);
    } catch (_) {}
  }

  /**
   * Try all unload-safe ways to call complete API with current parts (partial save).
   */
  private sendCompleteOnUnload(): void {
    if (!this.uploadId || !this.uploadKey || !this.uploadedParts?.length) {
      return;
    }
    this.sendCompleteViaBeacon();
    this.sendCompleteViaSyncXHR();
  }

  private async sendRecordingViaBeacon(): Promise<boolean> {
    try {
      if (this.bufferChunks.length === 0) {
        return false;
      }
      const recordingBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
      let finalBlob: Blob;
      try {
        finalBlob = await this.videoConversionService.convertWebMToMP4(recordingBlob);
      } catch (conversionError) {
        finalBlob = recordingBlob;
      }
      const formData = new FormData();
      formData.append('file', finalBlob, `session-${Date.now()}.${finalBlob.type === 'video/mp4' ? 'mp4' : 'webm'}`);
      formData.append('interviewScheduleID', this.interviewScheduleID.toString());
      formData.append('token', this.token);
      formData.append('uploadType', 'beacon');
      formData.append('captureType', 'synchronous');
      formData.append('userAction', 'page_refresh_or_close');
      formData.append('timestamp', new Date().toISOString());
      const success = navigator.sendBeacon(
        `${this.commonService.aggBaseUrl}/ScheduleInterview/uploadrcordingtoS3`,
        formData
      );
      return success;
    } catch (error) {
      return false;
    }
  }
  private async sendRecordingViaSyncXHR(): Promise<void> {
    try {
      if (this.bufferChunks.length === 0) {
        return;
      }
      const recordingBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
      let finalBlob: Blob;
      try {
        finalBlob = await this.videoConversionService.convertWebMToMP4(recordingBlob);
      } catch (conversionError) {
        finalBlob = recordingBlob;
      }
      const formData = new FormData();
      formData.append('file', finalBlob, `session-${Date.now()}.${finalBlob.type === 'video/mp4' ? 'mp4' : 'webm'}`);
      formData.append('interviewScheduleID', this.interviewScheduleID.toString());
      formData.append('token', this.token);
      formData.append('uploadType', 'sync_xhr');
      formData.append('captureType', 'synchronous');
      formData.append('userAction', 'page_refresh_or_close');
      formData.append('timestamp', new Date().toISOString());
      const xhr = new XMLHttpRequest();
      xhr.send(formData);
      if (xhr.status === 200) {
      } else {
      }
    } catch (error) {
    }
  }
  private async uploadOnRefresh(recordingBlob: Blob, recordingDuration: number): Promise<void> {
    try {
      const beaconSuccess = await this.sendRecordingViaBeacon();
      if (beaconSuccess) {
        return;
      }
      await this.sendRecordingViaSyncXHR();
    } catch (error) {
      this.storeRecordingInSessionStorage();
    }
  }
  private storeRecordingInSessionStorage(): void {
    try {
      if (this.bufferChunks.length === 0) {
        return;
      }
      const recordingBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
      const maxBackupBytes = 2 * 1024 * 1024;
      if (recordingBlob.size > maxBackupBytes) {
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const base64Data = reader.result as string;
          if (!base64Data || base64Data.length > 2 * 1024 * 1024) {
            return;
          }
          const recordingData = {
            data: base64Data,
            interviewScheduleID: this.interviewScheduleID,
            token: this.token,
            timestamp: new Date().toISOString(),
            uploadType: 'session_storage_backup',
            captureType: 'synchronous'
          };
          const payload = JSON.stringify(recordingData);
          if (payload.length > 2 * 1024 * 1024) {
            return;
          }
          sessionStorage.setItem('emergency_recording_backup', payload);
        } catch (e: unknown) {
          const isQuota = e instanceof DOMException && (e.name === 'QuotaExceededError' || e.code === 22);
          if (!isQuota) {
            try { if (typeof console !== 'undefined' && console.warn) console.warn('Session storage backup skipped (quota or other)'); } catch (_) {}
          }
        }
      };
      reader.onerror = () => {};
      reader.readAsDataURL(recordingBlob);
    } catch (error) {
    }
  }
  constructor(
    private rotuer: Router,
    public userService: UserService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private screenRecorderService: ScreenRecorderService,
    private videoConversionService: VideoConversionService,
    private commonService: CommonService,
    private store: Store<IAppState>,
    private route: ActivatedRoute,
    @Inject(PLATFORM_ID) private platformId: Object,
    @Inject(DOCUMENT) private document: Document,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private mediaPipeService: MediaPipeService,
    private botViolationTrackingService: BotViolationTrackingService,
  ) {
    if (this.DEBUG_MODE && isPlatformBrowser(this.platformId)) {
      console.log('🐛 DEBUG MODE ENABLED: F12 dev tools access is allowed');
    }
  }
  ngOnInit(): void {
    this.setCompanyLogo();
    if (isPlatformBrowser(this.platformId)) {
      this.document.addEventListener('visibilitychange', this.handleBrowserEvents);
      window.addEventListener('keydown', this.handleBrowserEvents);
      window.addEventListener('paste', this.handlePasteEvent);
      window.addEventListener('keydown', this.handleKeyDown);
      this.document.addEventListener('fullscreenchange', this.handleFullscreenChange);
      this.document.addEventListener('webkitfullscreenchange', this.handleFullscreenChange);
      this.document.addEventListener('mozfullscreenchange', this.handleFullscreenChange);
      this.document.addEventListener('MSFullscreenChange', this.handleFullscreenChange);
      this.videoConversionService.preInitializeFFmpeg().catch(error => {
      });
      this.initializeMediaPipeViaService();
    }
    this.commonService.getTermsAndConditions('Bot')
      .subscribe(async (res: any) => {
        if (res?.data?.termsAndConditions) {
          this.termsContent = res.data.termsAndConditions;
          this.viewTermAndConditions = true;
        } else {
          this.viewTermAndConditions = false;
          setTimeout(async () => {
            await this.setupDevicesid();
          }, 1000);
        }
      })
    setTimeout(() => {
      this.checkForOverlappingElements();
    }, 2000);
  }
  ngOnChanges() {
    const lines = (this.facialTrackingTermsContent || '')
      .replace(/\r/g, '')
      .split(/\n+/)
      .map(s => s.replace(/^\s*[-•\d. )]+/, '').trim())
      .filter(Boolean);
    this.rules = lines.map((text, i) => {
      const icon = this.iconSeq[ i ] ?? this.iconSeq[ this.iconSeq.length - 1 ];
      return { text, icon: icon.src, alt: icon.alt };
    });
  }
  trackByText = (_: number, r: RuleUI) => r.text;
  trackByQuestionIndex = (index: number, item: any) => index;
  dismissQuestionModuleTooltip() {
    this.showQuestionModuleTooltip = false;
  }
  private processTermsIntoRules() {
    if (!this.facialTrackingTermsContent || this.facialTrackingTermsContent.trim() === '') {
      this.rules = [];
      return;
    }
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = this.facialTrackingTermsContent;
    const textContent = tempDiv.textContent || tempDiv.innerText || '';
    const lines = textContent
      .replace(/\r/g, '')
      .split(/\n+/)
      .map(s => s.replace(/^\s*[-•\d. )]+/, '').trim())
      .filter(line => line.length > 0 && !line.includes('{') && !line.includes('}') && !line.includes(';'))
      .slice(0, this.iconSeq.length);
    if (lines.length === 0 || lines.every(line => line.length < 10)) {
      this.rules = [];
      return;
    }
    this.rules = lines.map((text, i) => {
      const icon = this.iconSeq[ i ] ?? this.iconSeq[ this.iconSeq.length - 1 ];
      return { text, icon: icon.src, alt: icon.alt };
    });
  }
  private setDefaultTerms() {
    this.rules = [];
  }
  ngOnDestroy(): void {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
    this.timerStarted = false;
    this.interviewStarted = false;
    this.isLoadingQuestions = false;
    this.exitFullscreen();
    if (this.isFacialTracking) {
      try {
        this.stopProctoringSystem();
      } catch (error) {
      }
    }
    if (this.isRecording) {
      this.stopRecording().catch(error => {
      });
    }
    if (this.cameraStream) {
      this.cameraStream.getTracks().forEach(track => track.stop());
      this.cameraStream = null;
    }
    this.isScreenSharingActive = false;
    this.resetFacialTrackingTerms();
    this.videoConversionService.cleanup().catch(error => {
    });
    if (isPlatformBrowser(this.platformId)) {
      this.document.removeEventListener('visibilitychange', this.handleBrowserEvents);
      window.removeEventListener('keydown', this.handleBrowserEvents);
      window.removeEventListener('paste', this.handlePasteEvent);
      window.removeEventListener('keydown', this.handleKeyDown);
      this.document.removeEventListener('fullscreenchange', this.handleFullscreenChange);
      this.document.removeEventListener('webkitfullscreenchange', this.handleFullscreenChange);
      this.document.removeEventListener('mozfullscreenchange', this.handleFullscreenChange);
      this.document.removeEventListener('MSFullscreenChange', this.handleFullscreenChange);
    }
  }
  handlePasteEvent = (event: ClipboardEvent): void => {
    this.triggerWarningBanner('Warning! Pasting content is not allowed.');
  };
  handleBrowserEvents = (event: any): void => {
    if (this.document.hidden) {
      this.triggerWarningBanner('Warning! Tab switched or browser minimized');
    }
  };
  handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.preventFullscreenExit && this.interviewStarted && this.isInFullscreen()) {
      event.preventDefault();
      event.stopPropagation();
      this.toastService.add({
        severity: 'warn',
        summary: 'Fullscreen Required',
        detail: 'Exiting fullscreen will submit your test. Stay in fullscreen to continue.',
        life: 3000
      });
      return;
    }
    if (event.key === 'F11') {
      event.preventDefault();
      if (this.preventFullscreenExit && this.interviewStarted) {
        this.toastService.add({
          severity: 'warn',
          summary: 'Fullscreen Required',
          detail: 'You cannot exit fullscreen mode during the interview. Please stay in fullscreen for the best experience.',
          life: 3000
        });
        if (!this.isInFullscreen()) {
          this.enterFullscreen();
        }
      } else {
        this.toggleFullscreen();
      }
    }
  };
  handleFullscreenChange = (event: Event): void => {
    const isCurrentlyFullscreen = this.isInFullscreen();
    this.isInFullscreenMode = isCurrentlyFullscreen;
    if (!isCurrentlyFullscreen && this.preventFullscreenExit && this.interviewStarted) {
      this.showFullscreenWarning = true;
    } else if (isCurrentlyFullscreen) {
      this.showFullscreenWarning = false;
    }
    this.isFullscreen = isCurrentlyFullscreen;
  };
  async ngAfterViewInit() {
  }
  fetchQuestionSet(apiresponse: any) {
    this.apiresponse = apiresponse
    this.setCompanyLogo();
    if (isPlatformBrowser(this.platformId)) {
      this.loadingService.showLoading()
      this.questionset = this.apiresponse?.data?.skillGroups.filter((x: any) => x?.questions?.length)
      this.questionset = this.questionset?.map((dat: any) => {
        if (dat?.skillName && dat.skillName.trim() !== '') {
          dat.label = dat.skillName.trim();
        } else if (dat?.skillID && dat.skillID !== null && dat.skillID !== undefined) {
          dat.label = `Skill ${dat.skillID}`;
        } else {
          dat.label = 'Unknown Skill';
        }
        if (dat.questions && dat.questions.length > 0) {
          dat.questions = dat.questions.map((question: any) => ({
            ...question,
            submissionStatus: 'not-submitted'
          }));
        }
        return dat;
      });
      const lastSkill = this.questionset[ this.questionset.length - 1 ];
      const questions = lastSkill.questions;
      this.lastQuestion = questions[ questions.length - 1 ];
      if (this.apiresponse?.data?.userName) {
        this.userName = this.apiresponse.data.userName;
      } else if (this.apiresponse?.data?.candidateName) {
        this.userName = this.apiresponse.data.candidateName;
      }
      this.loadingService.hideLoading()
    }
  }
  leftOutQuestionSkillsetIndex: any
  allAnswerSubmitted = false
  checkAllAnswerSubmitted() {
    for (let index = 0; index < this.questionset.length; index++) {
      const leftOutAnswer = this.questionset[ index ].questions.find((e: any) => e.answer == null);
      if (leftOutAnswer) {
        this.leftOutQuestionSkillsetIndex = index;
        this.allAnswerSubmitted = false;
        return
      }
    }
    this.allAnswerSubmitted = true;
  }
  changeSkillIndex() {
    let questionSetLength = this.questionset.length - 1
    if (this.selectedSkillIdIndex < questionSetLength) {
      this.selectedSkillIdIndex = this.selectedSkillIdIndex + 1
    } else {
      this.selectedSkillIdIndex = this.leftOutQuestionSkillsetIndex
    }
    this.stepperClick(this.selectedSkillIdIndex)
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions[ 0 ]?.questionID
  }
  async setupDevicesid() {
    let attempts = 0;
    const maxAttempts = 15;
    while (attempts < maxAttempts) {
      if (this.videoElement?.nativeElement) {
        break;
      }
      await new Promise(resolve => setTimeout(resolve, 500));
      attempts++;
    }
    if (!navigator?.mediaDevices?.getUserMedia) {
      this.toastService.add({
        severity: 'error',
        summary: 'Camera Error',
        detail: 'Camera access is not supported in this browser.'
      });
      return;
    }
    if (!this.videoElement?.nativeElement) {
      this.toastService.add({
        severity: 'error',
        summary: 'Camera Error',
        detail: 'Video element is not available after multiple attempts. Please refresh the page.'
      });
      return;
    }
    try {
      this.cameraStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user'
        },
        audio: false
      });
      if (this.cameraStream && this.cameraStream.active) {
        const videoElement = this.videoElement.nativeElement;

        // Set video attributes for optimal playback (prevent flickering)
        videoElement.setAttribute('playsinline', ''); // Important for iOS/mobile
        videoElement.setAttribute('webkit-playsinline', ''); // iOS Safari
        videoElement.muted = true; // Must be before srcObject
        videoElement.controls = false;

        // Assign stream to video element
        videoElement.srcObject = this.cameraStream;
        await new Promise<void>((resolve, reject) => {
          const timeout = setTimeout(() => {
            reject(new Error('Video element timeout - taking too long to load'));
          }, 15000);
          videoElement.onloadedmetadata = () => {
            clearTimeout(timeout);
            resolve();
          };
          videoElement.onerror = () => {
            clearTimeout(timeout);
            reject(new Error('Video element error'));
          };
        });

        // CRITICAL: Wait for video to have enough data (readyState 4) before starting tracking
        // This prevents flickering caused by eyetracking accessing an unready video
        await new Promise<void>((resolve) => {
          const checkReadyState = () => {
            if (videoElement.readyState >= 3) { // HAVE_FUTURE_DATA or HAVE_ENOUGH_DATA
              console.log('✅ Video ready for tracking:', {
                readyState: videoElement.readyState,
                videoWidth: videoElement.videoWidth,
                videoHeight: videoElement.videoHeight
              });
              resolve();
            } else {
              console.log('⏳ Waiting for video data...', {
                readyState: videoElement.readyState,
                videoWidth: videoElement.videoWidth,
                videoHeight: videoElement.videoHeight
              });
              setTimeout(checkReadyState, 100);
            }
          };

          // Start playing first
          requestAnimationFrame(() => {
            videoElement.play()
              .then(() => {
                console.log('▶️ Video playback started');
                checkReadyState();
              })
              .catch((error: any) => {
                console.warn('Video playback warning:', error);
                this.toastService.add({
                  severity: 'warn',
                  summary: 'Camera Warning',
                  detail: 'Video playback failed, but camera is active. Please check browser permissions.'
                });
                // Still check ready state even if play() failed
                checkReadyState();
              });
          });
        });

        this.isCameraOn = true;

        // Detach change detection during video setup to prevent flickering
        this.cdr.detach();
        setTimeout(() => {
          this.cdr.reattach();
          this.cdr.detectChanges();
        }, 100);

        // Only start tracking after video is fully ready
        if (this.isFacialTracking) {
          try {
            console.log('🎯 Starting tracking with ready video');
            this.startTrackingComponentsWhenReady();
          } catch (error) {
            console.error('Error starting tracking:', error);
          }
        }
      } else {
        this.isCameraOn = false;
        this.cameraStream = null;
        this.toastService.add({
          severity: 'error',
          summary: 'Camera Error',
          detail: 'Failed to get camera stream. Please check camera permissions.'
        });
      }
    } catch (error) {
      this.isCameraOn = false;
      this.cameraStream = null;
      let errorMessage = 'Failed to access camera.';
      if (error instanceof Error) {
        if (error.name === 'NotAllowedError') {
          errorMessage = 'Camera access was denied. Please allow camera permissions and refresh the page.';
        } else if (error.name === 'NotFoundError') {
          errorMessage = 'No camera found on this device. Please connect a camera and try again.';
        } else if (error.name === 'NotReadableError') {
          errorMessage = 'Camera is already in use by another application. Please close other applications using the camera.';
        } else {
          errorMessage = `Camera error: ${error.message}`;
        }
      }
      this.toastService.add({
        severity: 'error',
        summary: 'Camera Error',
        detail: errorMessage
      });
    }
  }
  private startTrackingComponents(): void {
    if (this.isFacialTracking) {
      setTimeout(() => {
        if (this.trackingIntegration) {
          try {
            this.trackingIntegration.startTracking();
          } catch (error) {
          }
        } else {
          setTimeout(() => {
            this.startTrackingComponents();
          }, 500);
        }
      }, 1000);
    }
  }
  private startTrackingComponentsWhenReady(): void {
    if (this.isFacialTracking && this.selectedSkillId) {
      setTimeout(() => {
        this.checkTrackingComponentStatus();
      }, 1000);
      try {
        this.checkAndStartTrackingComponents();
      } catch (error) {
      }
      setTimeout(() => {
        this.manuallyStartTrackingComponents();
      }, 3000);
      setTimeout(() => {
        this.debugTrackingComponents();
      }, 5000);
    }
  }
  private checkAndStartTrackingComponents(): void {
    if (this.isFacialTracking) {
      this.cdr.detectChanges();
      setTimeout(() => {
        if (this.trackingIntegration) {
          try {
            this.trackingIntegration.startTracking();
            setTimeout(() => {
              if (this.trackingIntegration) {
                this.trackingIntegration.forceStartTracking();
              }
            }, 2000);
          } catch (error) {
          }
        } else {
          setTimeout(() => {
            this.checkAndStartTrackingComponents();
          }, 1000);
        }
      }, 200);
    }
  }
  private isTrackingComponentsReady(): boolean {
    return this.trackingIntegration !== undefined &&
      this.trackingIntegration !== null &&
      this.isFacialTracking;
  }
  public checkTrackingComponentStatus(): void {
    if (this.trackingIntegration) {
      try {
        const status = this.trackingIntegration.getComponentStatus();
        this.trackingIntegration.checkComponentInitialization();
        setTimeout(() => {
          this.trackingIntegration.checkTrackingComponentActivity();
        }, 1000);
      } catch (error) {
      }
    } else {
    }
  }
  public manuallyStartTrackingComponents(): void {
    if (this.trackingIntegration) {
      try {
        this.trackingIntegration.forceStartTracking();
        setTimeout(() => {
          this.trackingIntegration.manuallyStartIndividualComponents();
        }, 1000);
      } catch (error) {
      }
    }
  }
  public debugTrackingComponents(): void {
    if (this.trackingIntegration) {
      try {
        this.trackingIntegration.checkComponentInitialization();
        setTimeout(() => {
          this.trackingIntegration.checkTrackingComponentActivity();
        }, 1000);
        setTimeout(() => {
          this.trackingIntegration.manuallyStartIndividualComponents();
        }, 2000);
        setTimeout(async () => {
          await this.trackingIntegration.forceStartEyeTracking();
        }, 4000);
        setTimeout(async () => {
          await this.trackingIntegration.diagnoseEyeTrackingIssues();
        }, 6000);
      } catch (error) {
      }
    }
  }
  public checkVideoElementStatus(): any {
    if (!this.videoElement) {
      return { available: false, error: 'No video element reference' };
    }
    const video = this.videoElement.nativeElement;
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
      srcObject: !!video.srcObject,
      stream: !!this.stream
    };
  }
  public ensureVideoElementReady(): boolean {
    if (!this.videoElement || !this.videoElement.nativeElement) {
      return false;
    }
    const video = this.videoElement.nativeElement;
    if (!video.srcObject && !this.stream) {
      return false;
    }
    if (video.videoWidth === 0 || video.videoHeight === 0) {
      return false;
    }
    return true;
  }
  public async waitForVideoElementReady(maxWaitTime: number = 10000): Promise<boolean> {
    const startTime = Date.now();
    while (Date.now() - startTime < maxWaitTime) {
      if (this.ensureVideoElementReady()) {
        return true;
      }
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    return false;
  }
  public async startTrackingComponentsWhenVideoReady(): Promise<void> {
    const videoReady = await this.waitForVideoElementReady();
    if (videoReady) {
      this.startTrackingComponentsWhenReady();
    } else {
      this.startTrackingComponentsWhenReady();
    }
  }
  checkCameraStatus() {
    if (!this.cameraStream) {
      return false;
    }
    const videoTracks = this.cameraStream.getVideoTracks();
    const hasVideoTrack = videoTracks.length > 0 && videoTracks[ 0 ].readyState === 'live';
    if (hasVideoTrack && this.videoElement?.nativeElement) {
      const video = this.videoElement.nativeElement;
      const hasVideoContent = video.videoWidth > 0 && video.videoHeight > 0;
      return hasVideoContent;
    }
    return hasVideoTrack;
  }
  async retryCameraSetup() {
    try {
      this.loadingService.showLoading();
      if (this.cameraStream) {
        this.stopCamera();
      }
      await new Promise(resolve => setTimeout(resolve, 1000));
      await this.setupDevicesid();
      this.loadingService.hideLoading();
    } catch (error) {
      this.loadingService.hideLoading();
      this.toastService.add({
        severity: 'error',
        summary: 'Camera Error',
        detail: 'Failed to retry camera setup.'
      });
    }
  }
  async manualCameraSetup() {
    try {
      this.loadingService.showLoading();
      await this.setupDevicesid();
      this.loadingService.hideLoading();
      if (this.isCameraOn) {
        this.toastService.add({
          severity: 'success',
          summary: 'Camera Status',
          detail: 'Camera setup completed successfully!'
        });
      } else {
        this.toastService.add({
          severity: 'warn',
          summary: 'Camera Status',
          detail: 'Camera setup completed but camera is not active. Please check permissions.'
        });
      }
    } catch (error) {
      this.loadingService.hideLoading();
      this.toastService.add({
        severity: 'error',
        summary: 'Camera Error',
        detail: 'Failed to setup camera: ' + (error as Error).message
      });
    }
  }
  getCameraDebugInfo() {
    return {
      hasVideoElement: !!this.videoElement?.nativeElement,
      videoElementReady: this.videoElement?.nativeElement?.readyState || 'unknown',
      hasCameraStream: !!this.cameraStream,
      cameraStreamActive: this.cameraStream?.active || false,
      cameraTracks: this.cameraStream?.getTracks().map(track => ({
        kind: track.kind,
        readyState: track.readyState,
        enabled: track.enabled
      })) || [],
      isCameraOn: this.isCameraOn,
      videoDimensions: this.videoElement?.nativeElement ? {
        width: this.videoElement.nativeElement.videoWidth,
        height: this.videoElement.nativeElement.videoHeight
      } : null,
      browserPermissions: {
        hasGetUserMedia: !!navigator?.mediaDevices?.getUserMedia,
        hasMediaDevices: !!navigator?.mediaDevices
      }
    };
  }
  isScreenSharingAlreadyActive(): boolean {
    return this.isScreenSharingActive && this.screenStream !== null && this.screenStream.active;
  }
  async startScreenRecordingIfNeeded() {
    if (!this.isScreenSharingAlreadyActive()) {
      await this.startRecording();
    }
  }
  interviewStarted = false
  timerStarted = false
  async startInterview() {
    if (!this.selectedSkillId) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error: Bot Interview',
        detail: 'Please select one skill set'
      });
      return;
    }
    if (!this.canProceedWithInterview()) {
      if (this.isFacialTracking) {
        this.showFacialTrackingTerms = true;
        if (!this.facialTrackingTermsContent) {
          this.commonService.getTermsAndConditions('FacialTracking')
            .subscribe((res: any) => {
              if (res?.data?.termsAndConditions) {
                this.facialTrackingTermsContent = res.data.termsAndConditions;
              } else {
                this.facialTrackingTermsContent = '';
              }
              this.processTermsIntoRules();
            }, (error) => {
              this.facialTrackingTermsContent = '';
              this.processTermsIntoRules();
            });
        } else {
          this.processTermsIntoRules();
        }
      }
      return;
    }
    if (!this.timerStarted) {
      this.startCountdown();
      this.timerStarted = true;
    }
    this.interviewStarted = true
    this.preventFullscreenExit = true;
    this.selectedSkillIdIndex = this.questionset.findIndex((item: any) => item.skillID == this.selectedSkillId)
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions[ 0 ]?.questionID
    this.submitAnswer();
    this.startRecording();
    if (this.isFacialTracking && this.interviewScheduleID) {
      try {
        this.startProctoringSystem();
      } catch (error) {
      }
      try {
        this.startTrackingComponentsWhenReady();
      } catch (error) {
      }
    }
  }
  async acceptTandC() {
    this.loadingService.showLoading()
    this.isLoadingQuestions = true;
    this.viewTermAndConditions = false;
    this.visible = false
    this.token = this.route.snapshot.queryParams[ 'token' ];
    this.commonService.getbotquestions(this.token).subscribe({
      next: async (res: any) => {
        if (res.success) {
          this.fetchQuestionSet(res)
          this.totalMinutes = res.data.timeLeft;
          this.timeLeft = this.commonService.convertTimeToSeconds(this.totalMinutes);
          this.interviewScheduleID = res.data.interviewScheduleID;
          this.isFacialTracking = res.data.isFacialTracking || false;
          this.candidateId = res.data.candidateId || res.data.userID || this.userService.loggedInUser?.userID?.toString() || `candidate_${Date.now()}`;
          this.sessionId = res.data.sessionId || `session_${Date.now()}_${this.interviewScheduleID}`;
          this.isLoadingQuestions = false;
          this.loadingService.hideLoading();
          if (this.isFacialTracking) {
            this.showFacialTrackingTerms = true;
            this.commonService.getTermsAndConditions('FacialTracking')
              .subscribe((res: any) => {
                if (res?.data?.termsAndConditions) {
                  this.facialTrackingTermsContent = res.data.termsAndConditions;
                  this.processTermsIntoRules();
                } else {
                  this.facialTrackingTermsContent = '';
                  this.processTermsIntoRules();
                }
              }, (error) => {
                this.facialTrackingTermsContent = '';
                this.processTermsIntoRules();
              });
          } else {
            await this.proceedToInterview();
          }
        }
      }, error: (err: any) => {
        this.isLoadingQuestions = false;
        this.loadingService.hideLoading();
        if (isPlatformBrowser(this.platformId)) {
          if (err.status == 401) {
            if (isPlatformBrowser(this.platformId)) {
              window.location.href = '/home';
            } else {
              this.rotuer.navigate([ '/home' ]);
            }
            if (!this.isExpiredToastDisplayed) {
              setTimeout(() => {
                this.toastService.add({
                  summary: 'Error',
                  severity: 'error',
                  detail: 'Token has expired'
                });
                this.isExpiredToastDisplayed = true;
              })
            }
          } else {
            this.toastService.add({
              severity: 'error',
              summary: 'Error: Bot Interview',
              detail: this.userService.getErrorMassage()
            });
          }
        }
      }
    });
  }
  private async proceedToInterview() {
    this.showProctoredTestWarning = true;
  }
  acceptFacialTrackingTerms() {
    if (this.facialTrackingTermsChecked) {
      this.showFacialTrackingTerms = false;
      this.showProctoredTestWarning = true;
    }
  }
  onProctoredTestWarningShow() {
    setTimeout(() => {
      if (isPlatformBrowser(this.platformId)) {
        const dialogContent = this.document.querySelector('.p-dialog-content');
        if (dialogContent) {
          dialogContent.scrollTop = 0;
        }
      }
    }, 100);
  }
  startProctoredTest() {
    this.showProctoredTestWarning = false;
    this.showInterviewModal = true;
    if (!this.interviewStarted) {
      this.interviewStarted = true;
      this.showQuestionModuleTooltip = true;
      this.preventFullscreenExit = true;
      if (isPlatformBrowser(this.platformId)) {
        this.document.body.style.userSelect = 'none';
        this.document.body.style.webkitUserSelect = 'none';
        (this.document.body.style as any).MozUserSelect = 'none';
        (this.document.body.style as any).msUserSelect = 'none';
        this.document.body.oncontextmenu = (event: Event) => {
          event.preventDefault();
          return false;
        };
      }
      setTimeout(async () => {
        await this.setupDevicesid();
      }, 2000);
      setTimeout(() => {
        this.enterFullscreen();
      }, 100);
      if (!this.timerStarted) {
        this.startCountdown();
        this.timerStarted = true;
      }
      this.startScreenRecordingIfNeeded();
      if (this.isFacialTracking) {
        try {
          this.startProctoringSystem();
        } catch (error) {
        }
        try {
          this.startTrackingComponentsWhenReady();
        } catch (error) {
        }
      }
    }
  }
  onFacialTrackingTermsClose() {
    if (!this.facialTrackingTermsChecked) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Warning',
        detail: 'You must accept the facial tracking terms and conditions to continue with the interview.'
      });
    }
  }
  resetFacialTrackingTerms() {
    this.facialTrackingTermsChecked = false;
    this.showFacialTrackingTerms = false;
  }
  canProceedWithInterview(): boolean {
    if (!this.isFacialTracking) {
      return true;
    }
    return this.facialTrackingTermsChecked;
  }
  async selectSkillAndStart(skillId: any) {
    this.dismissQuestionModuleTooltip();
    this.selectedSkillId = skillId;
    this.selectedSkillIdIndex = this.questionset.findIndex((item: any) => item.skillID == this.selectedSkillId);
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions[ 0 ]?.questionID;
    this.submitAnswer();
    setTimeout(() => {
      this.checkComponentStatus();
    }, 500);
    if (!this.canProceedWithInterview()) {
      if (this.isFacialTracking) {
        this.showFacialTrackingTerms = true;
        if (!this.facialTrackingTermsContent) {
          this.commonService.getTermsAndConditions('FacialTracking')
            .subscribe((res: any) => {
              if (res?.data?.termsAndConditions) {
                this.facialTrackingTermsContent = res.data.termsAndConditions;
              } else {
                this.facialTrackingTermsContent = '';
              }
              this.processTermsIntoRules();
            }, (error) => {
              this.facialTrackingTermsContent = '';
              this.processTermsIntoRules();
            });
        } else {
          this.processTermsIntoRules();
        }
      }
      return;
    }
    this.interviewStarted = true;
    this.preventFullscreenExit = true;
    if (!this.timerStarted) {
      this.startCountdown();
      this.timerStarted = true;
    }
    this.startScreenRecordingIfNeeded();
    if (this.isFacialTracking) {
      try {
        this.startTrackingComponentsWhenReady();
      } catch (error) {
      }
    }
  }
  debugClick(questionId: any, optionId: any, data: any, event?: any) {
    this.handleAnswerClick(questionId, optionId, data, event);
  }
  handleAnswerClick(questionId: any, optionId: any, data: any, event?: any) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    if (!this.isInFullscreenMode && this.interviewStarted) {
      return;
    }
    if (this.apiresponse?.data?.tokenUsedCount > 0 && data?.isViewed) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error: Bot Interview',
        detail: 'This answer cannot be changed!'
      });
      return;
    }
    this.setAnswer(questionId, optionId, data);
    this.cdr.detectChanges();
    this.ngZone.run(() => {
      this.cdr.detectChanges();
    });
  }
  setAnswer(questionid: any, answerid: any, data: any) {
    if (!questionid && !answerid) {
      return;
    }
    if (this.apiresponse?.data?.tokenUsedCount > 0 && data?.isViewed) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error: Bot Interview',
        detail: 'This answer cannot be changed!'
      });
      return;
    }
    this.currentQuestionID = questionid;
    let ind: any = this.getSelectedSkillQuestion()?.questions.findIndex((e: any) => e?.questionID == questionid);
    const selectedSkillQuestion = this.getSelectedSkillQuestion();
    if (selectedSkillQuestion?.questions && ind >= 0 && ind < selectedSkillQuestion.questions.length) {
      selectedSkillQuestion.questions[ ind ].answer = answerid;
      if (answerid) {
        selectedSkillQuestion.questions[ ind ].submissionStatus = 'submitted-answered';
      } else {
        selectedSkillQuestion.questions[ ind ].submissionStatus = 'submitted-null';
      }
      this.cdr.detectChanges();
      this.ngZone.run(() => {
        this.cdr.detectChanges();
      });
      this.calculateSelectedSkillQuestionSubmittedAnswer();
      setTimeout(() => {
        this.cdr.detectChanges();
      }, 100);
      this.submitAnswer();
    } else {
    }
  }
  getSelectedSkillQuestion() {
    return this.questionset?.find((e: any) => e.skillID == this.selectedSkillId)
  }
  selectedSkillsetQuestionAnsweredCount = 0
  calculateSelectedSkillQuestionSubmittedAnswer() {
    this.questionset?.forEach((e: any) => {
      if (e.skillID == this.selectedSkillId) {
        let count = 0
        e.questions.forEach((q: any) => {
          if (q.answer) {
            count++
          }
        })
        this.selectedSkillsetQuestionAnsweredCount = count
      }
    })
  }
  previous() {
    if (this.currentSelectedQuestion == 0) return
    this.currentSelectedQuestion--
    this.checkAllAnswerSubmitted()
    this.calculateSelectedSkillQuestionSubmittedAnswer()
  }
  next() {
    if (this.currentSelectedQuestion == this.getSelectedSkillQuestion()?.questions?.length) return
    this.currentSelectedQuestion++
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions?.[ this.currentSelectedQuestion ]?.questionID;
    this.checkAllAnswerSubmitted()
    this.calculateSelectedSkillQuestionSubmittedAnswer()
  }
  finalSubmit() {
    this.showSubmitConfirmation = true;
  }
  confirmSubmit() {
    this.showSubmitConfirmation = false;
    this.isSubmittingInterview = true;
    this.cdr.detectChanges();
    this.submitInterviewAndStopRecording();
  }
  cancelSubmit() {
    this.showSubmitConfirmation = false;
  }
  async submitInterviewAndStopRecording() {
    let skipNavigate = false;
    try {
      this.loadingService.showLoading();
      const multipartCompleteSuccess = await this.ensureAllChunksUploadedAndComplete();
      if (multipartCompleteSuccess) {
        if (this.botViolationTrackingService?.isSessionActive()) {
          this.botViolationTrackingService.flushPendingViolations(true);
        }
        this.submitAnswer();
        try {
          const res: any = await firstValueFrom(this.commonService.submitbotinterview(this.token));
          if (res?.success) {
            if (!this.timerExpired) {
              this.interviewCompleted = true;
              this.selectedSkillId = null;
              this.currentSelectedQuestion = 0;
            }
          } else {
            this.selectedSkillId = null;
            this.currentSelectedQuestion = 0;
          }
        } catch (err: any) {
          if (isPlatformBrowser(this.platformId) && err?.status === 401) {
            this.loadingService.hideLoading();
            this.isSubmittingInterview = false;
            this.cdr.detectChanges();
            this.stopCamera();
            await this.stopRecording().catch(() => {});
            if (!this.isExpiredToastDisplayed) {
              this.toastService.add({
                summary: 'Error',
                severity: 'error',
                detail: 'Token has expired'
              });
              this.isExpiredToastDisplayed = true;
            }
            window.location.href = '/home';
            skipNavigate = true;
            return;
          }
        }
        if (this.isFacialTracking) {
          try {
            this.stopProctoringSystem();
          } catch (error) {
          }
        }
        await this.stopRecording();
        this.interviewStarted = false;
        this.interviewCompleted = true;
      } else {
        this.interviewStarted = false;
        this.interviewCompleted = true;
      }
    } catch (error) {
      this.interviewStarted = false;
      this.interviewCompleted = true;
    } finally {
      this.isSubmittingInterview = false;
      this.loadingService.hideLoading();
      this.cdr.detectChanges();
      if (this.submittingDueToTimerExpiry) {
        this.submittingDueToTimerExpiry = false;
        this.timerExpired = true;
        this.cdr.detectChanges();
        return;
      }
      if (!skipNavigate) {
        this.forceCleanupAndNavigateHome();
      }
    }
  }
  onTimeUpDialogExit(): void {
    this.timerExpired = false;
    this.forceCleanupAndNavigateHome();
  }
  terminateTest() {
    this.stopRecording()
  }
  private async ensureAllChunksUploadedAndComplete(): Promise<boolean> {
    try {
      const originalConversionSetting = this.enableVideoConversion;
      this.enableVideoConversion = false;
      try {
        if (this.bufferChunks.length > 0) {
          const finalBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
          await this.uploadChunkToS3(finalBlob, this.chunkIndex++);
          this.bufferChunks = [];
        }
        await this.waitForAllChunksUploaded();
        if (this.uploadedParts.length > 0 && this.uploadId && this.uploadKey) {
          const completionSuccess = await this.attemptMultipartCompletion();
          if (completionSuccess) {
            this.uploadCompleted = true;
            return true;
          } else {
            return false;
          }
        } else {
          return false;
        }
      } finally {
        this.enableVideoConversion = originalConversionSetting;
      }
    } catch (error) {
      return false;
    }
  }
  private mediaRecorder: MediaRecorder | null = null;;
  private uploadId: string = '';
  private uploadKey: string = '';
  private chunkIndex: number = 1;
  private uploadedParts: { PartNumber: number, ETag: string }[] = [];
  private pendingUploads: Promise<void>[] = [];
  isRecording: boolean = false;
  recordingStooppedByUser: boolean = false;
  private bufferChunks: Blob[] = [];
  private readonly MIN_CHUNK_SIZE = 5 * 1024 * 1024;
  private readonly MIN_VIDEO_SIZE_FOR_UPLOAD = 7 * 1024 * 1024;
  private readonly MIN_RECORDING_TIME_SECONDS = 30;
  private uploadCompleted: boolean = false;
  /** Interval for periodic requestData() to force keyframes and reduce mid-video gray/corruption */
  private requestDataIntervalId: ReturnType<typeof setInterval> | null = null;
  /** Safety timer: complete with current parts after delay if user might leave */
  private recordingCompleteSafetyTimerId: ReturnType<typeof setTimeout> | null = null;
  /** True while stopRecording() is running (upload + complete). Used to show beforeunload warning. */
  recordingSavingInProgress: boolean = false;
  async startRecording() {
    if (this.isScreenSharingActive && this.screenStream && this.screenStream.active) {
      return;
    }
    try {
      let attempts = 0;
      const maxAttempts = 3;
      while (attempts < maxAttempts) {
        this.screenPermissionMessage = "Please select 'Entire Screen' and allow microphone access to continue.";
        this.showScreenPermissionModal = true;
        try {
          const constraints = {
            video: {
              displaySurface: 'monitor',
              logicalSurface: true,
              cursor: 'always',
              frameRate: { ideal: 30, max: 30 }
            },
            audio: true
          };
          const displayStream = await navigator.mediaDevices.getDisplayMedia(constraints);
          const micStream = await navigator.mediaDevices.getUserMedia({
            audio: true,
          });
          const videoTrack = displayStream.getVideoTracks()[ 0 ];
          const surface = videoTrack.getSettings().displaySurface;
          const isEntireScreen = surface === 'monitor';
          const displayAudioTrack = displayStream.getAudioTracks()[ 0 ];
          const micAudioTrack = micStream.getAudioTracks()[ 0 ];
          const hasDisplayAudio = displayAudioTrack && displayAudioTrack.enabled && displayAudioTrack.readyState === 'live';
          const hasMicAudio = micAudioTrack && micAudioTrack.enabled && micAudioTrack.readyState === 'live';
          if (isEntireScreen && hasDisplayAudio && hasMicAudio) {
            const context = new AudioContext();
            const destination = context.createMediaStreamDestination();
            const systemSource = context.createMediaStreamSource(displayStream);
            const micSource = context.createMediaStreamSource(micStream);
            systemSource.connect(destination);
            micSource.connect(destination);
            const combinedStream = new MediaStream([
              ...displayStream.getVideoTracks(),
              ...destination.stream.getAudioTracks()
            ]);
            this.screenStream = combinedStream;
            this.screenStream.getTracks().forEach(track => {
              track.onended = async () => {
                this.recordingStooppedByUser = true;
                this.isScreenSharingActive = false;
                try {
                  await this.stopRecording();
                } catch (_) {}
                this.showScreenShareStoppedWarning = true;
                this.cdr.detectChanges();
              };
            });
            this.isScreenSharingActive = true;
            this.showScreenPermissionModal = false;
            await this.setupDevicesid();
            try {
              await this.enterFullscreen();
            } catch (error) {
              this.toastService.add({
                severity: 'info',
                summary: 'Fullscreen Required',
                detail: 'Please click anywhere on the page to enter fullscreen mode for the interview.',
                life: 5000
              });
              this.setupFullscreenClickHandler();
            }
            break;
          }
          [ ...displayStream.getTracks(), ...micStream.getTracks() ].forEach(track => track.stop());
          this.screenStream = null;
          if (!isEntireScreen) {
            this.screenPermissionMessage = "⚠️ Please select **'Entire Screen'** (not window or tab).";
            this.showScreenPermissionModal = true;
          }
          if (!hasDisplayAudio || !hasMicAudio) {
            this.screenPermissionMessage = "⚠️ Please allow both **system audio** and **microphone access**.";
            this.showScreenPermissionModal = true;
          }
          attempts++;
        } catch (err) {
          this.screenPermissionMessage = "⚠️ You must allow **screen and microphone access** to proceed.";
          this.showScreenPermissionModal = true;
          this.stream = null;
          attempts++;
        }
      }
      if (this.screenStream && this.screenStream.active) {
        this.showScreenPermissionModal = false;
      } else {
        this.screenPermissionMessage = "❌ Unable to start screen sharing after multiple attempts. Please try again.";
        this.showScreenPermissionModal = true;
        return;
      }
      const fileName = `session-${Date.now()}.mp4`;
      const initMaxAttempts = 3;
      const delayMs = 1500;
      for (let attempt = 1; attempt <= initMaxAttempts; attempt++) {
        try {
          const initRes = await firstValueFrom(this.commonService.initiateMultipartUpload(fileName, this.interviewScheduleID));
          const d = (initRes?.data ?? initRes) || {};
          const id = (d.uploadId ?? d.UploadId ?? '').toString().trim();
          const key = (d.key ?? d.Key ?? '').toString().trim();
          if (id && key) {
            this.uploadId = id;
            this.uploadKey = key;
            break;
          }
        } catch (e) {
          console.log('[Recording] startRecording init attempt failed', { attempt, initMaxAttempts, error: String(e) });
        }
        if (attempt < initMaxAttempts) {
          await new Promise(r => setTimeout(r, delayMs));
        }
      }
      if (!this.uploadId || !this.uploadKey) {
        console.log('[Recording] startRecording FAILED: no uploadId/uploadKey after retries');
        this.toastService.add({
          severity: 'warn',
          summary: 'Recording',
          detail: 'Recording could not be started. You can continue the interview; try again if you restart.',
          life: 6000
        });
        if (this.screenStream) {
          this.screenStream.getTracks().forEach(track => track.stop());
          this.screenStream = null;
        }
        this.isScreenSharingActive = false;
        return;
      }
      this.chunkIndex = 1;
      this.uploadedParts = [];
      this.pendingUploads = [];
      this.bufferChunks = [];
      console.log('[Recording] startRecording init OK', { uploadId: this.uploadId?.substring(0, 16) + '...', key: this.uploadKey?.substring(0, 50) + '...' });
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
          ? 'video/webm;codecs=vp8'
          : 'video/webm';
      this.mediaRecorder = new MediaRecorder(this.screenStream, {
        mimeType: mimeType,
        videoBitsPerSecond: 2000000,
        audioBitsPerSecond: 128000
      });
      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          const clonedData = new Blob([ event.data ], { type: 'video/webm' });
          this.bufferChunks.push(clonedData);
          const bufferedBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
          const recordingDuration = (Date.now() - this.recordingStartTime) / 1000;
          const canUpload = bufferedBlob.size >= this.MIN_VIDEO_SIZE_FOR_UPLOAD &&
            recordingDuration >= this.MIN_RECORDING_TIME_SECONDS;
          if (canUpload) {
            this.uploadChunkToS3Async(bufferedBlob, this.chunkIndex++);
            this.bufferChunks = [];
          }
        }
      };
      this.mediaRecorder.onstop = async () => {
        console.log('[Recording] onstop started');
        if (this.requestDataIntervalId) {
          clearInterval(this.requestDataIntervalId);
          this.requestDataIntervalId = null;
        }
        try {
          if (this.bufferChunks.length > 0) {
            const finalBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
            console.log('[Recording] onstop queueing final blob', { size: finalBlob.size, partNumber: this.chunkIndex });
            this.uploadChunkToS3Async(finalBlob, this.chunkIndex++);
            this.bufferChunks = [];
          }
        } catch (e) {
          console.log('[Recording] onstop final blob queue FAILED', { error: String(e) });
        }
        console.log('[Recording] onstop waitForAllChunksUploaded', { pendingCount: this.pendingUploads.length });
        await this.waitForAllChunksUploaded();
        if (this.uploadedParts.length === 0 && this.bufferChunks.length > 0 && this.uploadId && this.uploadKey) {
          console.log('[Recording] onstop short-recording fallback', { bufferChunks: this.bufferChunks.length });
          try {
            const shortBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
            await this.uploadChunkToS3(shortBlob, 1);
            this.bufferChunks = [];
          } catch (e2) {
            console.log('[Recording] onstop short-recording upload FAILED', { error: String(e2) });
          }
          await this.waitForAllChunksUploaded();
        }
        console.log('[Recording] onstop before complete', { uploadedPartsCount: this.uploadedParts.length, hasUploadId: !!this.uploadId, hasUploadKey: !!this.uploadKey });
        if (this.uploadedParts.length > 0 && this.uploadId && this.uploadKey) {
          try {
            const completed = await this.attemptMultipartCompletion();
            if (completed) {
              this.uploadCompleted = true;
              console.log('[Recording] onstop completion OK');
            } else {
              console.log('[Recording] onstop completion FAILED (attemptMultipartCompletion returned false)');
            }
          } catch (e3) {
            console.log('[Recording] onstop completion threw', { error: String(e3) });
          }
        } else {
          console.log('[Recording] onstop skip complete (no parts or no id/key)');
        }
        this.uploadId = '';
        this.uploadKey = '';
        if (this.recordingStooppedByUser) {
          alert('⚠️ Please do not stop recording manually. Restarting...');
          this.recordingStooppedByUser = false;
          this.startRecording();
        }
      };
      this.mediaRecorder.start(8000);
      this.isRecording = true;
      this.recordingStartTime = Date.now();
      // Force keyframes every 10s to reduce gray/corruption in middle of long videos
      this.requestDataIntervalId = setInterval(() => {
        if (this.mediaRecorder?.state === 'recording') {
          this.mediaRecorder.requestData();
        }
      }, 10000);
    } catch (error) {
      this.toastService.add({
        severity: 'error',
        summary: 'Recording Error',
        detail: 'Failed to start recording. Please try again.'
      });
      if (this.screenStream) {
        this.screenStream.getTracks().forEach(track => track.stop());
        this.screenStream = null;
      }
      this.isRecording = false;
      this.isScreenSharingActive = false;
    }
  }
  private async stopRecording() {
    if (this.recordingSavingInProgress) {
      return;
    }
    const hasNothingToSave = !this.isRecording &&
      !this.mediaRecorder &&
      this.bufferChunks.length === 0 &&
      !this.uploadId;
    if (hasNothingToSave) {
      return;
    }
    let mediaRecorderStopError: Error | null = null;
    this.recordingSavingInProgress = true;
    console.log('[Recording] stopRecording started');
    this.toastService.add({
      severity: 'info',
      summary: 'Saving recording',
      detail: 'Please wait, do not close or refresh this window.',
      life: 15000
    });
    try {
      this.loadingService.showLoading();
      if (this.screenStream) {
        this.screenStream.getTracks().forEach(track => {
          track.stop();
        });
      }
      if (this.cameraStream) {
        this.cameraStream.getTracks().forEach(track => {
          track.stop();
        });
      }
      if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
        try {
          await new Promise<void>((resolve, reject) => {
            const timeout = setTimeout(() => {
              reject(new Error('MediaRecorder stop timeout'));
            }, 10000);
            this.mediaRecorder!.onstop = () => {
              clearTimeout(timeout);
              resolve();
            };
            this.mediaRecorder!.onerror = () => {
              clearTimeout(timeout);
              reject(new Error('MediaRecorder error'));
            };
            this.mediaRecorder!.stop();
          });
        } catch (stopErr) {
          mediaRecorderStopError = stopErr instanceof Error ? stopErr : new Error(String(stopErr));
          console.log('[Recording] stopRecording MediaRecorder stop issue', { error: String(mediaRecorderStopError) });
        }
      }
      if (this.bufferChunks.length > 0) {
        const originalConversionSetting = this.enableVideoConversion;
        this.enableVideoConversion = false;
        try {
          const finalBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
          console.log('[Recording] stopRecording queueing final blob', { size: finalBlob.size, partNumber: this.chunkIndex });
          this.uploadChunkToS3Async(finalBlob, this.chunkIndex++);
          this.bufferChunks = [];
        } catch (e) {
          console.log('[Recording] stopRecording final blob queue FAILED', { error: String(e) });
        } finally {
          this.enableVideoConversion = originalConversionSetting;
        }
      }
      console.log('[Recording] stopRecording waitForAllChunksUploaded', { pendingCount: this.pendingUploads.length });
      const safetyDelayMs = 20000;
      this.recordingCompleteSafetyTimerId = setTimeout(() => {
        this.recordingCompleteSafetyTimerId = null;
        if (this.uploadCompleted || !this.uploadId || !this.uploadKey || !this.uploadedParts?.length) {
          return;
        }
        console.log('[Recording] safety timer: completing with current parts', { count: this.uploadedParts.length });
        this.attemptMultipartCompletion().then(success => {
          if (success) {
            this.uploadCompleted = true;
          }
        }).catch(() => {});
      }, safetyDelayMs);
      await this.waitForAllChunksUploaded();
      console.log('[Recording] stopRecording waitForAllChunksUploaded returned', { uploadedPartsCount: this.uploadedParts.length });
      if (this.uploadedParts.length === 0 && this.bufferChunks.length > 0 && this.uploadId && this.uploadKey) {
        console.log('[Recording] stopRecording short-recording fallback');
        try {
          const shortBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
          await this.uploadChunkToS3(shortBlob, 1);
          this.bufferChunks = [];
        } catch (e2) {
          console.log('[Recording] stopRecording short-recording upload FAILED', { error: String(e2) });
        }
        await this.waitForAllChunksUploaded();
      }
      console.log('[Recording] stopRecording before complete', { uploadedPartsCount: this.uploadedParts.length, hasUploadId: !!this.uploadId, hasUploadKey: !!this.uploadKey });
      if (this.uploadedParts.length > 0 && this.uploadId && this.uploadKey && !this.uploadCompleted) {
        const completionSuccess = await this.attemptMultipartCompletion();
        if (completionSuccess) {
          this.uploadCompleted = true;
          console.log('[Recording] stopRecording completion OK');
        } else {
          console.log('[Recording] stopRecording completion FAILED');
        }
      } else {
        console.log('[Recording] stopRecording no parts to complete', { uploadedPartsCount: this.uploadedParts.length });
      }
      this.isRecording = false;
      if (mediaRecorderStopError) {
        this.toastService.add({
          severity: 'warn',
          summary: 'Recording Saved',
          detail: 'Recording was saved; there was an issue stopping the recorder.'
        });
        throw mediaRecorderStopError;
      }
    } catch (error) {
      this.toastService.add({
        severity: 'error',
        summary: 'Recording Error',
        detail: 'Error stopping recording: ' + (error as Error).message
      });
      throw error;
    } finally {
      if (this.recordingCompleteSafetyTimerId != null) {
        clearTimeout(this.recordingCompleteSafetyTimerId);
        this.recordingCompleteSafetyTimerId = null;
      }
      this.recordingSavingInProgress = false;
      this.loadingService.hideLoading();
      if (this.requestDataIntervalId) {
        clearInterval(this.requestDataIntervalId);
        this.requestDataIntervalId = null;
      }
      this.screenStream = null;
      this.cameraStream = null;
      this.mediaRecorder = null;
      this.uploadId = '';
      this.uploadKey = '';
      this.chunkIndex = 1;
      this.uploadedParts = [];
      this.pendingUploads = [];
      this.bufferChunks = [];
      this.uploadCompleted = false;
      this.isScreenSharingActive = false;
      this.isCameraOn = false;
      if (this.videoElement?.nativeElement) {
        this.videoElement.nativeElement.srcObject = null;
      }
    }
  }
  private async waitForAllChunksUploaded() {
    if (this.pendingUploads.length === 0) {
      console.log('[Recording] waitForAllChunksUploaded skip (no pending)');
      return;
    }
    const pendingCount = this.pendingUploads.length;
    console.log('[Recording] waitForAllChunksUploaded waiting', { pendingCount });
    const results = await Promise.allSettled(this.pendingUploads);
    this.pendingUploads = [];
    const rejected = results.filter(r => r.status === 'rejected');
    const fulfilled = results.filter(r => r.status === 'fulfilled');
    console.log('[Recording] waitForAllChunksUploaded done', { pendingCount, fulfilled: fulfilled.length, rejected: rejected.length, uploadedPartsNow: this.uploadedParts.length });
    rejected.forEach((r, i) => {
      if (r.status === 'rejected') {
        console.log('[Recording] chunk upload rejected', { index: i + 1, reason: String(r.reason) });
      }
    });
  }
  private uploadChunkToS3Async(chunk: Blob, partNumber: number): void {
    const uploadPromise = this.uploadChunkToS3(chunk, partNumber);
    this.pendingUploads.push(uploadPromise);
    uploadPromise.catch(error => {
      console.error(`Failed to upload chunk ${partNumber}:`, error);
    });
  }
  private async uploadChunkToS3(chunk: Blob, partNumber: number) {
    try {
      if (chunk.size === 0) {
        return;
      }
      if (this.uploadCompleted) {
        return;
      }
      console.log('[Recording] uploadChunkToS3 start', { partNumber, size: chunk.size });
      let mp4Chunk: Blob;
      if (this.enableVideoConversion) {
        mp4Chunk = chunk;
        try {
          if (this.videoConversionService.isReadyForConversion()) {
            const conversionBaseTimeoutMs = 45000;
            const conversionPerMbMs = 25000;
            const conversionTimeoutMs = Math.min(180000, conversionBaseTimeoutMs + (chunk.size / (1024 * 1024)) * conversionPerMbMs);
            for (let attempt = 1; attempt <= 2; attempt++) {
              try {
                const conversionPromise = this.videoConversionService.convertWebMToMP4(chunk);
                const timeoutPromise = new Promise<Blob>((_, reject) =>
                  setTimeout(() => reject(new Error('Conversion timeout')), conversionTimeoutMs)
                );
                mp4Chunk = await Promise.race([ conversionPromise, timeoutPromise ]);
                break;
              } catch (err) {
                if (attempt === 2) {
                  mp4Chunk = chunk;
                }
              }
            }
          }
        } catch (conversionError) {
          mp4Chunk = chunk;
        }
      } else {
        mp4Chunk = chunk;
      }
      const presignPayload = (presignRes: any) => {
        const p = presignRes?.data ?? presignRes;
        if (typeof p === 'string') return p;
        return (p?.url ?? p?.Url ?? '') || '';
      };
      const isNetworkError = (e: unknown) => {
        const msg = e instanceof Error ? e.message : String(e);
        return msg.includes('Failed to fetch') || msg.includes('NetworkError') || msg.includes('Load failed') ||
          msg.includes('AbortError') || msg.includes('signal is aborted') ||
          (e instanceof TypeError && msg.includes('fetch'));
      };
      const uploadMaxAttempts = 5;
      const delayMs = 1500;
      const networkErrorDelayMs = 2500;
      // Scale timeout with chunk size: ~9MB+ chunks can exceed 60s on slow connections
      const baseTimeoutMs = 90000;
      const timeoutPerMbMs = 40000;
      const s3PutTimeoutMs = Math.min(360000, Math.max(baseTimeoutMs, (mp4Chunk.size / (1024 * 1024)) * timeoutPerMbMs));
      let lastError: unknown;
      for (let attempt = 1; attempt <= uploadMaxAttempts; attempt++) {
        try {
          console.log('[Recording] uploadChunkToS3 presign start', { partNumber, attempt });
          let uploadUrl: string;
          try {
            const presignRes = await firstValueFrom(this.commonService
              .getPresignedUrl(this.uploadId, this.uploadKey, partNumber));
            uploadUrl = presignPayload(presignRes);
          } catch (presignErr) {
            console.log('[Recording] RCA: presign request failed', { partNumber, attempt, error: String(presignErr) });
            throw presignErr;
          }
          if (!uploadUrl) {
            console.log('[Recording] uploadChunkToS3 no presigned URL', { partNumber, attempt });
            throw new Error('No presigned URL in response');
          }
          console.log('[Recording] uploadChunkToS3 presign OK', { partNumber, attempt, urlLen: uploadUrl.length });
          const ac = new AbortController();
          const timeoutId = setTimeout(() => ac.abort(), s3PutTimeoutMs);
          let response: Response;
          try {
            response = await fetch(uploadUrl, {
              method: 'PUT',
              body: mp4Chunk,
              headers: {
                'Content-Type': mp4Chunk.type === 'video/mp4' ? 'video/mp4' : 'video/webm'
              },
              signal: ac.signal
            });
          } catch (fetchErr) {
            clearTimeout(timeoutId);
            console.log('[Recording] RCA: S3 PUT fetch failed', { partNumber, attempt, error: String(fetchErr) });
            throw fetchErr;
          }
          clearTimeout(timeoutId);
          if (!response.ok) {
            const text = await response.text().catch(() => '');
            console.log('[Recording] uploadChunkToS3 S3 PUT failed', { partNumber, attempt, status: response.status, statusText: response.statusText, body: text?.substring(0, 200) });
            throw new Error(`Upload failed with status ${response.status}: ${response.statusText}`);
          }
          const etag = response.headers.get('ETag')?.replace(/"/g, '');
          if (!etag) {
            console.log('[Recording] uploadChunkToS3 no ETag in response', { partNumber, attempt });
            throw new Error('No ETag received from S3');
          }
          if (partNumber > 0 && etag && etag.length > 0) {
            this.uploadedParts.push({ PartNumber: partNumber, ETag: etag });
            console.log('[Recording] uploadChunkToS3 success', { partNumber, etagLen: etag?.length });
          }
          return;
        } catch (err) {
          lastError = err;
          const isNetwork = isNetworkError(err);
          console.log('[Recording] uploadChunkToS3 attempt failed', { partNumber, attempt, uploadMaxAttempts, isNetworkError: isNetwork, error: String(err) });
          if (attempt < uploadMaxAttempts) {
            const wait = isNetwork ? networkErrorDelayMs : delayMs;
            await new Promise(r => setTimeout(r, wait));
          }
        }
      }
      console.log('[Recording] uploadChunkToS3 all attempts failed', { partNumber, error: String(lastError) });
      throw lastError;
    } catch (error) {
      throw error;
    }
  }
  private handleStopSharing() {
    this.recordingStooppedByUser = true;
    this.stopRecording();
  }
  stepperClick(event: any) {
    let skillIndex: number;
    if (typeof event === 'number') {
      skillIndex = event;
    } else {
      skillIndex = event.index || 0;
    }
    this.selectedSkillIdIndex = skillIndex;
    this.selectedSkillId = this.questionset[ skillIndex ]?.skillID;
    this.currentSelectedQuestion = 0;
    this.calculateSelectedSkillQuestionSubmittedAnswer();
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions[ 0 ]?.questionID;
    if (!this.canProceedWithInterview()) {
      if (this.isFacialTracking) {
        this.showFacialTrackingTerms = true;
        if (!this.facialTrackingTermsContent) {
          this.commonService.getTermsAndConditions('FacialTracking')
            .subscribe((res: any) => {
              if (res?.data?.termsAndConditions) {
                this.facialTrackingTermsContent = res.data.termsAndConditions;
              } else {
                this.facialTrackingTermsContent = '';
              }
              this.processTermsIntoRules();
            }, (error) => {
              this.facialTrackingTermsContent = '';
              this.processTermsIntoRules();
            });
        } else {
          this.processTermsIntoRules();
        }
      }
      return;
    }
    if (!this.interviewStarted) {
      this.interviewStarted = true;
      if (!this.timerStarted) {
        this.startCountdown();
        this.timerStarted = true;
      }
      this.startScreenRecordingIfNeeded();
    }
  }
  startInterviewFromModule() {
    if (!this.canProceedWithInterview()) {
      if (this.isFacialTracking) {
        this.showFacialTrackingTerms = true;
        if (!this.facialTrackingTermsContent) {
          this.commonService.getTermsAndConditions('FacialTracking')
            .subscribe((res: any) => {
              if (res?.data?.termsAndConditions) {
                this.facialTrackingTermsContent = res.data.termsAndConditions;
              } else {
                this.facialTrackingTermsContent = '';
              }
              this.processTermsIntoRules();
            }, (error) => {
              this.facialTrackingTermsContent = '';
              this.processTermsIntoRules();
            });
        } else {
          this.processTermsIntoRules();
        }
      }
      return;
    }
    this.interviewStarted = true;
    this.showQuestionModuleTooltip = true;
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions[ 0 ]?.questionID;
    this.submitAnswer();
    if (!this.timerStarted) {
      this.startCountdown();
      this.timerStarted = true;
    }
    this.startScreenRecordingIfNeeded();
  }
  getAnsweredCount(skillData: any): number {
    if (!skillData?.questions) return 0;
    return skillData.questions.filter((question: any) => question.answer !== null && question.answer !== undefined).length;
  }
  getPaginationDotClass(questionIndex: number): string {
    const question = this.getSelectedSkillQuestion()?.questions[ questionIndex ];
    if (questionIndex === this.currentSelectedQuestion) {
      return 'current';
    } else if (question?.submissionStatus === 'submitted-answered' || (question?.answer && question?.submissionStatus !== 'submitted-null')) {
      return 'attempted';
    } else if (question?.submissionStatus === 'submitted-null') {
      return 'unanswered';
    } else {
      return 'not-attempted';
    }
  }
  getSmartPaginationDots(): any[] {
    const questions = this.getSelectedSkillQuestion()?.questions || [];
    const totalQuestions = questions.length;
    if (totalQuestions <= 30) {
      return questions.map((_: any, index: number) => ({
        index,
        type: 'number',
        value: index + 1
      }));
    }
    const dots: any[] = [];
    dots.push({
      index: 0,
      type: 'number',
      value: 1
    });
    const start = Math.max(1, this.currentSelectedQuestion - 2);
    const end = Math.min(totalQuestions - 2, this.currentSelectedQuestion + 2);
    if (start > 1) {
      dots.push({
        type: 'ellipsis',
        value: '...'
      });
    }
    for (let i = start; i <= end; i++) {
      dots.push({
        index: i,
        type: 'number',
        value: i + 1
      });
    }
    if (end < totalQuestions - 2) {
      dots.push({
        type: 'ellipsis',
        value: '...'
      });
    }
    if (totalQuestions > 1) {
      dots.push({
        index: totalQuestions - 1,
        type: 'number',
        value: totalQuestions
      });
    }
    return dots;
  }
  getAnswerOptions(question: any): Array<{ id: any; text: string; type: string }> {
    const options: Array<{ id: any; text: string; type: string }> = [];
    if (question.answerAText && question.answerAText.trim() !== '') {
      options.push({
        id: question.answerAID,
        text: question.answerAText,
        type: 'A'
      });
    }
    if (question.answerBText && question.answerBText.trim() !== '') {
      options.push({
        id: question.answerBID,
        text: question.answerBText,
        type: 'B'
      });
    }
    if (question.answerCText && question.answerCText.trim() !== '') {
      options.push({
        id: question.answerCID,
        text: question.answerCText,
        type: 'C'
      });
    }
    if (question.answerDText && question.answerDText.trim() !== '') {
      options.push({
        id: question.answerDID,
        text: question.answerDText,
        type: 'D'
      });
    }
    return options;
  }
  getCurrentQuestion(): any {
    const questions = this.getSelectedSkillQuestion()?.questions;
    if (questions && this.currentSelectedQuestion >= 0 && this.currentSelectedQuestion < questions.length) {
      return questions[ this.currentSelectedQuestion ];
    }
    return null;
  }
  goToQuestion(questionIndex: number) {
    if (questionIndex >= 0 && questionIndex < this.getSelectedSkillQuestion()?.questions?.length) {
      this.currentSelectedQuestion = questionIndex;
      this.currentQuestionID = this.getSelectedSkillQuestion()?.questions[ questionIndex ]?.questionID;
      this.cdr.detectChanges();
      this.ngZone.run(() => {
        this.cdr.detectChanges();
      });
      setTimeout(() => {
        this.cdr.detectChanges();
      }, 100);
      this.checkAllAnswerSubmitted();
      this.calculateSelectedSkillQuestionSubmittedAnswer();
    }
  }
  isAllQuestionsAnswered(): boolean {
    if (!this.questionset) return false;
    for (let skill of this.questionset) {
      if (!skill.questions) continue;
      for (let question of skill.questions) {
        if (!question.answer) {
          return false;
        }
      }
    }
    return true;
  }
  submitAnswer() {
    let answer: any = this.getSelectedSkillQuestion()?.questions.find((e: any) => e?.questionID == this.currentQuestionID)
    if (!answer?.questionID) return
    if (this.apiresponse?.data?.tokenUsedCount > 0 && answer?.isViewed) return;
    let payload: any = {
      botInterviewQuestionID: answer?.botInterviewQuestionID,
      answerID: answer?.answer || null,
      token: this.token
    }
    this.commonService.submitanswer(payload).subscribe({
      next: (res: any) => {
        let ind: any = this.getSelectedSkillQuestion()?.questions.findIndex((e: any) => e?.questionID == this.currentQuestionID)
        const selectedSkillQuestion = this.getSelectedSkillQuestion();
        if (selectedSkillQuestion?.questions && ind >= 0 && ind < selectedSkillQuestion.questions.length) {
          if (payload.answerID === null) {
            selectedSkillQuestion.questions[ ind ].submissionStatus = 'submitted-null';
          } else {
            selectedSkillQuestion.questions[ ind ].submissionStatus = 'submitted-answered';
          }
          this.cdr.detectChanges();
        }
      }, error: (err: any) => {
        if (isPlatformBrowser(this.platformId)) {
          if (isPlatformBrowser(this.platformId)) {
            if (err.status == 401) {
              this.loadingService.hideLoading()
              if (isPlatformBrowser(this.platformId)) {
                window.location.href = '/home';
              } else {
                this.rotuer.navigate([ '/home' ]);
              }
              if (!this.isExpiredToastDisplayed) {
                setTimeout(() => {
                  this.toastService.add({
                    summary: 'Error',
                    severity: 'error',
                    detail: 'Token has expired'
                  });
                  this.isExpiredToastDisplayed = true
                })
              }
            } else {
              this.toastService.add({
                severity: 'error',
                summary: 'Error: Bot Interview',
                detail: this.userService.getErrorMassage()
              });
            }
          }
        }
      }
    })
  }
  submitBotInterview() {
    try {
      if (this.botViolationTrackingService?.isSessionActive()) {
        this.botViolationTrackingService.flushPendingViolations(true);
      }
      
      this.submitAnswer();
      this.commonService.submitbotinterview(this.token).subscribe({
        next: (res: any) => {
          if (res.success) {
            if (!this.timerExpired) {
              this.interviewCompleted = true;
              this.selectedSkillId = null;
              this.currentSelectedQuestion = 0;
            }
          } else {
            this.selectedSkillId = null;
            this.currentSelectedQuestion = 0;
            this.forceCleanupAndNavigateHome();
          }
        },
        error: (err: any) => {
          if (isPlatformBrowser(this.platformId)) {
            if (err.status == 401) {
              this.loadingService.hideLoading();
              this.stopCamera();
              this.stopRecording().catch(error => {
              });
              if (isPlatformBrowser(this.platformId)) {
                window.location.href = '/home';
              } else {
                this.rotuer.navigate([ '/home' ]);
              }
              if (!this.isExpiredToastDisplayed) {
                setTimeout(() => {
                  this.toastService.add({
                    summary: 'Error',
                    severity: 'error',
                    detail: 'Token has expired'
                  });
                  this.isExpiredToastDisplayed = true;
                });
              }
            } else {
              this.forceCleanupAndNavigateHome();
            }
          }
        }
      });
    } catch (error) {
      this.forceCleanupAndNavigateHome();
    }
  }
  async onInterviewCompleted() {
    // Flush pending violations before completing interview
    if (this.botViolationTrackingService?.isSessionActive()) {
      this.botViolationTrackingService.flushPendingViolations(true);
    }
    
    this.interviewCompleted = false;
    this.timerStarted = false;
    this.interviewStarted = false;
    this.preventFullscreenExit = false;
    await this.exitFullscreen();
    if (this.isFacialTracking) {
      try {
        this.stopProctoringSystem();
      } catch (error) {
      }
    }
    try {
      await Promise.race([
        this.stopRecording(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Saving recording timeout')), 120000))
      ]);
    } catch (e) {
      try { console.warn('Stop recording before navigate', e); } catch (_) {}
    }
    this.loadingService?.hideLoading?.();
    this.forceCleanupAndNavigateHome();
  }
  stopCamera() {
    if (this.cameraStream) {
      this.cameraStream.getTracks().forEach(track => track.stop());
      this.videoElement.nativeElement.srcObject = null;
      this.cameraStream = null;
      this.isCameraOn = false;
    }
  }
  private forceCleanupAndNavigateHome(): void {
    try {
      if (this.screenStream) {
        this.screenStream.getTracks().forEach(track => track.stop());
        this.screenStream = null;
      }
      if (this.cameraStream) {
        this.cameraStream.getTracks().forEach(track => track.stop());
        this.cameraStream = null;
      }
      if (this.videoElement?.nativeElement) {
        this.videoElement.nativeElement.srcObject = null;
      }
      this.isRecording = false;
      this.isScreenSharingActive = false;
      this.isCameraOn = false;
      if (this.showInterviewModal) {
        this.closeInterviewModal(true);
      }
      if (isPlatformBrowser(this.platformId)) {
        window.location.href = '/home';
      } else {
        this.rotuer.navigateByUrl('/home');
      }
    } catch (error) {
      if (isPlatformBrowser(this.platformId)) {
        window.location.href = '/home';
      } else {
        this.rotuer.navigateByUrl('/home');
      }
    }
  }
  async onTimeExpired() {
    this.timerExpired = false;
    this.timerStarted = false;
    this.interviewStarted = false;
    this.preventFullscreenExit = false;
    this.isSubmittingInterview = true;
    this.cdr.detectChanges();
    await this.exitFullscreen();
    if (this.isFacialTracking) {
      try {
        this.stopProctoringSystem();
      } catch (error) {
      }
    }
    await this.submitInterviewAndStopRecording();
  }
  onTrackingViolation(violation: any): void {
    if (violation && (violation.type || violation.violationType)) {
      const violationType = (violation.type || violation.violationType).toUpperCase();
      switch (violationType) {
        case 'FACE_NOT_VISIBLE':
        case 'NO_FACE':
          this.warningMessage = 'Warning! Your face is not visible. Please ensure your face is clearly visible in the camera.';
          break;
        case 'MULTIPLE_FACES':
          this.warningMessage = 'Warning! Multiple faces detected. Please ensure only you are visible in the camera.';
          break;
        case 'LOOKING_AWAY':
        case 'LOOKING_LEFT':
        case 'LOOKING_RIGHT':
        case 'LOOKING_UP':
        case 'LOOKING_DOWN':
          this.warningMessage = 'Warning! Please look at the screen during the assessment.';
          break;
        case 'EYE_TRACKING':
          this.warningMessage = 'Warning! Eye tracking violation detected. Please focus on the screen.';
          break;
        case 'VOICE_DETECTED':
          this.warningMessage = 'Warning! Voice detected. Please remain silent during the exam.';
          break;
        case 'MULTIPLE_VOICE_DETECTED':
          this.warningMessage = 'Warning! Multiple voices detected. Only one person should be present.';
          break;
        case 'AUDIO_VIOLATION':
          this.warningMessage = 'Warning! Audio violation detected. Please ensure only your voice is audible.';
          break;
        case 'VOICE_TRACKING':
          this.warningMessage = 'Warning! Voice activity detected. Please remain silent.';
          break;
        case 'TAB_SWITCH':
        case 'TAB_SWITCHING':
          this.warningMessage = 'Warning! Tab switching detected. Please stay on the interview page.';
          break;
        case 'COPY_PASTE':
        case 'COPYING_ATTEMPT':
          this.warningMessage = 'Warning! Copy-paste activity detected. This is not allowed during the interview.';
          break;
        case 'KEYBOARD_ACTIVITY':
        case 'KEYBOARD_TRACKING':
          this.warningMessage = 'Warning! Unusual keyboard activity detected. Please avoid using external keyboards or shortcuts.';
          break;
        case 'SCREENSHOT_ATTEMPT':
          this.warningMessage = 'Warning! Screenshot attempt detected. Screen capture is not allowed.';
          break;
        case 'DEVTOOLS_OPENED':
          this.warningMessage = 'Warning! Developer tools detected. Please close them immediately.';
          break;
        case 'FULLSCREEN_EXIT':
          this.warningMessage = 'Warning! Fullscreen mode exited. Please return to fullscreen.';
          break;
        default:
          if (violation.violationDescription) {
            this.warningMessage = `Warning! ${violation.violationDescription}`;
          } else {
            this.warningMessage = violation.message || 'Warning! Please follow the interview guidelines.';
          }
      }
    } else {
      this.warningMessage = 'Warning! Please follow the interview guidelines.';
    }
    this.triggerWarningBanner(this.warningMessage);
  }
  onTrackingWarning(warning: string): void {
    if (warning && warning.trim()) {
      this.triggerWarningBanner(warning);
    }
  }
  onTrackingStatusChanged(status: any): void {
  }
  private triggerWarningBanner(message: string): void {
    this.warningMessage = message;
    this.showWarningPopup = true;
    if (this.warningAutoHideTimer) {
      clearTimeout(this.warningAutoHideTimer);
    }
    this.warningAutoHideTimer = setTimeout(() => {
      this.showWarningPopup = false;
    }, 5000);
  }
  private startProctoringSystem(): void {
    if (this.trackingIntegration) {
      this.trackingIntegration.initializeProctoringSystem();
    }
  }
  private stopProctoringSystem(): void {
    if (this.trackingIntegration) {
      try {
        this.trackingIntegration.endSession();
      } catch (error) {
      }
    }
  }
  isTimerRunning(): boolean {
    return this.interval !== null && this.interval !== undefined;
  }
  startCountdown() {
    this.timeLeft = this.commonService.convertTimeToSeconds(this.totalMinutes);
    if (this.interval) {
      clearInterval(this.interval);
    }
    this.interval = setInterval(() => {
      if (this.timeLeft > 0) {
        this.timeLeft--;
        this.cdr.detectChanges();
      } else {
        this.triggerTimerEndEvent();
        clearInterval(this.interval);
      }
    }, 1000);
  }
  getFormattedTime(): string {
    const minutes = Math.floor(this.timeLeft / 60);
    const seconds = this.timeLeft % 60;
    return `${this.padZero(minutes)}:${this.padZero(seconds)}`;
  }
  /** Formats time for display; includes hours when duration is 1 hour or more. */
  getFormattedTimeWithHours(): string {
    if (this.timeLeft >= 3600) {
      const hours = Math.floor(this.timeLeft / 3600);
      const minutes = Math.floor((this.timeLeft % 3600) / 60);
      const seconds = this.timeLeft % 60;
      return `${this.padZero(hours)}:${this.padZero(minutes)}:${this.padZero(seconds)}`;
    }
    const minutes = Math.floor(this.timeLeft / 60);
    const seconds = this.timeLeft % 60;
    return `${this.padZero(minutes)}:${this.padZero(seconds)}`;
  }
  padZero(value: number): string {
    return value < 10 ? '0' + value : value.toString();
  }
  triggerTimerEndEvent() {
    this.submittingDueToTimerExpiry = true;
    this.onTimeExpired();
  }
  isLastQuestion(): boolean {
    if (this.lastQuestion?.questionID == this.questionset[ this.selectedSkillIdIndex ]?.questions[ this.currentSelectedQuestion ]?.questionID) {
      return true;
    } else {
      return false
    }
  }
  isAllCurrentSkillQuestionsAnswered(): boolean {
    const currentSkillQuestions = this.getSelectedSkillQuestion()?.questions;
    if (!currentSkillQuestions) return false;
    for (let question of currentSkillQuestions) {
      if (!question.answer) {
        return false;
      }
    }
    return true;
  }
  public checkRecordingStatus(): any {
    const status = {
      isRecording: this.isRecording,
      stream: this.stream ? {
        active: this.stream.active,
        tracks: this.stream.getTracks().map(track => ({
          kind: track.kind,
          readyState: track.readyState,
          enabled: track.enabled
        }))
      } : null,
      mediaRecorder: this.mediaRecorder ? {
        state: this.mediaRecorder.state,
        mimeType: this.mediaRecorder.mimeType,
        audioBitsPerSecond: this.mediaRecorder.audioBitsPerSecond,
        videoBitsPerSecond: this.mediaRecorder.videoBitsPerSecond
      } : null,
      uploadStatus: {
        uploadId: this.uploadId,
        uploadKey: this.uploadKey,
        chunkIndex: this.chunkIndex,
        uploadedParts: this.uploadedParts.length,
        pendingUploads: this.pendingUploads.length,
        bufferChunks: this.bufferChunks.length
      },
      videoElement: this.videoElement ? {
        readyState: this.videoElement.nativeElement.readyState,
        videoWidth: this.videoElement.nativeElement.videoWidth,
        videoHeight: this.videoElement.nativeElement.videoHeight,
        paused: this.videoElement.nativeElement.paused,
        ended: this.videoElement.nativeElement.ended
      } : null
    };
    return status;
  }
  private validateUploadData(): { isValid: boolean; issues: string[] } {
    const issues: string[] = [];
    if (!this.uploadId) {
      issues.push('Missing uploadId');
    } else if (typeof this.uploadId !== 'string' || this.uploadId.trim() === '') {
      issues.push('Invalid uploadId format');
    }
    if (!this.uploadKey) {
      issues.push('Missing uploadKey');
    } else if (typeof this.uploadKey !== 'string' || this.uploadKey.trim() === '') {
      issues.push('Invalid uploadKey format');
    }
    if (!this.uploadedParts || !Array.isArray(this.uploadedParts)) {
      issues.push('uploadedParts is not an array');
    } else if (this.uploadedParts.length === 0) {
      issues.push('No parts available for completion');
    } else {
      this.uploadedParts.forEach((part, index) => {
        if (!part) {
          issues.push(`Part at index ${index} is null/undefined`);
        } else {
          if (typeof part.PartNumber !== 'number' || part.PartNumber <= 0) {
            issues.push(`Part ${index} has invalid PartNumber: ${part.PartNumber}`);
          }
          if (!part.ETag || typeof part.ETag !== 'string' || part.ETag.trim() === '') {
            issues.push(`Part ${index} has invalid ETag: ${part.ETag}`);
          }
        }
      });
    }
    return {
      isValid: issues.length === 0,
      issues
    };
  }
  private async attemptMultipartCompletion(): Promise<boolean> {
    try {
      const validation = this.validateUploadData();
      if (!validation.isValid) {
        console.log('[Recording] attemptMultipartCompletion validation FAILED', { issues: validation.issues });
        return false;
      }
      const validParts = this.uploadedParts.filter(part =>
        part &&
        typeof part.PartNumber === 'number' &&
        part.PartNumber > 0 &&
        part.ETag &&
        typeof part.ETag === 'string' &&
        part.ETag.length > 0
      );
      if (validParts.length === 0) {
        console.log('[Recording] attemptMultipartCompletion no valid parts');
        return false;
      }
      validParts.sort((a, b) => a.PartNumber - b.PartNumber);
      console.log('[Recording] attemptMultipartCompletion trying completion', { partsCount: validParts.length, partNumbers: validParts.map(p => p.PartNumber) });
      const success = await this.tryDifferentPayloadFormats(validParts);
      if (success) {
        console.log('[Recording] attemptMultipartCompletion OK');
        return true;
      } else {
        console.log('[Recording] attemptMultipartCompletion tryDifferentPayloadFormats returned false');
        return false;
      }
    } catch (completeError) {
      console.log('[Recording] attemptMultipartCompletion threw', { error: String(completeError) });
      return false;
    }
  }
  private async tryDifferentPayloadFormats(validParts: any[]): Promise<boolean> {
    const payloadFormats = [
      {
        name: 'Standard format',
        payload: {
          uploadId: this.uploadId,
          key: this.uploadKey,
          parts: validParts
        }
      },
      {
        name: 'With interviewScheduleID',
        payload: {
          uploadId: this.uploadId,
          key: this.uploadKey,
          parts: validParts,
          interviewScheduleID: this.interviewScheduleID
        }
      },
      {
        name: 'With token',
        payload: {
          uploadId: this.uploadId,
          key: this.uploadKey,
          parts: validParts,
          token: this.token
        }
      },
      {
        name: 'Alternative parts format (partNumber, eTag)',
        payload: {
          uploadId: this.uploadId,
          key: this.uploadKey,
          parts: validParts.map(part => ({
            partNumber: part.PartNumber,
            eTag: part.ETag
          }))
        }
      },
      {
        name: 'Alternative parts format (PartNumber, ETag)',
        payload: {
          uploadId: this.uploadId,
          key: this.uploadKey,
          parts: validParts.map(part => ({
            PartNumber: part.PartNumber,
            ETag: part.ETag
          }))
        }
      }
    ];
    for (const format of payloadFormats) {
      try {
        console.log('[Recording] calling complete API', { format: format.name, uploadId: format.payload.uploadId?.substring(0, 12), partsCount: format.payload.parts?.length });
        const completionPromise = firstValueFrom(this.commonService
          .completeMultipartUpload(format.payload.uploadId, format.payload.key, format.payload.parts));
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Completion timeout')), 30000)
        );
        const completeRes = await Promise.race([ completionPromise, timeoutPromise ]);
        console.log('[Recording] tryDifferentPayloadFormats success', { format: format.name });
        return true;
      } catch (error) {
        console.log('[Recording] tryDifferentPayloadFormats format failed', { format: format.name, error: String(error), status: (error as any)?.status });
        if (error && typeof error === 'object') {
          const errorObj = error as any;
          if (errorObj.status !== 400) {
          }
        }
      }
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    console.log('[Recording] tryDifferentPayloadFormats all formats failed');
    return false;
  }
  public diagnoseRecordingIssues(): string[] {
    const issues: string[] = [];
    if (!this.stream) {
      issues.push('❌ No media stream available');
    } else if (!this.stream.active) {
      issues.push('❌ Media stream is not active');
    } else {
      const tracks = this.stream.getTracks();
      if (tracks.length === 0) {
        issues.push('❌ No tracks in media stream');
      } else {
        tracks.forEach((track, index) => {
          if (track.readyState !== 'live') {
            issues.push(`❌ Track ${index} (${track.kind}) is not live: ${track.readyState}`);
          }
          if (!track.enabled) {
            issues.push(`❌ Track ${index} (${track.kind}) is disabled`);
          }
        });
      }
    }
    if (!this.mediaRecorder) {
      issues.push('❌ MediaRecorder not initialized');
    } else if (this.mediaRecorder.state === 'inactive') {
      issues.push('❌ MediaRecorder is inactive');
    } else if (this.mediaRecorder.state === 'recording' && !this.isRecording) {
      issues.push('❌ MediaRecorder is recording but isRecording flag is false');
    }
    if (!this.videoElement) {
      issues.push('❌ Video element not available');
    } else {
      const video = this.videoElement.nativeElement;
      if (video.readyState < 2) {
        issues.push('❌ Video element not ready (readyState < 2)');
      }
      if (video.videoWidth === 0 || video.videoHeight === 0) {
        issues.push('❌ Video dimensions are 0x0');
      }
    }
    if (this.isRecording && !this.uploadId) {
      issues.push('❌ Recording but no upload ID available');
    }
    if (issues.length === 0) {
      issues.push('✅ No obvious issues detected');
    }
    return issues;
  }
  public async forceRestartRecording(): Promise<void> {
    try {
      if (this.isRecording) {
        await this.stopRecording();
      }
      await new Promise(resolve => setTimeout(resolve, 1000));
      await this.startRecording();
    } catch (error) {
      this.toastService.add({
        severity: 'error',
        summary: 'Recording Error',
        detail: 'Failed to restart recording: ' + (error as Error).message
      });
    }
  }
  public updateFacialTracking(enabled: boolean): void {
    this.isFacialTracking = enabled;
    if (this.trackingIntegration) {
      this.trackingIntegration.updateFacialTracking(enabled);
    }
  }
  public toggleVideoConversion(enabled: boolean): void {
    this.enableVideoConversion = enabled;
  }
  public disableVideoConversionTemporarily(): void {
    this.enableVideoConversion = false;
    this.toastService.add({
      severity: 'warn',
      summary: 'Video Conversion Disabled',
      detail: 'Video conversion has been temporarily disabled due to issues. Uploading original WebM format.'
    });
  }
  public async testUploadProcess(): Promise<void> {
    try {
      const testBlob = new Blob([ 'test data' ], { type: 'video/webm' });
      await this.uploadChunkToS3(testBlob, 999);
      this.toastService.add({
        severity: 'success',
        summary: 'Upload Test',
        detail: 'Upload process test completed successfully'
      });
    } catch (error) {
      console.error('Upload test failed:', error);
    }
  }
  public getUploadStatus(): any {
    return {
      isRecording: this.isRecording,
      bufferChunks: this.bufferChunks.length,
      uploadedParts: this.uploadedParts.length,
      pendingUploads: this.pendingUploads.length,
      chunkIndex: this.chunkIndex,
      uploadId: this.uploadId,
      uploadKey: this.uploadKey,
      enableVideoConversion: this.enableVideoConversion,
      ffmpegReady: this.videoConversionService.isReadyForConversion()
    };
  }
  public async forceCompleteUploads(): Promise<void> {
    try {
      const success = await this.ensureAllChunksUploadedAndComplete();
      if (success) {
        console.log('All uploads completed successfully');
      } else {
        console.error('Failed to complete uploads');
      }
    } catch (error) {
      console.error('Failed to complete uploads:', error);
    }
  }
  public async retrySubmitProcess(): Promise<void> {
    try {
      await this.submitInterviewAndStopRecording();
    } catch (error) {
      console.error('Failed to retry submission process:', error);
    }
  }
  public async testMultipartCompletionAPI(): Promise<boolean> {
    try {
      const testPayload = {
        uploadId: 'test-upload-id',
        key: 'test-key',
        parts: [ { PartNumber: 1, ETag: 'test-etag' } ]
      };
      const response = await firstValueFrom(this.commonService
        .completeMultipartUpload(testPayload.uploadId, testPayload.key, testPayload.parts));
      return true;
    } catch (error) {
      if (error && typeof error === 'object') {
        const errorObj = error as any;
        if (errorObj.status === 400) {
          return true;
        } else if (errorObj.status === 401 || errorObj.status === 403) {
          return false;
        } else if (errorObj.status >= 500) {
          return false;
        }
      }
      return false;
    }
  }
  public async testPayloadFormats(): Promise<void> {
    const testFormats = [
      {
        name: 'Standard format',
        payload: {
          uploadId: 'test-upload-id',
          key: 'test-key',
          parts: [ { PartNumber: 1, ETag: 'test-etag' } ]
        }
      },
      {
        name: 'With interviewScheduleID',
        payload: {
          uploadId: 'test-upload-id',
          key: 'test-key',
          parts: [ { PartNumber: 1, ETag: 'test-etag' } ],
          interviewScheduleID: this.interviewScheduleID
        }
      },
      {
        name: 'With token',
        payload: {
          uploadId: 'test-upload-id',
          key: 'test-key',
          parts: [ { PartNumber: 1, ETag: 'test-etag' } ],
          token: this.token
        }
      },
      {
        name: 'Minimal parts format',
        payload: {
          uploadId: 'test-upload-id',
          key: 'test-key',
          parts: [ { PartNumber: 1, ETag: 'test-etag' } ]
        }
      }
    ];
    for (const format of testFormats) {
      try {
        await firstValueFrom(this.commonService
          .completeMultipartUpload(format.payload.uploadId, format.payload.key, format.payload.parts));
      } catch (error) {
        if (error && typeof error === 'object') {
          const errorObj = error as any;
        }
      }
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  public getUploadStateInfo(): any {
    return {
      uploadId: this.uploadId,
      uploadKey: this.uploadKey,
      chunkIndex: this.chunkIndex,
      uploadedParts: this.uploadedParts,
      pendingUploads: this.pendingUploads.length,
      bufferChunks: this.bufferChunks.length,
      isRecording: this.isRecording,
      hasStream: !!this.stream,
      hasMediaRecorder: !!this.mediaRecorder,
      mediaRecorderState: this.mediaRecorder?.state || 'none',
      interviewScheduleID: this.interviewScheduleID,
      token: this.token ? 'present' : 'missing'
    };
  }
  checkComponentStatus() {
    if (this.getSelectedSkillQuestion()?.questions) {
      this.getSelectedSkillQuestion().questions.forEach((q: any, index: number) => {
      });
    }
    const currentQuestion = this.getCurrentQuestion();
    if (currentQuestion) {
      const options = this.getAnswerOptions(currentQuestion);
    }
  }
  checkForOverlappingElements() {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    const answerOptions = document.querySelectorAll('.choiceTab');
    answerOptions.forEach((option, index) => {
      const rect = option.getBoundingClientRect();
      const elementsAtPoint = document.elementsFromPoint(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2
      );
    });
  }
  async enterFullscreen(): Promise<void> {
    try {
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }
      const element = this.document.documentElement;
      if (element.requestFullscreen) {
        await element.requestFullscreen();
      } else if ((element as any).webkitRequestFullscreen) {
        await (element as any).webkitRequestFullscreen();
      } else if ((element as any).mozRequestFullScreen) {
        await (element as any).mozRequestFullScreen();
      } else if ((element as any).msRequestFullscreen) {
        await (element as any).msRequestFullscreen();
      }
      this.isFullscreen = true;
    } catch (error) {
      if (error instanceof Error && error.message.includes('user gesture')) {
        this.toastService.add({
          severity: 'info',
          summary: 'Fullscreen Required',
          detail: 'Please click anywhere on the page to enter fullscreen mode for the interview.',
          life: 5000
        });
        this.setupFullscreenClickHandler();
      } else {
        this.toastService.add({
          severity: 'warn',
          summary: 'Fullscreen Warning',
          detail: 'Could not enter fullscreen mode. Please press F11 manually.'
        });
      }
    }
  }
  async requestFullscreenWithUserPrompt(): Promise<void> {
    try {
      this.toastService.add({
        severity: 'info',
        summary: 'Entering Fullscreen',
        detail: 'The interview will start in fullscreen mode. You cannot exit fullscreen during the interview.',
        life: 4000
      });
      await this.enterFullscreen();
    } catch (error) {
      this.toastService.add({
        severity: 'info',
        summary: 'Fullscreen Required',
        detail: 'Please click anywhere on the page to enter fullscreen mode for the interview.',
        life: 5000
      });
      this.setupFullscreenClickHandler();
    }
  }
  private setupFullscreenClickHandler(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    const handleClick = async (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
      this.document.removeEventListener('click', handleClick);
      this.document.removeEventListener('touchstart', handleClick);
      try {
        await this.enterFullscreen();
      } catch (error) {
        this.toastService.add({
          severity: 'warn',
          summary: 'Fullscreen Notice',
          detail: 'Please press F11 to enter fullscreen mode for the best interview experience.'
        });
      }
    };
    this.document.addEventListener('click', handleClick, { once: true });
    this.document.addEventListener('touchstart', handleClick, { once: true });
    const handleKeyPress = async (event: KeyboardEvent) => {
      this.document.removeEventListener('keydown', handleKeyPress);
      try {
        await this.enterFullscreen();
      } catch (error) {
        this.toastService.add({
          severity: 'warn',
          summary: 'Fullscreen Notice',
          detail: 'Please press F11 to enter fullscreen mode for the best interview experience.'
        });
      }
    };
    this.document.addEventListener('keydown', handleKeyPress, { once: true });
  }
  async exitFullscreen(): Promise<void> {
    try {
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }
      if (this.document.fullscreenElement) {
        if (this.document.exitFullscreen) {
          await this.document.exitFullscreen();
        } else if ((this.document as any).webkitExitFullscreen) {
          await (this.document as any).webkitExitFullscreen();
        } else if ((this.document as any).mozCancelFullScreen) {
          await (this.document as any).mozCancelFullScreen();
        } else if ((this.document as any).msExitFullscreen) {
          await (this.document as any).msExitFullscreen();
        }
      }
      this.isFullscreen = false;
    } catch (error) {
    }
  }
  isInFullscreen(): boolean {
    if (!isPlatformBrowser(this.platformId)) {
      return false;
    }
    return !!(
      this.document.fullscreenElement ||
      (this.document as any).webkitFullscreenElement ||
      (this.document as any).mozFullScreenElement ||
      (this.document as any).msFullscreenElement
    );
  }
  async toggleFullscreen(): Promise<void> {
    if (this.isInFullscreen()) {
      await this.exitFullscreen();
    } else {
      await this.enterFullscreen();
    }
  }
  async requestFullscreenWithUserInteraction(): Promise<void> {
    try {
      this.toastService.add({
        severity: 'info',
        summary: 'Entering Fullscreen',
        detail: 'The interview will start in fullscreen mode. You cannot exit fullscreen during the interview.',
        life: 4000
      });
      await new Promise(resolve => setTimeout(resolve, 1000));
      await this.enterFullscreen();
    } catch (error) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Fullscreen Notice',
        detail: 'Please press F11 to enter fullscreen mode for the best interview experience.'
      });
    }
  }
  enterFullscreenImmediately(): void {
    try {
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }
      const element = this.document.documentElement;
      this.toastService.add({
        severity: 'info',
        summary: 'Entering Fullscreen',
        detail: 'The interview will start in fullscreen mode. You cannot exit fullscreen during the interview.',
        life: 4000
      });
      if (element.requestFullscreen) {
        element.requestFullscreen().then(() => {
          this.isFullscreen = true;
        }).catch((error: any) => {
          if (error.message && error.message.includes('user gesture')) {
            this.toastService.add({
              severity: 'info',
              summary: 'Fullscreen Required',
              detail: 'Please click anywhere on the page to enter fullscreen mode for the interview.',
              life: 5000
            });
            this.setupFullscreenClickHandler();
          } else {
            this.toastService.add({
              severity: 'warn',
              summary: 'Fullscreen Notice',
              detail: 'Please press F11 to enter fullscreen mode for the best interview experience.'
            });
          }
        });
      } else if ((element as any).webkitRequestFullscreen) {
        (element as any).webkitRequestFullscreen().then(() => {
          this.isFullscreen = true;
        }).catch((error: any) => {
          if (error.message && error.message.includes('user gesture')) {
            this.toastService.add({
              severity: 'info',
              summary: 'Fullscreen Required',
              detail: 'Please click anywhere on the page to enter fullscreen mode for the interview.',
              life: 5000
            });
            this.setupFullscreenClickHandler();
          } else {
            this.toastService.add({
              severity: 'warn',
              summary: 'Fullscreen Notice',
              detail: 'Please press F11 to enter fullscreen mode for the best interview experience.'
            });
          }
        });
      } else if ((element as any).mozRequestFullScreen) {
        (element as any).mozRequestFullScreen().then(() => {
          this.isFullscreen = true;
        }).catch((error: any) => {
          if (error.message && error.message.includes('user gesture')) {
            this.toastService.add({
              severity: 'info',
              summary: 'Fullscreen Required',
              detail: 'Please click anywhere on the page to enter fullscreen mode for the interview.',
              life: 5000
            });
            this.setupFullscreenClickHandler();
          } else {
            this.toastService.add({
              severity: 'warn',
              summary: 'Fullscreen Notice',
              detail: 'Please press F11 to enter fullscreen mode for the best interview experience.'
            });
          }
        });
      } else if ((element as any).msRequestFullscreen) {
        (element as any).msRequestFullscreen().then(() => {
          this.isFullscreen = true;
        }).catch((error: any) => {
          if (error.message && error.message.includes('user gesture')) {
            this.toastService.add({
              severity: 'info',
              summary: 'Fullscreen Required',
              detail: 'Please click anywhere on the page to enter fullscreen mode for the interview.',
              life: 5000
            });
            this.setupFullscreenClickHandler();
          } else {
            this.toastService.add({
              severity: 'warn',
              summary: 'Fullscreen Notice',
              detail: 'Please press F11 to enter fullscreen mode for the best interview experience.'
            });
          }
        });
      }
    } catch (error) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Fullscreen Notice',
        detail: 'Please press F11 to enter fullscreen mode for the best interview experience.'
      });
    }
  }
  private async initializeMediaPipeViaService(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    try {
      await this.mediaPipeService.initialize({
        maxNumFaces: EYETRACKING_CONFIG.FACE_DETECTION.MAX_FACES,
        refineLandmarks: MEDIAPIPE_CONFIG.DETECTION.REFINE_LANDMARKS,
        minDetectionConfidence: MEDIAPIPE_CONFIG.BOT_INTERVIEW.MIN_DETECTION_CONFIDENCE,
        minTrackingConfidence: MEDIAPIPE_CONFIG.BOT_INTERVIEW.MIN_TRACKING_CONFIDENCE
      });
      this.faceMesh = this.mediaPipeService.getInstance();
      this.mediaPipeLoaded = !!this.faceMesh;
      if (this.mediaPipeLoaded) {
        console.log('MediaPipe initialized successfully via service');
      }
    } catch (error) {
      console.error('MediaPipe initialization failed:', error);
      this.mediaPipeLoaded = false;
      setTimeout(() => {
        console.log('Retrying MediaPipe initialization...');
        this.initializeMediaPipeViaService();
      }, 3000);
    }
  }
  public getPreloadedMediaPipe(): any {
    return this.mediaPipeService.getInstance();
  }
  public isMediaPipePreloaded(): boolean {
    return this.mediaPipeService.isInitialized();
  }
  closeInterviewModal(skipNavigateHome?: boolean) {
    this.showInterviewModal = false;
    this.interviewCompleted = false;
    this.timerStarted = false;
    this.interviewStarted = false;
    this.preventFullscreenExit = false;
    this.showFullscreenWarning = false;
    if (isPlatformBrowser(this.platformId)) {
      this.document.body.style.userSelect = 'auto';
      this.document.body.style.webkitUserSelect = 'auto';
      (this.document.body.style as any).MozUserSelect = 'auto';
      (this.document.body.style as any).msUserSelect = 'auto';
      this.document.body.oncontextmenu = null;
    }
    this.exitFullscreen();
    if (this.isFacialTracking) {
      try {
        this.stopProctoringSystem();
      } catch (error) {
      }
    }
    this.stopRecording().catch(error => {
    });
    this.loadingService?.hideLoading?.();
    if (!skipNavigateHome) {
      this.forceCleanupAndNavigateHome();
    }
  }
  confirmFullscreenExitAndSubmit(): void {
    this.showFullscreenWarning = false;
    this.isSubmittingInterview = true;
    this.cdr.detectChanges();
    this.submitInterviewAndStopRecording();
  }
  returnToFullscreen() {
    this.showFullscreenWarning = false;
    this.enterFullscreen().catch((error) => {
    });
  }
  closeScreenPermissionModal() {
    if (this.interviewStarted && !this.interviewCompleted && !this.isScreenSharingActive) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Screen Sharing Required',
        detail: 'You must restart screen sharing to continue the interview. Please click "Try Again".',
        life: 5000
      });
      return;
    }
    this.showScreenPermissionModal = false;
    this.screenPermissionMessage = '';
    this.showScreenShareStoppedWarning = false;
  }
  onScreenShareStoppedWarningConfirm(): void {
    this.showScreenShareStoppedWarning = false;
    this.screenPermissionMessage = 'Screen sharing was stopped. Please click "Try Again" to share your screen again and continue the interview.';
    this.showScreenPermissionModal = true;
    this.cdr.detectChanges();
  }
  retryScreenSharing() {
    this.closeScreenPermissionModal();
    if (this.interviewStarted && !this.interviewCompleted) {
      this.startRecording();
    } else {
      this.startScreenRecordingIfNeeded();
    }
  }
  getAvatarColor(name: string): string {
    const colors = [ '#F59E42', '#4F8A8B', '#A28089', '#6A89CC', '#F6C90E', '#FF6F61', '#6B4226', '#22BD52' ];
    let hash = 0;
    const str = name || '';
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[ Math.abs(hash) % colors.length ];
  }
  public setCompanyLogo() {
    const queryParams = this.route.snapshot.queryParams;
    const apiData = this.apiresponse?.data;
    const companyID = queryParams[ 'companyID' ] || apiData?.companyID;
    const companyName = queryParams[ 'companyName' ] || apiData?.companyName || '';
    const companyLogoPath = queryParams[ 'companyLogoPath' ] || apiData?.companyLogoPath;
    const nameParts = companyName.trim().split(' ');
    if (nameParts.length >= 2) {
      this.companyInitials = (nameParts[ 0 ].charAt(0) + nameParts[ 1 ].charAt(0)).toUpperCase();
    } else if (nameParts.length === 1 && nameParts[ 0 ]) {
      this.companyInitials = nameParts[ 0 ].charAt(0).toUpperCase();
    } else {
      this.companyInitials = '';
    }
    this.companyAvatarColor = this.getAvatarColor(companyName);
    this.showCompanyInitials = true;
    this.validCompanyLogo = false;
    if (companyID && companyLogoPath) {
      this.commonService.getFiles(companyLogoPath).subscribe({
        next: (res: Blob) => {
          const url = URL.createObjectURL(res);
          const img = new Image();
          img.src = url;
          img.onload = () => {
            this.companyLogoUrl = url;
            this.validCompanyLogo = true;
            this.showCompanyInitials = false;
          };
          img.onerror = () => {
            this.showCompanyInitials = true;
            this.validCompanyLogo = false;
            URL.revokeObjectURL(url);
          };
        },
        error: (err) => {
          this.showCompanyInitials = true;
          this.validCompanyLogo = false;
        }
      });
    }
  }
}