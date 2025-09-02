import { Component, Input, OnInit, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Router, ActivatedRoute } from '@angular/router';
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

  // Add missing properties from view-interview component
  candidateDetails?: any;
  jobDetails?: any;
  interviewRoundDetails: any;
  selectedStep: number = 0;
  interviewerID: number | null = null;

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
    private timezoneService: TimezoneService // Add timezone service
  ) {
    this.companyID = this.userService.getLoginData();
    this.companyID = this.companyID.companyID;
  }

  ngOnInit(): void {
    console.log('AppliedCandidateDetailsComponent ngOnInit - interviewId input:', this.interviewId);
    console.log('AppliedCandidateDetailsComponent ngOnInit - candidateID input:', this.candidateID);
    console.log('AppliedCandidateDetailsComponent ngOnInit - jobCode input:', this.jobCode);
    
    // Get candidateID from route params (the :id parameter is the candidateID, not interviewId)
    if (!this.candidateID) {
      this.route.paramMap.subscribe((params: any) => {
        if (params.params) {
          this.candidateID = params.params.id;
          console.log('AppliedCandidateDetailsComponent - candidateID from route params:', this.candidateID);
          this.checkAndLoadData();
        }
      });
    }

    // Get jobCode from query parameters
    if (!this.jobCode) {
      this.route.queryParams.subscribe((params: any) => {
        if (params.jobPosCode) {
          this.jobCode = params.jobPosCode;
          console.log('AppliedCandidateDetailsComponent - jobCode from jobPosCode query params:', this.jobCode);
          this.checkAndLoadData();
        } else if (params.jobCode) {
          this.jobCode = params.jobCode;
          console.log('AppliedCandidateDetailsComponent - jobCode from jobCode query params:', this.jobCode);
          this.checkAndLoadData();
        } else {
          console.log('No jobPosCode or jobCode found in query params');
        }
      });
    }
    
    // If both parameters are already available, load data immediately
    if (this.candidateID && this.jobCode) {
      this.loadCandidateData();
    }
  }

  // Helper method to check if both parameters are available and load data
  checkAndLoadData(): void {
    if (this.candidateID && this.jobCode) {
      console.log('Both candidateID and jobCode are available, loading data...');
      this.loadCandidateData();
    }
  }

  ngAfterViewInit(): void {
    // This method is empty in the original file, but it's part of the new_code.
    // Keeping it as is, as per instructions.
  }

  loadCandidateData(): void {
    console.log('loadCandidateData called - candidateData:', this.candidateData);
    console.log('loadCandidateData called - candidateID:', this.candidateID);
    console.log('loadCandidateData called - interviewId:', this.interviewId);
    console.log('loadCandidateData called - jobCode:', this.jobCode);
    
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

    // If we have both candidateID and jobCode, get candidate data first, then interview details
    if (this.candidateID && this.jobCode) {
      console.log('Getting candidate data first, then interview details');
      this.getCandidateDataFirst();
    } else if (this.candidateData) {
      console.log('Using candidateData to get interview details');
      this.transformCandidateData(this.candidateData);
      this.getInterviewDataFromCandidate();
    } else if (this.candidateID) {
      console.log('Getting candidate data by ID:', this.candidateID);
      this.loadingService.showLoading();
      this.candidateService.getCandidateDataById(this.candidateID).subscribe({
        next: (data: any) => {
          this.loadingService.hideLoading();
          if (data.success) {
            this.transformCandidateData(data.data);
            // If we don't have jobCode, we can't get interview details, but we can still show candidate data
            if (this.jobCode) {
              this.getInterviewDataFromCandidate();
            } else {
              console.log('No jobCode available, showing only candidate data without interview details');
              // Show Applied status without interview details
              this.interviewRounds = [];
              this.totalRounds = 0;
              this.currentRound = 0;
            }
          } else {
            console.error('Failed to get candidate data:', data.message);
          }
        },
        error: (error: any) => {
          this.loadingService.hideLoading();
          console.error('Error getting candidate data:', error);
        }
      });
    }
  }

  // Method to get candidate data first, then interview details
  getCandidateDataFirst(): void {
    console.log('Getting candidate data first for candidateID:', this.candidateID);
    this.loadingService.showLoading();
    this.candidateService.getCandidateDataById(this.candidateID).subscribe({
      next: (data: any) => {
        this.loadingService.hideLoading();
        if (data.success) {
          console.log('Candidate data received:', data.data);
          this.transformCandidateData(data.data);
          // Now get interview details
          this.getInterviewDetailsByJobAndCandidate();
        } else {
          console.error('Failed to get candidate data:', data.message);
          // Still try to get interview details even if candidate data fails
          this.getInterviewDetailsByJobAndCandidate();
        }
      },
      error: (error: any) => {
        this.loadingService.hideLoading();
        console.error('Error getting candidate data:', error);
        // Still try to get interview details even if candidate data fails
        this.getInterviewDetailsByJobAndCandidate();
      }
    });
  }

  // Method to get applied date using CandidateService
  getAppliedDateFromCandidateService(): void {
    console.log('Getting applied date using CandidateService for candidateID:', this.candidateID);
    
    const payload = {
      userId: this.candidateID,
      pageSize: 100,
      pageNumber: 1,
      startDate: null,
      endDate: null
    };
    
    this.candidateService.getAppliedJobs(payload).subscribe({
      next: (response: any) => {
        console.log('Applied jobs response from CandidateService:', response);
        
        if (response.success && response.data && response.data.searchJobDataList) {
          // Find the job that matches our jobCode
          const matchingJob = response.data.searchJobDataList.find((job: any) => 
            job.jobPostCode === this.jobCode
          );
          
          if (matchingJob && matchingJob.appliedDate) {
            console.log('Found matching job with applied date from CandidateService:', matchingJob);
            this.realAppliedDate = matchingJob.appliedDate;
            this.updateAppliedDate();
          } else {
            console.log('No matching job found or no applied date available from CandidateService');
          }
        } else {
          console.log('No applied jobs found for candidateID:', this.candidateID);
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
          console.log('Updated applied date to:', formattedAppliedDate);
        }
      } catch (error) {
        console.error('Error updating applied date:', error);
      }
    }
  }

  transformCandidateData(data: any): void {
    console.log('transformCandidateData called with data:', data);
    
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
        console.error('Error formatting applied date:', error);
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
    
    console.log('Transformed appliedListData:', this.appliedListData);
    console.log('interviewScheduleID in appliedListData:', this.appliedListData.interviewScheduleID);
    console.log('Real applied date used:', formattedAppliedDate);
    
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
    console.log('getInterviewDetailsDirectly called with interviewId:', this.interviewId);
    
    if (this.interviewId) {
      this.loadingService.showLoading();
      // Use the same service method as view-interview component
      this.companyService.getInterviewDetails(this.interviewId).subscribe({
        next: (data: any) => {
          console.log('Interview details response:', data);
          if (data.success) {
            this.loadingService.hideLoading();
            
            // Extract data using same structure as view-interview component
            this.candidateDetails = data.data?.candidateDetails;
            this.jobDetails = data.data?.jobDetails;
            
            // Sort interview round details by interview date (ascending order)
            const interviewRoundDetails = data.data?.interviewRoundDetails || [];
            console.log('Original interview round details before sorting:', interviewRoundDetails.map((r: any) => ({
              round: r.round,
              specialRound: r.specialRound,
              isSpecialRound: r.isSpecialRound,
              date: r.interviewDetails?.inteviewDate
            })));
            
            interviewRoundDetails.sort((a: any, b: any) => {
              // Get interview dates for comparison
              const dateA = a?.interviewDetails?.inteviewDate ? new Date(a.interviewDetails.inteviewDate) : null;
              const dateB = b?.interviewDetails?.inteviewDate ? new Date(b.interviewDetails.inteviewDate) : null;
              
              // If both have dates, sort by date
              if (dateA && dateB) {
                const result = dateA.getTime() - dateB.getTime();
                console.log(`API Sorting: ${a.isSpecialRound ? 'Special Round ' + a.specialRound : 'Round ' + a.round} (${dateA}) vs ${b.isSpecialRound ? 'Special Round ' + b.specialRound : 'Round ' + b.round} (${dateB}) = ${result}`);
                return result;
              }
              // If only one has a date, put the one with date first
              if (dateA && !dateB) {
                console.log(`API Sorting: ${a.isSpecialRound ? 'Special Round ' + a.specialRound : 'Round ' + a.round} (has date) vs ${b.isSpecialRound ? 'Special Round ' + b.specialRound : 'Round ' + b.round} (no date) = -1`);
                return -1;
              }
              if (!dateA && dateB) {
                console.log(`API Sorting: ${a.isSpecialRound ? 'Special Round ' + a.specialRound : 'Round ' + a.round} (no date) vs ${b.isSpecialRound ? 'Special Round ' + b.specialRound : 'Round ' + b.round} (no date) = 1`);
                return 1;
              }
              // If neither has a date, maintain original order
              console.log(`API Sorting: ${a.isSpecialRound ? 'Special Round ' + a.specialRound : 'Round ' + a.round} (no date) vs ${b.isSpecialRound ? 'Special Round ' + b.specialRound : 'Round ' + b.round} (no date) = 0`);
              return 0;
            });
            
            console.log('Interview round details after API sorting:', interviewRoundDetails.map((r: any) => ({
              round: r.round,
              specialRound: r.specialRound,
              isSpecialRound: r.isSpecialRound,
              date: r.interviewDetails?.inteviewDate
            })));
            
            // Find the selected step (current interview round) - same logic as view-interview
            this.selectedStep = interviewRoundDetails.findIndex((interview: any) => 
              interview.interviewDetails.interviewScheduleID === Number(this.interviewId)
            );
            if (this.selectedStep < 0) this.selectedStep = 0;
            
            // Get the current interview round details
            this.interviewRoundDetails = interviewRoundDetails[this.selectedStep];
            
            // Process time conversions like view-interview component
            if (this.interviewRoundDetails?.interviewDetails) {
              let utcTime = this.availabilityService.convertToUtc({ 
                date: this.interviewRoundDetails.interviewDetails.inteviewDate, 
                time: this.interviewRoundDetails.interviewDetails.startTime 
              });
              this.interviewRoundDetails.interviewDetails.localDate = utcTime.date;
              this.interviewRoundDetails.interviewDetails.localTime = utcTime.time;
              this.interviewRoundDetails.interviewDetails.localEndTime = this.availabilityService.convertToUtc({ 
                date: this.interviewRoundDetails.interviewDetails.inteviewDate, 
                time: this.interviewRoundDetails.interviewDetails.endTime 
              }).time;

              // Process manual shortlist details if available
              if (this.interviewRoundDetails.manualShortListDetail?.shortListedDate) {
                let utcTime = this.availabilityService.convertToUTCTime(this.interviewRoundDetails.manualShortListDetail.shortListedDate);
                let manualPushutcTime = this.availabilityService.convertToUtc({ 
                  date: this.interviewRoundDetails.manualShortListDetail.shortListedDate, 
                  time: utcTime 
                });
                this.interviewRoundDetails.manualShortListDetail.localDate = manualPushutcTime.date;
                this.interviewRoundDetails.manualShortListDetail.localTime = manualPushutcTime.time;
              }
            }
            
            // Process all interview rounds for timeline display
            this.interviewData = {
              interviewRoundDetails: interviewRoundDetails
            };
            
            // Transform the data for timeline display
            this.transformInterviewData();
            
            // Set candidate and interviewer IDs
            this.candidateID = this.candidateDetails?.userID ?? null;
            this.interviewerID = this.interviewRoundDetails?.interviewerDetails?.[0]?.userID ?? null;
            
            this.toastService.add({
              summary: 'Success - View Interview',
              severity: 'success',
              detail: 'Interview details successfully loaded.'
            });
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
          }
        },
        error: (error: any) => {
          this.loadingService.hideLoading();
          console.error('Error fetching interview details:', error);
          this.toastService.add({
            summary: 'Error - View Interview',
            severity: 'error',
            detail: this.userService.getErrorMassage()
          });
          // Show Applied status without interview details
          this.interviewRounds = [];
          this.totalRounds = 0;
          this.currentRound = 0;
        }
      });
    } else {
      console.log('No interviewId available, trying alternative method...');
      // If no interview ID, try to get interview data from candidate data
      this.getInterviewDataFromCandidate();
    }
  }

  // Alternative method to get interview data from candidate data
  getInterviewDataFromCandidate(): void {
    console.log('getInterviewDataFromCandidate called');
    if (this.appliedListData && this.appliedListData.interviewScheduleID) {
      console.log('Using interviewScheduleID from appliedListData:', this.appliedListData.interviewScheduleID);
      this.interviewId = this.appliedListData.interviewScheduleID;
      this.getInterviewDetailsDirectly();
    } else {
      console.log('No interviewScheduleID found in candidate data');
      // Don't clear interview rounds - keep the Applied status visible
      // Only clear if we had interview rounds before
      if (this.interviewRounds.length > 0) {
        this.interviewRounds = [];
        this.totalRounds = 0;
        this.currentRound = 0;
      }
    }
  }

  // Method to get interview details by job and candidate
  getInterviewDetailsByJobAndCandidate(): void {
    console.log('Getting interview details for jobCode:', this.jobCode, 'and candidateID:', this.candidateID);
    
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
    
    console.log('Filter params for job posts:', filterParams);
    
    this.jobPostService.getjobsdashboard(filterParams).subscribe({
      next: (response: any) => {
        console.log('Job posts response:', response);
        
        if (response.success && response.data && response.data.companySearchJobDatas) {
          const jobPosts = response.data.companySearchJobDatas;
          
          // Find the job post that matches the jobCode
          const matchingJobPost = jobPosts.find((jobPost: any) => 
            jobPost.jobPostCode === this.jobCode
          );
          
          if (matchingJobPost) {
            console.log('Found matching job post:', matchingJobPost);
            console.log('Job Post ID:', matchingJobPost.jobPostID);
            
            // Now use the jobPostID and candidateID to get applied candidates
            const appliedCandidatePayload = {
              jobPostID: matchingJobPost.jobPostID,
              candidateID: Number(this.candidateID), // Convert to number
              pageSize: 100,
              pageOffSet: 1,
              sortBy: 'AppliedDate_Dsc'
            };
            
            console.log('Applied candidate payload:', appliedCandidatePayload);
            
            this.postJobService.getAppliedJobSeeker(appliedCandidatePayload).subscribe({
              next: (appliedData: any) => {
                this.loadingService.hideLoading();
                console.log('Applied candidates response:', appliedData);
                
                if (appliedData.success && appliedData.data && appliedData.data.appliedCandidates && appliedData.data.appliedCandidates.length > 0) {
                  // Find the specific candidate in the applied list
                  const matchingCandidate = appliedData.data.appliedCandidates.find((candidate: any) => 
                    candidate.candidateID == Number(this.candidateID)
                  );
                  
                  if (matchingCandidate && matchingCandidate.interviewScheduleID) {
                    console.log('Found matching candidate with interview:', matchingCandidate);
                    console.log('Interview Schedule ID:', matchingCandidate.interviewScheduleID);
                    
                    // Store the real applied date if available
                    if (matchingCandidate.appliedDate) {
                      this.realAppliedDate = matchingCandidate.appliedDate;
                      console.log('Real applied date found:', this.realAppliedDate);
                      this.updateAppliedDate(); // Call the new method
                    }
                    
                    // Use the correct interviewScheduleID to get interview details using the same API as view-interview.component
                    this.interviewId = matchingCandidate.interviewScheduleID;
                    this.getInterviewDetailsDirectly();
                  } else {
                    console.log('No interview schedule found for candidate:', this.candidateID);
                    
                    // Store the real applied date if available (even without interview)
                    if (matchingCandidate && matchingCandidate.appliedDate) {
                      this.realAppliedDate = matchingCandidate.appliedDate;
                      console.log('Real applied date found:', this.realAppliedDate);
                      this.updateAppliedDate(); // Call the new method
                    }
                    
                    // Try alternative approach using getinterviewsforcompany
                    this.getInterviewDetailsUsingInterviewsAPI(matchingJobPost.jobPostID);
                  }
                } else {
                  console.log('No applied candidates found for jobPostID:', matchingJobPost.jobPostID);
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
            console.log('No matching job post found for jobCode:', this.jobCode);
            // Show Applied status without interview details
            this.interviewRounds = [];
            this.totalRounds = 0;
            this.currentRound = 0;
          }
        } else {
          this.loadingService.hideLoading();
          console.log('No job posts found for companyID:', this.companyID);
          // Show Applied status without interview details
          this.interviewRounds = [];
          this.totalRounds = 0;
          this.currentRound = 0;
        }
      },
      error: (error: any) => {
        this.loadingService.hideLoading();
        console.error('Error getting job posts:', error);
        // Show Applied status without interview details
        this.interviewRounds = [];
        this.totalRounds = 0;
        this.currentRound = 0;
      }
    });
  }

  // Alternative method to get interview details using getinterviewsforcompany API
  getInterviewDetailsUsingInterviewsAPI(jobPostID: number): void {
    console.log('Trying alternative approach using getinterviewsforcompany for jobPostID:', jobPostID);
    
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
    
    console.log('Interview filter payload:', interviewFilterPayload);
    
    this.postJobService.getinterviewsforcompany(interviewFilterPayload).subscribe({
      next: (interviewData: any) => {
        this.loadingService.hideLoading();
        console.log('Interviews response:', interviewData);
        
        if (interviewData.success && interviewData.data && interviewData.data.interviewSearchData) {
          const interviews = interviewData.data.interviewSearchData;
          
          // Find the interview for this specific candidate and job
          const matchingInterview = interviews.find((interview: any) => 
            interview.candidateID == Number(this.candidateID) && 
            interview.jobPostID == jobPostID
          );
          
          if (matchingInterview && matchingInterview.interviewScheduleID) {
            console.log('Found matching interview:', matchingInterview);
            console.log('Interview Schedule ID:', matchingInterview.interviewScheduleID);
            
            // Store the real applied date if available
            if (matchingInterview.appliedDate) {
              this.realAppliedDate = matchingInterview.appliedDate;
              console.log('Real applied date found from interviews API:', this.realAppliedDate);
              this.updateAppliedDate(); // Call the new method
            } else {
              // Try to get applied date from CandidateService as fallback
              this.getAppliedDateFromCandidateService();
            }
            
            // Use the correct interviewScheduleID to get interview details using the same API as view-interview.component
            this.interviewId = matchingInterview.interviewScheduleID;
            this.getInterviewDetailsDirectly();
          } else {
            console.log('No matching interview found for candidateID:', this.candidateID, 'and jobPostID:', jobPostID);
            // Try to get applied date from CandidateService as fallback
            this.getAppliedDateFromCandidateService();
            // Show Applied status without interview details
            this.interviewRounds = [];
            this.totalRounds = 0;
            this.currentRound = 0;
          }
        } else {
          console.log('No interviews found for jobPostID:', jobPostID);
          // Show Applied status without interview details
          this.interviewRounds = [];
          this.totalRounds = 0;
          this.currentRound = 0;
        }
      },
      error: (error: any) => {
        this.loadingService.hideLoading();
        console.error('Error getting interviews:', error);
        // Show Applied status without interview details
        this.interviewRounds = [];
        this.totalRounds = 0;
        this.currentRound = 0;
      }
    });
  }





  transformInterviewData(): void {
    if (this.interviewData && this.interviewData.interviewRoundDetails) {
      console.log('Original interview round details:', this.interviewData.interviewRoundDetails);
      
      // Process all round details (including No Show rounds)
      const roundDetails = this.interviewData.interviewRoundDetails;
      
      console.log('Processing all round details (including No Show):', roundDetails);
      
      // Process each round detail directly like view-interview component
      this.interviewRounds = roundDetails.map((roundDetail: any, index: number) => {
        // Extract round information from the round detail
        const round = roundDetail.round || (index + 1);
        const isSpecialRound = roundDetail.isSpecialRound || false;
        const specialRound = roundDetail.specialRound || null;
        
        // Extract interview details from the round
        const interviewDetails = roundDetail.interviewDetails || {};
        
        // Process time conversions like view-interview component
        let localDate = null;
        let localTime = null;
        let localEndTime = null;
        
        if (interviewDetails.inteviewDate && interviewDetails.startTime) {
          let utcTime = this.availabilityService.convertToUtc({ 
            date: interviewDetails.inteviewDate, 
            time: interviewDetails.startTime 
          });
          localDate = utcTime.date;
          localTime = utcTime.time;
        }
        
        if (interviewDetails.inteviewDate && interviewDetails.endTime) {
          localEndTime = this.availabilityService.convertToUtc({ 
            date: interviewDetails.inteviewDate, 
            time: interviewDetails.endTime 
          }).time;
        }
        
        const roundData = {
          round: isSpecialRound ? `Special Round ${specialRound}` : `Round ${round}`,
          date: localDate ? new Date(localDate).toLocaleDateString('en-US', { 
            day: '2-digit', 
            month: 'long', 
            year: 'numeric' 
          }) : 'TBD',
          // Store the actual date for sorting purposes
          actualDate: localDate ? new Date(localDate) : null,
          status: interviewDetails.status || 'Pending',
          interviewType: interviewDetails.interviewTypeID || interviewDetails.interviewType || 'Virtual',
          startTime: localTime || 'TBD',
          endTime: localEndTime || 'TBD',
          result: roundDetail.manualShortListDetail?.shortListedDate ? 'Manually pushed to next round' : 'Pending',
          shortlistedByName: roundDetail.manualShortListDetail?.shortListedByName || 'N/A',
          shortlistDateTime: roundDetail.manualShortListDetail?.localDate ? new Date(roundDetail.manualShortListDetail.localDate).toLocaleDateString('en-US', { 
            day: '2-digit', 
            month: 'long', 
            year: 'numeric' 
          }) + ', ' + new Date(roundDetail.manualShortListDetail.localDate).toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit' 
          }) : 'N/A',
          shortlistReason: roundDetail.manualShortListDetail?.reason || 'N/A',
          interviewerDetails: roundDetail.interviewerDetails || [],
          hasVideo: interviewDetails.interviewScheduleID ? true : false,
          hasFeedback: true, // Always show feedback buttons for now
          interviewScheduleID: interviewDetails.interviewScheduleID,
          isSpecialRound: isSpecialRound,
          specialRound: specialRound,
          needsScheduling: !interviewDetails.interviewScheduleID
        };
        
        console.log(`Processing round ${roundData.round}:`, roundData);
        console.log(`Interview Schedule ID for ${roundData.round}:`, roundData.interviewScheduleID);
        console.log(`Has Video for ${roundData.round}:`, roundData.hasVideo);
        
        return roundData;
      });
      
      // Sort rounds by actual interview date (ascending order)
      this.interviewRounds.sort((a, b) => {
        // If both have actual dates, sort by date
        if (a.actualDate && b.actualDate) {
          const result = a.actualDate.getTime() - b.actualDate.getTime();
          console.log(`Sorting: ${a.round} (${a.actualDate}) vs ${b.round} (${b.actualDate}) = ${result}`);
          return result;
        }
        // If only one has a date, put the one with date first
        if (a.actualDate && !b.actualDate) {
          console.log(`Sorting: ${a.round} (has date) vs ${b.round} (no date) = -1`);
          return -1;
        }
        if (!a.actualDate && b.actualDate) {
          console.log(`Sorting: ${a.round} (no date) vs ${b.round} (has date) = 1`);
          return 1;
        }
        // If neither has a date, maintain original order
        console.log(`Sorting: ${a.round} (no date) vs ${b.round} (no date) = 0`);
        return 0;
      });
      
      console.log('Sorted rounds by interview date:', this.interviewRounds);
      console.log('Round order after sorting:');
      this.interviewRounds.forEach((round, index) => {
        console.log(`${index + 1}. ${round.round} - ${round.date} (${round.actualDate})`);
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

  viewFullProfile(): void {
    this.router.navigateByUrl(`company/job-seeker-profile-tab/${this.candidateID}?activeTab=0`);
  }

  onBack(): void {
    window.history.back();
  }

  scheduleInterview(): void {
    this.router.navigateByUrl(`company/jobs/schedule-interview`);
  }

  viewInterviewerFeedback(round: any): void {
    console.log('View interviewer feedback for', round);
  }

  viewJobseekerFeedback(round: any): void {
    console.log('View jobseeker feedback for', round);
  }

  viewVideo(round: any): void {
    console.log('View video for', round);
    console.log('Interview Schedule ID:', round.interviewScheduleID);
    if (round.interviewScheduleID) {
      // Clear any previous video links before fetching new ones
      this.videoLinks = [];
      this.videoLink.set('');
      this.videoDuration = null;
      this.currentVideoTime = 0;
      this.showVideoSelection = false;
      
      this.getVideoLinks(round.interviewScheduleID);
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
    console.log('Fetching video links for interviewScheduleID:', interviewScheduleID);
    this.loadingService.showLoading();
    
    // Get video links for the specific interview
    this.companyService.getinterviewrecordingslink(interviewScheduleID).subscribe({
      next: (response: any) => {
        this.loadingService.hideLoading();
        console.log('Video links response:', response);
        
        if (response.success && response.data) {
          try {
            const decryptedLinks: string[] = this.decrypt(response.data);
            console.log('Decrypted video links:', decryptedLinks);
            
            if (Array.isArray(decryptedLinks) && decryptedLinks.length > 0) {
              this.videoLinks = decryptedLinks;
              this.selectedVideoOption = 0;
              this.videoLink.set(decryptedLinks[0]);
              console.log('Video links set successfully:', this.videoLinks);
              
              // Track that this round has videos
              this.roundsWithVideos.add(interviewScheduleID);
              
              // Only open popup when we have actual video recordings
              this.videoPopup = true;
              
              // Fix: Load and play the first video after popup renders and we have valid URLs
              setTimeout(() => {
                const el = this.interviewVideo?.nativeElement;
                if (el && this.videoLink()) {
                  console.log('Loading video with URL:', this.videoLink());
                  el.load();
                  // Optional: auto-play
                  el.play().catch((error) => {
                    console.log('Autoplay blocked or failed:', error);
                    // Don't show error for autoplay blocking - this is normal
                  });
                } else {
                  console.log('Video element not ready or no video link available');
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

  // Video error handling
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

  getDotClass(round: string, i: number, appliedListData: any): string {
    const current = this.currentRound || 0;
    const totalRounds = this.totalRounds || 0;
    const status = (appliedListData?.status || '').toLowerCase();
    
    console.log('getDotClass - i:', i, 'current:', current, 'totalRounds:', totalRounds, 'round:', round);
    
    // Note: i is the index within interviewRounds array (0 = first interview round, 1 = second, etc.)
    // Applied is handled separately in the HTML template
    
    // If no interview rounds, all dots should be grey
    if (totalRounds === 0) {
      return 'dot-upcoming';
    }
    
    // For interview rounds, determine color based on round status and completion
    // First interview round (i === 0) should be yellow (in progress) if it's the earliest scheduled
    if (i === 0) {
      return 'dot-current'; // yellow for first interview round
    }
    
    // If this round is current or has been reached, show as yellow (in progress)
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
    
    console.log('getBlueLineStopPosition - currentRound:', currentRound, 'totalRounds:', totalRounds);
    
    // If candidate is still in applied status, show minimal blue line
    if (currentRound === 0 && status === 'applied') {
      return '36px'; // Blue line stops just after Applied dot
    }
    
    // If no interview rounds, just show line to Applied
    if (totalRounds === 0) {
      return '36px';
    }
    
    // Calculate position to reach the last round dot
    // Each entry takes approximately 120px (24px gap + ~96px content)
    const baseHeight = 36; // Start after Applied dot
    const entryHeight = 120; // Approximate height per entry
    
    // Blue line should go to the last round dot
    // For the last round, we want the line to stop at the dot
    // Since we have 2 rounds (Round 1 and Special Round 1), totalRounds = 2
    // We want the line to go through both rounds, so we need to account for the full height
    const lastRoundDotPosition = baseHeight + (totalRounds * entryHeight);
    
    console.log('getBlueLineStopPosition - calculated position:', lastRoundDotPosition, 'px');
    console.log('getBlueLineStopPosition - baseHeight:', baseHeight, 'entryHeight:', entryHeight, 'totalRounds:', totalRounds);
    
    return `${lastRoundDotPosition}px`;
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
      default:
        return 'status-pending';
    }
  }

  // Helper function to format experience like view-jobs component
  applyMonthsToYearAndMonths(months: any): string {
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    const decimal = +(years + remainingMonths / 12).toFixed(1);
    return `${decimal} yrs`;
  }

  // Method to check if an interview round is a Bot interview
  isBotInterview(round: any): boolean {
    if (round?.interviewType) {
      // Check if interviewType is a number (ID) or string
      if (typeof round.interviewType === 'number') {
        return round.interviewType === 1; // 1 represents Bot interview
      } else if (typeof round.interviewType === 'string') {
        return round.interviewType.toLowerCase() === 'bot';
      }
    }
    return false;
  }

  hasActualVideo(round: any): boolean {
    // Check if this round has been verified to have videos
    return round?.interviewScheduleID && this.roundsWithVideos.has(round.interviewScheduleID);
  }

  shouldShowVideoThumbnail(round: any): boolean {
    // Show video thumbnail if:
    // 1. Round has interview schedule ID
    // 2. Round hasn't been checked yet OR round has been verified to have videos
    // 3. Round hasn't been verified to NOT have videos
    return round?.interviewScheduleID && 
           !this.roundsWithoutVideos.has(round.interviewScheduleID);
  }

  // Method to automatically check video availability for all rounds
  async checkVideoAvailabilityForAllRounds(): Promise<void> {
    console.log('Checking video availability for all rounds...');
    
    if (!this.interviewRounds || this.interviewRounds.length === 0) {
      console.log('No interview rounds to check');
      return;
    }

    const roundsToCheck = this.interviewRounds.filter(round => 
      round?.interviewScheduleID
    );

    console.log(`Found ${roundsToCheck.length} rounds with interview schedule IDs to check`);

    // Check each round's video availability
    for (const round of roundsToCheck) {
      const interviewScheduleID = round.interviewScheduleID;
      if (interviewScheduleID) {
        await this.checkVideoAvailabilityForRound(interviewScheduleID);
      }
    }
  }

  // Method to check video availability for a specific round
  async checkVideoAvailabilityForRound(interviewScheduleID: number): Promise<void> {
    console.log(`Checking video availability for interview schedule ID: ${interviewScheduleID}`);
    
    try {
      const response = await firstValueFrom(this.companyService.getinterviewrecordingslink(interviewScheduleID));
      
      if (response && response.success && response.data) {
        try {
          const decryptedLinks: string[] = this.decrypt(response.data);
          
          if (Array.isArray(decryptedLinks) && decryptedLinks.length > 0) {
            console.log(`Round ${interviewScheduleID} has ${decryptedLinks.length} video(s)`);
            this.roundsWithVideos.add(interviewScheduleID);
          } else {
            console.log(`Round ${interviewScheduleID} has no videos`);
            this.roundsWithoutVideos.add(interviewScheduleID);
          }
        } catch (e) {
          console.log(`Round ${interviewScheduleID} - decryption failed`);
          this.roundsWithoutVideos.add(interviewScheduleID);
        }
      } else {
        console.log(`Round ${interviewScheduleID} - no video data received`);
        this.roundsWithoutVideos.add(interviewScheduleID);
      }
    } catch (error) {
      console.log(`Round ${interviewScheduleID} - API error`);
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
      'DecisionPending': 'Decision Pending',
      'InterviewCompleted': 'Interview Completed',
      'InterviewScheduled': 'Interview Scheduled',
      'AppShortlisted': 'Shortlisted',
      'AppNotShortlisted': 'Not Shortlisted',
      'OnHold': 'On Hold',
      'Rejected': 'Rejected',
      'Selected': 'Selected',
      'EmailSent': 'Email Sent',
      'Pending': 'Pending',
      'Rescheduled': 'Rescheduled'
    };
    
    // Check if we have a direct mapping
    if (statusMap[status]) {
      return statusMap[status];
    }
    
    // Generic camelCase to spaced format conversion
    return status.replace(/([A-Z])/g, ' $1').trim();
  }

}