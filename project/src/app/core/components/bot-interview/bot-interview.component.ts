import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { Component, ElementRef, HostListener, Inject, PLATFORM_ID, Renderer2, ViewChild } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { UserService } from '../../../shared/services/user.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { ScreenRecorderService } from '../../../shared/services/screen-recording.service';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Store } from '@ngrx/store';
import { CompanyService } from '../../../features/company/services/company.service';
import { CommonService } from '../../../shared/services/common.service';
import { IAppState } from '../../store/core.state';
import { loadMasterDataAction } from '../../store/master-data/master-data.actions';
import { interval, Subscription } from 'rxjs';

@Component({
  selector: 'hb-bot-interview',
  templateUrl: './bot-interview.component.html',
  styleUrl: './bot-interview.component.scss'
})
export class BotInterviewComponent {

  apiresponse: any 
   images = {
    logo: `${environment.imageSrc}/logo.png`,
    white_logo: `${environment.imageSrc}/logo-white.png`,
  }

  @ViewChild("videoElement") public videoElement!: ElementRef;
  private stream: MediaStream | null = null;
  viewTermAndConditions: boolean = true;
  TandCChecked: boolean = false;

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
    private companyService: CompanyService,
    private route: ActivatedRoute,
    @Inject(PLATFORM_ID) private platformId: Object,
    @Inject(DOCUMENT) private document: Document,

  ) {
  }

  async ngAfterViewInit() {
    // await this.setupDevicesid();
    this.token = this.route.snapshot.queryParams['token'];

    this.commonService.getbotquestions(this.token).subscribe({
      next: (res: any) => {
        console.log(res)
        if (res.success) {
          this.fetchQuestionSet(res)
          this.totalMinutes = res.data.timeLeft;
          this.timeLeft = this.commonService.convertTimeToSeconds(this.totalMinutes);
        }
      }, error: (err: Error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error: Bot Interview',
          detail: this.userService.getErrorMassage()
        });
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
      console.log("question-set", this.questionset)
      const lastSkill = this.questionset[this.questionset.length - 1];
      const questions = lastSkill.questions;
      this.lastQuestion = questions[questions.length - 1];
      console.log('last question', this.lastQuestion)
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
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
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
          // this.error = null;
        } else {
          console.log("You have no output video device")
          this.isCameraOn = false;
          this.stream = null;
        }
      } catch (e) {
        // alert("Please enable video to continue with interview!")
        this.isCameraOn = false;
        this.stream = null;
        console.log("You have no output video device", e)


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
    // this.startTimer();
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
    console.log(data)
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
    if (selectedSkillQuestion && selectedSkillQuestion.questions && ind >= 0 && ind < selectedSkillQuestion.questions.length) {
      selectedSkillQuestion.questions[ind].answer = answerid;
    }
    console.log(this.getSelectedSkillQuestion()?.questions[ind]);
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

    console.log(this.selectedSkillsetQuestionAnsweredCount);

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
    console.log(this.allAnswerSubmitted);

  }


  finalSubmit() {
    // this.selectedSkillId = null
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

      // Store the media stream tracks
      this.mediaStreamTracks = this.stream.getTracks();

      // Set up event listeners for track ended events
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
    // This method is called when the user clicks "Stop sharing"
    if (this.isRecording) {
      this.recordingStooppedByUser = true
      this.stopRecording();
    }
    console.log('Screen sharing has been stopped by the user.');
  }

  stepperClick(event: any) {
    console.log(event, this.selectedSkillIdIndex)
    this.selectedSkillId = this.questionset[this.selectedSkillIdIndex]?.skillID;
    this.allAnswerSubmitted = true
    // let temp = this.questionset[this.selectedSkillIdIndex].questions.findIndex((e: any) => e.answer == null)
    this.currentSelectedQuestion = 0
    this.calculateSelectedSkillQuestionSubmittedAnswer()
  }

  submitAnswer() {
    let answer: any = this.getSelectedSkillQuestion()?.questions.find((e: any) => e?.questionID == this.currentQuestionID)

    console.log("ans", answer)
    if (!answer?.questionID) return
    if(this.apiresponse?.data?.tokenUsedCount > 0 && answer?.isViewed) return;
    let payload: any = {
      botInterviewQuestionID: answer?.botInterviewQuestionID,
      answerID: answer?.answer ? answer?.answer : null,
      token: this.token
    }
    this.commonService.submitanswer(payload).subscribe({
      next: (res: any) => {

      }, error: (err: Error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error: Bot Interview',
          detail: this.userService.getErrorMassage()
        });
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
          this.toastService.add({
            severity: 'error',
            summary: 'Error: Bot Interview',
            detail: res.message
          });
        }
      }, error: (err: Error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error: Bot Interview',
          detail: this.userService.getErrorMassage()
        });
      }
    })
  }

  onInterviewCompleted(){
    this.interviewCompleted = false;
    this.rotuer.navigateByUrl('/home')
    if (isPlatformBrowser(this.platformId)) {
      window.location.reload();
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
        // this.interviewCompleted = true;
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
    // alert("Time's up!");
  }

  isLastQuestion(): boolean{
    // console.log(this.apiresponse?.data?.skillGroups[this.apiresponse?.data?.skillGroups?.length - 1]?.questions[this.currentSelectedQuestion]?.questionID, this.selectedSkillIdIndex)
    if(this.lastQuestion?.questionID == this.apiresponse?.data?.skillGroups[this.selectedSkillIdIndex]?.questions[this.currentSelectedQuestion]?.questionID){
      return true;
    } else {
      return false
    }
    // console.log({lastQuestion: this.lastQuestion, currentSelectedQuestion:this.currentSelectedQuestion})
  }

}
