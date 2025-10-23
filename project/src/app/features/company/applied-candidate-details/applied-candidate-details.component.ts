import { Component, Input, OnInit, ViewChild, ElementRef, AfterViewInit, Inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { Router, ActivatedRoute } from '@angular/router';
import { Location } from '@angular/common';
import { UserService } from '../../../shared/services/user.service';
import { CandidateService } from '../../candidate/candidate.service';
import { CompanyService } from '../services/company.service';
import { JobPostService } from '../job-post/job-post.service';
import { PostJobService } from '../job-post/post-job.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';
import { UserData, UserDetails, UserSkill, UserEmployment, UserJobPreferences, UserEducation, UserWorkPermit, UserLocationPreference, UserQualification, CandidatePayload } from '../../candidate/candidate';
import { signal } from '@angular/core';
import * as CryptoJS from 'crypto-js';
import { AvailabilityService } from '../../../shared/components/weekly-hours/weekly-hour.service';
import { environment } from '../../../../environments/environment';
import { HttpClient } from '@angular/common/http';
import { TimezoneService } from '../../../shared/services/timezone.service';
import { Clipboard } from '@angular/cdk/clipboard';
import jsPDF from 'jspdf';

@Component({
  selector: 'hb-applied-candidate-details',
  templateUrl: './applied-candidate-details.component.html',
  styleUrl: './applied-candidate-details.component.scss'
})
export class AppliedCandidateDetailsComponent implements OnInit, AfterViewInit {
  @Input() candidateData: any;
  @Input() candidateID: any;
  @Input() jobCode: any;
  @Input() interviewId: any;
  @ViewChild('interviewVideo', { static: false }) interviewVideo!: ElementRef<HTMLVideoElement>;
  
  companyID: any;
  appliedListData: any;
  interviewRounds: any[] = [];
  currentRound: number = 0;
  totalRounds: number = 0;
  jobData: any;
  interviewData: any;
  jobPostID: number | null = null;
  realAppliedDate: string | null = null; // Add property to store real applied date
  profileImageError: boolean = false; // Track if profile image failed to load

  // Add missing properties from view-interview component
  candidateDetails?: any;
  jobDetails?: any;
  interviewRoundDetails: any;
  selectedStep: number = 0;
  interviewerID: number | null = null;
  allInterviewRoundDetails: any[] = []; // Store all rounds data - same as view-interview
  items: any[] = []; // Items array for timeline - same as view-interview (updated)
  userType: string = ''; // Add userType property like view-interview component
  
  // Add loading state to prevent multiple simultaneous API calls
  isLoadingInterviewDetails: boolean = false;

  // Share functionality properties
  recipientEmail: string = '';
  copied: boolean = false;
  showShareDialog = false;
  hasShownSuccessToast: boolean = false; // Track if success toast has been shown
  isLoadingCandidateData: boolean = false; // Track if candidate data is being loaded
  companyName: string = '';
  loggedInUserName: string = '';

  // Video functionality properties
  videoPopup: boolean = false;
  videoLinks: string[] = [];
  selectedVideoOption: number = 0;
  roundsWithVideos: Set<number> = new Set(); // Track rounds that have videos
  roundsWithoutVideos: Set<number> = new Set(); // Track rounds that don't have videos
  videoDuration: number | null = null;
  currentVideoTime: number = 0;
  playbackSpeeds: number[] = [0.5, 1, 1.25, 1.5, 2];
  playbackRate: number = 1;
  showCustomSpeedInput: boolean = false;
  customPlaybackRate: number = 1;
  showVideoSelection: boolean = false; // Add this property
  isVideoPaused: boolean = true; // Add this property to track video pause state
  
  // New properties for collapsible rounds
  expandedRounds: { [key: number]: boolean } = {};
  autoExpandedRounds: { [key: number]: boolean } = {}; // Track auto-expanded rounds
  
  botResultPopup: boolean = false;
  botResultData: any = {};
  CodingTestPopup: boolean = false;
  parsedCodingFeedback: any[] = [];
  currentTestIndex: number = 0;
  Math = Math;
  difficulty: string = 'Medium';
  isDownloadingPDF: boolean = false;
  numberOfQuestions: number = 0;
  programmingLanguage: string = '';
  user!: UserData;
  userDetails!: UserDetails;
  userSkills!: UserSkill[];
  userEmployments!: UserEmployment[];
  currentCompanies!: Array<UserEmployment>;
  userJobPreferences!: UserJobPreferences;
  userEducations!: UserEducation[];
  userWorkPermits!: Array<UserWorkPermit>;
  userLocationPreferences!: UserLocationPreference[];
  userQualifications!: UserQualification[];
  candidatePayload!: CandidatePayload;
  userImageUrl: any;
  validImage = false;
  images = {
    dummy: `/assets/app-images/dummy-user.png`
  };

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private userService: UserService,
    private candidateService: CandidateService,
    private companyService: CompanyService,
    private jobPostService: JobPostService,
    private postJobService: PostJobService,
    private loadingService: LoadingSpinnerService,

    private toastService: MessageService,
    private availabilityService: AvailabilityService,
    private http: HttpClient,
    private timezoneService: TimezoneService, // Add timezone service
    @Inject(DOCUMENT) private document: Document,
    private location: Location,
    private clipboard: Clipboard
  ) {
    this.companyID = this.userService.getLoginData();
    this.companyID = this.companyID.companyID;
    
    // Initialize company and user data
    const loginData = this.userService.getLoginData();
    if (typeof loginData === 'object' && loginData !== null) {
      this.companyName = loginData.companyName || '';
      this.loggedInUserName = `${loginData.firstName || ''} ${loginData.lastName || ''}`.trim();
    }
  }

  ngOnInit(): void {
    // Initialize userType from localStorage like view-interview component
    const storedData = JSON.parse(localStorage.getItem('loginData') || '{}');
    this.userType = storedData.userType[0] || '';
    
    // Get candidateID from route params (the :id parameter is the candidateID, not interviewId)
    if (!this.candidateID) {
      this.route.paramMap.subscribe((params: any) => {
        if (params.params) {
          this.candidateID = params.params.id;
          this.checkAndLoadData();
        }
      });
    }

    // Get interviewScheduleID and jobCode from query parameters
    if (!this.interviewId || !this.jobCode) {
      this.route.queryParams.subscribe((params: any) => {
        if (params.interviewScheduleID) {
          this.interviewId = params.interviewScheduleID;
          this.checkAndLoadData();
        }
        if (params.jobCode) {
          this.jobCode = params.jobCode;
          this.checkAndLoadData();
        }
      });
    }
    
    // If we have interviewId, candidateID, and jobCode, load data immediately
    if (this.interviewId && this.candidateID && this.jobCode) {
      this.loadCandidateData();
    }
  }

  // Helper method to check if interviewId, candidateID, and jobCode are available and load data
  checkAndLoadData(): void {
    if (this.interviewId && this.candidateID && this.jobCode) {
      this.loadCandidateData();
    }
  }

  ngAfterViewInit(): void {
    // Set the blue line height for the timeline
    this.updateTimelineLineHeight();
  }

  loadCandidateData(): void {
    
    // Prevent multiple simultaneous calls
    if (this.isLoadingCandidateData) {
      return;
    }
    
    // Initialize appliedListData with at least Applied status if not already set
    if (!this.appliedListData) {
      this.appliedListData = {
        name: 'N/A',
        email: 'N/A',
        number: 'N/A',
        experience: 0,
        currentCompany: 'N/A',
        currentDesignation: 'N/A',
        currentLocation: 'N/A',
        currentCTC: 'N/A',
        highestEducation: 'N/A',
        schoolName: 'N/A',
        preferredLocations: [],
        skills: [],
        appliedDate: 'N/A',
        status: 'Applied'
      };
    }

    // PRIORITY 1: If we have both interviewId and candidateID, proceed with both
    if (this.interviewId && this.candidateID) {
      this.isLoadingCandidateData = true;
      // First get applied date, then get candidate data, then get interview details
      this.loadingService.showLoading();
      
      // Get applied date first if we have jobCode
      if (this.jobCode) {
        this.getAppliedDateFromCandidateService();
      }
      
      this.candidateService.getCandidateDataById(this.candidateID).subscribe({
        next: (data: any) => {
          this.isLoadingCandidateData = false;
          this.loadingService.hideLoading();
          if (data.success) {
            this.transformCandidateData(data.data);
            // Now get interview details using the interviewId
            this.getInterviewDetailsDirectly();
            } else {
            // Even if candidate data fails, try to get interview details
            this.getInterviewDetailsDirectly();
          } 
        },
        error: (error: any) => {
          this.isLoadingCandidateData = false;
          this.loadingService.hideLoading();
          // Even if candidate data fails, try to get interview details
          this.getInterviewDetailsDirectly();
        }
      });
      return;
  }

    // PRIORITY 2: If we only have candidateID, get candidate data but no interview details
    if (this.candidateID && !this.interviewId) {
      this.isLoadingCandidateData = true;
      this.loadingService.showLoading();
      
      // Get applied date first if we have jobCode
      if (this.jobCode) {
        this.getAppliedDateFromCandidateService();
      }
      
      this.candidateService.getCandidateDataById(this.candidateID).subscribe({
        next: (data: any) => {
          this.isLoadingCandidateData = false;
          this.loadingService.hideLoading();
          if (data.success) {
            this.transformCandidateData(data.data);
              // Show Applied status without interview details since we don't have interviewId
              this.interviewRounds = [];
              this.totalRounds = 0;
              this.currentRound = 0;
          }
        },
        error: (error: any) => {
          this.isLoadingCandidateData = false;
          this.loadingService.hideLoading();
          // Even if candidate data fails, try to get interview details
          this.getInterviewDetailsDirectly();
        }
      });
    } else if (this.candidateData) {
      this.transformCandidateData(this.candidateData);
      this.getInterviewDataFromCandidate();
    }
  }



  // Method to get applied date using CandidateService
  getAppliedDateFromCandidateService(): void {    
    const payload = {
      userId: this.candidateID,
      pageSize: 100,
      pageNumber: 1,
      startDate: null,
      endDate: null
    };
    
    this.candidateService.getAppliedJobs(payload).subscribe({
      next: (response: any) => {
        
        if (response.success && response.data && response.data.searchJobDataList) {
          // Find the job that matches our jobCode
          const matchingJob = response.data.searchJobDataList.find((job: any) => 
            job.jobPostCode === this.jobCode
          );
          
          
          if (matchingJob && matchingJob.appliedDate) {
            this.realAppliedDate = matchingJob.appliedDate;
            this.updateAppliedDate();
          }
        }
      },
      error: (error: any) => {
        console.error('Error getting applied jobs from CandidateService:', error);
      }
    });
  }

  // Method to update the applied date after we get it from the API
  updateAppliedDate(): void {
    if (this.realAppliedDate && this.appliedListData) {
      try {
        const date = new Date(this.realAppliedDate);
        if (!isNaN(date.getTime())) {
          // Format date as "05 July, 2025" (day, month, year)
          const day = date.getDate().toString().padStart(2, '0');
          const month = date.toLocaleDateString('en-US', { month: 'long' });
          const year = date.getFullYear();
          const formattedAppliedDate = `${day} ${month}, ${year}`;
          
          this.appliedListData.appliedDate = formattedAppliedDate;
        }
      } catch (error) {
      }
    }
  }

  transformCandidateData(data: any): void {
    
    // Reset profile image error flag when loading new data
    this.profileImageError = false;
    
    this.user = data.user;
    this.userDetails = data.userDetails;
    this.userSkills = data.userSkills || [];
    this.userEmployments = data.userEmployments || [];
    this.currentCompanies = this.userEmployments;
    this.userJobPreferences = data.userJobPreferences;
    this.userEducations = data.userEducations || [];
    this.userWorkPermits = data.userWorkPermits || [];
    this.userLocationPreferences = data.userLocationPreferences || [];
    this.userQualifications = data.userQualifications || [];
    this.candidatePayload = data;

    // Format the applied date
    let formattedAppliedDate = 'N/A';
    if (this.realAppliedDate) {
      try {
        const date = new Date(this.realAppliedDate);
        if (!isNaN(date.getTime())) {
          // Format date as "05 July, 2025" (day, month, year)
          const day = date.getDate().toString().padStart(2, '0');
          const month = date.toLocaleDateString('en-US', { month: 'long' });
          const year = date.getFullYear();
          formattedAppliedDate = `${day} ${month}, ${year}`;
        }
      } catch (error) {
        formattedAppliedDate = 'N/A';
      }
    }

    this.appliedListData = {
      name: `${this.user.firstName} ${this.user.lastname}`,
      email: this.user.email,
      number: this.user.mobile,
      experience: this.calculateTotalExperience(this.userEmployments),
      currentCompany: this.userEmployments.length > 0 ? this.userEmployments[0].companyName : 'N/A',
      currentDesignation: this.userEmployments.length > 0 ? this.userEmployments[0].jobTitle : 'N/A',
      currentLocation: this.userEmployments.length > 0 ? this.userEmployments[0].cityID : 'N/A',
      cityID: this.userDetails?.cityID || null,
      stateID: this.userDetails?.stateID || null,
      countryID: this.user?.countryID || null,
      timezone: this.user?.countryID ? this.timezoneService.getTimezoneOffsetByCountryId(this.user.countryID) : undefined,
      currentCTC: this.userJobPreferences?.expectedSalary || 'N/A',
      highestEducation: this.userEducations.length > 0 ? this.userEducations[0].degreeID : 'N/A',
      schoolName: this.userEducations.length > 0 ? this.userEducations[0].school : 'N/A',
      preferredLocations: this.userLocationPreferences?.map((loc: any) => loc.cityID) || [],
      skills: this.userSkills.map((skill: any) => {
        return {
          skillName: skill.skillName || `Skill ${skill.skillID}`,
          yearsOfExperience: skill.yearsOfExperience || 0
        };
      }),
      profilePhoto: (this.user as any).profilePhoto || null,
      appliedDate: formattedAppliedDate,
      status: 'Applied',
      interviewScheduleID: data.interviewScheduleID || null // Add interviewScheduleID if available
    };
    
    this.interviewRounds = [];
    this.totalRounds = 0;
    this.currentRound = 0;
  }

  calculateTotalExperience(employments: any[]): number {
    if (!employments || employments.length === 0) return 0;

    let totalYears = 0;
    employments.forEach(emp => {
      if (emp.yearsOfExperience) {
        totalYears += emp.yearsOfExperience;
      }
    });

    return totalYears;
  }

  getCurrentRound(rounds: any[]): number {
    if (!rounds || rounds.length === 0) return 0;
    
    // Find the last completed round or the round with the latest interview date
    let currentRound = 0;
    
    for (let i = 0; i < rounds.length; i++) {
      const round = rounds[i];
      // If round has a completed status, update current round
      if (round.status && round.status !== 'Pending' && round.status !== 'InterviewScheduled') {
        currentRound = i + 1;
      }
      // If round is scheduled but not completed, it's the current round
      else if (round.status === 'InterviewScheduled' || round.status === 'Pending') {
        currentRound = i + 1;
        break; // Stop at the first scheduled/pending round
      }
    }
    
    return currentRound;
  }

  loadInterviewRounds(): void {
    // Get interview details directly using common service
    this.getInterviewDetailsDirectly();
  }

    getInterviewDetailsDirectly(): void {
    
    // Prevent multiple simultaneous calls
    if (this.isLoadingInterviewDetails) {
      return;
    }
    
    if (this.interviewId) {
      this.isLoadingInterviewDetails = true;
      this.loadingService.showLoading();
      // Use the same service method as view-interview component
      this.companyService.getInterviewDetails(this.interviewId).subscribe({
        next: (data: any) => {
          this.isLoadingInterviewDetails = false;
          if (data.success) {
            this.loadingService.hideLoading();
            
            // Extract data using same structure as view-interview component
            this.candidateDetails = data.data?.candidateDetails;
            this.jobDetails = data.data?.jobDetails;
            
            // Sort interview round details by interviewScheduleID (ascending order)
            const interviewRoundDetails = data.data?.interviewRoundDetails || [];
            interviewRoundDetails.sort((a: any, b: any) => 
              (a?.interviewDetails?.interviewScheduleID || 0) - (b?.interviewDetails?.interviewScheduleID || 0)
            );
            
            // Store all rounds data - same as view-interview
            this.allInterviewRoundDetails = interviewRoundDetails;
            
            // Find the selected step (current interview round) - same logic as view-interview
            this.selectedStep = interviewRoundDetails.findIndex((interview: any) => 
              interview.interviewDetails.interviewScheduleID === Number(this.interviewId)
            );
            if (this.selectedStep < 0) this.selectedStep = 0;
            
            // Get the current interview round details
            this.interviewRoundDetails = interviewRoundDetails[this.selectedStep];
            
            // Process coding feedback if available
            if (this.interviewRoundDetails?.codingFeedback?.length) {
              this.parsedCodingFeedback = this.interviewRoundDetails.codingFeedback
                .map((json: string) => {
                  try {
                    return JSON.parse(json);
                  } catch {
                    return null;
                  }
                })
                .filter((feedback: any) => feedback !== null);
            }
            
            // Process time conversions - use times directly from API since they're already in local timezone
            if (this.interviewRoundDetails?.interviewDetails) {
              // Convert the date to local timezone for display
              const date = new Date(this.interviewRoundDetails.interviewDetails.inteviewDate);
              this.interviewRoundDetails.interviewDetails.localDate = date;
              
              // Use start and end times directly from API (they're already in local timezone)
              this.interviewRoundDetails.interviewDetails.localTime = this.interviewRoundDetails.interviewDetails.startTime;
              this.interviewRoundDetails.interviewDetails.localEndTime = this.interviewRoundDetails.interviewDetails.endTime;

              // Process manual shortlist details if available
              const shortlistDetail = this.interviewRoundDetails.manualShortListDetail || this.interviewRoundDetails.manualShortlistDetail || this.interviewRoundDetails.shortlistDetail;
              if (shortlistDetail?.shortListedDate) {
                const shortlistDate = new Date(shortlistDetail.shortListedDate);
                shortlistDetail.localDate = shortlistDate;
                const hours = shortlistDate.getHours();
                const minutes = shortlistDate.getMinutes();
                const seconds = shortlistDate.getSeconds();
                shortlistDetail.localTime = 
                  `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
              }
            }
            
            // Transform the data for timeline display - simplified like view-interview
            this.transformInterviewDataSimple();
            
            // Set candidate and interviewer IDs
            this.candidateID = this.candidateDetails?.userID ?? null;
            this.interviewerID = this.interviewRoundDetails?.interviewerDetails?.[0]?.userID ?? null;
            
            // Try to get applied date if not already available
            if (!this.realAppliedDate && this.candidateID && this.jobCode) {
              this.getAppliedDateFromCandidateService();
            }
            
            // Only show success toast once
            if (!this.hasShownSuccessToast) {
              this.hasShownSuccessToast = true;
              this.toastService.add({
                summary: 'Success - View Interview',
                severity: 'success',
                detail: 'Interview details successfully loaded.'
              });
            }
            
            // Auto-expand the round based on interviewScheduleID
            this.autoExpandRoundByInterviewScheduleID();
          } else {
            this.loadingService.hideLoading();
            this.toastService.add({
              summary: 'Error - View Interview',
              severity: 'error',
              detail: 'Failed to load interview details'
            });
            // Show Applied status without interview details
            this.interviewRounds = [];
            this.totalRounds = 0;
            this.currentRound = 0;
            
            // Still try to get applied date even if interview details failed
            if (!this.realAppliedDate && this.candidateID && this.jobCode) {
              this.getAppliedDateFromCandidateService();
            }
          }
        },
        error: (error: any) => {
          this.isLoadingInterviewDetails = false;
          this.loadingService.hideLoading();
          this.toastService.add({
            summary: 'Error - View Interview',
            severity: 'error',
            detail: this.userService.getErrorMassage()
          });
          // Show Applied status without interview details
          this.interviewRounds = [];
          this.totalRounds = 0;
          this.currentRound = 0;
          
          // Still try to get applied date even if interview details failed
          if (!this.realAppliedDate && this.candidateID && this.jobCode) {
            this.getAppliedDateFromCandidateService();
          }
        }
      });
    } else {
      // If no interview ID, try to get interview data from candidate data
      this.getInterviewDataFromCandidate();
    }
  }

  // Alternative method to get interview data from candidate data
  getInterviewDataFromCandidate(): void {
    if (this.appliedListData && this.appliedListData.interviewScheduleID) {
      this.interviewId = this.appliedListData.interviewScheduleID;
      this.getInterviewDetailsDirectly();
    } else {
      // Don't clear interview rounds - keep the Applied status visible
      // Only clear if we had interview rounds before
      if (this.interviewRounds.length > 0) {
        this.interviewRounds = [];
        this.totalRounds = 0;
        this.currentRound = 0;
      }
    }
  }

  // NEW METHOD: Get interview details directly using getinterviewsforcompany (skip getjobsdashboard)
  getInterviewDetailsDirectlyByCandidateAndJob(): void {
    this.loadingService.showLoading();
    
    const loginData = this.userService.getLoginData();
    const userID = typeof loginData === 'object' ? loginData?.userID : null;
    
    // Use getinterviewsforcompany directly with candidateId and jobCode
    const interviewFilterPayload = {
      searchParameter: '',
      pageOffSet: 1,
      pageSize: 100,
      jobPostID: null, // We don't have jobPostID yet, but we can search by candidateId
      sortBy: false,
      bulkAction: '',
      interviewType: [],
      interviewStatus: [],
      interviewRound: [],
      minDate: null,
      maxDate: null,
      companyID: Number(this.companyID),
      userID: userID ? Number(userID) : null,
      isNoAccess: false,
      IsSpecialRound: false,
      isJobSeekerProfileTab: true,
      candidateId: Number(this.candidateID)
    };
    
    this.postJobService.getinterviewsforcompany(interviewFilterPayload).subscribe({
      next: (interviewData: any) => {
        this.loadingService.hideLoading();
        
        if (interviewData.success && interviewData.data && interviewData.data.interviewSearchData) {
          const interviews = interviewData.data.interviewSearchData;
          
          // Find the interview for this specific candidate
          const matchingInterview = interviews.find((interview: any) => 
            interview.candidateID == Number(this.candidateID)
          );
          
          if (matchingInterview && matchingInterview.interviewScheduleID) {
            // Store the real applied date if available
            if (matchingInterview.appliedDate) {
              this.realAppliedDate = matchingInterview.appliedDate;
              this.updateAppliedDate();
            } else {
              // Try to get applied date from CandidateService as fallback
              this.getAppliedDateFromCandidateService();
            }
            
            // Use the correct interviewScheduleID to get interview details using the same API as view-interview.component
            this.interviewId = matchingInterview.interviewScheduleID;
            this.getInterviewDetailsDirectly();
          } else {
            // Try to get applied date from CandidateService as fallback
            this.getAppliedDateFromCandidateService();
            // Show Applied status without interview details
            this.interviewRounds = [];
            this.totalRounds = 0;
            this.currentRound = 0;
          }
        } else {
          // Show Applied status without interview details
          this.interviewRounds = [];
          this.totalRounds = 0;
          this.currentRound = 0;
        }
      },
      error: (error: any) => {
        this.loadingService.hideLoading();
        console.error('Error fetching interviews directly:', error);
        
        // Show user-friendly error message
        this.toastService.add({
          summary: 'Warning - Interview Details',
          severity: 'warn',
          detail: 'Unable to fetch interview details, but candidate information is still available.',
          life: 5000
        });
        
        // Try to get applied date from CandidateService as fallback
        this.getAppliedDateFromCandidateService();
        
        // Show Applied status without interview details
        this.interviewRounds = [];
        this.totalRounds = 0;
        this.currentRound = 0;
      }
    });
  }

  // FALLBACK METHOD: Get interview details by job and candidate (complex approach with getjobsdashboard)
  // This is only used when direct interviewId is not available
  viewInterviewScore() {
    this.loadingService.showLoading()
    this.companyService.getbotinterviewdetails(this.interviewRoundDetails.interviewDetails.interviewScheduleID).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading()
        this.botResultPopup = true;
        this.botResultData = res.data
      }, error: (err: Error) => {
        this.loadingService.hideLoading()
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: this.userService.getErrorMassage()
        });
      }
    })
  }

  openCodingTestDialog(): void {
    // Check if codingFeedback is empty
    if (!this.interviewRoundDetails?.codingFeedback?.length) {
      this.toastService.add({ 
        summary: 'Information', 
        severity: 'info', 
        detail: 'Coding test result is not present.' 
      });
      return;
    }
    
    this.CodingTestPopup = true;
    this.currentTestIndex = 0;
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
    doc.text(`Job Post: ${this.jobDetails?.title || 'N/A'}`, marginLeft, currentY);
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
  // Method to get interview details by job and candidate
  getInterviewDetailsByJobAndCandidate(): void {
    
    this.loadingService.showLoading();
    
    // First, get the jobPostID from the jobCode using getjobsdashboard method
    const filterParams = {
      searchParameter: '',
      minDate: '',
      maxDate: '',
      status: ['OPEN', 'ACTIVE', 'CLOSED', 'DRAFTED', 'ONHOLD', 'CANCELLED'],
      jobTypeID: [],
      jobPostedby: [],
      pageOffSet: 1,
      pageSize: 100,
      sortByNew: false,
      companyID: this.companyID,
      jobPostedByEmail: ''
    };
        
    this.jobPostService.getjobsdashboard(filterParams).subscribe({
      next: (response: any) => {
        
        if (response.success && response.data && response.data.companySearchJobDatas) {
          const jobPosts = response.data.companySearchJobDatas;
          
          // Find the job post that matches the jobCode
          const matchingJobPost = jobPosts.find((jobPost: any) => 
            jobPost.jobPostCode === this.jobCode
          );
          
          if (matchingJobPost) {
            
            // Now use the jobPostID and candidateID to get applied candidates
            const appliedCandidatePayload = {
              jobPostID: matchingJobPost.jobPostID,
              candidateID: Number(this.candidateID), // Convert to number
              pageSize: 100,
              pageOffSet: 1,
              sortBy: 'AppliedDate_Dsc'
            };
            
            
            this.postJobService.getAppliedJobSeeker(appliedCandidatePayload).subscribe({
              next: (appliedData: any) => {
                this.loadingService.hideLoading();
                
                if (appliedData.success && appliedData.data && appliedData.data.appliedCandidates && appliedData.data.appliedCandidates.length > 0) {
                  // Find the specific candidate in the applied list
                  const matchingCandidate = appliedData.data.appliedCandidates.find((candidate: any) => 
                    candidate.candidateID == Number(this.candidateID)
                  );
                  
                  if (matchingCandidate && matchingCandidate.interviewScheduleID) {
                    
                    // Store the real applied date if available
                    if (matchingCandidate.appliedDate) {
                      this.realAppliedDate = matchingCandidate.appliedDate;
                      this.updateAppliedDate(); // Call the new method
                    }
                    
                    // Use the correct interviewScheduleID to get interview details using the same API as view-interview.component
                    this.interviewId = matchingCandidate.interviewScheduleID;
                    this.getInterviewDetailsDirectly();
                  } else {                    
                    // Store the real applied date if available (even without interview)
                    if (matchingCandidate && matchingCandidate.appliedDate) {
                      this.realAppliedDate = matchingCandidate.appliedDate;
                      this.updateAppliedDate(); // Call the new method
                    }
                    
                    // Try alternative approach using getinterviewsforcompany
                    this.getInterviewDetailsUsingInterviewsAPI(matchingJobPost.jobPostID);
                  }
                } else {
                  // Try to get applied date from CandidateService as fallback
                  this.getAppliedDateFromCandidateService();
                  // Try alternative approach using getinterviewsforcompany
                  this.getInterviewDetailsUsingInterviewsAPI(matchingJobPost.jobPostID);
                }
              },
              error: (error: any) => {
                this.loadingService.hideLoading();
                console.error('Error getting applied candidates:', error);
                // Try alternative approach using getinterviewsforcompany
                this.getInterviewDetailsUsingInterviewsAPI(matchingJobPost.jobPostID);
              }
            });
          } else {
            this.loadingService.hideLoading();
            // Show Applied status without interview details
            this.interviewRounds = [];
            this.totalRounds = 0;
            this.currentRound = 0;
          }
        } else {
          this.loadingService.hideLoading();
          // Show Applied status without interview details
          this.interviewRounds = [];
          this.totalRounds = 0;
          this.currentRound = 0;
        }
      },
      error: (error: any) => {
        this.loadingService.hideLoading();
        console.error('Error fetching jobs dashboard:', error);
        
        // Show user-friendly error message
        this.toastService.add({
          summary: 'Warning - Job Details',
          severity: 'warn',
          detail: 'Unable to fetch job details, but candidate information is still available.',
          life: 5000
        });
        
        // Try to get applied date from CandidateService as fallback
        this.getAppliedDateFromCandidateService();
        
        // Show Applied status without interview details
        this.interviewRounds = [];
        this.totalRounds = 0;
        this.currentRound = 0;
      }
    });
  }

  // Alternative method to get interview details using getinterviewsforcompany API
  getInterviewDetailsUsingInterviewsAPI(jobPostID: number): void {
    
    this.loadingService.showLoading();
    
    const loginData = this.userService.getLoginData();
    const userID = typeof loginData === 'object' ? loginData?.userID : null;
    
    const interviewFilterPayload = {
      searchParameter: '',
      pageOffSet: 1,
      pageSize: 100,
      jobPostID: jobPostID,
      sortBy: false,
      bulkAction: '',
      interviewType: [],
      interviewStatus: [],
      interviewRound: [],
      minDate: null,
      maxDate: null,
      companyID: Number(this.companyID),
      userID: userID ? Number(userID) : null,
      isNoAccess: false,
      IsSpecialRound: false,
      isJobSeekerProfileTab: true,
      candidateId: Number(this.candidateID)
    };
    
    
    this.postJobService.getinterviewsforcompany(interviewFilterPayload).subscribe({
      next: (interviewData: any) => {
        this.loadingService.hideLoading();
        
        if (interviewData.success && interviewData.data && interviewData.data.interviewSearchData) {
          const interviews = interviewData.data.interviewSearchData;
          
          // Find the interview for this specific candidate and job
          const matchingInterview = interviews.find((interview: any) => 
            interview.candidateID == Number(this.candidateID) && 
            interview.jobPostID == jobPostID
          );
          
          if (matchingInterview && matchingInterview.interviewScheduleID) {
            
            // Store the real applied date if available
            if (matchingInterview.appliedDate) {
              this.realAppliedDate = matchingInterview.appliedDate;
              this.updateAppliedDate(); // Call the new method
            } else {
              // Try to get applied date from CandidateService as fallback
              this.getAppliedDateFromCandidateService();
            }
            
            // Use the correct interviewScheduleID to get interview details using the same API as view-interview.component
            this.interviewId = matchingInterview.interviewScheduleID;
            this.getInterviewDetailsDirectly();
          } else {
            // Try to get applied date from CandidateService as fallback
            this.getAppliedDateFromCandidateService();
            // Show Applied status without interview details
            this.interviewRounds = [];
            this.totalRounds = 0;
            this.currentRound = 0;
          }
        } else {
          // Show Applied status without interview details
          this.interviewRounds = [];
          this.totalRounds = 0;
          this.currentRound = 0;
        }
      },
      error: (error: any) => {
        this.loadingService.hideLoading();
        // Show Applied status without interview details
        this.interviewRounds = [];
        this.totalRounds = 0;
        this.currentRound = 0;
      }
    });
  }





  // Simplified transform method that matches view-interview approach
  transformInterviewDataSimple(): void {
    if (this.allInterviewRoundDetails && this.allInterviewRoundDetails.length > 0) {
      // Create items array like view-interview component
      this.items = [];
      
      this.allInterviewRoundDetails.forEach((item: any, index: number) => {
        if (item.isSpecialRound) {
          this.items.push({
            label: `Special Round ${item.specialRound}`,
            command: (event: any) => {
              this.interviewRoundDetails = item;
              
              // Process coding feedback if available
              if (this.interviewRoundDetails?.codingFeedback?.length) {
                this.parsedCodingFeedback = this.interviewRoundDetails.codingFeedback
                  .map((json: string) => {
                    try {
                      return JSON.parse(json);
                    } catch {
                      return null;
                    }
                  })
                  .filter((feedback: any) => feedback !== null);
              }
              
              // Process time conversions
              if (this.interviewRoundDetails?.interviewDetails) {
                const date = new Date(this.interviewRoundDetails.interviewDetails.inteviewDate);
                this.interviewRoundDetails.interviewDetails.localDate = date;
                this.interviewRoundDetails.interviewDetails.localTime = this.interviewRoundDetails.interviewDetails.startTime;
                this.interviewRoundDetails.interviewDetails.localEndTime = this.interviewRoundDetails.interviewDetails.endTime;
              }
            }
          });
        } else {
          this.items.push({
            label: `Round ${item.interviewDetails?.currentRound || index + 1}`,
            command: (event: any) => {
              this.interviewRoundDetails = item;
              
              // Process coding feedback if available
              if (this.interviewRoundDetails?.codingFeedback?.length) {
                this.parsedCodingFeedback = this.interviewRoundDetails.codingFeedback
                  .map((json: string) => {
                    try {
                      return JSON.parse(json);
                    } catch {
                      return null;
                    }
                  })
                  .filter((feedback: any) => feedback !== null);
              }
              
              // Process time conversions
              if (this.interviewRoundDetails?.interviewDetails) {
                const date = new Date(this.interviewRoundDetails.interviewDetails.inteviewDate);
                this.interviewRoundDetails.interviewDetails.localDate = date;
                this.interviewRoundDetails.interviewDetails.localTime = this.interviewRoundDetails.interviewDetails.startTime;
                this.interviewRoundDetails.interviewDetails.localEndTime = this.interviewRoundDetails.interviewDetails.endTime;
              }
            }
          });
        }
      });
      
      // Process each round detail to create interviewRounds array with detailed data
      this.interviewRounds = this.allInterviewRoundDetails.map((roundDetail: any, index: number) => {
        // Extract round information from the round detail
        const round = roundDetail.interviewDetails?.currentRound || roundDetail.round || (index + 1);
        const isSpecialRound = roundDetail.isSpecialRound || false;
        const specialRound = roundDetail.specialRound || null;
        
        // Extract interview details from the round
        const interviewDetails = roundDetail.interviewDetails || {};
        
        // Use times directly from API since they're already in the correct timezone
        let localDate = null;
        let localTime = null;
        let localEndTime = null;
        
        if (interviewDetails.inteviewDate) {
          // Convert the date to local timezone for display
          const date = new Date(interviewDetails.inteviewDate);
          localDate = date; // Store the full date object for formatting
        }
        
        // Use start and end times directly from API (they're already in local timezone)
        localTime = interviewDetails.startTime || 'TBD';
        localEndTime = interviewDetails.endTime || 'TBD';
        
        // Process manual shortlist details if available
        let manualShortlistDate = null;
        let manualShortlistTime = null;
        
        // Check for manual shortlist details in multiple possible locations
        let shortlistDetail = roundDetail.manualShortListDetail || roundDetail.manualShortlistDetail || roundDetail.shortlistDetail;
        
        if (shortlistDetail?.shortListedDate) {
          const shortlistDate = new Date(shortlistDetail.shortListedDate);
          manualShortlistDate = shortlistDate;

          // Extract time in local timezone format (24-hour format)
          const hours = shortlistDate.getHours();
          const minutes = shortlistDate.getMinutes();
          const seconds = shortlistDate.getSeconds();

          // Format as HH:mm:ss (24-hour format)
          manualShortlistTime = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }
        
        const roundData = {
          round: isSpecialRound ? `Special Round ${specialRound}` : `Round ${round}`,
          date: localDate ? localDate.toLocaleDateString('en-US', { 
            day: '2-digit', 
            month: 'long', 
            year: 'numeric' 
          }) : 'TBD',
          // Store the actual date for sorting purposes
          actualDate: localDate ? localDate : null,
          status: interviewDetails.status || 'Pending',
          interviewType: interviewDetails.interviewTypeID || interviewDetails.interviewType || 'Virtual',
          startTime: localTime || 'TBD',
          endTime: localEndTime || 'TBD',
          shortlistedByName: shortlistDetail?.shortListedByName || 'N/A',
          shortlistDateTime: manualShortlistDate && manualShortlistTime ? 
            manualShortlistDate.toLocaleDateString('en-US', { 
              day: '2-digit', 
              month: 'long', 
              year: 'numeric' 
            }) + ', ' + manualShortlistTime : 'N/A',
          shortlistReason: shortlistDetail?.reason || 'N/A',
          interviewerDetails: roundDetail.interviewerDetails || [],
          hasVideo: interviewDetails.interviewScheduleID ? true : false,
          hasFeedback: true, // Always show feedback buttons for now
          interviewScheduleID: interviewDetails.interviewScheduleID,
          isSpecialRound: isSpecialRound,
          specialRound: specialRound,
          needsScheduling: !interviewDetails.interviewScheduleID
        };
        
        return roundData;
      });
      
      // Sort rounds by actual interview date (ascending order), then by interviewScheduleID as tiebreaker
      this.interviewRounds.sort((a, b) => {
        // If both have actual dates, sort by date first
        if (a.actualDate && b.actualDate) {
          const dateResult = a.actualDate.getTime() - b.actualDate.getTime();
          // If dates are the same, sort by interviewScheduleID as tiebreaker
          if (dateResult === 0) {
            return (a.interviewScheduleID || 0) - (b.interviewScheduleID || 0);
          }
          return dateResult;
        }
        // If only one has a date, prioritize it
        if (a.actualDate && !b.actualDate) return -1;
        if (!a.actualDate && b.actualDate) return 1;
        // If neither has a date, sort by interviewScheduleID
        return (a.interviewScheduleID || 0) - (b.interviewScheduleID || 0);
      });
      
      this.totalRounds = this.interviewRounds.length;
      this.currentRound = this.getCurrentRound(this.interviewRounds);
      
      // Check video availability for all rounds after data is loaded
      this.checkVideoAvailabilityForAllRounds();
      
      // Update timeline line height after data is loaded
      this.updateTimelineLineHeight();
    } else {
      // No interview data available, show empty timeline
      this.items = [];
      this.interviewRounds = [];
      this.totalRounds = 0;
      this.currentRound = 0;
      
      // Update timeline line height even when no data
      this.updateTimelineLineHeight();
    }
  }

  transformInterviewData(): void {
    if (this.interviewData && this.interviewData.interviewRoundDetails) {
      
      // Process all round details (including No Show rounds)
      const roundDetails = this.interviewData.interviewRoundDetails;
      
      
      // Process each round detail directly like view-interview component
      this.interviewRounds = roundDetails.map((roundDetail: any, index: number) => {
        
        // Extract round information from the round detail
        const round = roundDetail.interviewDetails?.currentRound || roundDetail.round || (index + 1);
        const isSpecialRound = roundDetail.isSpecialRound || false;
        const specialRound = roundDetail.specialRound || null;
        
        // Extract interview details from the round
        const interviewDetails = roundDetail.interviewDetails || {};
        
        // Use times directly from API since they're already in the correct timezone
        let localDate = null;
        let localTime = null;
        let localEndTime = null;
        
        if (interviewDetails.inteviewDate) {
          // Convert the date to local timezone for display
          const date = new Date(interviewDetails.inteviewDate);
          localDate = date; // Store the full date object for formatting
        }
        
        // Use start and end times directly from API (they're already in local timezone)
        localTime = interviewDetails.startTime || 'TBD';
        localEndTime = interviewDetails.endTime || 'TBD';
        
        // Process manual shortlist details if available
        let manualShortlistDate = null;
        let manualShortlistTime = null;
        
        // Check for manual shortlist details in multiple possible locations
        let shortlistDetail = roundDetail.manualShortListDetail || roundDetail.manualShortlistDetail || roundDetail.shortlistDetail;
        
        if (shortlistDetail?.shortListedDate) {
          const shortlistDate = new Date(shortlistDetail.shortListedDate);
          manualShortlistDate = shortlistDate;

          // Extract time in local timezone format (24-hour format)
          const hours = shortlistDate.getHours();
          const minutes = shortlistDate.getMinutes();
          const seconds = shortlistDate.getSeconds();

          // Format as HH:mm:ss (24-hour format)
          manualShortlistTime = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }
        
        const roundData = {
          round: isSpecialRound ? `Special Round ${specialRound}` : `Round ${round}`,
          date: localDate ? localDate.toLocaleDateString('en-US', { 
            day: '2-digit', 
            month: 'long', 
            year: 'numeric' 
          }) : 'TBD',
          // Store the actual date for sorting purposes
          actualDate: localDate ? localDate : null,
          status: interviewDetails.status || 'Pending',
          interviewType: interviewDetails.interviewTypeID || interviewDetails.interviewType || 'Virtual',
          startTime: localTime || 'TBD',
          endTime: localEndTime || 'TBD',
          shortlistedByName: shortlistDetail?.shortListedByName || 'N/A',
          shortlistDateTime: manualShortlistDate && manualShortlistTime ? 
            manualShortlistDate.toLocaleDateString('en-US', { 
              day: '2-digit', 
              month: 'long', 
              year: 'numeric' 
            }) + ', ' + manualShortlistTime : 'N/A',
          shortlistReason: shortlistDetail?.reason || 'N/A',
          interviewerDetails: roundDetail.interviewerDetails || [],
          hasVideo: interviewDetails.interviewScheduleID ? true : false,
          hasFeedback: true, // Always show feedback buttons for now
          interviewScheduleID: interviewDetails.interviewScheduleID,
          isSpecialRound: isSpecialRound,
          specialRound: specialRound,
          needsScheduling: !interviewDetails.interviewScheduleID
        };
        
        return roundData;
      });
      
      // Sort rounds by actual interview date (ascending order), then by interviewScheduleID as tiebreaker
      this.interviewRounds.sort((a, b) => {
        // If both have actual dates, sort by date first
        if (a.actualDate && b.actualDate) {
          const dateResult = a.actualDate.getTime() - b.actualDate.getTime();
          // If dates are the same, sort by interviewScheduleID as tiebreaker
          if (dateResult === 0) {
            return (a.interviewScheduleID || 0) - (b.interviewScheduleID || 0);
          }
          return dateResult;
        }
        // If only one has a date, put the one with date first
        if (a.actualDate && !b.actualDate) {
          return -1;
        }
        if (!a.actualDate && b.actualDate) {
          return 1;
        }
        // If neither has a date, sort by interviewScheduleID
        return (a.interviewScheduleID || 0) - (b.interviewScheduleID || 0);
      });
      
      this.totalRounds = this.interviewRounds.length;
      this.currentRound = this.getCurrentRound(this.interviewRounds);
      
      // Check video availability for all rounds after data is loaded
      this.checkVideoAvailabilityForAllRounds();
    } else {
      // No interview data available, show empty timeline
      this.interviewRounds = [];
      this.totalRounds = 0;
      this.currentRound = 0;
    }
  }



  getInitials(name: string): string {
    if (!name) return '';
    return name.split(' ').map(n => n.charAt(0)).join('').toUpperCase();
  }

  getAvatarColor(data: any): string {
    const colors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
      '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9'
    ];
    const name = data?.name || '';
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  }

  isDummyPhoto(photoUrl: string): boolean {
    return !photoUrl || photoUrl.includes('dummy') || photoUrl.includes('default');
  }

  onImageError(event: any): void {
    // Set flag to indicate image failed to load
    this.profileImageError = true;
  }

  viewFullProfile(): void {
    this.router.navigateByUrl(`company/job-seeker-profile-tab/${this.candidateID}?activeTab=0`);
  }

  onBack(): void {
    this.location.back();
  }

  scheduleInterview(): void {
    this.router.navigateByUrl(`company/jobs/schedule-interview`);
  }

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

  viewVideo(roundIndex: number): void {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    
    if (roundData?.interviewDetails?.interviewScheduleID) {
      // Clear any previous video links before fetching new ones
      this.videoLinks = [];
      this.videoLink.set('');
      this.videoDuration = null;
      this.currentVideoTime = 0;
      this.showVideoSelection = false;
      
      this.getVideoLinks(roundData.interviewDetails.interviewScheduleID);
      // Don't open popup immediately - wait for video links to be fetched
    } else {
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'No interview schedule ID found for this round',
        life: 3000
      });
    }
  }

  closeVideoPopup(): void {
    this.videoPopup = false;
    this.videoLinks = [];
    this.selectedVideoOption = 0;
    this.videoLink.set('');
    this.videoDuration = null;
    this.currentVideoTime = 0;
    this.showVideoSelection = false; // Reset video selection state
    this.isVideoPaused = true; // Reset video pause state
  }

  getVideoLinks(interviewScheduleID: number): void {
    this.loadingService.showLoading();
    
    // Get video links for the specific interview
    this.companyService.getinterviewrecordingslink(interviewScheduleID).subscribe({
      next: (response: any) => {
        this.loadingService.hideLoading();
        
        if (response.success && response.data) {
          try {
            const decryptedLinks: string[] = this.decrypt(response.data);
            
            if (Array.isArray(decryptedLinks) && decryptedLinks.length > 0) {
              this.videoLinks = decryptedLinks;
              this.selectedVideoOption = 0;
              this.videoLink.set(decryptedLinks[0]);
              
              // Track that this round has videos
              this.roundsWithVideos.add(interviewScheduleID);
              
              // Only open popup when we have actual video recordings
              this.videoPopup = true;
              
              // Fix: Load and play the first video after popup renders and we have valid URLs
              setTimeout(() => {
                const el = this.interviewVideo?.nativeElement;
                if (el && this.videoLink()) {
                  el.load();
                  // Optional: auto-play
                  el.play().catch((error: any) => {
                    // Don't show error for autoplay blocking - this is normal
                  });
                }
              }, 100); // Increased delay to ensure DOM is fully rendered
            } else {
              // Track that this round doesn't have videos
              this.roundsWithoutVideos.add(interviewScheduleID);
              
              this.toastService.add({
                severity: 'error',
                summary: 'Error',
                detail: 'No recordings found!',
                life: 3000
              });
              // Don't open popup when no recordings are found
            }
          } catch (e) {
            console.error('Decryption error:', e);
            // Track that this round doesn't have videos due to decryption error
            this.roundsWithoutVideos.add(interviewScheduleID);
            
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: 'Failed to decrypt video links.',
              life: 3000
            });
          }
        } else {
          // Track that this round doesn't have videos due to no data
          this.roundsWithoutVideos.add(interviewScheduleID);
          
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'No video data received from server.',
            life: 3000
          });
        }
      },
      error: (error: any) => {
        this.loadingService.hideLoading();
        console.error('Error fetching video links:', error);
        // Track that this round doesn't have videos due to API error
        this.roundsWithoutVideos.add(interviewScheduleID);
        
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to load video links',
          life: 3000
        });
      }
    });
  }

  // Decrypt function for video links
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

  // Video player methods
  onLoadedMetadata(): void {
    if (this.interviewVideo && this.interviewVideo.nativeElement) {
      this.videoDuration = this.interviewVideo.nativeElement.duration;
    }
  }

  onTimeUpdate(): void {
    // Update current time for progress bar
    if (this.interviewVideo && this.interviewVideo.nativeElement) {
      this.currentVideoTime = this.interviewVideo.nativeElement.currentTime;
    }
  }

  onPlay(): void {
    this.isVideoPaused = false;
  }

  onPause(): void {
    this.isVideoPaused = true;
  }

  formatDuration(duration: number): string {
    const hours = Math.floor(duration / 3600);
    const minutes = Math.floor((duration % 3600) / 60);
    const seconds = Math.floor(duration % 60);
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    } else {
      return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }
  }

  getMimeType(link: string): string {
    if (link.includes('.mp4')) return 'video/mp4';
    if (link.includes('.webm')) return 'video/webm';
    if (link.includes('.ogg')) return 'video/ogg';
    return 'video/mp4'; // default
  }

  onPlaybackRateChange(value: any): void {
    if (value === 'custom') {
      this.showCustomSpeedInput = true;
    } else {
      this.showCustomSpeedInput = false;
      this.playbackRate = value;
      if (this.interviewVideo && this.interviewVideo.nativeElement) {
        this.interviewVideo.nativeElement.playbackRate = this.playbackRate;
      }
    }
  }

  applyCustomSpeed(): void {
    if (this.customPlaybackRate >= 0.1 && this.customPlaybackRate <= 5) {
      this.playbackRate = this.customPlaybackRate;
      if (this.interviewVideo && this.interviewVideo.nativeElement) {
        this.interviewVideo.nativeElement.playbackRate = this.playbackRate;
      }
      this.showCustomSpeedInput = false;
    }
  }

  // Video selection methods
  toggleVideoSelection(): void {
    this.showVideoSelection = !this.showVideoSelection;
  }

  getVideoFormat(videoUrl: string): string {
    if (videoUrl.includes('.mp4')) return 'MP4';
    if (videoUrl.includes('.webm')) return 'WebM';
    if (videoUrl.includes('.ogg')) return 'OGG';
    return 'Video';
  }

  getVideoDuration(videoUrl: string): string {
    // For now, return a placeholder. In a real implementation, you might want to fetch actual durations
    if (videoUrl.includes('session-1753389301252')) {
      return '45:30'; // First session duration
    } else if (videoUrl.includes('session-1753393152634')) {
      return '32:15'; // Second session duration
    }
    return '--:--';
  }

  getProgressPercentage(): number {
    if (!this.videoDuration) return 0;
    return (this.currentVideoTime / this.videoDuration) * 100;
  }

  // Video control methods
  skipBackward(): void {
    if (this.interviewVideo && this.interviewVideo.nativeElement) {
      const video = this.interviewVideo.nativeElement;
      const newTime = Math.max(0, video.currentTime - 10);
      video.currentTime = newTime;
      this.currentVideoTime = newTime;
    }
  }

  skipForward(): void {
    if (this.interviewVideo && this.interviewVideo.nativeElement) {
      const video = this.interviewVideo.nativeElement;
      const newTime = Math.min(video.duration, video.currentTime + 10);
      video.currentTime = newTime;
      this.currentVideoTime = newTime;
    }
  }

  togglePlayPause(): void {
    if (this.interviewVideo && this.interviewVideo.nativeElement) {
      const video = this.interviewVideo.nativeElement;
      if (video.paused) {
        video.play().catch((error) => {
          console.log('Play failed:', error);
        });
        this.isVideoPaused = false;
      } else {
        video.pause();
        this.isVideoPaused = true;
      }
    }
  }

  onVideoError(evt: Event): void {
    const videoElement = evt.target as HTMLVideoElement;
    const error = videoElement.error;
    
    console.error('Video error:', evt);
    console.error('Video error details:', error);
    
    // Don't show error for autoplay blocking or if video is not ready
    if (error && error.code !== 4) { // MEDIA_ERR_SRC_NOT_SUPPORTED
      this.toastService.add({
        severity: 'error',
        summary: 'Playback error',
        detail: 'Could not load the recording. The video format may not be supported or the link may have expired.',
        life: 5000
      });
      
      // Log more details for debugging
      console.error('Video error code:', error.code);
      console.error('Video error message:', error.message);
      console.error('Current video URL:', this.videoLink());
    }
  }

  onClickVideo(video: string, index: number): void {
    this.selectedVideoOption = index;
    this.videoLink.set(video);
    this.showVideoSelection = false; // Close video selection after selecting
    
    // With direct src binding, the video should auto-reload
    // But we can still call load() to ensure it works
    if (this.interviewVideo && this.interviewVideo.nativeElement) {
      this.interviewVideo.nativeElement.load();
      this.interviewVideo.nativeElement.play().catch(() => {/* ignore if autoplay blocked */});
    }
  }

  // Signal for video link
  videoLink = signal<string>('');

  redirectToInterviewer(interviewer: any): void {
    if (interviewer && interviewer.userID) {
      this.router.navigateByUrl(`company/interviewer-profile/${interviewer.userID}`);
    }
  }

  // Progress bar methods (same as view-applied-candidate)
  getRoundsArray(appliedListData: any): string[] {
    if (!appliedListData) return ['Applied'];
    
    const rounds = ['Applied'];
    const totalRounds = this.totalRounds || 3;
    
    for (let i = 1; i <= totalRounds; i++) {
      rounds.push(`Round ${i}`);
    }
    
    rounds.push('Final selection & Joining');
    return rounds;
  }

  // ✅ Identify a Not Shortlisted round
  isNotShortlistedRound(index: number): boolean {
    const round = this.allInterviewRoundDetails?.[index];
    return round?.interviewDetails?.status?.toLowerCase() === 'notshortlisted';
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

  getDotClass(round: string, i: number, appliedListData: any): string {
    const current = this.currentRound || 0;
    const totalRounds = this.totalRounds || 0;
    const status = (appliedListData?.status || '').toLowerCase();
    
    // ✅ Add timeline color for not shortlisted rounds
    if (this.isNotShortlistedRound(i)) {
      return 'dot-not-shortlisted';
    }
    
    // Note: i is the index within interviewRounds array (0 = first interview round, 1 = second, etc.)
    // Applied is handled separately in the HTML template
    
    // If no interview rounds, all dots should be grey
    if (totalRounds === 0) {
      return 'dot-upcoming';
    }
    
    // Get the actual round data to check its status
    const roundData = this.allInterviewRoundDetails?.[i];
    const roundStatus = roundData?.interviewDetails?.status?.toLowerCase();
    
    // If this round has any status (scheduled, completed, noshow, decisionpending, etc.), it's active
    if (roundStatus && roundStatus !== '') {
      return 'dot-current'; // yellow for active rounds
    }
    
    // If this round is within the current range (has been reached), show as yellow
    if (i <= current) {
      return 'dot-current'; // yellow for rounds in progress
    }
    
    // Future rounds are grey
    return 'dot-upcoming';
  }

  getDotPosition(i: number, total: number): number {
    return (i / (total - 1)) * 100;
  }

  getLineColorForSegment(segmentIndex: number, appliedListData: any): string {
    const currentRound = this.currentRound || 0;
    const totalRounds = this.totalRounds || 0;
    const status = (appliedListData?.status || '').toLowerCase();
    const rounds = this.getRoundsArray(appliedListData);
    const isLastRound = currentRound === rounds.length - 1;
    
    // If candidate is on the last round and decision is pending, show blue line
    if (isLastRound && status === 'decisionpending') {
      return '#52ABD7'; // blue
    }
    
    // If candidate is in "Applied" status, show partial blue line (15%) from Applied to Round 1
    if (status === 'applied') {
      if (segmentIndex === 0) {
        return '#52ABD7'; // blue for first 15% of the segment to show round started
      }
      return '#E9E9E9'; // grey for all other segments when in applied status
    }
    
    // Show blue line up to current round (including current round)
    if (segmentIndex < currentRound) {
      return '#52ABD7'; // blue for completed segments only
    }
    
    // For current round, show blue only for active/progressing statuses
    if (segmentIndex === currentRound) {
      if (status === 'applied') {
        return '#E9E9E9'; // grey when still in applied status
      }
      return '#52ABD7'; // blue for current round in progress
    }
    
    // Otherwise show grey line
    return '#E9E9E9'; // grey
  }

  // New method to get line color for timeline entries
  getTimelineLineColor(entryIndex: number, appliedListData: any): string {
    const currentRound = this.currentRound || 0;
    const status = (appliedListData?.status || '').toLowerCase();
    const totalRounds = this.totalRounds || 0;
    const rounds = this.getRoundsArray(appliedListData);
    const isLastRound = currentRound === rounds.length - 1;
    
    // Applied entry (index 0)
    if (entryIndex === 0) {
      // Show blue line only if candidate has moved past applied status
      if (currentRound > 0) {
        return '#52ABD7'; // light blue line
      }
      return '#E9E9E9'; // grey line
    }
    
    // Round entries (index 1 onwards)
    const roundIndex = entryIndex - 1; // Convert to 0-based round index
    
    // If this is the last round, don't show any line after it
    if (roundIndex >= totalRounds - 1) {
      return 'transparent'; // no line after last round
    }
    
    // Check if this round has a dark blue dot
    const dotClass = this.getDotClass(`Round ${roundIndex + 1}`, roundIndex + 1, appliedListData);
    
    // If this round has a dark blue dot (completed or current), show blue line
    if (dotClass === 'dot-completed' || dotClass === 'dot-current') {
      return '#52ABD7'; // light blue line
    }
    
    // If this round has a grey/silver dot, show grey line
    if (dotClass === 'dot-upcoming') {
      return '#E9E9E9'; // grey line
    }
    
    // Default to grey
    return '#E9E9E9';
  }

  // New method to get continuous line color for the entire timeline
  getTimelineContinuousLineColor(appliedListData: any): string {
    const currentRound = this.currentRound || 0;
    const status = (appliedListData?.status || '').toLowerCase();
    
    // If candidate is still in applied status, show grey line
    if (currentRound === 0 && status === 'applied') {
      return '#E9E9E9'; // grey line
    }
    
    // If candidate has moved past applied, show blue line up to current round
    if (currentRound > 0) {
      return '#52ABD7'; // light blue line
    }
    
    return '#E9E9E9'; // grey line
  }

  // New method to get line height based on current round (like view-applied-candidate)
  getTimelineLineHeight(appliedListData: any): string {
    const currentRound = this.currentRound || 0;
    const totalRounds = this.totalRounds || 0;
    const status = (appliedListData?.status || '').toLowerCase();
    
    // If candidate is still in applied status, show minimal line
    if (currentRound === 0 && status === 'applied') {
      return '24px'; // Just a small line from Applied to Round 1
    }
    
    // Calculate height based on current round
    // Each round takes approximately 24px + content height
    // For simplicity, we'll use a percentage approach
    const totalEntries = totalRounds + 1; // +1 for Applied
    const currentEntry = currentRound + 1; // +1 because Applied is entry 0
    
    // Calculate percentage of timeline completed
    const percentage = (currentEntry / totalEntries) * 100;
    
    // Convert percentage to actual height
    // Assuming total timeline height is around 300px (adjust as needed)
    const totalHeight = 300;
    const lineHeight = (percentage / 100) * totalHeight;
    
    return `${Math.max(lineHeight, 24)}px`; // Minimum 24px
  }

  // New method to get the exact position where blue line should stop
  getBlueLineStopPosition(appliedListData: any): string {
    const currentRound = this.currentRound || 0;
    const totalRounds = this.totalRounds || 0;
    const status = (appliedListData?.status || '').toLowerCase();
    
    // If candidate is still in applied status, show minimal blue line
    if (currentRound === 0 && status === 'applied') {
      return '36px'; // Blue line stops just after Applied dot
    }
    
    // If no interview rounds, just show line to Applied
    if (totalRounds === 0) {
      return '36px';
    }
    
    // Count the number of active rounds (rounds with status)
    let activeRoundsCount = 0;
    if (this.allInterviewRoundDetails && this.allInterviewRoundDetails.length > 0) {
      for (let i = 0; i < this.allInterviewRoundDetails.length; i++) {
        const roundData = this.allInterviewRoundDetails[i];
        const roundStatus = roundData?.interviewDetails?.status?.toLowerCase();
        if (roundStatus && roundStatus !== '') {
          activeRoundsCount++;
        }
      }
    }
    
    // If no active rounds found, fallback to currentRound
    if (activeRoundsCount === 0) {
      activeRoundsCount = Math.max(1, currentRound + 1);
    }
    
    // Calculate position dynamically based on actual active rounds
    // Applied dot is at position 0, each round adds ~120px
    const baseHeight = 36; // Start after Applied dot
    const entryHeight = 120; // Approximate height per entry
    
    // Blue line should go to the last active round dot
    const lastActiveRoundDotPosition = baseHeight + (activeRoundsCount * entryHeight);
    
    return `${lastActiveRoundDotPosition}px`;
  }

  // Method to update the timeline line height CSS variable
  updateTimelineLineHeight(): void {
    // Check if we're in a browser environment
    if (typeof this.document !== 'undefined') {
      // Use setTimeout to ensure DOM is ready
      setTimeout(() => {
        const timelineElement = this.document.querySelector('.timeline-integrated');
        if (timelineElement) {
          const blueLineHeight = this.getBlueLineStopPosition(this.appliedListData);
          (timelineElement as HTMLElement).style.setProperty('--blue-line-height', blueLineHeight);
        }
      }, 100);
    }
  }

  getRoundMarkerClass(status: string): string {
    switch (status?.toLowerCase()) {
      case 'shortlisted':
        return 'shortlisted-marker';
      case 'no show':
      case 'noshow':
        return 'noshow-marker';
      case 'pending':
        return 'pending-marker';
      case 'completed':
        return 'completed-marker';
      default:
        return 'pending-marker';
    }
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

  // Helper method to format timezone display using centralized TimezoneService
  getFormattedTimezone(timezoneOffset: string | undefined | null): string {
    return this.timezoneService.formatTimezoneForDisplay(timezoneOffset);
  }
  applyMonthsToYearAndMonths(months: any): string {
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    const decimal = +(years + remainingMonths / 12).toFixed(1);
    return `${decimal} yrs`;
  }


  hasActualVideo(round: any): boolean {
    // Get the round data from allInterviewRoundDetails using the round index
    const roundIndex = this.items.findIndex(item => item === round);
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    // Check if this round has been verified to have videos
    return roundData?.interviewDetails?.interviewScheduleID && 
           this.roundsWithVideos.has(roundData.interviewDetails.interviewScheduleID);
  }

  shouldShowVideoThumbnail(roundIndex: number): boolean {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    // Show video thumbnail if:
    // 1. Round has interview schedule ID
    // 2. Round hasn't been verified to NOT have videos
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

  // Helper method to format status display names with proper spacing
  formatStatusDisplayName(status: string | null | undefined): string {
    if (!status) return 'N/A';
    
    // Handle special cases first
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
    
    // Check if we have a direct mapping
    if (statusMap[status]) {
      return statusMap[status];
    }
    
    // Generic camelCase to spaced format conversion
    return status.replace(/([A-Z])/g, ' $1').trim();
  }

  // Helper methods for getting round data - same as view-interview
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
    const shortlistDetail = roundData?.manualShortListDetail || roundData?.manualShortlistDetail || roundData?.shortlistDetail;
    if (shortlistDetail?.shortListedByName && !roundData?.interviewDetails?.status) {
      return 'Pending';
    }
    return null;
  }

  getRoundInterviewType(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    if (roundData?.interviewDetails?.interviewType) {
      // Map interview type ID to name
      const interviewTypeMap: { [key: number]: string } = {
        1: 'Bot',
        2: 'Virtual',
        3: 'Phone',
        4: 'Coding Test'
      };
      return interviewTypeMap[roundData.interviewDetails.interviewType] || 'N/A';
    }
    return null;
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

  getRoundInterviewID(roundIndex: number): number | null {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    if (roundData?.interviewDetails?.interviewScheduleID) {
      return roundData.interviewDetails.interviewScheduleID;
    }
    return null;
  }

  getRoundInterviewerDetails(roundIndex: number): any[] | null {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    if (roundData?.interviewerDetails) {
      return roundData.interviewerDetails;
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

  // Helper method to get shortlisted by name
  getShortlistedByName(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    const shortlistDetail = roundData?.manualShortListDetail || roundData?.manualShortlistDetail || roundData?.shortlistDetail;
    return shortlistDetail?.shortListedByName || null;
  }

  // Helper method to get formatted shortlist date and time
  getShortlistDateTime(roundIndex: number): string | null {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    const shortlistDetail = roundData?.manualShortListDetail || roundData?.manualShortlistDetail || roundData?.shortlistDetail;
    
    if (shortlistDetail?.shortListedDate) {
      try {
        const shortlistDate = new Date(shortlistDetail.shortListedDate);
        
        // Format date as "05 September, 2025"
        const day = shortlistDate.getDate().toString().padStart(2, '0');
        const month = shortlistDate.toLocaleDateString('en-US', { month: 'long' });
        const year = shortlistDate.getFullYear();
        
        // Format time as "HH:mm:ss" (24-hour format)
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

  // Method to check if an interview round is a Bot interview
  isBotInterview(roundIndex: number): boolean {
    const roundData = this.allInterviewRoundDetails?.[roundIndex];
    if (roundData?.interviewDetails?.interviewType) {
      return roundData.interviewDetails.interviewType === 1; // 1 represents Bot interview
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

  // Bot result analysis methods (same as view-interview component)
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

  confirmBeforeShare(event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    this.showShareDialog = true;
  }

  copyLinkOnly(): void {
    if (!this.recipientEmail) {
      this.toastService.add({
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
      this.toastService.add({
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
              this.toastService.add({
                severity: 'success',
                summary: 'Success',
                detail: 'Secure link copied & sent via email.',
                life: 3000
              });
            },
            error: () => {
              this.toastService.add({
                severity: 'error',
                summary: 'Error',
                detail: 'Link copied but email could not be sent.',
                life: 3000
              });
            }
          });
        } else {
          this.toastService.add({
            severity: 'warn',
            summary: 'No link returned',
            detail: 'Please try again later.',
            life: 3000
          });
        }
        this.showShareDialog = false;
      },
      error: () => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Could not fetch recording link.',
          life: 3000
        });
        this.showShareDialog = false;
      }
    });
  }

  // Collapsible rounds methods (copied from view-interview component)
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
  }

  // Helper method to check if there's only one round
  hasOnlyOneRound(): boolean {
    return this.items && this.items.length === 1;
  }

  // Method to auto-expand single round
  autoExpandSingleRound(): void {
    if (this.hasOnlyOneRound()) {
      this.expandedRounds[0] = true;
      this.autoExpandedRounds[0] = true; // Mark as auto-expanded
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
    this.autoExpandRoundByInterviewScheduleID();
  }

  // Method to auto-expand round based on interviewScheduleID
  autoExpandRoundByInterviewScheduleID(): void {
    if (this.interviewId && this.allInterviewRoundDetails) {
      const targetIndex = this.allInterviewRoundDetails.findIndex((interview: any) => 
        interview.interviewDetails?.interviewScheduleID === Number(this.interviewId)
      );
      
      if (targetIndex >= 0) {
        this.expandedRounds[targetIndex] = true;
        this.autoExpandedRounds[targetIndex] = true;
      } else {
        // Fallback to single round auto-expand if no specific interviewScheduleID found
        this.autoExpandSingleRound();
      }
    } else {
      // Fallback to single round auto-expand if no interviewId
      this.autoExpandSingleRound();
    }
  }

  // Method to auto-expand current interview round
  autoExpandCurrentInterviewRound(): void {
    if (this.selectedStep >= 0 && this.selectedStep < this.items.length) {
      this.expandedRounds[this.selectedStep] = true;
      this.autoExpandedRounds[this.selectedStep] = true; // Mark as auto-expanded
    }
  }

  // Method to check if a round was auto-expanded
  isRoundAutoExpanded(roundIndex: number): boolean {
    return this.autoExpandedRounds[roundIndex] === true;
  }

  // Method to expand a specific round
  expandRound(roundIndex: number): void {
    if (roundIndex >= 0 && roundIndex < this.items.length) {
      this.expandedRounds[roundIndex] = true;
    }
  }
}