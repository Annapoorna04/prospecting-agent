import { Component, ElementRef, signal, ViewChild, WritableSignal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { CompanyService } from '../services/company.service';
import { CandidateDetails, JobDetails } from '../models/company.model';
import { UserService } from '../../../shared/services/user.service';
import { AvailabilityService } from '../../../shared/components/weekly-hours/weekly-hour.service';
import { Clipboard } from '@angular/cdk/clipboard';




@Component({
  selector: 'hb-view-interview',
  templateUrl: './view-interview.component.html',
  styleUrl: './view-interview.component.scss'
})
export class ViewInterviewComponent {

  interviewId: number | null = null;
  selectedStep: number = 0;
  prevStepIndex = 0;
  items: any[] = []
  candidateDetails?: CandidateDetails
  jobDetails?: JobDetails;
  interviewRoundDetails: any;
  userLoginType: string = '';
  videoPopup: boolean = false;
  @ViewChild('initialComponent', { static: false }) initialComponent!: ElementRef;
  botResultPopup: boolean = false;
  CodingTestPopup: boolean = false;
  parsedCodingFeedback: any[] = [];
  currentTestIndex: number = 0;
  Math = Math;
  botResultData: any;
  selectedVideoOption: number | null = 0;
  interviewerID: number | null = null;
  candidateID: number | null = null;

  @ViewChild('interviewVideo', { static: false }) interviewVideo!: ElementRef;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private userService: UserService,
    private toastService: MessageService,
    private companyService: CompanyService,
    private spinnerService: LoadingSpinnerService,
    private availabilityService: AvailabilityService,
    private clipboard: Clipboard,
    private messageService: MessageService
  ) {
    const routerState = this.router.routerState.snapshot.url.split('/');
    this.userLoginType = routerState[1]
  }

  ngOnInit() {    
    this.route.paramMap.subscribe((e: any) => {
      if (e.params) {
        this.interviewId = e.params.id
      }
    })
    this.getInterviewDetails();
  }

  getInterviewDetails() {
    this.spinnerService.showLoading();
    this.companyService.getInterviewDetails(this.interviewId).subscribe(data => {
      console.log(data)
      if (data.success) {
        this.spinnerService.hideLoading();
        this.candidateDetails = data.data?.candidateDetails;
        this.jobDetails = data.data?.jobDetails;
        this.items = []
        data?.data?.interviewRoundDetails?.sort((a: any, b: any) => a?.round - b?.round)
        this.selectedStep = data.data.interviewRoundDetails.findIndex((interview: any) => interview.interviewDetails.interviewScheduleID === Number(this.interviewId));
        if(this.selectedStep < 0) this.selectedStep = 0
        this.interviewRoundDetails = data?.data?.interviewRoundDetails[this.selectedStep]
        if (this.interviewRoundDetails?.codingFeedback?.length) {
          this.parsedCodingFeedback = this.interviewRoundDetails.codingFeedback
            .map((json: string) => {
              try {
                return JSON.parse(json);
              } catch {
                return null;
              }
            })
        }
        this.candidateID = this.candidateDetails?.userID ?? null;
        this.interviewerID = this.interviewRoundDetails?.interviewerDetails?.[0]?.userID ?? null;
        let utcTime = this.availabilityService.convertToUtc({ date: this.interviewRoundDetails?.interviewDetails?.inteviewDate, time: this.interviewRoundDetails?.interviewDetails?.startTime })
        this.interviewRoundDetails.interviewDetails.localDate = utcTime.date
        this.interviewRoundDetails.interviewDetails.localTime = utcTime.time;
        this.interviewRoundDetails.interviewDetails.localEndTime = this.availabilityService.convertToUtc({ date: this.interviewRoundDetails?.interviewDetails?.inteviewDate, time: this.interviewRoundDetails?.interviewDetails?.endTime }).time;
        
        if (this.interviewRoundDetails?.manualShortListDetail?.shortListedDate){
          let utcTime = this.availabilityService.convertToUTCTime(this.interviewRoundDetails?.manualShortListDetail?.shortListedDate)
          let manualPushutcTime = this.availabilityService.convertToUtc({ date: this.interviewRoundDetails?.manualShortListDetail?.shortListedDate, time: utcTime  })
          this.interviewRoundDetails.manualShortListDetail.localDate = manualPushutcTime.date
          this.interviewRoundDetails.manualShortListDetail.localTime = manualPushutcTime.time;
        }
        data.data.interviewRoundDetails.forEach((item: any, index: number) => {

          if (item.isSpecialRound) {
            this.items.push({
              label: `Special Round ${item.specialRound}`,
              command: (event: any) => {
                this.interviewRoundDetails = item
                let utcTime = this.availabilityService.convertToUtc({ date: this.interviewRoundDetails?.interviewDetails?.inteviewDate, time: this.interviewRoundDetails?.interviewDetails?.startTime })
                this.interviewRoundDetails.interviewDetails.localDate = utcTime.date;
                this.interviewRoundDetails.interviewDetails.localTime = utcTime.time;
                this.interviewRoundDetails.interviewDetails.localEndTime = this.availabilityService.convertToUtc({ date: this.interviewRoundDetails?.interviewDetails?.inteviewDate, time: this.interviewRoundDetails?.interviewDetails?.endTime }).time;
              }
            })

          }else{
          this.items.push({
            label: `Round ${index + 1}`,
            command: (event: any) => {
              this.interviewRoundDetails = item
              let utcTime = this.availabilityService.convertToUtc({ date: this.interviewRoundDetails?.interviewDetails?.inteviewDate, time: this.interviewRoundDetails?.interviewDetails?.startTime })
              this.interviewRoundDetails.interviewDetails.localDate = utcTime.date;
              this.interviewRoundDetails.interviewDetails.localTime = utcTime.time;
              this.interviewRoundDetails.interviewDetails.localEndTime = this.availabilityService.convertToUtc({ date: this.interviewRoundDetails?.interviewDetails?.inteviewDate, time: this.interviewRoundDetails?.interviewDetails?.endTime }).time;
            }
          })

        }
        })
        
        this.toastService.add({
          summary: 'Success - View Interview',
          severity: 'success',
          detail: 'Interview details successfully loaded.'
        });
      }
    }, error => {
      this.spinnerService.hideLoading();
      this.toastService.add({
        summary: 'Error - View Interview',
        severity: 'error',
        detail: this.userService.getErrorMassage()
      });
    })

  }


  viewInterviewFeedback(feedbacks: any, jobseekerName: string | undefined, date: any, userId: number, interviewerName: string) {
    let feedback = feedbacks.find((f: any) => f.interviewerID === userId)
    let feedbackData = { ...feedback, jobseekerName: jobseekerName, date: date, interviewerName: interviewerName }
    this.router.navigateByUrl(`company/view-interview/interviewer-feedback/${this.interviewId}`, { state: feedbackData })
  }

  viewCandidateFeedback(interviewFeedback: any, jobseekerName: string | undefined, date: any) {
    let feedbackData = { ...interviewFeedback, jobseekerName: jobseekerName, date: date }
    this.router.navigateByUrl(`company/view-interview/candidate-feedback/${this.interviewId}`, { state: feedbackData })
  }

  featureType(): string {
    if(this.userLoginType === 'interviewer'){
      return 'interviewer';
    } else if(this.userLoginType === 'jobseeker'){
      return 'candidate'
    } else return 'company'
  }

  onBack(){
    window.history.back();
  }

  videoLinks: [] | null = null;
  videoLink: WritableSignal<string> = signal<string>('');

  onClickInterviewVideo(interviewScheduleID: number) {
    this.spinnerService.showLoading();
   
    this.companyService.getinterviewrecordingslink(interviewScheduleID).subscribe({
      next: (res: any) => {
        this.spinnerService.hideLoading();
 
        if (res.success && Array.isArray(res.data) && res.data.length > 0) {
          if (res.data.length > 1) {
            this.videoLinks = res.data;
            this.videoLink.set(res.data[0]);
          } else {
            this.videoLink.set(res.data[0])
          }
 
          this.videoPopup = true;
 
        } else {
          this.toastService.add({
            summary: 'Error - View Recording',
            severity: 'error',
            detail: 'No recordings found!'
          });
        }
      },
      error: (err: Error) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          summary: 'Error - View Recording',
          severity: 'error',
          detail: this.userService.getErrorMassage()
        });
      }
    });
  }

  // onClickInterviewVideo(interviewScheduleID: number){
  //   this.spinnerService.showLoading();
  //   this.companyService.getinterviewrecordingslink(interviewScheduleID).subscribe({
  //     next: (res: any) => {
  //       if(res.success) {
  //         this.spinnerService.hideLoading();
  //         if (res.data.length > 1) {
  //           this.videoLinks = null
  //           this.videoLinks = res.data;
  //           this.videoLink = this.videoLinks? res.data[0] : null;
  //           this.videoPopup = true;
  //         } else if (res.data.length == 1) {
  //           this.videoLink = null
  //           this.videoLink = res.data[0];
  //           this.videoLinks = null
  //           this.videoPopup = true;
  //         }else{
  //           this.toastService.add({
  //             summary: 'Error - View Recording',
  //             severity: 'error',
  //             detail: 'No recordings found!'
  //           });
  //         }
  //       }
  //     }, error: (err: Error) => {
  //       this.spinnerService.hideLoading();
  //       this.toastService.add({
  //         summary: 'Error - View Recording',
  //         severity: 'error',
  //         detail: this.userService.getErrorMassage()
  //       });
  //     }

  //   })
  // }

  onClickVideo(video: any, index: number) {
    this.selectedVideoOption = index;
    this.videoLink.set(video);
    this.interviewVideo.nativeElement.load();
  }

  onVideoBack(){
    this.videoLink.set('');
  }

  viewInterviewScore(){
    this.spinnerService.showLoading()
    this.companyService.getbotinterviewdetails(this.interviewRoundDetails.interviewDetails.interviewScheduleID).subscribe({
      next: (res: any) => {
        this.spinnerService.hideLoading()
        this.botResultPopup = true;
        this.botResultData = res.data
      }, error: (err: Error) => {
        this.spinnerService.hideLoading()
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: this.userService.getErrorMassage()
        });
      }
    })
  }
  copied: boolean = false;
  showShareDialog = false;

  confirmBeforeShare(): void {
    this.showShareDialog = true;
  }
  
  copyLinkOnly(): void {
    const userID = this.candidateID;
    const interviewID = this.interviewId;
  console.log(this.interviewerID);
  console.log(this.interviewId);
    if (!interviewID || !userID) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Missing Info',
        detail: 'Interview ID or User ID is missing.',
        life: 3000
      });
      return;
    }
  
    this.companyService.getRecordingLink(interviewID, userID).subscribe({
      next: (res) => {
        const shareableLink = res?.data;
  
        if (shareableLink) {
          this.clipboard.copy(shareableLink);
          this.copied = true;
  
          this.messageService.add({
            severity: 'success',
            summary: 'Link copied',
            detail: 'Paste it in a new tab to open the recording.',
            life: 3000
          });
        } else {
          this.messageService.add({
            severity: 'warn',
            summary: 'No link returned',
            detail: 'Please try again later.',
            life: 3000
          });
        }
  
        this.showShareDialog = false;
      },
      error: () => {
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Could not fetch recording link.',
          life: 3000
        });
        this.showShareDialog = false;
      }
    });
  }

  openCodingTestDialog(): void {
    this.CodingTestPopup = true;
    this.currentTestIndex = 0;
  }
  
  }
