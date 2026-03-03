import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { Component, ElementRef, HostListener, Inject, PLATFORM_ID, ViewChild, OnDestroy, NgZone } from '@angular/core';
import { UserService } from '../../../shared/services/user.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { ScreenRecorderService } from '../../../shared/services/screen-recording.service';
import { VideoConversionService } from '../../../shared/services/video-conversion.service';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { CompanyService } from '../../../features/company/services/company.service';
import { CommonService } from '../../../shared/services/common.service';
import { firstValueFrom } from 'rxjs';
import { ProctoringIntegrationComponent, ProctoringSystemStatus } from '../bot-interview/tracking-integration/tracking-integration.component';

@Component({
  selector: 'hb-coding-interview',
  templateUrl: './coding-interview.component.html',
  styleUrls: ['./coding-interview.component.scss', './video-flicker-fix.scss']
})
export class CodingInterviewComponent implements OnDestroy {
  
  // Video and Camera
  @ViewChild("videoElement") public videoElement!: ElementRef; // Setup screen video
  @ViewChild("interviewVideoElement") public interviewVideoElement!: ElementRef; // Interview screen video
  @ViewChild("trackingIntegration") trackingIntegration?: ProctoringIntegrationComponent;
  
  private stream: MediaStream | null = null;
  private cameraStream: MediaStream | null = null;
  private screenStream: MediaStream | null = null;
  isScreenSharingActive: boolean = false; // Made public for template access
  private recordingStartTime: number = 0;
  
  // Violations
  showWarningPopup: boolean = false;
  warningMessage: string = 'Warning! Unusual activity detected.';
  private warningAutoHideTimer: any;
  violations: any[] = [];
  violationCount: number = 0;
  private preventFullscreenExit: boolean = false;
  showFullscreenWarning: boolean = false;
  private isFullscreen: boolean = false;
  currentUserId: string = '';
  
  // UI State
  viewTermAndConditions: boolean = true;
  TandCChecked: boolean = false;
  termsContent: string = '';
  userName: string = 'User';
  isCameraOn: boolean = false;
  visible = false;
  interviewCompleted: boolean = false;
  showSubmitConfirmation: boolean = false;
  isInFullscreenMode: boolean = false;
  showInterviewModal: boolean = false;
  interviewStarted: boolean = false;
  showScreenPermissionModal: boolean = false;
  screenPermissionMessage: string = "Please select 'Entire Screen' and allow system audio to continue.";
  isFirstScreenShareAttempt: boolean = true;
  
  // Coding Test
  selectedLanguage: string = 'javascript';
  userCode: string = '';
  editorOptions = {
    theme: 'vs-dark',
    language: 'javascript',
    automaticLayout: true,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    fontSize: 14,
    lineNumbers: 'on',
    roundedSelection: false,
    readOnly: false,
    cursorStyle: 'line'
  };
  editorInstance: any;
  
  challengeText: any;
  difficulty: string = 'Medium';
  isGeneratingQuestion: boolean = false;
  isSubmittingSolution: boolean = false;
  evaluationResults: any;
  buildResults: any; // Results from Build (doesn't end test)
  isBuildingCode: boolean = false;
  isLeftPanelVisible: boolean = true;
  isQuestionPanelVisible: boolean = true;
  
  // Languages
  languages: any[] = [
    { label: 'JavaScript', value: 'javascript' },
    { label: 'Python', value: 'python' },
    { label: 'Java', value: 'java' },
    { label: 'C', value: 'c' },
    { label: 'C++', value: 'cpp' },
    { label: 'C#', value: 'csharp' },
    { label: 'Go', value: 'go' },
    { label: 'Rust', value: 'rust' },
    { label: 'TypeScript', value: 'typescript' },
    { label: 'Ruby', value: 'ruby' },
    { label: 'PHP', value: 'php' },
    { label: 'Swift', value: 'swift' },
    { label: 'Kotlin', value: 'kotlin' },
    { label: 'Scala', value: 'scala' },
    { label: 'Perl', value: 'perl' },
    { label: 'Haskell', value: 'haskell' },
    { label: 'R', value: 'r' },
    { label: 'Shell', value: 'shell' },
    { label: 'Dart', value: 'dart' },
    { label: 'Elixir', value: 'elixir' }
  ];

  /** When the API provides sampleCode (e.g. for Dynamic/configuration), store it so switching back restores it. */
  private apiProvidedSampleCode: string | null = null;
  private apiProvidedLanguage: string | null = null;

  /** Snippets for all dropdown languages so the correct code shows when user changes language. */
  languageSnippets: Record<string, string> = {
    javascript: `// JavaScript Solution\nfunction twoSum(nums, target) {\n  // Your code here\n  \n}\n`,
    python: `# Python Solution\ndef two_sum(nums, target):\n    # Your code here\n    pass\n`,
    java: `// Java Solution\nclass Solution {\n    public int[] twoSum(int[] nums, int target) {\n        // Your code here\n        \n    }\n}`,
    c: `// C Solution\nint* twoSum(int* nums, int numsSize, int target, int* returnSize) {\n    // Your code here\n    return NULL;\n}\n`,
    cpp: `// C++ Solution\nclass Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        // Your code here\n        \n    }\n};`,
    csharp: `// C# Solution\npublic class Solution {\n    public int[] TwoSum(int[] nums, int target) {\n        // Your code here\n        return null;\n    }\n}\n`,
    go: `// Go Solution\nfunc twoSum(nums []int, target int) []int {\n    // Your code here\n    return nil\n}\n`,
    rust: `// Rust Solution\nimpl Solution {\n    pub fn two_sum(nums: Vec<i32>, target: i32) -> Vec<i32> {\n        // Your code here\n        vec![]\n    }\n}\n`,
    typescript: `// TypeScript Solution\nfunction twoSum(nums: number[], target: number): number[] {\n  // Your code here\n  return [];\n}\n`,
    ruby: `# Ruby Solution\ndef two_sum(nums, target)\n  # Your code here\n  []\nend\n`,
    php: `// PHP Solution\nclass Solution {\n    function twoSum($nums, $target) {\n        // Your code here\n        return [];\n    }\n}\n`,
    swift: `// Swift Solution\nclass Solution {\n    func twoSum(_ nums: [Int], _ target: Int) -> [Int] {\n        // Your code here\n        return []\n    }\n}\n`,
    kotlin: `// Kotlin Solution\nclass Solution {\n    fun twoSum(nums: IntArray, target: Int): IntArray {\n        // Your code here\n        return intArrayOf()\n    }\n}\n`,
    scala: `// Scala Solution\nobject Solution {\n    def twoSum(nums: Array[Int], target: Int): Array[Int] = {\n        // Your code here\n        Array()\n    }\n}\n`,
    perl: `# Perl Solution\nsub two_sum {\n    my ($nums, $target) = @_;\n    # Your code here\n    return [];\n}\n`,
    haskell: `-- Haskell Solution\ntwoSum :: [Int] -> Int -> [Int]\ntwoSum nums target = undefined  -- Your code here\n`,
    r: `# R Solution\ntwo_sum <- function(nums, target) {\n  # Your code here\n  c()\n}\n`,
    shell: `# Shell Solution\n# Your code here\n`,
    dart: `// Dart Solution\nList<int> twoSum(List<int> nums, int target) {\n  // Your code here\n  return [];\n}\n`,
    elixir: `# Elixir Solution\ndefmodule Solution do\n  def two_sum(nums, target) do\n    # Your code here\n    []\n  end\nend\n`
  };
  
  // Timer
  totalMinutes = 60; // 60 minutes for coding test
  timeLeft!: number;
  interval: any;
  timerExpired: boolean = false;
  
  // Recording - Matches bot interview exactly
  private mediaRecorder: MediaRecorder | null = null;;
  private uploadId: string = '';
  private uploadKey: string = '';
  private chunkIndex: number = 1;
  private uploadedParts: { PartNumber: number, ETag: string }[] = [];
  private pendingUploads: Promise<void>[] = [];
  isRecording: boolean = false;
  recordingStooppedByUser: boolean = false;
  recordingSavingInProgress: boolean = false;
  private recordingCompleteSafetyTimerId: ReturnType<typeof setTimeout> | null = null;
  private bufferChunks: Blob[] = [];
  private readonly MIN_CHUNK_SIZE = 5 * 1024 * 1024;
  private readonly MIN_VIDEO_SIZE_FOR_UPLOAD = 7 * 1024 * 1024; // 7MB minimum for AWS S3
  private readonly MIN_RECORDING_TIME_SECONDS = 30; // 30 seconds minimum recording time
  private uploadCompleted: boolean = false;
  enableVideoConversion: boolean = true;
  private requestDataIntervalId: ReturnType<typeof setInterval> | null = null;
  
  // Additional UI-only properties for coding interview
  uploadProgress: number = 0;
  isUploading: boolean = false;
  
  // Interview Data
  token!: string;
  interviewScheduleID: number = 0;
  candidateId: string = '';
  sessionId: string = '';
  jobPostID: number = 0;
  candidateID: number = 0;
  roundNumber: number = 0;
  isFacialTracking: boolean = true;
  
  // Company Logo
  companyLogoUrl: any;
  validCompanyLogo: boolean = false;
  showCompanyInitials: boolean = false;
  companyInitials: string = '';
  companyAvatarColor: string = '#4F8A8B';
  
  // Images
  images = {
    hiperbrains_logo: `/assets/images-v2/HiperBrainsLogo.svg`,
  }
  
  // Debug mode
  private readonly DEBUG_MODE = false;
  private fullscreenReenableKeyHandler: ((event: KeyboardEvent) => void) | null = null;
  private fullscreenClickHandler = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    this.removeFullscreenClickHandlers();
    this.enterFullscreen().catch(() => {
      this.toastService.add({
        severity: 'warn',
        summary: 'Fullscreen Notice',
        detail: 'Please press F11 to enter fullscreen mode for the best experience.'
      });
    });
  };
  
  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private userService: UserService,
    private loadingService: LoadingSpinnerService,
    private toastService: MessageService,
    private screenRecorderService: ScreenRecorderService,
    private videoConversionService: VideoConversionService,
    private companyService: CompanyService,
    private commonService: CommonService,
    private ngZone: NgZone,
    @Inject(DOCUMENT) private document: Document,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.currentUserId = this.userService?.loggedInUser?.userID?.toString() || '';

    // Get route parameters - use snapshot like bot interview
    this.token = this.route.snapshot.queryParams['token'] || '';
    this.interviewScheduleID = parseInt(this.route.snapshot.queryParams['interviewScheduleID']) || 0;
    this.candidateId = this.route.snapshot.queryParams['candidateId'] || this.route.snapshot.queryParams['candidateID'] || '';
    this.jobPostID = parseInt(this.route.snapshot.queryParams['jobPostID']) || 0;
    this.candidateID = parseInt(this.route.snapshot.queryParams['candidateID']) || parseInt(this.route.snapshot.queryParams['candidateId']) || 0;
    this.roundNumber = parseInt(this.route.snapshot.queryParams['round']) || 1;
    this.difficulty = this.route.snapshot.queryParams['difficulty'] || 'Medium';
    this.selectedLanguage = this.route.snapshot.queryParams['language'] || 'javascript';
    
    // Generate session ID - use interviewScheduleID if available
    this.sessionId = this.interviewScheduleID ? this.interviewScheduleID.toString() : this.generateSessionId();
    
    // Ensure candidateId is set - fallback to candidateID if needed
    if (!this.candidateId && this.candidateID) {
      this.candidateId = this.candidateID.toString();
    }
    
    // Ensure we have both candidateID and candidateId
    if (!this.candidateID && this.candidateId) {
      this.candidateID = parseInt(this.candidateId) || 0;
    }
    
    // Get user name
    if (isPlatformBrowser(this.platformId)) {
      const loginData = localStorage.getItem('loginData');
      if (loginData) {
        const parsed = JSON.parse(loginData);
        this.userName = parsed?.user?.firstName || 'User';
        if (!this.currentUserId && parsed?.user?.userID) {
          this.currentUserId = parsed.user.userID.toString();
        }
        
        // If candidateID not set from URL, try to get from login data
        if (!this.candidateID && parsed?.user?.userID) {
          this.candidateID = parsed.user.userID;
          this.candidateId = this.candidateID.toString();
        }
      }
    }
    
    if (!this.currentUserId && this.candidateId) {
      this.currentUserId = this.candidateId;
    }
    
    console.log('🔧 Constructor - IDs initialized:');
    console.log('   Interview Schedule ID:', this.interviewScheduleID);
    console.log('   Candidate ID (number):', this.candidateID);
    console.log('   Candidate Id (string):', this.candidateId);
    console.log('   Session ID:', this.sessionId);
  }
  
  ngOnInit(): void {
    // Set company logo from URL params immediately
    this.setCompanyLogo();
    
    if (isPlatformBrowser(this.platformId)) {
      this.loadTermsAndConditions();
      this.generateCodingQuestion();
      
      // Validate and ensure all IDs are properly set
      this.validateAndSetIDs();

      this.document.addEventListener('fullscreenchange', this.handleFullscreenChange);
      (this.document as any).addEventListener?.('webkitfullscreenchange', this.handleFullscreenChange);
      (this.document as any).addEventListener?.('mozfullscreenchange', this.handleFullscreenChange);
      (this.document as any).addEventListener?.('MSFullscreenChange', this.handleFullscreenChange);
      
      console.log('🚀 Coding Interview Component Initialized');
      console.log('📋 Interview Schedule ID:', this.interviewScheduleID);
      console.log('📋 Candidate ID:', this.candidateID, 'or', this.candidateId);
      console.log('📋 Session ID:', this.sessionId);
    }
  }
  
  // Validate and ensure all required IDs are set
  validateAndSetIDs(): void {
    // Ensure interviewScheduleID is valid
    if (!this.interviewScheduleID || this.interviewScheduleID === 0) {
      console.warn('⚠️ No interviewScheduleID provided - using timestamp');
      this.interviewScheduleID = Date.now();
    }
    
    // Ensure candidateId string is set
    if (!this.candidateId || this.candidateId === '') {
      if (this.candidateID && this.candidateID > 0) {
        this.candidateId = this.candidateID.toString();
        console.log('✅ Set candidateId from candidateID:', this.candidateId);
      } else {
        this.candidateId = 'candidate-' + Date.now();
        console.warn('⚠️ No candidateId - using generated:', this.candidateId);
      }
    }
    
    // Ensure candidateID number is set
    if (!this.candidateID || this.candidateID === 0) {
      if (this.candidateId && this.candidateId !== '') {
        this.candidateID = parseInt(this.candidateId) || 0;
        console.log('✅ Set candidateID from candidateId:', this.candidateID);
      }
    }
    
    // Ensure sessionId is set
    if (!this.sessionId || this.sessionId === '') {
      this.sessionId = this.interviewScheduleID.toString();
      console.log('✅ Set sessionId from interviewScheduleID:', this.sessionId);
    }
    
    console.log('✅ All IDs validated and set');
  }
  
  // Host Listeners for security
  @HostListener('window:beforeunload', ['$event'])
  unloadNotification($event: any): void {
    // Use synchronous beacon upload since async operations won't complete during page unload
    this.synchronousRecordingCapture();
  }
  
  @HostListener('window:pagehide', ['$event'])
  onPageHide($event: any): void {
    this.synchronousRecordingCapture();
  }
  
  @HostListener('window:visibilitychange', ['$event'])
  onVisibilityChange($event: any): void {
    if (document.hidden && this.isRecording) {
      this.synchronousRecordingCapture();
    }
  }
  
  @HostListener('window:unload', ['$event'])
  onUnload($event: any): void {
    this.synchronousRecordingCapture();
  }
  
  // Synchronous recording capture for page refresh/close
  private synchronousRecordingCapture(): boolean {
    try {
      if (this.recordingSavingInProgress) {
        return false;
      }
      if (!this.isRecording || this.bufferChunks.length === 0) {
        return false;
      }
      
      const emergencyBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
      if (emergencyBlob.size === 0) {
        return false;
      }
      
      const formData = new FormData();
      formData.append('file', emergencyBlob, `emergency-${Date.now()}.webm`);
      formData.append('interviewScheduleID', this.interviewScheduleID.toString());
      formData.append('candidateID', this.candidateID.toString());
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
      console.error('Synchronous capture error:', error);
      return false;
    }
  }
  
  @HostListener('document:contextmenu', ['$event'])
  onContextMenu(event: Event): void {
    if (this.showInterviewModal && this.interviewStarted) {
      event.preventDefault();
      event.stopPropagation();
    }
  }
  
  @HostListener('document:keydown', ['$event'])
  onKeyDownGlobal(event: KeyboardEvent): void {
    if (this.showInterviewModal && this.interviewStarted) {
      if (event.key === 'F11') {
        event.preventDefault();
        event.stopPropagation();
        if (this.preventFullscreenExit) {
          if (!this.isInFullscreen()) {
            this.enterFullscreen().catch(() => this.setupFullscreenClickHandlers());
          }
        } else {
          if (this.isInFullscreen()) {
            this.exitFullscreen();
          } else {
            this.enterFullscreen().catch(() => this.setupFullscreenClickHandlers());
          }
        }
        return;
      }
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
  
  // Terms and Conditions
  loadTermsAndConditions(): void {
    this.termsContent = `
      <h3>Coding Interview Terms and Conditions</h3>
      <p>By proceeding with this coding interview, you agree to the following:</p>
      <ul>
        <li>Your camera and screen will be recorded during the interview</li>
        <li>You must remain in full-screen mode throughout the test</li>
        <li>Switching tabs or windows may be flagged as a violation</li>
        <li>Copy-pasting code from external sources is not allowed</li>
        <li>You must complete the test within the allocated time</li>
        <li>Your code will be evaluated automatically</li>
      </ul>
    `;
  }
  
  acceptTerms(): void {
    if (!this.TandCChecked) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Terms Required',
        detail: 'Please accept the terms and conditions to continue'
      });
      return;
    }
    
    this.viewTermAndConditions = false;
    this.setupCameraAndScreen();
  }
  
  // Camera and Screen Setup - Shows modal first
  setupCameraAndScreen(): void {
    this.isFirstScreenShareAttempt = true;
    this.screenPermissionMessage = "Please select **'Entire Screen'** and enable **'Also share system audio'** when the screen sharing dialog appears.";
    this.showScreenPermissionModal = true;
  }

  // Attempt screen share - Called when user clicks "Try Again" or first time
  async attemptScreenShare(): Promise<void> {
    try {
      this.loadingService.showLoading();
      this.showScreenPermissionModal = false; // Hide modal while attempting
      this.isFirstScreenShareAttempt = false; // Mark that we've attempted
      
      // Request camera permission with audio
      this.cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720 },
        audio: true
      });
      
      // Request screen permission with audio enabled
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
      
      // Validate entire screen selection
      const videoTrack = displayStream.getVideoTracks()[0];
      const surface = videoTrack.getSettings().displaySurface;
      const isEntireScreen = surface === 'monitor';
      
      // Get audio tracks
      const displayAudioTrack = displayStream.getAudioTracks()[0];
      const micAudioTrack = this.cameraStream.getAudioTracks()[0];
      const hasDisplayAudio = displayAudioTrack && displayAudioTrack.enabled && displayAudioTrack.readyState === 'live';
      const hasMicAudio = micAudioTrack && micAudioTrack.enabled && micAudioTrack.readyState === 'live';
      
      // Only proceed if entire screen is selected AND system audio is enabled
      if (isEntireScreen && hasDisplayAudio && hasMicAudio) {
        // Combine audio tracks using AudioContext (like bot-interview)
        const context = new AudioContext();
        const destination = context.createMediaStreamDestination();
        const systemSource = context.createMediaStreamSource(displayStream);
        const micSource = context.createMediaStreamSource(this.cameraStream);
        systemSource.connect(destination);
        micSource.connect(destination);
        const combinedAudioStream = destination.stream;
        
        // Create combined stream with video and combined audio
        const cameraVideoTrack = this.cameraStream.getVideoTracks()[0];
        const combinedAudioTracks = combinedAudioStream.getAudioTracks();
        
        // Create the screen stream with combined audio for recording
        this.screenStream = new MediaStream([
          videoTrack,
          ...combinedAudioTracks
        ]);
        
        // Create stream for preview (camera video + audio)
        this.stream = new MediaStream([
          cameraVideoTrack,
          ...combinedAudioTracks
        ]);
        
        // Set video element
        if (this.videoElement?.nativeElement) {
          this.videoElement.nativeElement.srcObject = this.cameraStream;
          this.videoElement.nativeElement.muted = true;
          await this.videoElement.nativeElement.play();
          console.log('Video playing:', this.videoElement.nativeElement.srcObject);
        }
        
        // Handle screen sharing stop
        this.screenStream.getTracks().forEach(track => {
          track.onended = async () => {
            this.recordingStooppedByUser = true;
            this.isScreenSharingActive = false;
            
            if (this.interviewStarted && !this.interviewCompleted) {
              this.toastService.add({
                severity: 'error',
                summary: 'Screen Sharing Stopped',
                detail: 'Screen sharing was interrupted. Please refresh the page to continue.',
                sticky: true
              });
            }
          };
        });
        
        this.isCameraOn = true;
        this.isScreenSharingActive = true;
        this.showScreenPermissionModal = false;
        this.loadingService.hideLoading();

        // Initiate upload before "Start Coding Interview" so it's ready when user clicks
        await this.ensureUploadInitiated();
        
        this.toastService.add({
          severity: 'success',
          summary: 'Ready',
          detail: 'Camera and screen recording are active'
        });
        
        return; // Success - exit
      }
      
      // Validation failed - stop tracks and show error
      [...displayStream.getTracks(), ...this.cameraStream.getTracks()].forEach(track => track.stop());
      this.screenStream = null;
      this.cameraStream = null;
      
      if (!isEntireScreen) {
        this.screenPermissionMessage = "⚠️ Please select **'Entire Screen'** (not window or tab).";
      } else if (!hasDisplayAudio) {
        this.screenPermissionMessage = "⚠️ Please enable **'Also share system audio'** when selecting your screen.";
      } else if (!hasMicAudio) {
        this.screenPermissionMessage = "⚠️ Please allow **microphone access**.";
      }
      
      this.showScreenPermissionModal = true;
      this.loadingService.hideLoading();
      
    } catch (error) {
      console.error('Setup error:', error);
      this.loadingService.hideLoading();
      this.screenPermissionMessage = "⚠️ You must allow **screen and microphone access** to proceed.";
      this.showScreenPermissionModal = true;
      this.screenStream = null;
      this.cameraStream = null;
    }
  }
  
  // Start Interview
  async startInterview(): Promise<void> {
    if (!this.isCameraOn || !this.isScreenSharingActive) {
      this.toastService.add({
        severity: 'error',
        summary: 'Not Ready',
        detail: 'Please ensure camera and screen recording are active'
      });
      return;
    }
    
    try {
      // Start timer
      this.startTimer();
      
      this.showInterviewModal = true;
      this.interviewStarted = true;
      this.preventFullscreenExit = true;
      this.showFullscreenWarning = false;
      this.applyInteractionRestrictions();
      
      console.log('🎬 Interview started - interviewStarted set to TRUE');
      
      // Small delay to ensure DOM is ready
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Ensure interview video element gets the camera stream
      if (this.interviewVideoElement?.nativeElement && this.cameraStream) {
        console.log('📹 Setting camera stream on interview video element');
        this.interviewVideoElement.nativeElement.srcObject = this.cameraStream;
        this.interviewVideoElement.nativeElement.muted = true;
        await this.interviewVideoElement.nativeElement.play();
        console.log('✅ Interview video playing:', this.interviewVideoElement.nativeElement.srcObject);
      } else {
        console.warn('⚠️ Interview video element or camera stream not available');
        console.warn('   interviewVideoElement:', this.interviewVideoElement);
        console.warn('   cameraStream:', this.cameraStream);
      }
      
      // Start recording
      await this.startRecording();
      
      this.startProctoringSystem();
      setTimeout(() => {
        this.startProctoringSystem();
        this.trackingIntegration?.forceStartTracking();
      }, 500);
      
      // Enter fullscreen
      await this.enterFullscreen();
      
      this.toastService.add({
        severity: 'success',
        summary: 'Interview Started',
        detail: 'Good luck with your coding test!'
      });
      
    } catch (error) {
      console.error('Start interview error:', error);
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Failed to start interview'
      });
    }
  }
  
  // Fullscreen
  async enterFullscreen(): Promise<void> {
    try {
      const elem: any = this.document.documentElement;
      if (elem.requestFullscreen) {
        await elem.requestFullscreen();
      } else if (elem.webkitRequestFullscreen) {
        await elem.webkitRequestFullscreen();
      } else if (elem.mozRequestFullScreen) {
        await elem.mozRequestFullScreen();
      } else if (elem.msRequestFullscreen) {
        await elem.msRequestFullscreen();
      }
      this.isInFullscreenMode = true;
      this.isFullscreen = true;
      this.showFullscreenWarning = false;
      this.removeFullscreenClickHandlers();
    } catch (error: any) {
      console.error('Fullscreen error:', error);
      if (error?.message?.includes?.('gesture')) {
        this.toastService.add({
          severity: 'info',
          summary: 'Fullscreen Required',
          detail: 'Please click anywhere on the page to enter fullscreen mode.',
          life: 5000
        });
        this.setupFullscreenClickHandlers();
      } else {
        this.toastService.add({
          severity: 'warn',
          summary: 'Fullscreen Notice',
          detail: 'Please press F11 to enter fullscreen mode for the best experience.'
        });
      }
    }
  }
  
  exitFullscreen(): void {
    const doc: any = this.document;
    if (doc.fullscreenElement) {
      doc.exitFullscreen?.();
    } else if (doc.webkitFullscreenElement) {
      doc.webkitExitFullscreen?.();
    } else if (doc.mozFullScreenElement) {
      doc.mozCancelFullScreen?.();
    } else if (doc.msFullscreenElement) {
      doc.msExitFullscreen?.();
    }
    this.isInFullscreenMode = false;
    this.isFullscreen = false;
  }
  
  /** Initiate multipart upload early (before "Start Coding Interview"). Called when camera/screen setup succeeds. */
  async ensureUploadInitiated(): Promise<void> {
    if (this.uploadId && this.uploadKey) {
      return;
    }
    if (this.token && (!this.interviewScheduleID || this.interviewScheduleID > 1e12)) {
      return;
    }
    const fileName = `coding-interview-${this.interviewScheduleID}-${Date.now()}.webm`;
    const maxAttempts = 3;
    const delayMs = 1500;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const initRes = await firstValueFrom(
          this.commonService.initiateMultipartUpload(fileName, this.interviewScheduleID)
        );
        const d = (initRes?.data ?? initRes) || {};
        const id = (d.uploadId ?? d.UploadId ?? '').toString().trim();
        const key = (d.key ?? d.Key ?? '').toString().trim();
        if (id && key) {
          this.uploadId = id;
          this.uploadKey = key;
          this.chunkIndex = 1;
          this.uploadedParts = [];
          this.pendingUploads = [];
          this.bufferChunks = [];
          this.uploadCompleted = false;
          console.log('Upload initiated (before Start Coding Interview)');
          return;
        }
      } catch (error: unknown) {
        const err = error as { message?: string; error?: string | { message?: string } };
        const message = err?.message || (typeof err?.error === 'string' ? err.error : err?.error?.message) || 'Unknown error';
        console.warn(`Pre-initiate upload attempt ${attempt}/${maxAttempts} failed:`, message);
      }
      if (attempt < maxAttempts) {
        await new Promise(r => setTimeout(r, delayMs));
      }
    }
    console.warn('Pre-initiate upload failed after retries. Recording will init when you start the interview.');
    this.toastService.add({
      severity: 'warn',
      summary: 'Upload Prep',
      detail: 'Recording upload will start when you begin the interview.',
      life: 5000
    });
  }

  // Recording with AWS S3 Upload
  async startRecording() {
    if (!this.screenStream || !this.screenStream.active) {
      console.error('No screen stream available');
      this.toastService.add({
        severity: 'error',
        summary: 'Recording Error',
        detail: 'Screen share is not active. Please share your screen again and then start the test.'
      });
      return;
    }

    // When using token, ensure we have a real interview ID from the API (not fallback)
    if (this.token && (!this.interviewScheduleID || this.interviewScheduleID > 1e12)) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Please Wait',
        detail: 'Test is still loading. Please wait a moment and try again.'
      });
      return;
    }

    try {
      if (!this.uploadId || !this.uploadKey) {
        const fileName = `coding-interview-${this.interviewScheduleID}-${Date.now()}.webm`;
        const maxAttempts = 3;
        const delayMs = 1500;
        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
          try {
            const initRes = await firstValueFrom(
              this.commonService.initiateMultipartUpload(fileName, this.interviewScheduleID)
            );
            const d = (initRes?.data ?? initRes) || {};
            const id = (d.uploadId ?? d.UploadId ?? '').toString().trim();
            const key = (d.key ?? d.Key ?? '').toString().trim();
            if (id && key) {
              this.uploadId = id;
              this.uploadKey = key;
              break;
            }
          } catch (e) {
            console.warn(`Init upload attempt ${attempt}/${maxAttempts} failed:`, e);
          }
          if (attempt < maxAttempts) {
            await new Promise(r => setTimeout(r, delayMs));
          }
        }
        if (!this.uploadId || !this.uploadKey) {
          console.warn('Could not obtain uploadId/uploadKey after retries; skipping recording start.');
          this.toastService.add({
            severity: 'warn',
            summary: 'Recording',
            detail: 'Recording could not be started. You can continue the test; try again if you restart.',
            life: 6000
          });
          return;
        }
      }
      this.chunkIndex = 1;
      this.uploadedParts = [];
      this.pendingUploads = [];
      this.bufferChunks = [];
      this.uploadCompleted = false;

      // Setup MediaRecorder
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
          
          // Check if we have enough data and recording time for upload
          const recordingDuration = (Date.now() - this.recordingStartTime) / 1000;
          const canUpload = bufferedBlob.size >= this.MIN_VIDEO_SIZE_FOR_UPLOAD && 
                           recordingDuration >= this.MIN_RECORDING_TIME_SECONDS;
          
          // For normal recording (not refresh), maintain the 7MB/30s threshold to prevent flickering
          if (canUpload) {
            this.uploadChunkToS3Async(bufferedBlob, this.chunkIndex++);
            this.bufferChunks = [];
          }
        }
      };
      
      this.mediaRecorder.onstop = async () => {
        if (this.requestDataIntervalId) {
          clearInterval(this.requestDataIntervalId);
          this.requestDataIntervalId = null;
        }
        try {
          if (this.bufferChunks.length > 0) {
            const finalBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
            this.uploadChunkToS3Async(finalBlob, this.chunkIndex++);
            this.bufferChunks = [];
          }
        } catch (e) {
          console.warn('Final blob upload in onstop failed:', e);
        }
        await this.waitForAllChunksUploaded();
        // Short recording: if we never hit 7MB/30s we may have no parts; upload remaining buffer as part 1
        if (this.uploadedParts.length === 0 && this.bufferChunks.length > 0 && this.uploadId && this.uploadKey) {
          try {
            const shortBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
            await this.uploadChunkToS3(shortBlob, 1);
            this.bufferChunks = [];
          } catch (e2) {
            console.warn('Short recording upload failed:', e2);
          }
          await this.waitForAllChunksUploaded();
        }
        if (this.uploadedParts.length > 0 && this.uploadId && this.uploadKey) {
          try {
            const completed = await this.attemptMultipartCompletion();
            if (completed) {
              this.uploadCompleted = true;
            }
          } catch (e3) {
            console.warn('Multipart completion in onstop failed:', e3);
          }
        }
        this.uploadId = '';
        this.uploadKey = '';
        if (this.recordingStooppedByUser) {
          alert('⚠️ Please do not stop recording manually. Restarting...');
          this.recordingStooppedByUser = false;
          this.startRecording();
        }
      };
      
      this.mediaRecorder.start(8000); // Capture every 8 seconds
      this.isRecording = true;
      this.recordingStartTime = Date.now();
      this.requestDataIntervalId = setInterval(() => {
        if (this.mediaRecorder?.state === 'recording') {
          this.mediaRecorder.requestData();
        }
      }, 10000);
      
      console.log('Recording started with AWS S3 upload');
      
    } catch (error: unknown) {
      const err = error as { message?: string; error?: string | { message?: string }; status?: number };
      const message =
        err?.message ||
        (typeof err?.error === 'string' ? err.error : err?.error?.message) ||
        (typeof err === 'string' ? err : 'Unknown error');
      console.error('Recording error:', error);
      this.toastService.add({
        severity: 'error',
        summary: 'Recording Error',
        detail: `Failed to start recording: ${message}. Please check your connection and try again.`
      });
    }
  }
  
  // Stop recording and complete upload (same as bot interview)
  private async stopRecording() {
    let mediaRecorderStopError: Error | null = null;
    if (this.recordingSavingInProgress) {
      return;
    }
    this.recordingSavingInProgress = true;
    this.toastService.add({
      severity: 'info',
      summary: 'Saving recording',
      detail: 'Please wait, do not close or refresh this window.',
      life: 15000
    });
    try {
      this.loadingService.showLoading();
      
      // Stop screen stream
      if (this.screenStream) {
        this.screenStream.getTracks().forEach(track => {
          track.stop();
        });
      }
      
      // Stop camera stream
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
          console.warn('MediaRecorder stop issue:', mediaRecorderStopError);
        }
      }
      
      if (this.bufferChunks.length > 0) {
        const originalConversionSetting = this.enableVideoConversion;
        this.enableVideoConversion = false;
        
        try {
          const finalBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
          this.uploadChunkToS3Async(finalBlob, this.chunkIndex++);
          this.bufferChunks = [];
        } catch (e) {
          console.warn('Final blob queue in stopRecording failed:', e);
        } finally {
          this.enableVideoConversion = originalConversionSetting;
        }
      }
      
      const safetyDelayMs = 20000;
      this.recordingCompleteSafetyTimerId = setTimeout(() => {
        this.recordingCompleteSafetyTimerId = null;
        if (this.uploadCompleted || !this.uploadId || !this.uploadKey || !this.uploadedParts?.length) {
          return;
        }
        this.attemptMultipartCompletion().then(success => {
          if (success) {
            this.uploadCompleted = true;
          }
        }).catch(() => {});
      }, safetyDelayMs);
      
      await this.waitForAllChunksUploaded();
      
      if (this.uploadedParts.length === 0 && this.bufferChunks.length > 0 && this.uploadId && this.uploadKey) {
        try {
          const shortBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
          await this.uploadChunkToS3(shortBlob, 1);
          this.bufferChunks = [];
        } catch (e2) {
          console.warn('Short recording upload failed:', e2);
        }
        await this.waitForAllChunksUploaded();
      }
      
      // Complete multipart upload when we have at least one part (and not already completed)
      if (this.uploadedParts.length > 0 && this.uploadId && this.uploadKey && !this.uploadCompleted) {
        const completionSuccess = await this.attemptMultipartCompletion();
        if (completionSuccess) {
          this.uploadCompleted = true;
          console.log('✅ Multipart upload completed successfully');
        } else {
          console.warn('⚠️ Multipart upload completion failed');
        }
      } else if (this.uploadedParts.length === 0) {
        console.warn('⚠️ No uploaded parts to complete');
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
      console.error('Error stopping recording:', error);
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
      // Cleanup resources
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
      this.preventFullscreenExit = false;
      this.showFullscreenWarning = false;
      this.clearInteractionRestrictions();
      this.stopProctoringSystem();
      
      if (this.videoElement?.nativeElement) {
        this.videoElement.nativeElement.srcObject = null;
      }
      if (this.interviewVideoElement?.nativeElement) {
        this.interviewVideoElement.nativeElement.srcObject = null;
      }
    }
  }
  
  private uploadChunkToS3Async(chunk: Blob, partNumber: number): void {
    const uploadPromise = this.uploadChunkToS3(chunk, partNumber);
    this.pendingUploads.push(uploadPromise);
    uploadPromise.catch(error => {
      // Hide upload error messages as requested
      console.error(`Failed to upload chunk ${partNumber}:`, error);
    });
  }
  
  private async uploadChunkToS3(chunk: Blob, partNumber: number) {
    try {
      if (chunk.size === 0) {
        return;
      }
      
      // Prevent uploads after multipart upload is completed
      if (this.uploadCompleted) {
        return;
      }
      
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
                mp4Chunk = await Promise.race([conversionPromise, timeoutPromise]);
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
      const maxAttempts = 5;
      const delayMs = 1500;
      const networkErrorDelayMs = 2500;
      const baseTimeoutMs = 90000;
      const timeoutPerMbMs = 40000;
      const s3PutTimeoutMs = Math.min(360000, Math.max(baseTimeoutMs, (mp4Chunk.size / (1024 * 1024)) * timeoutPerMbMs));
      let lastError: unknown;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          let uploadUrl: string;
          try {
            const presignRes = await firstValueFrom(this.commonService
              .getPresignedUrl(this.uploadId, this.uploadKey, partNumber));
            uploadUrl = presignPayload(presignRes);
          } catch (presignErr) {
            console.warn('[Recording] RCA: presign request failed', { partNumber, attempt, error: String(presignErr) });
            throw presignErr;
          }
          if (!uploadUrl) {
            throw new Error('No presigned URL in response');
          }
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
            console.warn('[Recording] RCA: S3 PUT fetch failed', { partNumber, attempt, error: String(fetchErr) });
            throw fetchErr;
          }
          clearTimeout(timeoutId);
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
          return;
        } catch (err) {
          lastError = err;
          if (attempt < maxAttempts) {
            const wait = isNetworkError(err) ? networkErrorDelayMs : delayMs;
            await new Promise(r => setTimeout(r, wait));
          }
        }
      }
      throw lastError;
    } catch (error) {
      throw error;
    }
  }
  
  private async waitForAllChunksUploaded() {
    if (this.pendingUploads.length === 0) {
      return;
    }
    const results = await Promise.allSettled(this.pendingUploads);
    this.pendingUploads = [];
    results.forEach((r, i) => {
      if (r.status === 'rejected') {
        console.warn(`Chunk upload ${i + 1} failed:`, r.reason);
      }
    });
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
      if (validParts.length !== this.uploadedParts.length) {
      }
      validParts.sort((a, b) => a.PartNumber - b.PartNumber);
      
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
        // Add timeout to prevent hanging requests
        const completionPromise = firstValueFrom(this.commonService
          .completeMultipartUpload(format.payload.uploadId, format.payload.key, format.payload.parts));
        
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Completion timeout')), 60000)
        );
        
        const completeRes = await Promise.race([completionPromise, timeoutPromise]);
        return true;
      } catch (error) {
        if (error && typeof error === 'object') {
          const errorObj = error as any;
          if (errorObj.status !== 400) {
          }
        }
      }
    }
    return false;
  }
  
  // Timer
  startTimer(): void {
    this.timeLeft = this.totalMinutes * 60;
    
    this.interval = setInterval(() => {
      if (this.timeLeft > 0) {
        this.timeLeft--;
      } else {
        this.timerExpired = true;
        this.submitCodingTest();
        clearInterval(this.interval);
      }
    }, 1000);
  }
  
  formatTime(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  
  // Coding Question
  generateCodingQuestion(): void {
    this.isGeneratingQuestion = true;
    
    // If token is present, use the new API to fetch coding test questions (like bot interview)
    if (this.token) {
      console.log('🔑 Fetching coding test questions with token:', this.token.substring(0, 20) + '...');
      this.commonService.getcodingtestquestions(this.token).subscribe({
        next: (res: any) => {
          if (res?.success && res?.data) {
            // Extract data from response
            this.difficulty = res.data.difficulty || this.difficulty;
            const remainingTime = res.data.remainingTime;
            const codingTestAttempts = res.data.codingTestAttempts;
            const jobDescription = res.data.jobDescription;
            
            // Parse the codingQuestion JSON string
            let codingQuestions = [];
            try {
              codingQuestions = JSON.parse(res.data.codingQuestion);
            } catch (e) {
              console.error('Error parsing coding question:', e);
              this.toastService.add({
                severity: 'error',
                summary: 'Error',
                detail: 'Failed to parse coding questions.'
              });
              this.isGeneratingQuestion = false;
              return;
            }
            
            // Set the first question as challenge text
            if (codingQuestions && codingQuestions.length > 0) {
              this.challengeText = codingQuestions[0];
              this.applyLanguageAndSampleFromChallenge();

              if (typeof res.data.isFacialTracking === 'boolean') {
                this.isFacialTracking = res.data.isFacialTracking;
                if (this.trackingIntegration) {
                  this.trackingIntegration.updateFacialTracking(this.isFacialTracking);
                }
              }
              
              // Set remaining time if available
              if (remainingTime) {
                this.totalMinutes = remainingTime;
                this.timeLeft = remainingTime * 60;
              }
              
              // Set username if available in response
              if (res.data.userName) {
                this.userName = res.data.userName;
              } else if (res.data.candidateName) {
                this.userName = res.data.candidateName;
              }
              
              // Map interviewID from response
              if (res.data.interviewID) {
                this.interviewScheduleID = res.data.interviewID;
                this.sessionId = this.interviewScheduleID.toString();
                console.log('✅ Interview ID mapped from response:', res.data.interviewID);
              }
              
              // Set candidate ID if available
              if (res.data.candidateId) {
                this.candidateId = res.data.candidateId;
                this.candidateID = parseInt(res.data.candidateId) || this.candidateID;
              }
              
              this.loadingService.hideLoading();
              
              console.log('✅ Coding test questions loaded successfully');
              console.log('📊 Difficulty:', this.difficulty);
              console.log('⏱️ Remaining Time:', remainingTime, 'minutes');
              console.log('🔢 Coding Test Attempts:', codingTestAttempts);
              console.log('🆔 Interview Schedule ID:', this.interviewScheduleID);
              console.log('🆔 Session ID:', this.sessionId);
            } else {
              this.toastService.add({
                severity: 'error',
                summary: 'Error',
                detail: 'No questions available.'
              });
            }
          } else {
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: res?.message || 'Failed to fetch questions.'
            });
          }
          this.isGeneratingQuestion = false;
        },
        error: (err) => {
          console.error('Error fetching questions by token:', err);
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to fetch coding test questions.'
          });
          this.isGeneratingQuestion = false;
        }
      });
    } else {
      // No token provided - cannot fetch questions
      console.error('❌ No token provided for coding test');
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Invalid access. Token is required to start coding test.'
      });
      this.isGeneratingQuestion = false;
    }
  }
  
  setLanguageSnippet(language: string): void {
    const key = (language && typeof language === 'string') ? language.toLowerCase().trim() : '';
    this.userCode = this.languageSnippets[key] ?? this.languageSnippets['javascript'] ?? '';
  }

  /**
   * Applies language and sample code from the API challenge (languageOrModel, sampleCode).
   * Call after setting challengeText from getcodingtestquestions response.
   */
  applyLanguageAndSampleFromChallenge(): void {
    if (!this.challengeText) return;
    const c = this.challengeText;
    if (c.languageOrModel != null && c.languageOrModel !== '') {
      const normalized = this.normalizeApiLanguage(c.languageOrModel);
      this.selectedLanguage = normalized;
      this.ensureLanguageInDropdown(normalized, c.languageOrModel);
      this.editorOptions = {
        ...this.editorOptions,
        language: this.getMonacoLanguage(this.selectedLanguage)
      };
    }
    if (c.sampleCode != null && c.sampleCode !== '') {
      this.userCode = c.sampleCode;
      this.apiProvidedSampleCode = c.sampleCode;
      this.apiProvidedLanguage = this.selectedLanguage;
    } else {
      this.apiProvidedSampleCode = null;
      this.apiProvidedLanguage = null;
      if (c.languageOrModel != null && c.languageOrModel !== '') {
        this.setLanguageSnippet(this.selectedLanguage);
      }
    }
  }

  private ensureLanguageInDropdown(value: string, displayLabel?: string): void {
    const exists = this.languages.some((l: { value: string }) => l.value === value);
    if (!exists && value) {
      this.languages = [...this.languages, { label: displayLabel || value, value }];
    }
  }

  private normalizeApiLanguage(apiLang: string): string {
    if (!apiLang || typeof apiLang !== 'string') return this.selectedLanguage;
    const normalized = apiLang.trim().toLowerCase();
    const mapping: Record<string, string> = {
      javascript: 'javascript',
      js: 'javascript',
      python: 'python',
      py: 'python',
      java: 'java',
      c: 'c',
      'c++': 'cpp',
      cpp: 'cpp',
      'c#': 'csharp',
      csharp: 'csharp',
      cs: 'csharp',
      go: 'go',
      golang: 'go',
      rust: 'rust',
      typescript: 'typescript',
      ts: 'typescript',
      ruby: 'ruby',
      rb: 'ruby',
      php: 'php',
      swift: 'swift',
      kotlin: 'kotlin',
      scala: 'scala',
      perl: 'perl',
      pl: 'perl',
      haskell: 'haskell',
      hs: 'haskell',
      r: 'r',
      shell: 'shell',
      bash: 'shell',
      sh: 'shell',
      dart: 'dart',
      elixir: 'elixir',
      ex: 'elixir',
      'configuration/model-driven': 'plaintext',
      'configuration': 'plaintext',
      'model-driven': 'plaintext',
      'dynamic': 'plaintext'
    };
    return mapping[normalized] ?? normalized;
  }

  /** For display: API testCase.input can be a string or an object. */
  getTestCaseInputDisplay(testCase: { input?: string | object; expectedOutput?: string | object }): string {
    if (testCase?.input == null) return '';
    if (typeof testCase.input === 'string') return testCase.input;
    try {
      return JSON.stringify(testCase.input, null, 2);
    } catch {
      return String(testCase.input);
    }
  }

  /** For display: API testCase.expectedOutput can be a string or an object. */
  getTestCaseExpectedOutputDisplay(testCase: { expectedOutput?: string | object }): string {
    if (testCase?.expectedOutput == null) return '';
    if (typeof testCase.expectedOutput === 'string') return testCase.expectedOutput;
    try {
      return JSON.stringify(testCase.expectedOutput, null, 2);
    } catch {
      return String(testCase.expectedOutput);
    }
  }

  /** Returns testCases with input stringified for API (backend expects input as string, not object). */
  private getTestCasesForApi(): { input: string; expectedOutput: string; explanation?: string }[] {
    const cases = this.challengeText?.testCases || [];
    return cases.map((tc: { input?: string | object; expectedOutput?: string | object; explanation?: string }) => ({
      input: typeof tc.input === 'object' && tc.input !== null
        ? JSON.stringify(tc.input)
        : (tc.input != null ? String(tc.input) : ''),
      expectedOutput: typeof tc.expectedOutput === 'object' && tc.expectedOutput !== null
        ? JSON.stringify(tc.expectedOutput)
        : (tc.expectedOutput != null ? String(tc.expectedOutput) : ''),
      ...(tc.explanation != null && { explanation: typeof tc.explanation === 'string' ? tc.explanation : String(tc.explanation) })
    }));
  }

  // Language Change
  onLanguageChange(event: any): void {
    const lang = this.getLanguageFromEvent(event);
    this.selectedLanguage = lang;
    if (this.apiProvidedLanguage != null && lang === this.apiProvidedLanguage && this.apiProvidedSampleCode != null) {
      this.userCode = this.apiProvidedSampleCode;
    } else {
      this.setLanguageSnippet(lang);
    }
    this.editorOptions = {
      ...this.editorOptions,
      language: this.getMonacoLanguage(lang)
    };
    // Defer so Monaco applies new options first; then set snippet (avoids wrong model / timing)
    setTimeout(() => {
      if (this.editorInstance?.getModel()) {
        this.editorInstance.getModel().setValue(this.userCode);
      }
    }, 0);
  }

  /** Normalize language from dropdown event (PrimeNG can pass value or object; sometimes null). */
  private getLanguageFromEvent(event: any): string {
    const raw = event?.value != null ? event.value : this.selectedLanguage;
    const value = typeof raw === 'string' ? raw : (raw?.value != null ? raw.value : this.selectedLanguage);
    return (value && typeof value === 'string') ? value.toLowerCase().trim() : (this.selectedLanguage || 'javascript');
  }
  
  getMonacoLanguage(language: string): string {
    const languageMap: Record<string, string> = {
      javascript: 'javascript',
      python: 'python',
      java: 'java',
      c: 'c',
      cpp: 'cpp',
      csharp: 'csharp',
      go: 'go',
      rust: 'rust',
      typescript: 'typescript',
      ruby: 'ruby',
      php: 'php',
      swift: 'swift',
      kotlin: 'kotlin',
      scala: 'scala',
      perl: 'perl',
      haskell: 'haskell',
      r: 'r',
      shell: 'shell',
      dart: 'dart',
      elixir: 'elixir',
      plaintext: 'plaintext'
    };
    return languageMap[language] ?? 'plaintext';
  }
  
  onEditorInit(editor: any): void {
    this.editorInstance = editor;
    editor.updateOptions({ 
      automaticLayout: true,
      scrollBeyondLastLine: false
    });
  }
  
  // Submit
  showSubmitDialog(): void {
    this.showSubmitConfirmation = true;
  }
  
  cancelSubmit(): void {
    this.showSubmitConfirmation = false;
  }
  
  async confirmSubmit(): Promise<void> {
    this.showSubmitConfirmation = false;
    this.isSubmittingSolution = true;
    
    try {
      // Stop recording and complete upload immediately
      console.log('🛑 Stopping recording and completing upload...');
      await this.stopRecording();
      console.log('✅ Recording stopped and upload completed');
      
      // Now proceed with code evaluation
      this.submitCodingTest();
    } catch (error) {
      console.error('Error stopping recording:', error);
      this.isSubmittingSolution = false;
      this.loadingService.hideLoading();
      this.toastService.add({
        severity: 'error',
        summary: 'Upload Error',
        detail: 'Failed to complete video upload.'
      });
    }
  }
  
  // Build Code (test without ending interview)
  buildCode(): void {
    if (!this.userCode || this.userCode.trim().length === 0) {
      this.toastService.add({
        severity: 'warn',
        summary: 'No Code',
        detail: 'Please write some code before building'
      });
      return;
    }
    
    this.isBuildingCode = true;
    
    const payload = {
      userCode: String(this.userCode ?? ''),
      programmingLanguage: this.selectedLanguage,
      testCases: this.getTestCasesForApi(),
      description: this.challengeText?.description || '',
      expectedOutput: this.challengeText?.expectedOutput || ''
    };

    // Call real API
    this.companyService.evaluatecodingquestions(payload).subscribe({
      next: (res: any) => {
        this.buildResults = {
          score: res.score ?? 0,
          totalScore: 100,
          feedback: res.feedback ?? '',
          testCases: res.testResults || [],
          passed: res.passed ?? false,
          timestamp: new Date().toISOString()
        };
        
        this.isBuildingCode = false;
        
        // Collapse question panel and show build results
        this.isQuestionPanelVisible = false;
        
        this.toastService.add({
          severity: res.passed ? 'success' : 'info',
          summary: 'Build Complete',
          detail: `Score: ${this.buildResults.score}/100. Check results below.`
        });
      },
      error: (err) => {
        console.error('Build error:', err);
        this.isBuildingCode = false;
        this.toastService.add({
          severity: 'error',
          summary: 'Build Failed',
          detail: 'Failed to build code. Please try again.'
        });
      }
    });
  }
  
  submitCodingTest(): void {
      // Stop facial tracking immediately
      this.stopProctoringSystem();
    // Show loading for evaluation phase
    this.loadingService.showLoading();
    // Stop recording and screen sharing if active
    if (this.isRecording) {
      this.stopRecording().catch(error => {
        console.error('Error stopping recording during submit:', error);
      });
    } else {
      // If not recording, still stop screen sharing and camera streams
      if (this.screenStream) {
        this.screenStream.getTracks().forEach(track => track.stop());
        this.screenStream = null;
        this.isScreenSharingActive = false;
      }
      if (this.cameraStream) {
        this.cameraStream.getTracks().forEach(track => track.stop());
        this.cameraStream = null;
        this.isCameraOn = false;
      }
    }
    
    this.preventFullscreenExit = false;
    this.showFullscreenWarning = false;
    this.clearInteractionRestrictions();
    
    // Stop timer
    if (this.interval) {
      clearInterval(this.interval);
    }
    
    // Evaluate code – stringify testCase.input when object so API receives strings
    const payload = {
      userCode: String(this.userCode ?? ''),
      programmingLanguage: this.selectedLanguage,
      testCases: this.getTestCasesForApi(),
      description: this.challengeText?.description || '',
      expectedOutput: this.challengeText?.expectedOutput || ''
    };

    // Call real API
    this.companyService.evaluatecodingquestions(payload).subscribe({
      next: (res: any) => {
        this.evaluationResults = {
          score: res.score ?? 0,
          totalScore: 100,
          feedback: res.feedback ?? '',
          testCases: res.testResults || [],
          passed: res.passed ?? false
        };
        
        this.interviewCompleted = true;
        this.isSubmittingSolution = false;
        this.loadingService.hideLoading();
        
        // Exit fullscreen
        this.exitFullscreen();
        
        // Save result to backend
        this.saveTestResult();
        
        this.toastService.add({
          severity: 'success',
          summary: 'Submitted',
          detail: 'Your coding test has been submitted successfully!'
        });
      },
      error: (err) => {
        console.error('Submit error:', err);
        this.isSubmittingSolution = false;
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Submission Failed',
          detail: 'Failed to submit test. Please try again.'
        });
      }
    });
  }
  
  // Save test result to backend
  saveTestResult(): void {
    // Structure the result object (will be JSON stringified)
    const resultObject = {
      score: this.evaluationResults?.score || 0,
      totalScore: this.evaluationResults?.totalScore || 100,
      feedback: this.evaluationResults?.feedback || '',
      testCases: this.evaluationResults?.testCases || [],
      userCode: String(this.userCode ?? ''),
      title: this.challengeText?.title || '',
      description: this.challengeText?.description || '',
      expectedOutput: this.challengeText?.expectedOutput || '',
      programmingLanguage: this.selectedLanguage,
      difficulty: this.difficulty,
      violations: this.violations || [],
      violationCount: this.violationCount,
      timestamp: new Date().toISOString()
    };
    
    // Create payload with JSON stringified result
    const payload = {
      interviewScheduleID: this.interviewScheduleID,
      result: JSON.stringify(resultObject),
      token: this.token
    };
    
    this.companyService.saveCodingQuestionResult(payload).subscribe({
      next: (response) => {
        console.log('Result saved successfully', response);
      },
      error: (error) => {
        console.error('Error saving result:', error);
      }
    });
  }
  
  // Panel Controls
  toggleLeftPanel(): void {
    this.isLeftPanelVisible = !this.isLeftPanelVisible;
    setTimeout(() => {
      this.editorInstance?.layout();
    }, 300);
  }
  
  toggleQuestionPanel(): void {
    this.isQuestionPanelVisible = !this.isQuestionPanelVisible;
  }
  
  // Score
  getScoreClass(): string {
    if (!this.evaluationResults) return 'score-default';
    const percentage = (this.evaluationResults.score / this.evaluationResults.totalScore) * 100;
    if (percentage >= 80) return 'score-excellent';
    if (percentage >= 60) return 'score-good';
    if (percentage >= 40) return 'score-average';
    return 'score-poor';
  }
  
  getScorePercentage(): number {
    if (!this.evaluationResults) return 0;
    return Math.round((this.evaluationResults.score / this.evaluationResults.totalScore) * 100);
  }
  
  // Build Results Methods
  getBuildScoreClass(): string {
    if (!this.buildResults) return 'score-default';
    const percentage = (this.buildResults.score / this.buildResults.totalScore) * 100;
    if (percentage >= 80) return 'score-excellent';
    if (percentage >= 60) return 'score-good';
    if (percentage >= 40) return 'score-average';
    return 'score-poor';
  }
  
  getBuildScorePercentage(): number {
    if (!this.buildResults) return 0;
    return Math.round((this.buildResults.score / this.buildResults.totalScore) * 100);
  }
  
  // Violation Handling
  onViolationDetected(event: any): void {
    this.ngZone.run(() => {
      const violationRecord = {
        ...event,
        timestamp: new Date()
      };
      this.violations.push(violationRecord);
      this.violationCount = this.violations.length;
      
      this.showWarning(event);
      
      console.log('🚨 Violation detected:', violationRecord);
      console.log('📊 Total violations:', this.violationCount);
    });
  }
  
  showWarning(violation: any): void {
    let message = 'Warning! Unusual activity detected.';
    
    if (typeof violation === 'string') {
      message = violation;
    } else if (violation) {
      const violationType = (violation.violationType || violation.type || '').toString().toLowerCase();
      const trackingSystem = (violation.trackingSystem || '').toString().toLowerCase();
      const description = violation.violationDescription || violation.message || violation.warningMessage;
      
      const mappedMessage = this.mapViolationMessage(violationType, trackingSystem);
      message = description || mappedMessage || message;
    }
    
    this.warningMessage = message;
    this.showWarningPopup = true;
    
    if (this.warningAutoHideTimer) {
      clearTimeout(this.warningAutoHideTimer);
    }
    
    this.warningAutoHideTimer = setTimeout(() => {
      this.showWarningPopup = false;
      console.log('⏱️ Warning auto-hidden after 5 seconds');
    }, 5000);
    
    console.log('⚠️ Warning popup displayed:', this.warningMessage);
  }
  
  private mapViolationMessage(type: string, system: string): string | undefined {
    const key = type || system;
    const messages: Record<string, string> = {
      'multiple_faces': 'Warning! Multiple faces detected. Only you should be visible.',
      'no_face': 'Warning! Face not detected. Please stay in frame.',
      'face_not_visible': 'Warning! Your face is not visible. Please stay in frame.',
      'looking_away': 'Warning! Please keep your eyes on the screen.',
      'looking_up': 'Warning! Looking up detected. Please focus on the screen.',
      'looking_down': 'Warning! Looking down detected. Please focus on the screen.',
      'looking_left': 'Warning! Looking away detected. Please focus on the screen.',
      'looking_right': 'Warning! Looking away detected. Please focus on the screen.',
      'eye_tracking': 'Warning! Eye tracking violation detected.',
      'voice_tracking': 'Warning! Voice activity detected. Please remain silent.',
      'voice_detected': 'Warning! Voice detected. Please remain silent.',
      'multiple_voice_detected': 'Warning! Multiple voices detected.',
      'keyboard_tracking': 'Warning! Restricted keyboard shortcut detected.',
      'tab_switch': 'Warning! Tab switching detected.',
      'tab_switching': 'Warning! Tab switching detected.',
      'copy_paste': 'Warning! Copy-paste activity detected.',
      'copying_attempt': 'Warning! Copy/paste attempt detected.',
      'forbidden_key': 'Warning! Restricted keyboard shortcut detected.',
      'paste_attempt': 'Warning! Pasting content is not allowed.',
      'screenshot_attempt': 'Warning! Screenshot attempt detected.',
      'devtools_opened': 'Warning! Developer tools usage detected.',
      'fullscreen_exit': 'Warning! Please return to fullscreen mode.',
      'external_sound': 'Warning! External sound detected.',
      'voice': 'Warning! Voice tracking violation detected.',
      'eye': 'Warning! Eye tracking violation detected.',
      'keyboard': 'Warning! Keyboard tracking violation detected.'
    };
    
    return messages[key] || messages[type] || messages[system];
  }
  
  closeWarning(): void {
    this.showWarningPopup = false;
    if (this.warningAutoHideTimer) {
      clearTimeout(this.warningAutoHideTimer);
    }
  }
  
  onTrackingWarning(warning: string): void {
    if (!warning) {
      return;
    }
    this.ngZone.run(() => this.showWarning(warning));
  }
  
  onTrackingStatusChanged(status: ProctoringSystemStatus): void {
    console.log('🔍 Proctoring status updated:', status);
  }
  
  private startProctoringSystem(): void {
    const integration = this.trackingIntegration;
    if (!integration) {
      return;
    }
    try {
      integration.updateFacialTracking(this.isFacialTracking);
      integration.startTracking();
    } catch (error) {
      console.error('Error starting proctoring system:', error);
    }
  }

  private stopProctoringSystem(): void {
    if (!this.trackingIntegration) {
      return;
    }
    try {
      this.trackingIntegration.stopTracking();
      this.trackingIntegration.endSession();
    } catch (error) {
      console.error('Error stopping proctoring system:', error);
    }
  }

  private handleFullscreenChange = (_event: Event) => {
    const isCurrentlyFullscreen = this.isInFullscreen();
    this.isFullscreen = isCurrentlyFullscreen;
    this.isInFullscreenMode = isCurrentlyFullscreen;

    if (!isCurrentlyFullscreen && this.preventFullscreenExit && this.interviewStarted) {
      this.showFullscreenWarning = true;
      setTimeout(() => {
        this.enterFullscreen().catch(() => this.setupFullscreenClickHandlers());
      }, 1000);
    } else if (isCurrentlyFullscreen) {
      this.showFullscreenWarning = false;
    }
  };

  private setupFullscreenClickHandlers(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.removeFullscreenClickHandlers();
    this.document.addEventListener('click', this.fullscreenClickHandler, { once: true });
    this.document.addEventListener('touchstart', this.fullscreenClickHandler, { once: true });
    this.fullscreenReenableKeyHandler = (event: KeyboardEvent) => {
      this.document.removeEventListener('keydown', this.fullscreenReenableKeyHandler!);
      this.fullscreenReenableKeyHandler = null;
      this.enterFullscreen().catch(() => {
        this.toastService.add({
          severity: 'warn',
          summary: 'Fullscreen Notice',
          detail: 'Please press F11 to enter fullscreen mode for the best experience.'
        });
      });
    };
    this.document.addEventListener('keydown', this.fullscreenReenableKeyHandler, { once: true });
  }

  private removeFullscreenClickHandlers(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.document.removeEventListener('click', this.fullscreenClickHandler);
    this.document.removeEventListener('touchstart', this.fullscreenClickHandler);
    if (this.fullscreenReenableKeyHandler) {
      this.document.removeEventListener('keydown', this.fullscreenReenableKeyHandler);
      this.fullscreenReenableKeyHandler = null;
    }
  }

  private applyInteractionRestrictions(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    const body = this.document.body;
    body.style.userSelect = 'none';
    (body.style as any).webkitUserSelect = 'none';
    (body.style as any).MozUserSelect = 'none';
    (body.style as any).msUserSelect = 'none';
    body.oncontextmenu = (event: Event) => {
      event.preventDefault();
      return false;
    };
  }

  private clearInteractionRestrictions(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    const body = this.document.body;
    body.style.userSelect = 'auto';
    (body.style as any).webkitUserSelect = 'auto';
    (body.style as any).MozUserSelect = 'auto';
    (body.style as any).msUserSelect = 'auto';
    body.oncontextmenu = null;
  }

  private isInFullscreen(): boolean {
    if (!isPlatformBrowser(this.platformId)) {
      return false;
    }
    const doc: any = this.document;
    return !!(doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement || doc.msFullscreenElement);
  }

  returnToFullscreen(): void {
    this.showFullscreenWarning = false;
    this.enterFullscreen().catch(() => this.setupFullscreenClickHandlers());
  }
  
  // Cleanup
  ngOnDestroy(): void {
    this.stopProctoringSystem();
    this.preventFullscreenExit = false;
    this.showFullscreenWarning = false;
    this.clearInteractionRestrictions();
    this.removeFullscreenClickHandlers();
    if (isPlatformBrowser(this.platformId)) {
      this.document.removeEventListener('fullscreenchange', this.handleFullscreenChange);
      (this.document as any).removeEventListener?.('webkitfullscreenchange', this.handleFullscreenChange);
      (this.document as any).removeEventListener?.('mozfullscreenchange', this.handleFullscreenChange);
      (this.document as any).removeEventListener?.('MSFullscreenChange', this.handleFullscreenChange);
    }
    if (this.interval) {
      clearInterval(this.interval);
    }
    
    if (this.warningAutoHideTimer) {
      clearTimeout(this.warningAutoHideTimer);
    }
    
    if (this.isRecording) {
      // stopRecording now handles all cleanup
      this.stopRecording().catch(error => {
        console.error('Error stopping recording on destroy:', error);
      });
    } else {
      // Manual cleanup if not recording
      if (this.cameraStream) {
        this.cameraStream.getTracks().forEach(track => track.stop());
      }
      
      if (this.screenStream) {
        this.screenStream.getTracks().forEach(track => track.stop());
      }
    }
    
    this.exitFullscreen();
  }
  
  // Utility
  generateSessionId(): string {
    return `coding-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
  
  goBackToInterview(): void {
    this.router.navigate(['/company/view-interview'], {
      queryParams: {
        interviewScheduleID: this.interviewScheduleID
      }
    });
  }

  closeAndReturnHome(): void {
    this.router.navigate(['/']);
  }

  closeScreenPermissionModal(): void {
    // Prevent closing modal during active interview without screen sharing
    if (this.interviewStarted && !this.interviewCompleted && !this.isScreenSharingActive) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Screen Sharing Required',
        detail: 'You must restart screen sharing to continue the interview. Please click "Try Again".',
        life: 5000
      });
      return; // Don't close the modal
    }
    
    this.showScreenPermissionModal = false;
    this.screenPermissionMessage = '';
  }

  retryScreenSharing(): void {
    // Trigger the actual screen share attempt
    this.attemptScreenShare();
  }

  // Start screen share from modal - for first time
  startScreenShare(): void {
    this.attemptScreenShare();
  }

  getAvatarColor(name: string): string {
    const colors = ['#F59E42', '#4F8A8B', '#A28089', '#6A89CC', '#F6C90E', '#FF6F61', '#6B4226', '#22BD52'];
    let hash = 0;
    const str = name || '';
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  }

  public setCompanyLogo(): void {
    // Company data comes from URL query parameters
    const queryParams = this.route.snapshot.queryParams;
    
    // Try URL params first
    const companyID = queryParams['companyID'];
    const companyName = queryParams['companyName'] || '';
    const companyLogoPath = queryParams['companyLogoPath'];
    
    // Set company initials and color
    const nameParts = companyName.trim().split(' ');
    if (nameParts.length >= 2) {
      this.companyInitials = (nameParts[0].charAt(0) + nameParts[1].charAt(0)).toUpperCase();
    } else if (nameParts.length === 1 && nameParts[0]) {
      this.companyInitials = nameParts[0].charAt(0).toUpperCase();
    } else {
      this.companyInitials = '';
    }
    this.companyAvatarColor = this.getAvatarColor(companyName);
    
    // Show company initials by default until logo loads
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

