import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { Component, ElementRef, HostListener, Inject, PLATFORM_ID, ViewChild } from '@angular/core';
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
  }

  @ViewChild("videoElement") public videoElement!: ElementRef;
  private stream: MediaStream | null = null;
  viewTermAndConditions: boolean = true;
  TandCChecked: boolean = false;
  termsContent: string = ''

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

  ) {
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.document.addEventListener('visibilitychange', this.handleBrowserEvents);
      window.addEventListener('keydown', this.handleBrowserEvents);
      window.addEventListener('paste', this.handlePasteEvent);
    }
     this.commonService.getTermsAndConditions('Bot')
    .subscribe((res: any) => {
      if (res?.data?.termsAndConditions) {
        this.termsContent = res.data.termsAndConditions;
        this.viewTermAndConditions = true;
      } else {
        this.viewTermAndConditions = false;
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
      next: (res: any) => {
        
        if (res.success) {
          this.fetchQuestionSet(res)
          this.totalMinutes = res.data.timeLeft;
          this.timeLeft = this.commonService.convertTimeToSeconds(this.totalMinutes);
          this.interviewScheduleID = res.data.interviewScheduleID;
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
        return dat
      })
      
      const lastSkill = this.questionset[this.questionset.length - 1];
      const questions = lastSkill.questions;
      this.lastQuestion = questions[questions.length - 1];
      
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
    await this.startRecording()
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
private readonly MIN_CHUNK_SIZE =  5* 1024 * 1024; // 5 MB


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
            audio: {
              echoCancellation: false,
              noiseSuppression: false,
              autoGainControl: false
            }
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

        console.log('✅ Upload complete:', completeRes.location);

        if (this.recordingStooppedByUser) {
          alert('⚠️ Please do not stop recording manually. Restarting...');
          this.recordingStooppedByUser = false;
          this.startRecording(); // restart
        }
      };
      this.mediaRecorder.start(5000);
      this.isRecording = true;

    } catch (error) {
      console.error('❌ Error starting screen recording:', error);
    }
  }


private async stopRecording(): Promise<void> {
  try {
    this.loadingService.showLoading();
    
    // 1. Stop all media tracks first
    if (this.stream) {
      this.stream.getTracks().forEach(track => {
        track.stop();
        track.enabled = false; // Explicitly disable
      });
      this.stream = null;
    }

    // 2. Handle MediaRecorder stop sequence
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      // Request final data
      this.mediaRecorder.requestData();
      
      // Wait for the final data to be available
      await new Promise<void>((resolve) => {
        const timeout = setTimeout(() => resolve(), 1000); // Fallback timeout
        this.mediaRecorder!.ondataavailable = (event) => {
          if (event.data && event.data.size > 0) {
            this.bufferChunks.push(event.data);
          }
          clearTimeout(timeout);
          resolve();
        };
      });

      // Stop the recorder
      await new Promise<void>((resolve) => {
        this.mediaRecorder!.onstop = () => resolve();
        this.mediaRecorder!.stop();
      });
    }

    // 3. Process any remaining buffered chunks
    if (this.bufferChunks.length > 0) {
      try {
        const finalBlob = new Blob(this.bufferChunks, { type: 'video/webm' });
        await this.uploadChunkToS3(finalBlob, this.chunkIndex++);
      } catch (uploadError) {
        console.error('Error uploading final chunk:', uploadError);
        // Consider implementing a retry mechanism for the final chunk
      }
    }

    // 4. Wait for all pending uploads to complete
    await this.waitForAllChunksUploaded();

    // 5. Complete multipart upload if we have parts
    if (this.uploadedParts.length > 0) {
      try {
        // Sort parts by PartNumber (required by S3)
        const sortedParts = [...this.uploadedParts].sort((a, b) => a.PartNumber - b.PartNumber);
        
        const completeRes = await this.commonService
          .completeMultipartUpload(this.uploadId, this.uploadKey, sortedParts)
          .toPromise();
        
        console.log('Upload completed successfully:', completeRes.location);
      } catch (completeError) {
        console.error('Failed to complete multipart upload:', completeError);
        throw completeError;
      }
    } else {
      console.warn('No parts were uploaded - skipping multipart completion');
    }

    this.isRecording = false;
  } catch (error) {
    console.error('Error during recording stop:', error);
    throw error;
  } finally {
    this.loadingService.hideLoading();
    this.resetUploadState();
    
    // Clean up any remaining resources
    if (this.videoElement?.nativeElement?.srcObject) {
      this.videoElement.nativeElement.srcObject = null;
    }
    this.mediaRecorder = null;
  }
}
private resetUploadState() {
  this.uploadId = '';
  this.uploadKey = '';
  this.chunkIndex = 1;
  this.uploadedParts = [];
  this.pendingUploads = [];
  this.bufferChunks = [];
}
private async waitForAllChunksUploaded(): Promise<void> {
  if (this.pendingUploads.length === 0) return;

  try {
    console.log(`Waiting for ${this.pendingUploads.length} pending uploads to complete...`);
    
    // Add a timeout to prevent hanging indefinitely
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Upload timeout exceeded')), 30000)
    );
    
    await Promise.race([
      Promise.allSettled(this.pendingUploads),
      timeoutPromise
    ]);
    
    this.pendingUploads = [];
    
    // Check for any failed uploads
    const failedUploads = this.uploadedParts.filter(part => !part.ETag);
    if (failedUploads.length > 0) {
      throw new Error(`${failedUploads.length} chunk uploads failed`);
    }
  } catch (error) {
    console.error('Error waiting for uploads to complete:', error);
    throw error;
  }
}

// Add these constants at the top of your class
private readonly MAX_UPLOAD_RETRIES = 3;
private readonly UPLOAD_RETRY_DELAY = 2000; // 2 seconds

private async uploadChunkToS3(chunk: Blob, partNumber: number) {
  if (chunk.size === 0) {
    console.log(`Skipping empty chunk ${partNumber}`);
    return;
  }

  // Add smooth transition between chunks
  const processedChunk = await this.processChunkForSmoothTransition(chunk, partNumber);

  let retryCount = 0;
  let lastError: any = null;

  while (retryCount < this.MAX_UPLOAD_RETRIES) {
    try {
      const presignRes = await this.commonService
        .getPresignedUrl(this.uploadId, this.uploadKey, partNumber)
        .toPromise();

      const response = await fetch(presignRes.url, {
        method: 'PUT',
        body: processedChunk,
        headers: {
          'Content-Type': 'video/webm',
          'Content-Length': processedChunk.size.toString()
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
      console.log(`Successfully uploaded chunk ${partNumber} (${processedChunk.size} bytes)`);
      return;
    } catch (error) {
      lastError = error;
      retryCount++;
      console.warn(`Chunk ${partNumber} upload attempt ${retryCount} failed:`, error);
      
      if (retryCount < this.MAX_UPLOAD_RETRIES) {
        await new Promise(resolve => setTimeout(resolve, this.UPLOAD_RETRY_DELAY));
      }
    }
  }

  throw lastError || new Error(`Failed to upload chunk ${partNumber} after ${this.MAX_UPLOAD_RETRIES} attempts`);
}

private async processChunkForSmoothTransition(chunk: Blob, partNumber: number): Promise<Blob> {
  try {
    // For the first chunk, just return as-is
    if (partNumber === 1) return chunk;

    // For subsequent chunks, we'll add a small overlap with the previous chunk
    const OVERLAP_DURATION = 500; // 500ms overlap
    const OVERLAP_SIZE = 100 * 1024; // 100KB approximate overlap size
    
    // Get the last 100KB from the previous chunk in buffer
    let overlapData = new Blob([]);
    if (this.bufferChunks.length > 0) {
      const lastChunk = this.bufferChunks[this.bufferChunks.length - 1];
      const start = Math.max(0, lastChunk.size - OVERLAP_SIZE);
      overlapData = lastChunk.slice(start);
    }

    // Combine the overlap with the new chunk
    return new Blob([overlapData, chunk], { type: 'video/webm' });
  } catch (error) {
    console.error('Error processing chunk for smooth transition:', error);
    return chunk; // Fallback to original chunk if processing fails
  }
}


private handleStopSharing() {
  this.recordingStooppedByUser = true;
  this.stopRecording();
}

  stepperClick(event: any) {
    
    this.selectedSkillId = this.questionset[this.selectedSkillIdIndex]?.skillID;
    this.allAnswerSubmitted = true
    this.currentSelectedQuestion = 0
    this.calculateSelectedSkillQuestionSubmittedAnswer()
  }

  submitAnswer() {
    let answer: any = this.getSelectedSkillQuestion()?.questions.find((e: any) => e?.questionID == this.currentQuestionID)

    
    if (!answer?.questionID) return
    if(this.apiresponse?.data?.tokenUsedCount > 0 && answer?.isViewed) return;
    let payload: any = {
      botInterviewQuestionID: answer?.botInterviewQuestionID,
      answerID: answer?.answer ? answer?.answer : null,
      token: this.token
    }
    this.commonService.submitanswer(payload).subscribe({
      next: (res: any) => {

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

  startCountdown() {
    this.timeLeft = this.commonService.convertTimeToSeconds(this.totalMinutes); // Convert minutes to seconds
    this.interval = setInterval(() => {
      if (this.timeLeft > 0) {
        this.timeLeft--;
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
    this.finalSubmit()
  }

  isLastQuestion(): boolean{
    if(this.lastQuestion?.questionID == this.questionset[this.selectedSkillIdIndex]?.questions[this.currentSelectedQuestion]?.questionID){
      return true;
    } else {
      return false
    }
  }

}
