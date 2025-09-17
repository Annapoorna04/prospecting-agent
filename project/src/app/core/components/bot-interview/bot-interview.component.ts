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
import { firstValueFrom } from 'rxjs';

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
  private cameraStream: MediaStream | null = null; // Separate stream for camera
  private screenStream: MediaStream | null = null; // Separate stream for screen recording
  private isScreenSharingActive: boolean = false; // Track if screen sharing is already active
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
  
  // Video conversion settings
  enableVideoConversion: boolean = true; // Flag to enable/disable video conversion

  @HostListener('window:beforeunload', ['$event'])
  unloadNotification($event: any): void {
    // For page refresh, we need to use synchronous methods to ensure capture
    this.synchronousRecordingCapture();
    
    // Stop recording and ensure cleanup
    this.stopRecording();
    
    // Don't show any warning - just let the page close normally
  }

  @HostListener('window:pagehide', ['$event'])
  onPageHide($event: any): void {
    // Handle page hide event (when user navigates away or closes tab)
    this.synchronousRecordingCapture();
  }

  @HostListener('window:visibilitychange', ['$event'])
  onVisibilityChange($event: any): void {
    // Handle when page becomes hidden (user switches tabs or minimizes)
    if (document.hidden && this.isRecording) {
      // Capture recording immediately when page becomes hidden
      this.synchronousRecordingCapture();
    }
  }

  @HostListener('window:unload', ['$event'])
  onUnload($event: any): void {
    // Final cleanup when page is actually unloading
    this.synchronousRecordingCapture();
  }

  /**
   * Force upload any remaining recording data when user closes panel or refreshes page
   * This method runs silently in the background to capture ALL user actions
   */
  // private async forceUploadRecordingOnUnload(): Promise<void> {
  //   try {
  //     // Only proceed if we're actually recording
  //     if (!this.isRecording || !this.mediaRecorder) {
  //       return;
  //     }
  //     // Stop the media recorder if it's still recording
  //     if (this.mediaRecorder.state === 'recording') {
  //       this.mediaRecorder.stop();
        
  //       // Wait for the onstop event to complete
  //       await new Promise<void>((resolve) => {
  //         const originalOnStop = this.mediaRecorder!.onstop;
  //         this.mediaRecorder!.onstop = () => {
  //           if (originalOnStop && this.mediaRecorder) {
  //             originalOnStop.call(this.mediaRecorder, new Event('stop'));
  //           }
  //           resolve();
  //         };
          
  //         // Set a timeout in case the onstop event doesn't fire
  //         setTimeout(() => resolve(), 2000);
  //       });
  //     }

  //     // Upload any remaining chunks in buffer
  //     if (this.bufferChunks.length > 0) {
  //       const finalBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
  //       await this.uploadChunkToS3(finalBlob, this.chunkIndex++);
  //       this.bufferChunks = [];
  //     }

  //     // Wait for all pending uploads to complete
  //     await this.waitForAllChunksUploaded();

  //     // Complete multipart upload if we have parts
  //     if (this.uploadedParts.length > 0 && this.uploadId && this.uploadKey) {
  //       await this.attemptMultipartCompletion();
  //     }

  //     // Also try to upload using the direct recording API as backup
  //     await this.uploadRecordingBackup();


  //   } catch (error) {
      
  //     // Try backup upload method silently
  //     try {
  //       await this.uploadRecordingBackup();
  //     } catch (backupError) {
       
  //     }
  //   }
  // }

  /**
   * Backup method to upload recording using direct API
   * This runs silently to ensure ALL user actions are captured
   */
  // private async uploadRecordingBackup(): Promise<void> {
  //   try {
  //     if (!this.isRecording || this.bufferChunks.length === 0) {
  //       return;
  //     }

  //     // Create a blob from remaining chunks
  //     const recordingBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
      
  //     // Create form data with additional metadata
  //     const formData = new FormData();
  //     formData.append('file', recordingBlob, `session-${Date.now()}.webm`);
  //     formData.append('interviewScheduleID', this.interviewScheduleID.toString());
  //     formData.append('token', this.token);
  //     formData.append('uploadType', 'emergency');
  //     formData.append('captureType', 'silent');
  //     formData.append('userAction', 'page_close_or_refresh');
  //     formData.append('timestamp', new Date().toISOString());

  //     // Use the direct upload API silently
  //     await firstValueFrom(this.commonService.uploadRcordingToS3(formData));
      
    

  //   } catch (error) {
     
  //   }
  // }

  /**
   * Synchronous recording capture for immediate execution during page refresh/close
   * This method uses synchronous techniques to ensure recording is captured
   */
  private synchronousRecordingCapture(): void {
    try {
      if (!this.isRecording || !this.mediaRecorder) {
        return;
      }

     

      // Use sendBeacon for reliable data transmission during page unload
      // Note: Conversion is async, so we'll store original WebM for emergency backup
      //this.sendRecordingViaBeacon();

      // Also try to send via synchronous XMLHttpRequest as backup
      // Note: Conversion is async, so we'll store original WebM for emergency backup
      //this.sendRecordingViaSyncXHR();

      // Store recording data in sessionStorage as additional backup
      this.storeRecordingInSessionStorage();

      

    } catch (error) {
     
    }
  }

  /**
   * Send recording data using sendBeacon API (most reliable for page unload)
   */
  private async sendRecordingViaBeacon(): Promise<void> {
    try {
      if (this.bufferChunks.length === 0) {
        return;
      }

      const recordingBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
      
      // Convert to MP4 before sending
      let finalBlob: Blob;
      try {
        finalBlob = await this.videoConversionService.convertWebMToMP4(recordingBlob);
      } catch (conversionError) {
        // If conversion fails, use original WebM blob
        finalBlob = recordingBlob;
      }
      
      // Create form data
      const formData = new FormData();
      formData.append('file', finalBlob, `session-${Date.now()}.${finalBlob.type === 'video/mp4' ? 'mp4' : 'webm'}`);
      formData.append('interviewScheduleID', this.interviewScheduleID.toString());
      formData.append('token', this.token);
      formData.append('uploadType', 'beacon');
      formData.append('captureType', 'synchronous');
      formData.append('userAction', 'page_refresh_or_close');
      formData.append('timestamp', new Date().toISOString());

      // Use sendBeacon for reliable transmission during page unload
      const success = navigator.sendBeacon(
        `${this.commonService.aggBaseUrl}/ScheduleInterview/uploadrcordingtoS3`,
        formData
      );

    } catch (error) {
    
    }
  }

  /**
   * Send recording data using synchronous XMLHttpRequest as backup
   */
  private async sendRecordingViaSyncXHR(): Promise<void> {
    try {
      if (this.bufferChunks.length === 0) {
        return;
      }

      const recordingBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
      
      // Convert to MP4 before sending
      let finalBlob: Blob;
      try {
        finalBlob = await this.videoConversionService.convertWebMToMP4(recordingBlob);
      } catch (conversionError) {
        // If conversion fails, use original WebM blob
        finalBlob = recordingBlob;
      }
      
      // Create form data
      const formData = new FormData();
      formData.append('file', finalBlob, `session-${Date.now()}.${finalBlob.type === 'video/mp4' ? 'mp4' : 'webm'}`);
      formData.append('interviewScheduleID', this.interviewScheduleID.toString());
      formData.append('token', this.token);
      formData.append('uploadType', 'sync_xhr');
      formData.append('captureType', 'synchronous');
      formData.append('userAction', 'page_refresh_or_close');
      formData.append('timestamp', new Date().toISOString());

      // Use synchronous XMLHttpRequest
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${this.commonService.aggBaseUrl}/ScheduleInterview/uploadrcordingtoS3`, false); // false = synchronous
      xhr.send(formData);

      if (xhr.status === 200) {
       
      } else {
       
      }

    } catch (error) {
     
    }
  }

  /**
   * Store recording data in sessionStorage as additional backup
   */
  private storeRecordingInSessionStorage(): void {
    try {
      if (this.bufferChunks.length === 0) {
        return;
      }

      const recordingBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
      
      // Convert blob to base64 for storage
      const reader = new FileReader();
      reader.onload = () => {
        const base64Data = reader.result as string;
        
        // Store in sessionStorage
        const recordingData = {
          data: base64Data,
          interviewScheduleID: this.interviewScheduleID,
          token: this.token,
          timestamp: new Date().toISOString(),
          uploadType: 'session_storage_backup',
          captureType: 'synchronous'
        };

        sessionStorage.setItem('emergency_recording_backup', JSON.stringify(recordingData));
       
      };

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
  ) {
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.document.addEventListener('visibilitychange', this.handleBrowserEvents);
      window.addEventListener('keydown', this.handleBrowserEvents);
      window.addEventListener('paste', this.handlePasteEvent);
      
      // Pre-initialize FFmpeg for better performance
      this.videoConversionService.preInitializeFFmpeg().catch(error => {
        // FFmpeg pre-initialization failed, but conversion will be attempted later
      });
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
    
    // Check for overlapping elements after a delay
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
      const icon = this.iconSeq[i] ?? this.iconSeq[this.iconSeq.length - 1];
      return { text, icon: icon.src, alt: icon.alt };
    });
  }

  trackByText = (_: number, r: RuleUI) => r.text;

  trackByQuestionIndex = (index: number, item: any) => index;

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
    
    // Reset timer flags
    this.timerStarted = false;
    this.interviewStarted = false;
    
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
    
    // Stop camera stream
    if (this.cameraStream) {
      this.cameraStream.getTracks().forEach(track => track.stop());
      this.cameraStream = null;
    }
    
    // Reset screen sharing flag
    this.isScreenSharingActive = false;
    
    // Reset facial tracking terms
    this.resetFacialTrackingTerms();
    
    // Clean up video conversion service
    this.videoConversionService.cleanup().catch(error => {
      // Error cleaning up video conversion service
    });
    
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
            // Wait a bit more for the view to be fully ready
            setTimeout(async () => {
              await this.setupDevicesid();
            }, 2000);
          }
          
         
          if (this.interviewStarted && !this.interval && !this.timerStarted) {
            this.startCountdown();
            this.timerStarted = true;
          }
        }
      }, error: (err: any) => {
        if (isPlatformBrowser(this.platformId)) {
          if(err.status == 401){
           
                this.loadingService.hideLoading()
                
                // Force hard refresh to clear any remaining recording indicators
                if (isPlatformBrowser(this.platformId)) {
                  window.location.href = '/home';
                } else {
                this.rotuer.navigate(['/home']);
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
    })
  }

  fetchQuestionSet(apiresponse: any) {
    this.apiresponse = apiresponse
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
    let questionSetLength = this.questionset.length - 1
    if (this.selectedSkillIdIndex < questionSetLength) {
      this.selectedSkillIdIndex = this.selectedSkillIdIndex + 1
    } else {
      this.selectedSkillIdIndex = this.leftOutQuestionSkillsetIndex
    }
    this.stepperClick(this.selectedSkillIdIndex)
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions[0]?.questionID

  }

  async setupDevicesid() {
    // Wait for video element to be available
    let attempts = 0;
    const maxAttempts = 15; // Increased attempts
    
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
      // Request camera access with specific constraints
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
        
        // Set the stream as the video source
        videoElement.srcObject = this.cameraStream;
        
        // Wait for the video to be ready with increased timeout
        await new Promise<void>((resolve, reject) => {
          const timeout = setTimeout(() => {
            reject(new Error('Video element timeout - taking too long to load'));
          }, 15000); // Increased timeout to 15 seconds

          videoElement.onloadedmetadata = () => {
            clearTimeout(timeout);
            resolve();
          };

          videoElement.onerror = () => {
            clearTimeout(timeout);
            reject(new Error('Video element error'));
          };
        });

        // Configure video element
        videoElement.play().catch((error: any) => {
          this.toastService.add({
            severity: 'warn',
            summary: 'Camera Warning',
            detail: 'Video playback failed, but camera is active. Please check browser permissions.'
          });
        });
        
        videoElement.controls = false;
        videoElement.style.transform = 'scaleX(-1)';
        videoElement.muted = true; // Mute to avoid feedback
        
        this.isCameraOn = true;
        this.cdr.detectChanges();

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
    if (!this.cameraStream) {
      return false;
    }
    const videoTracks = this.cameraStream.getVideoTracks();
    const hasVideoTrack = videoTracks.length > 0 && videoTracks[0].readyState === 'live';
    
    // Also check if video element has content
    if (hasVideoTrack && this.videoElement?.nativeElement) {
      const video = this.videoElement.nativeElement;
      const hasVideoContent = video.videoWidth > 0 && video.videoHeight > 0;
      return hasVideoContent;
    }
    
    return hasVideoTrack;
  }

  // Method to manually retry camera setup
  async retryCameraSetup() {
    try {
      this.loadingService.showLoading();
      
      // Stop existing camera if any
      if (this.cameraStream) {
        this.stopCamera();
      }
      
      // Wait a moment for cleanup
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Retry camera setup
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

  // Public method to manually trigger camera setup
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

  // Debug method to check camera status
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

  // Method to check if screen sharing is already active
  isScreenSharingAlreadyActive(): boolean {
    return this.isScreenSharingActive && this.screenStream !== null && this.screenStream.active;
  }

  // Method to start screen recording only if not already active
  async startScreenRecordingIfNeeded() {
    if (!this.isScreenSharingAlreadyActive()) {
      await this.startRecording();
    }
  }

  interviewStarted = false
  timerStarted = false // Add flag to track if timer has been started

    startInterview() {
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
    
    // Only start countdown if timer hasn't been started yet
    if (!this.timerStarted) {
      this.startCountdown();
      this.timerStarted = true;
    }
    
    this.interviewStarted = true
    this.selectedSkillIdIndex = this.questionset.findIndex((item: any) => item.skillID == this.selectedSkillId)
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions[0]?.questionID
    this.submitAnswer();
    
    // Start screen recording functionality (camera will be set up during screen sharing)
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
    this.startScreenRecordingIfNeeded()
    this.interviewStarted = true;
    
    // Start countdown timer for both facial tracking and non-facial tracking interviews
    if (!this.timerStarted) {
      this.startCountdown();
      this.timerStarted = true;
    }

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
        
        // Only start countdown if timer hasn't been started yet
        if (!this.timerStarted) {
        this.startCountdown();
          this.timerStarted = true;
        }
        
        // Start screen recording functionality (camera will be set up during screen sharing)
        this.startScreenRecordingIfNeeded();
        
        if (this.isFacialTracking) {
          try {
            this.startProctoringSystem();
          } catch (error) {
            // Error starting proctoring system
          }
          try {
            this.startTrackingComponentsWhenReady();
          } catch (error) {
            // Error starting tracking components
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
    this.selectedSkillId = skillId;
    this.selectedSkillIdIndex = this.questionset.findIndex((item: any) => item.skillID == this.selectedSkillId);
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions[0]?.questionID;
    this.submitAnswer();
    
    // Check component status after skill selection
    setTimeout(() => {
      this.checkComponentStatus();
    }, 500);
    
    // Check if user can proceed with interview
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
    
    // Only start countdown if timer hasn't been started yet
    if (!this.timerStarted) {
    this.startCountdown();
      this.timerStarted = true;
    }
    
    // Start screen recording functionality (camera will be set up during screen sharing)
    this.startScreenRecordingIfNeeded();
    
    if (this.isFacialTracking) {
      try {
        this.startTrackingComponentsWhenReady();
      } catch (error) {
          
      }
    }
  }

  // Handle answer click - removed debug alert
  debugClick(questionId: any, optionId: any, data: any, event?: any) {
    // Call the actual handler directly without debug popup
    this.handleAnswerClick(questionId, optionId, data, event);
  }

  // Safe method to handle answer selection
  handleAnswerClick(questionId: any, optionId: any, data: any, event?: any) {
    // Prevent any default behavior and stop propagation
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
        
    // Check if answer can be changed
    if(this.apiresponse?.data?.tokenUsedCount > 0 && data?.isViewed){
      
      this.toastService.add({
        severity: 'error',
        summary: 'Error: Bot Interview',
        detail: 'This answer cannot be changed!'
      });
      return;
    }
    
    // Call setAnswer directly without delay - this will automatically submit the answer
    this.setAnswer(questionId, optionId, data);
    
    // Force change detection to update the UI immediately
    this.cdr.detectChanges();
    
    // Also run in NgZone to ensure proper updates
    this.ngZone.run(() => {
      this.cdr.detectChanges();
    });
  }

  setAnswer(questionid: any, answerid: any, data: any) {
   
    if (!questionid && !answerid) {
      
      return;
    }
    
    if(this.apiresponse?.data?.tokenUsedCount > 0 && data?.isViewed){
      
      this.toastService.add({
        severity: 'error',
        summary: 'Error: Bot Interview',
        detail: 'This answer cannot be changed!'
      });
      return;
    }
    
    // Update current question ID
    this.currentQuestionID = questionid;
    
    // Find the question index using the passed questionid parameter
    let ind: any = this.getSelectedSkillQuestion()?.questions.findIndex((e: any) => e?.questionID == questionid);
    
    
    const selectedSkillQuestion = this.getSelectedSkillQuestion();
    if (selectedSkillQuestion?.questions && ind >= 0 && ind < selectedSkillQuestion.questions.length) {
      
      
      // Update the answer
      selectedSkillQuestion.questions[ind].answer = answerid;
      
      // Update submission status
      if (answerid) {
        selectedSkillQuestion.questions[ind].submissionStatus = 'submitted-answered';
      } else {
        selectedSkillQuestion.questions[ind].submissionStatus = 'submitted-null';
      }
      
      
      
      // Force change detection to update the UI
      this.cdr.detectChanges();
      
      // Also run in NgZone to ensure proper updates
      this.ngZone.run(() => {
        this.cdr.detectChanges();
      });
      
      // Update the answered count
      this.calculateSelectedSkillQuestionSubmittedAnswer();
      
      // Additional change detection after a short delay to ensure UI updates
      setTimeout(() => {
        this.cdr.detectChanges();
      }, 100);
      
      // Automatically submit the answer after setting it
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
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions?.[this.currentSelectedQuestion]?.questionID;
    this.checkAllAnswerSubmitted()
    this.calculateSelectedSkillQuestionSubmittedAnswer()
    

  }


  finalSubmit() {
    this.showSubmitConfirmation = true;
  }
  confirmSubmit() {
    this.showSubmitConfirmation = false;
    
    // Start the upload and multipart complete process
    this.submitInterviewAndStopRecording();
  }
  cancelSubmit() {
    this.showSubmitConfirmation = false;
  }

    async submitInterviewAndStopRecording() {
  try {
    this.loadingService.showLoading();
    
    console.log('Starting interview submission process...');
    
    // Show progress message
    this.toastService.add({
      severity: 'info',
      summary: 'Uploading Recording',
      detail: 'Please wait while we upload your recording...'
    });
    
    // First, ensure all chunks are uploaded and multipart upload is completed
    const multipartCompleteSuccess = await this.ensureAllChunksUploadedAndComplete();
    
    if (multipartCompleteSuccess) {
      console.log('Multipart upload completed successfully, proceeding with interview submission');
      
      // Submit the interview
      this.submitBotInterview();
      
      // Stop tracking system if enabled and send final violation data
      if (this.isFacialTracking) {
        try {
          this.stopProctoringSystem();
        } catch (error) {
          console.error('Error stopping tracking system:', error);
        }
      }
      
      // Stop recording after tracking session is ended
      await this.stopRecording();
      
      // Show success and exit popup
      this.interviewStarted = false;
      this.interviewCompleted = true;
      
      console.log('Interview submission process completed successfully');
      this.loadingService.hideLoading();
      
      // Show success message
      this.toastService.add({
        severity: 'success',
        summary: 'Interview Submitted',
        detail: 'Your interview has been submitted successfully!'
      });
      
    } else {
      console.error('Multipart upload failed, cannot proceed with interview submission');
      
      // Show retry option
      this.toastService.add({
        severity: 'error',
        summary: 'Upload Failed',
        detail: 'Failed to upload recording. Please try again.',
        life: 10000
      });
      
      // Reset interview state to allow retry
      this.interviewStarted = true;
      this.interviewCompleted = false;
      
      this.loadingService.hideLoading();
    }
    
  } catch (error) {
    console.error('Error in interview submission process:', error);
    this.toastService.add({
      severity: 'error',
      summary: 'Upload Error',
      detail: 'Failed to complete interview submission: ' + (error as Error).message
    });
    this.loadingService.hideLoading();
  }
}

  terminateTest() {
    this.stopRecording()
  }

  /**
   * Ensure all chunks are uploaded and multipart upload is completed
   * This method is called before submitting the interview
   * @returns Promise<boolean> - true if multipart upload completed successfully, false otherwise
   */
  private async ensureAllChunksUploadedAndComplete(): Promise<boolean> {
    try {
      console.log('Ensuring all chunks are uploaded and multipart upload is completed...');
      
      // Temporarily disable video conversion for final uploads to ensure they complete
      const originalConversionSetting = this.enableVideoConversion;
      this.enableVideoConversion = false;
      console.log('Temporarily disabled video conversion for final uploads');
      
      try {
        // Upload any remaining chunks in buffer
        if (this.bufferChunks.length > 0) {
          console.log(`Uploading ${this.bufferChunks.length} remaining chunks...`);
          const finalBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
          await this.uploadChunkToS3(finalBlob, this.chunkIndex++);
          this.bufferChunks = [];
        }

        // Wait for all pending uploads to complete
        console.log(`Waiting for ${this.pendingUploads.length} pending uploads to complete...`);
        await this.waitForAllChunksUploaded();

        // Complete multipart upload if we have parts
        if (this.uploadedParts.length > 0 && this.uploadId && this.uploadKey) {
          console.log(`Completing multipart upload with ${this.uploadedParts.length} parts...`);
          const completionSuccess = await this.attemptMultipartCompletion();
          if (completionSuccess) {
            console.log('Multipart upload completed successfully');
            return true;
          } else {
            console.error('Multipart upload completion failed');
            return false;
          }
        } else {
          console.warn('No parts to complete multipart upload or missing upload data');
          return false;
        }
      } finally {
        // Restore original conversion setting
        this.enableVideoConversion = originalConversionSetting;
        console.log('Restored video conversion setting');
      }
      
    } catch (error) {
      console.error('Error ensuring all chunks are uploaded:', error);
      return false;
    }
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
private readonly MIN_CHUNK_SIZE = 5 * 1024 * 1024; // 5MB minimum as per AWS S3 multipart upload requirements 


  async startRecording() {
    // If screen sharing is already active, don't request permissions again
    if (this.isScreenSharingActive && this.screenStream && this.screenStream.active) {
      return;
    }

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

            this.screenStream = combinedStream;

            this.screenStream.getTracks().forEach(track => {
              track.onended = async () => {
                this.recordingStooppedByUser = true;
                this.isScreenSharingActive = false; // Reset flag when sharing stops
                alert("⚠️ Screen sharing was stopped. Uploading previous session and restarting...");
                await this.stopRecording();
                this.startRecording();
              };
            });

            this.isScreenSharingActive = true; // Set flag when screen sharing is active
            
            // Setup camera only once when screen sharing starts
            await this.setupDevicesid();
            
            break;
          }

          [...displayStream.getTracks(), ...micStream.getTracks()].forEach(track => track.stop());
          this.screenStream = null;

          if (!isEntireScreen) alert("⚠️ Please select **'Entire Screen'** (not window or tab).");
          if (!hasDisplayAudio || !hasMicAudio) alert("⚠️ Please allow both **system audio** and **microphone access**.");

          attempts++;

        } catch (err) {
          alert("⚠️ You must allow **screen and microphone access** to proceed.");
          this.stream = null;
          attempts++;
        }
      }

      if (!this.screenStream) {
        alert("❌ Unable to start screen sharing. Please try again.");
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

      // Configure MediaRecorder for optimal WebM recording that converts well to MP4
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
        ? 'video/webm;codecs=vp8'
        : 'video/webm';

      this.mediaRecorder = new MediaRecorder(this.screenStream, {
        mimeType: mimeType,
        videoBitsPerSecond: 2000000, // 2 Mbps - optimized for conversion
        audioBitsPerSecond: 128000   // 128 kbps audio
      });


      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          console.log(`Received data chunk, size: ${event.data.size} bytes`);
          // Clone the data to prevent it from being garbage collected
          const clonedData = new Blob([event.data], { type: 'video/webm' });
          this.bufferChunks.push(clonedData);

          // Use a larger minimum chunk size (7MB)
          const bufferedBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
          console.log(`Buffer size: ${bufferedBlob.size} bytes, chunks: ${this.bufferChunks.length}`);
          
          if (bufferedBlob.size >= 7 * 1024 * 1024) { // 7MB
            console.log(`Buffer reached 7MB, uploading chunk ${this.chunkIndex}`);
            // Upload chunk asynchronously without blocking the MediaRecorder
            this.uploadChunkToS3Async(bufferedBlob, this.chunkIndex++);
            // Clear buffer completely to prevent flickering - no overlap needed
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

        if (this.recordingStooppedByUser) {
          alert('⚠️ Please do not stop recording manually. Restarting...');
          this.recordingStooppedByUser = false;
          this.startRecording();
        }
      };

      this.mediaRecorder.start(8000);
      this.isRecording = true;

    } catch (error) {
      this.toastService.add({
        severity: 'error',
        summary: 'Recording Error',
        detail: 'Failed to start recording. Please try again.'
      });
      
      // Clean up any partial streams
      if (this.screenStream) {
        this.screenStream.getTracks().forEach(track => track.stop());
        this.screenStream = null;
      }
      this.isRecording = false;
      this.isScreenSharingActive = false; // Reset flag on error
    }
  }

  private async stopRecording() {
    try {
      this.loadingService.showLoading();
      
      // Stop all tracks first - this is crucial for clearing browser recording indicators
      if (this.screenStream) {
        this.screenStream.getTracks().forEach(track => {
          track.stop();
        });
      }

      // Also stop camera stream if it exists
      if (this.cameraStream) {
        this.cameraStream.getTracks().forEach(track => {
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

      // Upload any remaining chunks (without conversion to ensure they upload)
      if (this.bufferChunks.length > 0) {
        console.log(`Uploading ${this.bufferChunks.length} final chunks...`);
        const originalConversionSetting = this.enableVideoConversion;
        this.enableVideoConversion = false; // Disable conversion for final upload
        
        try {
          const finalBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
          await this.uploadChunkToS3(finalBlob, this.chunkIndex++);
          this.bufferChunks = [];
        } finally {
          this.enableVideoConversion = originalConversionSetting;
        }
      }

      // Wait for all uploads to complete
      console.log(`Waiting for ${this.pendingUploads.length} pending uploads to complete...`);
      await this.waitForAllChunksUploaded();

      // Complete multipart upload if we have parts and valid upload data
      if (this.uploadedParts.length > 0 && this.uploadId && this.uploadKey) {
        console.log(`Completing multipart upload with ${this.uploadedParts.length} parts...`);
        const completionSuccess = await this.attemptMultipartCompletion();
        if (completionSuccess) {
          console.log('Multipart upload completed successfully');
        } else {
          console.warn('Multipart completion failed, but recording was stopped successfully');
        }
      } else {
        console.warn('No parts were uploaded or missing upload data - skipping multipart completion');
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
      
      // Clean up all streams and references
      this.screenStream = null;
      this.cameraStream = null;
      this.mediaRecorder = null;
      this.uploadId = '';
      this.uploadKey = '';
      this.chunkIndex = 1;
      this.uploadedParts = [];
      this.pendingUploads = [];
      this.bufferChunks = [];
      this.isScreenSharingActive = false; // Reset screen sharing flag
      this.isCameraOn = false; // Reset camera flag
      
      // Clear video element source
      if (this.videoElement?.nativeElement) {
        this.videoElement.nativeElement.srcObject = null;
      }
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

  /**
   * Upload chunk to S3 asynchronously without blocking MediaRecorder
   * This method is used during recording to prevent blocking
   */
  private uploadChunkToS3Async(chunk: Blob, partNumber: number): void {
    // Create a promise for tracking but don't await it
    const uploadPromise = this.uploadChunkToS3(chunk, partNumber);
    
    // Add to pending uploads for tracking
    this.pendingUploads.push(uploadPromise);
    
    // Handle errors without blocking
    uploadPromise.catch(error => {
      this.toastService.add({
        severity: 'error',
        summary: 'Upload Error',
        detail: `Failed to upload chunk ${partNumber}: ${error.message}`
      });
    });
  }

  private async uploadChunkToS3(chunk: Blob, partNumber: number) {
    try {
      if (chunk.size === 0) {
        return;
      }

      // Debug logging
      console.log(`Starting upload of chunk ${partNumber}, size: ${chunk.size} bytes`);

      // Convert WebM chunk to MP4 before uploading (if enabled)
      let mp4Chunk: Blob;
      if (this.enableVideoConversion) {
        try {
          // Check if FFmpeg is ready for conversion
          if (this.videoConversionService.isReadyForConversion()) {
            console.log(`Converting chunk ${partNumber} to MP4...`);
            // Add timeout to prevent conversion from taking too long
            const conversionPromise = this.videoConversionService.convertWebMToMP4(chunk);
            const timeoutPromise = new Promise<Blob>((_, reject) => 
              setTimeout(() => reject(new Error('Conversion timeout')), 30000) // 30 second timeout
            );
            
            mp4Chunk = await Promise.race([conversionPromise, timeoutPromise]);
            console.log(`Conversion completed for chunk ${partNumber}, new size: ${mp4Chunk.size} bytes`);
          } else {
            console.log(`FFmpeg not ready, skipping conversion for chunk ${partNumber}`);
            // FFmpeg not ready, skip conversion for now
            mp4Chunk = chunk;
          }
        } catch (conversionError) {
          console.log(`Conversion failed for chunk ${partNumber}:`, conversionError);
          // If conversion fails or times out, upload the original WebM chunk
          mp4Chunk = chunk;
        }
      } else {
        console.log(`Video conversion disabled, uploading original WebM for chunk ${partNumber}`);
        mp4Chunk = chunk;
      }

      console.log(`Getting presigned URL for chunk ${partNumber}...`);
      const presignRes = await firstValueFrom(this.commonService
        .getPresignedUrl(this.uploadId, this.uploadKey, partNumber));

      console.log(`Uploading chunk ${partNumber} to S3...`);
      const response = await fetch(presignRes.url, {
        method: 'PUT',
        body: mp4Chunk,
        headers: {
          'Content-Type': mp4Chunk.type === 'video/mp4' ? 'video/mp4' : 'video/webm'
        }
      });

      if (!response.ok) {
        console.error(`Upload failed for chunk ${partNumber}:`, response.status, response.statusText);
        throw new Error(`Upload failed with status ${response.status}: ${response.statusText}`);
      }

      const etag = response.headers.get('ETag')?.replace(/"/g, '');
      if (!etag) {
        console.error(`No ETag received for chunk ${partNumber}`);
        throw new Error('No ETag received from S3');
      }

      console.log(`Chunk ${partNumber} uploaded successfully, ETag: ${etag}`);

      // Only add to uploadedParts if we have valid data
      if (partNumber > 0 && etag && etag.length > 0) {
        this.uploadedParts.push({ PartNumber: partNumber, ETag: etag });
        console.log(`Added chunk ${partNumber} to uploaded parts. Total parts: ${this.uploadedParts.length}`);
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
      
      // Only start countdown if timer hasn't been started yet
      if (!this.timerStarted) {
      this.startCountdown();
        this.timerStarted = true;
      }
      
      // Start screen recording functionality (camera will be set up during screen sharing)
      this.startScreenRecordingIfNeeded();
    }
  }

  startInterviewFromModule() {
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
    
    // Only start countdown if timer hasn't been started yet
    if (!this.timerStarted) {
    this.startCountdown();
      this.timerStarted = true;
    }
    
    // Start screen recording functionality (camera will be set up during screen sharing)
    this.startScreenRecordingIfNeeded();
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

  // Method to get available answer options for a question
  getAnswerOptions(question: any): any[] {
    const options = [];
    
    // Check if option A exists and has text
    if (question.answerAText && question.answerAText.trim() !== '') {
      options.push({
        id: question.answerAID,
        text: question.answerAText,
        type: 'A'
      });
    }
    
    // Check if option B exists and has text
    if (question.answerBText && question.answerBText.trim() !== '') {
      options.push({
        id: question.answerBID,
        text: question.answerBText,
        type: 'B'
      });
    }
    
    // Check if option C exists and has text
    if (question.answerCText && question.answerCText.trim() !== '') {
      options.push({
        id: question.answerCID,
        text: question.answerCText,
        type: 'C'
      });
    }
    
    // Check if option D exists and has text
    if (question.answerDText && question.answerDText.trim() !== '') {
      options.push({
        id: question.answerDID,
        text: question.answerDText,
        type: 'D'
      });
    }
    
    return options;
  }

  // Method to get current question data
  getCurrentQuestion(): any {
    const questions = this.getSelectedSkillQuestion()?.questions;
    if (questions && this.currentSelectedQuestion >= 0 && this.currentSelectedQuestion < questions.length) {
      return questions[this.currentSelectedQuestion];
    }
    return null;
  }

  goToQuestion(questionIndex: number) {
   
    
    if (questionIndex >= 0 && questionIndex < this.getSelectedSkillQuestion()?.questions?.length) {
    
      
      // Update the question index
      this.currentSelectedQuestion = questionIndex;
      this.currentQuestionID = this.getSelectedSkillQuestion()?.questions[questionIndex]?.questionID;
   
      
      // Force change detection multiple times to ensure UI updates
      this.cdr.detectChanges();
      
      // Run change detection in NgZone to ensure proper updates
      this.ngZone.run(() => {
        this.cdr.detectChanges();
      });
      
      // Additional change detection after a short delay
      setTimeout(() => {
        this.cdr.detectChanges();
      }, 100);
      
      // Don't call submitAnswer here as it might interfere with question navigation
      // this.submitAnswer();
      this.checkAllAnswerSubmitted();
      this.calculateSelectedSkillQuestionSubmittedAnswer();
      
    
    } else {
      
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
                  
                  // Force hard refresh to clear any remaining recording indicators
                  if (isPlatformBrowser(this.platformId)) {
                    window.location.href = '/home';
                  } else {
                  this.rotuer.navigate(['/home']);
                  }
                  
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
    try {
      console.log('Submitting bot interview...');
      this.submitAnswer();
      
      // Submit the interview (recording should already be stopped and uploaded)
      this.commonService.submitbotinterview(this.token).subscribe({
        next: (res: any) => {
          console.log('Interview submission response:', res);
          if(res.success) {
            if(!this.timerExpired){
              this.interviewCompleted = true;
              this.selectedSkillId = null;
              this.currentSelectedQuestion = 0;
              console.log('Interview completed successfully');
            }
          } else {
            this.selectedSkillId = null;
            this.currentSelectedQuestion = 0;
            if (isPlatformBrowser(this.platformId)) {
              this.toastService.add({
                severity: 'error',
                summary: 'Error: Bot Interview',
                detail: res.message || 'Interview submission failed'
              });
            }
          }
        }, 
        error: (err: any) => {
          console.error('Interview submission error:', err);
          if (isPlatformBrowser(this.platformId)) {
            if(err.status == 401){
              this.loadingService.hideLoading();
              this.stopCamera();
              this.stopRecording().catch(error => {
                console.error('Failed to stop recording:', error);
              });
              
              // Force hard refresh to clear any remaining recording indicators
              if (isPlatformBrowser(this.platformId)) {
                window.location.href = '/home';
              } else {
                this.rotuer.navigate(['/home']);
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
              this.toastService.add({
                severity: 'error',
                summary: 'Error: Bot Interview',
                detail: this.userService.getErrorMassage() || 'Failed to submit interview'
              });
            }
          }
        }
      });
    } catch (error) {
      console.error('Error in submitBotInterview:', error);
      this.toastService.add({
        severity: 'error',
        summary: 'Error: Bot Interview',
        detail: 'Failed to submit interview: ' + (error as Error).message
      });
    }
  }

  onInterviewCompleted(){
    this.interviewCompleted = false;
    this.timerStarted = false; // Reset timer flag
    this.interviewStarted = false; // Reset interview flag
    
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
    
    // Force cleanup and navigate with hard refresh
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

  /**
   * Force cleanup all media streams and navigate to home with hard refresh
   * This ensures browser recording indicators are cleared
   */
  private forceCleanupAndNavigateHome(): void {
    try {
      // Stop all media streams
      if (this.screenStream) {
        this.screenStream.getTracks().forEach(track => track.stop());
        this.screenStream = null;
      }
      
      if (this.cameraStream) {
        this.cameraStream.getTracks().forEach(track => track.stop());
        this.cameraStream = null;
      }
      
      // Clear video element
      if (this.videoElement?.nativeElement) {
        this.videoElement.nativeElement.srcObject = null;
      }
      
      // Reset all flags
      this.isRecording = false;
      this.isScreenSharingActive = false;
      this.isCameraOn = false;
      
      // Force hard refresh to clear browser recording indicators
      if (isPlatformBrowser(this.platformId)) {
        window.location.href = '/home';
      } else {
        this.rotuer.navigateByUrl('/home');
      }
    } catch (error) {
      // Even if cleanup fails, still navigate to home
      if (isPlatformBrowser(this.platformId)) {
        window.location.href = '/home';
      } else {
        this.rotuer.navigateByUrl('/home');
      }
    }
  }

  onTimeExpired(){
    this.timerExpired = false;
    this.timerStarted = false; // Reset timer flag
    this.interviewStarted = false; // Reset interview flag
    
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
    
    // Force cleanup and navigate with hard refresh
    this.forceCleanupAndNavigateHome();
  }

  // ==================== TRACKING SYSTEM EVENT HANDLERS ====================
  
  onTrackingViolation(violation: any): void {    
    // Set warning message based on violation type
    if (violation && violation.type) {
      switch (violation.type) {
        case 'face_not_visible':
          this.warningMessage = 'Warning! Your face is not visible. Please ensure your face is clearly visible in the camera.';
          break;
        case 'multiple_faces':
          this.warningMessage = 'Warning! Multiple faces detected. Please ensure only you are visible in the camera.';
          break;
        case 'tab_switch':
          this.warningMessage = 'Warning! Tab switching detected. Please stay on the interview page.';
          break;
        case 'copy_paste':
          this.warningMessage = 'Warning! Copy-paste activity detected. This is not allowed during the interview.';
          break;
        case 'keyboard_activity':
          this.warningMessage = 'Warning! Unusual keyboard activity detected. Please avoid using external keyboards or shortcuts.';
          break;
        case 'audio_violation':
          this.warningMessage = 'Warning! Audio violation detected. Please ensure only your voice is audible.';
          break;
        default:
          this.warningMessage = 'Warning! Unusual activity detected. Please follow the interview guidelines.';
      }
    } else {
      this.warningMessage = 'Warning! A violation has been detected. Please follow the interview guidelines.';
    }
    
    // Show the warning popup
    this.showWarningPopup = true;
  
  }

  onTrackingWarning(warning: string): void {
    
    
    // Set warning message
    this.warningMessage = warning || 'Warning! Unusual activity detected. Please follow the interview guidelines.';
    
    // Show the warning popup
    this.showWarningPopup = true;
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
        const completeRes = await firstValueFrom(this.commonService
          .completeMultipartUpload(format.payload.uploadId, format.payload.key, format.payload.parts));
        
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
   * Toggle video conversion on/off
   */
  public toggleVideoConversion(enabled: boolean): void {
    this.enableVideoConversion = enabled;
    console.log(`Video conversion ${enabled ? 'enabled' : 'disabled'}`);
  }

  /**
   * Disable video conversion temporarily if there are issues
   */
  public disableVideoConversionTemporarily(): void {
    this.enableVideoConversion = false;
    this.toastService.add({
      severity: 'warn',
      summary: 'Video Conversion Disabled',
      detail: 'Video conversion has been temporarily disabled due to issues. Uploading original WebM format.'
    });
  }

  /**
   * Test upload process with a small dummy chunk
   */
  public async testUploadProcess(): Promise<void> {
    try {
      console.log('Testing upload process...');
      
      // Create a small test blob
      const testBlob = new Blob(['test data'], { type: 'video/webm' });
      
      // Test the upload process
      await this.uploadChunkToS3(testBlob, 999);
      
      this.toastService.add({
        severity: 'success',
        summary: 'Upload Test',
        detail: 'Upload process test completed successfully'
      });
    } catch (error) {
      this.toastService.add({
        severity: 'error',
        summary: 'Upload Test Failed',
        detail: `Upload test failed: ${error}`
      });
    }
  }

  /**
   * Get current upload status for debugging
   */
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

  /**
   * Force complete all uploads (for debugging)
   */
  public async forceCompleteUploads(): Promise<void> {
    try {
      console.log('Force completing all uploads...');
      const success = await this.ensureAllChunksUploadedAndComplete();
      
      if (success) {
        this.toastService.add({
          severity: 'success',
          summary: 'Upload Complete',
          detail: 'All uploads completed successfully'
        });
      } else {
        this.toastService.add({
          severity: 'error',
          summary: 'Upload Failed',
          detail: 'Failed to complete uploads'
        });
      }
    } catch (error) {
      this.toastService.add({
        severity: 'error',
        summary: 'Upload Failed',
        detail: `Failed to complete uploads: ${error}`
      });
    }
  }

  /**
   * Retry the upload and submit process
   */
  public async retrySubmitProcess(): Promise<void> {
    try {
      console.log('Retrying submit process...');
      await this.submitInterviewAndStopRecording();
    } catch (error) {
      console.error('Error retrying submit process:', error);
      this.toastService.add({
        severity: 'error',
        summary: 'Retry Failed',
        detail: 'Failed to retry submission process'
      });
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
      const response = await firstValueFrom(this.commonService
        .completeMultipartUpload(testPayload.uploadId, testPayload.key, testPayload.parts));
      
      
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
        await firstValueFrom(this.commonService
          .completeMultipartUpload(format.payload.uploadId, format.payload.key, format.payload.parts));
        
        
        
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
 
  // Method to check component initialization status
  checkComponentStatus() {
    
    if (this.getSelectedSkillQuestion()?.questions) {
      this.getSelectedSkillQuestion().questions.forEach((q: any, index: number) => {
       
      });
    }
    
    // Check if answer options are available
    const currentQuestion = this.getCurrentQuestion();
    if (currentQuestion) {
      const options = this.getAnswerOptions(currentQuestion);
     
    }
    
   
  }

  // Method to check for overlapping elements that might prevent clicks
  checkForOverlappingElements() {
    const answerOptions = document.querySelectorAll('.choiceTab');
   
    
    answerOptions.forEach((option, index) => {
      const rect = option.getBoundingClientRect();
     
      
      // Check if there are any overlapping elements
      const elementsAtPoint = document.elementsFromPoint(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2
      );
      
     
    });
  }
}

