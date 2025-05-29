import { Component, ElementRef, signal, ViewChild, WritableSignal, AfterViewInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { CompanyService } from '../services/company.service';
import { CandidateDetails, JobDetails } from '../models/company.model';
import { UserService } from '../../../shared/services/user.service';
import { AvailabilityService } from '../../../shared/components/weekly-hours/weekly-hour.service';
import { Clipboard } from '@angular/cdk/clipboard';
import * as CryptoJS from 'crypto-js';

@Component({
  selector: 'hb-view-interview',
  templateUrl: './view-interview.component.html',
  styleUrl: './view-interview.component.scss'
})
export class ViewInterviewComponent implements AfterViewInit {

  recipientEmail: string = '';
  copied: boolean = false;
  showShareDialog = false;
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

  @ViewChild('interviewVideo', { static: false }) interviewVideo!: ElementRef<HTMLVideoElement>;

  playbackSpeeds: number[] = [0.5, 1, 1.25, 1.5, 2];
  playbackRate: number = 1;
  showCustomSpeedInput: boolean = false;
  customPlaybackRate: number = 1;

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

  decrypt(text: string): string[] {
    const key = CryptoJS.enc.Utf8.parse('12345678901234567890123456789012'); // 32 chars
    const iv = CryptoJS.enc.Utf8.parse('1234567890123456'); // 16 chars

    const decrypted = CryptoJS.AES.decrypt(text, key, {
      iv: iv,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7
    });

    const decryptedText = decrypted.toString(CryptoJS.enc.Utf8);
    return JSON.parse(decryptedText);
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
        if (this.selectedStep < 0) this.selectedStep = 0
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

        if (this.interviewRoundDetails?.manualShortListDetail?.shortListedDate) {
          let utcTime = this.availabilityService.convertToUTCTime(this.interviewRoundDetails?.manualShortListDetail?.shortListedDate)
          let manualPushutcTime = this.availabilityService.convertToUtc({ date: this.interviewRoundDetails?.manualShortListDetail?.shortListedDate, time: utcTime })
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

          } else {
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
    if (this.userLoginType === 'interviewer') {
      return 'interviewer';
    } else if (this.userLoginType === 'jobseeker') {
      return 'candidate'
    } else return 'company'
  }

  onBack() {
    window.history.back();
  }

  videoLinks: string[] | null = null;
  videoLink: WritableSignal<string> = signal<string>('');

  onClickInterviewVideo(interviewScheduleID: number) {
    this.spinnerService.showLoading();

    this.companyService.getinterviewrecordingslink(interviewScheduleID).subscribe({
      next: (res: any) => {
        this.spinnerService.hideLoading();

        try {
          if (res.success && res.data) {
            const decryptedLinks: string[] = this.decrypt(res.data);

            if (Array.isArray(decryptedLinks) && decryptedLinks.length > 0) {
              this.videoLinks = decryptedLinks;
              this.videoLink.set(decryptedLinks[0]);
              this.videoPopup = true;
            } else {
              this.toastService.add({
                summary: 'Error - View Recording',
                severity: 'error',
                detail: 'No recordings found!'
              });
            }
          } else {
            this.toastService.add({
              summary: 'Error - View Recording',
              severity: 'error',
              detail: 'Invalid response from server.'
            });
          }
        } catch (e) {
          this.toastService.add({
            summary: 'Error - Decryption Failed',
            severity: 'error',
            detail: 'Failed to decrypt video links.'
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

  onClickVideo(video: any, index: number) {
    this.selectedVideoOption = index;
    this.videoLink.set(video);
    this.interviewVideo.nativeElement.load();
  }

  onVideoBack() {
    this.videoLink.set('');
  }

  ngAfterViewInit(): void {
    this.setPlaybackRate();
  }

  onPlaybackRateChange(event: any): void {
    const selected = event.target.value;
    if (selected === 'custom') {
      this.showCustomSpeedInput = true;
      this.customPlaybackRate = this.playbackRate;
    } else {
      this.playbackRate = parseFloat(selected);
      this.showCustomSpeedInput = false;
      this.setPlaybackRate();
    }
  }
  
  applyCustomSpeed(): void {
    this.playbackRate = parseFloat(this.customPlaybackRate.toFixed(2));
    this.setPlaybackRate();
  }
  
  setPlaybackRate(): void {
    const video: HTMLVideoElement | null = document.querySelector('video');
    if (video) {
      video.playbackRate = this.playbackRate;
    }
  }

  onLoadedMetadata(): void {
    const video = this.interviewVideo?.nativeElement;
    if (video) {
      console.log('Video duration:', video.duration);
    }
  }
  
  onTimeUpdate(): void {
    const video = this.interviewVideo?.nativeElement;
    if (video) {
      const currentTime = video.currentTime;
      console.log('Current time:', currentTime);
    }
  }

  viewInterviewScore() {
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

  confirmBeforeShare(): void {
    this.showShareDialog = true;
  }

  copyLinkOnly(): void {
    if (!this.recipientEmail) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Missing Email',
        detail: 'Please enter the recipient\'s email.',
        life: 3000
      });
      return;
    }

    const userID = this.candidateID;
    const interviewID = this.interviewId;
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
          const encryptedEmail = btoa(this.recipientEmail);
          const secureLink = `${shareableLink}&emailtoken=${encodeURIComponent(encryptedEmail)}`;
          this.clipboard.copy(secureLink);
          this.copied = true;
          this.messageService.add({
            severity: 'success',
            summary: 'Link copied',
            detail: 'Secure link copied to clipboard.',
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
