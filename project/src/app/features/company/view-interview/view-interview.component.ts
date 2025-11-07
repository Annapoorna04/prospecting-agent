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
  styleUrls: ['./view-interview.component.scss']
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
  allInterviewRoundDetails: any[] = []; // Store all rounds data
  userLoginType: string = '';
  userType: string = '';
  appliedDate: string | null = null; // Store the applied date
  profileImageError: boolean = false; // Track if profile image failed to load
  navigationSource: string = 'default'; // Track navigation source: 'jobseekers-applied' or 'default'
  appliedListData: any; // Data for applied candidate when navigated from Jobseekers Applied
  isAppliedListDataLoaded: boolean = false; // Track if applied list data is loaded
  videoPopup: boolean = false;
  @ViewChild('initialComponent', { static: false }) initialComponent!: ElementRef;
  botResultPopup: boolean = false;
  CodingTestPopup: boolean = false;
  parsedCodingFeedback: any[] = [];
  currentTestIndex: number = 0;
  Math = Math;
  botResultData: any = {};
  selectedVideoOption: number | null = 0;
  interviewerID: number | null = null;
  candidateID: number | null = null;
  difficulty: string = 'Medium';
  numberOfQuestions: number = 0;
  programmingLanguage: string = '';
  isDownloadingPDF: boolean = false;
  videoDuration: number | null = null;
  candidateCountryID?: number;
  isDescriptionExpanded: boolean = false;

  // New properties for collapsible rounds
  expandedRounds: { [key: number]: boolean } = {};
  autoExpandedRounds: { [key: number]: boolean } = {}; // Track auto-expanded rounds
  showVideoSelection: boolean = false;
  isVideoPaused: boolean = true;

  @ViewChild('interviewVideo', { static: false }) interviewVideo!: ElementRef<HTMLVideoElement>;
  @ViewChild('jobDescriptionText', { static: false }) jobDescriptionText!: ElementRef<HTMLElement>;
  @ViewChild('timelineIntegrated', { static: false }) timelineIntegrated!: ElementRef<HTMLDivElement>;

  playbackSpeeds: number[] = [0.5, 1, 1.25, 1.5, 2];
  playbackRate: number = 1;
  showCustomSpeedInput: boolean = false;
  customPlaybackRate: number = 1;
  masterData: any;

  // Helper method to map OverallOpinion to FitAssessment values
  private mapOverallOpinionToFitAssessment(overallOpinion: string | null | undefined): string {
    if (!overallOpinion) return 'NoShow';

    const opinion = overallOpinion.toLowerCase().trim();

    // Handle various disagree cases
    if (opinion.includes('disagree') || opinion === 'disagree') {
      return 'Reject';
    }

    // Handle various neutral cases
    if (opinion.includes('neutral') || opinion === 'neutral') {
      return 'OnHold';
    }

    // Handle various agree cases
    if (opinion.includes('agree') || opinion === 'agree') {
      return 'Approve';
    }

    // Handle specific variations
    if (opinion === 'somewhat disagree' || opinion === 'somewhatdisagree') {
      return 'Reject';
    }

    if (opinion === 'somewhat agree' || opinion === 'somewhatagree') {
      return 'Approve';
    }

    // Handle case variations
    if (opinion === 'shortlisted' || opinion === 'shortlisted') {
      return 'Approve';
    }

    if (opinion === 'onboard' || opinion === 'onboard') {
      return 'Onboard';
    }

    return 'NoShow'; // Default fallback
  }

  private getInterviewTypeName(interviewTypeId: number): string {
    if (this.masterData?.interviewTypes) {
      const interviewType = this.masterData.interviewTypes.find(
        (type: any) => type.interviewTypeID === interviewTypeId
      );
      return interviewType?.interviewTypeName || 'N/A';
    }

    const fallbackMap: { [key: number]: string } = {
      1: 'Bot',
      2: 'Virtual',
      3: 'Phone',
      4: 'Coding Test'
    };

    return fallbackMap[interviewTypeId] || 'N/A';
  }

  getRoundNumber(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    if (roundData?.currentRound !== undefined && roundData?.currentRound !== null) {
      if (roundData.currentRound === 0) {
        return 'Applied';
      }
      return roundData.currentRound.toString();
    }
    return null;
  }

  getInterviewType(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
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

    const statusMap: { [key: string]: string } = {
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

    if (statusMap[status]) {
      return statusMap[status];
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
    this.userLoginType = routerState[1]
    
    // Initialize company and user data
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
    this.userType = storedData.userType[0] || '';    
    
    // Ensure masterData is loaded and interviewId is available before processing
    combineLatest([
      this.route.paramMap,
      this.route.queryParams,
      this.store.select(selectMasterData).pipe(filter(data => data && data.skills && data.skills.length > 0))
    ]).pipe(
      take(1)
    ).subscribe(([paramMap, params, masterData]) => {
      // Extract interviewId from route params
      if (paramMap.has('id')) {
        this.interviewId = Number(paramMap.get('id'));
      }
      
      // Ensure masterData is set before fetching applied list data
      this.masterData = masterData;
      
      if (params['source']) {
        this.navigationSource = params['source'];
      }
      
      // Check if interviewScheduleID is 0 or invalid (candidate profile only mode)
      if (this.interviewId === 0 || !this.interviewId) {
        // Handle case where interviewScheduleID is 0 - show only candidate profile
        const candidateID = params['candidateID'] ? Number(params['candidateID']) : null;
        
        if (candidateID) {
          // Keep navigationSource as 'jobseekers-applied' so the UI shows properly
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
      
      // If from jobseekers-applied, we need to fetch applied list data
      if (this.navigationSource === 'jobseekers-applied') {
        this.isAppliedListDataLoaded = false; // Start with false
        this.getAppliedListData();
      } else {
        // For default source, set to true so timeline shows immediately
        this.isAppliedListDataLoaded = true;
      }
      
      // Call getInterviewDetails if interviewId is valid
      this.getInterviewDetails();
    });
  }

  ngAfterViewInit() {
    // Set the blue line height for the timeline
    this.updateTimelineLineHeight();
    // Set playback rate for video
    this.setPlaybackRate();
    // Calculate dynamic height for job description
    setTimeout(() => {
      this.calculateDynamicHeight();
    }, 100);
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
        // Reset profile image error flag when loading new data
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

        // Calculate dynamic height after job details are loaded
        setTimeout(() => {
          this.calculateDynamicHeight();
        }, 200);

        const interviewRoundDetails = data?.data?.interviewRoundDetails || [];
        
        // Sort interview rounds
        interviewRoundDetails.sort((a: any, b: any) => 
          (a?.interviewDetails?.interviewScheduleID || 0) - (b?.interviewDetails?.interviewScheduleID || 0)
        );
        
        this.allInterviewRoundDetails = interviewRoundDetails; // Store all rounds

        this.handleRoundsDataUpdate();

        this.checkVideoAvailabilityForAllRounds();

        // Find the step that matches the current interviewId, with safe access
        this.selectedStep = interviewRoundDetails.findIndex((interview: any) => 
          interview?.interviewDetails?.interviewScheduleID === Number(this.interviewId)
        );
        
        if (this.selectedStep < 0) {
          this.selectedStep = 0;
        }
        
        // Safely get interviewRoundDetails
        this.interviewRoundDetails = interviewRoundDetails[this.selectedStep] || {};

        // Auto-expand the round that matches the current interviewId
        this.autoExpandCurrentInterviewRound();

        // Update timeline line height after setting the selected step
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
        }
        
        this.candidateID = this.candidateDetails?.userID ?? null;
        this.interviewerID = this.interviewRoundDetails?.interviewerDetails?.[0]?.userID ?? null;
        
        // Safely set UTC time for interview details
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
        
        // Build items array with safe access
        interviewRoundDetails.forEach((item: any, index: number) => {
          if (!item || !item.interviewDetails) {
            return; // Skip items without interviewDetails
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

  // Extract and format applied date from API response
  extractAndFormatAppliedDate(data: any): void {

    // Try to get applied date from different possible sources
    let rawAppliedDate = data?.appliedDate ||
      data?.candidateDetails?.appliedDate ||
      data?.interviewDetails?.appliedDate ||
      data?.interviewRoundDetails?.[0]?.appliedDate;


    if (rawAppliedDate) {
      try {
        const date = new Date(rawAppliedDate);

        if (!isNaN(date.getTime())) {
          // Format date as "05 July, 2025" (day, month, year)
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
      // If no applied date found in interview details, try to fetch it from candidate service
      this.fetchAppliedDateFromCandidateService();
    }
  }

  // Fetch applied date from candidate service if not available in interview details
  fetchAppliedDateFromCandidateService(): void {

    if (this.candidateDetails?.userID) {
      // Use the correct payload structure as per applied-candidate-details component
      const payload = {
        userId: this.candidateDetails.userID,  // Note: userId, not userID
        pageSize: 100,
        pageNumber: 1,
        startDate: null,
        endDate: null
      };


      // Use candidateService.getAppliedJobs which returns the data structure we need
      this.candidateService.getAppliedJobs(payload).subscribe({
        next: (response: any) => {

          if (response?.success && response?.data?.searchJobDataList && response?.data?.searchJobDataList.length > 0) {

            // Find the matching job by jobPostID (since we have jobPostID: 10631)
            const matchingJob = response.data.searchJobDataList.find((job: any) =>
              job.jobPostID === this.jobDetails?.jobPostID
            );

            if (matchingJob?.appliedDate) {
              try {
                const date = new Date(matchingJob.appliedDate);


                if (!isNaN(date.getTime())) {
                  // Format date as "05 July, 2025" (day, month, year)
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
          // Update jobDetails with skills from the job post API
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
          // Reset profile image error flag when loading new data
          this.profileImageError = false;
          
          // Map userSkills with proper skillName mapping from masterData
          const mappedUserSkills = (candidatePayload.data.userSkills || []).map((skill: any) => {
            // If skillName is missing or empty, try to get it from master data
            let skillName = skill.skillName && skill.skillName.trim() !== '' ? skill.skillName : null;
            
            if (!skillName && skill.skillID && this.masterData?.skills) {
              const masterSkill = this.masterData.skills.find((s: any) => s.skillID === skill.skillID);
              skillName = masterSkill?.skillName;
            }
            
            return {
              ...skill,
              skillName: skillName || `Skill ${skill.skillID}`
            };
          });
          
          // Update candidateDetails with complete profile data
          this.candidateDetails = {
            ...this.candidateDetails,
            ...candidatePayload.data.user,
            ...candidatePayload.data.userDetails,
            // Map mobile to phone for display
            phone: candidatePayload.data.user?.mobile || candidatePayload.data.user?.phone,
            // Map userSkills from the payload with proper skill name mapping
            userSkills: mappedUserSkills
          };

          // Set timezone based on country (simplified approach)
          const countryID = candidatePayload.data.user?.countryID || candidatePayload.data.userDetails?.countryID;
          if (countryID) {
            // We'll set timezone in the template using a getter method instead
            this.candidateCountryID = countryID;
          }

          // Try to extract applied date again after candidate profile is loaded
          this.tryExtractAppliedDateFromCandidateProfile();
        }
      },
      error: (error) => {

      }
    });
  }

  // Try to extract applied date from candidate profile data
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
  roundsWithVideos: Set<number> = new Set(); // Track rounds that have videos
  roundsWithoutVideos: Set<number> = new Set(); // Track rounds that don't have videos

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
              this.videoLink.set(decryptedLinks[0]); // Set first recording
              this.selectedVideoOption = 0; // Set first option as selected
              // Open video popup directly with first recording
              this.videoPopup = true;
              this.showVideoSelection = false; // Don't show available recordings by default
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
    // Don't close video popup - just change the video source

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

  viewInterviewScore() {
    if (!this.interviewRoundDetails?.interviewDetails?.interviewScheduleID) {
      this.toastService.add({
        summary: 'Error',
        severity: 'error',
        detail: 'Interview schedule ID is not available.'
      });
      return;
    }
    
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
          // Encrypt email and build secure link
          const encryptedEmail = btoa(this.recipientEmail);
          const secureLink = `${shareableLink}&emailtoken=${encodeURIComponent(encryptedEmail)}`;

          // Copy to clipboard
          this.clipboard.copy(secureLink);
          this.copied = true;

          // Prepare payload for aggregator API
          const payload = {
            companyID: this.companyID,
            toEmail: this.recipientEmail,
            recordingUrl: secureLink,
            companyName: this.companyName,
            invitedByName: this.loggedInUserName
          };

          // Call aggregator API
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

  navigateToCodingInterview(roundIndex: number): void {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    
    if (!roundData?.interviewDetails?.interviewScheduleID) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'No interview schedule ID found for this round',
        life: 3000
      });
      return;
    }

    // Generate token from interview details
    const token = this.generateCodingTestToken(roundData);
    
    // Navigate to coding interview page with token
    // The coding-interview component will call the API when it loads
    const codingInterviewUrl = `https://dev.hiperbrains.com/coding-interview?token=${token}`;
    window.location.href = codingInterviewUrl;
  }

  private generateCodingTestToken(roundData: any): string {
    // Generate token based on interview details
    // Format: base64 encoded string containing interview schedule details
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
    
    // Create token string in the format similar to the example
    const tokenString = `${interviewScheduleID}|${candidateEmail}|${jobPostID}|${companyID}|${currentRound}|${interviewScheduleID}|${interviewType}|${currentDate}`;
    
    // Base64 encode the token
    return btoa(tokenString);
  }

  openCodingTestDialog(): void {
    // Navigate to full-page coding interview (like bot interview)
    const queryParams = {
      interviewScheduleID: this.interviewRoundDetails?.interviewDetails?.interviewScheduleID || this.interviewId,
      candidateId: this.candidateDetails?.userID || this.candidateID,
      candidateID: this.candidateDetails?.userID || this.candidateID,
      jobPostID: this.jobDetails?.jobPostID,
      round: this.selectedStep + 1,
      difficulty: this.difficulty || 'Medium',
      language: this.programmingLanguage || 'javascript'
    };
    
    this.router.navigate(['/coding-interview'], { queryParams });
  }

  viewCodingTestResults(roundIndex: number): void {
    // View existing coding test results
    const codingFeedback = this.allInterviewRoundDetails[roundIndex]?.codingFeedback;
    
    if (!codingFeedback || codingFeedback.length === 0) {
      this.toastService.add({ 
        summary: 'Information', 
        severity: 'info', 
        detail: 'No coding test results available.' 
      });
      return;
    }
    
    // Set the coding feedback data for viewing
    this.parsedCodingFeedback = codingFeedback;
    this.currentTestIndex = 0;
    
    // Open results popup (you may need to implement this if not already available)
    // For now, we'll just log it
    console.log('Viewing coding test results:', codingFeedback);
    
    this.toastService.add({ 
      summary: 'Info', 
      severity: 'info', 
      detail: 'Coding test results viewing feature coming soon.' 
    });
  }

  handleCodingTestResult(result: any): void {
    console.log('Coding test result received:', result);
    
    // Prepare the result data with interview details
    const enrichedResult = {
      ...result,
      interviewScheduleID: this.interviewRoundDetails?.interviewDetails?.interviewScheduleID,
      candidateID: this.candidateID,
      jobPostID: this.jobDetails?.jobPostID,
      roundNumber: this.selectedStep + 1
    };
    
    // Save the result to backend
    this.companyService.saveCodingQuestionResult(enrichedResult).subscribe({
      next: (response) => {
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Coding test result saved successfully'
        });
        
        // Optionally reload interview details to show updated results
        // this.loadInterviewDetails();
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



  // New methods for collapsible rounds
  toggleRoundDetails(roundIndex: number): void {
    // Prevent collapsing if there's only one round and it's currently expanded
    if (this.hasOnlyOneRound() && this.expandedRounds[roundIndex]) {
      return; // Don't allow collapsing the only round
    }

    // If the clicked round is already expanded, collapse it
    if (this.expandedRounds[roundIndex]) {
      this.expandedRounds[roundIndex] = false;
    } else {
      // Allow expanding multiple rounds - don't collapse others
      this.expandedRounds[roundIndex] = true;
    }

    // If manually expanding, clear the auto-expanded flag
    if (this.expandedRounds[roundIndex]) {
      this.autoExpandedRounds[roundIndex] = false;
    }

    // Update timeline line height when round details are toggled
    this.updateTimelineLineHeight();
  }

  // Helper method to check if there's only one round
  hasOnlyOneRound(): boolean {
    return this.allInterviewRoundDetails && this.allInterviewRoundDetails.length === 1;
  }

  // Helper method to auto-expand single round
  autoExpandSingleRound(): void {
    if (this.hasOnlyOneRound()) {
      this.expandedRounds[0] = true;
      this.autoExpandedRounds[0] = true; // Mark as auto-expanded
      // Update timeline line height after auto-expanding
      setTimeout(() => {
        this.updateTimelineLineHeight();
      }, 100);
    }
  }

  // Helper method to check if a round is expanded
  isRoundExpanded(roundIndex: number): boolean {
    return this.expandedRounds[roundIndex] === true;
  }

  // Method to reset expanded state
  resetExpandedState(): void {
    this.expandedRounds = {};
    this.autoExpandedRounds = {}; // Also reset auto-expanded tracking
  }

  // Method to handle rounds data updates
  handleRoundsDataUpdate(): void {
    this.resetExpandedState();
    this.autoExpandSingleRound();
  }

  // Method to auto-expand the round that matches the current interviewId
  autoExpandCurrentInterviewRound(): void {
    if (this.selectedStep >= 0 && this.selectedStep < this.allInterviewRoundDetails.length) {
      this.expandedRounds[this.selectedStep] = true;
      this.autoExpandedRounds[this.selectedStep] = true; // Mark as auto-expanded
      setTimeout(() => {
        this.updateTimelineLineHeight();
      }, 100);
    }
  }

  // Method to check if a round was auto-expanded
  isRoundAutoExpanded(roundIndex: number): boolean {
    return this.autoExpandedRounds[roundIndex] === true;
  }

  // Method to ensure timeline is properly updated
  ensureTimelineUpdate(): void {
    // Force timeline update after any changes
    setTimeout(() => {
      this.updateTimelineLineHeight();
    }, 50);
  }

  // Method to safely expand a specific round
  expandRound(roundIndex: number): void {
    if (roundIndex >= 0 && roundIndex < this.allInterviewRoundDetails.length) {
      this.expandedRounds[roundIndex] = true;
      this.ensureTimelineUpdate();
    }
  }

  // Method to handle dynamic data loading
  onRoundsDataLoaded(): void {
    // This method can be called when rounds data is loaded dynamically
    this.handleRoundsDataUpdate();
  }

  // Method to get the total number of rounds
  getTotalRounds(): number {
    return this.allInterviewRoundDetails ? this.allInterviewRoundDetails.length : 0;
  }

  // Helper methods for getting round data
  getRoundDate(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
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
    const roundData = this.allInterviewRoundDetails?.[roundIndex];

    // First check if there's an actual interview status
    if (roundData?.interviewDetails?.status) {
      return roundData.interviewDetails.status;
    }
    // Only show Pending if manually shortlisted and no interview status exists
    if (roundData?.manualShortListDetail?.shortListedByName && !roundData?.interviewDetails?.status) {
      return 'Pending';
    }
    return null;
  }

  getRoundInterviewType(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    if (roundData?.interviewDetails?.interviewType) {
      const interviewTypeName = this.getInterviewTypeName(roundData.interviewDetails.interviewType);

      return interviewTypeName;
    }

    return null;
  }

  // Method to check if an interview round is a Bot interview
  isBotInterview(roundIndex: number): boolean {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    if (roundData?.interviewDetails?.interviewType) {
      const interviewTypeName = this.getInterviewTypeName(roundData.interviewDetails.interviewType);
      const isBot = interviewTypeName.toLowerCase().includes('bot');

      return isBot;
    }

    return false;
  }

  // Method to check if interview is completed and analysis button should be shown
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

  // Method to check if interviewer/jobseeker feedback should be shown (for completed interviews)
  shouldShowInterviewerJobseekerFeedback(roundIndex: number): boolean {
    const status = this.getRoundStatus(roundIndex);
    
    // Show feedback for any status that indicates the interview has been conducted
    const completedStatuses = [
      'InterviewCompleted',
      'FeedbackPending',
      'Selected',
      'Rejected',
      'OnHold',
      'DecisionPending',
      'FinalReview',
      'ActionNeeded',
      'Shortlisted'  // Add Shortlisted to show feedback for completed interviews
    ];
    
    // Show feedback for any of these statuses (they indicate the interview has been conducted)
    return status ? completedStatuses.includes(status) : false;
  }

  getRoundStartTime(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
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
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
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
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    if (roundData?.interviewDetails?.actualStartTime) {
      try {
        const date = new Date(roundData.interviewDetails.actualStartTime);
        if (isNaN(date.getTime())) {
          return null;
        }
        
        // Format as HH:mm (24-hour format)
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
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    if (roundData?.interviewDetails?.actualEndTime) {
      try {
        const date = new Date(roundData.interviewDetails.actualEndTime);
        if (isNaN(date.getTime())) {
          return null;
        }
        
        // Format as HH:mm (24-hour format)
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
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    return roundData?.interviewDetails?.interviewType === 2;
  }

  getRoundInterviewID(roundIndex: number): number | null {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    if (roundData?.interviewDetails?.interviewScheduleID) {
      return roundData.interviewDetails.interviewScheduleID;
    }
    return null;
  }

  hasVideo(roundIndex: number): boolean {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    return roundData?.interviewDetails?.interviewScheduleID ? true : false;
  }

  hasActualVideo(roundIndex: number): boolean {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    // Check if this round has been verified to have videos
    return roundData?.interviewDetails?.interviewScheduleID &&
      this.roundsWithVideos.has(roundData.interviewDetails.interviewScheduleID);
  }

  shouldShowVideoThumbnail(roundIndex: number): boolean {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    return roundData?.interviewDetails?.interviewScheduleID &&
      !this.roundsWithoutVideos.has(roundData.interviewDetails.interviewScheduleID);
  }

  // Method to automatically check video availability for all rounds
  async checkVideoAvailabilityForAllRounds(): Promise<void> {

    if (!this.allInterviewRoundDetails || this.allInterviewRoundDetails.length === 0) {
      return;
    }

    const roundsToCheck = this.allInterviewRoundDetails.filter(round =>
      round?.interviewDetails?.interviewScheduleID
    );

    // Check each round's video availability
    for (const round of roundsToCheck) {
      const interviewScheduleID = round.interviewDetails.interviewScheduleID;
      if (interviewScheduleID) {
        await this.checkVideoAvailabilityForRound(interviewScheduleID);
      }
    }
  }

  // Method to check video availability for a specific round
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
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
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
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    const shortlistDetail = roundData?.manualShortListDetail || roundData?.manualShortlistDetail || roundData?.shortlistDetail;
    
    // Only show reason if there's an actual reason (not empty)
    if (shortlistDetail?.reason && shortlistDetail.reason.trim() !== '') {
      return shortlistDetail.reason;
    }
    
    // Don't show default message when reason is empty
    return null;
  }

  getRoundShortlistedBy(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    if (roundData?.manualShortListDetail?.shortListedByName) {
      return roundData.manualShortListDetail.shortListedByName;
    }
    return null;
  }

  getRoundShortlistDateTime(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    const shortlistDetail = roundData?.manualShortListDetail || roundData?.manualShortlistDetail || roundData?.shortlistDetail;
    
    if (shortlistDetail?.shortListedDate) {
      try {
        const shortlistDate = new Date(shortlistDetail.shortListedDate);
        
        // Format date as "05 September, 2025" using local timezone
        const day = shortlistDate.getDate().toString().padStart(2, '0');
        const month = shortlistDate.toLocaleDateString('en-US', { month: 'long' });
        const year = shortlistDate.getFullYear();
        
        // Format time as "HH:mm:ss" (24-hour format) using local timezone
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
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    if (!roundData) return null;

    const shortlistDetail = roundData?.manualShortListDetail || roundData?.manualShortlistDetail || roundData?.shortlistDetail;
    
    // Case 1: Auto Not Shortlisted → Later Manually Shortlisted
    if (roundData.wasAutoNotShortlisted && roundData.wasManuallyShortlisted) {
      return `Candidate was initially not shortlisted automatically due to "${roundData.reasonForNotShortlisting || 'N/A'}", but later manually shortlisted by ${roundData.manualShortlistedBy || shortlistDetail?.shortListedByName || 'N/A'}.`;
    }

    // Case 2: Applied → Manually Shortlisted (before auto process)
    if (!roundData.wasAutoShortlisted && roundData.wasManuallyShortlisted && roundData.previousStatus === 'Applied') {
      return `Candidate was directly shortlisted manually by ${roundData.manualShortlistedBy || shortlistDetail?.shortListedByName || 'N/A'} before auto shortlisting process.`;
    }

    // Case 3: Normal Auto Shortlist with reason
    if (roundData.reasonForShortlisting) {
      return roundData.reasonForShortlisting;
    }

    // Case 4: Only Not Shortlisted Reason
    if (roundData.reasonForNotShortlisting) {
      return `Not shortlisted because "${roundData.reasonForNotShortlisting}"`;
    }

    // Case 5: Manual shortlist reason (legacy support)
    if (shortlistDetail?.reason && shortlistDetail.reason.trim() !== '') {
      return shortlistDetail.reason;
    }
    return null;
  }

  // Helper method to check if shortlisting details exist and should be displayed
  hasShortlistingDetails(roundIndex: number): boolean {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    const shortlistDetail = roundData?.manualShortListDetail || roundData?.manualShortlistDetail || roundData?.shortlistDetail;
    return !!(shortlistDetail?.shortListedByName || shortlistDetail?.shortListedDate);
  }

  // Helper method to check if we should show the reason field
  shouldShowReason(roundIndex: number): boolean {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    const shortlistDetail = roundData?.manualShortListDetail || roundData?.manualShortlistDetail || roundData?.shortlistDetail;
    return !!(shortlistDetail?.reason && shortlistDetail.reason.trim() !== '');
  }

  // Method to check if a round is a special round
  isSpecialRound(roundIndex: number): boolean {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    return !!(roundData?.isSpecialRound);
  }

  // Method to get special round reason
  getSpecialRoundReason(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    if (roundData?.isSpecialRound && roundData?.specialRoundReason) {
      return roundData.specialRoundReason;
    }
    return null;
  }

  // Method to get special round reason from specialRoundDetail
  getSpecialRoundReasonFromDetail(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    if (roundData?.isSpecialRound && roundData?.specialRoundDetail?.reason) {
      return roundData.specialRoundDetail.reason;
    }
    return null;
  }

  // Method to get special round scheduled by name
  getSpecialRoundScheduledByName(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    if (roundData?.isSpecialRound && roundData?.specialRoundDetail?.sheduledByName) {
      return roundData.specialRoundDetail.sheduledByName;
    }
    return null;
  }

  // Method to check if special round details exist
  hasSpecialRoundDetails(roundIndex: number): boolean {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    return !!(roundData?.isSpecialRound && roundData?.specialRoundDetail);
  }

  getRoundInterviewerDetails(roundIndex: number): any[] | null {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    if (roundData?.interviewerDetails) {
      return roundData.interviewerDetails;
    }
    return null;
  }

  getRoundInterviewerRate(roundIndex: number): number | null {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    if (roundData?.interviewerDetails?.[0]?.rate) {
      return roundData.interviewerDetails[0].rate;
    }
    return 0; // Default rate since it's not in the API response
  }

  getRoundInterviewerEmail(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    if (roundData?.interviewerDetails?.[0]?.email) {
      return roundData.interviewerDetails[0].email;
    }
    return 'N/A'; // Return N/A since it's not in the API response
  }

  getRoundInterviewerLocation(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    if (roundData?.interviewerDetails?.[0]?.cityID) {
      return 'N/A'; // For now return N/A since we need city mapping
    }
    return 'N/A'; // Return N/A since it's not in the API response
  }

  getRoundInterviewerID(roundIndex: number): number | null {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    if (roundData?.interviewerDetails?.[0]?.userID) {
      return roundData.interviewerDetails[0].userID;
    }
    return null;
  }

  getRoundInterviewerName(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    if (roundData?.interviewerDetails?.[0]?.name) {
      return roundData.interviewerDetails[0].name;
    }
    // Return N/A since it's not in the API response
    return 'N/A';
  }

  getCandidateSkills(): string[] {
    if (this.candidateDetails?.skills) {
      // Split skills by comma and trim whitespace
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

  // Helper function to format experience like applied-candidate-details component
  applyMonthsToYearAndMonths(months: any): string {
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    const decimal = +(years + remainingMonths / 12).toFixed(1);
    return `${decimal} yrs`;
  }

  // Method to get the exact position where blue line should stop
  getBlueLineStopPosition(): string {
    const totalRounds = this.items?.length || 0;
    const currentRound = this.selectedStep || 0;

    // If no interview rounds, just show line to Applied
    if (totalRounds === 0) {
      return '36px'; // Blue line stops just after Applied dot
    }

    const baseHeight = 36; // Start after Applied dot
    const entryHeight = 120; // Approximate height per entry

    const lastRoundDotPosition = baseHeight + (totalRounds * entryHeight);

    return `${lastRoundDotPosition}px`;
  }

  // Method to update the timeline line height CSS variable
  updateTimelineLineHeight(): void {
    if (this.timelineIntegrated && this.timelineIntegrated.nativeElement) {
      const blueLineHeight = this.getBlueLineStopPosition();
      this.timelineIntegrated.nativeElement.style.setProperty('--blue-line-height', blueLineHeight);
    }
  }

  // Get job skills with proper names and experience
  getJobSkills(): any[] {
    if (!this.jobDetails?.jobPostSkills?.length) {
      return [];
    }

    return this.jobDetails.jobPostSkills.map(skill => {
      // Find the skill name from masterData
      const skillName = this.masterData?.skills?.find((s: any) => s.skillID === skill.skillID)?.skillName;

      return {
        skillID: skill.skillID,
        skillName: skillName || `Skill ${skill.skillID}`, // Use actual name if found, fallback to placeholder
        yearsOfExperience: skill.yearsOfExperience
      };
    });
  }

  // Get skill name from skill ID (placeholder - would need skills lookup service)
  getSkillName(skillID: number): string {
    // Find skill name from masterData
    const skill = this.masterData?.skills?.find((s: any) => s.skillID === skillID);
    return skill?.skillName || `Skill ${skillID}`;
  }

  getRoundFeedback(roundIndex: number): any[] | null {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    if (roundData?.feedback) {
      return roundData.feedback;
    }
    return null;
  }

  getRoundCandidateFeedback(roundIndex: number): any | null {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    if (roundData?.interviewFeedback) {
      return roundData.interviewFeedback;
    }
    return null;
  }

  // Utility methods for new UI components
  isDummyPhoto(photoUrl: string | null | undefined): boolean {
    return !photoUrl || photoUrl.includes('dummy') || photoUrl.includes('default');
  }

  onImageError(event: any): void {
    // Set flag to indicate image failed to load
    this.profileImageError = true;
  }

  getAvatarColor(candidate: any): string {
    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8'];
    if (candidate && candidate.userID) {
      return colors[candidate.userID % colors.length];
    }
    return colors[0];
  }

  getInitials(name: string | null | undefined): string {
    if (!name) return '?';
    return name.split(' ').map(n => n.charAt(0)).join('').toUpperCase().substring(0, 2);
  }

  // New UI action methods
  viewJobPost(): void {
    if (this.jobDetails?.jobPostID) {
      // Show success message before navigation
      this.toastService.add({
        severity: 'success',
        summary: 'Success',
        detail: 'Redirecting to job post...',
        life: 2000
      });

      // Navigate to the job post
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
    
    // Recalculate height when toggling
    setTimeout(() => {
      if (this.isDescriptionExpanded) {
        // When expanded, remove max-height constraint
        if (this.jobDescriptionText?.nativeElement) {
          this.jobDescriptionText.nativeElement.style.maxHeight = 'none';
        }
      } else {
        // When collapsed, recalculate the dynamic height
        this.calculateDynamicHeight();
      }
    }, 50);
  }

  // Test method to verify property access
  getDescriptionExpanded(): boolean {
    return this.isDescriptionExpanded;
  }


  // Method to get truncated description showing exactly 32 words
  getTruncatedDescription(): string {
    if (!this.jobDetails?.description) return '';
    
    const description = this.jobDetails.description;
    
    // Extract text content from HTML
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = description;
    const textContent = tempDiv.textContent || tempDiv.innerText || '';
    
    // Clean up the text content - add spaces between words that are concatenated
    let cleanedText = textContent
      .replace(/([a-z])([A-Z])/g, '$1 $2') // Add space between camelCase words
      .replace(/([a-zA-Z])(\d)/g, '$1 $2') // Add space between letters and numbers
      .replace(/(\d)([a-zA-Z])/g, '$1 $2') // Add space between numbers and letters
      .replace(/\s+/g, ' ') // Replace multiple spaces with single space
      .trim();
    
    // Split into words and filter out empty strings
    const words = cleanedText.split(/\s+/).filter((word: string) => word.length > 0);
    
    // If we have 32 or fewer words, show all content
    if (words.length <= 32) {
      return description;
    }
    
    // Take first 32 words and join them
    const truncatedWords = words.slice(0, 32);
    let truncatedText = truncatedWords.join(' ');
    
    // Try to end at a sentence boundary if possible
    const lastSentenceEnd = Math.max(
      truncatedText.lastIndexOf('.'),
      truncatedText.lastIndexOf('!'),
      truncatedText.lastIndexOf('?')
    );
    
    // If we can end at a sentence boundary and it's not too far back, use it
    if (lastSentenceEnd > truncatedText.length * 0.7) {
      truncatedText = truncatedText.substring(0, lastSentenceEnd + 1);
    }
    
    return truncatedText;
  }

  // Method to dynamically calculate height based on content
  calculateDynamicHeight(): void {
    if (!this.jobDescriptionText?.nativeElement || !this.jobDetails?.description) return;
    
    const element = this.jobDescriptionText.nativeElement;
    const description = this.jobDetails.description;
    
    
    // Check if we need to truncate (more than 32 words)
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = description;
    const textContent = tempDiv.textContent || tempDiv.innerText || '';
    
    // Clean up the text content - add spaces between words that are concatenated
    let cleanedText = textContent
      .replace(/([a-z])([A-Z])/g, '$1 $2') // Add space between camelCase words
      .replace(/([a-zA-Z])(\d)/g, '$1 $2') // Add space between letters and numbers
      .replace(/(\d)([a-zA-Z])/g, '$1 $2') // Add space between numbers and letters
      .replace(/\s+/g, ' ') // Replace multiple spaces with single space
      .trim();
    
    const words = cleanedText.split(/\s+/).filter((word: string) => word.length > 0);
    
    if (words.length <= 32) {
      // Content is short enough, no truncation needed
      element.style.maxHeight = 'none';
      return;
    }
    
    // Content needs truncation, measure the truncated height
    const truncatedContent = this.getTruncatedDescription();
    
    // Create temporary element to measure height with proper styling
    const tempElement = document.createElement('div');
    
    // Copy all computed styles from the original element
    const computedStyle = window.getComputedStyle(element);
    const styleProps = [
      'font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing',
      'word-spacing', 'text-align', 'text-indent', 'padding', 'margin',
      'border', 'box-sizing', 'width', 'color', 'background'
    ];
    
    styleProps.forEach(prop => {
      tempElement.style.setProperty(prop, computedStyle.getPropertyValue(prop));
    });
    
    // Set positioning and visibility properties
    tempElement.style.position = 'absolute';
    tempElement.style.visibility = 'hidden';
    tempElement.style.height = 'auto';
    tempElement.style.maxHeight = 'none';
    tempElement.style.overflow = 'visible';
    tempElement.style.top = '-9999px';
    tempElement.style.left = '-9999px';
    
    // Set the same width as the original element
    tempElement.style.width = computedStyle.width;
    
    tempElement.innerHTML = truncatedContent;
    
    document.body.appendChild(tempElement);
    const truncatedHeight = tempElement.offsetHeight;
    
    
    // Clean up
    document.body.removeChild(tempElement);
    
    // Set max-height to the truncated height
    element.style.maxHeight = `${truncatedHeight}px`;
    
  }

  isDescriptionLong(descriptionElement: HTMLElement): boolean {
    if (!descriptionElement || !this.jobDetails?.description) return false;
    
    const description = this.jobDetails.description;
    
    // Extract text content from HTML
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = description;
    const textContent = tempDiv.textContent || tempDiv.innerText || '';
    
    // Clean up the text content - add spaces between words that are concatenated
    let cleanedText = textContent
      .replace(/([a-z])([A-Z])/g, '$1 $2') // Add space between camelCase words
      .replace(/([a-zA-Z])(\d)/g, '$1 $2') // Add space between letters and numbers
      .replace(/(\d)([a-zA-Z])/g, '$1 $2') // Add space between numbers and letters
      .replace(/\s+/g, ' ') // Replace multiple spaces with single space
      .trim();
    
    // Split into words and filter out empty strings
    const words = cleanedText.split(/\s+/).filter((word: string) => word.length > 0);
    
    // Show "View more" if we have more than 32 words
    return words.length > 32;
  }

  shouldShowViewMore(): boolean {
    if (!this.jobDescriptionText?.nativeElement || !this.jobDetails?.description) return false;
    const shouldShow = this.isDescriptionLong(this.jobDescriptionText.nativeElement);
    
    // Get word count for logging
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = this.jobDetails.description;
    const textContent = tempDiv.textContent || tempDiv.innerText || '';
    
    // Clean up the text content - add spaces between words that are concatenated
    let cleanedText = textContent
      .replace(/([a-z])([A-Z])/g, '$1 $2') // Add space between camelCase words
      .replace(/([a-zA-Z])(\d)/g, '$1 $2') // Add space between letters and numbers
      .replace(/(\d)([a-zA-Z])/g, '$1 $2') // Add space between numbers and letters
      .replace(/\s+/g, ' ') // Replace multiple spaces with single space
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

  // Video popup methods
  closeVideoPopup(): void {
    this.videoPopup = false;
    this.showVideoSelection = false; // Hide video selection when closing popup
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
    // For AWS S3 URLs, return a clean format name
    if (videoUrl.includes('x-amz-') || videoUrl.includes('aws') || videoUrl.includes('s3')) {
      // Check if it's an MKV file (common for recordings)
      if (videoUrl.includes('mkv')) {
        return 'MKV';
      }
      // Check if it's an MP4 file
      if (videoUrl.includes('mp4')) {
        return 'MP4';
      }
      // Check if it's a WebM file
      if (videoUrl.includes('webm')) {
        return 'WebM';
      }
      // Default to MP4 for AWS recordings
      return 'MP4';
    }

    // For regular URLs, extract video format from URL
    const extension = videoUrl.split('.').pop()?.toLowerCase();
    if (extension) {
      return extension.toUpperCase();
    }
    return 'MP4';
  }

  getVideoName(videoUrl: string): string {
    // For AWS S3 URLs, return a clean session name
    if (videoUrl.includes('x-amz-') || videoUrl.includes('aws') || videoUrl.includes('s3')) {
      return 'Session';
    }

    // For other URLs, try to extract filename
    const urlParts = videoUrl.split('/');
    const filename = urlParts[urlParts.length - 1];
    if (filename && filename.includes('.')) {
      const nameWithoutExtension = filename.split('.')[0];
      // Clean up the name (remove special characters, etc.)
      return nameWithoutExtension.replace(/[^a-zA-Z0-9\s]/g, '').trim() || 'Session';
    }
    return 'Session';
  }

  getVideoDuration(videoUrl: string): string {
    // TODO: Implement actual video duration calculation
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


  // ✅ Identify a Not Shortlisted round
  isNotShortlistedRound(index: number): boolean {
    const round = this.allInterviewRoundDetails?.[index];
    return round?.interviewDetails?.status?.toLowerCase() === 'notshortlisted' || 
           round?.interviewDetails?.status?.toLowerCase() === 'appnotshortlisted';
  }

  // Method to get the reason for not shortlisted status
  getNotShortlistedReason(index: number): string {
    const round = this.allInterviewRoundDetails?.[index];
    
    // Check various possible locations for the reason
    const reason = round?.reasonForNotShortlisting || 
                   round?.manualShortListDetail?.reason ||
                   round?.shortlistDetail?.reason ||
                   round?.interviewDetails?.reason;
    
    if (reason && reason.trim() !== '') {
      return reason;
    }
    
    // Default fallback message
    return 'The candidate\'s profile did not meet the required criteria.';
  }

  // ✅ Display a friendly label like "Round 1" or "Special Round 1"
  getRoundLabel(i: number): string {
    const round = this.allInterviewRoundDetails?.[i];
    if (!round) return this.items[i]?.label || `Round ${i + 1}`;
    
    const title = round.interviewDetails?.title || this.items[i]?.label || `Round ${i + 1}`;
    
    // For special rounds, extract the round number and format as "Special Round X"
    if (round.isSpecialRound) {
      const specialRoundNumber = round.specialRound || (i + 1);
      return `Special Round ${specialRoundNumber}`;
    }
    
    // For regular rounds, just show "Round X" without any status suffix
    if (title.includes('Round')) {
      const roundNumber = i + 1;
      return `Round ${roundNumber}`;
    }
    
    return title;
  }

  getDotClass(roundLabel: string, roundIndex: number): string {
    // ✅ Add timeline color for not shortlisted rounds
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
    const roundData = this.allInterviewRoundDetails?.[roundIndex];

    if (roundData?.interviewDetails?.interviewScheduleID) {
      const interviewScheduleID = roundData.interviewDetails.interviewScheduleID;

      if (roundData?.feedback && roundData.feedback.length > 0) {
        // Check if there are multiple interviewers with feedback
        const interviewerFeedbacks = roundData.feedback.filter((f: any) => f.interviewerID);
        
        if (interviewerFeedbacks.length > 1) {
          // Multiple interviewers case - create array of feedback data
          const multipleInterviewersData = interviewerFeedbacks.map((feedback: any, index: number) => {
            const interviewerDetails = roundData.interviewerDetails?.find((int: any) => int.userID === feedback.interviewerID) || roundData.interviewerDetails?.[index] || {};
            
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
          // Single interviewer case - use existing logic
          const interviewerFeedback = interviewerFeedbacks[0] || roundData.feedback[0];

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
              interviewerName: roundData.interviewerDetails?.[0]?.name || 'N/A',
              interviewScheduleID: interviewScheduleID,
              round: roundData.interviewDetails?.currentRound || roundIndex + 1,
              candidateID: this.candidateDetails?.userID || null,
              interviewerID: roundData.interviewerDetails?.[0]?.userID || null,
              isSpecialRound: roundData.isSpecialRound || false
            };

            localStorage.setItem("interviewFeedDefaultValue", JSON.stringify(feedbackData));
          }
        }
      } else {
        // No feedback case - check if there are multiple interviewers
        if (roundData.interviewerDetails && roundData.interviewerDetails.length > 1) {
          // Multiple interviewers but no feedback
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
          // Single interviewer, no feedback
          const feedbackData = {
            jobseekerName: this.candidateDetails?.name || 'N/A',
            date: roundData.interviewDetails?.inteviewDate || new Date(),
            interviewerName: roundData.interviewerDetails?.[0]?.name || 'N/A',
            interviewScheduleID: interviewScheduleID,
            round: roundData.interviewDetails?.currentRound || roundIndex + 1,
            candidateID: this.candidateDetails?.userID || null,
            interviewerID: roundData.interviewerDetails?.[0]?.userID || null,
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

      this.router.navigateByUrl(`company/view-edit-feedback/${interviewScheduleID}?mode=view&userType=interviewer`);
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
    const roundData = this.allInterviewRoundDetails?.[roundIndex];

    if (roundData?.interviewDetails?.interviewScheduleID) {
      const interviewScheduleID = roundData.interviewDetails.interviewScheduleID;

      if (roundData?.interviewFeedback) {
        const candidateFeedback = roundData.interviewFeedback;

          const feedbackData = {
            ...candidateFeedback,
            jobseekerName: this.candidateDetails?.name || 'N/A',
            date: roundData.interviewDetails?.inteviewDate || new Date(),
            interviewerName: roundData.interviewerDetails?.[0]?.name || 'N/A',
            interviewScheduleID: interviewScheduleID,
            round: roundData.interviewDetails?.currentRound || roundIndex + 1,
            candidateID: this.candidateDetails?.userID || null,
            interviewerID: roundData.interviewerDetails?.[0]?.userID || null,
          isSpecialRound: roundData.isSpecialRound || false,
          // Map the feedback data to match the form structure
          rating: candidateFeedback.rating || null,
          experienceRating: candidateFeedback.experienceRating || null,
          relevanceRating: candidateFeedback.relevanceRating || null,
          interestLevel: candidateFeedback.interestLevel || null,
          processSmoothness: candidateFeedback.processSmoothness || null,
          backgroundExperience: candidateFeedback.feedback || null, // Map feedback to backgroundExperience
          question: candidateFeedback.question || null,
          improvements: candidateFeedback.improvements || null
          };

          localStorage.setItem("interviewFeedDefaultValue", JSON.stringify(feedbackData));
      } else {
        // If no feedback data exists for this round, create a minimal structure
        const feedbackData = {
          jobseekerName: this.candidateDetails?.name || 'N/A',
          date: roundData.interviewDetails?.inteviewDate || new Date(),
          interviewerName: roundData.interviewerDetails?.[0]?.name || 'N/A',
          interviewScheduleID: interviewScheduleID,
          round: roundData.interviewDetails?.currentRound || roundIndex + 1,
          candidateID: this.candidateDetails?.userID || null,
          interviewerID: roundData.interviewerDetails?.[0]?.userID || null,
          // Set default values to indicate no feedback exists yet
          question: null,
          backgroundExperience: null, // Map feedback to backgroundExperience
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

      this.router.navigateByUrl(`company/view-edit-feedback/${interviewScheduleID}?mode=view&userType=candidate`);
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
      ['NoFace', 'MultipleFaces', 'LookingUp', 'LookingDown', 'LookingLeft', 'LookingRight'].includes(violation.violation)
    );
  }

  getKeyboardViolations(): any[] {
    if (!this.botResultData?.botViolationTracking) return [];
    return this.botResultData.botViolationTracking.filter((violation: any) =>
      ['CopyingAttempt', 'ScreenshotAttempt', 'TabSwitching', 'ForbiddenKey'].includes(violation.violation)
    );
  }

  getVoiceViolations(): any[] {
    if (!this.botResultData?.botViolationTracking) return [];
    return this.botResultData.botViolationTracking.filter((violation: any) =>
      ['VoiceDetected', 'MultipleVoiceDetected'].includes(violation.violation)
    );
  }

  getViolationLabel(violation: string): string {
    const labels: { [key: string]: string } = {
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
    return labels[violation] || violation;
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

  // Getter method for timezone using centralized TimezoneService
  getCandidateTimezone(): string | undefined {
    if (this.candidateCountryID) {
      const timezoneOffset = this.timezoneService.getTimezoneOffsetByCountryId(this.candidateCountryID);
      return this.timezoneService.formatTimezoneForDisplay(timezoneOffset);
    }
    return undefined;
  }

  // Method to convert interview times to local timezone (matching interviews component)
  convertToLocalDateTime(dateStr: string, startTimeStr: string, endTimeStr: string) {
    const dateUtc = new Date(dateStr);

    const parseTime = (timeStr: string) => {
      // Check if time is already in 24-hour format (no AM/PM)
      const is24Hour = !timeStr?.match(/(AM|PM)/i);

      if (is24Hour) {
        // Already in 24-hour format, just parse hours and minutes
        const match = timeStr?.match(/(\d+):(\d+)/);
        if (match) {
          return {
            hour: parseInt(match[1], 10),
            minute: parseInt(match[2], 10)
          };
        }
      } else {
        // Convert from 12-hour to 24-hour format
        const match = timeStr?.match(/(\d+):(\d+)\s*(AM|PM)/i);
        if (match) {
          let hour = parseInt(match[1], 10);
          const minute = parseInt(match[2], 10);
          const period = match[3];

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

    // Always display in 24-hour format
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

  // Method to fetch applied list data when navigated from Jobseekers Applied page
  getAppliedListData(): void {
    if (!this.candidateDetails?.userID) {
      // Wait until candidate details are loaded
      setTimeout(() => this.getAppliedListData(), 500);
      return;
    }

    this.spinnerService.showLoading();
    this.isAppliedListDataLoaded = false; // Mark as not loaded
    
    // First, fetch detailed candidate data using getCandidateDataById (like applied-candidate-details did)
    this.candidateService.getCandidateDataById(this.candidateDetails.userID).subscribe({
      next: (candidatePayload: any) => {
        if (candidatePayload?.success && candidatePayload?.data) {
          // Transform the detailed candidate data
          const data = candidatePayload.data;
          const user = data.user;
          const userDetails = data.userDetails;
          const userSkills = data.userSkills || [];
          const userEmployments = data.userEmployments || [];
          const userJobPreferences = data.userJobPreferences;
          const userEducations = data.userEducations || [];
          const userLocationPreferences = data.userLocationPreferences || [];
          
          // Calculate total experience from employments
          let totalExperience = 0;
          if (userEmployments && userEmployments.length > 0) {
            userEmployments.forEach((emp: any) => {
              if (emp.yearsOfExperience) {
                totalExperience += emp.yearsOfExperience;
              }
            });
          }
          
          // Format preferred locations
          let preferredLocationsStr = 'N/A';
          if (userLocationPreferences && userLocationPreferences.length > 0) {
            // You can format this better if needed - for now just showing count
            preferredLocationsStr = userLocationPreferences.map((loc: any) => loc.cityID).join(', ');
          }
          
          // Map the detailed data to appliedListData structure
          this.appliedListData = {
            name: `${user.firstName} ${user.lastname}`,
            email: user.email,
            number: user.mobile,
            profilePhoto: (user as any).profilePhoto || null,
            experience: totalExperience,
            currentCompany: userEmployments.length > 0 ? userEmployments[0].companyName : 'N/A',
            currentDesignation: userEmployments.length > 0 ? userEmployments[0].jobTitle : 'N/A',
            currentCTC: userJobPreferences?.expectedSalary || 'N/A',
            cityID: userDetails?.cityID || null,
            stateID: userDetails?.stateID || null,
            countryID: user?.countryID || null,
            highestEducation: userEducations.length > 0 ? userEducations[0].degreeID : 'N/A',
            preferredLocations: preferredLocationsStr,
            userSkills: userSkills.map((skill: any) => {
              // If skillName is missing or empty, try to get it from master data
              let skillName = skill.skillName && skill.skillName.trim() !== '' ? skill.skillName : null;
              
              if (!skillName && skill.skillID && this.masterData?.skills) {
                const masterSkill = this.masterData.skills.find((s: any) => s.skillID === skill.skillID);
                skillName = masterSkill?.skillName;
              }
              
              return {
                skillID: skill.skillID,
                skillName: skillName || `Skill ${skill.skillID}`,
                yearsOfExperience: skill.yearsOfExperience || 0
              };
            }),
            userID: user.userID,
            timezone: user?.countryID ? this.timezoneService.getTimezoneOffsetByCountryId(user.countryID) : undefined
          };
          
          // Mark applied list data as loaded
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

  // Helper method to format timezone for display
  getFormattedTimezone(timezone: string | undefined): string {
    return timezone || 'N/A';
  }

  // Helper method to check if navigation is from jobseekers applied
  isFromJobseekersApplied(): boolean {
    return this.navigationSource === 'jobseekers-applied';
  }

  // Helper method to check if navigation is from default/other sources
  isFromDefaultSource(): boolean {
    return this.navigationSource === 'default';
  }

  // Helper method to check if Interview Timeline should be shown
  shouldShowInterviewTimeline(): boolean {
    // For default source, always show timeline
    if (this.isFromDefaultSource()) {
      return true;
    }
    
    // For jobseekers-applied source, show timeline only after applied list data is loaded
    if (this.isFromJobseekersApplied()) {
      return this.isAppliedListDataLoaded;
    }
    
    return true;
  }

  // Helper method to get skill name for applied data, handling cases where skillName is missing
  getSkillNameForAppliedData(skill: any): string {
    // If skillName is already present and not empty, use it
    if (skill.skillName && typeof skill.skillName === 'string' && skill.skillName.trim() !== '') {
      return skill.skillName;
    }
    
    // If skillName is missing or empty but skillID is present, map it from master data
    if (skill.skillID && this.masterData?.skills) {
      const skillID = typeof skill.skillID === 'number' ? skill.skillID : parseInt(skill.skillID);
      const masterSkill = this.masterData.skills.find((s: any) => s.skillID === skillID);
      if (masterSkill && masterSkill.skillName) {
        return masterSkill.skillName;
      }
    }
    
    // Fallback to showing skillID if nothing else works
    return skill.skillID ? `Skill ${skill.skillID}` : 'N/A';
  }

  // Helper method to get highest education name from degreeID
  getHighestEducationName(degreeID: any): string {
    if (!degreeID) return 'N/A';
    
    // If it's already a string (degree name), return it
    if (typeof degreeID === 'string' && isNaN(Number(degreeID))) {
      return degreeID;
    }
    
    // If it's a number (degreeID), map it from master data
    if (this.masterData?.qualifications) {
      const qualification = this.masterData.qualifications.find((q: any) => q.qualificationID === Number(degreeID));
      if (qualification && qualification.qualificationName) {
        return qualification.qualificationName;
      }
    }
    
    // Fallback
    return 'N/A';
  }

  // Method to handle candidate profile only mode (when interviewScheduleID is 0)
  handleCandidateProfileOnly(candidateID: number): void {
    this.spinnerService.showLoading();
    this.candidateID = candidateID;
    
    // Get jobCode from query params
    this.route.queryParams.subscribe((params: any) => {
      const jobCode = params.jobCode || params.jobPosCode;
      
      // Fetch candidate's applied jobs to find the matching job by jobCode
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
            // Find the job matching the jobCode
            matchingJob = appliedJobsResponse.data.searchJobDataList.find(
              (job: any) => job.jobCode === jobCode
            );
          }
          
          // Now fetch candidate profile data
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
                
                // Map userSkills with proper skillName mapping from masterData
                const mappedUserSkills = userSkills.map((skill: any) => {
                  let skillName = skill.skillName && skill.skillName.trim() !== '' ? skill.skillName : null;
                  
                  if (!skillName && skill.skillID && this.masterData?.skills) {
                    const masterSkill = this.masterData.skills.find((s: any) => s.skillID === skill.skillID);
                    skillName = masterSkill?.skillName;
                  }
                  
                  return {
                    ...skill,
                    skillName: skillName || `Skill ${skill.skillID}`
                  };
                });
                
                // Calculate total experience
                let totalExperience = 0;
                if (userEmployments && userEmployments.length > 0) {
                  userEmployments.forEach((emp: any) => {
                    if (emp.yearsOfExperience) {
                      totalExperience += emp.yearsOfExperience;
                    }
                  });
                }
                
                // Format applied date first
                let formattedAppliedDate = 'N/A';
                if (matchingJob?.appliedDate) {
                  try {
                    const date = new Date(matchingJob.appliedDate);
                    if (!isNaN(date.getTime())) {
                      const day = date.getDate().toString().padStart(2, '0');
                      const month = date.toLocaleDateString('en-US', { month: 'long' });
                      const year = date.getFullYear();
                      formattedAppliedDate = `${day} ${month}, ${year}`;
                      this.appliedDate = formattedAppliedDate; // Also set appliedDate for timeline
                    }
                  } catch (error) {
                    formattedAppliedDate = 'N/A';
                    this.appliedDate = 'N/A';
                  }
                } else {
                  this.appliedDate = 'N/A';
                }
                
                // Format preferred locations
                let preferredLocationsStr = 'N/A';
                if (userLocationPreferences && userLocationPreferences.length > 0) {
                  preferredLocationsStr = userLocationPreferences.map((loc: any) => loc.cityID).join(', ');
                }
                
                // Set appliedListData (for jobseeker information box display)
                this.appliedListData = {
                  name: `${user.firstName} ${user.lastname}`,
                  email: user.email,
                  number: user.mobile,
                  profilePhoto: (user as any).profilePhoto || null,
                  experience: totalExperience,
                  currentCompany: userEmployments.length > 0 ? userEmployments[0].companyName : 'N/A',
                  currentDesignation: userEmployments.length > 0 ? userEmployments[0].jobTitle : 'N/A',
                  currentCTC: userJobPreferences?.expectedSalary || 'N/A',
                  cityID: userDetails?.cityID || null,
                  stateID: userDetails?.stateID || null,
                  countryID: user?.countryID || null,
                  highestEducation: userEducations.length > 0 ? userEducations[0].degreeID : 'N/A',
                  preferredLocations: preferredLocationsStr,
                  userSkills: mappedUserSkills,
                  userID: user.userID,
                  timezone: user?.countryID ? this.timezoneService.getTimezoneOffsetByCountryId(user.countryID) : undefined,
                  appliedDate: formattedAppliedDate
                };
                
                // Set candidate details (only properties that exist in CandidateDetails interface)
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
                  source: 'Applied' // Set source as Applied for this case
                };
                
                // Set timezone
                if (user?.countryID) {
                  this.candidateCountryID = user.countryID;
                }
                
                // Initialize empty interview rounds
                this.allInterviewRoundDetails = [];
                this.interviewRoundDetails = {};
                
                // If we found the matching job, use its jobPostID to fetch full job details
                if (matchingJob?.jobPostID) {
                  this.jobPostService.getJobPostByJobPostId(matchingJob.jobPostID).subscribe({
                    next: (jobData: any) => {
                      if (jobData?.success && jobData?.data) {
                        // Set job details (only properties that exist in JobDetails interface)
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
                        
                        // Calculate dynamic height after job details are loaded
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

  // Method to fetch applied date for candidate profile only mode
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
}
