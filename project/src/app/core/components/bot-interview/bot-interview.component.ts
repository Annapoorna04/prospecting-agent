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
export class BotInterviewComponent {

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

  @HostListener('window:beforeunload', ['$event'])
  unloadNotification($event: any): void {
    
    this.submitBotInterview();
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

  ngOnInit() {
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

  async ngAfterViewInit() {
    this.token = this.route.snapshot.queryParams['token'];

    this.commonService.getbotquestions(this.token).subscribe({
      next: (res: any) => {
        
        if (res.success) {
          this.fetchQuestionSet(res)
          this.totalMinutes = res.data.timeLeft;
          this.timeLeft = this.commonService.convertTimeToSeconds(this.totalMinutes);
        }
      }, error: (err: any) => {
        if (isPlatformBrowser(this.platformId)) {
          if(err.status == 401){
                this.userService.clearLoginUser();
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
    this.startRecording()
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
    this.submitBotInterview()
  }

  terminateTest() {
    this.stopRecording()
  }

  isRecording = false;
  private mediaStreamTracks: MediaStreamTrack[] = [];

  async startRecording() {
    try {
      const constraints = {
        video: {
          displaySurface: 'monitor',
          logicalSurface: true,
          cursor: 'always'
        }
      };

      this.stream = await navigator.mediaDevices.getDisplayMedia(constraints);
      this.mediaStreamTracks = this.stream.getTracks();
      this.mediaStreamTracks.forEach(track => {
        track.onended = () => {
          this.handleStopSharing();
        };
      });

      this.screenRecorderService.startRecording(this.stream);
      this.isRecording = true;
    } catch (error) {
      console.error('Error starting screen recording:', error);
    }
  }

  async stopRecording() {
    try {
      if (this.stream) {
        this.stream.getTracks().forEach(track => track.stop());
      }

      const blob = await this.screenRecorderService.stopRecording();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'recording.webm';
      document.body.appendChild(a); // Append to body to ensure it works in some browsers
      a.click();
      document.body.removeChild(a); // Remove from body
      URL.revokeObjectURL(url);

      this.isRecording = false;

      if (this.recordingStooppedByUser) {
        alert('Please donot stop recording manually')
        this.recordingStooppedByUser = false
        this.startRecording()
      }

    } catch (error) {
      console.error('Error stopping screen recording:', error);
    }
  }
  recordingStooppedByUser = false
  private handleStopSharing() {
    if (this.isRecording) {
      this.recordingStooppedByUser = true
      this.stopRecording();
    }
    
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
                  this.userService.clearLoginUser();
                  this.loadingService.hideLoading()
                  this.rotuer.navigate(['/home']);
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
                  this.userService.clearLoginUser();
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
