import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { Component, ElementRef, HostListener, Inject, PLATFORM_ID, ViewChild, ChangeDetectorRef } from '@angular/core';
import { UserService } from '../../../shared/services/user.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { ScreenRecorderService } from '../../../shared/services/screen-recording.service';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Store } from '@ngrx/store';
import { CommonService } from '../../../shared/services/common.service';
import { IAppState } from '../../store/core.state';
import { loadMasterDataAction } from '../../store/master-data/master-data.actions';

@Component({
  selector: 'hb-bot-interview',
  templateUrl: './bot-interview.component.html',
  styleUrl: './bot-interview.component.scss'
})
export class BotInterviewComponent  {

  apiresponse: any 
   images = {
    logo: `/assets/app-images/logo.png`,
    white_logo: `/assets/app-images/logo-white.png`,
    hiperbrains_logo: `/assets/images-v2/HiperBrainsLogo.svg`,
    stopwatch_icon: `/assets/images-v2/stopwatch.svg`,
  }

  @ViewChild("videoElement") public videoElement!: ElementRef;
  private stream: MediaStream | null = null;
  viewTermAndConditions: boolean = true;
  TandCChecked: boolean = false;
  termsContent: string = ''
  userName: string = 'User'; // Default user name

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

  totalMinutes = 30;  // Set the initial countdown time
  timeLeft!: number;   // Time left in seconds
  interval: any;
  timerExpired: boolean = false;
  lastQuestion: any
  isExpiredToastDisplayed: boolean = false;
  showWarningPopup: boolean = false;
  warningMessage: string = 'Warning! Unusual activity detected. Please avoid switching tabs or pasting content.';
  interviewScheduleID :number = 0 ;

  @HostListener('window:beforeunload', ['$event'])
  unloadNotification($event: any): void {
     this.stopRecording();
  }

  constructor(
    private rotuer: Router,
    private userService: UserService,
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
        // Set up camera immediately if no terms are required
        setTimeout(async () => {
          await this.setupDevicesid();
        }, 1000); // Small delay to ensure component is fully loaded
      }
    });
  } 

  ngOnDestroy(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.document.removeEventListener('visibilitychange', this.handleBrowserEvents);
      window.removeEventListener('keydown', this.handleBrowserEvents);
      window.removeEventListener('paste', this.handlePasteEvent);
    }
  }
handlePasteEvent = (event: ClipboardEvent): void => {
  console.warn('Paste action detected');
    this.warningMessage = 'Warning! Pasting content is not allowed.';
  this.showWarningPopup = true;
};

  handleBrowserEvents = (event: any): void => {this.next
    if (this.document.hidden) {
      console.warn('Tab switched or browser minimized');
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
          
          console.log('Timer initialized - totalMinutes:', this.totalMinutes, 'timeLeft:', this.timeLeft);
          
          // Set up camera if terms are not being shown
          if (!this.viewTermAndConditions) {
            await this.setupDevicesid();
          }
          
          // Start timer if interview is already in progress
          if (this.interviewStarted && !this.interval) {
            this.startCountdown();
          }
        }
      }, error: (err: any) => {
        if (isPlatformBrowser(this.platformId)) {
          if(err.status == 401){
             //   this.userService.clearLoginUser();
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

      if (!data?.core?.masterData) {
        this.loadingService.showLoading()
        this.commonService.getMasterData().subscribe(masterData => {
          this.loadingService.hideLoading()
          this.store.dispatch(loadMasterDataAction({ masterData }));
        })
      }

      this.loadingService.showLoading()
      this.questionset = this.apiresponse?.data?.skillGroups.filter((x: any) => x?.questions?.length)
      this.questionset = this.questionset?.map((dat: any) => {
        const val = data?.core?.masterData?.skills?.find((e: any) => e.skillID == dat?.skillID)
        dat.label = val?.skillName
        
        // Initialize submission status for all questions
        if (dat.questions && dat.questions.length > 0) {
          dat.questions = dat.questions.map((question: any) => ({
            ...question,
            submissionStatus: 'not-submitted' // Default status
          }));
        }
        
        return dat
      })
      
      const lastSkill = this.questionset[this.questionset.length - 1];
      const questions = lastSkill.questions;
      this.lastQuestion = questions[questions.length - 1];
      
      // Set user name from API response if available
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
    this.startCountdown()
    this.interviewStarted = true
    this.selectedSkillIdIndex = this.questionset.findIndex((item: any) => item.skillID == this.selectedSkillId)
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions[0]?.questionID
    this.submitAnswer();
  }

  async acceptTandC() {
    this.loadingService.showLoading()
    this.viewTermAndConditions = false;
    this.visible = false
    await this.setupDevicesid();
    this.startRecording()
    // Automatically start the interview flow after accepting terms
    this.interviewStarted = true;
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
    
    // Start interview and timer
    this.interviewStarted = true;
    this.startCountdown();
    console.log('Interview started via selectSkillAndStart');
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
      
      // Immediately set submission status based on whether answer is selected
      if (answerid) {
        selectedSkillQuestion.questions[ind].submissionStatus = 'submitted-answered';
      } else {
        selectedSkillQuestion.questions[ind].submissionStatus = 'submitted-null';
      }
      
      // Trigger change detection immediately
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
    this.interviewStarted = false
    this.submitInterviewAndStopRecording()
  }
    async submitInterviewAndStopRecording() {
  try {
    this.loadingService.showLoading();
    await this.stopRecording();
    await this.submitBotInterview();
    this.loadingService.hideLoading();
  } catch (error) {
    console.error('Failed to complete interview:', error);
    this.toastService.add({
      severity: 'error',
      summary: 'Upload Error',
      detail: 'Failed to complete recording upload'
    });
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
private readonly MIN_CHUNK_SIZE = 5 * 1024 * 1024; // 5 MB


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
              cursor: 'always'
            },
            audio:true
          };
          // 1. Get screen + system audio

          const displayStream = await navigator.mediaDevices.getDisplayMedia(constraints);

          // 2. Get microphone audio
          const micStream = await navigator.mediaDevices.getUserMedia({
            audio: true,
          });

          // 3. Check entire screen selected
          const videoTrack = displayStream.getVideoTracks()[0];
          const surface = videoTrack.getSettings().displaySurface;
          const isEntireScreen = surface === 'monitor';

          // 4. Check both audio tracks exist and are live
          const displayAudioTrack = displayStream.getAudioTracks()[0];
          const micAudioTrack = micStream.getAudioTracks()[0];

          const hasDisplayAudio = displayAudioTrack && displayAudioTrack.enabled && displayAudioTrack.readyState === 'live';
          const hasMicAudio = micAudioTrack && micAudioTrack.enabled && micAudioTrack.readyState === 'live';

          if (isEntireScreen && hasDisplayAudio && hasMicAudio) {
            console.log('✅ Entire screen, system audio, and microphone access granted.');

            // ✅ Merge mic + system audio via AudioContext
            const context = new AudioContext();
            const destination = context.createMediaStreamDestination();

            const systemSource = context.createMediaStreamSource(displayStream);
            const micSource = context.createMediaStreamSource(micStream);

            systemSource.connect(destination);
            micSource.connect(destination);

            // Build final stream: video + mixed audio
            const combinedStream = new MediaStream([
              ...displayStream.getVideoTracks(),
              ...destination.stream.getAudioTracks()
            ]);

            this.stream = combinedStream;

            // ❗Restart recording if manually stopped
            this.stream.getTracks().forEach(track => {
              track.onended = async () => {
                this.recordingStooppedByUser = true;
                alert("⚠️ Screen sharing was stopped. Uploading previous session and restarting...");
                await this.stopRecording();
                this.startRecording(); // auto restart
              };
            });

            break; // ✅ Success
          }

          // ❌ Stop and retry if invalid selection
          [...displayStream.getTracks(), ...micStream.getTracks()].forEach(track => track.stop());
          this.stream = null;

          if (!isEntireScreen) alert("⚠️ Please select **'Entire Screen'** (not window or tab).");
          if (!hasDisplayAudio || !hasMicAudio) alert("⚠️ Please allow both **system audio** and **microphone access**.");

          attempts++;

        } catch (err) {
          console.warn('🚫 User cancelled screen or mic access.');
          alert("⚠️ You must allow **screen and microphone access** to proceed.");
          this.stream = null;
          attempts++;
        }
      }

      if (!this.stream) {
        alert("❌ Unable to start screen sharing. Please try again.");
        return;
      }

      // ▶️ Begin Recording
      const fileName = `session-${Date.now()}.webm`;
      const initRes = await this.commonService.initiateMultipartUpload(fileName, this.interviewScheduleID).toPromise();
      this.uploadId = initRes.uploadId;
      this.uploadKey = initRes.key;

      this.chunkIndex = 1;
      this.uploadedParts = [];
      this.pendingUploads = [];
      this.bufferChunks = [];

      this.mediaRecorder = new MediaRecorder(this.stream, {
        mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
          ? 'video/webm;codecs=vp9'
          : 'video/webm',
      });

      this.mediaRecorder.ondataavailable = async (event) => {
        if (event.data && event.data.size > 0) {
          this.bufferChunks.push(event.data);

          const bufferedBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
          if (bufferedBlob.size >= this.MIN_CHUNK_SIZE) {
            await this.uploadChunkToS3(bufferedBlob, this.chunkIndex++);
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

        const completeRes = await this.commonService
          .completeMultipartUpload(this.uploadId, this.uploadKey, this.uploadedParts)
          .toPromise();

        console.log('✅ Upload complete:', completeRes.location);

        if (this.recordingStooppedByUser) {
          alert('⚠️ Please do not stop recording manually. Restarting...');
          this.recordingStooppedByUser = false;
          this.startRecording(); // restart
        }
      };

      this.mediaRecorder.start(10000); // 10-sec chunks
      this.isRecording = true;

    } catch (error) {
      console.error('❌ Error starting screen recording:', error);
    }
  }


private async stopRecording() {
  try {
     this.loadingService.showLoading();
    // Stop media tracks first
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
    }

    // Stop the media recorder if active
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
      await new Promise<void>((resolve) => {
        this.mediaRecorder!.onstop = () => resolve();
      });
    }

    // Process any remaining buffered chunks
    if (this.bufferChunks.length > 0) {
      const finalBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
      await this.uploadChunkToS3(finalBlob, this.chunkIndex++);
      this.bufferChunks = [];
    }

    // Wait for all pending uploads to complete
    await this.waitForAllChunksUploaded();

    // Only complete multipart upload if we have parts
    if (this.uploadedParts.length > 0) {
      const completeRes = await this.commonService
        .completeMultipartUpload(this.uploadId, this.uploadKey, this.uploadedParts)
        .toPromise();
      console.log('Upload completed successfully:', completeRes.location);
    } else {
      console.warn('No parts were uploaded - skipping multipart completion');
    }

    this.isRecording = false;
  } catch (error) {
    console.error('Error during recording stop:', error);
    throw error; // Re-throw to handle in calling function
  }
  finally {
    this.loadingService.hideLoading(); 
  }
}

private async waitForAllChunksUploaded() {
  try {
    await Promise.all(this.pendingUploads);
    this.pendingUploads = []; // Clear the pending uploads array
  } catch (error) {
    console.error('Error waiting for uploads to complete:', error);
    throw error;
  }
}

private async uploadChunkToS3(chunk: Blob, partNumber: number) {
  try {
    // Skip empty chunks
    if (chunk.size === 0) {
      console.log(`Skipping empty chunk ${partNumber}`);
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
      throw new Error(`Upload failed with status ${response.status}`);
    }

    const etag = response.headers.get('ETag')?.replace(/"/g, '');
    if (!etag) {
      throw new Error('No ETag received from S3');
    }

    this.uploadedParts.push({ PartNumber: partNumber, ETag: etag });
    console.log(`Successfully uploaded chunk ${partNumber} (${chunk.size} bytes)`);
  } catch (error) {
    console.error(`Chunk ${partNumber} upload failed:`, error);
    throw error;
  }
}

private handleStopSharing() {
  this.recordingStooppedByUser = true;
  this.stopRecording();
}

  stepperClick(event: any) {
    // Handle both index and event object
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
    
    // Set current question ID for the selected skill
    this.currentQuestionID = this.getSelectedSkillQuestion()?.questions[0]?.questionID;
    
    // Start interview and timer if not already started
    if (!this.interviewStarted) {
      this.interviewStarted = true;
      this.startCountdown();
      console.log('Interview started via stepperClick');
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
      return 'current'; // Current question with black border
    } else if (question?.submissionStatus === 'submitted-answered' || (question?.answer && question?.submissionStatus !== 'submitted-null')) {
      return 'attempted'; // Blue for questions with answered submissions
    } else if (question?.submissionStatus === 'submitted-null') {
      return 'unanswered'; // Red for questions with null answer submissions
    } else {
      return 'not-attempted'; // Grey for not attempted questions
    }
  }

  getSmartPaginationDots(): any[] {
    const questions = this.getSelectedSkillQuestion()?.questions || [];
    const totalQuestions = questions.length;
    
    // For better UX, show all questions if 30 or fewer, otherwise use smart pagination
    if (totalQuestions <= 30) {
      return questions.map((_: any, index: number) => ({
        index,
        type: 'number',
        value: index + 1
      }));
    }
    
    const dots: any[] = [];
    
    // Always show first question
    dots.push({
      index: 0,
      type: 'number',
      value: 1
    });
    
    // Calculate range around current question
    const start = Math.max(1, this.currentSelectedQuestion - 2);
    const end = Math.min(totalQuestions - 2, this.currentSelectedQuestion + 2);
    
    // Add ellipsis if there's a gap after first question
    if (start > 1) {
      dots.push({
        type: 'ellipsis',
        value: '...'
      });
    }
    
    // Add questions around current question
    for (let i = start; i <= end; i++) {
      dots.push({
        index: i,
        type: 'number',
        value: i + 1
      });
    }
    
    // Add ellipsis if there's a gap before last question
    if (end < totalQuestions - 2) {
      dots.push({
        type: 'ellipsis',
        value: '...'
      });
    }
    
    // Always show last question if not already included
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
          return false; // Found an unanswered question
        }
      }
    }
    
    return true; // All questions answered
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
        // Update submission status based on API response
        let ind: any = this.getSelectedSkillQuestion()?.questions.findIndex((e: any) => e?.questionID == this.currentQuestionID)
        const selectedSkillQuestion = this.getSelectedSkillQuestion();
        if (selectedSkillQuestion?.questions && ind >= 0 && ind < selectedSkillQuestion.questions.length) {
          if (payload.answerID === null) {
            selectedSkillQuestion.questions[ind].submissionStatus = 'submitted-null';
          } else {
            selectedSkillQuestion.questions[ind].submissionStatus = 'submitted-answered';
          }
          // Trigger change detection to update pagination colors immediately
          this.cdr.detectChanges();
        }
      }, error: (err: any) => {
        if (isPlatformBrowser(this.platformId)) {
          if (isPlatformBrowser(this.platformId)) {
            if(err.status == 401){
                //  this.userService.clearLoginUser();
                  this.loadingService.hideLoading()
                  this.rotuer.navigate(['/home']);
                   console.error('bot interview submit failed ');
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
          if (isPlatformBrowser(this.platformId)) {
            if(err.status == 401){
                 // this.userService.clearLoginUser();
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
      }
    })
  }

  onInterviewCompleted(){
    this.interviewCompleted = false;
    this.stopCamera();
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
    this.interviewCompleted = true;
    this.timerExpired = false;
  }

  isTimerRunning(): boolean {
    return this.interval !== null && this.interval !== undefined;
  }

  startCountdown() {
    console.log('Starting countdown with timeLeft:', this.timeLeft);
    console.log('Interview started status:', this.interviewStarted);
    
    this.timeLeft = this.commonService.convertTimeToSeconds(this.totalMinutes); // Convert minutes to seconds
    console.log('Converted timeLeft:', this.timeLeft);
    
    // Clear any existing interval
    if (this.interval) {
      clearInterval(this.interval);
    }
    
    this.interval = setInterval(() => {
      console.log('Timer tick - timeLeft:', this.timeLeft);
      if (this.timeLeft > 0) {
        this.timeLeft--;
        this.cdr.detectChanges(); // Force change detection to update UI
        console.log('Updated timeLeft:', this.timeLeft);
      } else {
        console.log('Timer expired');
        this.triggerTimerEndEvent();
        clearInterval(this.interval);
      }
    }, 1000);
    
    console.log('Timer interval set:', this.interval);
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
    this.finalSubmit()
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
        return false; // Found an unanswered question
      }
    }
    
    return true; // All questions in current skill are answered
  }

}
