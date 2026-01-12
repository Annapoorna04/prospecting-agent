import { Component, ElementRef, signal, ViewChild, WritableSignal, AfterViewInit } from '@angular/core';
import { firstValueFrom, combineLatest } from 'rxjs';
import { filter, take } from 'rxjs/operators';
import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { CompanyService } from '../services/company.service';
import { CandidateDetails, JobDetails } from '../models/company.model';
import { UserService } from '../../../shared/services/user.service';
import { JobPostService } from '../job-post/job-post.service';
import { CandidateService } from '../../candidate/candidate.service';
import { AvailabilityService } from '../../../shared/components/weekly-hours/weekly-hour.service';
import { Clipboard } from '@angular/cdk/clipboard';
import * as CryptoJS from 'crypto-js';
import jsPDF from 'jspdf';
import { Store } from '@ngrx/store';
import { IAppState } from '../../../core/store/core.state';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { TimezoneService } from '../../../shared/services/timezone.service';
@Component({
  selector: 'hb-view-interview',
  templateUrl: './view-interview.component.html',
  styleUrls: [ './view-interview.component.scss' ]
})
export class ViewInterviewComponent implements AfterViewInit {
  recipientEmail: string = '';
  copied: boolean = false;
  showShareDialog = false;
  searchText: string = '';
  showSearchDropdown: boolean = false;
  searchResults: any[] = [];
  isSearching: boolean = false;
  noInterviewersFound: boolean = false;
  interviewId: number | null = null;
  companyID: any;
  companyName: string = '';
  loggedInUserName: string = '';
  selectedStep: number = 0;
  prevStepIndex = 0;
  items: any[] = []
  candidateDetails: CandidateDetails = {} as CandidateDetails;
  jobDetails: JobDetails = {} as JobDetails;
  interviewRoundDetails: any = {};
  allInterviewRoundDetails: any[] = [];
  userLoginType: string = '';
  userType: string = '';
  appliedDate: string | null = null;
  profileImageError: boolean = false;
  navigationSource: string = 'default';
  appliedListData: any;
  isAppliedListDataLoaded: boolean = false;
  videoPopup: boolean = false;
  @ViewChild('initialComponent', { static: false }) initialComponent!: ElementRef;
  botResultPopup: boolean = false;
  CodingTestPopup: boolean = false;
  CodingTestReportPopup: boolean = false;
  parsedCodingFeedback: any[] = [];
  parsedCodingFeedbackForReport: any[] = [];
  currentTestIndex: number = 0;
  currentReportRoundIndex: number = -1;
  Math = Math;
  botResultData: any = {};
  codingTestViolationData: any = {};
  selectedVideoOption: number | null = 0;
  interviewerID: number | null = null;
  candidateID: number | null = null;
  difficulty: string = 'Medium';
  numberOfQuestions: number = 0;
  programmingLanguage: string = '';
  isDownloadingPDF: boolean = false;
  videoDuration: number | null = null;
  candidateCountryID?: number;
  showShareTimelineModal: boolean = false;
  shareTimelineEmail: string = '';
  isDescriptionExpanded: boolean = false;
  expandedRounds: { [ key: number ]: boolean } = {};
  autoExpandedRounds: { [ key: number ]: boolean } = {};
  showVideoSelection: boolean = false;
  isVideoPaused: boolean = true;
  @ViewChild('interviewVideo', { static: false }) interviewVideo!: ElementRef<HTMLVideoElement>;
  @ViewChild('jobDescriptionText', { static: false }) jobDescriptionText!: ElementRef<HTMLElement>;
  @ViewChild('timelineIntegrated', { static: false }) timelineIntegrated!: ElementRef<HTMLDivElement>;
  playbackSpeeds: number[] = [ 0.5, 1, 1.25, 1.5, 2 ];
  playbackRate: number = 1;
  showCustomSpeedInput: boolean = false;
  customPlaybackRate: number = 1;
  masterData: any;
  private mapOverallOpinionToFitAssessment(overallOpinion: string | null | undefined): string {
    if (!overallOpinion) return 'NoShow';
    const opinion = overallOpinion.toLowerCase().trim();
    if (opinion.includes('disagree') || opinion === 'disagree') {
      return 'Reject';
    }
    if (opinion.includes('neutral') || opinion === 'neutral') {
      return 'OnHold';
    }
    if (opinion.includes('agree') || opinion === 'agree') {
      return 'Approve';
    }
    if (opinion === 'somewhat disagree' || opinion === 'somewhatdisagree') {
      return 'Reject';
    }
    if (opinion === 'somewhat agree' || opinion === 'somewhatagree') {
      return 'Approve';
    }
    if (opinion === 'shortlisted' || opinion === 'shortlisted') {
      return 'Approve';
    }
    if (opinion === 'onboard' || opinion === 'onboard') {
      return 'Onboard';
    }
    return 'NoShow';
  }
  private getInterviewTypeName(interviewTypeId: number): string {
    if (this.masterData?.interviewTypes) {
      const interviewType = this.masterData.interviewTypes.find(
        (type: any) => type.interviewTypeID === interviewTypeId
      );
      return interviewType?.interviewTypeName || 'N/A';
    }
    const fallbackMap: { [ key: number ]: string } = {
      1: 'Bot',
      2: 'Virtual',
      3: 'Phone',
      4: 'Coding Test'
    };
    return fallbackMap[ interviewTypeId ] || 'N/A';
  }
  getRoundNumber(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.currentRound !== undefined && roundData?.currentRound !== null) {
      if (roundData.currentRound === 0) {
        return 'Applied';
      }
      return roundData.currentRound.toString();
    }
    return null;
  }
  getInterviewType(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.interviewType) {
      const interviewTypeName = this.getInterviewTypeName(roundData.interviewType);
      return interviewTypeName;
    }
    return null;
  }
  getInterviewRoundNumber(interviewData: any): string | null {
    if (interviewData?.currentRound !== undefined && interviewData?.currentRound !== null) {
      if (interviewData.currentRound === 0) {
        return 'Applied';
      }
      return interviewData.currentRound.toString();
    }
    return null;
  }
  getInterviewTypeFromData(interviewData: any): string | null {
    if (interviewData?.interviewType) {
      const interviewTypeName = this.getInterviewTypeName(interviewData.interviewType);
      return interviewTypeName;
    }
    return null;
  }
  formatStatusDisplayName(status: string | null | undefined): string {
    if (!status) return 'N/A';
    const statusMap: { [ key: string ]: string } = {
      'NoShow': 'No Show',
      'CancelledByCompany': 'Cancelled By Company',
      'CancelledByCandidate': 'Cancelled By Candidate',
      'CancelledByInterviewer': 'Cancelled By Interviewer',
      'FeedbackPending': 'Feedback Pending',
      'DecisionPending': 'Final Review',
      'FinalReview': 'Final Review',
      'InterviewCompleted': 'Interview Completed',
      'InterviewScheduled': 'Interview Scheduled',
      'Inprogress': 'In Progress',
      'AppShortlisted': 'Shortlisted',
      'AppNotShortlisted': 'Not Shortlisted',
      'OnHold': 'On Hold',
      'Rejected': 'Rejected',
      'Selected': 'Selected',
      'EmailSent': 'Email Sent',
      'Pending': 'Pending',
      'Rescheduled': 'Rescheduled',
      'ActionNeeded': 'Action Needed'
    };
    if (statusMap[ status ]) {
      return statusMap[ status ];
    }
    return status.replace(/([A-Z])/g, ' $1').trim();
  }
  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private userService: UserService,
    private toastService: MessageService,
    private companyService: CompanyService,
    private jobPostService: JobPostService,
    private spinnerService: LoadingSpinnerService,
    private availabilityService: AvailabilityService,
    private clipboard: Clipboard,
    private messageService: MessageService,
    private store: Store<IAppState>,
    private candidateService: CandidateService,
    private timezoneService: TimezoneService
  ) {
    const routerState = this.router.routerState.snapshot.url.split('/');
    this.userLoginType = routerState[ 1 ]
    const loginData = this.userService.getLoginData();
    if (typeof loginData === 'object' && loginData !== null) {
      this.companyID = loginData.companyID;
      this.companyName = loginData.companyName || '';
      this.loggedInUserName = `${loginData.firstName || ''} ${loginData.lastName || ''}`.trim();
    }
    this.store.select(selectMasterData).subscribe(data => {
      this.masterData = data;
    });
  }
  ngOnInit() {
    const storedData = JSON.parse(localStorage.getItem('loginData') || '{}')
    this.userType = storedData.userType[ 0 ] || '';
    combineLatest([
      this.route.paramMap,
      this.route.queryParams,
      this.store.select(selectMasterData).pipe(filter(data => data && data.skills && data.skills.length > 0))
    ]).pipe(
      take(1)
    ).subscribe(([ paramMap, params, masterData ]) => {
      if (paramMap.has('id')) {
        this.interviewId = Number(paramMap.get('id'));
      }
      this.masterData = masterData;
      if (params[ 'source' ]) {
        this.navigationSource = params[ 'source' ];
      }
      if (this.interviewId === 0 || !this.interviewId) {
        const candidateID = params[ 'candidateID' ] ? Number(params[ 'candidateID' ]) : null;
        if (candidateID) {
          this.isAppliedListDataLoaded = false;
          this.handleCandidateProfileOnly(candidateID);
        } else {
          this.spinnerService.hideLoading();
          this.toastService.add({
            summary: 'Error - View Interview',
            severity: 'error',
            detail: 'No valid Interview ID or Candidate ID found.'
          });
        }
        return;
      }
      if (this.navigationSource === 'jobseekers-applied') {
        this.isAppliedListDataLoaded = false;
        this.getAppliedListData();
      } else {
        this.isAppliedListDataLoaded = true;
      }
      this.getInterviewDetails();
    });
  }
  ngAfterViewInit() {
    this.updateTimelineLineHeight();
    this.setPlaybackRate();
    setTimeout(() => {
      this.calculateDynamicHeight();
    }, 100);
  }
  decrypt(text: string): string[] {
    const key = CryptoJS.enc.Utf8.parse('12345678901234567890123456789012');
    const iv = CryptoJS.enc.Utf8.parse('1234567890123456');
    const decrypted = CryptoJS.AES.decrypt(text, key, {
      iv: iv,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7
    });
    const decryptedText = decrypted.toString(CryptoJS.enc.Utf8);
    return JSON.parse(decryptedText);
  }
  getInterviewDetails() {
    if (!this.interviewId) {
      this.spinnerService.hideLoading();
      this.toastService.add({
        summary: 'Error - View Interview',
        severity: 'error',
        detail: 'Interview ID is missing. Cannot load interview details.'
      });
      return;
    }
    this.spinnerService.showLoading();
    this.companyService.getInterviewDetails(this.interviewId).subscribe(data => {
      if (data.success) {
        this.spinnerService.hideLoading();
        this.profileImageError = false;
        this.candidateDetails = data.data?.candidateDetails;
        if (this.candidateDetails?.userID) {
          this.fetchCandidateProfile(this.candidateDetails.userID);
        }
        this.extractAndFormatAppliedDate(data.data);
        this.jobDetails = data.data?.jobDetails;
        this.items = []
        const jobPostID = data.data?.jobDetails?.jobPostID || data.data?.jobPostID;
        if (jobPostID) {
          this.fetchJobSkills(jobPostID);
        }
        setTimeout(() => {
          this.calculateDynamicHeight();
        }, 200);
        const interviewRoundDetails = data?.data?.interviewRoundDetails || [];
        interviewRoundDetails.sort((a: any, b: any) =>
          (a?.interviewDetails?.interviewScheduleID || 0) - (b?.interviewDetails?.interviewScheduleID || 0)
        );
        this.allInterviewRoundDetails = interviewRoundDetails;
        this.handleRoundsDataUpdate();
        this.checkVideoAvailabilityForAllRounds();
        this.selectedStep = interviewRoundDetails.findIndex((interview: any) =>
          interview?.interviewDetails?.interviewScheduleID === Number(this.interviewId)
        );
        if (this.selectedStep < 0) {
          this.selectedStep = 0;
        }
        this.interviewRoundDetails = interviewRoundDetails[ this.selectedStep ] || {};
        this.autoExpandCurrentInterviewRound();
        setTimeout(() => {
          this.updateTimelineLineHeight();
        }, 100);
        if (this.interviewRoundDetails?.codingFeedback?.length) {
          this.parsedCodingFeedback = this.interviewRoundDetails.codingFeedback
            .map((json: string) => {
              try {
                return JSON.parse(json);
              } catch {
                return null;
              }
            })
            .filter((entry: any) => entry);
        }
        this.candidateID = this.candidateDetails?.userID ?? null;
        this.interviewerID = this.interviewRoundDetails?.interviewerDetails?.[ 0 ]?.userID ?? null;
        if (this.interviewRoundDetails?.interviewDetails) {
          const utcTime = this.availabilityService.convertToUtc({
            date: this.interviewRoundDetails.interviewDetails.inteviewDate,
            time: this.interviewRoundDetails.interviewDetails.startTime
          });
          this.interviewRoundDetails.interviewDetails.localDate = utcTime.date;
          this.interviewRoundDetails.interviewDetails.localTime = utcTime.time;
          const endUtcTime = this.availabilityService.convertToUtc({
            date: this.interviewRoundDetails.interviewDetails.inteviewDate,
            time: this.interviewRoundDetails.interviewDetails.endTime
          });
          this.interviewRoundDetails.interviewDetails.localEndTime = endUtcTime.time;
        }
        if (this.interviewRoundDetails?.manualShortListDetail?.shortListedDate) {
          const utcTime = this.availabilityService.convertToUTCTime(this.interviewRoundDetails.manualShortListDetail.shortListedDate);
          const manualPushutcTime = this.availabilityService.convertToUtc({
            date: this.interviewRoundDetails.manualShortListDetail.shortListedDate,
            time: utcTime
          });
          this.interviewRoundDetails.manualShortListDetail.localDate = manualPushutcTime.date;
          this.interviewRoundDetails.manualShortListDetail.localTime = manualPushutcTime.time;
        }
        interviewRoundDetails.forEach((item: any, index: number) => {
          if (!item || !item.interviewDetails) {
            return;
          }
          if (item.isSpecialRound) {
            this.items.push({
              label: `Special Round ${item.specialRound}`,
              command: (event: any) => {
                this.interviewRoundDetails = item;
                if (item.interviewDetails) {
                  const utcTime = this.availabilityService.convertToUtc({
                    date: item.interviewDetails.inteviewDate,
                    time: item.interviewDetails.startTime
                  });
                  item.interviewDetails.localDate = utcTime.date;
                  item.interviewDetails.localTime = utcTime.time;
                  const endUtcTime = this.availabilityService.convertToUtc({
                    date: item.interviewDetails.inteviewDate,
                    time: item.interviewDetails.endTime
                  });
                  item.interviewDetails.localEndTime = endUtcTime.time;
                }
              }
            });
          } else {
            this.items.push({
              label: `Round ${item.interviewDetails?.currentRound || index + 1}`,
              command: (event: any) => {
                this.interviewRoundDetails = item;
                if (item.interviewDetails) {
                  const utcTime = this.availabilityService.convertToUtc({
                    date: item.interviewDetails.inteviewDate,
                    time: item.interviewDetails.startTime
                  });
                  item.interviewDetails.localDate = utcTime.date;
                  item.interviewDetails.localTime = utcTime.time;
                  const endUtcTime = this.availabilityService.convertToUtc({
                    date: item.interviewDetails.inteviewDate,
                    time: item.interviewDetails.endTime
                  });
                  item.interviewDetails.localEndTime = endUtcTime.time;
                }
              }
            });
          }
        });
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
  extractAndFormatAppliedDate(data: any): void {
    let rawAppliedDate = data?.appliedDate ||
      data?.candidateDetails?.appliedDate ||
      data?.interviewDetails?.appliedDate ||
      data?.interviewRoundDetails?.[ 0 ]?.appliedDate;
    if (rawAppliedDate) {
      try {
        const date = new Date(rawAppliedDate);
        if (!isNaN(date.getTime())) {
          const day = date.getDate().toString().padStart(2, '0');
          const month = date.toLocaleDateString('en-US', { month: 'long' });
          const year = date.getFullYear();
          this.appliedDate = `${day} ${month}, ${year}`;
        } else {
          this.appliedDate = 'N/A';
        }
      } catch (error) {
        this.appliedDate = 'N/A';
      }
    } else {
      this.fetchAppliedDateFromCandidateService();
    }
  }
  fetchAppliedDateFromCandidateService(): void {
    if (this.candidateDetails?.userID) {
      const payload = {
        userId: this.candidateDetails.userID,
        pageSize: 100,
        pageNumber: 1,
        startDate: null,
        endDate: null
      };
      this.candidateService.getAppliedJobs(payload).subscribe({
        next: (response: any) => {
          if (response?.success && response?.data?.searchJobDataList && response?.data?.searchJobDataList.length > 0) {
            const matchingJob = response.data.searchJobDataList.find((job: any) =>
              job.jobPostID === this.jobDetails?.jobPostID
            );
            if (matchingJob?.appliedDate) {
              try {
                const date = new Date(matchingJob.appliedDate);
                if (!isNaN(date.getTime())) {
                  const day = date.getDate().toString().padStart(2, '0');
                  const month = date.toLocaleDateString('en-US', { month: 'long' });
                  const year = date.getFullYear();
                  this.appliedDate = `${day} ${month}, ${year}`;
                } else {
                  this.appliedDate = 'N/A';
                }
              } catch (error) {
                this.appliedDate = 'N/A';
              }
            } else {
              this.appliedDate = 'N/A';
            }
          } else {
            this.appliedDate = 'N/A';
          }
        },
        error: (error: any) => {
          this.appliedDate = 'N/A';
        }
      });
    } else {
      this.appliedDate = 'N/A';
    }
  }
  fetchJobSkills(jobPostID: number): void {
    this.jobPostService.getJobPostByJobPostId(jobPostID).subscribe({
      next: (jobData: any) => {
        if (jobData?.success && jobData?.data?.jobPostSkills && this.jobDetails) {
          this.jobDetails = {
            ...this.jobDetails,
            jobPostSkills: jobData.data.jobPostSkills
          };
        }
      },
      error: (error) => {
      }
    });
  }
  fetchCandidateProfile(userID: number): void {
    if (!userID) return;
    this.candidateService.getCandidateDataById(userID).subscribe({
      next: (candidatePayload: any) => {
        if (candidatePayload?.success && candidatePayload?.data) {
          this.profileImageError = false;
          const mappedUserSkills = (candidatePayload.data.userSkills || []).map((skill: any) => {
            const skillName = skill.skillName && skill.skillName.trim() !== '' ? skill.skillName : null;
            return {
              ...skill,
              skillName: skillName || `Skill ${skill.skillID}`
            };
          });
          this.candidateDetails = {
            ...this.candidateDetails,
            ...candidatePayload.data.user,
            ...candidatePayload.data.userDetails,
            phone: candidatePayload.data.user?.mobile || candidatePayload.data.user?.phone,
            userSkills: mappedUserSkills
          };
          const countryID = candidatePayload.data.user?.countryID || candidatePayload.data.userDetails?.countryID;
          if (countryID) {
            this.candidateCountryID = countryID;
          }
          this.tryExtractAppliedDateFromCandidateProfile();
        }
      },
      error: (error) => {
      }
    });
  }
  tryExtractAppliedDateFromCandidateProfile(): void {
    if (!this.appliedDate || this.appliedDate === 'N/A') {
      this.fetchAppliedDateFromCandidateService();
    }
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
  roundsWithVideos: Set<number> = new Set();
  roundsWithoutVideos: Set<number> = new Set();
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
              this.videoLink.set(decryptedLinks[ 0 ]);
              this.selectedVideoOption = 0;
              this.videoPopup = true;
              this.showVideoSelection = false;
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
    } else {
    }
  }
  onTimeUpdate(): void {
    const video = this.interviewVideo?.nativeElement;
    if (video) {
      const currentTime = video.currentTime;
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
  viewInterviewScore(roundIndex: number) {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (!roundData?.interviewDetails?.interviewScheduleID) {
      this.toastService.add({
        summary: 'Error',
        severity: 'error',
        detail: 'Interview schedule ID is not available.'
      });
      return;
    }
    this.spinnerService.showLoading()
    this.companyService.getbotinterviewdetails(roundData.interviewDetails.interviewScheduleID).subscribe({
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
  confirmBeforeShare(event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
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
          const payload = {
            companyID: this.companyID,
            toEmail: this.recipientEmail,
            recordingUrl: secureLink,
            companyName: this.companyName,
            invitedByName: this.loggedInUserName
          };
          this.companyService.sendRecordingShareEmail(payload).subscribe({
            next: () => {
              this.messageService.add({
                severity: 'success',
                summary: 'Success',
                detail: 'Secure link copied & sent via email.',
                life: 3000
              });
            },
            error: () => {
              this.messageService.add({
                severity: 'error',
                summary: 'Error',
                detail: 'Link copied but email could not be sent.',
                life: 3000
              });
            }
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
  onSearchTextChange(): void {
    const query = this.searchText?.trim();
    if (query && query.length > 0) {
      this.searchInterviewersByAPI(query);
    } else {
      this.showSearchDropdown = false;
      this.searchResults = [];
      this.noInterviewersFound = false;
    }
  }
  private searchInterviewersByAPI(searchText: string): void {
    if (!this.companyID) {
      return;
    }
    this.isSearching = true;
    this.showSearchDropdown = true;
    this.noInterviewersFound = false;
    this.companyService.getAllInterviewers(this.companyID, searchText).subscribe({
      next: (response: any) => {
        this.isSearching = false;
        if (response && response.data) {
          if (response.data.length === 0 && response.message === 'No interviewers found') {
            this.noInterviewersFound = true;
            this.searchResults = [];
          } else {
            this.noInterviewersFound = false;
            this.searchResults = this.processSearchResults(response.data);
          }
        } else {
          this.noInterviewersFound = false;
          this.searchResults = [];
        }
      },
      error: () => {
        this.isSearching = false;
        this.noInterviewersFound = false;
        this.searchResults = [];
      }
    });
  }
  private processSearchResults(results: any[]): any[] {
    return (results || []).map((item: any) => ({
      name: item.name || item.fullName || item.displayName || item.email,
      email: item.email,
      id: item.userID || item.interviewerID || item.id
    }));
  }
  onSearchResultSelect(interviewer: any): void {
    if (!interviewer || !interviewer.email) {
      return;
    }
    this.recipientEmail = interviewer.email;
    this.showSearchDropdown = false;
    this.searchText = interviewer.email;
    this.searchResults = [];
    this.noInterviewersFound = false;
  }
  onSearchInputBlur(): void {
    setTimeout(() => {
      this.showSearchDropdown = false;
      this.noInterviewersFound = false;
    }, 200);
  }
  async downloadCodingTestReportPDF() {
    this.isDownloadingPDF = true;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const marginLeft = 14;
    const pageWidth = 210; // A4 width in mm
    const pageHeight = 297; // A4 height in mm
    let currentY = 15;
    // Use the current report round's data if available, otherwise fall back to interviewRoundDetails
    const codingFeedbackRaw = this.currentReportRoundIndex >= 0 
      ? this.allInterviewRoundDetails[this.currentReportRoundIndex]?.codingFeedback 
      : this.interviewRoundDetails?.codingFeedback;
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

    // Load and add coding icon image at top-left
    const iconHeight = 9.8; // Height of icon in mm (26px = 9.8mm)
    const iconY = currentY; // Store the Y position where icon starts
    
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const imagePath = 'assets/images-v2/coding.svg';
      img.src = imagePath;
      await new Promise<void>((resolve) => {
        const timeout = setTimeout(() => resolve(), 500);
        img.onload = () => {
          clearTimeout(timeout);
          try {
            // Convert image to base64 for jsPDF
            const canvas = document.createElement('canvas');
            // Set canvas size based on desired output size (45px x 26px)
            canvas.width = 45;
            canvas.height = 26;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, 45, 26);
              const imgData = canvas.toDataURL('image/png');
              // Add image: width 45px (16.93mm), height 26px (9.8mm) at top-left
              doc.addImage(imgData, 'PNG', marginLeft, iconY, 16.93, iconHeight);
            }
          } catch (e) {
            // Continue even if image fails
          }
          resolve();
        };
        img.onerror = () => {
          clearTimeout(timeout);
          resolve(); // Continue even if image fails
        };
      });
    } catch (e) {
      // Continue if image loading fails
    }

    // Add "Coding Test" title below the image (extreme left) with proper spacing
    // Position after icon ends (iconY + iconHeight) plus spacing
    currentY = iconY + iconHeight + 6; // 6mm spacing between icon and text
    doc.setFont('helvetica', 'normal'); // Using helvetica as Poppins alternative
    doc.setFontSize(16);
    doc.setTextColor(35, 29, 79); // #231D4F
    doc.text('Coding Test', marginLeft, currentY, { align: 'left' });
    currentY += 8;

    // Add info box in top-right corner
    const boxWidth = 60;
    const boxHeight = 20;
    const boxX = pageWidth - marginLeft - boxWidth;
    const boxY = 10;
    
    // Draw box background
    doc.setFillColor(255, 251, 230); // #FFFBE6
    doc.roundedRect(boxX, boxY, boxWidth, boxHeight, 6.35, 6.35, 'F'); // 24px border-radius = 6.35mm
    
    // Add text inside box (right-aligned)
    doc.setFont('helvetica', 'normal'); // Using helvetica as Poppins alternative
    doc.setFontSize(9);
    doc.setTextColor(68, 68, 68); // #444
    const boxTextX = boxX + boxWidth - 5; // Right padding
    let boxTextY = boxY + 8;
    
    // Job title
    const jobTitle = `Job Title: ${this.jobDetails?.title || 'N/A'}`;
    doc.text(jobTitle, boxTextX, boxTextY, { align: 'right' });
    boxTextY += 4;
    
    // Candidate name
    const candidateName = `JobSeeker: ${this.candidateDetails?.name || 'N/A'}`;
    doc.text(candidateName, boxTextX, boxTextY, { align: 'right' });
    boxTextY += 4;
    
    // Interview ID
    const interviewIdText = `Interview ID: ${this.interviewId || 'N/A'}`;
    doc.text(interviewIdText, boxTextX, boxTextY, { align: 'right' });

    currentY = boxY + boxHeight + 10; // Start content below the header

    // Helper function to add styled sections
    const addStyledSection = async (label: string, text: string, isCode: boolean = false, isExpectedOutputOrTestCases: boolean = false) => {
      const maxWidth = isCode ? 170 : 180;
      const lines = doc.splitTextToSize(text || 'N/A', maxWidth);
      
      // Label styling
      doc.setFont('helvetica', 'bold'); // Using helvetica as Poppins alternative
      doc.setFontSize(9);
      doc.setTextColor(16, 24, 40); // #101828
      doc.text(label, marginLeft, currentY);
      currentY += 5;
      
      // Content styling
      if (isCode) {
        // Use styled code block
        const codeBoxWidth = 170;
        const codeBoxHeight = await this.addCodeBlockToPDF(doc, text, 'text', marginLeft, currentY, codeBoxWidth);
        currentY += codeBoxHeight + 8; // Add more space below the code box
      } else if (isExpectedOutputOrTestCases) {
        // Expected Output and Test Cases description style
        doc.setFont('helvetica', 'normal'); // Using helvetica as Poppins alternative
        doc.setFontSize(9);
        doc.setTextColor(68, 68, 68); // #444
        // Line height 17px = 6mm (approximately)
        const lineSpacing = 6;
        lines.forEach((line: string, index: number) => {
          doc.text(line, marginLeft, currentY + (index * lineSpacing));
        });
        currentY += lines.length * lineSpacing + 3;
      } else {
        doc.setFont('helvetica', 'normal'); // Using helvetica as Poppins alternative
        doc.setFontSize(9);
        doc.setTextColor(0, 77, 115); // #004D73
        doc.text(lines, marginLeft, currentY);
        currentY += lines.length * 5 + 3;
      }
    };

    // Process each question
    for (let i = 0; i < feedbackList.length; i++) {
      const fb = feedbackList[i];
      
      // Check if we need a new page
      const estimatedHeight = 80 + (fb.userCode?.length || 0) / 20 * 5;
      if (currentY + estimatedHeight > pageHeight - 20) {
        doc.addPage();
        currentY = 15;
      }

      // Question title (removed "Question" heading, style applied directly to Q1 title, extreme left aligned)
      doc.setFont('helvetica', 'bold'); // Using helvetica as Poppins alternative
      doc.setFontSize(10);
      doc.setTextColor(0, 77, 115); // #004D73
      const questionText = `Q${i + 1}: ${fb.title || 'Untitled'}`;
      doc.text(questionText, marginLeft, currentY, { align: 'left' });
      currentY += 7;

      // Description (without "Description:" label)
      if (fb.description) {
        doc.setFont('helvetica', 'normal'); // Using helvetica as Poppins alternative
        doc.setFontSize(9);
        doc.setTextColor(0, 77, 115); // #004D73
        const descLines = doc.splitTextToSize(fb.description, 180);
        doc.text(descLines, marginLeft, currentY);
        currentY += descLines.length * 5 + 3;
      }

      // Expected Output
      if (fb.expectedOutput) {
        await addStyledSection('Expected Output', fb.expectedOutput, false, true);
      }

      // Submitted Code (with code box styling)
      if (fb.userCode) {
        await addStyledSection('Submitted Code', fb.userCode, true);
      }

      // Test Cases
      if (fb.testCases && fb.testCases.length > 0) {
        currentY += 5; // Add space above Test Cases heading
        const testCaseResults = fb.testCases.map((tc: any, j: number) => 
          `TC${j + 1}: ${tc.message || tc.name || 'N/A'}`
        ).join('\n');
        await addStyledSection('Test Cases', testCaseResults, false, true);
      }

      // Score
      doc.setFont('helvetica', 'bold'); // Using helvetica as Poppins alternative
      doc.setFontSize(9);
      doc.setTextColor(16, 24, 40); // #101828
      doc.text('Score', marginLeft, currentY);
      currentY += 5;
      
      // Score value
      doc.setFont('helvetica', 'normal'); // Using helvetica as Poppins alternative
      doc.setFontSize(9);
      doc.setTextColor(172, 146, 3); // #AC9203
      doc.text(`${fb.score || 0}`, marginLeft, currentY);
      currentY += 10;
    }

    doc.save('CodingQuestionsReport.pdf');
    this.isDownloadingPDF = false;
  }
  calculateTotalScore(feedbackArray: any[]): number {
    return feedbackArray.reduce((sum, item) => sum + (item.score || 0), 0);
  }

  async generateInterviewTimelinePDFAsBase64(): Promise<string> {
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const marginLeft = 14;
      const marginRight = 14;
      const pageWidth = 210;
      const pageHeight = 297;
      let currentY = 15;
      const lineHeight = 6;
      const sectionSpacing = 8;

      // Helper function to check if new page is needed
      const checkNewPage = (estimatedHeight: number) => {
        if (currentY + estimatedHeight > pageHeight - 20) {
          doc.addPage();
          currentY = 15;
        }
      };

      // Helper function to add section title
      const addSectionTitle = (title: string, fontSize: number = 14, color: [number, number, number] = [35, 29, 79]) => {
        checkNewPage(10);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(fontSize);
        doc.setTextColor(...color);
        doc.text(title, marginLeft, currentY);
        currentY += lineHeight + 2;
      };

      // Helper function to add label-value pair
      const addLabelValue = (label: string, value: string, isBold: boolean = false) => {
        checkNewPage(8);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(16, 24, 40);
        const labelWidth = doc.getTextWidth(label);
        doc.text(label, marginLeft, currentY);
        
        doc.setFont('helvetica', isBold ? 'bold' : 'normal');
        doc.setFontSize(9);
        doc.setTextColor(68, 68, 68);
        const valueLines = doc.splitTextToSize(value || 'N/A', pageWidth - marginLeft - marginRight - labelWidth - 5);
        doc.text(valueLines, marginLeft + labelWidth + 5, currentY);
        currentY += Math.max(valueLines.length * lineHeight, lineHeight) + 2;
      };

      // Helper function to add highlighted text
      const addHighlightedText = (text: string, backgroundColor: [number, number, number] = [255, 251, 230]) => {
        checkNewPage(8);
        const textLines = doc.splitTextToSize(text, pageWidth - marginLeft - marginRight);
        const textHeight = textLines.length * lineHeight + 4;
        doc.setFillColor(...backgroundColor);
        doc.roundedRect(marginLeft, currentY - lineHeight, pageWidth - marginLeft - marginRight, textHeight, 2, 2, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(35, 29, 79);
        doc.text(textLines, marginLeft + 2, currentY);
        currentY += textHeight + 2;
      };

      // 1. Candidate Name and Details
      addSectionTitle('Candidate Details', 16);
      addLabelValue('Name: ', this.candidateDetails?.name || 'N/A');
      addLabelValue('ID: ', this.candidateDetails?.userID?.toString() || 'N/A');
      addLabelValue('Email: ', this.candidateDetails?.email || 'N/A');
      addLabelValue('Phone: ', this.candidateDetails?.phone || 'N/A');
      if (this.getCandidateTimezone()) {
        addLabelValue('Timezone: ', this.getCandidateTimezone() || 'N/A');
      }
      addLabelValue('Experience: ', `${this.candidateDetails?.experience || 'N/A'} years`);
      
      // Candidate Location
      let location = 'N/A';
      if (this.candidateDetails?.cityID || this.candidateDetails?.stateID || this.candidateDetails?.countryID) {
        const locationParts: string[] = [];
        // Note: Using async pipe in template, but for PDF we'll use a simplified approach
        location = 'Location details available';
      }
      addLabelValue('Location: ', location);
      
      // Candidate Skills
      if (this.candidateDetails?.userSkills && this.candidateDetails.userSkills.length > 0) {
        checkNewPage(10);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(16, 24, 40);
        doc.text('Skills: ', marginLeft, currentY);
        currentY += lineHeight;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(68, 68, 68);
        const skillsText = this.candidateDetails.userSkills.map((skill: any) => {
          const skillName = this.getSkillNameForAppliedData(skill);
          const exp = skill.yearsOfExperience ? this.applyMonthsToYearAndMonths(skill.yearsOfExperience) : '';
          return `${skillName}${exp ? ' ' + exp : ''}`;
        }).join(', ');
        const skillsLines = doc.splitTextToSize(skillsText, pageWidth - marginLeft - marginRight);
        doc.text(skillsLines, marginLeft, currentY);
        currentY += skillsLines.length * lineHeight + sectionSpacing;
      } else {
        currentY += sectionSpacing;
      }

      // 2. Job Post Details (till skills, no description)
      addSectionTitle('Job Post Details', 16);
      addLabelValue('Job Title: ', this.jobDetails?.title || 'N/A');
      addLabelValue('Job Code: ', this.jobDetails?.jobCode || 'N/A');
      addLabelValue('Job Type: ', this.jobDetails?.jobTypeID ? 'Full Time' : 'N/A'); // Simplified, should use pipe
      addLabelValue('Created By: ', this.jobDetails?.createdBYName || 'N/A');
      addLabelValue('Created By Email: ', this.jobDetails?.createdBYEmail || 'N/A');
      
      // Job Skills
      const jobSkills = this.getJobSkills();
      if (jobSkills.length > 0) {
        checkNewPage(10);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(16, 24, 40);
        doc.text('Required Skills: ', marginLeft, currentY);
        currentY += lineHeight;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(68, 68, 68);
        const jobSkillsText = jobSkills.map((skill: any) => {
          const exp = skill.yearsOfExperience ? this.applyMonthsToYearAndMonths(skill.yearsOfExperience) : '';
          return `${skill.skillName}${exp ? ' ' + exp : ''}`;
        }).join(', ');
        const jobSkillsLines = doc.splitTextToSize(jobSkillsText, pageWidth - marginLeft - marginRight);
        doc.text(jobSkillsLines, marginLeft, currentY);
        currentY += jobSkillsLines.length * lineHeight + sectionSpacing;
      } else {
        currentY += sectionSpacing;
      }

      // 3. Number of rounds and current round with status
      const totalRounds = this.jobDetails?.rounds || 0;
      const currentRoundIndex = this.selectedStep >= 0 ? this.selectedStep : 0;
      const currentRoundNumber = currentRoundIndex + 1;
      const currentStatus = this.getRoundStatus(currentRoundIndex);
      
      checkNewPage(15);
      addSectionTitle('Interview Progress', 16);
      addLabelValue('Total Rounds: ', totalRounds.toString());
      
      // Highlight current round
      const currentRoundText = `Current Round: ${currentRoundNumber} of ${totalRounds}`;
      const statusText = currentStatus ? `Status: ${this.formatStatusDisplayName(currentStatus)}` : 'Status: N/A';
      addHighlightedText(`${currentRoundText} | ${statusText}`, [230, 244, 255]); // Light blue highlight
      currentY += sectionSpacing;

      // 4. Applied Date
      addSectionTitle('Application Timeline', 16);
      addLabelValue('Applied Date: ', this.appliedDate || 'N/A');
      currentY += sectionSpacing;

      // 5. Interview Rounds (in ascending order)
      if (this.allInterviewRoundDetails && this.allInterviewRoundDetails.length > 0) {
        addSectionTitle('Interview Rounds', 16);
        
        for (let i = 0; i < this.allInterviewRoundDetails.length; i++) {
          const roundData = this.allInterviewRoundDetails[i];
          const roundNumber = i + 1;
          const isSpecial = this.isSpecialRound(i);
          const roundLabel = isSpecial 
            ? `Special Round ${roundData.specialRound || roundNumber}`
            : `Round ${roundNumber}`;
          
          checkNewPage(30);
          
          // Round header with highlighting for special rounds
          if (isSpecial) {
            addHighlightedText(`${roundLabel} (Special Round)`, [255, 251, 230]);
          } else {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(12);
            doc.setTextColor(35, 29, 79);
            doc.text(roundLabel, marginLeft, currentY);
            currentY += lineHeight + 2;
          }

          // Round Date
          const roundDate = this.getRoundDate(i);
          if (roundDate) {
            addLabelValue('Date: ', roundDate);
          }

          // Round Status
          const roundStatus = this.getRoundStatus(i);
          if (roundStatus) {
            addLabelValue('Status: ', this.formatStatusDisplayName(roundStatus));
          }

          // Check if not shortlisted
          if (this.isNotShortlistedRound(i)) {
            const reason = this.getNotShortlistedReason(i);
            addLabelValue('Reason for Not Shortlisted: ', reason || 'N/A');
            currentY += sectionSpacing;
            continue;
          }

          // Shortlisting Details
          const wasAutoShortlisted = roundData?.wasAutoShortlisted;
          const wasManuallyShortlisted = roundData?.wasManuallyShortlisted;
          const wasAutoNotShortlisted = roundData?.wasAutoNotShortlisted;

          if (wasManuallyShortlisted) {
            addLabelValue('Shortlisting Method: ', 'Manually Shortlisted', true);
            const shortlistedBy = this.getRoundShortlistedBy(i);
            const shortlistDate = this.getRoundShortlistDateTime(i);
            const shortlistReason = this.getRoundShortlistReason(i);
            
            if (shortlistedBy) {
              addLabelValue('Shortlisted By: ', shortlistedBy);
            }
            if (shortlistDate) {
              addLabelValue('Shortlist Date & Time: ', shortlistDate);
            }
            if (shortlistReason) {
              addLabelValue('Shortlist Reason: ', shortlistReason);
            }
          } else if (wasAutoShortlisted) {
            addLabelValue('Shortlisting Method: ', 'Automatically Shortlisted', true);
          }

          // If Ebot Interview
          if (this.isBotInterview(i)) {
            checkNewPage(40);
            addLabelValue('Interview Type: ', 'Ebot', true);
            
            // Load bot results for this round
            const interviewScheduleID = roundData?.interviewDetails?.interviewScheduleID;
            if (interviewScheduleID) {
              try {
                const botResult = await firstValueFrom(
                  this.companyService.getbotinterviewdetails(interviewScheduleID)
                );
                const botData = botResult?.data || {};
                
                if (botData.percentage !== undefined) {
                  addLabelValue('Score: ', `${botData.percentage?.toFixed(1) || 0}%`);
                }
                if (botData.overallStatus) {
                  addLabelValue('Overall Status: ', botData.overallStatus);
                }
                if (botData.totalQuestions) {
                  addLabelValue('Total Questions: ', botData.totalQuestions.toString());
                }
                if (botData.questionAttempted) {
                  addLabelValue('Questions Attempted: ', botData.questionAttempted.toString());
                }
                if (botData.totalCorrectAnswers) {
                  addLabelValue('Correct Answers: ', botData.totalCorrectAnswers.toString());
                }

                // Violations
                if (botData.botViolationTracking && botData.botViolationTracking.length > 0) {
                  checkNewPage(20);
                  doc.setFont('helvetica', 'bold');
                  doc.setFontSize(9);
                  doc.setTextColor(16, 24, 40);
                  doc.text('Violations: ', marginLeft, currentY);
                  currentY += lineHeight;
                  doc.setFont('helvetica', 'normal');
                  doc.setFontSize(9);
                  doc.setTextColor(68, 68, 68);
                  
                  const violations = botData.botViolationTracking.map((v: any) => {
                    const label = this.getViolationLabel(v.violation);
                    return `${label}: ${v.value}/${v.threshold}`;
                  }).join(', ');
                  
                  const violationsLines = doc.splitTextToSize(violations, pageWidth - marginLeft - marginRight);
                  doc.text(violationsLines, marginLeft, currentY);
                  currentY += violationsLines.length * lineHeight + 2;
                }

                // Video Link
                if (interviewScheduleID) {
                  try {
                    const videoResponse = await firstValueFrom(
                      this.companyService.getinterviewrecordingslink(interviewScheduleID)
                    );
                    if (videoResponse?.success && videoResponse?.data) {
                      const decryptedLinks = this.decrypt(videoResponse.data);
                      if (decryptedLinks && decryptedLinks.length > 0) {
                        addLabelValue('Video Link: ', decryptedLinks[0] || 'N/A');
                      }
                    }
                  } catch (e) {
                    // Video link not available
                  }
                }
              } catch (e) {
                // Bot data not available
              }
            }

            // If again manually shortlisted after bot
            if (wasAutoNotShortlisted && wasManuallyShortlisted) {
              const reason = this.getRoundShortlistReason(i);
              if (reason) {
                addLabelValue('Manual Shortlist Reason (After Ebot): ', reason);
              }
            }
          }

          // If Virtual Interview
          if (this.isVirtualInterview(i)) {
            checkNewPage(50);
            addLabelValue('Interview Type: ', 'Virtual', true);
            
            const interviewDate = this.getRoundDate(i);
            if (interviewDate) {
              addLabelValue('Interview Date: ', interviewDate);
            }

            // Interview Participants
            const interviewers = this.getRoundInterviewerDetails(i);
            if (interviewers && interviewers.length > 0) {
              checkNewPage(15);
              doc.setFont('helvetica', 'bold');
              doc.setFontSize(9);
              doc.setTextColor(16, 24, 40);
              doc.text('Interview Participants: ', marginLeft, currentY);
              currentY += lineHeight;
              
              interviewers.forEach((interviewer: any, idx: number) => {
                checkNewPage(10);
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(9);
                doc.setTextColor(68, 68, 68);
                const interviewerText = `${idx + 1}. ${interviewer.name || 'N/A'} (${interviewer.email || 'N/A'})${interviewer.userType === 'Client' ? ' [Client]' : ''}`;
                const interviewerLines = doc.splitTextToSize(interviewerText, pageWidth - marginLeft - marginRight);
                doc.text(interviewerLines, marginLeft + 5, currentY);
                currentY += interviewerLines.length * lineHeight + 1;
              });
            }

            // Schedule and Actual Times
            const scheduleStart = this.getRoundStartTime(i);
            const actualStart = this.getRoundActualStartTime(i);
            const actualEnd = this.getRoundActualEndTime(i);
            
            if (scheduleStart) {
              addLabelValue('Scheduled Start Time: ', scheduleStart);
            }
            if (actualStart) {
              addLabelValue('Actual Start Time: ', actualStart);
            }
            if (actualEnd) {
              addLabelValue('Actual End Time: ', actualEnd);
            }

            // Feedbacks
            if (roundData?.feedback && roundData.feedback.length > 0) {
              checkNewPage(20);
              doc.setFont('helvetica', 'bold');
              doc.setFontSize(9);
              doc.setTextColor(16, 24, 40);
              doc.text('Interviewer Feedbacks: ', marginLeft, currentY);
              currentY += lineHeight;
              
              roundData.feedback.forEach((feedback: any, idx: number) => {
                checkNewPage(15);
                const interviewer = interviewers?.find((int: any) => int.userID === feedback.interviewerID) || interviewers?.[idx] || {};
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(8);
                doc.setTextColor(35, 29, 79);
                doc.text(`${interviewer.name || 'Interviewer ' + (idx + 1)}:`, marginLeft + 5, currentY);
                currentY += lineHeight;
                
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(8);
                doc.setTextColor(68, 68, 68);
                
                const feedbackText = feedback.personalityFeedback || feedback.feedback || 'No feedback provided';
                const feedbackLines = doc.splitTextToSize(feedbackText, pageWidth - marginLeft - marginRight - 10);
                doc.text(feedbackLines, marginLeft + 10, currentY);
                currentY += feedbackLines.length * lineHeight + 2;
              });
            }

            // Coding Test (if opted)
            if (roundData?.codingFeedback && roundData.codingFeedback.length > 0) {
              checkNewPage(15);
              addLabelValue('Coding Test: ', 'Completed', true);
              
              // Parse coding feedback for detailed analysis
              const codingFeedbackList = roundData.codingFeedback.map((entry: string) => {
                try {
                  return JSON.parse(entry);
                } catch {
                  return null;
                }
              }).filter(Boolean);

              let totalScore = 0;
              let maxScore = 0;
              codingFeedbackList.forEach((fb: any) => {
                totalScore += fb.score || 0;
                maxScore += fb.totalScore || 0;
              });

              addLabelValue('Coding Test Total Score: ', `${totalScore}/${maxScore}`);
              
              // Detailed Analysis - Question by Question
              if (codingFeedbackList.length > 0) {
                checkNewPage(30);
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(10);
                doc.setTextColor(35, 29, 79);
                doc.text('Coding Test Detailed Analysis: ', marginLeft, currentY);
                currentY += lineHeight + 4;
                
                codingFeedbackList.forEach((fb: any, questionIdx: number) => {
                  checkNewPage(50);
                  
                  // Question Title
                  doc.setFont('helvetica', 'bold');
                  doc.setFontSize(9);
                  doc.setTextColor(0, 77, 115);
                  const questionTitle = `Q${questionIdx + 1}: ${fb.title || 'Untitled'}`;
                  const questionTitleLines = doc.splitTextToSize(questionTitle, pageWidth - marginLeft - marginRight);
                  doc.text(questionTitleLines, marginLeft, currentY);
                  currentY += questionTitleLines.length * lineHeight + 2;
                  
                  // Description
                  if (fb.description) {
                    checkNewPage(15);
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(8);
                    doc.setTextColor(0, 77, 115);
                    const descLines = doc.splitTextToSize(fb.description, pageWidth - marginLeft - marginRight);
                    doc.text(descLines, marginLeft, currentY);
                    currentY += descLines.length * lineHeight + 2;
                  }
                  
                  // Expected Output
                  if (fb.expectedOutput) {
                    checkNewPage(10);
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(8);
                    doc.setTextColor(16, 24, 40);
                    doc.text('Expected Output: ', marginLeft, currentY);
                    currentY += lineHeight;
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(8);
                    doc.setTextColor(68, 68, 68);
                    const expectedLines = doc.splitTextToSize(fb.expectedOutput, pageWidth - marginLeft - marginRight);
                    doc.text(expectedLines, marginLeft + 2, currentY);
                    currentY += expectedLines.length * lineHeight + 2;
                  }
                  
                  // Submitted Code
                  if (fb.userCode) {
                    checkNewPage(15);
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(8);
                    doc.setTextColor(16, 24, 40);
                    doc.text('Submitted Code: ', marginLeft, currentY);
                    currentY += lineHeight;
                    doc.setFont('courier', 'normal');
                    doc.setFontSize(7);
                    doc.setTextColor(51, 51, 51);
                    const codeLines = doc.splitTextToSize(this.convertTabsToSpaces(fb.userCode), pageWidth - marginLeft - marginRight - 4);
                    doc.text(codeLines, marginLeft + 2, currentY);
                    currentY += codeLines.length * lineHeight + 2;
                  }
                  
                  // Test Cases
                  if (fb.testCases && fb.testCases.length > 0) {
                    checkNewPage(15);
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(8);
                    doc.setTextColor(16, 24, 40);
                    doc.text('Test Cases: ', marginLeft, currentY);
                    currentY += lineHeight;
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(8);
                    doc.setTextColor(68, 68, 68);
                    fb.testCases.forEach((tc: any, tcIdx: number) => {
                      const tcText = `TC${tcIdx + 1}: ${tc.message || tc.name || 'N/A'}${tc.passed !== undefined ? (tc.passed ? ' [Passed]' : ' [Failed]') : ''}`;
                      const tcLines = doc.splitTextToSize(tcText, pageWidth - marginLeft - marginRight - 4);
                      doc.text(tcLines, marginLeft + 2, currentY);
                      currentY += tcLines.length * lineHeight + 1;
                    });
                    currentY += 2;
                  }
                  
                  // Score
                  checkNewPage(8);
                  doc.setFont('helvetica', 'bold');
                  doc.setFontSize(8);
                  doc.setTextColor(16, 24, 40);
                  doc.text('Score: ', marginLeft, currentY);
                  doc.setFont('helvetica', 'bold');
                  doc.setFontSize(8);
                  doc.setTextColor(172, 146, 3);
                  doc.text(`${fb.score || 0}${fb.totalScore ? '/' + fb.totalScore : ''}`, marginLeft + 20, currentY);
                  currentY += lineHeight + 4;
                });
              }
              
              // Video Link for coding test
              const interviewScheduleID = roundData?.interviewDetails?.interviewScheduleID;
              if (interviewScheduleID) {
                try {
                  const videoResponse = await firstValueFrom(
                    this.companyService.getinterviewrecordingslink(interviewScheduleID)
                  );
                  if (videoResponse?.success && videoResponse?.data) {
                    const decryptedLinks = this.decrypt(videoResponse.data);
                    if (decryptedLinks && decryptedLinks.length > 0) {
                      addLabelValue('Video Link: ', decryptedLinks[0] || 'N/A');
                    }
                  }
                } catch (e) {
                  // Video link not available
                }
              }
            } else {
              // Video Link for virtual interview
              const interviewScheduleID = roundData?.interviewDetails?.interviewScheduleID;
              if (interviewScheduleID) {
                try {
                  const videoResponse = await firstValueFrom(
                    this.companyService.getinterviewrecordingslink(interviewScheduleID)
                  );
                  if (videoResponse?.success && videoResponse?.data) {
                    const decryptedLinks = this.decrypt(videoResponse.data);
                    if (decryptedLinks && decryptedLinks.length > 0) {
                      addLabelValue('Video Link: ', decryptedLinks[0] || 'N/A');
                    }
                  }
                } catch (e) {
                  // Video link not available
                }
              }
            }
          }

          // If Coding Test Interview
          if (this.isCodingTestInterview(i)) {
            checkNewPage(40);
            addLabelValue('Interview Type: ', 'Coding Test', true);
            
            const interviewDate = this.getRoundDate(i);
            if (interviewDate) {
              addLabelValue('Test Date: ', interviewDate);
            }

            // Coding Test Results
            if (roundData?.codingFeedback && roundData.codingFeedback.length > 0) {
              checkNewPage(20);
              doc.setFont('helvetica', 'bold');
              doc.setFontSize(9);
              doc.setTextColor(16, 24, 40);
              doc.text('Coding Test Results: ', marginLeft, currentY);
              currentY += lineHeight;
              
              // Parse coding feedback
              const codingFeedbackList = roundData.codingFeedback.map((entry: string) => {
                try {
                  return JSON.parse(entry);
                } catch {
                  return null;
                }
              }).filter(Boolean);

              let totalScore = 0;
              let maxScore = 0;
              codingFeedbackList.forEach((fb: any, idx: number) => {
                totalScore += fb.score || 0;
                maxScore += fb.totalScore || 0;
              });

              addLabelValue('Total Score: ', `${totalScore}/${maxScore}`);
              addLabelValue('Questions Attempted: ', codingFeedbackList.length.toString());
              
              // Detailed Analysis - Question by Question
              if (codingFeedbackList.length > 0) {
                checkNewPage(30);
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(10);
                doc.setTextColor(35, 29, 79);
                doc.text('Detailed Analysis: ', marginLeft, currentY);
                currentY += lineHeight + 4;
                
                codingFeedbackList.forEach((fb: any, questionIdx: number) => {
                  checkNewPage(50);
                  
                  // Question Title
                  doc.setFont('helvetica', 'bold');
                  doc.setFontSize(9);
                  doc.setTextColor(0, 77, 115);
                  const questionTitle = `Q${questionIdx + 1}: ${fb.title || 'Untitled'}`;
                  const questionTitleLines = doc.splitTextToSize(questionTitle, pageWidth - marginLeft - marginRight);
                  doc.text(questionTitleLines, marginLeft, currentY);
                  currentY += questionTitleLines.length * lineHeight + 2;
                  
                  // Description
                  if (fb.description) {
                    checkNewPage(15);
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(8);
                    doc.setTextColor(0, 77, 115);
                    const descLines = doc.splitTextToSize(fb.description, pageWidth - marginLeft - marginRight);
                    doc.text(descLines, marginLeft, currentY);
                    currentY += descLines.length * lineHeight + 2;
                  }
                  
                  // Expected Output
                  if (fb.expectedOutput) {
                    checkNewPage(10);
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(8);
                    doc.setTextColor(16, 24, 40);
                    doc.text('Expected Output: ', marginLeft, currentY);
                    currentY += lineHeight;
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(8);
                    doc.setTextColor(68, 68, 68);
                    const expectedLines = doc.splitTextToSize(fb.expectedOutput, pageWidth - marginLeft - marginRight);
                    doc.text(expectedLines, marginLeft + 2, currentY);
                    currentY += expectedLines.length * lineHeight + 2;
                  }
                  
                  // Submitted Code
                  if (fb.userCode) {
                    checkNewPage(15);
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(8);
                    doc.setTextColor(16, 24, 40);
                    doc.text('Submitted Code: ', marginLeft, currentY);
                    currentY += lineHeight;
                    doc.setFont('courier', 'normal');
                    doc.setFontSize(7);
                    doc.setTextColor(51, 51, 51);
                    const codeLines = doc.splitTextToSize(this.convertTabsToSpaces(fb.userCode), pageWidth - marginLeft - marginRight - 4);
                    doc.text(codeLines, marginLeft + 2, currentY);
                    currentY += codeLines.length * lineHeight + 2;
                  }
                  
                  // Test Cases
                  if (fb.testCases && fb.testCases.length > 0) {
                    checkNewPage(15);
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(8);
                    doc.setTextColor(16, 24, 40);
                    doc.text('Test Cases: ', marginLeft, currentY);
                    currentY += lineHeight;
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(8);
                    doc.setTextColor(68, 68, 68);
                    fb.testCases.forEach((tc: any, tcIdx: number) => {
                      const tcText = `TC${tcIdx + 1}: ${tc.message || tc.name || 'N/A'}${tc.passed !== undefined ? (tc.passed ? ' [Passed]' : ' [Failed]') : ''}`;
                      const tcLines = doc.splitTextToSize(tcText, pageWidth - marginLeft - marginRight - 4);
                      doc.text(tcLines, marginLeft + 2, currentY);
                      currentY += tcLines.length * lineHeight + 1;
                    });
                    currentY += 2;
                  }
                  
                  // Score
                  checkNewPage(8);
                  doc.setFont('helvetica', 'bold');
                  doc.setFontSize(8);
                  doc.setTextColor(16, 24, 40);
                  doc.text('Score: ', marginLeft, currentY);
                  doc.setFont('helvetica', 'bold');
                  doc.setFontSize(8);
                  doc.setTextColor(172, 146, 3);
                  doc.text(`${fb.score || 0}${fb.totalScore ? '/' + fb.totalScore : ''}`, marginLeft + 20, currentY);
                  currentY += lineHeight + 4;
                });
              }
              
              // Video Link
              const interviewScheduleID = roundData?.interviewDetails?.interviewScheduleID;
              if (interviewScheduleID) {
                try {
                  const videoResponse = await firstValueFrom(
                    this.companyService.getinterviewrecordingslink(interviewScheduleID)
                  );
                  if (videoResponse?.success && videoResponse?.data) {
                    const decryptedLinks = this.decrypt(videoResponse.data);
                    if (decryptedLinks && decryptedLinks.length > 0) {
                      addLabelValue('Video Link: ', decryptedLinks[0] || 'N/A');
                    }
                  }
                } catch (e) {
                  // Video link not available
                }
              }
            }
          }

          // Special Round Details (highlighted)
          if (isSpecial) {
            checkNewPage(15);
            const specialReason = this.getSpecialRoundReasonFromDetail(i);
            const specialScheduledBy = this.getSpecialRoundScheduledByName(i);
            
            if (specialReason) {
              addLabelValue('Special Round Reason: ', specialReason, true);
            }
            if (specialScheduledBy) {
              addLabelValue('Scheduled By: ', specialScheduledBy, true);
            }
          }

          currentY += sectionSpacing;
        }
      }

      // Return PDF as base64 string
      const pdfBase64 = doc.output('datauristring').split(',')[1]; // Remove data:application/pdf;base64, prefix
      return pdfBase64;
    } catch (error: any) {
      throw error;
    }
  }

  async downloadInterviewTimelinePDF() {
    this.isDownloadingPDF = true;
    try {
      const pdfBase64 = await this.generateInterviewTimelinePDFAsBase64();
      
      // Convert base64 to blob and download
      const byteCharacters = atob(pdfBase64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: 'application/pdf' });
      
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const fileName = `Interview_Timeline_${this.candidateDetails?.name || 'Candidate'}_${new Date().toISOString().split('T')[0]}.pdf`;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      this.isDownloadingPDF = false;
      this.toastService.add({
        summary: 'Success',
        severity: 'success',
        detail: 'Interview Timeline PDF downloaded successfully.',
        life: 3000
      });
    } catch (error: any) {
      this.isDownloadingPDF = false;
      this.toastService.add({
        summary: 'Error',
        severity: 'error',
        detail: 'Failed to generate PDF. Please try again.',
        life: 3000
      });
    }
  }

  // Helper function to convert tabs to 4 spaces
  private convertTabsToSpaces(code: string): string {
    return code.replace(/\t/g, '    ');
  }

  // Helper function to calculate code height without rendering
  private calculateCodeHeight(doc: jsPDF, highlightedHTML: string, maxWidth: number, lineHeight: number): number {
    // Parse HTML using DOM to extract text segments
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = highlightedHTML;
    
    // Extract segments by walking the DOM tree
    const segments: Array<{text: string}> = [];
    
    const extractText = (node: Node): void => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent || '';
        if (text) {
          segments.push({ text });
        }
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const el = node as Element;
        Array.from(el.childNodes).forEach(child => extractText(child));
      }
    };
    
    Array.from(tempDiv.childNodes).forEach(node => extractText(node));
    
    // Group segments by lines (split on newlines)
    const lines: Array<string> = [];
    let currentLine = '';
    
    segments.forEach(segment => {
      const segmentLines = segment.text.split('\n');
      if (segmentLines.length === 1) {
        currentLine += segment.text;
      } else {
        // First part goes to current line
        if (segmentLines[0]) {
          currentLine += segmentLines[0];
        }
        lines.push(currentLine);
        
        // Middle parts are full lines
        for (let i = 1; i < segmentLines.length - 1; i++) {
          lines.push(segmentLines[i] || '');
        }
        
        // Last part starts new line
        currentLine = segmentLines[segmentLines.length - 1] || '';
      }
    });
    if (currentLine) {
      lines.push(currentLine);
    }
    
    // Calculate total height by splitting each line
    doc.setFont('courier', 'normal');
    doc.setFontSize(9);
    let totalHeight = 0;
    
    lines.forEach(line => {
      if (!line.trim()) {
        totalHeight += lineHeight;
        return;
      }
      const wrappedLines = doc.splitTextToSize(line, maxWidth);
      totalHeight += wrappedLines.length * lineHeight;
    });
    
    return totalHeight;
  }

  // Helper function to render colored code segments to PDF
  // Returns the actual height used for rendering
  private renderColoredCodeToPDF(doc: jsPDF, highlightedHTML: string, startX: number, startY: number, maxWidth: number, lineHeight: number): number {
    // Color mapping - brightened/darkened for better visibility on light gray background
    const colorMap: { [key: string]: [number, number, number] } = {
      'hljs-keyword': [138, 43, 226],       // #8A2BE2 (brighter purple/blueviolet)
      'hljs-type': [0, 139, 139],           // #008B8B (darker teal/cyan)
      'hljs-built_in': [0, 139, 139],       // #008B8B (darker teal/cyan)
      'hljs-function': [184, 134, 11],      // #B8860B (darker goldenrod)
      'hljs-string': [220, 20, 60],        // #DC143C (darker crimson/red)
      'hljs-number': [34, 139, 34],        // #228B22 (darker forest green)
      'hljs-comment': [85, 107, 47],       // #556B2F (darker dark olive green)
      'hljs-variable': [0, 100, 200],      // #0064C8 (darker blue)
      'default': [31, 41, 55]               // #1f2937 (default dark)
    };
    
    doc.setFont('courier', 'normal');
    doc.setFontSize(9);
    
    // Parse HTML using DOM to extract text segments with their colors
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = highlightedHTML;
    
    // Extract segments by walking the DOM tree
    const segments: Array<{text: string, color: [number, number, number]}> = [];
    
    const extractText = (node: Node, inheritedColor: [number, number, number] = colorMap['default']): void => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent || '';
        if (text) {
          segments.push({ text, color: inheritedColor });
        }
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const el = node as Element;
        // Check if this element has a color class
        let colorClass = 'default';
        const classList = Array.from(el.classList);
        for (const className of classList) {
          if (className.startsWith('hljs-')) {
            colorClass = className;
            break;
          }
        }
        const currentColor = colorClass !== 'default' ? colorMap[colorClass] : inheritedColor;
        
        // Process all child nodes
        Array.from(el.childNodes).forEach(child => extractText(child, currentColor));
      }
    };
    
    Array.from(tempDiv.childNodes).forEach(node => extractText(node));
    
    // Group segments by lines (split on newlines)
    const lines: Array<Array<{text: string, color: [number, number, number]}>> = [];
    let currentLine: Array<{text: string, color: [number, number, number]}> = [];
    
    segments.forEach(segment => {
      const segmentLines = segment.text.split('\n');
      if (segmentLines.length === 1) {
        currentLine.push(segment);
      } else {
        // First part goes to current line
        if (segmentLines[0]) {
          currentLine.push({ text: segmentLines[0], color: segment.color });
        }
        lines.push(currentLine);
        
        // Middle parts are full lines
        for (let i = 1; i < segmentLines.length - 1; i++) {
          if (segmentLines[i]) {
            lines.push([{ text: segmentLines[i], color: segment.color }]);
          } else {
            lines.push([]);
          }
        }
        
        // Last part starts new line
        currentLine = segmentLines[segmentLines.length - 1] 
          ? [{ text: segmentLines[segmentLines.length - 1], color: segment.color }]
          : [];
      }
    });
    if (currentLine.length > 0) {
      lines.push(currentLine);
    }
    
    // Render each line with colors
    let currentY = startY;
    lines.forEach((lineSegments) => {
      if (lineSegments.length === 0) {
        currentY += lineHeight;
        return;
      }
      
      // Combine all segments for this line
      const fullLineText = lineSegments.map(s => s.text).join('');
      
      // Split line if needed
      const wrappedLines = doc.splitTextToSize(fullLineText, maxWidth);
      
      // Build a map of character positions to segments
      let charPos = 0;
      const charToSegment: Array<{segment: {text: string, color: [number, number, number]}, start: number, end: number}> = [];
      lineSegments.forEach(segment => {
        charToSegment.push({
          segment,
          start: charPos,
          end: charPos + segment.text.length
        });
        charPos += segment.text.length;
      });
      
      // For each wrapped line, render segments with their colors
      let wrappedLineStart = 0;
      wrappedLines.forEach((wrappedLine: string, wrappedIndex: number) => {
        const wrappedLineEnd = wrappedLineStart + wrappedLine.length;
        let xPos = startX;
        
        // Find segments that overlap with this wrapped line
        charToSegment.forEach(({segment, start, end}) => {
          if (end <= wrappedLineStart) {
            // Segment is before this wrapped line
            return;
          }
          if (start >= wrappedLineEnd) {
            // Segment is after this wrapped line
            return;
          }
          
          // Segment overlaps - calculate the overlapping portion
          const overlapStart = Math.max(0, wrappedLineStart - start);
          const overlapEnd = Math.min(segment.text.length, wrappedLineEnd - start);
          const overlapText = segment.text.substring(overlapStart, overlapEnd);
          
          if (overlapText) {
            doc.setTextColor(...segment.color);
            doc.text(overlapText, xPos, currentY + (wrappedIndex * lineHeight));
            xPos += doc.getTextWidth(overlapText);
          }
        });
        
        wrappedLineStart = wrappedLineEnd;
      });
      
      currentY += wrappedLines.length * lineHeight;
    });
    
    // Return the actual height used (from startY to currentY)
    return currentY - startY;
  }

  // Helper function to detect programming language from code
  private detectLanguage(code: string): string {
    const codeLower = code.toLowerCase().trim();
    if (codeLower.includes('def ') || codeLower.includes('import ') || codeLower.includes('print(')) {
      return 'python';
    }
    if (codeLower.includes('function ') || codeLower.includes('const ') || codeLower.includes('let ')) {
      return 'javascript';
    }
    if (codeLower.includes('public class') || codeLower.includes('public static void')) {
      return 'java';
    }
    if (codeLower.includes('#include') || codeLower.includes('int main')) {
      return 'cpp';
    }
    return 'text';
  }

  // Helper function to apply VS Code Dark+ theme syntax highlighting
  private applySyntaxHighlighting(code: string, language: string): string {
    // Escape HTML first
    let highlighted = code
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    if (language === 'python') {
      // Process in order to avoid conflicts
      
      // 1. Strings first (to avoid matching inside strings)
      highlighted = highlighted.replace(/(['"])(?:(?=(\\?))\2.)*?\1/g, '<span class="hljs-string">$&</span>');
      
      // 2. Comments
      highlighted = highlighted.replace(/#.*$/gm, '<span class="hljs-comment">$&</span>');
      
      // 3. Function definitions (def function_name) - must come before keyword "def"
      highlighted = highlighted.replace(/\bdef\s+(\w+)\s*\(/g, '<span class="hljs-keyword">def</span> <span class="hljs-function">$1</span>(');
      
      // 4. Class definitions (class ClassName) - must come before keyword "class"
      highlighted = highlighted.replace(/\bclass\s+(\w+)/g, '<span class="hljs-keyword">class</span> <span class="hljs-type">$1</span>');
      
      // 5. Type hints in function signatures (-> List[str], : str, etc.)
      highlighted = highlighted.replace(/-\&gt;\s*(\w+)/g, '-> <span class="hljs-type">$1</span>');
      highlighted = highlighted.replace(/:\s*(\w+)/g, (match, p1) => {
        // Only highlight if it's a type hint (not already highlighted)
        if (!match.includes('hljs-')) {
          return `: <span class="hljs-type">${p1}</span>`;
        }
        return match;
      });
      
      // 6. Type hints from typing module
      highlighted = highlighted.replace(/\b(List|Dict|Tuple|Set|Optional|Union|Any|Callable|Type)\[?/g, '<span class="hljs-type">$1</span>');
      
      // 7. Python keywords (excluding def and class which are already handled)
      const pythonKeywords = /\b(import|from|if|else|elif|for|while|return|try|except|finally|with|as|pass|break|continue|lambda|yield|async|await|and|or|not|in|is|None|True|False)\b/g;
      highlighted = highlighted.replace(pythonKeywords, '<span class="hljs-keyword">$1</span>');
      
      // 8. Built-in functions and types (must come after keywords to avoid conflicts)
      const builtins = /\b(len|range|zip|set|list|dict|str|int|float|bool|print|type|isinstance|hasattr|getattr|setattr|append|findall|lower)\b/g;
      highlighted = highlighted.replace(builtins, '<span class="hljs-built_in">$1</span>');
      
      // 9. Module names (re, typing, etc.)
      highlighted = highlighted.replace(/\b(re|typing)\b/g, '<span class="hljs-built_in">$1</span>');
      
      // 10. Function calls (function_name() - highlight user-defined function calls)
      // Process from right to left to avoid index issues
      const functionCallPattern = /\b([a-z_][a-z0-9_]*)\s*\(/g;
      const builtinFunctions = ['len', 'range', 'zip', 'set', 'list', 'dict', 'str', 'int', 'float', 'bool', 'print', 'type', 'isinstance', 'hasattr', 'getattr', 'setattr', 'append', 'findall', 'lower'];
      const keywordsList = ['def', 'class', 'if', 'for', 'while', 'return', 'import', 'from', 'in', 'is', 'and', 'or', 'not'];
      
      // Find all matches first, then process in reverse order
      const matches: Array<{index: number, funcName: string, fullMatch: string}> = [];
      let match;
      while ((match = functionCallPattern.exec(highlighted)) !== null) {
        const funcName = match[1];
        if (!builtinFunctions.includes(funcName) && !keywordsList.includes(funcName)) {
          matches.push({
            index: match.index,
            funcName: funcName,
            fullMatch: match[0]
          });
        }
      }
      
      // Process matches in reverse order to maintain indices
      for (let i = matches.length - 1; i >= 0; i--) {
        const m = matches[i];
        const beforeMatch = highlighted.substring(0, m.index);
        const lastOpenSpan = beforeMatch.lastIndexOf('<span');
        const lastCloseSpan = beforeMatch.lastIndexOf('</span>');
        
        // Only highlight if not already inside a span
        if (lastOpenSpan <= lastCloseSpan) {
          highlighted = highlighted.substring(0, m.index) + 
                       `<span class="hljs-function">${m.funcName}</span>(` + 
                       highlighted.substring(m.index + m.fullMatch.length);
        }
      }
      
      // 11. Numbers
      highlighted = highlighted.replace(/\b(\d+\.?\d*)\b/g, '<span class="hljs-number">$1</span>');
      
    } else if (language === 'javascript') {
      // Strings first
      highlighted = highlighted.replace(/(['"])(?:(?=(\\?))\2.)*?\1/g, '<span class="hljs-string">$&</span>');
      
      // Comments
      highlighted = highlighted.replace(/\/\/.*$/gm, '<span class="hljs-comment">$&</span>');
      highlighted = highlighted.replace(/\/\*[\s\S]*?\*\//g, '<span class="hljs-comment">$&</span>');
      
      // Function definitions
      highlighted = highlighted.replace(/\bfunction\s+(\w+)\s*\(/g, '<span class="hljs-keyword">function</span> <span class="hljs-function">$1</span>(');
      
      // JavaScript keywords
      const jsKeywords = /\b(const|let|var|if|else|for|while|return|try|catch|finally|async|await|class|extends|import|export|default|new|this|super|static|public|private|protected)\b/g;
      highlighted = highlighted.replace(jsKeywords, '<span class="hljs-keyword">$1</span>');
      
      // Built-ins
      const builtins = /\b(console|Math|Array|Object|String|Number|Boolean|Date|Promise|JSON)\b/g;
      highlighted = highlighted.replace(builtins, '<span class="hljs-built_in">$1</span>');
      
      // Numbers
      highlighted = highlighted.replace(/\b\d+\.?\d*\b/g, '<span class="hljs-number">$&</span>');
    }

    return highlighted;
  }

  // Create styled code block HTML element with VS Code Dark+ theme
  private createStyledCodeBlockHTML(code: string, language: string = 'text', maxWidth: number = 170): string {
    const processedCode = this.convertTabsToSpaces(code);
    // Detect language dynamically - not hardcoded
    const detectedLang = language === 'text' ? this.detectLanguage(processedCode) : language;
    const highlightedCode = this.applySyntaxHighlighting(processedCode, detectedLang);

    return `
      <div class="code-snippet-container code-dark" style="
        background: #f5f6f7;
        color: #1f2937;
        padding: 20px;
        border-radius: 10px;
        font-family: 'Fira Code', 'Consolas', 'Menlo', monospace;
        font-size: 9px;
        line-height: 1.55;
        border: 1px solid rgba(0, 0, 0, 0.1);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
        width: ${maxWidth}mm;
        max-width: ${maxWidth}mm;
        box-sizing: border-box;
        word-wrap: break-word;
        overflow-wrap: break-word;
        margin: 0;
      ">
        <div class="code-label" style="
          font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          font-size: 12px;
          color: #6b7280;
          margin-bottom: 8px;
          text-transform: lowercase;
        ">${detectedLang}</div>
        <pre class="code-content" style="
          font-family: 'Fira Code', 'Consolas', 'Menlo', monospace;
          font-size: 9px;
          line-height: 1.55;
          margin: 0;
          padding: 0;
          margin-top: 8px;
          white-space: pre-wrap;
          word-wrap: break-word;
          overflow-wrap: break-word;
          overflow-x: hidden;
          overflow-y: hidden;
          color: #1f2937;
          background: transparent;
          width: 100%;
          max-width: 100%;
          box-sizing: border-box;
        "><code style="
          font-family: inherit;
          font-size: inherit;
          line-height: inherit;
          white-space: pre-wrap;
          word-wrap: break-word;
          overflow-wrap: break-word;
          display: block;
          width: 100%;
          max-width: 100%;
          color: #1f2937;
        ">${highlightedCode}</code></pre>
        <style>
          .code-snippet-container.code-dark .hljs-keyword,
          .code-snippet-container.code-dark .hljs-literal {
            color: #8A2BE2 !important;
            font-weight: normal;
          }
          .code-snippet-container.code-dark .hljs-type,
          .code-snippet-container.code-dark .hljs-built_in {
            color: #008B8B !important;
          }
          .code-snippet-container.code-dark .hljs-function {
            color: #B8860B !important;
          }
          .code-snippet-container.code-dark .hljs-string {
            color: #DC143C !important;
          }
          .code-snippet-container.code-dark .hljs-number {
            color: #228B22 !important;
          }
          .code-snippet-container.code-dark .hljs-comment {
            color: #556B2F !important;
            font-style: italic;
          }
          .code-snippet-container.code-dark .hljs-variable {
            color: #0064C8 !important;
          }
        </style>
      </div>
    `;
  }

  // Convert HTML code block to image and add to PDF
  private async addCodeBlockToPDF(doc: jsPDF, code: string, language: string, x: number, y: number, maxWidth: number): Promise<number> {
    try {
      // Try to use html2canvas if available
      const html2canvas = (window as any).html2canvas;
      if (html2canvas) {
        const codeHTML = this.createStyledCodeBlockHTML(code, language, maxWidth);
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = codeHTML;
        tempDiv.style.position = 'absolute';
        tempDiv.style.left = '-9999px';
        tempDiv.style.top = '0';
        tempDiv.style.width = `${maxWidth}mm`;
        tempDiv.style.maxWidth = `${maxWidth}mm`;
        tempDiv.style.visibility = 'hidden';
        document.body.appendChild(tempDiv);

        // Wait for fonts and styles to load
        await new Promise(resolve => setTimeout(resolve, 200));

        const canvas = await html2canvas(tempDiv, {
          scale: 2,
          backgroundColor: '#f5f6f7',
          useCORS: true,
          logging: false,
          allowTaint: true,
          width: tempDiv.offsetWidth || maxWidth * 3.779527559, // Convert mm to px
          height: tempDiv.scrollHeight || 100
        });

        const imgData = canvas.toDataURL('image/png');
        const imgWidth = maxWidth;
        // Calculate height dynamically based on actual content height
        const imgHeight = (canvas.height / canvas.width) * maxWidth;

        doc.addImage(imgData, 'PNG', x, y, imgWidth, imgHeight);
        document.body.removeChild(tempDiv);

        return imgHeight;
      }
    } catch (e) {
      // Fallback to basic rendering with colors
    }

    // Fallback: Use basic jsPDF rendering with styled background and colored syntax
    const processedCode = this.convertTabsToSpaces(code);
    
    // Detect language and apply syntax highlighting
    const detectedLang = this.detectLanguage(processedCode);
    const highlightedCode = this.applySyntaxHighlighting(processedCode, detectedLang);
    
    // Padding: 18px = ~5mm on each side
    const padding = 5; // mm on each side
    const totalPadding = padding * 2; // both sides
    
    // Available width for code text (box width minus padding on both sides)
    const availableWidth = maxWidth - totalPadding;
    
    // Line height and spacing constants
    const lineHeight = 4.2; // mm per line
    const labelHeight = 6; // language label height in mm (font-size 12px + spacing)
    const labelBottomSpacing = 3; // spacing between label and code
    const topPadding = padding; // top padding
    const bottomPadding = padding; // bottom padding
    
    const codeBoxX = x;
    const codeBoxY = y;

    // First, calculate the actual code height by rendering to a temporary position (off-page)
    // We'll use a helper function to calculate height without actually drawing
    const codeStartY = codeBoxY + topPadding + labelHeight + labelBottomSpacing;
    const actualCodeHeight = this.calculateCodeHeight(doc, highlightedCode, availableWidth, lineHeight);
    
    // Calculate the actual box height based on rendered content
    const codeBoxHeight = topPadding + labelHeight + labelBottomSpacing + actualCodeHeight + bottomPadding;
    
    // Draw the styled code box background FIRST (so it's behind the text)
    doc.setFillColor(245, 246, 247); // #f5f6f7
    doc.roundedRect(codeBoxX, codeBoxY, maxWidth, codeBoxHeight, 2.65, 2.65, 'F'); // 10px border-radius = 2.65mm
    
    // Draw border
    doc.setDrawColor(0, 0, 0, 10); // 1px translucent border
    doc.setLineWidth(0.35); // 1px = 0.35mm
    doc.roundedRect(codeBoxX, codeBoxY, maxWidth, codeBoxHeight, 2.65, 2.65, 'S');

    // Add language label (detected dynamically, not hardcoded)
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    doc.setTextColor(107, 114, 128); // #6b7280
    const labelY = codeBoxY + topPadding + 4; // Position label with top padding
    doc.text(detectedLang, codeBoxX + padding, labelY);

    // Now render the code text on top of the background
    this.renderColoredCodeToPDF(doc, highlightedCode, codeBoxX + padding, codeStartY, availableWidth, lineHeight);

    return codeBoxHeight;
  }
  // Coding Test Analysis Methods
  getCodingTestOverallStatus(): string {
    if (!this.parsedCodingFeedback || this.parsedCodingFeedback.length === 0) return 'N/A';
    const totalScore = this.getCodingTestTotalScore();
    const maxScore = this.getCodingTestMaxScore();
    const percentage = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
    return percentage >= 50 ? 'Passed' : 'Failed';
  }
  getCodingTestTotalScore(): number {
    if (!this.parsedCodingFeedback || this.parsedCodingFeedback.length === 0) return 0;
    return this.parsedCodingFeedback.reduce((sum: number, item: any) => sum + (item.score || 0), 0);
  }
  getCodingTestMaxScore(): number {
    if (!this.parsedCodingFeedback || this.parsedCodingFeedback.length === 0) return 0;
    return this.parsedCodingFeedback.reduce((sum: number, item: any) => sum + (item.totalScore || 0), 0);
  }
  getCodingTestPercentage(): number {
    const totalScore = this.getCodingTestTotalScore();
    const maxScore = this.getCodingTestMaxScore();
    return maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
  }
  getCodingTestTotalQuestions(): number {
    if (!this.parsedCodingFeedback || this.parsedCodingFeedback.length === 0) return 0;
    return this.parsedCodingFeedback.length;
  }
  getCodingTestQuestionsAttempted(): number {
    if (!this.parsedCodingFeedback || this.parsedCodingFeedback.length === 0) return 0;
    return this.parsedCodingFeedback.filter((item: any) => item.score !== undefined && item.score !== null).length;
  }
  getCodingTestQuestionsPassed(): number {
    if (!this.parsedCodingFeedback || this.parsedCodingFeedback.length === 0) return 0;
    return this.parsedCodingFeedback.filter((item: any) => {
      const score = item.score || 0;
      const totalScore = item.totalScore || 0;
      return totalScore > 0 && score === totalScore;
    }).length;
  }
  getCodingTestTotalTestCases(): number {
    if (!this.parsedCodingFeedback || this.parsedCodingFeedback.length === 0) return 0;
    return this.parsedCodingFeedback.reduce((sum: number, item: any) => {
      return sum + (item.testCases?.length || 0);
    }, 0);
  }
  getCodingTestPassedTestCases(): number {
    if (!this.parsedCodingFeedback || this.parsedCodingFeedback.length === 0) return 0;
    return this.parsedCodingFeedback.reduce((sum: number, item: any) => {
      const passed = (item.testCases || []).filter((tc: any) => tc.passed).length;
      return sum + passed;
    }, 0);
  }
  getCodingTestQuestionBreakdown(): any[] {
    if (!this.parsedCodingFeedback || this.parsedCodingFeedback.length === 0) return [];
    return this.parsedCodingFeedback.map((item: any, index: number) => {
      const testCases = item.testCases || [];
      const passedTestCases = testCases.filter((tc: any) => tc.passed).length;
      const totalTestCases = testCases.length;
      return {
        questionNumber: index + 1,
        title: item.title || `Question ${index + 1}`,
        score: item.score || 0,
        totalScore: item.totalScore || 0,
        passedTestCases: passedTestCases,
        totalTestCases: totalTestCases
      };
    });
  }
  getCodingTestQuestionScoreClass(score: number, totalScore: number): string {
    if (totalScore === 0) return '';
    const percentage = (score / totalScore) * 100;
    if (percentage < 50) return 'low-score';
    return '';
  }
  getAllCodingTestViolations(): any[] {
    if (this.codingTestViolationData?.botViolationTracking && Array.isArray(this.codingTestViolationData.botViolationTracking)) {
      return this.codingTestViolationData.botViolationTracking;
    }
    

    if (!this.parsedCodingFeedback || this.parsedCodingFeedback.length === 0) return [];
    const allViolations: any[] = [];
    this.parsedCodingFeedback.forEach((feedback: any) => {
      if (feedback.violations && Array.isArray(feedback.violations)) {
        allViolations.push(...feedback.violations);
      }
    });
    return allViolations;
  }
  aggregateCodingTestViolations(): any[] {
    if (this.codingTestViolationData?.botViolationTracking && Array.isArray(this.codingTestViolationData.botViolationTracking)) {
      return this.codingTestViolationData.botViolationTracking;
    }
    const allViolations = this.getAllCodingTestViolations();
    if (allViolations.length === 0) return [];
    const violationMap = new Map<string, { count: number; violationType: string; trackingSystem: string }>();
    allViolations.forEach((violation: any) => {
      const violationType = violation.violationType || violation.type;
      const key = violationType;
      if (violationMap.has(key)) {
        violationMap.get(key)!.count++;
      } else {
        violationMap.set(key, {
          count: 1,
          violationType: violationType,
          trackingSystem: violation.trackingSystem || 'eye'
        });
      }
    });
    const thresholds: { [ key: string ]: number } = {
      'NO_FACE': 5,
      'MultipleFaces': 3,
      'LookingUp': 10,
      'LookingDown': 10,
      'LookingLeft': 10,
      'LookingRight': 10,
      'VOICE_DETECTED': 3,
      'MultipleVoiceDetected': 2,
      'CopyingAttempt': 2,
      'ScreenshotAttempt': 2,
      'TabSwitching': 5,
      'ForbiddenKey': 3
    };
    const violationTypeMap: { [ key: string ]: string } = {
      'NO_FACE': 'NoFace',
      'MultipleFaces': 'MultipleFaces',
      'LookingUp': 'LookingUp',
      'LookingDown': 'LookingDown',
      'LookingLeft': 'LookingLeft',
      'LookingRight': 'LookingRight',
      'VOICE_DETECTED': 'VoiceDetected',
      'MultipleVoiceDetected': 'MultipleVoiceDetected',
      'CopyingAttempt': 'CopyingAttempt',
      'ScreenshotAttempt': 'ScreenshotAttempt',
      'TabSwitching': 'TabSwitching',
      'ForbiddenKey': 'ForbiddenKey'
    };
    return Array.from(violationMap.entries()).map(([ key, data ]) => ({
      violation: violationTypeMap[ key ] || key,
      value: data.count,
      threshold: thresholds[ key ] || 5,
      trackingSystem: data.trackingSystem
    }));
  }
  hasCodingTestViolations(): boolean {
    // Primary: Check botViolationTracking from API
    if (this.codingTestViolationData?.botViolationTracking && Array.isArray(this.codingTestViolationData.botViolationTracking)) {
      return this.codingTestViolationData.botViolationTracking.length > 0;
    }
    
    // Fallback: Check saved violations
    const violations = this.getAllCodingTestViolations();
    return violations.length > 0;
  }
  getCodingTestFacialViolations(): any[] {
    const aggregated = this.aggregateCodingTestViolations();
    return aggregated.filter((v: any) =>
      [ 'NoFace', 'MultipleFaces', 'LookingUp', 'LookingDown', 'LookingLeft', 'LookingRight' ].includes(v.violation)
    );
  }
  getCodingTestKeyboardViolations(): any[] {
    const aggregated = this.aggregateCodingTestViolations();
    return aggregated.filter((v: any) =>
      [ 'CopyingAttempt', 'ScreenshotAttempt', 'TabSwitching', 'ForbiddenKey' ].includes(v.violation)
    );
  }
  getCodingTestVoiceViolations(): any[] {
    const aggregated = this.aggregateCodingTestViolations();
    return aggregated.filter((v: any) =>
      [ 'VoiceDetected', 'MultipleVoiceDetected' ].includes(v.violation)
    );
  }
  getCodingTestViolationResult(): string {
    // Primary: Use botViolationResult from API
    if (this.codingTestViolationData?.botViolationResult) {
      return this.codingTestViolationData.botViolationResult;
    }
    
    // Fallback: Calculate from violations
    const violations = this.getAllCodingTestViolations();
    if (violations.length === 0) return 'Passed';
    const aggregated = this.aggregateCodingTestViolations();
    const hasFailed = aggregated.some((v: any) => v.value >= v.threshold);
    return hasFailed ? 'Failed' : 'Passed';
  }
  navigateToCodingInterview(roundIndex: number): void {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (!roundData?.interviewDetails?.interviewScheduleID) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'No interview schedule ID found for this round',
        life: 3000
      });
      return;
    }
    const token = this.generateCodingTestToken(roundData);
    const codingInterviewUrl = `https://dev.hiperbrains.com/coding-interview?token=${token}`;
    window.location.href = codingInterviewUrl;
  }
  private generateCodingTestToken(roundData: any): string {
    const interviewScheduleID = roundData?.interviewDetails?.interviewScheduleID || '';
    const candidateEmail = this.candidateDetails?.email || '';
    const jobPostID = this.jobDetails?.jobPostID || '';
    const companyID = this.companyID || '';
    const currentRound = roundData?.interviewDetails?.currentRound || '';
    const interviewType = 'CODINGINTERVIEW';
    const currentDate = new Date().toLocaleString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
    const tokenString = `${interviewScheduleID}|${candidateEmail}|${jobPostID}|${companyID}|${currentRound}|${interviewScheduleID}|${interviewType}|${currentDate}`;
    return btoa(tokenString);
  }
  openCodingTestDialog(): void {
    const queryParams = {
      interviewScheduleID: this.interviewRoundDetails?.interviewDetails?.interviewScheduleID || this.interviewId,
      candidateId: this.candidateDetails?.userID || this.candidateID,
      candidateID: this.candidateDetails?.userID || this.candidateID,
      jobPostID: this.jobDetails?.jobPostID,
      round: this.selectedStep + 1,
      difficulty: this.difficulty || 'Medium',
      language: this.programmingLanguage || 'javascript'
    };
    this.router.navigate([ '/coding-interview' ], { queryParams });
  }
  viewCodingTestResults(roundIndex: number): void {
    const codingFeedback = this.allInterviewRoundDetails[ roundIndex ]?.codingFeedback;
    if (!codingFeedback || codingFeedback.length === 0) {
      this.toastService.add({
        summary: 'Information',
        severity: 'info',
        detail: 'No coding test results available.'
      });
      return;
    }
    this.parsedCodingFeedback = codingFeedback
      .map((entry: any) => {
        if (typeof entry === 'string') {
          try {
            return JSON.parse(entry);
          } catch {
            return null;
          }
        }
        return entry;
      })
      .filter((entry: any) => entry);
    if (!this.parsedCodingFeedback.length) {
      this.toastService.add({
        summary: 'Error',
        severity: 'error',
        detail: 'Failed to parse coding test results.'
      });
      return;
    }
    this.currentTestIndex = 0;
    this.CodingTestPopup = true;
    this.loadCodingTestViolationData(roundIndex);
  }

  viewCodingTestReport(roundIndex: number): void {
    const codingFeedback = this.allInterviewRoundDetails[roundIndex]?.codingFeedback;
    if (!codingFeedback || codingFeedback.length === 0) {
      this.toastService.add({
        summary: 'Information',
        severity: 'info',
        detail: 'No coding test results available.'
      });
      return;
    }
    this.currentReportRoundIndex = roundIndex;
    this.parsedCodingFeedbackForReport = codingFeedback
      .map((entry: any) => {
        if (typeof entry === 'string') {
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
        }
        return entry;
      })
      .filter((entry: any) => entry);
    if (!this.parsedCodingFeedbackForReport.length) {
      this.toastService.add({
        summary: 'Error',
        severity: 'error',
        detail: 'Failed to parse coding test results.'
      });
      return;
    }
    this.CodingTestReportPopup = true;
  }
  loadCodingTestViolationData(roundIndex: number): void {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    const interviewScheduleID = roundData?.interviewDetails?.interviewScheduleID;
    if (!interviewScheduleID) {
      this.codingTestViolationData = {};
      return;
    }
    this.companyService.getbotinterviewdetails(interviewScheduleID).subscribe({
      next: (res: any) => {
        this.codingTestViolationData = res.data || {};
      },
      error: (err: Error) => {
        this.codingTestViolationData = {};
      }
    });
  }
  handleCodingTestResult(result: any): void {
    console.log('Coding test result received:', result);
    const enrichedResult = {
      ...result,
      interviewScheduleID: this.interviewRoundDetails?.interviewDetails?.interviewScheduleID,
      candidateID: this.candidateID,
      jobPostID: this.jobDetails?.jobPostID,
      roundNumber: this.selectedStep + 1
    };
    this.companyService.saveCodingQuestionResult(enrichedResult).subscribe({
      next: (response) => {
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Coding test result saved successfully'
        });
      },
      error: (error) => {
        console.error('Error saving coding test result:', error);
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to save coding test result. Please try again.'
        });
      }
    });
  }
  toggleRoundDetails(roundIndex: number): void {
    if (this.hasOnlyOneRound() && this.expandedRounds[ roundIndex ]) {
      return;
    }
    if (this.expandedRounds[ roundIndex ]) {
      this.expandedRounds[ roundIndex ] = false;
    } else {
      this.expandedRounds[ roundIndex ] = true;
    }
    if (this.expandedRounds[ roundIndex ]) {
      this.autoExpandedRounds[ roundIndex ] = false;
    }
    this.updateTimelineLineHeight();
  }
  hasOnlyOneRound(): boolean {
    return this.allInterviewRoundDetails && this.allInterviewRoundDetails.length === 1;
  }
  autoExpandSingleRound(): void {
    if (this.hasOnlyOneRound()) {
      this.expandedRounds[ 0 ] = true;
      this.autoExpandedRounds[ 0 ] = true;
      setTimeout(() => {
        this.updateTimelineLineHeight();
      }, 100);
    }
  }
  isRoundExpanded(roundIndex: number): boolean {
    return this.expandedRounds[ roundIndex ] === true;
  }
  resetExpandedState(): void {
    this.expandedRounds = {};
    this.autoExpandedRounds = {};
  }
  handleRoundsDataUpdate(): void {
    this.resetExpandedState();
    this.autoExpandSingleRound();
  }
  autoExpandCurrentInterviewRound(): void {
    if (this.selectedStep >= 0 && this.selectedStep < this.allInterviewRoundDetails.length) {
      this.expandedRounds[ this.selectedStep ] = true;
      this.autoExpandedRounds[ this.selectedStep ] = true;
      setTimeout(() => {
        this.updateTimelineLineHeight();
      }, 100);
    }
  }
  isRoundAutoExpanded(roundIndex: number): boolean {
    return this.autoExpandedRounds[ roundIndex ] === true;
  }
  ensureTimelineUpdate(): void {
    setTimeout(() => {
      this.updateTimelineLineHeight();
    }, 50);
  }
  expandRound(roundIndex: number): void {
    if (roundIndex >= 0 && roundIndex < this.allInterviewRoundDetails.length) {
      this.expandedRounds[ roundIndex ] = true;
      this.ensureTimelineUpdate();
    }
  }
  onRoundsDataLoaded(): void {
    this.handleRoundsDataUpdate();
  }
  getTotalRounds(): number {
    return this.allInterviewRoundDetails ? this.allInterviewRoundDetails.length : 0;
  }
  getRoundDate(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.interviewDetails?.inteviewDate) {
      const date = new Date(roundData.interviewDetails.inteviewDate);
      return date.toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    }
    return null;
  }
  getRoundStatus(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.interviewDetails?.status) {
      return roundData.interviewDetails.status;
    }
    if (roundData?.manualShortListDetail?.shortListedByName && !roundData?.interviewDetails?.status) {
      return 'Pending';
    }
    return null;
  }
  getRoundInterviewType(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.interviewDetails?.interviewType) {
      const interviewTypeName = this.getInterviewTypeName(roundData.interviewDetails.interviewType);
      return interviewTypeName;
    }
    return null;
  }
  isBotInterview(roundIndex: number): boolean {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.interviewDetails?.interviewType) {
      const interviewTypeName = this.getInterviewTypeName(roundData.interviewDetails.interviewType);
      const isBot = interviewTypeName.toLowerCase().includes('bot');
      return isBot;
    }
    return false;
  }
  isCodingTestInterview(roundIndex: number): boolean {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.interviewDetails?.interviewType) {
      const interviewTypeId = roundData.interviewDetails.interviewType;
      if (interviewTypeId === 4) {
        return true;
      }
      const interviewTypeName = this.getInterviewTypeName(interviewTypeId);
      return interviewTypeName.toLowerCase().includes('coding');
    }
    return false;
  }
  isInterviewCompleted(roundIndex: number): boolean {
    const status = this.getRoundStatus(roundIndex);
    const completedStatuses = [
      'InterviewCompleted',
      'FeedbackPending',
      'Selected',
      'Rejected',
      'OnHold',
      'DecisionPending',
      'FinalReview',
      'ActionNeeded',
      'Shortlisted'
    ];
    return status ? completedStatuses.includes(status) : false;
  }
  shouldShowInterviewerJobseekerFeedback(roundIndex: number): boolean {
    const status = this.getRoundStatus(roundIndex);
    const completedStatuses = [
      'InterviewCompleted',
      'FeedbackPending',
      'Selected',
      'Rejected',
      'OnHold',
      'DecisionPending',
      'FinalReview',
      'ActionNeeded',
      'Shortlisted'
    ];
    return status ? completedStatuses.includes(status) : false;
  }
  getRoundStartTime(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.interviewDetails?.startTime && roundData?.interviewDetails?.inteviewDate) {
      const localDateTime = this.convertToLocalDateTime(
        roundData.interviewDetails.inteviewDate,
        roundData.interviewDetails.startTime,
        roundData.interviewDetails.endTime || roundData.interviewDetails.startTime
      );
      return localDateTime.localStartTimeStr;
    }
    return null;
  }
  getRoundEndTime(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.interviewDetails?.endTime && roundData?.interviewDetails?.inteviewDate) {
      const localDateTime = this.convertToLocalDateTime(
        roundData.interviewDetails.inteviewDate,
        roundData.interviewDetails.startTime || roundData.interviewDetails.endTime,
        roundData.interviewDetails.endTime
      );
      return localDateTime.localEndTimeStr;
    }
    return null;
  }
  getRoundActualStartTime(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.interviewDetails?.actualStartTime) {
      try {
        const date = new Date(roundData.interviewDetails.actualStartTime);
        if (isNaN(date.getTime())) {
          return null;
        }
        const hours = date.getHours().toString().padStart(2, '0');
        const minutes = date.getMinutes().toString().padStart(2, '0');
        return `${hours}:${minutes}`;
      } catch (error) {
        return null;
      }
    }
    return null;
  }
  getRoundActualEndTime(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.interviewDetails?.actualEndTime) {
      try {
        const date = new Date(roundData.interviewDetails.actualEndTime);
        if (isNaN(date.getTime())) {
          return null;
        }
        const hours = date.getHours().toString().padStart(2, '0');
        const minutes = date.getMinutes().toString().padStart(2, '0');
        return `${hours}:${minutes}`;
      } catch (error) {
        return null;
      }
    }
    return null;
  }
  isVirtualInterview(roundIndex: number): boolean {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    return roundData?.interviewDetails?.interviewType === 2;
  }
  getRoundInterviewID(roundIndex: number): number | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.interviewDetails?.interviewScheduleID) {
      return roundData.interviewDetails.interviewScheduleID;
    }
    return null;
  }
  hasVideo(roundIndex: number): boolean {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    return roundData?.interviewDetails?.interviewScheduleID ? true : false;
  }
  hasActualVideo(roundIndex: number): boolean {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    return roundData?.interviewDetails?.interviewScheduleID &&
      this.roundsWithVideos.has(roundData.interviewDetails.interviewScheduleID);
  }
  shouldShowVideoThumbnail(roundIndex: number): boolean {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    return roundData?.interviewDetails?.interviewScheduleID &&
      !this.roundsWithoutVideos.has(roundData.interviewDetails.interviewScheduleID);
  }
  async checkVideoAvailabilityForAllRounds(): Promise<void> {
    if (!this.allInterviewRoundDetails || this.allInterviewRoundDetails.length === 0) {
      return;
    }
    const roundsToCheck = this.allInterviewRoundDetails.filter(round =>
      round?.interviewDetails?.interviewScheduleID
    );
    for (const round of roundsToCheck) {
      const interviewScheduleID = round.interviewDetails.interviewScheduleID;
      if (interviewScheduleID) {
        await this.checkVideoAvailabilityForRound(interviewScheduleID);
      }
    }
  }
  async checkVideoAvailabilityForRound(interviewScheduleID: number): Promise<void> {
    try {
      const response = await firstValueFrom(this.companyService.getinterviewrecordingslink(interviewScheduleID));
      if (response && response.success && response.data) {
        try {
          const decryptedLinks: string[] = this.decrypt(response.data);
          if (Array.isArray(decryptedLinks) && decryptedLinks.length > 0) {
            this.roundsWithVideos.add(interviewScheduleID);
          } else {
            this.roundsWithoutVideos.add(interviewScheduleID);
          }
        } catch (e) {
          this.roundsWithoutVideos.add(interviewScheduleID);
        }
      } else {
        this.roundsWithoutVideos.add(interviewScheduleID);
      }
    } catch (error) {
      this.roundsWithoutVideos.add(interviewScheduleID);
    }
  }
  viewVideo(roundIndex: number): void {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.interviewDetails?.interviewScheduleID) {
      this.onClickInterviewVideo(roundData.interviewDetails.interviewScheduleID);
    } else {
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'No interview schedule ID found for this round',
        life: 3000
      });
    }
  }
  getRoundResult(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    const shortlistDetail = roundData?.manualShortListDetail || roundData?.manualShortlistDetail || roundData?.shortlistDetail;
    if (shortlistDetail?.reason && shortlistDetail.reason.trim() !== '') {
      return shortlistDetail.reason;
    }
    return null;
  }
  getRoundShortlistedBy(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.manualShortListDetail?.shortListedByName) {
      return roundData.manualShortListDetail.shortListedByName;
    }
    return null;
  }
  getRoundShortlistDateTime(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    const shortlistDetail = roundData?.manualShortListDetail || roundData?.manualShortlistDetail || roundData?.shortlistDetail;
    if (shortlistDetail?.shortListedDate) {
      try {
        const shortlistDate = new Date(shortlistDetail.shortListedDate);
        const day = shortlistDate.getDate().toString().padStart(2, '0');
        const month = shortlistDate.toLocaleDateString('en-US', { month: 'long' });
        const year = shortlistDate.getFullYear();
        const hours = shortlistDate.getHours();
        const minutes = shortlistDate.getMinutes();
        const seconds = shortlistDate.getSeconds();
        const timeStr = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        return `${day} ${month}, ${year}, ${timeStr}`;
      } catch (error) {
        console.error('Error formatting shortlist date:', error);
        return null;
      }
    }
    return null;
  }
  getRoundShortlistReason(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (!roundData) return null;
    const shortlistDetail = roundData?.manualShortListDetail || roundData?.manualShortlistDetail || roundData?.shortlistDetail;
    if (roundData.wasAutoNotShortlisted && roundData.wasManuallyShortlisted) {
      return `Candidate was initially not shortlisted automatically due to "${roundData.reasonForNotShortlisting || 'N/A'}", but later manually shortlisted by ${roundData.manualShortlistedBy || shortlistDetail?.shortListedByName || 'N/A'}.`;
    }
    if (!roundData.wasAutoShortlisted && roundData.wasManuallyShortlisted && roundData.previousStatus === 'Applied') {
      return `Candidate was directly shortlisted manually by ${roundData.manualShortlistedBy || shortlistDetail?.shortListedByName || 'N/A'} before auto shortlisting process.`;
    }
    if (roundData.reasonForShortlisting) {
      return roundData.reasonForShortlisting;
    }
    if (roundData.reasonForNotShortlisting) {
      return `Not shortlisted because "${roundData.reasonForNotShortlisting}"`;
    }
    if (shortlistDetail?.reason && shortlistDetail.reason.trim() !== '') {
      return shortlistDetail.reason;
    }
    return null;
  }
  hasShortlistingDetails(roundIndex: number): boolean {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    const shortlistDetail = roundData?.manualShortListDetail || roundData?.manualShortlistDetail || roundData?.shortlistDetail;
    return !!(shortlistDetail?.shortListedByName || shortlistDetail?.shortListedDate);
  }
  shouldShowReason(roundIndex: number): boolean {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    const shortlistDetail = roundData?.manualShortListDetail || roundData?.manualShortlistDetail || roundData?.shortlistDetail;
    return !!(shortlistDetail?.reason && shortlistDetail.reason.trim() !== '');
  }
  isSpecialRound(roundIndex: number): boolean {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    return !!(roundData?.isSpecialRound);
  }
  getSpecialRoundReason(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.isSpecialRound && roundData?.specialRoundReason) {
      return roundData.specialRoundReason;
    }
    return null;
  }
  getSpecialRoundReasonFromDetail(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.isSpecialRound && roundData?.specialRoundDetail?.reason) {
      return roundData.specialRoundDetail.reason;
    }
    return null;
  }
  getSpecialRoundScheduledByName(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.isSpecialRound && roundData?.specialRoundDetail?.sheduledByName) {
      return roundData.specialRoundDetail.sheduledByName;
    }
    return null;
  }
  hasSpecialRoundDetails(roundIndex: number): boolean {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    return !!(roundData?.isSpecialRound && roundData?.specialRoundDetail);
  }
  getRoundInterviewerDetails(roundIndex: number): any[] | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.interviewerDetails) {
      return roundData.interviewerDetails;
    }
    return null;
  }
  getRoundInterviewerRate(roundIndex: number): number | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.interviewerDetails?.[ 0 ]?.rate) {
      return roundData.interviewerDetails[ 0 ].rate;
    }
    return 0;
  }
  getRoundInterviewerEmail(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.interviewerDetails?.[ 0 ]?.email) {
      return roundData.interviewerDetails[ 0 ].email;
    }
    return 'N/A';
  }
  getRoundInterviewerLocation(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.interviewerDetails?.[ 0 ]?.cityID) {
      return 'N/A';
    }
    return 'N/A';
  }
  getRoundInterviewerID(roundIndex: number): number | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.interviewerDetails?.[ 0 ]?.userID) {
      return roundData.interviewerDetails[ 0 ].userID;
    }
    return null;
  }
  getRoundInterviewerName(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.interviewerDetails?.[ 0 ]?.name) {
      return roundData.interviewerDetails[ 0 ].name;
    }
    return 'N/A';
  }
  getCandidateSkills(): string[] {
    if (this.candidateDetails?.skills) {
      return this.candidateDetails.skills.split(',').map(skill => skill.trim());
    }
    return [];
  }
  getCandidateSkillExperience(skillName: string): number | null {
    if (skillName && this.candidateDetails?.experience) {
      return this.candidateDetails.experience;
    }
    return null;
  }
  applyMonthsToYearAndMonths(months: any): string {
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    const decimal = +(years + remainingMonths / 12).toFixed(1);
    return `${decimal} yrs`;
  }
  getBlueLineStopPosition(): string {
    const totalRounds = this.items?.length || 0;
    const currentRound = this.selectedStep || 0;
    if (totalRounds === 0) {
      return '36px';
    }
    const baseHeight = 36;
    const entryHeight = 120;
    const lastRoundDotPosition = baseHeight + (totalRounds * entryHeight);
    return `${lastRoundDotPosition}px`;
  }
  updateTimelineLineHeight(): void {
    if (this.timelineIntegrated && this.timelineIntegrated.nativeElement) {
      const blueLineHeight = this.getBlueLineStopPosition();
      this.timelineIntegrated.nativeElement.style.setProperty('--blue-line-height', blueLineHeight);
    }
  }
  getJobSkills(): any[] {
    if (!this.jobDetails?.jobPostSkills?.length) {
      return [];
    }
    return this.jobDetails.jobPostSkills.map((skill: any) => {
      const skillName = skill.skill?.skillName && skill.skill.skillName.trim() !== ''
        ? skill.skill.skillName
        : skill.skillName && skill.skillName.trim() !== ''
        ? skill.skillName
        : `Skill ${skill.skillID}`;
      return {
        skillID: skill.skillID,
        skillName: skillName,
        yearsOfExperience: skill.yearsOfExperience
      };
    });
  }
  getSkillName(skillID: number): string {
    const skill = this.masterData?.skills?.find((s: any) => s.skillID === skillID);
    return skill?.skillName || `Skill ${skillID}`;
  }
  getRoundFeedback(roundIndex: number): any[] | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.feedback) {
      return roundData.feedback;
    }
    return null;
  }
  getRoundCandidateFeedback(roundIndex: number): any | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.interviewFeedback) {
      return roundData.interviewFeedback;
    }
    return null;
  }
  isDummyPhoto(photoUrl: string | null | undefined): boolean {
    return !photoUrl || photoUrl.includes('dummy') || photoUrl.includes('default');
  }
  onImageError(event: any): void {
    this.profileImageError = true;
  }
  getAvatarColor(candidate: any): string {
    const colors = [ '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8' ];
    if (candidate && candidate.userID) {
      return colors[ candidate.userID % colors.length ];
    }
    return colors[ 0 ];
  }
  getInitials(name: string | null | undefined): string {
    if (!name) return '?';
    return name.split(' ').map(n => n.charAt(0)).join('').toUpperCase().substring(0, 2);
  }
  viewJobPost(): void {
    if (this.jobDetails?.jobPostID) {
      this.toastService.add({
        severity: 'success',
        summary: 'Success',
        detail: 'Redirecting to job post...',
        life: 2000
      });
      this.router.navigateByUrl(`company/jobs/view-jobs/${this.jobDetails.jobPostID}`);
    } else {
      console.error('Job Post ID not available for navigation');
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Job Post ID not available',
        life: 3000
      });
    }
  }
  viewMoreDescription(): void {
    this.isDescriptionExpanded = !this.isDescriptionExpanded;
    setTimeout(() => {
      if (this.isDescriptionExpanded) {
        if (this.jobDescriptionText?.nativeElement) {
          this.jobDescriptionText.nativeElement.style.maxHeight = 'none';
        }
      } else {
        this.calculateDynamicHeight();
      }
    }, 50);
  }
  getDescriptionExpanded(): boolean {
    return this.isDescriptionExpanded;
  }
  getTruncatedDescription(): string {
    if (!this.jobDetails?.description) return '';
    const description = this.jobDetails.description;
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = description;
    const textContent = tempDiv.textContent || tempDiv.innerText || '';
    let cleanedText = textContent
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/([a-zA-Z])(\d)/g, '$1 $2')
      .replace(/(\d)([a-zA-Z])/g, '$1 $2')
      .replace(/\s+/g, ' ')
      .trim();
    const words = cleanedText.split(/\s+/).filter((word: string) => word.length > 0);
    if (words.length <= 32) {
      return description;
    }
    const truncatedWords = words.slice(0, 32);
    let truncatedText = truncatedWords.join(' ');
    const lastSentenceEnd = Math.max(
      truncatedText.lastIndexOf('.'),
      truncatedText.lastIndexOf('!'),
      truncatedText.lastIndexOf('?')
    );
    if (lastSentenceEnd > truncatedText.length * 0.7) {
      truncatedText = truncatedText.substring(0, lastSentenceEnd + 1);
    }
    return truncatedText;
  }
  calculateDynamicHeight(): void {
    if (!this.jobDescriptionText?.nativeElement || !this.jobDetails?.description) return;
    const element = this.jobDescriptionText.nativeElement;
    const description = this.jobDetails.description;
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = description;
    const textContent = tempDiv.textContent || tempDiv.innerText || '';
    let cleanedText = textContent
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/([a-zA-Z])(\d)/g, '$1 $2')
      .replace(/(\d)([a-zA-Z])/g, '$1 $2')
      .replace(/\s+/g, ' ')
      .trim();
    const words = cleanedText.split(/\s+/).filter((word: string) => word.length > 0);
    if (words.length <= 32) {
      element.style.maxHeight = 'none';
      return;
    }
    const truncatedContent = this.getTruncatedDescription();
    const tempElement = document.createElement('div');
    const computedStyle = window.getComputedStyle(element);
    const styleProps = [
      'font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing',
      'word-spacing', 'text-align', 'text-indent', 'padding', 'margin',
      'border', 'box-sizing', 'width', 'color', 'background'
    ];
    styleProps.forEach(prop => {
      tempElement.style.setProperty(prop, computedStyle.getPropertyValue(prop));
    });
    tempElement.style.position = 'absolute';
    tempElement.style.visibility = 'hidden';
    tempElement.style.height = 'auto';
    tempElement.style.maxHeight = 'none';
    tempElement.style.overflow = 'visible';
    tempElement.style.top = '-9999px';
    tempElement.style.left = '-9999px';
    tempElement.style.width = computedStyle.width;
    tempElement.innerHTML = truncatedContent;
    document.body.appendChild(tempElement);
    const truncatedHeight = tempElement.offsetHeight;
    document.body.removeChild(tempElement);
    element.style.maxHeight = `${truncatedHeight}px`;
  }
  isDescriptionLong(descriptionElement: HTMLElement): boolean {
    if (!descriptionElement || !this.jobDetails?.description) return false;
    const description = this.jobDetails.description;
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = description;
    const textContent = tempDiv.textContent || tempDiv.innerText || '';
    let cleanedText = textContent
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/([a-zA-Z])(\d)/g, '$1 $2')
      .replace(/(\d)([a-zA-Z])/g, '$1 $2')
      .replace(/\s+/g, ' ')
      .trim();
    const words = cleanedText.split(/\s+/).filter((word: string) => word.length > 0);
    return words.length > 32;
  }
  shouldShowViewMore(): boolean {
    if (!this.jobDescriptionText?.nativeElement || !this.jobDetails?.description) return false;
    const shouldShow = this.isDescriptionLong(this.jobDescriptionText.nativeElement);
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = this.jobDetails.description;
    const textContent = tempDiv.textContent || tempDiv.innerText || '';
    let cleanedText = textContent
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/([a-zA-Z])(\d)/g, '$1 $2')
      .replace(/(\d)([a-zA-Z])/g, '$1 $2')
      .replace(/\s+/g, ' ')
      .trim();
    const words = cleanedText.split(/\s+/).filter((word: string) => word.length > 0);
    return shouldShow;
  }
  viewFullProfile(): void {
    if (this.candidateDetails?.userID) {
      this.router.navigateByUrl(`company/job-seeker-profile-tab/${this.candidateDetails.userID}?activeTab=0`);
    }
  }
  redirectToInterviewer(interviewer: any): void {
    if (interviewer && interviewer.userID) {
      this.router.navigateByUrl(`company/interviewer-profile/${interviewer.userID}`);
    }
  }
  closeVideoPopup(): void {
    this.videoPopup = false;
    this.showVideoSelection = false;
  }
  toggleVideoSelection(): void {
    this.showVideoSelection = !this.showVideoSelection;
  }
  onPlay(): void {
    this.isVideoPaused = false;
  }
  onPause(): void {
    this.isVideoPaused = true;
  }
  onVideoError(event: any): void {
    console.error('Video error:', event);
  }
  togglePlayPause(): void {
    if (this.interviewVideo && this.interviewVideo.nativeElement) {
      if (this.isVideoPaused) {
        this.interviewVideo.nativeElement.play();
      } else {
        this.interviewVideo.nativeElement.pause();
      }
    }
  }
  skipForward(): void {
    if (this.interviewVideo && this.interviewVideo.nativeElement) {
      this.interviewVideo.nativeElement.currentTime += 10;
    }
  }
  skipBackward(): void {
    if (this.interviewVideo && this.interviewVideo.nativeElement) {
      this.interviewVideo.nativeElement.currentTime -= 10;
    }
  }
  getVideoFormat(videoUrl: string): string {
    if (videoUrl.includes('x-amz-') || videoUrl.includes('aws') || videoUrl.includes('s3')) {
      if (videoUrl.includes('mkv')) {
        return 'MKV';
      }
      if (videoUrl.includes('mp4')) {
        return 'MP4';
      }
      if (videoUrl.includes('webm')) {
        return 'WebM';
      }
      return 'MP4';
    }
    const extension = videoUrl.split('.').pop()?.toLowerCase();
    if (extension) {
      return extension.toUpperCase();
    }
    return 'MP4';
  }
  getVideoName(videoUrl: string): string {
    if (videoUrl.includes('x-amz-') || videoUrl.includes('aws') || videoUrl.includes('s3')) {
      return 'Session';
    }
    const urlParts = videoUrl.split('/');
    const filename = urlParts[ urlParts.length - 1 ];
    if (filename && filename.includes('.')) {
      const nameWithoutExtension = filename.split('.')[ 0 ];
      return nameWithoutExtension.replace(/[^a-zA-Z0-9\s]/g, '').trim() || 'Session';
    }
    return 'Session';
  }
  getVideoDuration(videoUrl: string): string {
    return '00:30';
  }
  getProgressPercentage(): number {
    if (this.interviewVideo && this.interviewVideo.nativeElement) {
      const video = this.interviewVideo.nativeElement;
      return (video.currentTime / video.duration) * 100;
    }
    return 0;
  }
  getStatusClass(status: string): string {
    switch (status?.toLowerCase()) {
      case 'shortlisted':
        return 'status-shortlisted';
      case 'no show':
      case 'noshow':
        return 'status-noshow';
      case 'pending':
        return 'status-pending';
      case 'inprogress':
        return 'status-pending';
      case 'rejected':
      case 'reject':
        return 'status-rejected';
      case 'selected':
      case 'success':
      case 'interviewcompleted':
        return 'status-selected';
      case 'completed':
        return 'status-completed';
      case 'onhold':
      case 'on hold':
        return 'status-onhold';
      case 'rescheduled':
        return 'status-rescheduled';
      case 'interviewscheduled':
        return 'status-interviewscheduled';
      case 'applied':
        return 'status-applied';
      case 'emailsent':
        return 'status-emailsent';
      case 'feedbackpending':
        return 'status-feedbackpending';
      case 'specialinterviewscheduled':
        return 'status-specialinterviewscheduled';
      case 'notshortlisted':
        return 'status-notshortlisted';
      case 'cancelledbycompany':
      case 'cancelled by company':
        return 'status-cancelledbycompany';
      case 'cancelledbycandidate':
      case 'cancelled by candidate':
        return 'status-cancelledbycandidate';
      case 'cancelledbyinterviewer':
      case 'cancelled by interviewer':
        return 'status-cancelledbyinterviewer';
      case 'decisionpending':
      case 'final review':
        return 'status-finalreview';
      case 'actionneeded':
      case 'action needed':
        return 'status-actionneeded';
      default:
        return 'status-pending';
    }
  }
  isNotShortlistedRound(index: number): boolean {
    const round = this.allInterviewRoundDetails?.[ index ];
    return round?.interviewDetails?.status?.toLowerCase() === 'notshortlisted' ||
      round?.interviewDetails?.status?.toLowerCase() === 'appnotshortlisted';
  }
  getNotShortlistedReason(index: number): string {
    const round = this.allInterviewRoundDetails?.[ index ];
    const reason = round?.reasonForNotShortlisting ||
      round?.manualShortListDetail?.reason ||
      round?.shortlistDetail?.reason ||
      round?.interviewDetails?.reason;
    if (reason && reason.trim() !== '') {
      return reason;
    }
    return 'The candidate\'s profile did not meet the required criteria.';
  }
  getRoundLabel(i: number): string {
    const round = this.allInterviewRoundDetails?.[ i ];
    if (!round) return this.items[ i ]?.label || `Round ${i + 1}`;
    const title = round.interviewDetails?.title || this.items[ i ]?.label || `Round ${i + 1}`;
    if (round.isSpecialRound) {
      const specialRoundNumber = round.specialRound || (i + 1);
      return `Special Round ${specialRoundNumber}`;
    }
    if (title.includes('Round')) {
      const roundNumber = i + 1;
      return `Round ${roundNumber}`;
    }
    return title;
  }
  getDotClass(roundLabel: string, roundIndex: number): string {
    if (this.isNotShortlistedRound(roundIndex)) {
      return 'dot-not-shortlisted';
    }
    if (roundIndex === this.selectedStep) {
      return 'dot-current';
    } else if (roundIndex < this.selectedStep) {
      return 'dot-completed';
    } else {
      return 'dot-upcoming';
    }
  }
  viewInterviewerFeedback(roundIndex: number): void {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.interviewDetails?.interviewScheduleID) {
      const interviewScheduleID = roundData.interviewDetails.interviewScheduleID;
      if (roundData?.feedback && roundData.feedback.length > 0) {
        const interviewerFeedbacks = roundData.feedback.filter((f: any) => f.interviewerID);
        if (interviewerFeedbacks.length > 1) {
          const multipleInterviewersData = interviewerFeedbacks.map((feedback: any, index: number) => {
            const interviewerDetails = roundData.interviewerDetails?.find((int: any) => int.userID === feedback.interviewerID) || roundData.interviewerDetails?.[ index ] || {};
            const prioritizedFeedback = feedback.personalityFeedback && feedback.personalityFeedback.trim() !== ''
              ? feedback.personalityFeedback
              : feedback.backgroundExperience || '';
            const prioritizedFitAssessment = feedback.overallopinion && feedback.overallopinion.trim() !== ''
              ? this.mapOverallOpinionToFitAssessment(feedback.overallopinion)
              : feedback.fitAssessment || 'NoShow';
            return {
              ...feedback,
              backgroundExperience: prioritizedFeedback,
              fitAssessment: prioritizedFitAssessment,
              jobseekerName: this.candidateDetails?.name || 'N/A',
              date: roundData.interviewDetails?.inteviewDate || new Date(),
              interviewerName: interviewerDetails?.name || `Interviewer ${index + 1}`,
              interviewScheduleID: interviewScheduleID,
              round: roundData.interviewDetails?.currentRound || roundIndex + 1,
              candidateID: this.candidateDetails?.userID || null,
              interviewerID: feedback.interviewerID || interviewerDetails?.userID || null,
              isSpecialRound: roundData.isSpecialRound || false
            };
          });
          const feedbackData = {
            multipleInterviewers: multipleInterviewersData,
            jobseekerName: this.candidateDetails?.name || 'N/A',
            date: roundData.interviewDetails?.inteviewDate || new Date(),
            interviewScheduleID: interviewScheduleID,
            round: roundData.interviewDetails?.currentRound || roundIndex + 1,
            candidateID: this.candidateDetails?.userID || null
          };
          localStorage.setItem("interviewFeedDefaultValue", JSON.stringify(feedbackData));
        } else {
          const interviewerFeedback = interviewerFeedbacks[ 0 ] || roundData.feedback[ 0 ];
          if (interviewerFeedback) {
            const prioritizedFeedback = interviewerFeedback.personalityFeedback && interviewerFeedback.personalityFeedback.trim() !== ''
              ? interviewerFeedback.personalityFeedback
              : interviewerFeedback.backgroundExperience || '';
            const prioritizedFitAssessment = interviewerFeedback.overallopinion && interviewerFeedback.overallopinion.trim() !== ''
              ? this.mapOverallOpinionToFitAssessment(interviewerFeedback.overallopinion)
              : interviewerFeedback.fitAssessment || 'NoShow';
            const feedbackData = {
              ...interviewerFeedback,
              backgroundExperience: prioritizedFeedback,
              fitAssessment: prioritizedFitAssessment,
              jobseekerName: this.candidateDetails?.name || 'N/A',
              date: roundData.interviewDetails?.inteviewDate || new Date(),
              interviewerName: roundData.interviewerDetails?.[ 0 ]?.name || 'N/A',
              interviewScheduleID: interviewScheduleID,
              round: roundData.interviewDetails?.currentRound || roundIndex + 1,
              candidateID: this.candidateDetails?.userID || null,
              interviewerID: roundData.interviewerDetails?.[ 0 ]?.userID || null,
              isSpecialRound: roundData.isSpecialRound || false
            };
            localStorage.setItem("interviewFeedDefaultValue", JSON.stringify(feedbackData));
          }
        }
      } else {
        if (roundData.interviewerDetails && roundData.interviewerDetails.length > 1) {
          const multipleInterviewersData = roundData.interviewerDetails.map((interviewer: any, index: number) => ({
            jobseekerName: this.candidateDetails?.name || 'N/A',
            date: roundData.interviewDetails?.inteviewDate || new Date(),
            interviewerName: interviewer?.name || `Interviewer ${index + 1}`,
            interviewScheduleID: interviewScheduleID,
            round: roundData.interviewDetails?.currentRound || roundIndex + 1,
            candidateID: this.candidateDetails?.userID || null,
            interviewerID: interviewer?.userID || null,
            communication: null,
            technicalAbilty: null,
            attitude: null,
            presentation: null,
            personalityFeedback: null,
            skillsFeedback: null,
            backgroundExperience: null,
            fitAssessment: null,
            overallopinion: null,
            isSpecialRound: roundData.isSpecialRound || false
          }));
          const feedbackData = {
            multipleInterviewers: multipleInterviewersData,
            jobseekerName: this.candidateDetails?.name || 'N/A',
            date: roundData.interviewDetails?.inteviewDate || new Date(),
            interviewScheduleID: interviewScheduleID,
            round: roundData.interviewDetails?.currentRound || roundIndex + 1,
            candidateID: this.candidateDetails?.userID || null
          };
          localStorage.setItem("interviewFeedDefaultValue", JSON.stringify(feedbackData));
        } else {
          const feedbackData = {
            jobseekerName: this.candidateDetails?.name || 'N/A',
            date: roundData.interviewDetails?.inteviewDate || new Date(),
            interviewerName: roundData.interviewerDetails?.[ 0 ]?.name || 'N/A',
            interviewScheduleID: interviewScheduleID,
            round: roundData.interviewDetails?.currentRound || roundIndex + 1,
            candidateID: this.candidateDetails?.userID || null,
            interviewerID: roundData.interviewerDetails?.[ 0 ]?.userID || null,
            communication: null,
            technicalAbilty: null,
            attitude: null,
            presentation: null,
            personalityFeedback: null,
            skillsFeedback: null,
            backgroundExperience: null,
            fitAssessment: null,
            overallopinion: null,
            isSpecialRound: roundData.isSpecialRound || false
          };
          localStorage.setItem("interviewFeedDefaultValue", JSON.stringify(feedbackData));
        }
      }
      if (this.userLoginType === 'interviewer') {
        this.router.navigateByUrl(`interviewer/view-edit-feedback/${interviewScheduleID}`);
      } else {
        this.router.navigateByUrl(`company/view-edit-feedback/${interviewScheduleID}?mode=view&userType=interviewer`);
      }
    } else {
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'No interview schedule ID found for this round',
        life: 3000
      });
    }
  }
  viewJobseekerFeedback(roundIndex: number): void {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.interviewDetails?.interviewScheduleID) {
      const interviewScheduleID = roundData.interviewDetails.interviewScheduleID;
      if (roundData?.interviewFeedback) {
        const candidateFeedback = roundData.interviewFeedback;
        const feedbackData = {
          ...candidateFeedback,
          jobseekerName: this.candidateDetails?.name || 'N/A',
          date: roundData.interviewDetails?.inteviewDate || new Date(),
          interviewerName: roundData.interviewerDetails?.[ 0 ]?.name || 'N/A',
          interviewScheduleID: interviewScheduleID,
          round: roundData.interviewDetails?.currentRound || roundIndex + 1,
          candidateID: this.candidateDetails?.userID || null,
          interviewerID: roundData.interviewerDetails?.[ 0 ]?.userID || null,
          isSpecialRound: roundData.isSpecialRound || false,
          rating: candidateFeedback.rating || null,
          experienceRating: candidateFeedback.experienceRating || null,
          relevanceRating: candidateFeedback.relevanceRating || null,
          interestLevel: candidateFeedback.interestLevel || null,
          processSmoothness: candidateFeedback.processSmoothness || null,
          backgroundExperience: candidateFeedback.improvements || candidateFeedback.feedback || null,
          question: candidateFeedback.question || null,
          improvements: candidateFeedback.improvements || null
        };
        localStorage.setItem("interviewFeedDefaultValue", JSON.stringify(feedbackData));
      } else {
        const feedbackData = {
          jobseekerName: this.candidateDetails?.name || 'N/A',
          date: roundData.interviewDetails?.inteviewDate || new Date(),
          interviewerName: roundData.interviewerDetails?.[ 0 ]?.name || 'N/A',
          interviewScheduleID: interviewScheduleID,
          round: roundData.interviewDetails?.currentRound || roundIndex + 1,
          candidateID: this.candidateDetails?.userID || null,
          interviewerID: roundData.interviewerDetails?.[ 0 ]?.userID || null,
          question: null,
          backgroundExperience: null,
          rating: null,
          experienceRating: null,
          relevanceRating: null,
          interestLevel: null,
          processSmoothness: null,
          improvements: null,
          isSpecialRound: roundData.isSpecialRound || false
        };
        localStorage.setItem("interviewFeedDefaultValue", JSON.stringify(feedbackData));
      }

      if (this.userLoginType === 'interviewer') {
        this.router.navigateByUrl(`interviewer/view-edit-feedback/${interviewScheduleID}?mode=view&userType=candidate`);
      } else {
        this.router.navigateByUrl(`company/view-edit-feedback/${interviewScheduleID}?mode=view&userType=candidate`);
      }
    } else {
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'No interview schedule ID found for this round',
        life: 3000
      });
    }
  }
  hasViolations(): boolean {
    return !!(this.botResultData?.botViolationTracking &&
      this.botResultData.botViolationTracking.length > 0);
  }
  getSkillScoreClass(score: number, totalScore: number): string {
    const percentage = (score / totalScore) * 100;
    if (percentage < 50) return 'low-score';
    return '';
  }
  getFacialViolations(): any[] {
    if (!this.botResultData?.botViolationTracking) return [];
    return this.botResultData.botViolationTracking.filter((violation: any) =>
      [ 'NoFace', 'MultipleFaces', 'LookingUp', 'LookingDown', 'LookingLeft', 'LookingRight' ].includes(violation.violation)
    );
  }
  getKeyboardViolations(): any[] {
    if (!this.botResultData?.botViolationTracking) return [];
    return this.botResultData.botViolationTracking.filter((violation: any) =>
      [ 'CopyingAttempt', 'ScreenshotAttempt', 'TabSwitching', 'ForbiddenKey' ].includes(violation.violation)
    );
  }
  getVoiceViolations(): any[] {
    if (!this.botResultData?.botViolationTracking) return [];
    return this.botResultData.botViolationTracking.filter((violation: any) =>
      [ 'VoiceDetected', 'MultipleVoiceDetected' ].includes(violation.violation)
    );
  }
  getViolationLabel(violation: string): string {
    const labels: { [ key: string ]: string } = {
      'NoFace': 'No face detected',
      'MultipleFaces': 'Multi-face violations',
      'LookingUp': 'Looked up',
      'LookingDown': 'Looked down',
      'LookingLeft': 'Looked left',
      'LookingRight': 'Looked right',
      'VoiceDetected': 'Voice detected',
      'MultipleVoiceDetected': 'Multiple voice detected',
      'CopyingAttempt': 'Copying attempt',
      'ScreenshotAttempt': 'Screenshot attempt',
      'TabSwitching': 'Tab switch detected',
      'ForbiddenKey': 'Forbidden key detected'
    };
    return labels[ violation ] || violation;
  }
  getProgressBarClass(value: number, threshold: number): string {
    const percentage = (value / threshold) * 100;
    if (percentage === 0) return 'progress-green';
    if (percentage <= 30) return 'progress-yellow';
    if (percentage <= 70) return 'progress-orange';
    return 'progress-red';
  }
  getViolationProgressPercentage(value: number, threshold: number): number {
    const percentage = (value / threshold) * 100;
    return Math.min(percentage, 100);
  }
  getScoreClass(value: number, threshold: number): string {
    if (value === 0) return 'score-green';
    if (value <= threshold * 0.5) return 'score-yellow';
    if (value <= threshold * 0.8) return 'score-orange';
    return 'score-red';
  }
  getCandidateTimezone(): string | undefined {
    if (this.candidateCountryID) {
      const timezoneOffset = this.timezoneService.getTimezoneOffsetByCountryId(this.candidateCountryID);
      return this.timezoneService.formatTimezoneForDisplay(timezoneOffset);
    }
    return undefined;
  }
  convertToLocalDateTime(dateStr: string, startTimeStr: string, endTimeStr: string) {
    const dateUtc = new Date(dateStr);
    const parseTime = (timeStr: string) => {
      const is24Hour = !timeStr?.match(/(AM|PM)/i);
      if (is24Hour) {
        const match = timeStr?.match(/(\d+):(\d+)/);
        if (match) {
          return {
            hour: parseInt(match[ 1 ], 10),
            minute: parseInt(match[ 2 ], 10)
          };
        }
      } else {
        const match = timeStr?.match(/(\d+):(\d+)\s*(AM|PM)/i);
        if (match) {
          let hour = parseInt(match[ 1 ], 10);
          const minute = parseInt(match[ 2 ], 10);
          const period = match[ 3 ];
          if (period.toUpperCase() === 'PM' && hour !== 12) hour += 12;
          if (period.toUpperCase() === 'AM' && hour === 12) hour = 0;
          return { hour, minute };
        }
      }
      return { hour: 0, minute: 0 };
    };
    const start = parseTime(startTimeStr);
    const end = parseTime(endTimeStr);
    const utcStart = new Date(dateUtc);
    const utcEnd = new Date(dateUtc);
    utcStart.setUTCHours(start.hour, start.minute, 0, 0);
    utcEnd.setUTCHours(end.hour, end.minute, 0, 0);
    const localStart = new Date(utcStart.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const localEnd = new Date(utcEnd.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const localDateStr = localStart.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const localStartTimeStr = localStart.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
    const localEndTimeStr = localEnd.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
    return { localDateStr, localStartTimeStr, localEndTimeStr };
  }
  getAppliedListData(): void {
    if (!this.candidateDetails?.userID) {
      setTimeout(() => this.getAppliedListData(), 500);
      return;
    }
    this.spinnerService.showLoading();
    this.isAppliedListDataLoaded = false;
    this.candidateService.getCandidateDataById(this.candidateDetails.userID).subscribe({
      next: (candidatePayload: any) => {
        if (candidatePayload?.success && candidatePayload?.data) {
          const data = candidatePayload.data;
          const user = data.user;
          const userDetails = data.userDetails;
          const userSkills = data.userSkills || [];
          const userEmployments = data.userEmployments || [];
          const userJobPreferences = data.userJobPreferences;
          const userEducations = data.userEducations || [];
          const userLocationPreferences = data.userLocationPreferences || [];
          let totalExperience = 0;
          if (userEmployments && userEmployments.length > 0) {
            userEmployments.forEach((emp: any) => {
              if (emp.yearsOfExperience) {
                totalExperience += emp.yearsOfExperience;
              }
            });
          }
          let preferredLocationsStr = 'N/A';
          if (userLocationPreferences && userLocationPreferences.length > 0) {
            preferredLocationsStr = userLocationPreferences.map((loc: any) => loc.cityID).join(', ');
          }
          this.appliedListData = {
            name: `${user.firstName} ${user.lastname}`,
            email: user.email,
            number: user.mobile,
            profilePhoto: (user as any).profilePhoto || null,
            experience: totalExperience,
            currentCompany: userEmployments.length > 0 ? userEmployments[ 0 ].companyName : 'N/A',
            currentDesignation: userEmployments.length > 0 ? userEmployments[ 0 ].jobTitle : 'N/A',
            currentCTC: userJobPreferences?.expectedSalary || 'N/A',
            cityID: userDetails?.cityID || null,
            stateID: userDetails?.stateID || null,
            countryID: user?.countryID || null,
            highestEducation: userEducations.length > 0 ? userEducations[ 0 ].degreeID : 'N/A',
            preferredLocations: preferredLocationsStr,
            userSkills: userSkills.map((skill: any) => {
              const skillName = skill.skillName && skill.skillName.trim() !== '' ? skill.skillName : null;
              return {
                skillID: skill.skillID,
                skillName: skillName || `Skill ${skill.skillID}`,
                yearsOfExperience: skill.yearsOfExperience || 0
              };
            }),
            userID: user.userID,
            timezone: user?.countryID ? this.timezoneService.getTimezoneOffsetByCountryId(user.countryID) : undefined
          };
          this.isAppliedListDataLoaded = true;
          this.spinnerService.hideLoading();
        } else {
          this.isAppliedListDataLoaded = true;
          this.spinnerService.hideLoading();
        }
      },
      error: (error: any) => {
        this.isAppliedListDataLoaded = true;
        this.spinnerService.hideLoading();
        this.toastService.add({
          summary: 'Warning',
          severity: 'warn',
          detail: 'Unable to load detailed candidate information.',
          life: 3000
        });
      }
    });
  }
  getFormattedTimezone(timezone: string | undefined): string {
    return timezone || 'N/A';
  }
  isFromJobseekersApplied(): boolean {
    return this.navigationSource === 'jobseekers-applied';
  }
  isFromDefaultSource(): boolean {
    return this.navigationSource === 'default';
  }
  shouldShowInterviewTimeline(): boolean {
    if (this.isFromDefaultSource()) {
      return true;
    }
    if (this.isFromJobseekersApplied()) {
      return this.isAppliedListDataLoaded;
    }
    return true;
  }
  getSkillNameForAppliedData(skill: any): string {
    if (skill.skillName && typeof skill.skillName === 'string' && skill.skillName.trim() !== '') {
      return skill.skillName;
    }
    return skill.skillID ? `Skill ${skill.skillID}` : 'N/A';
  }
  getHighestEducationName(degreeID: any): string {
    if (!degreeID) return 'N/A';
    if (typeof degreeID === 'string' && isNaN(Number(degreeID))) {
      return degreeID;
    }
    if (this.masterData?.qualifications) {
      const qualification = this.masterData.qualifications.find((q: any) => q.qualificationID === Number(degreeID));
      if (qualification && qualification.qualificationName) {
        return qualification.qualificationName;
      }
    }
    return 'N/A';
  }
  handleCandidateProfileOnly(candidateID: number): void {
    this.spinnerService.showLoading();
    this.candidateID = candidateID;
    this.route.queryParams.subscribe((params: any) => {
      const jobCode = params.jobCode || params.jobPosCode;
      const appliedJobsPayload = {
        userId: candidateID,
        pageSize: 100,
        pageNumber: 1,
        startDate: null,
        endDate: null
      };
      this.candidateService.getAppliedJobs(appliedJobsPayload).subscribe({
        next: (appliedJobsResponse: any) => {
          let matchingJob: any = null;
          if (appliedJobsResponse?.success && appliedJobsResponse?.data?.searchJobDataList) {
            matchingJob = appliedJobsResponse.data.searchJobDataList.find(
              (job: any) => job.jobCode === jobCode
            );
          }
          this.candidateService.getCandidateDataById(candidateID).subscribe({
            next: (candidatePayload: any) => {
              if (candidatePayload?.success && candidatePayload?.data) {
                const data = candidatePayload.data;
                const user = data.user;
                const userDetails = data.userDetails;
                const userSkills = data.userSkills || [];
                const userEmployments = data.userEmployments || [];
                const userJobPreferences = data.userJobPreferences;
                const userEducations = data.userEducations || [];
                const userLocationPreferences = data.userLocationPreferences || [];
                const mappedUserSkills = userSkills.map((skill: any) => {
                  const skillName = skill.skillName && skill.skillName.trim() !== '' ? skill.skillName : null;
                  return {
                    ...skill,
                    skillName: skillName || `Skill ${skill.skillID}`
                  };
                });
                let totalExperience = 0;
                if (userEmployments && userEmployments.length > 0) {
                  userEmployments.forEach((emp: any) => {
                    if (emp.yearsOfExperience) {
                      totalExperience += emp.yearsOfExperience;
                    }
                  });
                }
                let formattedAppliedDate = 'N/A';
                if (matchingJob?.appliedDate) {
                  try {
                    const date = new Date(matchingJob.appliedDate);
                    if (!isNaN(date.getTime())) {
                      const day = date.getDate().toString().padStart(2, '0');
                      const month = date.toLocaleDateString('en-US', { month: 'long' });
                      const year = date.getFullYear();
                      formattedAppliedDate = `${day} ${month}, ${year}`;
                      this.appliedDate = formattedAppliedDate;
                    }
                  } catch (error) {
                    formattedAppliedDate = 'N/A';
                    this.appliedDate = 'N/A';
                  }
                } else {
                  this.appliedDate = 'N/A';
                }
                let preferredLocationsStr = 'N/A';
                if (userLocationPreferences && userLocationPreferences.length > 0) {
                  preferredLocationsStr = userLocationPreferences.map((loc: any) => loc.cityID).join(', ');
                }
                this.appliedListData = {
                  name: `${user.firstName} ${user.lastname}`,
                  email: user.email,
                  number: user.mobile,
                  profilePhoto: (user as any).profilePhoto || null,
                  experience: totalExperience,
                  currentCompany: userEmployments.length > 0 ? userEmployments[ 0 ].companyName : 'N/A',
                  currentDesignation: userEmployments.length > 0 ? userEmployments[ 0 ].jobTitle : 'N/A',
                  currentCTC: userJobPreferences?.expectedSalary || 'N/A',
                  cityID: userDetails?.cityID || null,
                  stateID: userDetails?.stateID || null,
                  countryID: user?.countryID || null,
                  highestEducation: userEducations.length > 0 ? userEducations[ 0 ].degreeID : 'N/A',
                  preferredLocations: preferredLocationsStr,
                  userSkills: mappedUserSkills,
                  userID: user.userID,
                  timezone: user?.countryID ? this.timezoneService.getTimezoneOffsetByCountryId(user.countryID) : undefined,
                  appliedDate: formattedAppliedDate
                };
                this.candidateDetails = {
                  ...this.candidateDetails,
                  userID: user.userID,
                  name: `${user.firstName} ${user.lastname}`,
                  email: user.email,
                  phone: user.mobile,
                  profilePhoto: (user as any).profilePhoto || null,
                  experience: totalExperience,
                  cityID: userDetails?.cityID || null,
                  stateID: userDetails?.stateID || null,
                  countryID: user?.countryID || null,
                  userSkills: mappedUserSkills,
                  skills: mappedUserSkills.map((s: any) => s.skillName).join(', '),
                  source: 'Applied'
                };
                if (user?.countryID) {
                  this.candidateCountryID = user.countryID;
                }
                this.allInterviewRoundDetails = [];
                this.interviewRoundDetails = {};
                if (matchingJob?.jobPostID) {
                  this.jobPostService.getJobPostByJobPostId(matchingJob.jobPostID).subscribe({
                    next: (jobData: any) => {
                      if (jobData?.success && jobData?.data) {
                        this.jobDetails = {
                          ...this.jobDetails,
                          jobPostID: jobData.data.jobPostID,
                          title: jobData.data.title,
                          description: jobData.data.description,
                          jobTypeID: jobData.data.jobTypeID,
                          poc: jobData.data.poc,
                          rounds: jobData.data.rounds,
                          expiryDate: jobData.data.expiryDate,
                          createdBY: jobData.data.createdBY,
                          createdBYEmail: jobData.data.createdBYEmail,
                          pocName: jobData.data.pocName,
                          pocEmail: jobData.data.pocEmail,
                          jobCode: jobData.data.jobCode || jobCode,
                          createdBYName: jobData.data.createdBYName,
                          jobPostSkills: jobData.data.jobPostSkills || []
                        };
                        setTimeout(() => {
                          this.calculateDynamicHeight();
                        }, 200);
                      }
                      this.spinnerService.hideLoading();
                      this.isAppliedListDataLoaded = true;
                    },
                    error: (error: any) => {
                      this.spinnerService.hideLoading();
                      this.isAppliedListDataLoaded = true;
                      this.toastService.add({
                        summary: 'Warning',
                        severity: 'warn',
                        detail: 'Unable to load job details.',
                        life: 3000
                      });
                    }
                  });
                } else {
                  this.spinnerService.hideLoading();
                  this.isAppliedListDataLoaded = true;
                  this.toastService.add({
                    summary: 'Warning',
                    severity: 'warn',
                    detail: 'Unable to find matching job application.',
                    life: 3000
                  });
                }
              } else {
                this.spinnerService.hideLoading();
                this.isAppliedListDataLoaded = true;
              }
            },
            error: (error: any) => {
              this.spinnerService.hideLoading();
              this.isAppliedListDataLoaded = true;
              this.toastService.add({
                summary: 'Error',
                severity: 'error',
                detail: 'Unable to load candidate information.',
                life: 3000
              });
            }
          });
        },
        error: (error: any) => {
          this.spinnerService.hideLoading();
          this.isAppliedListDataLoaded = true;
          this.toastService.add({
            summary: 'Error',
            severity: 'error',
            detail: 'Unable to load applied jobs information.',
            life: 3000
          });
        }
      });
    });
  }
  fetchAppliedDateForCandidateProfile(candidateID: number, jobPostID: number): void {
    const payload = {
      userId: candidateID,
      pageSize: 100,
      pageNumber: 1,
      startDate: null,
      endDate: null
    };
    this.candidateService.getAppliedJobs(payload).subscribe({
      next: (response: any) => {
        if (response?.success && response?.data?.searchJobDataList && response?.data?.searchJobDataList.length > 0) {
          const matchingJob = response.data.searchJobDataList.find((job: any) => job.jobPostID === jobPostID);
          if (matchingJob?.appliedDate) {
            try {
              const date = new Date(matchingJob.appliedDate);
              if (!isNaN(date.getTime())) {
                const day = date.getDate().toString().padStart(2, '0');
                const month = date.toLocaleDateString('en-US', { month: 'long' });
                const year = date.getFullYear();
                this.appliedDate = `${day} ${month}, ${year}`;
              } else {
                this.appliedDate = 'N/A';
              }
            } catch (error) {
              this.appliedDate = 'N/A';
            }
          } else {
            this.appliedDate = 'N/A';
          }
        } else {
          this.appliedDate = 'N/A';
        }
      },
      error: (error: any) => {
        this.appliedDate = 'N/A';
      }
    });
  }

  copyTimelineLink(): void {
    if (!this.interviewId || this.interviewId <= 0) {
      this.toastService.add({
        summary: 'Error',
        severity: 'error',
        detail: 'Invalid interview ID.',
        life: 3000
      });
      return;
    }

    this.spinnerService.showLoading();
    this.companyService.getInterviewTimelineShareLink(this.interviewId).subscribe({
      next: (res) => {
        this.spinnerService.hideLoading();
        if (res?.success && res?.data) {
          const timelineUrl = res.data;
          if (this.clipboard.copy(timelineUrl)) {
            this.toastService.add({
              summary: 'Success',
              severity: 'success',
              detail: 'Timeline link copied to clipboard.',
              life: 3000
            });
          } else {
            this.toastService.add({
              summary: 'Error',
              severity: 'error',
              detail: 'Failed to copy link.',
              life: 3000
            });
          }
        } else {
          this.toastService.add({
            summary: 'Error',
            severity: 'error',
            detail: res?.message || 'Failed to generate shareable link.',
            life: 3000
          });
        }
      },
      error: (error) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: 'Failed to generate shareable link. Please try again.',
          life: 3000
        });
      }
    });
  }

  async sendTimelineEmail(): Promise<void> {
    const email = (this.shareTimelineEmail || '').trim();
    if (!email) {
      this.toastService.add({
        summary: 'Error',
        severity: 'error',
        detail: 'Please enter a valid email address.'
      });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      this.toastService.add({
        summary: 'Error',
        severity: 'error',
        detail: 'Please enter a valid email address.'
      });
      return;
    }

    if (!this.interviewId || this.interviewId <= 0) {
      this.toastService.add({
        summary: 'Error',
        severity: 'error',
        detail: 'Invalid interview ID.'
      });
      return;
    }

    if (!this.companyID || this.companyID <= 0) {
      this.toastService.add({
        summary: 'Error',
        severity: 'error',
        detail: 'Invalid company ID.'
      });
      return;
    }

    // Store validated values with proper types
    const interviewId: number = this.interviewId;
    const companyID: number = this.companyID;

    const candidateName = (this.candidateDetails?.name || '').trim();
    const jobTitle = (this.jobDetails?.title || '').trim();
    const loginData = this.userService.getLoginData();
    const loginDataObj = typeof loginData === 'object' && loginData !== null ? loginData : null;
    const companyName = (this.companyName || (loginDataObj && 'companyName' in loginDataObj ? loginDataObj.companyName : '') || '').trim();
    const invitedByName = (this.loggedInUserName || (loginDataObj && 'firstName' in loginDataObj ? loginDataObj.firstName : '') || '').trim();

    // Validate required fields
    if (!candidateName) {
      this.toastService.add({
        summary: 'Error',
        severity: 'error',
        detail: 'Candidate name is required.'
      });
      return;
    }

    if (!jobTitle) {
      this.toastService.add({
        summary: 'Error',
        severity: 'error',
        detail: 'Job title is required.'
      });
      return;
    }

    if (!companyName) {
      this.toastService.add({
        summary: 'Error',
        severity: 'error',
        detail: 'Company name is required.'
      });
      return;
    }

    if (!invitedByName) {
      this.toastService.add({
        summary: 'Error',
        severity: 'error',
        detail: 'Inviter name is required.'
      });
      return;
    }

    this.spinnerService.showLoading();

    // Generate PDF and send email with attachment
    try {
      // Step 1: Generate PDF as base64
      const pdfBase64 = await this.generateInterviewTimelinePDFAsBase64();
      const fileName = `Interview_Timeline_${candidateName}_${new Date().toISOString().split('T')[0]}.pdf`;

      // Step 2: Get the shareable link
      this.companyService.getInterviewTimelineShareLink(interviewId).subscribe({
        next: (linkRes) => {
          if (linkRes?.success && linkRes?.data) {
            const timelineUrl = linkRes.data;

            // Step 3: Send email with the shareable link and PDF attachment
            const payload = {
              companyID: companyID,
              toEmail: email,
              timelineUrl: timelineUrl,
              interviewId: interviewId,
              candidateName: candidateName,
              jobTitle: jobTitle,
              companyName: companyName,
              invitedByName: invitedByName,
              pdfAttachment: pdfBase64,
              pdfFileName: fileName
            };

            this.companyService.sendInterviewTimelineShareEmail(payload).subscribe({
              next: (res) => {
                this.spinnerService.hideLoading();
                if (res?.success) {
                  this.toastService.add({
                    summary: 'Success',
                    severity: 'success',
                    detail: `Timeline PDF sent to ${email}.`
                  });
                  this.shareTimelineEmail = '';
                  this.showShareTimelineModal = false;
                } else {
                  this.toastService.add({
                    summary: 'Error',
                    severity: 'error',
                    detail: res?.message || 'Failed to send email.'
                  });
                }
              },
              error: (error) => {
                this.spinnerService.hideLoading();
                this.toastService.add({
                  summary: 'Error',
                  severity: 'error',
                  detail: 'Failed to send email. Please try again.'
                });
              }
            });
          } else {
            this.spinnerService.hideLoading();
            this.toastService.add({
              summary: 'Error',
              severity: 'error',
              detail: linkRes?.message || 'Failed to generate shareable link.'
            });
          }
        },
        error: (error) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            summary: 'Error',
            severity: 'error',
            detail: 'Failed to generate shareable link. Please try again.'
          });
        }
      });
    } catch (error: any) {
      this.spinnerService.hideLoading();
      this.toastService.add({
        summary: 'Error',
        severity: 'error',
        detail: 'Failed to generate PDF. Please try again.'
      });
    }
  }
}
