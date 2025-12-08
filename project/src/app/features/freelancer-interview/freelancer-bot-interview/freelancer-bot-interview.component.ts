import { Component, OnInit, OnDestroy, ViewChild, ElementRef, ChangeDetectorRef, NgZone, PLATFORM_ID, Inject, HostListener } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { FreelancerInterviewService } from '../../superadmin/services/freelancer-interview.service';
import { CommonService } from '../../../shared/services/common.service';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { ScreenRecorderService } from '../../../shared/services/screen-recording.service';
import { VideoConversionService } from '../../../shared/services/video-conversion.service';
import { MediaPipeService } from '../../../shared/services/mediapipe.service';
import { MEDIAPIPE_CONFIG } from '../../../core/config/mediapipe.config';
import { EYETRACKING_CONFIG } from '../../../core/config/eyetracking.config';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'hb-freelancer-bot-interview',
  templateUrl: './freelancer-bot-interview.component.html',
  styleUrls: ['./freelancer-bot-interview.component.scss']
})
export class FreelancerBotInterviewComponent implements OnInit, OnDestroy {
  @ViewChild('trackingIntegration') trackingIntegration: any;
  @ViewChild("videoElement") public videoElement!: ElementRef;
  
  // Core interview data (matches candidate flow)
  token: string = '';
  apiresponse: any = null;
  questionset: any[] = [];
  loading: boolean = false;  // Start false to prevent loading spinner during SSR
  error: string = '';
  
  // Interview state (matches candidate)
  interviewStarted: boolean = false;
  interviewCompleted: boolean = false;
  viewTermAndConditions: boolean = false;  // Start false for SSR
  TandCChecked: boolean = false;
  termsContent: string = '';
  
  // Skill/Question selection (matches candidate)
  skillsSelected: boolean = false;
  selectedSkillId: any = null;
  selectedSkillIdIndex: number = 0;
  currentSelectedQuestion: number = 0;
  currentQuestionID!: number;
  
  // Timer (matches candidate - overall timer for all questions)
  totalMinutes: number = 30;
  timeLeft!: number;
  interval: any;
  timerExpired: boolean = false;
  timerStarted: boolean = false;
  
  // Permissions
  cameraPermissionGranted: boolean = false;
  showPermissionModal: boolean = false;
  isFacialTracking: boolean = true; // TRUE BY DEFAULT for freelancer
  
  // MediaPipe preloading properties (matches candidate)
  private mediaPipeLoaded = false;
  private faceMesh: any;
  private stream: MediaStream | null = null;
  private cameraStream: MediaStream | null = null;
  private screenStream: MediaStream | null = null;
  private isScreenSharingActive: boolean = false;
  private recordingStartTime: number = 0;
  isCameraOn: boolean = false;
  
  // Recording properties (matches candidate)
  private mediaRecorder: MediaRecorder | null = null;
  private bufferChunks: Blob[] = [];
  isRecording: boolean = false;
  recordingStooppedByUser: boolean = false;
  enableVideoConversion: boolean = true;
  private uploadId: string = '';
  private uploadKey: string = '';
  private chunkIndex: number = 1;
  private uploadedParts: Array<{ PartNumber: number; ETag: string }> = [];
  private pendingUploads: Promise<void>[] = [];
  private uploadCompleted: boolean = false;
  private readonly MIN_VIDEO_SIZE_FOR_UPLOAD = 7 * 1024 * 1024; // 7MB
  private readonly MIN_RECORDING_TIME_SECONDS = 30;
  
  // Fullscreen properties (matches candidate)
  private isFullscreen: boolean = false;
  private preventFullscreenExit: boolean = false;
  isInFullscreenMode: boolean = false;
  
  // Tracking data
  interviewScheduleID: number = 0;
  candidateId: string = '';
  sessionId: string = '';
  
  // Progress tracking
  selectedSkillsetQuestionAnsweredCount: number = 0;
  showSubmitConfirmation: boolean = false;
  isLoadingQuestions: boolean = false;
  
  // Warning popup (matches candidate)
  showWarningPopup: boolean = false;
  warningMessage: string = 'Warning! Unusual activity detected. Please avoid switching tabs or pasting content.';
  private warningAutoHideTimer: any;
  
  // Images (matches candidate)
  images = {
    logo: `/assets/app-images/logo.png`,
    white_logo: `/assets/app-images/logo-white.png`,
    hiperbrains_logo: `/assets/images-v2/HiperBrainsLogo.svg`,
    stopwatch_icon: `/assets/images-v2/stopwatch.svg`,
  };

  // Dialog states (matches candidate exactly)
  visible: boolean = false;
  showFacialTrackingTerms: boolean = false;
  facialTrackingTermsChecked: boolean = false;
  facialTrackingTermsContent: string = '';
  showInterviewModal: boolean = false;
  showQuestionModuleTooltip: boolean = true;
  showFullscreenWarning: boolean = false;
  showScreenPermissionModal: boolean = false;
  screenPermissionMessage: string = 'Please select \'Entire Screen\' and allow system audio to continue.';
  
  // Rules for facial tracking (matches candidate)
  rules: Array<{ text: string; icon: string; alt: string }> = [];
  private iconSeq = [
    { src: 'assets/images-v2/camera.svg', alt: 'Camera/Mic/Screen' },
    { src: 'assets/images-v2/multiple-face.svg', alt: 'Multiple faces / DevTools' },
    { src: 'assets/images-v2/keyboard.svg', alt: 'Clipboard/Keyboard' },
    { src: 'assets/images-v2/warning.svg', alt: 'Background sounds' },
    { src: 'assets/images-v2/warning.svg', alt: 'Violations' },
  ];
  
  // Last question tracking (matches candidate)
  lastQuestion: any;

  constructor(
    private route: ActivatedRoute,
    public router: Router,
    private freelancerInterviewService: FreelancerInterviewService,
    private messageService: MessageService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private commonService: CommonService,
    private loadingService: LoadingSpinnerService,
    private screenRecorderService: ScreenRecorderService,
    private videoConversionService: VideoConversionService,
    private mediaPipeService: MediaPipeService,
    @Inject(PLATFORM_ID) private platformId: Object,
    @Inject(DOCUMENT) private document: Document
  ) {
    // Initialize video conversion service
    if (isPlatformBrowser(this.platformId)) {
      this.videoConversionService.preInitializeFFmpeg().catch(error => {
        // Failed to pre-initialize FFmpeg
      });
      // Start MediaPipe preloading
      this.initializeMediaPipeViaService();
    }
  }

  ngOnInit(): void {
    // Set up event listeners (matches candidate)
    if (isPlatformBrowser(this.platformId)) {
      this.document.addEventListener('visibilitychange', this.handleBrowserEvents);
      window.addEventListener('keydown', this.handleBrowserEvents);
      window.addEventListener('paste', this.handlePasteEvent);
      window.addEventListener('keydown', this.handleKeyDown);
      this.document.addEventListener('fullscreenchange', this.handleFullscreenChange);
      this.document.addEventListener('webkitfullscreenchange', this.handleFullscreenChange);
      this.document.addEventListener('mozfullscreenchange', this.handleFullscreenChange);
      this.document.addEventListener('MSFullscreenChange', this.handleFullscreenChange);
    }
    
    // Only run in browser, not during SSR (matches candidate flow)
    if (isPlatformBrowser(this.platformId)) {
      this.commonService.getTermsAndConditions('Bot')
        .subscribe(async (res: any) => {
          if (res?.data?.termsAndConditions) {
            this.termsContent = res.data.termsAndConditions;
            this.viewTermAndConditions = true;
          } else {
            this.viewTermAndConditions = true;
          }
          this.loading = false;
        }, (error) => {
          this.viewTermAndConditions = true;
          this.loading = false;
        });
    }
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

  // Accept Terms & Conditions (matches candidate flow exactly)
  async acceptTandC(): Promise<void> {
    this.loading = true;
    this.isLoadingQuestions = true;
    this.viewTermAndConditions = false;
    this.visible = false;
    
    // Get token from query parameter NOW (when user accepts terms)
    this.token = this.route.snapshot.queryParams['token'];
    
    if (!this.token) {
      this.error = 'Invalid interview token';
      this.loading = false;
      this.isLoadingQuestions = false;
      return;
    }
    
    this.freelancerInterviewService.getBotQuestions(this.token).subscribe({
      next: async (res: any) => {
        // Handle both response formats: {success: true, data: {...}} or direct {data: {...}}
        const responseData = res.success ? res : { success: true, data: res };
        
        if (responseData.success && responseData.data) {
          this.fetchQuestionSet(responseData);
          
          // Handle timeLeft - convert to proper format for convertTimeToSeconds
          const timeLeftValue = responseData.data.timeLeft;
          
          if (typeof timeLeftValue === 'number') {
            // If it's a number, assume it's minutes and convert to seconds directly
            this.totalMinutes = timeLeftValue;
            this.timeLeft = timeLeftValue * 60; // Convert minutes to seconds
          } else if (typeof timeLeftValue === 'string') {
            // If it's a string, it should be in HH:MM:SS format
            this.timeLeft = this.commonService.convertTimeToSeconds(timeLeftValue);
            // Calculate total minutes from seconds
            this.totalMinutes = Math.floor(this.timeLeft / 60);
          } else {
            // Default fallback
            this.totalMinutes = 30;
            this.timeLeft = 30 * 60;
          }
          
          this.interviewScheduleID = responseData.data.interviewScheduleID;
          // isFacialTracking should be true by default for freelancer
          this.isFacialTracking = responseData.data.isFacialTracking !== undefined ? responseData.data.isFacialTracking : true;
          this.candidateId = responseData.data.candidateId || responseData.data.userID?.toString() || `freelancer_${Date.now()}`;
          this.sessionId = responseData.data.sessionId || `session_${Date.now()}_${this.interviewScheduleID}`;
          
          // Set last question (after fetchQuestionSet processes the data)
          if (this.questionset && this.questionset.length > 0) {
            const lastSkill = this.questionset[this.questionset.length - 1];
            if (lastSkill?.questions && lastSkill.questions.length > 0) {
              const questions = lastSkill.questions;
              this.lastQuestion = questions[questions.length - 1];
            }
          }
          
          // IMPORTANT: Set loading to false BEFORE async operations
          this.isLoadingQuestions = false;
          this.loading = false;
          this.cdr.detectChanges();
          
          // Show facial tracking terms if needed, otherwise proceed to interview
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
            // Proceed to interview modal (matches candidate)
            setTimeout(() => {
              this.proceedToInterview();
              this.cdr.detectChanges();
            }, 1000);
          }
        } else {
          // Response was not successful or missing data
          this.isLoadingQuestions = false;
          this.loading = false;
          this.error = 'Failed to load interview questions - invalid response format';
          this.messageService.add({
            severity: 'error',
            summary: 'Error: Bot Interview',
            detail: 'Failed to load interview questions. Please try again.'
          });
          this.cdr.detectChanges();
        }
      },
      error: (err: any) => {
        this.isLoadingQuestions = false;
        this.loading = false;
        
        if (err.status == 401) {
          this.error = 'Token has expired';
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Token has expired'
          });
          setTimeout(() => {
            window.location.href = '/home';
          }, 2000);
        } else {
          this.error = 'Failed to load interview questions';
          this.messageService.add({
            severity: 'error',
            summary: 'Error: Bot Interview',
            detail: 'Failed to load interview questions'
          });
        }
      }
    });
  }

  // Parse question set (matches candidate exactly)
  fetchQuestionSet(apiresponse: any): void {
    this.apiresponse = apiresponse;
    
    if (isPlatformBrowser(this.platformId)) {
      // Try skillGroups first (same as candidate), fallback to questionSet
      const skillGroups = this.apiresponse?.data?.skillGroups;
      const questionSet = this.apiresponse?.data?.questionSet;
      
      const rawQuestionset = skillGroups || questionSet || [];
      
      // Filter and map questions
      this.questionset = rawQuestionset.filter((x: any) => x?.questions?.length) || [];
      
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
    }
  }

  // Time conversion helpers (matches candidate)
  convertTimeToMinutes(timeString: string): number {
    const parts = timeString.split(':');
    return parseInt(parts[0]) * 60 + parseInt(parts[1]);
  }

  convertTimeToSeconds(timeString: string): number {
    const parts = timeString.split(':');
    return parseInt(parts[0]) * 3600 + parseInt(parts[1]) * 60 + parseInt(parts[2]);
  }

  // Request permissions (matches candidate)
  async requestPermissions(): Promise<void> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      this.cameraPermissionGranted = true;
      stream.getTracks().forEach(track => track.stop());
      
      this.messageService.add({
        severity: 'success',
        summary: 'Camera Access Granted',
        detail: 'You can now start the interview'
      });
      
      this.showPermissionModal = false;
    } catch (error) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Camera Permission Required',
        detail: 'Please allow camera access to continue with the interview'
      });
    }
  }

  // Start interview (matches candidate)
  startInterview(): void {
    if (!this.cameraPermissionGranted) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Camera Permission Required',
        detail: 'Please grant camera permission to start the interview'
      });
      return;
    }
    
    this.interviewStarted = true;
    
    if (!this.timerStarted) {
      this.startCountdown();
      this.timerStarted = true;
    }
  }

  // Timer countdown (matches candidate - overall timer)
  startCountdown(): void {
    this.interval = setInterval(() => {
      if (this.timeLeft > 0) {
        this.timeLeft--;
      } else {
        this.timerExpired = true;
        clearInterval(this.interval);
        this.autoSubmitInterview();
      }
    }, 1000);
  }

  // Auto-submit when time expires
  autoSubmitInterview(): void {
    this.messageService.add({
      severity: 'warn',
      summary: 'Time Expired',
      detail: 'Interview time has expired. Submitting...'
    });
    this.submitBotInterview();
  }

  // Select skill (matches candidate exactly)
  async selectSkillAndStart(skillId: any): Promise<void> {
    this.dismissQuestionModuleTooltip();
    this.selectedSkillId = skillId;
    this.selectedSkillIdIndex = this.questionset.findIndex((item: any) => item.skillID == this.selectedSkillId);
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions[0]?.questionID;
    this.currentSelectedQuestion = 0;
    this.submitAnswer();
    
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
    }
  }

  // Get selected skill questions
  getSelectedSkillQuestion(): any {
    return this.questionset?.find((e: any) => e.skillID == this.selectedSkillId);
  }

  // Debug click wrapper (matches candidate exactly)
  debugClick(questionId: any, optionId: any, data: any, event?: any): void {
    this.handleAnswerClick(questionId, optionId, data, event);
  }

  // Handle answer click (matches candidate)
  handleAnswerClick(questionId: any, optionId: any, data: any, event?: any): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    
    if (this.apiresponse?.data?.tokenUsedCount > 0 && data?.isViewed) {
      this.messageService.add({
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

  // Set answer (matches candidate)
  setAnswer(questionid: any, answerid: any, data: any): void {
    if (!questionid && !answerid) {
      return;
    }
    
    if (this.apiresponse?.data?.tokenUsedCount > 0 && data?.isViewed) {
      this.messageService.add({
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
      selectedSkillQuestion.questions[ind].answer = answerid;
      if (answerid) {
        selectedSkillQuestion.questions[ind].submissionStatus = 'submitted-answered';
      } else {
        selectedSkillQuestion.questions[ind].submissionStatus = 'submitted-null';
      }
      
      this.cdr.detectChanges();
      this.calculateSelectedSkillQuestionSubmittedAnswer();
      this.submitAnswer();
    }
  }

  // Submit answer (matches candidate - auto-submit on selection)
  submitAnswer(): void {
    let answer: any = this.getSelectedSkillQuestion()?.questions.find((e: any) => e?.questionID == this.currentQuestionID);
    if (!answer?.questionID) return;
    if (this.apiresponse?.data?.tokenUsedCount > 0 && answer?.isViewed) return;
    
    let payload: any = {
      freelancerBotInterviewQuestionID: answer?.freelancerBotInterviewQuestionID,
      answerID: answer?.answer || null,
      token: this.token
    };
    
    this.freelancerInterviewService.submitAnswerWithToken(
      payload.freelancerBotInterviewQuestionID,
      payload.answerID,
      payload.token
    ).subscribe({
      next: (res: any) => {
        let ind: any = this.getSelectedSkillQuestion()?.questions.findIndex((e: any) => e?.questionID == this.currentQuestionID);
        const selectedSkillQuestion = this.getSelectedSkillQuestion();
        
        if (selectedSkillQuestion?.questions && ind >= 0 && ind < selectedSkillQuestion.questions.length) {
          if (payload.answerID === null) {
            selectedSkillQuestion.questions[ind].submissionStatus = 'submitted-null';
          } else {
            selectedSkillQuestion.questions[ind].submissionStatus = 'submitted-answered';
          }
          this.cdr.detectChanges();
        }
      },
      error: (err: any) => {
        if (err.status == 401) {
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Token has expired'
          });
          setTimeout(() => {
            window.location.href = '/home';
          }, 2000);
        } else {
          this.messageService.add({
            severity: 'error',
            summary: 'Error: Bot Interview',
            detail: 'Failed to submit answer'
          });
        }
      }
    });
  }

  // Calculate answered count
  calculateSelectedSkillQuestionSubmittedAnswer(): void {
    this.questionset?.forEach((e: any) => {
      if (e.skillID == this.selectedSkillId) {
        let count = 0;
        e.questions.forEach((q: any) => {
          if (q.answer) {
            count++;
          }
        });
        this.selectedSkillsetQuestionAnsweredCount = count;
      }
    });
  }

  // Navigation (matches candidate)
  previous(): void {
    if (this.currentSelectedQuestion == 0) return;
    this.currentSelectedQuestion--;
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions?.[this.currentSelectedQuestion]?.questionID;
    this.calculateSelectedSkillQuestionSubmittedAnswer();
  }

  next(): void {
    const totalQuestions = this.getSelectedSkillQuestion()?.questions?.length || 0;
    if (this.currentSelectedQuestion >= totalQuestions - 1) return;
    this.currentSelectedQuestion++;
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions?.[this.currentSelectedQuestion]?.questionID;
    this.calculateSelectedSkillQuestionSubmittedAnswer();
  }

  // Navigate to specific question
  goToQuestion(questionIndex: number): void {
    if (questionIndex >= 0 && questionIndex < this.getSelectedSkillQuestion()?.questions?.length) {
      this.currentSelectedQuestion = questionIndex;
      this.currentQuestionID = this.getSelectedSkillQuestion()?.questions[questionIndex]?.questionID;
      this.cdr.detectChanges();
      this.calculateSelectedSkillQuestionSubmittedAnswer();
    }
  }

  // Check if all questions answered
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

  // Final submit (matches candidate)
  finalSubmit(): void {
    this.showSubmitConfirmation = true;
  }

  confirmSubmit(): void {
    this.showSubmitConfirmation = false;
    this.submitBotInterview();
  }

  cancelSubmit(): void {
    this.showSubmitConfirmation = false;
  }

  // Submit bot interview (matches candidate)
  submitBotInterview(): void {
    try {
      // Submit last answer if any
      this.submitAnswer();
      
      this.loading = true;
      this.freelancerInterviewService.submitBotInterview(this.token).subscribe({
        next: (res: any) => {
          if (res.success) {
            this.interviewCompleted = true;
            this.selectedSkillId = null;
            this.currentSelectedQuestion = 0;
            this.loading = false;
            
            this.messageService.add({
              severity: 'success',
              summary: 'Interview Completed',
              detail: 'Thank you! Your interview has been submitted successfully.'
            });
            
    
            this.interviewCompleted = true;
            this.interviewStarted = false;
            
            // Redirect to home
            setTimeout(() => {
              window.location.href = '/home';
            }, 3000);
          } else {
            this.loading = false;
            // Disable beforeunload handler before navigation
            this.interviewCompleted = true;
            this.interviewStarted = false;
            window.location.href = '/home';
          }
        },
        error: (err: any) => {
          this.loading = false;
          if (err.status == 401) {
            this.messageService.add({
              severity: 'error',
              summary: 'Error',
              detail: 'Token has expired'
            });
          }
          // Disable beforeunload handler before navigation
          this.interviewCompleted = true;
          this.interviewStarted = false;
          
          // Navigate to home even on error
          setTimeout(() => {
            window.location.href = '/home';
          }, 2000);
        }
      });
    } catch (error) {
      this.loading = false;
      // Disable beforeunload handler before navigation
      this.interviewCompleted = true;
      this.interviewStarted = false;
      window.location.href = '/home';
    }
  }

  // Get answered count for skill
  getAnsweredCount(skillData: any): number {
    if (!skillData?.questions) return 0;
    return skillData.questions.filter((question: any) => question.answer !== null && question.answer !== undefined).length;
  }

  // Get current question
  getCurrentQuestion(): any {
    const questions = this.getSelectedSkillQuestion()?.questions;
    if (questions && this.currentSelectedQuestion >= 0 && this.currentSelectedQuestion < questions.length) {
      return questions[this.currentSelectedQuestion];
    }
    return null;
  }

  // Get answer options (matches candidate)
  getAnswerOptions(question: any): Array<{ id: any; text: string; type: string }> {
    const options: Array<{ id: any; text: string; type: string }> = [];
    
    if (question?.answerAText && question.answerAText.trim() !== '') {
      options.push({
        id: question.answerAID,
        text: question.answerAText,
        type: 'A'
      });
    }
    if (question?.answerBText && question.answerBText.trim() !== '') {
      options.push({
        id: question.answerBID,
        text: question.answerBText,
        type: 'B'
      });
    }
    if (question?.answerCText && question.answerCText.trim() !== '') {
      options.push({
        id: question.answerCID,
        text: question.answerCText,
        type: 'C'
      });
    }
    if (question?.answerDText && question.answerDText.trim() !== '') {
      options.push({
        id: question.answerDID,
        text: question.answerDText,
        type: 'D'
      });
    }
    
    return options;
  }

  // Helper methods for template
  getCurrentSkillName(): string {
    if (!this.selectedSkillId || !this.questionset) return '';
    const skill = this.questionset.find(s => s.skillID === this.selectedSkillId);
    return skill?.skillName || '';
  }

  getInterviewProgress(): number {
    if (!this.questionset || this.questionset.length === 0) return 0;
    
    let totalQuestions = 0;
    let answeredQuestions = 0;
    
    this.questionset.forEach(skill => {
      totalQuestions += skill.questions?.length || 0;
      answeredQuestions += this.getAnsweredCount(skill);
    });
    
    return totalQuestions > 0 ? (answeredQuestions / totalQuestions) * 100 : 0;
  }

  getQuestionNumber(): string {
    return `${this.currentSelectedQuestion + 1}/${this.getSelectedSkillQuestion()?.questions?.length || 0}`;
  }

  // Pagination helpers
  getPaginationDotClass(questionIndex: number): string {
    const question = this.getSelectedSkillQuestion()?.questions[questionIndex];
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
    dots.push({ index: 0, type: 'number', value: 1 });
    
    const start = Math.max(1, this.currentSelectedQuestion - 2);
    const end = Math.min(totalQuestions - 2, this.currentSelectedQuestion + 2);
    
    if (start > 1) {
      dots.push({ type: 'ellipsis', value: '...' });
    }
    
    for (let i = start; i <= end; i++) {
      dots.push({ index: i, type: 'number', value: i + 1 });
    }
    
    if (end < totalQuestions - 2) {
      dots.push({ type: 'ellipsis', value: '...' });
    }
    
    if (totalQuestions > 1) {
      dots.push({ index: totalQuestions - 1, type: 'number', value: totalQuestions });
    }
    
    return dots;
  }

  trackByQuestionIndex(index: number, item: any): number {
    return item.index !== undefined ? item.index : index;
  }

  // Stepper click (skill selection)
  stepperClick(event: any): void {
    let skillIndex: number;
    if (typeof event === 'number') {
      skillIndex = event;
    } else {
      skillIndex = event.index || 0;
    }
    
    this.selectedSkillIdIndex = skillIndex;
    this.selectedSkillId = this.questionset[skillIndex]?.skillID;
    this.currentSelectedQuestion = 0;
    this.calculateSelectedSkillQuestionSubmittedAnswer();
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions[0]?.questionID;
    
    if (!this.interviewStarted) {
      this.interviewStarted = true;
      if (!this.timerStarted) {
        this.startCountdown();
        this.timerStarted = true;
      }
    }
  }

  // Formatted time (matches candidate)
  getFormattedTime(): string {
    // Before interview starts, show totalMinutes
    if (!this.interviewStarted) {
      if (this.totalMinutes && !isNaN(this.totalMinutes)) {
        return this.totalMinutes.toString();
      }
      // Default to 30 minutes if not initialized
      return '30';
    }
    
    // During interview, show timeLeft in seconds
    if (!this.timeLeft || isNaN(this.timeLeft)) {
      // Fallback: use totalMinutes converted to seconds
      const fallbackSeconds = (this.totalMinutes || 30) * 60;
      const hours = Math.floor(fallbackSeconds / 3600);
      const minutes = Math.floor((fallbackSeconds % 3600) / 60);
      const seconds = fallbackSeconds % 60;
      
      if (hours > 0) {
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
      } else {
        return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
      }
    }
    
    const hours = Math.floor(this.timeLeft / 3600);
    const minutes = Math.floor((this.timeLeft % 3600) / 60);
    const seconds = this.timeLeft % 60;
    
    if (hours > 0) {
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    } else {
      return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
  }

  // Interview completion
  onInterviewCompleted(): void {
    // Disable beforeunload handler before navigation
    this.interviewCompleted = true;
    this.timerStarted = false;
    this.interviewStarted = false;
    
    this.messageService.add({
      severity: 'success',
      summary: 'Thank You',
      detail: 'Your interview has been submitted'
    });
    
    setTimeout(() => {
      window.location.href = '/home';
    }, 2000);
  }

  // Time expired handler (matches candidate)
  onTimeExpired(): void {
    this.timerExpired = false;
    this.timerStarted = false;
    this.interviewStarted = false;
    this.submitBotInterview();
  }

  // Dismiss question module tooltip (matches candidate)
  dismissQuestionModuleTooltip(): void {
    this.showQuestionModuleTooltip = false;
  }

  // Track by functions (matches candidate)
  trackByText = (_: number, r: { text: string; icon: string; alt: string }) => r.text;

  // Process terms into rules (matches candidate)
  private processTermsIntoRules(): void {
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
      const icon = this.iconSeq[i] ?? this.iconSeq[this.iconSeq.length - 1];
      return { text, icon: icon.src, alt: icon.alt };
    });
  }

  // Accept facial tracking terms (matches candidate)
  acceptFacialTrackingTerms(): void {
    if (this.facialTrackingTermsChecked) {
      this.showFacialTrackingTerms = false;
      this.proceedToInterview();
    }
  }

  private async proceedToInterview(): Promise<void> {
    this.showInterviewModal = true;
    this.startScreenRecordingIfNeeded();
    this.interviewStarted = true;
    this.showQuestionModuleTooltip = true;
    this.preventFullscreenExit = true;
    
    // Disable right-click and developer tools access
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
    
    // Enter fullscreen mode
    setTimeout(() => {
      this.enterFullscreen();
    }, 100);
    
    if (!this.timerStarted) {
      this.startCountdown();
      this.timerStarted = true;
    }
    
    // Setup camera
    setTimeout(async () => {
      await this.setupDevicesid();
    }, 2000);
    
    if (this.isFacialTracking) {
      try {
        this.startProctoringSystem();
      } catch (error) {
        // Error starting proctoring
      }
      try {
        this.startTrackingComponentsWhenReady();
      } catch (error) {
        // Error starting tracking
      }
    }
  }

  // On facial tracking terms close (matches candidate)
  onFacialTrackingTermsClose(): void {
    if (!this.facialTrackingTermsChecked) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Warning',
        detail: 'You must accept the facial tracking terms and conditions to continue with the interview.'
      });
    }
  }

  // Reset facial tracking terms (matches candidate)
  resetFacialTrackingTerms(): void {
    this.facialTrackingTermsChecked = false;
    this.showFacialTrackingTerms = false;
  }

  // Can proceed with interview (matches candidate)
  canProceedWithInterview(): boolean {
    if (!this.isFacialTracking) {
      return true;
    }
    return this.facialTrackingTermsChecked;
  }

  // Is last question (matches candidate)
  isLastQuestion(): boolean {
    if (this.lastQuestion?.questionID == this.questionset[this.selectedSkillIdIndex]?.questions[this.currentSelectedQuestion]?.questionID) {
      return true;
    } else {
      return false;
    }
  }

  // Change skill index (matches candidate)
  changeSkillIndex(): void {
    let questionSetLength = this.questionset.length - 1;
    if (this.selectedSkillIdIndex < questionSetLength) {
      this.selectedSkillIdIndex = this.selectedSkillIdIndex + 1;
    } else {
      // Find first skill with unanswered questions
      for (let index = 0; index < this.questionset.length; index++) {
        const leftOutAnswer = this.questionset[index].questions.find((e: any) => e.answer == null);
        if (leftOutAnswer) {
          this.selectedSkillIdIndex = index;
          break;
        }
      }
    }
    this.selectSkillAndStart(this.questionset[this.selectedSkillIdIndex]?.skillID);
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions[0]?.questionID;
  }

  // Close interview modal (matches candidate)
  closeInterviewModal(): void {
    this.showInterviewModal = false;
    // Disable beforeunload handler before navigation
    this.interviewCompleted = true;
    this.timerStarted = false;
    this.interviewStarted = false;
    if (isPlatformBrowser(this.platformId)) {
      window.location.href = '/home';
    }
  }

  // Return to fullscreen (matches candidate)
  returnToFullscreen(): void {
    this.showFullscreenWarning = false;
    // Fullscreen logic would go here if needed
  }

  // Retry screen sharing (matches candidate)
  retryScreenSharing(): void {
    this.showScreenPermissionModal = false;
    // Screen sharing retry logic would go here if needed
  }

  // Close screen permission modal (matches candidate)
  closeScreenPermissionModal(): void {
    this.showScreenPermissionModal = false;
  }

  // ========== HOST LISTENERS (matches candidate exactly) ==========
  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.interviewStarted && !this.interviewCompleted) {
      event.preventDefault();
      event.returnValue = '';
    }
  }

  @HostListener('document:contextmenu', ['$event'])
  onContextMenu(event: Event): void {
    if (this.showInterviewModal && this.interviewStarted) {
      event.preventDefault();
    }
  }

  @HostListener('document:mousedown', ['$event'])
  onMouseDown(event: MouseEvent): void {
    if (this.showInterviewModal && this.interviewStarted && event.button === 2) {
      event.preventDefault();
    }
  }

  @HostListener('document:keydown', ['$event'])
  onKeyDownGlobal(event: KeyboardEvent): void {
    this.handleKeyDown(event);
  }

  @HostListener('window:pagehide', ['$event'])
  onPageHide(event: PageTransitionEvent): void {
    if (this.interviewStarted && !this.interviewCompleted) {
      this.stopRecording().catch(error => {});
    }
  }

  @HostListener('window:visibilitychange', ['$event'])
  onVisibilityChange(): void {
    this.handleBrowserEvents();
  }

  @HostListener('window:unload', ['$event'])
  onUnload(): void {
    if (this.interviewStarted && !this.interviewCompleted) {
      this.stopRecording().catch(error => {});
    }
  }

  @HostListener('document:paste', ['$event'])
  onPaste(event: ClipboardEvent): void {
    this.handlePasteEvent(event);
  }

  @HostListener('document:fullscreenchange', ['$event'])
  @HostListener('document:webkitfullscreenchange', ['$event'])
  @HostListener('document:mozfullscreenchange', ['$event'])
  @HostListener('document:MSFullscreenChange', ['$event'])
  onFullscreenChange(): void {
    this.handleFullscreenChange();
  }

  // ========== EVENT HANDLERS (matches candidate exactly) ==========
  handlePasteEvent = (event: ClipboardEvent): void => {
    if (this.showInterviewModal && this.interviewStarted) {
      event.preventDefault();
      this.triggerWarningBanner('Pasting content is not allowed during the interview.');
    }
  }

  handleBrowserEvents = (): void => {
    if (this.showInterviewModal && this.interviewStarted && !this.interviewCompleted) {
      if (isPlatformBrowser(this.platformId) && this.document.hidden) {
        this.triggerWarningBanner('Please do not switch tabs during the interview.');
      }
    }
  }

  handleKeyDown = (event: KeyboardEvent): void => {
    if (this.showInterviewModal && this.interviewStarted) {
      // Allow F12 only in DEBUG_MODE
      if (event.key === 'F12' && !this.DEBUG_MODE) {
        event.preventDefault();
      }
      // Block common developer tools shortcuts
      if ((event.ctrlKey || event.metaKey) && (event.shiftKey || event.key === 'I' || event.key === 'J' || event.key === 'C')) {
        event.preventDefault();
        this.triggerWarningBanner('Developer tools are not allowed during the interview.');
      }
    }
  }

  handleFullscreenChange = (): void => {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    const isCurrentlyFullscreen = this.isInFullscreen();
    this.isInFullscreenMode = isCurrentlyFullscreen;
    if (this.showInterviewModal && this.interviewStarted && !this.interviewCompleted) {
      if (!isCurrentlyFullscreen && this.preventFullscreenExit) {
        this.showFullscreenWarning = true;
        setTimeout(() => {
          this.enterFullscreen();
        }, 100);
      }
    }
  }

  // ========== CAMERA SETUP (matches candidate exactly) ==========
  async setupDevicesid(): Promise<void> {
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
      this.messageService.add({
        severity: 'error',
        summary: 'Camera Error',
        detail: 'Camera access is not supported in this browser.'
      });
      return;
    }
    if (!this.videoElement?.nativeElement) {
      this.messageService.add({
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
        videoElement.play().catch((error: any) => {
          this.messageService.add({
            severity: 'warn',
            summary: 'Camera Warning',
            detail: 'Video playback failed, but camera is active. Please check browser permissions.'
          });
        });
        videoElement.controls = false;
        videoElement.style.transform = 'scaleX(-1)';
        videoElement.muted = true;
        this.isCameraOn = true;
        this.cdr.detectChanges();
        if (this.isFacialTracking) {
          try {
            this.startTrackingComponentsWhenReady();
          } catch (error) {
            // Error starting tracking
          }
        }
      } else {
        this.isCameraOn = false;
        this.cameraStream = null;
        this.messageService.add({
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
      this.messageService.add({
        severity: 'error',
        summary: 'Camera Error',
        detail: errorMessage
      });
    }
  }

  // ========== RECORDING METHODS (matches candidate exactly) ==========
  async startRecording(): Promise<void> {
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
          const videoTrack = displayStream.getVideoTracks()[0];
          const surface = videoTrack.getSettings().displaySurface;
          const isEntireScreen = surface === 'monitor';
          const displayAudioTrack = displayStream.getAudioTracks()[0];
          const micAudioTrack = micStream.getAudioTracks()[0];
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
                if (this.interviewStarted && !this.interviewCompleted) {
                  this.messageService.add({
                    severity: 'error',
                    summary: 'Screen Sharing Stopped',
                    detail: 'Screen sharing was interrupted. Please click "Try Again" in the modal to continue the interview.',
                    sticky: true
                  });
                  this.showScreenPermissionModal = true;
                  this.screenPermissionMessage = '⚠️ Screen sharing was interrupted. Please click "Try Again" to resume the interview.';
                } else {
                  alert("⚠️ Screen sharing was stopped. Uploading previous session and restarting...");
                  await this.stopRecording();
                  this.startRecording();
                }
              };
            });
            this.isScreenSharingActive = true;
            this.showScreenPermissionModal = false;
            await this.setupDevicesid();
            try {
              await this.enterFullscreen();
            } catch (error) {
              this.messageService.add({
                severity: 'info',
                summary: 'Fullscreen Required',
                detail: 'Please click anywhere on the page to enter fullscreen mode for the interview.',
                life: 5000
              });
              this.setupFullscreenClickHandler();
            }
            break;
          }
          [...displayStream.getTracks(), ...micStream.getTracks()].forEach(track => track.stop());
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
      const initRes = await firstValueFrom(this.commonService.initiateMultipartUpload(fileName, this.interviewScheduleID));
      this.uploadId = initRes.uploadId;
      this.uploadKey = initRes.key;
      this.chunkIndex = 1;
      this.uploadedParts = [];
      this.pendingUploads = [];
      this.bufferChunks = [];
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
          const clonedData = new Blob([event.data], { type: 'video/webm' });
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
        if (this.bufferChunks.length > 0) {
          const finalBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
          await this.uploadChunkToS3(finalBlob, this.chunkIndex++);
          this.bufferChunks = [];
        }
        await this.waitForAllChunksUploaded();
        const completeRes = await firstValueFrom(this.commonService
          .completeMultipartUpload(this.uploadId, this.uploadKey, this.uploadedParts));
        this.uploadCompleted = true;
        
        // Save recording URL to backend after S3 upload completes
        if (this.interviewScheduleID > 0 && this.uploadKey) {
          // Construct S3 URL from the key, or use the URL from response if available
          const recordingUrl = completeRes?.url || completeRes?.data?.url || 
                               completeRes?.key || 
                               `https://s3.amazonaws.com/${this.uploadKey}` || 
                               this.uploadKey;
          
          this.freelancerInterviewService.saveRecordingUrl(this.interviewScheduleID, recordingUrl).subscribe({
            next: (response) => {
              // Recording URL saved
            },
            error: (error) => {
              // Failed to save recording URL
            }
          });
        }
        
        if (this.recordingStooppedByUser) {
          alert('⚠️ Please do not stop recording manually. Restarting...');
          this.recordingStooppedByUser = false;
          this.startRecording();
        }
      };
      this.mediaRecorder.start(8000);
      this.isRecording = true;
      this.recordingStartTime = Date.now();
    } catch (error) {
      this.messageService.add({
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

  private async stopRecording(): Promise<void> {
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
        await new Promise<void>((resolve, reject) => {
          const timeout = setTimeout(() => {
            reject(new Error('MediaRecorder stop timeout'));
          }, 10000);
          this.mediaRecorder!.onstop = () => {
            clearTimeout(timeout);
            resolve();
          };
          this.mediaRecorder!.onerror = (event) => {
            clearTimeout(timeout);
            reject(new Error('MediaRecorder error'));
          };
          this.mediaRecorder!.stop();
        });
      }
      if (this.bufferChunks.length > 0) {
        const originalConversionSetting = this.enableVideoConversion;
        this.enableVideoConversion = false;
        try {
          const finalBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
          await this.uploadChunkToS3(finalBlob, this.chunkIndex++);
          this.bufferChunks = [];
        } finally {
          this.enableVideoConversion = originalConversionSetting;
        }
      }
      await this.waitForAllChunksUploaded();
      if (this.uploadedParts.length > 0 && this.uploadId && this.uploadKey) {
        const completionSuccess = await this.attemptMultipartCompletion();
        if (completionSuccess) {
          this.uploadCompleted = true;
        }
      }
      this.isRecording = false;
    } catch (error) {
      this.messageService.add({
        severity: 'error',
        summary: 'Recording Error',
        detail: 'Error stopping recording: ' + (error as Error).message
      });
      throw error;
    } finally {
      this.loadingService.hideLoading();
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

  private async waitForAllChunksUploaded(): Promise<void> {
    try {
      await Promise.all(this.pendingUploads);
      this.pendingUploads = [];
    } catch (error) {
      throw error;
    }
  }

  private uploadChunkToS3Async(chunk: Blob, partNumber: number): void {
    const uploadPromise = this.uploadChunkToS3(chunk, partNumber);
    this.pendingUploads.push(uploadPromise);
    uploadPromise.catch(error => {
      // Failed to upload chunk
    });
  }

  private async uploadChunkToS3(chunk: Blob, partNumber: number): Promise<void> {
    try {
      if (chunk.size === 0) {
        return;
      }
      if (this.uploadCompleted) {
        return;
      }
      let mp4Chunk: Blob;
      if (this.enableVideoConversion) {
        try {
          if (this.videoConversionService.isReadyForConversion()) {
            const conversionPromise = this.videoConversionService.convertWebMToMP4(chunk);
            const timeoutPromise = new Promise<Blob>((_, reject) =>
              setTimeout(() => reject(new Error('Conversion timeout')), 30000)
            );
            mp4Chunk = await Promise.race([conversionPromise, timeoutPromise]);
          } else {
            mp4Chunk = chunk;
          }
        } catch (conversionError) {
          mp4Chunk = chunk;
        }
      } else {
        mp4Chunk = chunk;
      }
      const presignRes = await firstValueFrom(this.commonService
        .getPresignedUrl(this.uploadId, this.uploadKey, partNumber));
      const response = await fetch(presignRes.url, {
        method: 'PUT',
        body: mp4Chunk,
        headers: {
          'Content-Type': mp4Chunk.type === 'video/mp4' ? 'video/mp4' : 'video/webm'
        }
      });
      if (!response.ok) {
        throw new Error(`Upload failed with status ${response.status}: ${response.statusText}`);
      }
      const etag = response.headers.get('ETag')?.replace(/"/g, '');
      if (!etag) {
        throw new Error('No ETag received from S3');
      }
      if (partNumber > 0 && etag && etag.length > 0) {
        this.uploadedParts.push({ PartNumber: partNumber, ETag: etag });
      }
    } catch (error) {
      throw error;
    }
  }

  private async attemptMultipartCompletion(): Promise<boolean> {
    try {
      const validation = this.validateUploadData();
      if (!validation.isValid) {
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
        return false;
      }
      validParts.sort((a, b) => a.PartNumber - b.PartNumber);
      try {
        const completeRes = await firstValueFrom(this.commonService
          .completeMultipartUpload(this.uploadId, this.uploadKey, validParts));
        return true;
      } catch (completeError) {
        return false;
      }
    } catch (completeError) {
      return false;
    }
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
    }
    return {
      isValid: issues.length === 0,
      issues
    };
  }

  // ========== TRACKING METHODS (matches candidate exactly) ==========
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
        // Error stopping proctoring
      }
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
        // Error checking tracking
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
            // Error starting tracking
          }
        } else {
          setTimeout(() => {
            this.checkAndStartTrackingComponents();
          }, 1000);
        }
      }, 200);
    }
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
        // Error checking tracking status
      }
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
        // Error manually starting tracking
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
        // Error debugging tracking
      }
    }
  }

  // ========== FULLSCREEN METHODS (matches candidate exactly) ==========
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
        this.messageService.add({
          severity: 'info',
          summary: 'Fullscreen Required',
          detail: 'Please click anywhere on the page to enter fullscreen mode for the interview.',
          life: 5000
        });
        this.setupFullscreenClickHandler();
      } else {
        this.messageService.add({
          severity: 'warn',
          summary: 'Fullscreen Warning',
          detail: 'Could not enter fullscreen mode. Please press F11 manually.'
        });
      }
    }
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
      // Error exiting fullscreen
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
        this.messageService.add({
          severity: 'warn',
          summary: 'Fullscreen Notice',
          detail: 'Please press F11 to enter fullscreen mode for the best interview experience.'
        });
      }
    };
    this.document.addEventListener('click', handleClick, { once: true });
    this.document.addEventListener('touchstart', handleClick, { once: true });
  }

  // ========== MEDIAPIPE METHODS (matches candidate exactly) ==========
  private async initializeMediaPipeViaService(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    try {
      if (!this.mediaPipeLoaded) {
        await this.mediaPipeService.initialize({
          maxNumFaces: EYETRACKING_CONFIG.FACE_DETECTION.MAX_FACES,
          refineLandmarks: MEDIAPIPE_CONFIG.DETECTION.REFINE_LANDMARKS,
          minDetectionConfidence: MEDIAPIPE_CONFIG.BOT_INTERVIEW.MIN_DETECTION_CONFIDENCE,
          minTrackingConfidence: MEDIAPIPE_CONFIG.BOT_INTERVIEW.MIN_TRACKING_CONFIDENCE
        });
        this.faceMesh = this.mediaPipeService.getInstance();
        this.mediaPipeLoaded = !!this.faceMesh;
      }
    } catch (error) {
      // Error initializing MediaPipe
      setTimeout(() => {
        this.initializeMediaPipeViaService();
      }, 3000);
    }
  }

  getPreloadedMediaPipe(): any {
    return this.mediaPipeService.getInstance();
  }

  // ========== TRACKING VIOLATION HANDLERS (matches candidate exactly) ==========
  onTrackingViolation(violation: any): void {
    if (violation && (violation.type || violation.violationType)) {
      const violationType = (violation.type || violation.violationType).toUpperCase();
      
      switch (violationType) {
        // Eye Tracking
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
          
        // Voice Tracking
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
          
        // Keyboard Tracking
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
          // Use violation description if available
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
    
    // Violations are automatically saved via BotViolationTrackingService 
    // which uses the candidate endpoint (/api/scheduleinterview/bot-violationtracking)
    // No need to call freelancer RecordViolation endpoint
  }

  onTrackingWarning(warning: string): void {
    if (warning && warning.trim()) {
      this.triggerWarningBanner(warning);
    }
  }

  onTrackingStatusChanged(status: any): void {
    // Handle tracking status changes if needed
  }

  // ========== HELPER METHODS ==========
  private triggerWarningBanner(message: string): void {
    this.warningMessage = message;
    this.showWarningPopup = true;
    this.cdr.detectChanges(); // Ensure UI updates
    if (this.warningAutoHideTimer) {
      clearTimeout(this.warningAutoHideTimer);
    }
    this.warningAutoHideTimer = setTimeout(() => {
      this.showWarningPopup = false;
      this.cdr.detectChanges(); // Ensure UI updates
    }, 5000);
  }

  startScreenRecordingIfNeeded(): void {
    if (!this.isRecording) {
      this.startRecording();
    }
  }

  private readonly DEBUG_MODE = false;
}

