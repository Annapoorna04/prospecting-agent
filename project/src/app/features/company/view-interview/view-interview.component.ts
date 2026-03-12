import { Component, ElementRef, signal, ViewChild, WritableSignal, AfterViewInit } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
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
import { CommonService } from '../../../shared/services/common.service';

export interface TelephonicResultData {
  overallScore: number;
  englishLevel: string;
  cefrLevel: string;
  accent: string;
  pass: boolean;
  pronunciationResult?: {
    accuracyScore: number;
    fluencyScore: number;
    prosodyScore: number;
    completenessScore: number;
    pronunciationScore: number;
  };
  fluency: {
    score: number;
    wordsPerMinute: number;
    description?: string;
  };
  vocabulary: {
    score: number;
    uniqueWords: number;
    activeVocabulary: number;
    description?: string;
  };
  motherTongueInfluence?: {
    score: number;
    description?: string;
    percentage?: number;
  };
  aiSummary: string[];
}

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
  jobPostInterviewDetails: any[] = [];
  interviewRoundDetails: any = {};
  allInterviewRoundDetails: any[] = [];
  userLoginType: string = '';
  userType: string = '';
  appliedDate: string | null = null;
  profileImageError: boolean = false;
  navigationSource: string = 'default';
  returnTab: string | null = null;
  appliedListData: any;
  isAppliedListDataLoaded: boolean = false;
  videoPopup: boolean = false;
  @ViewChild('initialComponent', { static: false }) initialComponent!: ElementRef;
  botResultPopup: boolean = false;
  telephonicResultPopup: boolean = false;
  telephonicResult: TelephonicResultData | null = null;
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
  callRecordingPopupRoundIndex: number | null = null;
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
  matchAnalysisData: any = null;
  userUtcOffset: string = '+00:00'; 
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
    let displayName: string;
    if (this.masterData?.interviewTypes) {
      const interviewType = this.masterData.interviewTypes.find(
        (type: any) => type.interviewTypeID === interviewTypeId
      );
      displayName = interviewType?.interviewTypeName || 'N/A';
    } else {
      const fallbackMap: { [ key: number ]: string } = {
        1: 'Bot',
        2: 'Virtual',
        4: 'Coding Test',
        5: 'Telephonic'
      };
      displayName = fallbackMap[ interviewTypeId ] || 'N/A';
    }
    // Show "Telephonic" for phone/telephonic rounds instead of "Video" or "Phone"
    const lower = displayName?.toLowerCase() || '';
    if (interviewTypeId === 5 || lower.includes('phone') || lower.includes('telephonic')) {
      return 'Telephonic';
    }
    return displayName;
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
  private getConfiguredRoundTypeForPDF(roundNumber: number): string {
    if (!this.jobPostInterviewDetails || this.jobPostInterviewDetails.length === 0) {
      return 'Virtual (Non-Tech)';
    }
    const roundConfig = this.jobPostInterviewDetails.find((r: any) => r.round === roundNumber)
      ?? this.jobPostInterviewDetails[roundNumber - 1];
    if (!roundConfig) {
      return 'Virtual (Non-Tech)';
    }
    const interviewType = roundConfig.interviewType;
    const interviewingType = (roundConfig.interviewingType || '').toString().toLowerCase();

    if (interviewType === 1) {
      return 'eBot (MCQ + Proctoring)';
    }
    if (interviewType === 4) {
      return 'Coding Test';
    }
    if (interviewType === 2 || interviewType === 3) {
      if (interviewingType === 'technical') {
        return 'Virtual (Technical)';
      }
      if (interviewingType === 'non-technical' || interviewingType === 'non technical') {
        return 'Virtual (Non-Tech)';
      }
      return 'Virtual Interview';
    }
    if (typeof interviewType === 'number') {
      const nameFromMaster = this.getInterviewTypeName(interviewType);
      if (nameFromMaster && nameFromMaster !== 'N/A') {
        return nameFromMaster;
      }
    }
    return 'Virtual (Non-Tech)';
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
    private timezoneService: TimezoneService,
    private commonService: CommonService,
    private sanitizer: DomSanitizer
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
    this.userUtcOffset = this.availabilityService.currentUtcOffset || '+00:00';
    this.fetchUserUtcOffset();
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
      if (params[ 'returnTab' ] && [ 'today', 'scheduled', 'history' ].includes(params[ 'returnTab' ])) {
        this.returnTab = params[ 'returnTab' ];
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
        // Store candidateID from query params (this is the userID from the API response)
        const candidateIDFromParams = params[ 'candidateID' ] ? Number(params[ 'candidateID' ]) : null;
        if (candidateIDFromParams) {
          this.candidateID = candidateIDFromParams;
        }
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
        // Fetch match analysis if we have both userID and jobPostID
        if (this.candidateDetails?.userID && jobPostID) {
          this.fetchMatchAnalysis(this.candidateDetails.userID, jobPostID);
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
        this.appliedDate = this.formatDateInUserTimezone(rawAppliedDate, this.userUtcOffset);
        if (this.appliedDate === 'N/A') {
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
                this.appliedDate = this.formatDateInUserTimezone(matchingJob.appliedDate, this.userUtcOffset);
                if (this.appliedDate === 'N/A') {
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
        if (jobData?.success && jobData?.data && this.jobDetails) {
          this.jobDetails = {
            ...this.jobDetails,
            jobPostSkills: jobData.data.jobPostSkills || this.jobDetails.jobPostSkills
          };
          this.jobPostInterviewDetails = jobData.data.jobPostInterviewDetails || [];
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
          const user = candidatePayload.data.user;
          const userDetails = candidatePayload.data.userDetails;
          const computedName = user?.firstName
            ? `${user.firstName} ${(user as any).lastName || user.lastname || ''}`.trim()
            : this.candidateDetails.name;
          this.candidateDetails = {
            ...this.candidateDetails,
            ...user,
            ...userDetails,
            name: computedName || this.candidateDetails.name,
            profilePhoto: (user as any).profilePhoto || this.candidateDetails.profilePhoto || null,
            phone: user?.mobile || user?.phone,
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
    if (this.returnTab) {
      const isSuperAdminRoute = this.router.url.includes('/superAdmin/');
      const baseRoute = isSuperAdminRoute ? 'superAdmin' : 'company';
      this.router.navigate([ `${baseRoute}/interviews` ], { queryParams: { tab: this.returnTab } });
    } else {
      window.history.back();
    }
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
  cyclePlaybackSpeed(): void {
    const currentIndex = this.playbackSpeeds.indexOf(this.playbackRate);
    const nextIndex = currentIndex < 0 || currentIndex >= this.playbackSpeeds.length - 1
      ? 0
      : currentIndex + 1;
    this.playbackRate = this.playbackSpeeds[nextIndex];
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
    }
    this.setPlaybackRate();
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
  /** Returns true if the round is telephonic and has telephonicFeedback data to show. */
  hasTelephonicFeedback(roundIndex: number): boolean {
    if (!this.isTelephonicInterview(roundIndex)) return false;
    const raw = this.allInterviewRoundDetails?.[ roundIndex ]?.telephonicFeedback;
    return typeof raw === 'string' && raw.trim() !== '';
  }

  /**
   * Parses API telephonicFeedback (PascalCase JSON string) into TelephonicResultData (camelCase).
   * Returns null if parsing fails or payload is empty.
   */
  parseTelephonicFeedback(raw: string): TelephonicResultData | null {
    if (!raw || typeof raw !== 'string' || raw.trim() === '') return null;
    try {
      const d = JSON.parse(raw) as any;
      const flu = d?.Fluency || {};
      const voc = d?.Vocabulary || {};
      const pr = d?.PronunciationResult || {};
      const aiSummary = Array.isArray(d?.AiSummary) ? d.AiSummary : [];
      const result: TelephonicResultData = {
        overallScore: d?.OverallScore ?? 0,
        englishLevel: (d?.EnglishLevel ?? '').trim() || 'N/A',
        cefrLevel: (d?.CefrLevel ?? '').trim() || 'N/A',
        accent: (d?.Accent ?? '').trim() || 'N/A',
        pass: d?.Pass === true,
        fluency: {
          score: flu?.Score ?? 0,
          wordsPerMinute: flu?.WordsPerMinute ?? 0,
          description: (flu?.Description ?? '').trim() || undefined
        },
        vocabulary: {
          score: voc?.Score ?? 0,
          uniqueWords: voc?.UniqueWords ?? 0,
          activeVocabulary: voc?.ActiveVocabulary ?? 0,
          description: (voc?.Description ?? '').trim() || undefined
        },
        aiSummary: aiSummary.map((x: any) => (typeof x === 'string' ? x : String(x ?? ''))).filter((s: string) => s.trim() !== '')
      };
      if (pr && (pr.AccuracyScore != null || pr.FluencyScore != null || pr.ProsodyScore != null || pr.CompletenessScore != null || pr.PronunciationScore != null)) {
        result.pronunciationResult = {
          accuracyScore: pr?.AccuracyScore ?? 0,
          fluencyScore: pr?.FluencyScore ?? 0,
          prosodyScore: pr?.ProsodyScore ?? 0,
          completenessScore: pr?.CompletenessScore ?? 0,
          pronunciationScore: pr?.PronunciationScore ?? 0
        };
      }
      if (d?.MotherTongueInfluence && typeof d.MotherTongueInfluence === 'object') {
        const mti = d.MotherTongueInfluence;
        result.motherTongueInfluence = {
          score: mti?.Score ?? 0,
          description: (mti?.Description ?? '').trim() || undefined,
          percentage: mti?.Percentage ?? undefined
        };
      }
      return result;
    } catch {
      return null;
    }
  }

  getMockTelephonicResult(): TelephonicResultData {
    return {
      overallScore: 61,
      englishLevel: 'Upper-Intermediate',
      cefrLevel: 'B2',
      accent: 'Indian',
      pass: true,
      pronunciationResult: {
        accuracyScore: 88,
        fluencyScore: 93,
        prosodyScore: 78,
        completenessScore: 100,
        pronunciationScore: 89
      },
      fluency: {
        score: 75,
        wordsPerMinute: 123,
        description: 'Maintains a steady pace of speech with minimal hesitation or self-correction during complex sentences. Natural use of pausing and rhythmic.'
      },
      vocabulary: {
        score: 39,
        uniqueWords: 84,
        activeVocabulary: 7082,
        description: 'Demonstrates a diverse range of professional terminology for everyday business interactions. Successfully utilizes context-specific synonyms.'
      },
      motherTongueInfluence: {
        score: 90,
        description: 'Native language phonetic patterns occasionally influence the pronunciation of specific vowel sounds. Standard intonation is largely maintained.',
        percentage: 20
      },
      aiSummary: [
        'Demonstrates good overall spoken English proficiency.',
        'Suitable for roles requiring regular verbal communication. Communicates ideas clearly with minor fluency or pronunciation variations.',
        'Shows a solid level of verbal English proficiency. Maintains clarity with occasional pauses.'
      ]
    };
  }
  openTelephonicResult(roundIndex: number): void {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (!roundData?.interviewDetails?.interviewScheduleID) {
      this.toastService.add({
        summary: 'Error',
        severity: 'error',
        detail: 'Interview schedule ID is not available.'
      });
      return;
    }
    const raw = roundData?.telephonicFeedback;
    if (typeof raw === 'string' && raw.trim() !== '') {
      this.telephonicResult = this.parseTelephonicFeedback(raw);
      if (this.telephonicResult) {
        this.telephonicResultPopup = true;
        return;
      }
    }
    this.toastService.add({
      summary: 'Information',
      severity: 'info',
      detail: 'No detailed analysis available for this round yet.'
    });
  }
  closeTelephonicResult(): void {
    this.telephonicResultPopup = false;
    this.telephonicResult = null;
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
      if ((!this.jobPostInterviewDetails || this.jobPostInterviewDetails.length === 0) && this.jobDetails?.jobPostID) {
        try {
          const jobPostRes: any = await firstValueFrom(this.jobPostService.getJobPostByJobPostId(this.jobDetails.jobPostID));
          this.jobPostInterviewDetails = jobPostRes?.data?.jobPostInterviewDetails ?? jobPostRes?.jobPostInterviewDetails ?? [];
        } catch {
          this.jobPostInterviewDetails = [];
        }
      }

      // Load company logo before PDF generation
      let companyLogoDataUrl: string | null = null;
      try {
        const loginData: any = this.userService.getLoginData();
        const companyLogoPath = loginData?.companyLogoPath;
        if (companyLogoPath) {
          const logoBlob = await firstValueFrom(this.commonService.getFiles(companyLogoPath));
          companyLogoDataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(logoBlob);
          });
        }
      } catch (e) {
        // Logo loading failed, will use placeholder
        companyLogoDataUrl = null;
      }

      // Load View Details icon and convert to image data URL
      let viewDetailsIconDataUrl: string | null = null;
      try {
        const iconResponse = await fetch('assets/images-v2/View Details.svg');
        if (iconResponse.ok) {
          const iconText = await iconResponse.text();
          // Convert SVG to image using canvas
          const img = new Image();
          img.crossOrigin = 'anonymous';
          const svgBlob = new Blob([iconText], { type: 'image/svg+xml' });
          const url = URL.createObjectURL(svgBlob);
          viewDetailsIconDataUrl = await new Promise<string>((resolve, reject) => {
            img.onload = () => {
              try {
                const canvas = document.createElement('canvas');
                canvas.width = 12;
                canvas.height = 12;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                  ctx.drawImage(img, 0, 0, 12, 12);
                  const dataUrl = canvas.toDataURL('image/png');
                  URL.revokeObjectURL(url);
                  resolve(dataUrl);
                } else {
                  URL.revokeObjectURL(url);
                  reject(new Error('Canvas context not available'));
                }
              } catch (e) {
                URL.revokeObjectURL(url);
                reject(e);
              }
            };
            img.onerror = () => {
              URL.revokeObjectURL(url);
              reject(new Error('Image load failed'));
            };
            img.src = url;
          });
        }
      } catch (e) {
        // Icon loading failed, will continue without icon
        viewDetailsIconDataUrl = null;
      }

      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const marginLeft = 15;
      const marginRight = 15;
      const pageWidth = 210;
      const pageHeight = 297;
      let currentY = 10;
      const lineHeight = 5;

      // Helper function to check if new page is needed
      const checkNewPage = (estimatedHeight: number) => {
        if (currentY + estimatedHeight > pageHeight - 20) {
          doc.addPage();
          currentY = 15;
        }
      };

      // Helper function to add label-value pair
      const addLabelValue = (label: string, value: string) => {
        checkNewPage(8);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(16, 24, 40);
        const labelWidth = doc.getTextWidth(label);
        doc.text(label, marginLeft, currentY);
        
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(68, 68, 68);
        const valueLines = doc.splitTextToSize(value || 'N/A', pageWidth - marginLeft - marginRight - labelWidth - 5);
        doc.text(valueLines, marginLeft + labelWidth + 2, currentY);
        currentY += Math.max(valueLines.length * lineHeight, lineHeight) + 2;
      };

      // Helper function to add label-value pair inside a box (for card sections)
      const addLabelValueInBox = (label: string, value: string, x: number, y: number, boxWidth: number) => {
        // Label style: #4A5565, Arial (helvetica), 12px (9pt), normal, 400 weight
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9); // 12px = 9pt
        doc.setTextColor(74, 85, 101); // #4A5565
        const labelWidth = doc.getTextWidth(label);
        doc.text(label, x + 5, y);
        
        // Value style: #101828, Arial (helvetica), 12px (9pt), normal, 700 weight
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9); // 12px = 9pt
        doc.setTextColor(16, 24, 40); // #101828
        const valueLines = doc.splitTextToSize(value || 'N/A', boxWidth - labelWidth - 15);
        doc.text(valueLines, x + labelWidth + 8, y);
        return valueLines.length * 4.23 + 3; // line-height: 16px = 4.23mm
      };

      // Helper function to add a card box (for Candidate Information and Job Application)
      const addCardBox = (title: string, items: Array<{label: string, value: string}>, x: number, y: number, width: number) => {
        // Calculate actual box height based on content
        const titleHeight = 8;
        const topPadding = 3;
        const bottomPadding = 5;
        const gapAfterBorder = 2; // Gap in mm after border
        
        // First, calculate total content height with new font sizes
        let totalContentHeight = titleHeight + topPadding + gapAfterBorder;
        items.forEach((item) => {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(9); // 12px = 9pt
          const labelWidth = doc.getTextWidth(item.label + ': ');
          const valueLines = doc.splitTextToSize(item.value || 'N/A', width - labelWidth - 15);
          totalContentHeight += valueLines.length * 4.23 + 3; // line-height: 16px = 4.23mm
        });
        totalContentHeight += bottomPadding;
        
        const boxHeight = totalContentHeight;
        
        // Draw box with rounded corners and light grey border
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.3);
        doc.roundedRect(x, y, width, boxHeight, 2, 2, 'FD');
        
        // Add title (uppercase, bold, dark grey)
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(16, 24, 40);
        const titleY = y + 6;
        doc.text(title.toUpperCase(), x + 5, titleY);
        
        // Add border-bottom under title: 0.667px solid
        // #D1D5DC for CANDIDATE INFORMATION, #00A63E for CURRENT JOB APPLICATION
        const borderColor = title.toUpperCase().includes('CANDIDATE INFORMATION') 
          ? [209, 213, 220] // #D1D5DC
          : [0, 166, 62]; // #00A63E
        doc.setDrawColor(borderColor[0], borderColor[1], borderColor[2]);
        doc.setLineWidth(0.177); // 0.667px in mm
        const borderY = titleY + 2;
        doc.line(x + 5, borderY, x + width - 5, borderY);
        
        // Add items (with gap after border)
        let itemY = y + titleHeight + topPadding + gapAfterBorder;
        items.forEach((item) => {
          const itemHeight = addLabelValueInBox(item.label + ': ', item.value, x, itemY, width);
          itemY += itemHeight;
        });
        
        return boxHeight;
      };

      // Helper function to add boxed text with border
      const addBoxedText = (text: string, bgColor: [number, number, number], textColor: [number, number, number]) => {
        checkNewPage(10);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(...textColor);
        const textLines = doc.splitTextToSize(text, pageWidth - marginLeft - marginRight - 8);
        const textHeight = textLines.length * lineHeight + 6;
        doc.setFillColor(...bgColor);
        doc.roundedRect(marginLeft, currentY - lineHeight - 2, pageWidth - marginLeft - marginRight, textHeight, 3, 3, 'FD');
        doc.text(textLines, marginLeft + 4, currentY);
        currentY += textHeight + 3;
      };

      // Helper function to get status colors (similar to view-applied-candidate)
      const getStatusColors = (status: string): { background: [number, number, number], text: [number, number, number] } => {
        const statusLower = (status || '').toLowerCase();
        switch (statusLower) {
          case 'rejected':
          case 'reject':
          case 'cancel':
          case 'cancelled by candidate':
          case 'cancelled by interviewer':
          case 'cancelled by company':
            return { background: [255, 233, 234], text: [156, 8, 10] }; // #FFE9EA, #9C080A
          case 'inprogress':
          case 'pending':
            return { background: [255, 248, 225], text: [255, 179, 0] }; // #FFF8E1, #FFB300
          case 'selected':
          case 'success':
          case 'interview completed':
            return { background: [235, 249, 255], text: [18, 115, 162] }; // #EBF9FF, #1273A2
          case 'no show':
          case 'noshow':
            return { background: [255, 248, 207], text: [172, 146, 3] }; // #FFF8CF, #AC9203
          case 'shortlisted':
            return { background: [227, 242, 253], text: [4, 101, 203] }; // #E3F2FD, #0465CB
          case 'not shortlisted':
          case 'notshortlisted':
            return { background: [243, 246, 251], text: [123, 126, 180] }; // #F3F6FB, #7B7EB4
          case 'on hold':
          case 'onhold':
            return { background: [255, 248, 225], text: [255, 179, 0] }; // #FFF8E1, #FFB300
          case 'rescheduled':
            return { background: [227, 242, 253], text: [4, 101, 203] }; // #E3F2FD, #0465CB
          case 'decision pending':
          case 'decisionpending':
          case 'final review':
          case 'finalreview':
            return { background: [255, 248, 225], text: [255, 179, 0] }; // #FFF8E1, #FFB300
          case 'passed':
            return { background: [220, 252, 231], text: [0, 130, 54] }; // #DCFCE7, #008236 (green for passed)
          default:
            return { background: [243, 246, 251], text: [0, 77, 115] }; // #F3F6FB, #004D73
        }
      };

      // Helper function to add table row
      const addTableRow = (cells: string[], colWidths: number[], isHeader: boolean = false, linkData?: { url: string }, resultStatus?: string, isCleared?: boolean, viewDetailsIcon?: string | null) => {
        checkNewPage(8);
        let xPos = marginLeft;
        const rowHeight = 8;
        const rowY = currentY - rowHeight;
        
        // Add border-top for cleared rounds (0.67px solid #7BF1A8)
        if (!isHeader && isCleared) {
          doc.setDrawColor(123, 241, 168); // #7BF1A8
          doc.setLineWidth(0.177); // 0.67px in mm
          doc.line(marginLeft, rowY, pageWidth - marginRight, rowY);
        }
        
        if (isHeader) {
          // Black background for header
          doc.setFillColor(0, 0, 0); // Black
          doc.rect(xPos, rowY, pageWidth - marginLeft - marginRight, rowHeight, 'F');
        }
        
        cells.forEach((cell, idx) => {
          const isResultColumn = !isHeader && idx === 4; // Result column (0-indexed: Round=0, Type=1, Date=2, Score=3, Result=4, Report=5)
          const isViewDetails = !isHeader && idx === 5 && cell === 'View Details';
          
          // Handle Result column with pill-shaped background (no icon)
          if (isResultColumn && resultStatus) {
            const statusColors = getStatusColors(resultStatus);
            const cellCenterY = rowY + rowHeight / 2;
            
            // Draw pill-shaped background for text
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8);
            const textWidth = doc.getTextWidth(cell || '-');
            const pillPadding = 2; // Padding around text
            const pillHeight = 4; // Height of pill
            const pillWidth = textWidth + (pillPadding * 2);
            const pillX = xPos + 2; // Start from left with small margin
            const pillY = cellCenterY - pillHeight / 2;
            
            // Draw rounded rectangle (pill shape) for background
            doc.setFillColor(...statusColors.background);
            doc.roundedRect(pillX, pillY, pillWidth, pillHeight, 2, 2, 'F');
            
            // Draw text with status color on top of pill
            doc.setTextColor(...statusColors.text);
            doc.text(cell || '-', pillX + pillPadding, cellCenterY + 1);
          } else if (isViewDetails) {
            // Style for View Details: #00A63E, Arial, 10px (7.5pt), normal, 400, underlined
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7.5); // 10px = 7.5pt
            doc.setTextColor(0, 166, 62); // #00A63E
            const textY = currentY - 2;
            const textX = xPos + 1;
            
            // Calculate text width first
            const textWidth = doc.getTextWidth(cell || 'View Details');
            const iconSize = 2.5; // Reduced icon size in mm to fit better
            const iconSpacing = 1; // Space between text and icon
            
            // Reserve space for icon when splitting text
            const availableWidth = colWidths[idx] - 2 - iconSize - iconSpacing;
            const cellLines = doc.splitTextToSize(cell || '-', availableWidth);
            doc.text(cellLines, textX, textY);
            
            // Draw underline for "View Details"
            const actualTextWidth = doc.getTextWidth(cellLines[0] || '');
            doc.setDrawColor(0, 166, 62); // #00A63E
            doc.setLineWidth(0.1);
            doc.line(textX, textY + 0.5, textX + actualTextWidth, textY + 0.5);
            
            // Add View Details icon to the right of text
            let iconX = 0;
            let iconY = 0;
            if (viewDetailsIcon) {
              try {
                iconX = textX + actualTextWidth + iconSpacing;
                iconY = textY - iconSize / 2; // Position icon to align with text center
                // Add icon as PNG (already converted from SVG)
                doc.addImage(viewDetailsIcon, 'PNG', iconX, iconY, iconSize, iconSize);
              } catch (e) {
                // Icon failed to load, continue without it
                iconX = 0;
                iconY = 0;
              }
            }
            
            // Add clickable link if provided - include both text and icon
            if (linkData && linkData.url) {
              // jsPDF link coordinates are in the same units as the document (mm)
              const linkX = textX;
              const linkY = textY - 3;
              // Calculate link width to include both text and icon
              const iconWidth = viewDetailsIcon && iconX > 0 ? iconSize + iconSpacing : 0;
              const linkWidth = actualTextWidth + iconWidth;
              const linkHeight = 4;
              doc.link(linkX, linkY, linkWidth, linkHeight, { url: linkData.url });
            }
          } else {
            // Regular cell styling
            doc.setFont('helvetica', isHeader ? 'bold' : 'normal');
            doc.setFontSize(isHeader ? 9 : 8);
            if (isHeader) {
              // White text for header
              doc.setTextColor(255, 255, 255);
            } else {
              doc.setTextColor(68, 68, 68);
            }
            const cellLines = doc.splitTextToSize(cell || '-', colWidths[idx] - 2);
            doc.text(cellLines, xPos + 1, currentY - 2);
          }
          xPos += colWidths[idx];
        });
        
        // Draw borders
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.1);
        xPos = marginLeft;
        cells.forEach((_, idx) => {
          if (idx > 0) {
            doc.line(xPos, rowY, xPos, currentY);
          }
          xPos += colWidths[idx];
        });
        // Don't draw top border if it's a cleared round (already drawn above)
        if (!isCleared || isHeader) {
          doc.line(marginLeft, rowY, pageWidth - marginRight, rowY);
        }
        doc.line(marginLeft, currentY, pageWidth - marginRight, currentY);
        
        currentY += rowHeight;
      };

      // Helper function to add KPI box
      const addKPIBox = (label: string, value: string, x: number, y: number, width: number, height: number) => {
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.2);
        doc.roundedRect(x, y, width, height, 2, 2, 'FD');
        
        // Label - center aligned
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(107, 114, 128);
        const labelLines = doc.splitTextToSize(label, width - 4);
        const boxCenterX = x + width / 2;
        let labelY = y + 4;
        labelLines.forEach((line: string) => {
          const lineWidth = doc.getTextWidth(line);
          const lineX = boxCenterX - lineWidth / 2; // Center each line
          doc.text(line, lineX, labelY);
          labelY += 3; // Line height
        });
        
        // Value - center aligned
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        
        // For VIOLATIONS, apply color based on value
        if (label.toUpperCase() === 'VIOLATIONS') {
          if (value.toUpperCase() === 'NO') {
            doc.setTextColor(0, 166, 62); // #00A63E - green
          } else if (value.toUpperCase() === 'YES') {
            doc.setTextColor(202, 53, 0); // #CA3500 - red (matching Risks color)
          } else {
            doc.setTextColor(16, 24, 40); // Default color
          }
        } else {
          doc.setTextColor(16, 24, 40); // Default color for other KPIs
        }
        
        const valueLines = doc.splitTextToSize(value, width - 4);
        let valueY = y + height - 3;
        // Draw from bottom up for value
        for (let i = valueLines.length - 1; i >= 0; i--) {
          const line = valueLines[i];
          const lineWidth = doc.getTextWidth(line);
          const lineX = boxCenterX - lineWidth / 2; // Center each line
          doc.text(line, lineX, valueY);
          valueY -= 4; // Line height
        }
      };

      // ========== HEADER SECTION ==========
          checkNewPage(30);
      const headerStartY = currentY;
      
      // Company Logo - beside "Candidate Evaluation Report"
      const logoSize = 8; // Logo size in mm
      const logoX = marginLeft;
      const logoY = currentY;
      
      // Add company logo if available, otherwise use placeholder
      if (companyLogoDataUrl) {
        try {
          doc.addImage(companyLogoDataUrl, 'PNG', logoX, logoY, logoSize, logoSize);
        } catch (e) {
          // If image fails to load, use placeholder
          doc.setFillColor(34, 197, 94); // Green color
          doc.rect(logoX, logoY, logoSize, logoSize, 'F');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(12);
          doc.setTextColor(255, 255, 255);
          const loginData: any = this.userService.getLoginData();
          const companyInitial = this.companyName?.charAt(0)?.toUpperCase() || 'H';
          doc.text(companyInitial, logoX + logoSize / 2 - 2, logoY + logoSize / 2 + 2);
        }
          } else {
        // Use placeholder with company initial
        doc.setFillColor(34, 197, 94); // Green color
        doc.rect(logoX, logoY, logoSize, logoSize, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(12);
        doc.setTextColor(255, 255, 255);
        const companyInitial = this.companyName?.charAt(0)?.toUpperCase() || 'H';
        doc.text(companyInitial, logoX + logoSize / 2 - 2, logoY + logoSize / 2 + 2);
      }
      
      // Main title "Candidate Evaluation Report" - beside logo
                  doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
                  doc.setTextColor(16, 24, 40);
      const headerTitleX = logoX + logoSize + 5;
      const headerTitleY = currentY + 5;
      doc.text('Candidate Evaluation Report', headerTitleX, headerTitleY);
      
      // Subtitle "AI-Powered Evaluation Summary" - under Candidate Evaluation Report, aligned right and down
      const subtitleY = headerTitleY + 6; // Move down from title
                  doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(107, 114, 128);
      doc.text('AI-Powered Evaluation Summary', headerTitleX, subtitleY); // Align with title, not logo
      
      // Date and Confidential Document on the right - align with subtitle
      const dateText = `Generated: ${new Date().toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: 'numeric' })}`;
      const confidentialText = 'Confidential Document';
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(107, 114, 128);
      const dateWidth = doc.getTextWidth(dateText);
      doc.text(dateText, pageWidth - marginRight - dateWidth, subtitleY - 2);
      doc.text(confidentialText, pageWidth - marginRight - dateWidth, subtitleY + 3);
      
      // Border-bottom: 2px solid #101828 under Confidential Document
      currentY = subtitleY + 5;
      doc.setDrawColor(16, 24, 40); // #101828
      doc.setLineWidth(0.53); // 2px in mm
      doc.line(marginLeft, currentY, pageWidth - marginRight, currentY);
      currentY += 3;

      // ========== CANDIDATE INFORMATION & CURRENT JOB APPLICATION (Side-by-side boxes) ==========
      checkNewPage(40); // Check if we need a new page before drawing boxes
      
      const candidateName = this.candidateDetails?.name || this.appliedListData?.name || 'N/A';
      const currentRole = this.appliedListData?.currentDesignation || 'N/A';
      const experience = this.candidateDetails?.experience || this.appliedListData?.experience || 'N/A';
      
      // Get location - use actual location names from masterData
      let location = 'N/A';
      const getLocationString = (cityID: number | null | undefined, stateID: number | null | undefined, countryID: number | null | undefined): string => {
        if (!this.masterData) return 'N/A';
        
        const locationParts: string[] = [];
        
        // Get city name
        if (cityID && this.masterData.cities) {
          const city = this.masterData.cities.find((c: any) => c.cityID === cityID);
          if (city) {
            locationParts.push(city.cityName);
          }
        }
        
        // Get state name
        if (stateID && this.masterData.states) {
          const state = this.masterData.states.find((s: any) => s.stateID === stateID);
          if (state) {
            locationParts.push(state.stateName);
          }
        }
        
        // Get country name
        if (countryID && this.masterData.countries) {
          const country = this.masterData.countries.find((c: any) => c.countryID === countryID);
          if (country) {
            locationParts.push(country.countryName);
          }
        }
        
        return locationParts.length > 0 ? locationParts.join(', ') : 'N/A';
      };
      
      // Try to get location from appliedListData first (current location from job information)
      if (this.appliedListData?.cityID || this.appliedListData?.stateID || this.appliedListData?.countryID) {
        location = getLocationString(this.appliedListData.cityID, this.appliedListData.stateID, this.appliedListData.countryID);
      } else if (this.candidateDetails?.cityID || this.candidateDetails?.stateID || this.candidateDetails?.countryID) {
        location = getLocationString(this.candidateDetails.cityID, this.candidateDetails.stateID, this.candidateDetails.countryID);
      }
      
      // Calculate box dimensions for side-by-side layout
      const boxSpacing = 10;
      const cardAvailableWidth = pageWidth - marginLeft - marginRight;
      const boxWidth = (cardAvailableWidth - boxSpacing) / 2;
      const boxStartY = currentY;
      
      // Left box: Candidate Information
      const candidateItems = [
        { label: 'Name', value: candidateName },
        { label: 'Current Role', value: currentRole },
        { label: 'Experience', value: `${experience} years` },
        { label: 'Location', value: location }
      ];
      const leftBoxHeight = addCardBox('CANDIDATE INFORMATION', candidateItems, marginLeft, boxStartY, boxWidth);
      
      // Right box: Current Job Application
      const jobItems = [
        { label: 'Job Title', value: this.jobDetails?.title || 'N/A' },
        { label: 'Job ID', value: this.jobDetails?.jobCode || 'N/A' },
        { label: 'Company', value: this.companyName || 'N/A' },
        { label: 'Applied On', value: this.appliedDate || 'N/A' }
      ];
      const rightBoxHeight = addCardBox('CURRENT JOB APPLICATION', jobItems, marginLeft + boxWidth + boxSpacing, boxStartY, boxWidth);
      
      // Move currentY to the bottom of the taller box with proper spacing
      currentY = boxStartY + Math.max(leftBoxHeight, rightBoxHeight) + 12;

      // ========== INTERVIEW PERFORMANCE TABLE ==========
      checkNewPage(20); // Ensure we have space for the section title and table
              doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
              doc.setTextColor(16, 24, 40);
      const performanceTitle = 'INTERVIEW PERFORMANCE - JOB ID ' + (this.jobDetails?.jobCode || 'N/A');
      doc.text(performanceTitle, marginLeft, currentY);
      
      // Add border-bottom: 0.667px solid #99A1AF under the title with gap
      currentY += 4; // Gap after title before border
      doc.setDrawColor(153, 161, 175); // #99A1AF
      doc.setLineWidth(0.177); // 0.667px in mm
      // Draw border line
      doc.line(marginLeft, currentY, pageWidth - marginRight, currentY);
      currentY += 8; // Gap between border and table (increased for more space)
      
      // Table columns: Round, Type, Date, Score, Result, Report
      // Reduced Date and Score widths, increased Result and Report widths equally
      const colWidths = [25, 40, 30, 20, 40, 35];
      
      // Table header
      addTableRow(['Round', 'Type', 'Date', 'Score', 'Result', 'Report'], colWidths, true);
      
      // Collect interview round data
      const interviewRounds: any[] = [];
      let ebotScore = 0;
      let codingScore = 0;
      let avgRating = 0;
      let hasViolations = false;
      let roundsCleared = 0;
      
      if (this.allInterviewRoundDetails && this.allInterviewRoundDetails.length > 0) {
        for (let i = 0; i < this.allInterviewRoundDetails.length; i++) {
          const roundData = this.allInterviewRoundDetails[i];
          const roundNumber = i + 1;
          const roundDate = this.getRoundDate(i) || 'Pending';
          const roundStatus = this.getRoundStatus(i);
          
          let roundType = 'N/A';
          let score = '-';
          let result = 'Pending';
          let report = '-';
          
          if (this.isBotInterview(i)) {
            roundType = 'eBot (MCQ + Proctoring)';
            const interviewScheduleID = roundData?.interviewDetails?.interviewScheduleID;
            if (interviewScheduleID) {
              try {
                const botResult = await firstValueFrom(
                  this.companyService.getbotinterviewdetails(interviewScheduleID)
                );
                const botData = botResult?.data || {};
                if (botData.percentage !== undefined) {
                  score = `${botData.percentage.toFixed(0)}%`;
                  ebotScore = botData.percentage;
                }
                if (botData.overallStatus) {
                  result = botData.overallStatus === 'Passed' ? 'Passed' : 'Failed';
                }
                if (botData.botViolationTracking && botData.botViolationTracking.length > 0) {
                  hasViolations = true;
                }
                report = 'View Details';
              } catch (e) {
                // Bot data not available
              }
            }
          } else if (this.isCodingTestInterview(i)) {
            roundType = 'Coding Test';
            if (roundData?.codingFeedback && roundData.codingFeedback.length > 0) {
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

              if (maxScore > 0) {
                const percentage = (totalScore / maxScore) * 100;
                score = `${percentage.toFixed(0)}%`;
                codingScore = percentage;
              }
            }
            if (roundStatus) {
              result = this.formatStatusDisplayName(roundStatus);
            }
            report = 'View Details';
          } else if (this.isVirtualInterview(i)) {
            roundType = 'Virtual (Technical)';
            if (roundData?.feedback && roundData.feedback.length > 0) {
              let totalRating = 0;
              let ratingCount = 0;
              roundData.feedback.forEach((fb: any) => {
                if (fb.rating !== undefined && fb.rating !== null) {
                  totalRating += fb.rating;
                  ratingCount++;
                }
              });
              if (ratingCount > 0) {
                const avg = totalRating / ratingCount;
                score = `${avg.toFixed(1)}/10`;
                avgRating = avg;
              }
            }
            if (roundStatus) {
              result = this.formatStatusDisplayName(roundStatus);
            }
            report = 'View Details';
          }
          
          // Determine if round should be counted as cleared
          // Only count rounds that are actually passed/completed with positive outcomes
          let isRoundCleared = false;
          if (roundStatus) {
            result = this.formatStatusDisplayName(roundStatus);
            
            // Exclude negative outcomes
            const excludedStatuses = ['Rejected', 'No Show', 'Cancelled By Company', 'Cancelled By Candidate', 'Cancelled By Interviewer'];
            if (excludedStatuses.includes(result)) {
              // Don't count rejected, cancelled, or no-show rounds
              isRoundCleared = false;
            } else {
              // Count rounds as cleared if:
              // 1. Status is Passed, Shortlisted, or Selected (positive outcomes)
              // 2. Status is Interview Completed AND has a valid score
              // 3. Status is Final Review AND has a valid score
              const positiveStatuses = ['Passed', 'Shortlisted', 'Selected'];
              const completedStatuses = ['Interview Completed', 'Final Review'];
              
              const isPositiveStatus = positiveStatuses.includes(result);
              const isCompletedStatus = completedStatuses.includes(result);
              const hasValidScore = score !== '-' && score !== 'N/A' && score !== '' && score !== '0%';
              
              // Also check original status values
              const originalPositiveStatus = ['Selected', 'AppShortlisted'].includes(roundStatus);
              const originalCompletedStatus = ['InterviewCompleted', 'DecisionPending', 'FinalReview', 'FeedbackPending'].includes(roundStatus);
              
              // Count if:
              // 1. Positive status (Passed, Shortlisted, Selected) - always count
              // 2. Completed status (Interview Completed, Final Review) - only if has valid score
              // 3. Has valid score (and not a negative status already excluded above)
              if (isPositiveStatus || originalPositiveStatus) {
                roundsCleared++;
                isRoundCleared = true;
              } else if ((isCompletedStatus || originalCompletedStatus) && hasValidScore) {
                roundsCleared++;
                isRoundCleared = true;
              } else if (hasValidScore) {
                // Has a valid score and not a negative status, count it
                roundsCleared++;
                isRoundCleared = true;
              }
            }
          } else if (score !== '-' && score !== 'N/A' && score !== '' && score !== '0%') {
            // If no status but has a valid non-zero score, consider it cleared
            roundsCleared++;
            isRoundCleared = true;
          }
          
          interviewRounds.push({
            round: `Round ${roundNumber}`,
            type: roundType,
            date: roundDate,
            score: score,
            result: result,
            report: report,
            roundIndex: i,
            interviewId: this.interviewId,
            isCleared: isRoundCleared,
            resultStatus: result
          });
        }
      }
      
      // Add pending rounds
      // Use the actual number of rounds from interview data
      // Use allInterviewRoundDetails.length if available, otherwise use jobDetails.rounds or interviewRounds.length
      const actualRoundsCount = this.allInterviewRoundDetails?.length || interviewRounds.length;
      const totalRounds = Math.max(actualRoundsCount, this.jobDetails?.rounds || actualRoundsCount);
      for (let i = interviewRounds.length; i < totalRounds; i++) {
        const pendingRoundNumber = i + 1;
        interviewRounds.push({
          round: `Round ${pendingRoundNumber}`,
          type: this.getConfiguredRoundTypeForPDF(pendingRoundNumber),
          date: 'Pending',
          score: '-',
          result: 'Pending',
          report: '-',
          isCleared: false,
          resultStatus: 'Pending'
        });
      }
      
      // Add table rows
      interviewRounds.forEach((round: any) => {
        // Construct URL for View Details link if report is "View Details"
        let linkData = undefined;
        if (round.report === 'View Details' && round.interviewId && round.roundIndex !== undefined) {
          // Construct relative URL to view-interview page with round parameter
          const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
          const url = `${baseUrl}/company/view-interview/${round.interviewId}?round=${round.roundIndex}`;
          linkData = { url: url };
        }
        addTableRow(
          [round.round, round.type, round.date, round.score, round.result, round.report], 
          colWidths, 
          false, 
          linkData, 
          round.resultStatus || round.result, 
          round.isCleared || false, 
          viewDetailsIconDataUrl
        );
      });
      
      currentY += 5;

      // ========== KEY PERFORMANCE INDICATORS ==========
              doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
              doc.setTextColor(16, 24, 40);
      const kpiTitle = 'KEY PERFORMANCE INDICATORS';
      doc.text(kpiTitle, marginLeft, currentY);
      
      // Add border-bottom: 0.667px solid #99A1AF under the title
      currentY += 3;
      doc.setDrawColor(153, 161, 175); // #99A1AF
      doc.setLineWidth(0.177); // 0.667px in mm
      doc.line(marginLeft, currentY, pageWidth - marginRight, currentY);
      currentY += 5;
      
      // Calculate box width for 5 KPIs in a single row
      const kpiSpacing = 8;
      const totalSpacing = kpiSpacing * 4; // 4 gaps between 5 boxes
      const kpiBoxWidth = (pageWidth - marginLeft - marginRight - totalSpacing) / 5;
      const kpiBoxHeight = 15;
      let kpiX = marginLeft;
      const kpiY = currentY;
      
      // All 5 KPIs in a single row - all labels in all caps
      addKPIBox('EBOT SCORE', ebotScore > 0 ? `${ebotScore.toFixed(0)}%` : 'N/A', kpiX, kpiY, kpiBoxWidth, kpiBoxHeight);
      kpiX += kpiBoxWidth + kpiSpacing;
      
      addKPIBox('CODING SCORE', codingScore > 0 ? `${codingScore.toFixed(0)}%` : 'N/A', kpiX, kpiY, kpiBoxWidth, kpiBoxHeight);
      kpiX += kpiBoxWidth + kpiSpacing;
      
      addKPIBox('VIOLATIONS', hasViolations ? 'Yes' : 'No', kpiX, kpiY, kpiBoxWidth, kpiBoxHeight);
      kpiX += kpiBoxWidth + kpiSpacing;
      
      addKPIBox('ROUNDS CLEARED', `${roundsCleared}/${totalRounds}`, kpiX, kpiY, kpiBoxWidth, kpiBoxHeight);
      kpiX += kpiBoxWidth + kpiSpacing;
      
      // Calculate overall fit, capped at 100%
      const overallFit = totalRounds > 0 ? Math.min(100, Math.round((roundsCleared / totalRounds) * 100)) : 0;
      addKPIBox('OVERALL FIT', `${overallFit}%`, kpiX, kpiY, kpiBoxWidth, kpiBoxHeight);
      currentY += kpiBoxHeight + 8;

      // ========== 5. FINAL HIRING VERDICT (Complete Section in Container Box) ==========
      const recommendation = overallFit >= 75 ? 'Hire Recommended' : overallFit >= 50 ? 'Consider' : 'Not Recommended';
      const fitAssessment = overallFit >= 75 ? 'Excellent' : overallFit >= 50 ? 'Good' : 'Fair';
      
      // Main container box dimensions (converting from px to mm: 1px ≈ 0.264583mm)
      const containerPadding = 24 * 0.264583; // 24px padding
      const containerGap = 16 * 0.264583; // 16px gap
      const containerBorderWidth = 4 * 0.264583; // 4px border
      const containerBorderRadius = 10 * 0.264583; // 10px border radius
      const containerStartY = currentY;
      const containerWidth = pageWidth - marginLeft - marginRight;
      
      // Estimate container height first (will recalculate after content)
      let estimatedHeight = 100;
      
      // Check if we have enough space on current page
      if (currentY + estimatedHeight > pageHeight - 20) {
        // Reduce estimated height to fit on page
        estimatedHeight = Math.min(estimatedHeight, pageHeight - currentY - 25);
      }
      
      // Draw main container box with green border and light green background (will redraw with correct height later)
      doc.setFillColor(240, 253, 244); // #F0FDF4
      doc.setDrawColor(0, 166, 62); // #00A63E
      doc.setLineWidth(containerBorderWidth);
      doc.roundedRect(marginLeft, containerStartY, containerWidth, estimatedHeight, containerBorderRadius, containerBorderRadius, 'FD');
      
      // Content starts inside container with padding
      let contentY = containerStartY + containerPadding;
      const contentX = marginLeft + containerPadding;
      const contentWidth = containerWidth - (containerPadding * 2);
      
      // 1. FINAL HIRING VERDICT Title and Overall Fit Assessment Label (Same line)
      const titleRowY = contentY;
                doc.setFont('helvetica', 'bold');
      doc.setFontSize(12); // 16px ≈ 12pt
      doc.setTextColor(16, 24, 40); // #101828
      doc.text('FINAL HIRING VERDICT', contentX, titleRowY);
      
      // Overall Fit Assessment label on the right
      doc.setFont('helvetica', 'normal');
                doc.setFontSize(10);
      doc.setTextColor(107, 114, 128);
      const fitLabelText = 'Overall Fit Assessment';
      const fitLabelWidth = doc.getTextWidth(fitLabelText);
      doc.text(fitLabelText, contentX + contentWidth - fitLabelWidth, titleRowY);
      contentY += 6.35; // Line height 24px = ~6.35mm
      
      // 2. Hire Recommended Box and Excellent Box (Side by side on same line with minimal width)
      const verdictRowY = contentY;
      const verdictBoxSpacing = 10; // Space between boxes
      const recBoxHeight = 10; // Approximate height
      const fitBoxHeight = 10; // Same height
      
      // Calculate minimal widths based on text
                  doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      const recTextWidth = doc.getTextWidth(recommendation);
      const fitTextWidth = doc.getTextWidth(fitAssessment);
      const recBoxWidth = recTextWidth + 20; // Text width + padding
      const fitBoxWidth = fitTextWidth + 20; // Text width + padding
      
      // Left: Hire Recommended Box
      doc.setFillColor(220, 252, 231); // Light green background
      doc.setDrawColor(34, 197, 94); // Green border
      doc.setLineWidth(0.5);
      doc.roundedRect(contentX, verdictRowY, recBoxWidth, recBoxHeight, 2, 2, 'FD');
      doc.setTextColor(1, 102, 48); // #016630
      doc.text(recommendation, contentX + (recBoxWidth - recTextWidth) / 2, verdictRowY + recBoxHeight / 2 + 2);
      
      // Right: Excellent/Fair box (aligned to right)
      const fitBoxX = contentX + contentWidth - fitBoxWidth;
      doc.setFillColor(34, 197, 94); // #00A63E
      doc.setDrawColor(34, 197, 94);
      doc.setLineWidth(0.5);
      doc.roundedRect(fitBoxX, verdictRowY, fitBoxWidth, fitBoxHeight, 2, 2, 'FD');
      doc.setTextColor(255, 255, 255); // White
      doc.text(fitAssessment, fitBoxX + (fitBoxWidth - fitTextWidth) / 2, verdictRowY + fitBoxHeight / 2 + 2);
      contentY = verdictRowY + recBoxHeight + containerGap;

      // 4. AI SYSTEM RECOMMENDATION Box
      const aiRecTitleY = contentY;
                    doc.setFont('helvetica', 'bold');
      doc.setFontSize(9); // 12px ≈ 9pt
      doc.setTextColor(54, 65, 83); // #364153
      doc.text('AI SYSTEM RECOMMENDATION:', contentX, aiRecTitleY);
      contentY += 5; // Space after title
      
      let recommendationText = 'Candidate has ';
      if (roundsCleared === totalRounds) {
        recommendationText += 'passed all technical rounds with strong coding and UI fundamentals. ';
      } else if (roundsCleared > 0) {
        recommendationText += `passed ${roundsCleared} out of ${totalRounds} rounds. `;
      }
      
      if (codingScore > 80) {
        recommendationText += 'Demonstrated excellent problem-solving abilities and system design thinking. ';
      }
      
      if (avgRating > 8) {
        recommendationText += 'Communication skills are exceptional and cultural fit is strong. ';
      }
      
      if (recommendation === 'Hire Recommended') {
        recommendationText += 'Recommended for final HR discussion and offer preparation.';
            } else {
        recommendationText += 'Further evaluation recommended.';
      }
      
      // Calculate AI recommendation box height
                    doc.setFont('helvetica', 'normal');
      doc.setFontSize(9); // 12px ≈ 9pt
      const aiRecLines = doc.splitTextToSize(recommendationText, contentWidth - 13.54); // 18px padding each side
      const aiRecBoxHeight = aiRecLines.length * 5.16 + 4.77; // 19.5px line height + 2px padding
      const aiRecBoxY = contentY;
      
      // Draw AI recommendation box
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(0, 166, 62); // #00A63E border
      doc.setLineWidth(0.53); // 2px border
      doc.roundedRect(contentX, aiRecBoxY, contentWidth, aiRecBoxHeight, 1.06, 1.06, 'FD'); // 4px border radius
      
      // Add text inside AI recommendation box
      doc.setTextColor(16, 24, 40); // #101828
      doc.text(aiRecLines, contentX + 6.77, aiRecBoxY + 4.77);
      contentY = aiRecBoxY + aiRecBoxHeight + containerGap;

      // 5. KEY STRENGTHS & RISKS / GAPS (Side-by-side)
      const strengthsBoxSpacing = containerGap;
      const strengthsBoxWidth = (contentWidth - strengthsBoxSpacing) / 2;
      const strengthsStartY = contentY;
      
      // Collect strengths
      const strengths: string[] = [];
      if (codingScore > 80) {
        strengths.push('Strong technical foundation in React, Node.js, and modern JavaScript');
      }
      if (codingScore > 85) {
        const codingPercent = codingScore.toFixed(0);
        strengths.push(`Excellent problem-solving demonstrated in coding assessment (${codingPercent}%)`);
      }
      if (avgRating > 8) {
        strengths.push('Great communication and articulation in virtual interview');
      }
      if (!hasViolations) {
        strengths.push('No proctoring violations - high integrity throughout process');
      }
      
      if (strengths.length === 0) {
        strengths.push('Candidate shows potential for growth');
      }
      
      // Calculate strengths box height based on wrapped text
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      const strengthTextWidth = strengthsBoxWidth - 6.72; // Box width minus padding
      const strengthIconHeight = 5.3; // Icon height in mm (icon and text are on same line)
      const gap11px_strength = 11 * 0.264583; // 11px gap in mm
      const topPadding = 2.5; // Reduced top padding for tighter layout
      const bottomPadding = 0.18; // 0.667px padding bottom
      
      // Calculate total height: top padding + icon (with text on same line) + gap + content + bottom padding
      const titleSectionHeight = strengthIconHeight; // Icon and text are aligned on same line
      let contentHeight = 0;
      strengths.forEach((strength) => {
        const strengthText = `• ${strength}`;
        const strengthLines = doc.splitTextToSize(strengthText, strengthTextWidth);
        contentHeight += strengthLines.length * 4.5;
      });
      const strengthsBoxHeight = topPadding + titleSectionHeight + gap11px_strength + contentHeight + bottomPadding;
      
      // Left box: Key Strengths
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(123, 241, 168); // #7BF1A8
      doc.setLineWidth(0.18); // 0.667px
      doc.roundedRect(contentX, strengthsStartY, strengthsBoxWidth, strengthsBoxHeight, 1.06, 1.06, 'FD'); // 4px radius
      
      // Load and add Key Strength SVG icon - align icon and text on same line
      const keyStrengthIconY = strengthsStartY + topPadding; // Use topPadding for consistent spacing
      const iconCenterY = keyStrengthIconY + strengthIconHeight / 2; // Center of icon vertically
      try {
        const keyStrengthImg = new Image();
        keyStrengthImg.crossOrigin = 'anonymous';
        keyStrengthImg.src = 'assets/images-v2/Key Strength.svg';
        await new Promise<void>((resolve) => {
          const timeout = setTimeout(() => resolve(), 500);
          keyStrengthImg.onload = () => {
            clearTimeout(timeout);
            try {
              const canvas = document.createElement('canvas');
              canvas.width = 20;
              canvas.height = 20;
              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.drawImage(keyStrengthImg, 0, 0, 20, 20);
                const imgData = canvas.toDataURL('image/png');
                doc.addImage(imgData, 'PNG', contentX + 3.36, keyStrengthIconY, strengthIconHeight, strengthIconHeight);
              }
            } catch (e) {
              // Continue if image fails
            }
            resolve();
          };
          keyStrengthImg.onerror = () => {
            clearTimeout(timeout);
            resolve();
          };
        });
                } catch (e) {
        // Continue if image fails
      }
      
      // Key Strengths title - align text baseline with icon center, with proper spacing
                doc.setFont('helvetica', 'bold');
      doc.setFontSize(9); // 12px ≈ 9pt
      doc.setTextColor(0, 130, 54); // #008236
      const titleY = iconCenterY; // Text baseline aligned with icon center
      const iconTextSpacing = 1.5; // Reduced spacing between icon and text (in mm)
      doc.text('Key Strengths', contentX + 3.36 + strengthIconHeight + iconTextSpacing, titleY);
      // Gap of 11px between title and content
      // Icon bottom is at keyStrengthIconY + strengthIconHeight, then add 11px gap
      const iconBottomY = keyStrengthIconY + strengthIconHeight;
      const gap11px_title = 15 * 0.264583; // Convert 11px to mm
      let strengthY = iconBottomY + gap11px_title;
      
      // Strengths list with proper text wrapping
                    doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
                    doc.setTextColor(16, 24, 40);
      strengths.forEach((strength) => {
        const strengthText = `• ${strength}`;
        const strengthLines = doc.splitTextToSize(strengthText, strengthTextWidth);
        doc.text(strengthLines, contentX + 3.36, strengthY);
        strengthY += strengthLines.length * 4.5;
      });
      
      // Collect risks
      const risks: string[] = [];
      if (codingScore < 70 && codingScore > 0) {
        risks.push('Limited experience with Python and advanced backend systems');
      }
      if (overallFit < 75) {
        risks.push('Some rounds need improvement');
      }
      if (risks.length === 0) {
        risks.push('No significant risks identified');
      }
      
      // Calculate risks box height based on wrapped text
                    doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      const riskTextWidth = strengthsBoxWidth - 6.72; // Box width minus padding
      const riskIconHeight = 5.3; // Icon height in mm (icon and text are on same line)
      const riskGap11px = 11 * 0.264583; // 11px gap in mm
      const riskTopPadding = 2.5; // Reduced top padding for tighter layout
      const riskBottomPadding = 0.18; // 0.667px padding bottom
      
      // Calculate total height: top padding + icon (with text on same line) + gap + content + bottom padding
      const riskTitleSectionHeight = riskIconHeight; // Icon and text are aligned on same line
      let riskContentHeight = 0;
      risks.forEach((risk) => {
        const riskText = `• ${risk}`;
        const riskLines = doc.splitTextToSize(riskText, riskTextWidth);
        riskContentHeight += riskLines.length * 4.5;
      });
      const risksBoxHeight = Math.max(
        riskTopPadding + riskTitleSectionHeight + riskGap11px + riskContentHeight + riskBottomPadding,
        strengthsBoxHeight
      );
      
      // Right box: Risks / Gaps
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(255, 184, 106); // #FFB86A
      doc.setLineWidth(0.18); // 0.667px
      doc.roundedRect(contentX + strengthsBoxWidth + strengthsBoxSpacing, strengthsStartY, strengthsBoxWidth, risksBoxHeight, 1.06, 1.06, 'FD'); // 4px radius
      
      // Load and add Risks SVG icon - align icon and text on same line
      const risksIconY = strengthsStartY + riskTopPadding; // Use riskTopPadding for consistent spacing
      const riskIconCenterY = risksIconY + riskIconHeight / 2; // Center of icon vertically
      try {
        const risksImg = new Image();
        risksImg.crossOrigin = 'anonymous';
        risksImg.src = 'assets/images-v2/Risks.svg';
        await new Promise<void>((resolve) => {
          const timeout = setTimeout(() => resolve(), 500);
          risksImg.onload = () => {
            clearTimeout(timeout);
            try {
              const canvas = document.createElement('canvas');
              canvas.width = 20;
              canvas.height = 20;
              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.drawImage(risksImg, 0, 0, 20, 20);
                const imgData = canvas.toDataURL('image/png');
                doc.addImage(imgData, 'PNG', contentX + strengthsBoxWidth + strengthsBoxSpacing + 3.36, risksIconY, riskIconHeight, riskIconHeight);
              }
            } catch (e) {
              // Continue if image fails
            }
            resolve();
          };
          risksImg.onerror = () => {
            clearTimeout(timeout);
            resolve();
          };
        });
                } catch (e) {
        // Continue if image fails
      }
      
      // Risks / Gaps title - align text baseline with icon center, with proper spacing
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9); // 12px ≈ 9pt
      doc.setTextColor(202, 53, 0); // #CA3500
      const riskTitleY = riskIconCenterY; // Text baseline aligned with icon center
      const riskIconTextSpacing = 1.5; // Reduced spacing between icon and text (in mm)
      doc.text('Risks / Gaps', contentX + strengthsBoxWidth + strengthsBoxSpacing + 3.36 + riskIconHeight + riskIconTextSpacing, riskTitleY);
      // Gap of 11px between title and content
      // Icon bottom is at risksIconY + riskIconHeight, then add 11px gap
      const riskIconBottomY = risksIconY + riskIconHeight;
      const gap11px_risk = 15 * 0.264583; // Convert 11px to mm
      let riskY = riskIconBottomY + gap11px_risk;
      
      // Risks list with proper text wrapping
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(16, 24, 40);
      risks.forEach((risk) => {
        const riskText = `• ${risk}`;
        const riskLines = doc.splitTextToSize(riskText, riskTextWidth);
        doc.text(riskLines, contentX + strengthsBoxWidth + strengthsBoxSpacing + 3.36, riskY);
        riskY += riskLines.length * 4.5;
      });
      
      // Calculate final container height - include extra space at bottom (empty area)
      const contentBottomY = Math.max(strengthsStartY + strengthsBoxHeight, strengthsStartY + risksBoxHeight);
      const extraBottomSpace = 40; // Extra space for the empty area at bottom (where yellow line is)
      const finalContentHeight = contentBottomY - containerStartY + containerPadding + extraBottomSpace;
      
      // Check if container fits on current page, if not, reduce spacing or adjust
      const availableSpace = pageHeight - containerStartY - 20; // 20mm margin at bottom
      let actualContainerHeight = finalContentHeight;
      if (actualContainerHeight > availableSpace && containerStartY > 50) {
        // If we're not on first page and container is too tall, reduce it
        actualContainerHeight = Math.min(actualContainerHeight, availableSpace - 5);
      }
      
      // Extend the container if needed - only fill and border the additional area
      // Don't redraw the entire container as it will cover the content
      if (actualContainerHeight > estimatedHeight) {
        const additionalHeight = actualContainerHeight - estimatedHeight;
        
        // Fill the additional bottom area with background color
        // Start fill slightly above the junction to cover the initial container's bottom border
        doc.setFillColor(240, 253, 244); // #F0FDF4
        const fillStartY = containerStartY + estimatedHeight - containerBorderWidth; // Cover the initial bottom border
        const fillHeight = additionalHeight + containerBorderWidth;
        doc.rect(marginLeft, fillStartY, containerWidth, fillHeight, 'F');
        
        // Draw border for the extended area - bottom border and vertical extensions
        // Start vertical borders from above the rounded corner to ensure seamless connection
        doc.setDrawColor(0, 166, 62); // #00A63E
        doc.setLineWidth(containerBorderWidth);
        // Draw the new bottom border
        doc.line(marginLeft, containerStartY + actualContainerHeight, marginLeft + containerWidth, containerStartY + actualContainerHeight);
        // Draw right border extension - start from above the rounded corner for seamless connection
        // The rounded corner starts at estimatedHeight - borderRadius, so start the line from there
        const verticalStartY = containerStartY + estimatedHeight - containerBorderRadius;
        doc.line(marginLeft + containerWidth, verticalStartY, marginLeft + containerWidth, containerStartY + actualContainerHeight);
        // Draw left border extension - start from above the rounded corner for seamless connection
        doc.line(marginLeft, verticalStartY, marginLeft, containerStartY + actualContainerHeight);
      }
      
      currentY = containerStartY + actualContainerHeight + 10;

      // ========== FOOTER ==========
      const footerY = pageHeight - 15;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(107, 114, 128);
      doc.text('Generated by Hiperbrain AI Hiring Platform | Confidential - For Internal Use Only', marginLeft, footerY);
      doc.text('© 2026 Hiperbrain. All rights reserved.', pageWidth - marginRight - doc.getTextWidth('© 2026 Hiperbrain. All rights reserved.'), footerY + 4);

      // Return PDF as base64 string
      const pdfBase64 = doc.output('datauristring').split(',')[1];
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
      const convertedDate = this.convertUtcDateToUserTimezone(roundData.interviewDetails.inteviewDate, this.userUtcOffset);
      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const day = convertedDate.getUTCDate();
      const month = monthNames[convertedDate.getUTCMonth()];
      const year = convertedDate.getUTCFullYear();
      return `${day} ${month}, ${year}`;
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
      this.userUtcOffset = this.availabilityService.currentUtcOffset || this.userUtcOffset || '+00:00';
      return this.convertUtcTimeToApiTimezone(
        roundData.interviewDetails.inteviewDate,
        roundData.interviewDetails.startTime
      );
    }
    return null;
  }
  getRoundEndTime(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.interviewDetails?.endTime && roundData?.interviewDetails?.inteviewDate) {
      this.userUtcOffset = this.availabilityService.currentUtcOffset || this.userUtcOffset || '+00:00';
      return this.convertUtcTimeToApiTimezone(
        roundData.interviewDetails.inteviewDate,
        roundData.interviewDetails.endTime
      );
    }
    return null;
  }
  getRoundActualStartTime(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.interviewDetails?.actualStartTime) {
      try {
        let utcDateString = roundData.interviewDetails.actualStartTime;
        
        if (!utcDateString.endsWith('Z') && !utcDateString.match(/[+-]\d{2}:\d{2}$/)) {
          if (utcDateString.includes('T')) {
            utcDateString = utcDateString.endsWith('Z') ? utcDateString : utcDateString + 'Z';
          }
        }
        
        const utcDate = new Date(utcDateString);
        if (isNaN(utcDate.getTime())) {
          return null;
        }
        
        const offsetMinutes = this.parseUtcOffsetToMinutes(this.userUtcOffset || '+00:00');
        const timeInApiTz = new Date(utcDate.getTime() + offsetMinutes * 60 * 1000);
        
        const hours = timeInApiTz.getUTCHours();
        const minutes = timeInApiTz.getUTCMinutes();
        
        const hoursStr = String(hours).padStart(2, '0');
        const minutesStr = String(minutes).padStart(2, '0');
        
        return `${hoursStr}:${minutesStr}`;
      } catch (error) {
        console.error('Error converting actualStartTime:', error);
        return null;
      }
    }
    return null;
  }
  getRoundActualEndTime(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (roundData?.interviewDetails?.actualEndTime) {
      try {
        let utcDateString = roundData.interviewDetails.actualEndTime;
        
        if (!utcDateString.endsWith('Z') && !utcDateString.match(/[+-]\d{2}:\d{2}$/)) {
          if (utcDateString.includes('T')) {
            utcDateString = utcDateString.endsWith('Z') ? utcDateString : utcDateString + 'Z';
          }
        }
        
        const utcDate = new Date(utcDateString);
        if (isNaN(utcDate.getTime())) {
          return null;
        }
        
        const offsetMinutes = this.parseUtcOffsetToMinutes(this.userUtcOffset || '+00:00');
        const timeInApiTz = new Date(utcDate.getTime() + offsetMinutes * 60 * 1000);
        
        const hours = timeInApiTz.getUTCHours();
        const minutes = timeInApiTz.getUTCMinutes();
        
        const hoursStr = String(hours).padStart(2, '0');
        const minutesStr = String(minutes).padStart(2, '0');
        
        return `${hoursStr}:${minutesStr}`;
      } catch (error) {
        console.error('Error converting actualEndTime:', error);
        return null;
      }
    }
    return null;
  }
  isVirtualInterview(roundIndex: number): boolean {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    return roundData?.interviewDetails?.interviewType === 2;
  }
  isTelephonicInterview(roundIndex: number): boolean {
    return this.getRoundInterviewType(roundIndex) === 'Telephonic';
  }
  /**
   * Returns the recording URL for a telephonic round when present in the response.
   * Recording is an audio file (e.g. .wav from call recording). Supports both
   * round-level `recording` and `interviewDetails.recording` from API.
   */
  getRoundRecordingUrl(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    if (!roundData || !this.isTelephonicInterview(roundIndex)) return null;
    const url =
      (typeof roundData.recording === 'string' && roundData.recording.trim() !== ''
        ? roundData.recording
        : null) ??
      (typeof roundData?.interviewDetails?.recording === 'string' && roundData.interviewDetails.recording.trim() !== ''
        ? roundData.interviewDetails.recording
        : null);
    return url ? url.trim() : null;
  }
  /** True when the round is telephonic and has a recording URL in the response (audio file). */
  hasTelephonicRecording(roundIndex: number): boolean {
    return this.getRoundRecordingUrl(roundIndex) != null;
  }
  /** Safe URL for <audio> element (telephonic call recording). Use in template for [src]. */
  getRoundRecordingSafeUrl(roundIndex: number): SafeResourceUrl | null {
    const url = this.getRoundRecordingUrl(roundIndex);
    return url ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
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
    if (this.isTelephonicInterview(roundIndex)) return false;
    const roundData = this.allInterviewRoundDetails?.[ roundIndex ];
    return !!(
      roundData?.interviewDetails?.interviewScheduleID &&
      !this.roundsWithoutVideos.has(roundData.interviewDetails.interviewScheduleID)
    );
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
    const dateToUse = roundData?.interviewDetails?.actualEndTime || shortlistDetail?.shortListedDate;
    
    if (dateToUse) {
      try {
        this.userUtcOffset = this.availabilityService.currentUtcOffset || this.userUtcOffset || '+00:00';
        
        let utcDateString = String(dateToUse).trim();
        
        if (!utcDateString.endsWith('Z') && !utcDateString.match(/[+-]\d{2}:\d{2}$/)) {
          if (utcDateString.includes('T')) {
            utcDateString = utcDateString + 'Z';
          } else {
            utcDateString = utcDateString + 'T00:00:00Z';
          }
        }
        
        const utcDate = new Date(utcDateString);
        if (isNaN(utcDate.getTime())) {
          return null;
        }
        
        const offsetMinutes = this.parseUtcOffsetToMinutes(this.userUtcOffset || '+00:00');
        
        const timeInUserTz = new Date(utcDate.getTime() + offsetMinutes * 60 * 1000);
        
        const day = timeInUserTz.getUTCDate();
        const month = timeInUserTz.getUTCMonth();
        const year = timeInUserTz.getUTCFullYear();
        const hours = timeInUserTz.getUTCHours();
        const minutes = timeInUserTz.getUTCMinutes();
        const seconds = timeInUserTz.getUTCSeconds();
        
        // Format date and time
        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        const dayStr = day.toString().padStart(2, '0');
        const monthStr = monthNames[month];
        const timeStr = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        return `${dayStr} ${monthStr}, ${year}, ${timeStr}`;
      } catch (error) {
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
 
  getFormattedSkillExperience(skill: any): string {
    if (!skill) return '';
    const totalMonths = typeof skill.yearsOfExperience === 'number' ? skill.yearsOfExperience : parseInt(skill.yearsOfExperience, 10) || 0;
    const decimalYears = totalMonths / 12;
    const value = +(decimalYears).toFixed(1);
    return `${value} yrs`;
  }
  applyMonthsToYearAndMonths(months: any): string {
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    const decimal = +(years + remainingMonths / 12).toFixed(1);
    return `${decimal} yrs`;
  }
  formatSkillYearsOfExperience(years: number): string {
    const value = typeof years === 'number' ? +(years).toFixed(1) : years;
    return `${value} yrs`;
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
    return name
      .split(' ')
      .filter(n => n && n !== 'undefined' && n !== 'null')
      .map(n => n.charAt(0))
      .join('')
      .toUpperCase()
      .substring(0, 2) || '?';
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
  openCallRecordingPopup(roundIndex: number): void {
    this.callRecordingPopupRoundIndex = roundIndex;
  }
  closeCallRecordingPopup(): void {
    this.callRecordingPopupRoundIndex = null;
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
    // Use candidateID from query params (userID from API) if available, otherwise wait for candidateDetails
    const userIDToUse = this.candidateID || this.candidateDetails?.userID;
    if (!userIDToUse) {
      setTimeout(() => this.getAppliedListData(), 500);
      return;
    }
    this.spinnerService.showLoading();
    this.isAppliedListDataLoaded = false;
    
    // Get jobPostID from query params (use take(1) to avoid subscription leaks)
    firstValueFrom(this.route.queryParams).then((params: any) => {
      const jobPostIDFromParams = params.jobPostID ? Number(params.jobPostID) : null;
      const jobCode = params.jobCode || params.jobPosCode;
      
      this.candidateService.getCandidateDataById(userIDToUse).subscribe({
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
            
            // Fetch match analysis - try multiple sources for jobPostID
            // Wait a bit for jobDetails to be set from getInterviewDetails (if it's running in parallel)
            setTimeout(() => {
              let jobPostID = this.jobDetails?.jobPostID || jobPostIDFromParams;
              
              // If still no jobPostID, try to get it from applied jobs
              if (!jobPostID && jobCode && userIDToUse) {
                const appliedJobsPayload = {
                  userId: userIDToUse,
                  pageSize: 100,
                  pageNumber: 1,
                  startDate: null,
                  endDate: null
                };
                this.candidateService.getAppliedJobs(appliedJobsPayload).subscribe({
                  next: (appliedJobsResponse: any) => {
                    if (appliedJobsResponse?.success && appliedJobsResponse?.data?.searchJobDataList) {
                      const matchingJob = appliedJobsResponse.data.searchJobDataList.find(
                        (job: any) => job.jobCode === jobCode
                      );
                      if (matchingJob?.jobPostID && userIDToUse) {
                        // Use the userID from query params (which is the userID from the API response)
                        this.fetchMatchAnalysis(userIDToUse, matchingJob.jobPostID);
                      }
                    }
                  },
                  error: () => {
                    // Silently fail - match analysis is optional
                  }
                });
              } else if (userIDToUse && jobPostID) {
                // Use the userID from query params (which is the userID from the API response)
                this.fetchMatchAnalysis(userIDToUse, jobPostID);
              }
            }, 500);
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
    }).catch(() => {
      // If queryParams fails, still try to load candidate data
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
            
            // Try to fetch match analysis after jobDetails is loaded
            setTimeout(() => {
              if (this.jobDetails?.jobPostID && this.appliedListData?.userID) {
                this.fetchMatchAnalysis(this.appliedListData.userID, this.jobDetails.jobPostID);
              }
            }, 1000);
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
    });
  }
  fetchMatchAnalysis(userID: number, jobPostID: number): void {
    this.companyService.getJobMatch(userID, jobPostID).subscribe({
      next: (response: any) => {
        if (response?.success && response?.data) {
          try {
            // Parse the string data if it's a string
            const dataStr = typeof response.data === 'string' ? response.data : JSON.stringify(response.data);
            this.matchAnalysisData = JSON.parse(dataStr);
          } catch (error) {
            // If parsing fails, try to use the data directly
            this.matchAnalysisData = response.data;
          }
        } else {
          this.matchAnalysisData = null;
        }
      },
      error: (error: any) => {
        this.matchAnalysisData = null;
      }
    });
  }

  /**
   * Get color class based on match percentage
   * @param percentage - The match percentage (0-100)
   * @returns CSS class name: 'low-match' (0-40%), 'medium-match' (41-70%), 'high-match' (71-100%)
   */
  getMatchColorClass(percentage: number): string {
    if (percentage >= 71) {
      return 'high-match';
    } else if (percentage >= 41) {
      return 'medium-match';
    } else {
      return 'low-match';
    }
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
    firstValueFrom(this.route.queryParams).then((params: any) => {
      const jobCode = params.jobCode || params.jobPosCode;
      const jobPostIDFromParams = params.jobPostID ? Number(params.jobPostID) : null;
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
          // If no matching job found but we have jobPostID from params, use that
          if (!matchingJob?.jobPostID && jobPostIDFromParams) {
            matchingJob = { jobPostID: jobPostIDFromParams, jobCode: jobCode };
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
                    formattedAppliedDate = this.formatDateInUserTimezone(matchingJob.appliedDate, this.userUtcOffset);
                    this.appliedDate = formattedAppliedDate;
                    if (this.appliedDate === 'N/A') {
                      formattedAppliedDate = 'N/A';
                      this.appliedDate = 'N/A';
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
                        this.jobPostInterviewDetails = jobData.data.jobPostInterviewDetails || [];
                        setTimeout(() => {
                          this.calculateDynamicHeight();
                        }, 200);
                        // Fetch match analysis if we have both userID and jobPostID
                        if (this.appliedListData?.userID && matchingJob.jobPostID) {
                          this.fetchMatchAnalysis(this.appliedListData.userID, matchingJob.jobPostID);
                        }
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
                  // Only show warning if we don't have jobPostID from params either
                  if (!jobPostIDFromParams) {
                    this.toastService.add({
                      summary: 'Warning',
                      severity: 'warn',
                      detail: 'Unable to find matching job application.',
                      life: 3000
                    });
                  } else {
                    // We have jobPostID from params, try to load job details and fetch match analysis
                    this.jobPostService.getJobPostByJobPostId(jobPostIDFromParams).subscribe({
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
                          this.jobPostInterviewDetails = jobData.data.jobPostInterviewDetails || [];
                          setTimeout(() => {
                            this.calculateDynamicHeight();
                          }, 200);
                          // Fetch match analysis if we have both userID and jobPostID
                          if (this.appliedListData?.userID && jobPostIDFromParams) {
                            this.fetchMatchAnalysis(this.appliedListData.userID, jobPostIDFromParams);
                          }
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
                    return; // Exit early to avoid hiding spinner twice
                  }
                  this.spinnerService.hideLoading();
                  this.isAppliedListDataLoaded = true;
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
    }).catch(() => {
      // If queryParams fails, still try to load candidate data without job details
      this.spinnerService.hideLoading();
      this.isAppliedListDataLoaded = true;
      this.toastService.add({
        summary: 'Warning',
        severity: 'warn',
        detail: 'Unable to load query parameters.',
        life: 3000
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
              this.appliedDate = this.formatDateInUserTimezone(matchingJob.appliedDate, this.userUtcOffset);
              if (this.appliedDate === 'N/A') {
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

  parseUtcOffsetToMinutes(utcOffset: string): number {
    if (!utcOffset) return 0;
    
    try {
      if (typeof utcOffset === 'string') {
        const match = utcOffset.match(/^([+-])(\d{1,2}):(\d{2})$/);
        if (match) {
          const [_, sign, hours, minutes] = match;
          const offsetMinutes = parseInt(hours) * 60 + parseInt(minutes);
          return sign === '-' ? -offsetMinutes : offsetMinutes;
        }
      }
      return 0;
    } catch (error) {
      return 0;
    }
  }

  convertUtcDateToUserTimezone(utcDate: string | Date, utcOffset: string): Date {
    try {
      let utcTimestamp: number;
      
      if (typeof utcDate === 'string') {
        let dateStr = utcDate.trim();
        
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
          dateStr = dateStr + 'T00:00:00Z';
        } else if (!dateStr.endsWith('Z') && !dateStr.match(/[+-]\d{2}:\d{2}$/)) {
          dateStr = dateStr + 'Z';
        }
        
        const utcDateObj = new Date(dateStr);
        if (isNaN(utcDateObj.getTime())) {
          return new Date(utcDate);
        }
        utcTimestamp = utcDateObj.getTime();
      } else {
        utcTimestamp = Date.UTC(
          utcDate.getUTCFullYear(),
          utcDate.getUTCMonth(),
          utcDate.getUTCDate(),
          utcDate.getUTCHours() || 0,
          utcDate.getUTCMinutes() || 0,
          utcDate.getUTCSeconds() || 0,
          utcDate.getUTCMilliseconds() || 0
        );
      }

      const offsetMinutes = this.parseUtcOffsetToMinutes(utcOffset || '+00:00');
      const localTimestamp = utcTimestamp + (offsetMinutes * 60 * 1000);

      const tempDate = new Date(localTimestamp);
      const localYear = tempDate.getUTCFullYear();
      const localMonth = tempDate.getUTCMonth();
      const localDay = tempDate.getUTCDate();

      const adjustedDate = new Date(Date.UTC(localYear, localMonth, localDay, 0, 0, 0, 0));
      
      return adjustedDate;
    } catch (error) {
      console.error('Error converting UTC date to user timezone:', error);
      const date = typeof utcDate === 'string' ? new Date(utcDate) : utcDate;
      return date;
    }
  }

  formatDateInUserTimezone(utcDate: string | Date, utcOffset: string): string {
    try {
      let utcTimestamp: number;
      
      if (typeof utcDate === 'string') {
        let dateStr = utcDate.trim();
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
          dateStr = dateStr + 'T00:00:00Z';
        } else if (!dateStr.endsWith('Z') && !dateStr.match(/[+-]\d{2}:\d{2}$/)) {
          dateStr = dateStr + 'Z';
        }
        
        const utcDateObj = new Date(dateStr);
        if (isNaN(utcDateObj.getTime())) {
          return 'N/A';
        }
        utcTimestamp = utcDateObj.getTime();
      } else {
        utcTimestamp = Date.UTC(
          utcDate.getUTCFullYear(),
          utcDate.getUTCMonth(),
          utcDate.getUTCDate(),
          utcDate.getUTCHours() || 0,
          utcDate.getUTCMinutes() || 0,
          utcDate.getUTCSeconds() || 0,
          utcDate.getUTCMilliseconds() || 0
        );
      }

      const offsetMinutes = this.parseUtcOffsetToMinutes(utcOffset || '+00:00');
      const localTimestamp = utcTimestamp + (offsetMinutes * 60 * 1000);
      
      const tempDate = new Date(localTimestamp);
      const localYear = tempDate.getUTCFullYear();
      const localMonth = tempDate.getUTCMonth();
      const localDay = tempDate.getUTCDate();
      
      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const dayStr = localDay.toString().padStart(2, '0');
      const formattedDate = `${dayStr} ${monthNames[localMonth]}, ${localYear}`;
      
      return formattedDate;
    } catch (error) {
      console.error('Error formatting date in user timezone:', error);
      return 'N/A';
    }
  }

  convertUtcTimeToApiTimezone(utcDateString: string, utcTimeString: string): string {
    if (!utcDateString || !utcTimeString) {
      return utcTimeString || 'N/A';
    }

    try {
      let dateStr = utcDateString.trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        dateStr = dateStr + 'T00:00:00Z';
      } else if (!dateStr.endsWith('Z') && !dateStr.match(/[+-]\d{2}:\d{2}$/)) {
        if (dateStr.includes('T')) {
          dateStr = dateStr + 'Z';
        } else {
          dateStr = dateStr + 'T00:00:00Z';
        }
      }
      
      const utcDate = new Date(dateStr);
      if (isNaN(utcDate.getTime())) {
        return utcTimeString;
      }

      const timeParts = this.parseTimeString12Hour(utcTimeString);
      if (!timeParts) {
        return utcTimeString;
      }
      const utcDateTime = new Date(Date.UTC(
        utcDate.getUTCFullYear(),
        utcDate.getUTCMonth(),
        utcDate.getUTCDate(),
        timeParts.hours,
        timeParts.minutes, // minutes (e.g., 18)
        0,
        0
      ));

      const offsetMinutes = this.parseUtcOffsetToMinutes(this.userUtcOffset || '+00:00');
      
      const timeInUserTz = new Date(utcDateTime.getTime() + offsetMinutes * 60 * 1000);
      
     
      const hours = timeInUserTz.getUTCHours();
      const minutes = timeInUserTz.getUTCMinutes();
      
      const hoursStr = String(hours).padStart(2, '0');
      const minutesStr = String(minutes).padStart(2, '0');
      
      return `${hoursStr}:${minutesStr}`;
    } catch (error) {
      console.error('Error converting UTC time to API timezone:', error);
      return utcTimeString;
    }
  }

  private parseTimeString12Hour(timeStr: string): { hours: number; minutes: number } | null {
    if (!timeStr) return null;
    
    const time = timeStr.trim().toUpperCase();

    const ampmMatch = time.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
    
    if (ampmMatch) {
      let hours = parseInt(ampmMatch[1]);
      const minutes = parseInt(ampmMatch[2]);
      const ampm = ampmMatch[3];

      if (ampm === 'PM' && hours !== 12) {
        hours += 12;
      } else if (ampm === 'AM' && hours === 12) {
        hours = 0;
      }
      
      return { hours, minutes };
    }
    
    const time24Match = time.match(/^(\d{1,2}):(\d{2})$/);
    
    if (time24Match) {
      const hours = parseInt(time24Match[1]);
      const minutes = parseInt(time24Match[2]);
      
      if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
        return { hours, minutes };
      }
    }
    
    return null;
  }

  fetchUserUtcOffset(): void {
    const loginData: any = this.userService.getLoginData();
    if (typeof loginData === 'string') {
      this.userUtcOffset = '+00:00';
      return;
    }
    const userId = loginData?.user?.userID || loginData?.userID;
    if (!userId) {
      this.userUtcOffset = '+00:00';
      return;
    }

    this.companyService.getCompanyUser(userId).subscribe({
      next: (response: any) => {
        const newUtcOffset = response?.data?.utcOffset || '+00:00';
        const oldUtcOffset = this.userUtcOffset;
        this.userUtcOffset = newUtcOffset;
        if (this.availabilityService) {
          this.availabilityService.setTimezoneFromApi({
            timeZoneName: response?.data?.timeZoneName || 'UTC',
            utcOffset: newUtcOffset
          });
        }
        if (oldUtcOffset !== newUtcOffset && this.allInterviewRoundDetails && this.allInterviewRoundDetails.length > 0) {
          setTimeout(() => {
            this.allInterviewRoundDetails = [...this.allInterviewRoundDetails];
          }, 0);
        }
      },
      error: (err: any) => {
        console.error('Error fetching user UTC offset:', err);
        this.userUtcOffset = this.availabilityService.currentUtcOffset || '+00:00';
      }
    });
  }
}
