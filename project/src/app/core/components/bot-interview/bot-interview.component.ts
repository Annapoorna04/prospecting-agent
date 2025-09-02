import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { Component, ElementRef, HostListener, Inject, PLATFORM_ID, ViewChild, ChangeDetectorRef, OnDestroy } from '@angular/core';
import { UserService } from '../../../shared/services/user.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { ScreenRecorderService } from '../../../shared/services/screen-recording.service';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Store } from '@ngrx/store';
import { CommonService } from '../../../shared/services/common.service';
import { IAppState } from '../../store/core.state';
import { loadMasterDataAction } from '../../store/master-data/master-data.actions';

interface RuleUI {
  text: string;
  icon: string;
  alt: string;
}

@Component({
  selector: 'hb-bot-interview',
  templateUrl: './bot-interview.component.html',
  styleUrl: './bot-interview.component.scss'
})
export class BotInterviewComponent implements OnDestroy {

  apiresponse: any 
   images = {
    logo: `/assets/app-images/logo.png`,
    white_logo: `/assets/app-images/logo-white.png`,
    hiperbrains_logo: `/assets/images-v2/HiperBrainsLogo.svg`,
    stopwatch_icon: `/assets/images-v2/stopwatch.svg`,
  }

  @ViewChild("videoElement") public videoElement!: ElementRef;
  @ViewChild("trackingIntegration") trackingIntegration!: any;
  
  private stream: MediaStream | null = null;
  viewTermAndConditions: boolean = true;
  TandCChecked: boolean = false;
  termsContent: string = ''
  userName: string = 'User';

  // Facial Tracking Terms and Conditions
  showFacialTrackingTerms: boolean = false;
  facialTrackingTermsChecked: boolean = false;
  facialTrackingTermsContent: string = '';
  
  // Dynamic terms and conditions
  rules: RuleUI[] = [];
  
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
  interviewScheduleID :number = 0 ;
  showSubmitConfirmation: boolean = false;
  
  // Tracking System Properties
  isFacialTracking: boolean = false; // Controls all tracking features (eye, voice, keyboard)
  candidateId: string = '';
  sessionId: string = '';

  @HostListener('window:beforeunload', ['$event'])
  unloadNotification($event: any): void {
     this.stopRecording();
  }

  constructor(
    private rotuer: Router,
    public userService: UserService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private screenRecorderService: ScreenRecorderService,
    private commonService: CommonService,
    private store: Store<IAppState>,
    private route: ActivatedRoute,
    @Inject(PLATFORM_ID) private platformId: Object,
    @Inject(DOCUMENT) private document: Document,
    private cdr: ChangeDetectorRef,
  ) {
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.document.addEventListener('visibilitychange', this.handleBrowserEvents);
      window.addEventListener('keydown', this.handleBrowserEvents);
      window.addEventListener('paste', this.handlePasteEvent);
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
  }

  ngOnChanges() {
    const lines = (this.facialTrackingTermsContent || '')
      .replace(/\r/g, '')
      .split(/\n+/)
      .map(s => s.replace(/^\s*[-•\d. )]+/, '').trim())
      .filter(Boolean);

    this.rules = lines.map((text, i) => {
      const icon = this.iconSeq[i] ?? this.iconSeq[this.iconSeq.length - 1];
      return { text, icon: icon.src, alt: icon.alt };
    });
  }

  trackByText = (_: number, r: RuleUI) => r.text;

  private processTermsIntoRules() {
    if (!this.facialTrackingTermsContent || this.facialTrackingTermsContent.trim() === '') {
      this.rules = [];
      return;
    }

    // Create a temporary DOM element to parse HTML content
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = this.facialTrackingTermsContent;
    
    // Extract text content from HTML, removing all tags
    const textContent = tempDiv.textContent || tempDiv.innerText || '';
    
    // Split by common delimiters and clean up
    const lines = textContent
      .replace(/\r/g, '')
      .split(/\n+/)
      .map(s => s.replace(/^\s*[-•\d. )]+/, '').trim())
      .filter(line => line.length > 0 && !line.includes('{') && !line.includes('}') && !line.includes(';'))
      .slice(0, this.iconSeq.length); // Limit to available icons

    // If no meaningful content found, show empty state
    if (lines.length === 0 || lines.every(line => line.length < 10)) {
      this.rules = [];
      return;
    }

    this.rules = lines.map((text, i) => {
      const icon = this.iconSeq[i] ?? this.iconSeq[this.iconSeq.length - 1];
      return { text, icon: icon.src, alt: icon.alt };
    });
  }

  private setDefaultTerms() {
    // No hardcoded terms - only use API content
    this.rules = [];
  }

  ngOnDestroy(): void {
    // Clear timer interval
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
    
    // Stop tracking system if enabled
    if (this.isFacialTracking) {
      try {
        this.stopProctoringSystem();
      } catch (error) {
        // Error stopping tracking system during destroy
      }
    }
    
    // Stop recording
    if (this.isRecording) {
      this.stopRecording().catch(error => {
        // Error stopping recording during destroy
      });
    }
    
    // Reset facial tracking terms
    this.resetFacialTrackingTerms();
    
    // Remove event listeners
    if (isPlatformBrowser(this.platformId)) {
      this.document.removeEventListener('visibilitychange', this.handleBrowserEvents);
      window.removeEventListener('keydown', this.handleBrowserEvents);
      window.removeEventListener('paste', this.handlePasteEvent);
    }
  }

  handlePasteEvent = (event: ClipboardEvent): void => {
    this.warningMessage = 'Warning! Pasting content is not allowed.';
    this.showWarningPopup = true;
  };

  handleBrowserEvents = (event: any): void => {
    if (this.document.hidden) {
        this.warningMessage = 'Warning! Tab switched or browser minimized';
        this.showWarningPopup = true;
    }
  };

  async ngAfterViewInit() {
    this.token = this.route.snapshot.queryParams['token'];

    this.commonService.getbotquestions(this.token).subscribe({
      next: async (res: any) => {
        
        if (res.success) {
          this.fetchQuestionSet(res)
          this.totalMinutes = res.data.timeLeft;
          this.timeLeft = this.commonService.convertTimeToSeconds(this.totalMinutes);
          this.interviewScheduleID = res.data.interviewScheduleID;
          
          // Extract tracking settings from backend response
          this.isFacialTracking = res.data.isFacialTracking || false; // Extract facial tracking
          this.candidateId = res.data.candidateId || res.data.userID || this.userService.loggedInUser?.userID?.toString() || `candidate_${Date.now()}`;
          this.sessionId = res.data.sessionId || `session_${Date.now()}_${this.interviewScheduleID}`;
          
          if (!this.viewTermAndConditions) {
            await this.setupDevicesid();
          }
          
         
          if (this.interviewStarted && !this.interval) {
            this.startCountdown();
          }
        }
      }, error: (err: any) => {
        if (isPlatformBrowser(this.platformId)) {
          if(err.status == 401){
           
                this.loadingService.hideLoading()
                this.rotuer.navigate(['/home']);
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
    })
  }

  fetchQuestionSet(apiresponse: any) {
    this.apiresponse = apiresponse
    if (isPlatformBrowser(this.platformId)) {

      let data: any = localStorage.getItem('hiperbrains-state');
      if (data) {
        data = JSON.parse(data)
      }


      this.loadingService.showLoading()
      this.questionset = this.apiresponse?.data?.skillGroups.filter((x: any) => x?.questions?.length)
      this.questionset = this.questionset?.map((dat: any) => {
        const val = data?.core?.masterData?.skills?.find((e: any) => e.skillID == dat?.skillID)
        dat.label = val?.skillName
        
        if (dat.questions && dat.questions.length > 0) {
          dat.questions = dat.questions.map((question: any) => ({
            ...question,
            submissionStatus: 'not-submitted'
          }));
        }
        
        return dat
      })
      
      const lastSkill = this.questionset[this.questionset.length - 1];
      const questions = lastSkill.questions;
      this.lastQuestion = questions[questions.length - 1];
      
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
      const leftOutAnswer = this.questionset[index].questions.find((e: any) => e.answer == null);
      if (leftOutAnswer) {
        this.leftOutQuestionSkillsetIndex = index;
        this.allAnswerSubmitted = false;
        return
      }
    }
    this.allAnswerSubmitted = true;
  }

  changeSkillIndex() {
    this.submitAnswer();
    let questionSetLength = this.questionset.length - 1
    if (this.selectedSkillIdIndex < questionSetLength) {
      this.selectedSkillIdIndex = this.selectedSkillIdIndex + 1
    } else {
      this.selectedSkillIdIndex = this.leftOutQuestionSkillsetIndex
    }
    this.stepperClick(this.selectedSkillIdIndex)
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions[0]?.questionID
    this.submitAnswer();

  }

  async setupDevicesid() {
    if (navigator?.mediaDevices?.getUserMedia) {
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({
          video: true
        });
        if (this.stream) {
          this.videoElement.nativeElement.srcObject = this.stream;
          this.videoElement.nativeElement.play();
          this.videoElement.nativeElement.controls = false;
          this.videoElement.nativeElement.style.transform = 'scaleX(-1)';
          this.isCameraOn = true;
          
          // Start tracking components if tracking is enabled
          if (this.isFacialTracking) {
            try {
              this.startTrackingComponentsWhenReady();
            } catch (error) {
              // Error starting tracking components
            }
          }
        } else {
          
          this.isCameraOn = false;
          this.stream = null;
        }
      } catch (e) {
        this.isCameraOn = false;
        this.stream = null;
        


      }
    }
  }

  private startTrackingComponents(): void {
    if (this.isFacialTracking) {
      setTimeout(() => {
        if (this.trackingIntegration) {
          try {
            this.trackingIntegration.startTracking();
          } catch (error) {
            // Error starting tracking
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
        // Error starting tracking components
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
    if (this.isFacialTracking && this.selectedSkillId) {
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
            // Error starting tracking components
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
        
        // Also check if components are actually sending data
        setTimeout(() => {
          this.trackingIntegration.checkTrackingComponentActivity();
        }, 1000);
      } catch (error) {
        // Error checking tracking component status
      }
    } else {
      // Tracking integration component not available
    }
  }

  public manuallyStartTrackingComponents(): void {
    if (this.trackingIntegration) {
      try {
        // Try to force start tracking components
        this.trackingIntegration.forceStartTracking();
        
        // Also try to manually start individual components
        setTimeout(() => {
          this.trackingIntegration.manuallyStartIndividualComponents();
        }, 1000);
      } catch (error) {
        // Error manually starting tracking components
      }
    } else {
      // Tracking integration component not available for manual start
    }
  }

  public debugTrackingComponents(): void {
    if (this.trackingIntegration) {
      try {
        // Check component status
        this.trackingIntegration.checkComponentInitialization();
        
        // Check component activity
        setTimeout(() => {
          this.trackingIntegration.checkTrackingComponentActivity();
        }, 1000);
        
        // Try to manually start components
        setTimeout(() => {
          this.trackingIntegration.manuallyStartIndividualComponents();
        }, 2000);
        
        // Force start eye tracking specifically
        setTimeout(async () => {
          await this.trackingIntegration.forceStartEyeTracking();
        }, 4000);
        
        // Diagnose eye tracking issues specifically
        setTimeout(async () => {
          await this.trackingIntegration.diagnoseEyeTrackingIssues();
        }, 6000);
      } catch (error) {
        // Error debugging tracking components
      }
    } else {
      // Tracking integration component not available for debugging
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
    
    // Check if video is properly set up
    if (!video.srcObject && !this.stream) {
      return false;
    }

    // Check if video dimensions are available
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
      
      // Wait 500ms before checking again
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
    if (!this.stream) {
      return false;
    }
    const videoTracks = this.stream.getVideoTracks();
    return videoTracks.length > 0 && videoTracks[0].readyState === 'live';

  }

  interviewStarted = false

  startInterview() {
    if (!this.checkCameraStatus()) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error: Bot Interview',
        detail: 'Please enable video to continue with the interivew!'
      });
      return;
    }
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
    
    this.startCountdown()
    this.interviewStarted = true
    this.selectedSkillIdIndex = this.questionset.findIndex((item: any) => item.skillID == this.selectedSkillId)
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions[0]?.questionID
    this.submitAnswer();
    
   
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
    this.viewTermAndConditions = false;
    this.visible = false
    
   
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
    
    this.loadingService.hideLoading();
  }

  private async proceedToInterview() {
    await this.setupDevicesid();
    this.startRecording()
    this.interviewStarted = true;
    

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

  acceptFacialTrackingTerms() {
    if (this.facialTrackingTermsChecked) {
      this.showFacialTrackingTerms = false;
      
     
      if (!this.interviewStarted) {
        this.interviewStarted = true;
        this.startCountdown();
        
       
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

  selectSkillAndStart(skillId: any) {
    if (!this.checkCameraStatus()) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error: Bot Interview',
        detail: 'Please enable video to continue with the interview!'
      });
      return;
    }
    
    this.selectedSkillId = skillId;
    this.selectedSkillIdIndex = this.questionset.findIndex((item: any) => item.skillID == this.selectedSkillId);
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions[0]?.questionID;
    this.submitAnswer();
    
   
    if (!this.canProceedWithInterview()) {
      // Only show facial tracking terms if facial tracking is enabled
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
    this.startCountdown();
    
    
    if (this.isFacialTracking) {
      try {
        this.startTrackingComponentsWhenReady();
      } catch (error) {
          
      }
    }
  }

  setAnswer(questionid: any, answerid: any, data: any) {
    
    if (!questionid && !answerid) return
    if(this.apiresponse?.data?.tokenUsedCount > 0 && data?.isViewed){
      this.toastService.add({
        severity: 'error',
        summary: 'Error: Bot Interview',
        detail: 'This answer cannot be changed!'
      });
      return;
    }
    
    this.currentQuestionID = questionid;
    let ind: any = this.getSelectedSkillQuestion()?.questions.findIndex((e: any) => e?.questionID == questionid)
    const selectedSkillQuestion = this.getSelectedSkillQuestion();
    if (selectedSkillQuestion?.questions && ind >= 0 && ind < selectedSkillQuestion.questions.length) {
      selectedSkillQuestion.questions[ind].answer = answerid;
      
      if (answerid) {
        selectedSkillQuestion.questions[ind].submissionStatus = 'submitted-answered';
      } else {
        selectedSkillQuestion.questions[ind].submissionStatus = 'submitted-null';
      }
      this.cdr.detectChanges();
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
    this.submitAnswer();
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions?.[this.currentSelectedQuestion]?.questionID;
    this.submitAnswer();
    this.checkAllAnswerSubmitted()
    this.calculateSelectedSkillQuestionSubmittedAnswer()
    

  }


  finalSubmit() {
    this.showSubmitConfirmation = true;
  }
  confirmSubmit() {
    this.showSubmitConfirmation = false;
    this.interviewStarted = false;
    this.interviewCompleted = true;
    
    this.submitInterviewAndStopRecording();
  }
  cancelSubmit() {
    this.showSubmitConfirmation = false;
  }

    async submitInterviewAndStopRecording() {
  try {
    this.loadingService.showLoading();
    
    this.submitBotInterview();
    
    // Stop tracking system if enabled and send final violation data
    if (this.isFacialTracking) {
      try {
        this.stopProctoringSystem();
      } catch (error) {
        // Error stopping tracking system
      }
    }
    
    // Stop recording after tracking session is ended
    this.stopRecording().catch(error => {
      console.error('Error stopping recording:', error);
    });
    
    this.loadingService.hideLoading();
  } catch (error) {
    this.toastService.add({
      severity: 'error',
      summary: 'Upload Error',
      detail: 'Failed to complete interview submission'
    });
    this.loadingService.hideLoading();
  }
}

  terminateTest() {
    this.stopRecording()
  }

private mediaRecorder: MediaRecorder| null = null;;
private uploadId:string  = '';
private uploadKey: string = '';
private chunkIndex: number = 1;
private uploadedParts: { PartNumber: number, ETag: string }[] = [];
private pendingUploads: Promise<void>[] = [];
isRecording: boolean = false;
recordingStooppedByUser: boolean = false;

private bufferChunks: Blob[] = [];
private readonly MIN_CHUNK_SIZE = 5 * 1024 * 1024; 


  async startRecording() {
    try {
      let attempts = 0;
      const maxAttempts = 10;

      while (attempts < maxAttempts) {
        alert("📢 Please select **'Entire Screen'** and allow **microphone access** to continue.");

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

            this.stream = combinedStream;

            this.stream.getTracks().forEach(track => {
              track.onended = async () => {
                this.recordingStooppedByUser = true;
                alert("⚠️ Screen sharing was stopped. Uploading previous session and restarting...");
                await this.stopRecording();
                this.startRecording();
              };
            });

            break;
          }

          [...displayStream.getTracks(), ...micStream.getTracks()].forEach(track => track.stop());
          this.stream = null;

          if (!isEntireScreen) alert("⚠️ Please select **'Entire Screen'** (not window or tab).");
          if (!hasDisplayAudio || !hasMicAudio) alert("⚠️ Please allow both **system audio** and **microphone access**.");

          attempts++;

        } catch (err) {
          alert("⚠️ You must allow **screen and microphone access** to proceed.");
          this.stream = null;
          attempts++;
        }
      }

      if (!this.stream) {
        alert("❌ Unable to start screen sharing. Please try again.");
        return;
      }

      const fileName = `session-${Date.now()}.webm`;
      const initRes = await this.commonService.initiateMultipartUpload(fileName, this.interviewScheduleID).toPromise();
      this.uploadId = initRes.uploadId;
      this.uploadKey = initRes.key;

      this.chunkIndex = 1;
      this.uploadedParts = [];
      this.pendingUploads = [];
      this.bufferChunks = [];

      this.mediaRecorder = new MediaRecorder(this.stream, {
        mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
          ? 'video/webm;codecs=vp9,opus'
          : MediaRecorder.isTypeSupported('video/webm;codecs=h264,opus')
            ? 'video/webm;codecs=h264,opus'
            : 'video/webm',
        videoBitsPerSecond: 2500000, // 2.5 Mbps
        audioBitsPerSecond: 128000   // 128 Kbps
      });


      this.mediaRecorder.ondataavailable = async (event) => {
        if (event.data && event.data.size > 0) {
          // Clone the data to prevent it from being garbage collected
          const clonedData = new Blob([event.data], { type: 'video/webm' });
          this.bufferChunks.push(clonedData);

          // Use a larger minimum chunk size (10MB)
          const bufferedBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
          if (bufferedBlob.size >= 5 * 1024 * 1024) { // 5MB
            await this.uploadChunkToS3(bufferedBlob, this.chunkIndex++);
            // Keep last 1MB in buffer to ensure smooth transitions
            this.bufferChunks = this.bufferChunks.slice(-1);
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

        const completeRes = await this.commonService
          .completeMultipartUpload(this.uploadId, this.uploadKey, this.uploadedParts)
          .toPromise();

        if (this.recordingStooppedByUser) {
          alert('⚠️ Please do not stop recording manually. Restarting...');
          this.recordingStooppedByUser = false;
          this.startRecording();
        }
      };

      this.mediaRecorder.start(10000);
      this.isRecording = true;

    } catch (error) {
      this.toastService.add({
        severity: 'error',
        summary: 'Recording Error',
        detail: 'Failed to start recording. Please try again.'
      });
      
      // Clean up any partial streams
      if (this.stream) {
        this.stream.getTracks().forEach(track => track.stop());
        this.stream = null;
      }
      this.isRecording = false;
    }
  }

  private async stopRecording() {
    try {
      this.loadingService.showLoading();
      
      // Stop all tracks first
      if (this.stream) {
        this.stream.getTracks().forEach(track => {
          track.stop();
        });
      }

      // Stop media recorder if it's active
      if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
        // Wait for recorder to stop
        await new Promise<void>((resolve, reject) => {
          const timeout = setTimeout(() => {
            reject(new Error('MediaRecorder stop timeout'));
          }, 10000); // 10 second timeout
          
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

      // Upload any remaining chunks
      if (this.bufferChunks.length > 0) {
        const finalBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
        await this.uploadChunkToS3(finalBlob, this.chunkIndex++);
        this.bufferChunks = [];
      }

      // Wait for all uploads to complete
      await this.waitForAllChunksUploaded();

      // Complete multipart upload if we have parts and valid upload data
      if (this.uploadedParts.length > 0 && this.uploadId && this.uploadKey) {
        const completionSuccess = await this.attemptMultipartCompletion();
        if (!completionSuccess) {
          // Multipart completion failed, but recording was stopped successfully
        }
      } else {
        // No parts were uploaded or missing upload data - skipping multipart completion
      }

      this.isRecording = false;
      
    } catch (error) {
      this.toastService.add({
        severity: 'error',
        summary: 'Recording Error',
        detail: 'Error stopping recording: ' + (error as Error).message
      });
      throw error;
    } finally {
      this.loadingService.hideLoading();
      
      // Clean up
      this.stream = null;
      this.mediaRecorder = null;
      this.uploadId = '';
      this.uploadKey = '';
      this.chunkIndex = 1;
      this.uploadedParts = [];
      this.pendingUploads = [];
      this.bufferChunks = [];
    }
  }
  private async waitForAllChunksUploaded() {
    try {
      await Promise.all(this.pendingUploads);
      this.pendingUploads = [];
    } catch (error) {
      throw error;
    }
  }

  private async uploadChunkToS3(chunk: Blob, partNumber: number) {
    try {
      if (chunk.size === 0) {
        return;
      }

      const presignRes = await this.commonService
        .getPresignedUrl(this.uploadId, this.uploadKey, partNumber)
        .toPromise();

      const response = await fetch(presignRes.url, {
        method: 'PUT',
        body: chunk,
        headers: {
          'Content-Type': 'video/webm'
        }
      });

      if (!response.ok) {
        throw new Error(`Upload failed with status ${response.status}: ${response.statusText}`);
      }

      const etag = response.headers.get('ETag')?.replace(/"/g, '');
      if (!etag) {
        throw new Error('No ETag received from S3');
      }

      // Only add to uploadedParts if we have valid data
      if (partNumber > 0 && etag && etag.length > 0) {
        this.uploadedParts.push({ PartNumber: partNumber, ETag: etag });
      }
      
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
    this.selectedSkillId = this.questionset[skillIndex]?.skillID;
    this.currentSelectedQuestion = 0;
    this.calculateSelectedSkillQuestionSubmittedAnswer();
    
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions[0]?.questionID;
    
    // Check if user can proceed with interview
    if (!this.canProceedWithInterview()) {
      // Only show facial tracking terms if facial tracking is enabled
      if (this.isFacialTracking) {
        this.showFacialTrackingTerms = true;
        // Fetch facial tracking terms and conditions if not already fetched
        if (!this.facialTrackingTermsContent) {
          this.commonService.getTermsAndConditions('FacialTracking')
            .subscribe((res: any) => {
              if (res?.data?.termsAndConditions) {
                this.facialTrackingTermsContent = res.data.termsAndConditions;
              } else {
                // No terms from API, show empty state
                this.facialTrackingTermsContent = '';
              }
              // Process the terms into rules
              this.processTermsIntoRules();
            }, (error) => {
              // If error fetching facial tracking terms, show empty state
              this.facialTrackingTermsContent = '';
              // Process the terms into rules
              this.processTermsIntoRules();
            });
        } else {
          // Terms already fetched, just process them
          this.processTermsIntoRules();
        }
      }
      return;
    }
    
    if (!this.interviewStarted) {
      this.interviewStarted = true;
      this.startCountdown();
    }
  }

  startInterviewFromModule() {
    if (!this.checkCameraStatus()) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error: Bot Interview',
        detail: 'Please enable video to continue with the interview!'
      });
      return;
    }
    
    // Check if user can proceed with interview
    if (!this.canProceedWithInterview()) {
      // Only show facial tracking terms if facial tracking is enabled
      if (this.isFacialTracking) {
        this.showFacialTrackingTerms = true;
        // Fetch facial tracking terms and conditions if not already fetched
        if (!this.facialTrackingTermsContent) {
          this.commonService.getTermsAndConditions('FacialTracking')
            .subscribe((res: any) => {
              if (res?.data?.termsAndConditions) {
                this.facialTrackingTermsContent = res.data.termsAndConditions;
              } else {
                // No terms from API, show empty state
                this.facialTrackingTermsContent = '';
              }
              // Process the terms into rules
              this.processTermsIntoRules();
            }, (error) => {
              // If error fetching facial tracking terms, show empty state
              this.facialTrackingTermsContent = '';
              // Process the terms into rules
              this.processTermsIntoRules();
            });
        } else {
          // Terms already fetched, just process them
          this.processTermsIntoRules();
        }
      }
      return;
    }
    
    this.interviewStarted = true;
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions[0]?.questionID;
    this.submitAnswer();
    this.startCountdown();
  }

  getAnsweredCount(skillData: any): number {
    if (!skillData?.questions) return 0;
    return skillData.questions.filter((question: any) => question.answer !== null && question.answer !== undefined).length;
  }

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

  goToQuestion(questionIndex: number) {
    if (questionIndex >= 0 && questionIndex < this.getSelectedSkillQuestion()?.questions?.length) {
      this.currentSelectedQuestion = questionIndex;
      this.currentQuestionID = this.getSelectedSkillQuestion()?.questions[questionIndex]?.questionID;
      this.submitAnswer();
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
    if(this.apiresponse?.data?.tokenUsedCount > 0 && answer?.isViewed) return;
    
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
            selectedSkillQuestion.questions[ind].submissionStatus = 'submitted-null';
          } else {
            selectedSkillQuestion.questions[ind].submissionStatus = 'submitted-answered';
          }
          this.cdr.detectChanges();
        }
      }, error: (err: any) => {
        if (isPlatformBrowser(this.platformId)) {
          if (isPlatformBrowser(this.platformId)) {
            if(err.status == 401){
                  this.loadingService.hideLoading()
                  this.rotuer.navigate(['/home']);
                   // Bot interview submit failed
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
    this.submitAnswer();
    this.commonService.submitbotinterview(this.token).subscribe({
      next: (res: any) => {
        if(res.success) {
          if(!this.timerExpired){
            this.interviewCompleted = true;
            this.selectedSkillId = null
            this.currentSelectedQuestion = 0
          }
        } else {
          this.selectedSkillId = null
            this.currentSelectedQuestion = 0
            if (isPlatformBrowser(this.platformId)) {
              this.toastService.add({
                severity: 'error',
                summary: 'Error: Bot Interview',
                detail: res.message
              });
            }
        }
      }, error: (err: any) => {
        if (isPlatformBrowser(this.platformId)) {
          if(err.status == 401){
            this.loadingService.hideLoading();
            this.stopCamera();
            this.stopRecording().catch(error => {
              // Failed to stop recording
            });
            this.rotuer.navigate(['/home']);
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
            this.toastService.add({
              severity: 'error',
              summary: 'Error: Bot Interview',
              detail: this.userService.getErrorMassage()
            });
          }
        }
      }
    })
  }

  onInterviewCompleted(){
    this.interviewCompleted = false;
    this.stopCamera();
    
    // Stop tracking system if enabled and send final violation data
    if (this.isFacialTracking) {
      try {
        this.stopProctoringSystem();
      } catch (error) {
        // Error stopping tracking system
      }
    }
    
    // Stop recording after tracking session is ended
    this.stopRecording().catch(error => {
      // Error stopping recording
    });
    
    this.loadingService?.hideLoading?.();
    this.rotuer.navigateByUrl('/home');
  }

  stopCamera() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.videoElement.nativeElement.srcObject = null;
      this.stream = null;
      this.isCameraOn = false;
    }
  }

  onTimeExpired(){
    this.timerExpired = false;
    this.stopCamera();
    
    // Stop tracking system if enabled and send final violation data
    if (this.isFacialTracking) {
      try {
        this.stopProctoringSystem();
      } catch (error) {
        // Error stopping tracking system
      }
    }
    
    // Stop recording after tracking session is ended
    this.stopRecording().catch(error => {
      // Error stopping recording
    });
    
    this.loadingService?.hideLoading?.();
    this.rotuer.navigateByUrl('/home');
  }

  // ==================== TRACKING SYSTEM EVENT HANDLERS ====================
  
  onTrackingViolation(violation: any): void {
    // Handle tracking violations
  }

  onTrackingWarning(warning: string): void {
    // Handle tracking warnings
  }

  onTrackingStatusChanged(status: any): void {
    // Handle tracking status changes
  }

  // ==================== TRACKING SYSTEM MANAGEMENT ====================
  
  private startProctoringSystem(): void {
    // Initialize tracking system components
    if (this.trackingIntegration) {
      this.trackingIntegration.initializeProctoringSystem();
    }
  }
  
  private stopProctoringSystem(): void {
    // Stop tracking system components
    if (this.trackingIntegration) {
      try {
        // End the tracking session and send final violation data
        this.trackingIntegration.endSession();
      } catch (error) {
        // Error ending tracking session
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

  padZero(value: number): string {
    return value < 10 ? '0' + value : value.toString();
  }

  triggerTimerEndEvent() {
    this.timerExpired = true;
  }

  isLastQuestion(): boolean{
    if(this.lastQuestion?.questionID == this.questionset[this.selectedSkillIdIndex]?.questions[this.currentSelectedQuestion]?.questionID){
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

  // ==================== RECORDING DIAGNOSTICS ====================
  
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

  /**
   * Validate upload data before attempting multipart completion
   */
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
      // Validate each part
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

  /**
   * Attempt to complete multipart upload with enhanced error handling
   */
  private async attemptMultipartCompletion(): Promise<boolean> {
    try {
      // Validate upload data first
      const validation = this.validateUploadData();
      if (!validation.isValid) {
        return false;
      }
      
      // Filter out any potentially invalid parts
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
      
      if (validParts.length !== this.uploadedParts.length) {
        // Filtered invalid parts
      }
      
      // Sort parts by PartNumber to ensure correct order
      validParts.sort((a, b) => a.PartNumber - b.PartNumber);
      
      // Try different payload formats if the standard one fails
      const success = await this.tryDifferentPayloadFormats(validParts);
      
      if (success) {
        return true;
      } else {
        return false;
      }
      
    } catch (completeError) {
      return false;
    }
  }

  /**
   * Try different payload formats for multipart completion
   */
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
        const completeRes = await this.commonService
          .completeMultipartUpload(format.payload.uploadId, format.payload.key, format.payload.parts)
          .toPromise();
        
          return true;
        
      } catch (error) { 
        if (error && typeof error === 'object') {
          const errorObj = error as any;
          
          
          // If we get a different error than 400, it might mean the format is correct but there's another issue
          if (errorObj.status !== 400) {
           
          }
        }
      }
      
      // Wait a bit between attempts
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    return false;
  }

  public diagnoseRecordingIssues(): string[] {
    const issues: string[] = [];
    
    // Check stream status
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
    
    // Check MediaRecorder status
    if (!this.mediaRecorder) {
      issues.push('❌ MediaRecorder not initialized');
    } else if (this.mediaRecorder.state === 'inactive') {
      issues.push('❌ MediaRecorder is inactive');
    } else if (this.mediaRecorder.state === 'recording' && !this.isRecording) {
      issues.push('❌ MediaRecorder is recording but isRecording flag is false');
    }
    
    // Check video element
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
    
    // Check upload status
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
      
      
      // Stop current recording if active
      if (this.isRecording) {
        await this.stopRecording();
      }
      
      // Wait a moment for cleanup
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Restart recording
      await this.startRecording();
      
    } catch (error) {
     
      this.toastService.add({
        severity: 'error',
        summary: 'Recording Error',
        detail: 'Failed to restart recording: ' + (error as Error).message
      });
    }
  }

  /**
   * Update facial tracking flag dynamically
   */
  public updateFacialTracking(enabled: boolean): void {
    this.isFacialTracking = enabled;
    
    
    // Update tracking integration component if available
    if (this.trackingIntegration) {
      this.trackingIntegration.updateFacialTracking(enabled);
    }
  }

  /**
   * Handle tracking violation events
   */
  /**
   * Test if the multipart completion API endpoint is accessible
   */
  public async testMultipartCompletionAPI(): Promise<boolean> {
    try {
      
      
      // Create a minimal test payload
      const testPayload = {
        uploadId: 'test-upload-id',
        key: 'test-key',
        parts: [{ PartNumber: 1, ETag: 'test-etag' }]
      };
      
      
      
      // This will likely fail with a 400, but we can check if the endpoint is reachable
      const response = await this.commonService
        .completeMultipartUpload(testPayload.uploadId, testPayload.key, testPayload.parts)
        .toPromise();
      
      
      return true;
      
    } catch (error) {
      
      
      // Check if it's a 400 error (expected for invalid test data)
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

  /**
   * Test different payload formats to identify the correct one for the API
   */
  public async testPayloadFormats(): Promise<void> {

    
    const testFormats = [
      {
        name: 'Standard format',
        payload: {
          uploadId: 'test-upload-id',
          key: 'test-key',
          parts: [{ PartNumber: 1, ETag: 'test-etag' }]
        }
      },
      {
        name: 'With interviewScheduleID',
        payload: {
          uploadId: 'test-upload-id',
          key: 'test-key',
          parts: [{ PartNumber: 1, ETag: 'test-etag' }],
          interviewScheduleID: this.interviewScheduleID
        }
      },
      {
        name: 'With token',
        payload: {
          uploadId: 'test-upload-id',
          key: 'test-key',
          parts: [{ PartNumber: 1, ETag: 'test-etag' }],
          token: this.token
        }
      },
      {
        name: 'Minimal parts format',
        payload: {
          uploadId: 'test-upload-id',
          key: 'test-key',
          parts: [{ PartNumber: 1, ETag: 'test-etag' }]
        }
      }
    ];
    
    for (const format of testFormats) {
      try {
        
        
        // Note: This will likely fail, but we're testing the format
        await this.commonService
          .completeMultipartUpload(format.payload.uploadId, format.payload.key, format.payload.parts)
          .toPromise();
        
        
        
      } catch (error) {
       
        
        if (error && typeof error === 'object') {
          const errorObj = error as any;
          
        }
      }
      
      // Wait a bit between tests
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  /**
   * Get detailed information about the current upload state
   */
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
 
  public getComponentReference(): any {
    return this;
  }
}

