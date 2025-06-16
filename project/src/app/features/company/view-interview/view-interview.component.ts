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
import jsPDF from 'jspdf';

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
  difficulty: string = 'Medium';
  numberOfQuestions: number = 0;
  programmingLanguage: string = ''; 
  isDownloadingPDF: boolean = false;
  videoDuration: number | null = null;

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

  onClickVideo(video: string, index: number) {
    this.selectedVideoOption = index;
  
    const videoEl = this.interviewVideo?.nativeElement;
    if (videoEl) {
      videoEl.pause();
      videoEl.removeAttribute('src');
      videoEl.load();
      setTimeout(() => {
        this.videoLink.set(video);
        setTimeout(() => {
          videoEl.load();
        }, 10);
      }, 10);
    }
  }

  onVideoBack() {
    this.videoLink.set('');
  }

  ngAfterViewInit(): void {
    this.setPlaybackRate();
  }

  onPlaybackRateChange(value: any): void {
    if (value === 'custom') {
      this.showCustomSpeedInput = true;
      this.customPlaybackRate = this.playbackRate;
    } else {
      this.playbackRate = parseFloat(value);
      this.showCustomSpeedInput = false;
      this.setPlaybackRate();
    }
  }
  
  applyCustomSpeed(): void {
    this.playbackRate = parseFloat(this.customPlaybackRate.toFixed(2));
    this.setPlaybackRate();
  }
  
  setPlaybackRate(): void {
    const video = this.interviewVideo?.nativeElement;
    if (video) {
      video.playbackRate = this.playbackRate;
    }
  }

  onLoadedMetadata(): void {
    const video = this.interviewVideo?.nativeElement;
    if (video && isFinite(video.duration)) {
      this.videoDuration = video.duration;
      console.log('Video duration:', this.formatDuration(this.videoDuration));
    } else {
      console.warn('Duration is still Infinity or NaN.');
    }
  }
  
  onTimeUpdate(): void {
    const video = this.interviewVideo?.nativeElement;
    if (video) {
      const currentTime = video.currentTime;
      console.log('Current time:', currentTime);
    }
  }
  formatDuration(duration: number): string {
    const minutes = Math.floor(duration / 60);
    const seconds = Math.floor(duration % 60);
    const paddedSeconds = seconds < 10 ? `0${seconds}` : seconds;
    return `${minutes}:${paddedSeconds}`;
  }

  getMimeType(link: string): string {
    if (link.endsWith('.mp4')) return 'video/mp4';
    if (link.endsWith('.webm')) return 'video/webm';
    if (link.endsWith('.mkv')) return 'video/x-matroska';
    return 'video/webm';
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

  downloadCodingTestReportPDF() {
    this.isDownloadingPDF = true;
  
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const marginLeft = 14;
    let currentY = 15;
  
    const codingFeedbackRaw = this.interviewRoundDetails?.codingFeedback;
    if (!codingFeedbackRaw?.length) {
      this.toastService.add({ summary: 'Error', severity: 'warn', detail: 'No coding feedback found.' });
      this.isDownloadingPDF = false;
      return;
    }
  
    const feedbackList = codingFeedbackRaw.map((entry: string) => {
      try {
        const parsed = JSON.parse(entry);
        parsed.userCode = parsed.userCode || 'N/A';
        parsed.testCases = (parsed.testCases || []).map((tc: any) => ({
          name: tc.name || 'N/A',
          message: tc.message || `Input: ${tc.input || 'N/A'}, Expected Output: ${tc.expectedOutput || 'N/A'}, Actual Output: ${tc.actualOutput || 'N/A'}`
        }));
        return parsed;
      } catch {
        return null;
      }
    }).filter(Boolean);
  
    const difficulty = feedbackList[0]?.difficulty || 'easy';
    const programmingLanguage = feedbackList[0]?.programmingLanguage || '';
    
    doc.setFontSize(14);
    doc.text('Coding Questions Report', marginLeft, currentY);
    currentY += 10;
  
    doc.setFontSize(11);
    doc.text(`Candidate: ${this.candidateDetails?.name || 'N/A'}`, marginLeft, currentY);
    currentY += 6;
    doc.text(`Interview ID: ${this.interviewId}`, marginLeft, currentY);
    currentY += 6;
    doc.text(`Total Score: ${this.calculateTotalScore(feedbackList)}`, marginLeft, currentY);
    currentY += 10;
  
    const addWrappedText = (label: string, text: string) => {
      const lines = doc.splitTextToSize(text || 'N/A', 180);
      doc.text(`${label}:`, marginLeft, currentY);
      currentY += 5;
      doc.text(lines, marginLeft + 5, currentY);
      currentY += lines.length * 5 + 3;
    };
  
    for (let i = 0; i < feedbackList.length; i++) {
      const fb = feedbackList[i];
      
      const blockLines = [
        doc.splitTextToSize(fb.description || '', 180),
        doc.splitTextToSize(fb.expectedOutput || '', 180),
        doc.splitTextToSize(fb.userCode || '', 180),
        doc.splitTextToSize((fb.testCases || []).map((tc: any, j: number) => `TC${j + 1}: ${tc.message}`).join('\n') || '', 180)
      ];
      const estimatedBlockHeight = blockLines.reduce((sum, lines) => sum + lines.length * 5 + 5, 20);
      if (currentY + estimatedBlockHeight > 280) {
        doc.addPage();
        currentY = 15;
      }
  
      doc.setFontSize(12);
      doc.setTextColor(0, 0, 128);
      doc.text(`Q${i + 1}: ${fb.title || 'Untitled'}`, marginLeft, currentY);
      currentY += 7;
      doc.setFontSize(10);
      doc.setTextColor(0, 0, 0);
  
      addWrappedText('Description', fb.description);
      addWrappedText('Expected Output', fb.expectedOutput);
      addWrappedText('Submitted Code', fb.userCode || 'N/A');
  
      const testCaseResults = (fb.testCases || []).map((tc: any, j: number) => `TC${j + 1}: ${tc.message}`).join('\n');
      addWrappedText('Test Cases', testCaseResults);
  
      doc.text(`Score: ${fb.score || 0}`, marginLeft, currentY);
      currentY += 10;
    }
  
    doc.save('CodingQuestionsReport.pdf');
    this.isDownloadingPDF = false;
  }  
   
  calculateTotalScore(feedbackArray: any[]): number {
    return feedbackArray.reduce((sum, item) => sum + (item.score || 0), 0);
  }

  openCodingTestDialog(): void {
    this.CodingTestPopup = true;
    this.currentTestIndex = 0;
  }
}
