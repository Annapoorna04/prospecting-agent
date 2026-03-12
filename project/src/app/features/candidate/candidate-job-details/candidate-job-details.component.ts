import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CandidateService } from '../candidate.service';
import { Subscription, map, forkJoin } from 'rxjs';
import { JobStatus, SearchJobDataList } from '../candidate';
import { ActivatedRoute, Router } from '@angular/router';
import { PostJobService } from '../../company/job-post/post-job.service';
import { IJobPost } from '../../company/job-post/models/post-job.model';
import { MessageService } from 'primeng/api';
import { Store } from '@ngrx/store';
import { IAppState } from '../../../core/store/core.state';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { CommonService } from '../../../shared/services/common.service';
import { CompanyService } from '../../company/services/company.service';
import { UserService } from '../../../shared/services/user.service';
import { TimezoneService } from '../../../shared/services/timezone.service';
import { CurrencyCode } from '../../company/job-post/enums/job-masters-enum';

@Component({
  selector: 'hb-candidate-job-details',
  templateUrl: './candidate-job-details.component.html',
  styleUrl: './candidate-job-details.component.scss'
})
export class CandidateJobDetailsComponent implements OnInit, OnDestroy {

  // View mode
  viewMode: 'job' | 'interview' = 'job';
  
  // Job details properties
  isApplied: boolean = false;
  isSaved: boolean = false;
  isLoading: boolean = true;
  isApplyingJob: boolean = false; // Flag to prevent duplicate apply clicks
  jobPostData: any;
  jobPostID!: number;
  allAppliedJobs!: SearchJobDataList[];
  masterData: any;
  masterMapData: { [key: string]: { [key: number]: string } } = {};
  requiredSkills: any[] = [];
  desiredSkills: any[] = [];
  companyBenefits: any[] = [];
  currencyCodeMap: Record<string, CurrencyCode> = {
    [CurrencyCode.USD]: CurrencyCode.USD,
    [CurrencyCode.INR]: CurrencyCode.INR,
    [CurrencyCode.AED]: CurrencyCode.AED,
    '1': CurrencyCode.USD,
    '2': CurrencyCode.INR,
    '3': CurrencyCode.AED,
    usd: CurrencyCode.USD,
    inr: CurrencyCode.INR,
    aed: CurrencyCode.AED,
  };
  readonly CurrencyCode = CurrencyCode;
  activeTab: string = 'details';
  companyName: string = '';
  jobPostedOn: string = '';
  companyLogoPath: string = '';
  companyLogoUrl: string = '';
  companyWebsiteUrl: string = '';
  companyLocation: string = '';
  companySizeName: string = '';
  
  // Interview details properties
  interviewId: number | null = null;
  candidateDetails: any = {};
  jobDetails: any = {};
  allInterviewRoundDetails: any[] = [];
  items: any[] = [];
  appliedDate: string | null = null;
  expandedRounds: { [key: number]: boolean } = {};
  candidateTimezone: string = '';
  userUtcOffset: string = '+00:00';
  
  private candidateService = inject(CandidateService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private postJobService = inject(PostJobService);
  private toastService = inject(MessageService);
  private store = inject(Store<IAppState>);
  private loadingService = inject(LoadingSpinnerService);
  private commonService = inject(CommonService);
  private companyService = inject(CompanyService);
  private userService = inject(UserService);
  private timezoneService = inject(TimezoneService);
  private routeSubscription!: Subscription;
  
  currentUrl: any;
  clientPage: any;

  ngOnInit() {
    // Show loading immediately when component initializes
    this.loadingService.showLoading();
    
    this.currentUrl = this.router.url;
    this.clientPage = this.router.url.startsWith('/jobs/view-job-details') || this.router.url.startsWith('/jobs/career') ? true : false;
    
    // Determine view mode based on route
    if (this.router.url.includes('/view-interview/')) {
      this.viewMode = 'interview';
      this.activeTab = 'job';
    } else {
      this.viewMode = 'job';
      this.activeTab = 'details';
    }
    
    // Get master data from store
    this.store.select(selectMasterData).subscribe(masterData => {
      if (masterData) {
        this.masterData = masterData;
        this.buildMasterMapData();
      }
    });

    // Get ID from route based on view mode
    this.routeSubscription = this.route.paramMap.subscribe(params => {
      if (this.viewMode === 'interview') {
        const interviewIdParam = params.get('id');
        if (interviewIdParam) {
          this.interviewId = parseInt(interviewIdParam, 10);
          this.loadInterviewDetails();
        }
      } else {
        const jobIdParam = params.get('jobpost_id') || '0';
        this.jobPostID = parseInt(jobIdParam, 10);
        this.loadJobDetails();
      }
    });
  }

  loadJobDetails() {
    this.isLoading = true;

    const jobDetails$ = this.postJobService.getJobPostByJobPostId(this.jobPostID);
    const appliedJobs$ = this.clientPage ? null : this.candidateService.getAppliedJobs({
        userId: this.candidateService.getUserID(),
        pageSize: 100,
        pageNumber: 1,
        startDate: null,
        endDate: null
    }).pipe(map(res => res.data.searchJobDataList));

    const savedJobs$ = this.clientPage ? null : this.candidateService.getSavedJobs(
      this.candidateService.getUserID(),
      1,
      100
    ).pipe(map(res => res.data.searchJobDataList));

    if (this.clientPage) {
      // For client page, only fetch job details
      jobDetails$.subscribe({
        next: (response: any) => {
          this.jobPostData = response.data || response;
          this.companyName = this.jobPostData.companyName || '';
          this.jobPostedOn = this.jobPostData.jobPostedOn || '';
          this.companyLogoPath = this.jobPostData.companyLogoPath || '';
          this.companyWebsiteUrl = this.jobPostData.companyWebsiteUrl || '';
          this.companyLocation = this.jobPostData.companyLocation || '';
          this.companySizeName = this.jobPostData.companySizeName || '';
          this.loadCompanyLogo();
          this.processBenefits();
          this.processSkills();
          this.isLoading = false;
          this.loadingService.hideLoading();
        },
        error: (error) => {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to load job details'
          });
          this.isLoading = false;
          this.loadingService.hideLoading();
        }
      });
    } else {
      // For logged-in users, fetch all data
      forkJoin({
        jobDetails: jobDetails$,
        appliedJobs: appliedJobs$!,
        savedJobs: savedJobs$!
      }).subscribe({
        next: (result: any) => {
          this.jobPostData = result.jobDetails.data || result.jobDetails;
          this.companyName = this.jobPostData.companyName || '';
          this.jobPostedOn = this.jobPostData.jobPostedOn || '';
          this.companyLogoPath = this.jobPostData.companyLogoPath || '';
          this.companyWebsiteUrl = this.jobPostData.companyWebsiteUrl || '';
          this.companyLocation = this.jobPostData.companyLocation || '';
          this.companySizeName = this.jobPostData.companySizeName || '';
          this.loadCompanyLogo();
          this.allAppliedJobs = result.appliedJobs;
          
          // Check if job is already applied
          const appliedJobIds = this.allAppliedJobs.map(job => job.jobPostID);
          this.isApplied = appliedJobIds.includes(this.jobPostID);
          
          // Check if job is saved
          const savedJobIds = result.savedJobs.map((job: any) => job.jobPostID);
          this.isSaved = savedJobIds.includes(this.jobPostID);
          
          this.processBenefits();
          this.processSkills();
          this.isLoading = false;
          this.loadingService.hideLoading();
        },
        error: (error) => {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to load job details'
          });
          this.isLoading = false;
          this.loadingService.hideLoading();
        }
      });
    }
  }

  buildMasterMapData() {
    const masterIDFields = [
      'skills', 'qualifications', 'specializations', 'jobTypes',
      'industries', 'countries', 'states', 'cities', 'departments', 'interviewTypes'
    ];

    masterIDFields.forEach(field => {
      if (this.masterData && this.masterData[field]) {
        this.masterMapData[field] = {};
        this.masterData[field].forEach((item: any) => {
          const idField = field === 'skills' ? 'skillID' :
                         field === 'qualifications' ? 'qualificationID' :
                         field === 'specializations' ? 'specializationID' :
                         field === 'jobTypes' ? 'jobTypeID' :
                         field === 'industries' ? 'industryID' :
                         field === 'countries' ? 'countryID' :
                         field === 'states' ? 'stateID' :
                         field === 'cities' ? 'cityID' :
                         field === 'departments' ? 'departmentID' :
                         field === 'interviewTypes' ? 'interviewTypeID' : '';
          
          const nameField = field === 'skills' ? 'name' :
                           field === 'qualifications' ? 'qualification' :
                           field === 'specializations' ? 'specialization' :
                           field === 'jobTypes' ? 'jobTypeName' :
                           field === 'industries' ? 'industryName' :
                           field === 'countries' ? 'countryName' :
                           field === 'states' ? 'stateName' :
                           field === 'cities' ? 'cityName' :
                           field === 'departments' ? 'departmentName' :
                           field === 'interviewTypes' ? 'interviewTypeName' : '';

          if (idField && nameField && item[idField]) {
            this.masterMapData[field][item[idField]] = item[nameField];
          }
        });
      }
    });
  }

  processBenefits() {
    if (this.jobPostData?.jobPostBenefits) {
      this.companyBenefits = this.jobPostData.jobPostBenefits.map((benefitData: any) => {
        return benefitData.companyBenefit;
      }).filter((benefit: any) => benefit);
    }
  }

  processSkills() {
    if (this.jobPostData?.jobPostSkills) {
      this.requiredSkills = this.jobPostData.jobPostSkills.filter((skill: any) => skill.isRequired === true);
      this.desiredSkills = this.jobPostData.jobPostSkills.filter((skill: any) => skill.isRequired === false);
    }
  }

  getSkillName(skill: any): string {
    // First check if skill has nested skill object with skillName
    if (skill?.skill?.skillName) {
      return skill.skill.skillName;
    }
    // Fallback to master data lookup
    if (skill?.skillID && this.masterMapData['skills']) {
      return this.masterMapData['skills'][skill.skillID] || 'Unknown Skill';
    }
    return 'Unknown Skill';
  }

  getWorkMode(modeOfWork: number | undefined): string {
    if (!modeOfWork) return 'Not Specified';
    const modes: { [key: number]: string } = {
      1: 'Onsite',
      2: 'Remote',
      3: 'Hybrid'
    };
    return modes[modeOfWork] || 'Not Specified';
  }

  getCurrency(currencyCode?: string): string {
    if (!currencyCode) {
      return CurrencyCode.USD;
    }
    return this.currencyCodeMap[currencyCode] || CurrencyCode.USD;
  }

  getLocationNames(): string {
    if (!this.jobPostData?.jobPostLocations?.length) return 'Not Specified';

    const locations: string[] = this.jobPostData.jobPostLocations.map((loc: any) => {
      const city = this.masterMapData?.['cities']?.[loc.cityID] || '';
      const state = this.masterMapData?.['states']?.[loc.stateID] || '';
      const country = this.masterMapData?.['countries']?.[loc.countryID] || '';

      const parts = [city, state, country].filter((p) => !!p);
      return parts.join(', ');
    }).filter((l: string) => !!l);

    return locations.length ? locations.join(' | ') : 'Not Specified';
  }

  getCountryNames(): string {
    if (!this.jobPostData?.jobPostLocations?.length) return 'Not Specified';
    const countries = new Set(
      this.jobPostData.jobPostLocations
        .map((loc: any) => this.masterMapData?.['countries']?.[loc.countryID])
        .filter((country: any) => country)
    );
    return Array.from(countries).join(', ');
  }

  applyToJob() {
    // Check if user is logged in
    const userId = this.candidateService.getUserID();
    
    if (!userId) {
      // User not logged in, redirect to login
      sessionStorage.setItem('redirectLink', `/jobseeker/view-job-details/${this.jobPostID}`);
      this.toastService.add({
        severity: 'error',
        summary: 'Login Required',
        detail: 'Please login as candidate to apply to this job',
        life: 2500
      });
      this.router.navigateByUrl(`/login/candidate`);
      return;
    }

    // Prevent duplicate clicks
    if (this.isApplied || this.isApplyingJob) {
      if (this.isApplied) {
        this.toastService.add({
          severity: 'info',
          summary: 'Already Applied',
          detail: 'You have already applied to this job'
        });
      }
      return;
    }

    this.isApplyingJob = true;
    const jobStatus: JobStatus = {
      userID: userId,
      jobPostID: this.jobPostID,
      createdBy: this.candidateService.getUserEmail(),
      createdDate: new Date().toISOString(),
      isActive: true,
      status: 'Applied'
    };

    this.loadingService.showLoading();
    this.candidateService.applyJob(jobStatus).subscribe({
      next: (response) => {
        this.isApplyingJob = false;
        this.isApplied = true;
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Successfully applied to the job'
        });
        this.loadingService.hideLoading();
      },
      error: (error) => {
        this.isApplyingJob = false;
        const errorMessage = error?.error?.message || error?.message || '';
        const isExpiredJob = errorMessage.toLowerCase().includes('expired');
        
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: isExpiredJob ? 'Expired the posted job' : 'Failed to apply to the job'
        });
        this.loadingService.hideLoading();
      }
    });
  }

  saveJob() {
    if (this.isSaved) {
      this.toastService.add({
        severity: 'info',
        summary: 'Already Saved',
        detail: 'You have already saved this job'
      });
      return;
    }

    const jobStatus: JobStatus = {
      userID: this.candidateService.getUserID(),
      jobPostID: this.jobPostID,
      createdBy: this.candidateService.getUserID().toString(),
      createdDate: new Date().toISOString(),
      isActive: true
    };

    this.loadingService.showLoading();
    this.candidateService.saveJob(jobStatus).subscribe({
      next: (response) => {
        this.isSaved = true;
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Job saved successfully'
        });
        this.loadingService.hideLoading();
      },
      error: (error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to save the job'
        });
        this.loadingService.hideLoading();
      }
    });
  }

  formatExperience(months: number): string {
    if (!months) return '0 months';
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    
    if (years === 0) return `${remainingMonths} ${remainingMonths === 1 ? 'month' : 'months'}`;
    if (remainingMonths === 0) return `${years} ${years === 1 ? 'year' : 'years'}`;
    return `${years} ${years === 1 ? 'year' : 'years'} ${remainingMonths} ${remainingMonths === 1 ? 'month' : 'months'}`;
  }

  getRoundType(round: any): string {
    const interviewTypes: { [key: number]: string } = {
      1: 'Technical Interview',
      2: 'HR Interview',
      3: 'Managerial Interview',
      4: 'Coding Test',
      5: 'Group Discussion'
    };
    return interviewTypes[round.interviewType] || 'Interview';
  }

  getCompanyInitials(companyName: string | undefined): string {
    if (!companyName) return 'NA';
    const words = companyName.trim().split(' ');
    if (words.length === 1) {
      return words[0].substring(0, 2).toUpperCase();
    }
    return (words[0][0] + words[1][0]).toUpperCase();
  }

  formatDate(dateString: string | undefined): string {
    if (!dateString) return 'Not Specified';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  loadCompanyLogo() {
    if (this.companyLogoPath) {
      this.commonService.getFiles(this.companyLogoPath).subscribe({
        next: (res: Blob) => {
          const url = URL.createObjectURL(res);
          const img = new Image();
          img.src = url;
          img.onload = () => {
            this.companyLogoUrl = url;
          };
          img.onerror = () => {
            URL.revokeObjectURL(url);
            this.companyLogoUrl = '';
          };
        },
        error: (err) => {
          this.companyLogoUrl = '';
        }
      });
    }
  }

  goBack() {
    this.router.navigate(['/jobseeker/candidate-dashboard']);
  }

  getProcessedDescription(): string {
    if (!this.jobPostData?.description) return '';
    
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = this.jobPostData.description;
    
    // Remove sections with Job Title, Location, and Work Mode (including heading and content)
    const sectionsToRemoveCompletely = ['Job Title', 'Location', 'Work Mode'];
    // Remove only the heading for Role Overview (keep content)
    const headingsOnlyToRemove = ['Role Overview'];
    
    const allElements = tempDiv.querySelectorAll('*');
    
    allElements.forEach((element: any) => {
      const textContent = element.textContent?.trim() || '';
      
      // Remove sections completely (heading + content)
      sectionsToRemoveCompletely.forEach(section => {
        if (textContent.includes(section + ':') || textContent === section) {
          const parent = element.parentElement;
          if (parent) {
            if (element.tagName.match(/^H[1-6]$/i) || 
                element.classList.contains('label') || 
                textContent.endsWith(':')) {
              element.remove();
              // Also try to remove the next element if it looks like a value
              const next = element.nextElementSibling;
              if (next && !next.tagName.match(/^H[1-6]$/i)) {
                next.remove();
              }
            } else if (textContent.startsWith(section)) {
              element.remove();
            }
          }
        }
      });
      
      // Remove only the heading for Role Overview (keep the content)
      headingsOnlyToRemove.forEach(heading => {
        if (textContent === heading + ':' || textContent === heading) {
          // Only remove if it's a heading element or has the heading style
          if (element.tagName.match(/^H[1-6]$/i) || 
              element.classList.contains('label') || 
              element.tagName === 'STRONG' ||
              element.tagName === 'B') {
            element.remove();
          }
        }
      });
    });
    
    // Apply classes to specific headings
    const headingsToStyle = [
      'Key Responsibilities:',
      'Key Responsibilities',
      'Required Skills & Experience:',
      'Required Skills & Experience',
      'Required Skills and Experience:',
      'Required Skills and Experience',
      'Education & Certifications:',
      'Education & Certifications',
      'Education and Certifications:',
      'Education and Certifications',
      'Additional Information:',
      'Additional Information'
    ];
    
    const allElementsAfterRemoval = tempDiv.querySelectorAll('*');
    allElementsAfterRemoval.forEach((element: any) => {
      const textContent = element.textContent?.trim() || '';
      
      headingsToStyle.forEach(heading => {
        if (textContent === heading || textContent === heading.replace(':', '')) {
          element.classList.add('styled-heading');
        }
      });
    });
    
    return tempDiv.innerHTML;
  }

  // Interview-specific methods
  loadInterviewDetails() {
    this.companyService.getInterviewDetails(this.interviewId).subscribe({
      next: (data: any) => {
        if (data.success) {
          this.candidateDetails = data.data?.candidateDetails || {};
          this.jobDetails = data.data?.jobDetails || {};
          this.allInterviewRoundDetails = data.data?.interviewRoundDetails || [];
          
          this.extractAndFormatAppliedDate(data.data);
          this.buildTimelineItems();
          this.loadCompanyLogoForInterview();
          this.isLoading = false;
          this.loadingService.hideLoading();
          this.fetchUserUtcOffset();
          
          if (this.candidateDetails?.userID) {
            this.fetchCandidateProfile(this.candidateDetails.userID);
          }
        }
      },
      error: (error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to load interview details'
        });
        this.isLoading = false;
        this.loadingService.hideLoading();
      }
    });
  }

  fetchCandidateProfile(userID: number) {
    this.candidateService.getCandidateDataById(userID).subscribe({
      next: (response: any) => {
        if (response?.success && response?.data) {
          const userDetails = response.data.userDetails || response.data.user;
          if (userDetails?.timezoneID) {
            const timezoneName = this.timezoneService.getTimezoneByCountryId(userDetails.timezoneID);
            this.candidateTimezone = this.timezoneService.formatTimezoneForDisplay(`${this.timezoneService.getTimezoneOffset(timezoneName)} GMT`);
            if (this.userUtcOffset === '+00:00') {
              const offsetStr = this.timezoneService.getTimezoneOffsetByCountryId(userDetails.timezoneID);
              if (offsetStr) {
                this.userUtcOffset = this.parseTimezoneOffsetToUtcFormat(offsetStr);
              }
            }
          }
        }
      },
      error: (_error: any) => {
        // Silently fail - timezone is optional information
      }
    });
  }

  extractAndFormatAppliedDate(data: any) {
    if (data?.interviewRoundDetails && data.interviewRoundDetails.length > 0) {
      const firstRound = data.interviewRoundDetails[0];
      
      if (firstRound.appliedDate) {
        this.appliedDate = this.formatDate(firstRound.appliedDate);
        return;
      }
      
      if (firstRound.manualShortListDetail?.shortListedDate) {
        this.appliedDate = this.formatDate(firstRound.manualShortListDetail.shortListedDate);
        return;
      }
      
      if (firstRound.interviewDetails?.inteviewDate) {
        this.appliedDate = this.formatDate(firstRound.interviewDetails.inteviewDate);
      }
    }
  }

  buildTimelineItems() {
    this.items = [];
    if (this.allInterviewRoundDetails && this.allInterviewRoundDetails.length > 0) {
      this.allInterviewRoundDetails.forEach((roundData: any, index: number) => {
        const interviewDetails = roundData.interviewDetails;
        if (interviewDetails && interviewDetails.currentRound && interviewDetails.currentRound > 0) {
          const interviewTypeName = this.getInterviewTypeName(interviewDetails.interviewType);
          this.items.push({
            label: `Round ${interviewDetails.currentRound} - ${interviewTypeName}`,
            currentRound: interviewDetails.currentRound,
            interviewType: interviewTypeName
          });
        }
      });
    }
  }

  getInterviewTypeName(interviewTypeId: number): string {
    if (this.masterMapData['interviewTypes'] && this.masterMapData['interviewTypes'][interviewTypeId]) {
      return this.masterMapData['interviewTypes'][interviewTypeId];
    }
    
    const fallbackMap: { [key: number]: string } = {
      1: 'Bot',
      2: 'Virtual',
      3: 'Phone',
      4: 'Coding Test'
    };
    
    return fallbackMap[interviewTypeId] || 'Interview';
  }

  toggleRoundDetails(index: number) {
    this.expandedRounds[index] = !this.expandedRounds[index];
  }

  getRoundDate(index: number): string {
    const roundData = this.allInterviewRoundDetails[index];
    const interviewDetails = roundData?.interviewDetails;
    
    if (interviewDetails?.inteviewDate) {
      return this.formatDateTime(interviewDetails.inteviewDate);
    }
    return '';
  }

  getRoundStatus(index: number): string | null {
    const roundData = this.allInterviewRoundDetails[index];
    return roundData?.interviewDetails?.status || null;
  }

  getRoundInterviewType(index: number): string {
    const roundData = this.allInterviewRoundDetails[index];
    const interviewDetails = roundData?.interviewDetails;
    
    if (interviewDetails?.interviewType) {
      return this.getInterviewTypeName(interviewDetails.interviewType);
    }
    return 'N/A';
  }

  getRoundStartTime(index: number): string {
    const roundData = this.allInterviewRoundDetails[index];
    const interviewDetails = roundData?.interviewDetails;
    
    if (interviewDetails?.startTime) {
      return interviewDetails.startTime;
    }
    if (interviewDetails?.inteviewDate) {
      return this.formatDateTime(interviewDetails.inteviewDate);
    }
    return 'N/A';
  }

  getRoundEndTime(index: number): string {
    const roundData = this.allInterviewRoundDetails[index];
    const interviewDetails = roundData?.interviewDetails;
    
    if (interviewDetails?.endTime) {
      return interviewDetails.endTime;
    }
    return 'N/A';
  }

  getRoundInterviewerDetails(index: number): any[] | null {
    const roundData = this.allInterviewRoundDetails[index];
    return roundData?.interviewerDetails || null;
  }

  getDotClass(label: string, index: number): string {
    const roundData = this.allInterviewRoundDetails[index];
    const status = roundData?.interviewDetails?.status;
    
    if (status === 'InterviewCompleted') {
      return 'completed-dot';
    } else if (status === 'InterviewScheduled') {
      return 'scheduled-dot';
    } else if (status?.includes('Cancelled')) {
      return 'cancelled-dot';
    }
    
    return 'pending-dot';
  }

  getStatusClass(status: string): string {
    const statusLower = status?.toLowerCase() || '';
    
    if (statusLower.includes('completed')) {
      return 'status-completed';
    } else if (statusLower.includes('scheduled')) {
      return 'status-scheduled';
    } else if (statusLower.includes('cancelled')) {
      return 'status-cancelled';
    } else if (statusLower.includes('rejected')) {
      return 'status-rejected';
    }
    
    return 'status-pending';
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
      'Pending': 'Pending',
      'Rescheduled': 'Rescheduled'
    };

    return statusMap[status] || status.replace(/([A-Z])/g, ' $1').trim();
  }

  formatDateTime(dateString: string): string {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getJobSkills(): any[] {
    if (this.viewMode === 'interview') {
      return this.jobDetails?.jobPostSkills || [];
    }
    return this.jobPostData?.jobPostSkills || [];
  }

  applyMonthsToYearAndMonths(months: number): string {
    if (!months) return '0 months';
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    
    if (years === 0) return `${remainingMonths} ${remainingMonths === 1 ? 'month' : 'months'}`;
    if (remainingMonths === 0) return `${years} ${years === 1 ? 'year' : 'years'}`;
    return `${years} ${years === 1 ? 'year' : 'years'} ${remainingMonths} ${remainingMonths === 1 ? 'month' : 'months'}`;
  }

  getInitials(name: string): string {
    if (!name) return 'NA';
    const words = name.trim().split(' ');
    if (words.length === 1) {
      return words[0].substring(0, 2).toUpperCase();
    }
    return (words[0][0] + words[words.length - 1][0]).toUpperCase();
  }

  getCandidateTimezone(): string {
    return this.candidateTimezone;
  }

  getCandidateLocation(): string {
    const parts: string[] = [];
    
    if (this.candidateDetails.cityID && this.masterMapData['cities']) {
      parts.push(this.masterMapData['cities'][this.candidateDetails.cityID]);
    }
    if (this.candidateDetails.stateID && this.masterMapData['states']) {
      parts.push(this.masterMapData['states'][this.candidateDetails.stateID]);
    }
    if (this.candidateDetails.countryID && this.masterMapData['countries']) {
      parts.push(this.masterMapData['countries'][this.candidateDetails.countryID]);
    }
    
    return parts.length > 0 ? parts.join(', ') : 'N/A';
  }

  getBlueLineStopPosition(): string {
    const completedRounds = this.allInterviewRoundDetails.filter(
      (roundData: any) => roundData?.interviewDetails?.status === 'InterviewCompleted'
    ).length;
    
    const pixelsPerRound = 200;
    const appliedHeight = 100;
    
    return `${appliedHeight + (completedRounds * pixelsPerRound)}px`;
  }

  isBotInterview(index: number): boolean {
    const roundData = this.allInterviewRoundDetails[index];
    return roundData?.interviewDetails?.interviewType === 1;
  }

  isInterviewCompleted(index: number): boolean {
    const roundData = this.allInterviewRoundDetails[index];
    return roundData?.interviewDetails?.status === 'InterviewCompleted';
  }

  shouldShowInterviewerJobseekerFeedback(index: number): boolean {
    const roundData = this.allInterviewRoundDetails[index];
    return roundData?.interviewDetails?.status === 'InterviewCompleted';
  }

  viewJobseekerFeedback(index: number) {
    const roundData = this.allInterviewRoundDetails[index];
    const scheduleInterviewID = roundData?.interviewDetails?.interviewScheduleID;
    
    if (scheduleInterviewID) {
      this.router.navigate(['/jobseeker/view-feedback', scheduleInterviewID]);
    }
  }

  getUpcomingInterviewDate(): string {
    const upcomingInterview = this.getUpcomingInterviewDetails();
    if (upcomingInterview?.interviewDetails?.inteviewDate) {
      const date = new Date(upcomingInterview.interviewDetails.inteviewDate);
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
    return '';
  }

  getUpcomingInterviewTime(): string {
    const upcomingInterview = this.getUpcomingInterviewDetails();
    const interviewDetails = upcomingInterview?.interviewDetails;
    
    if (!interviewDetails) return '';
    
    const inteviewDate = interviewDetails.inteviewDate;
    const startTime = interviewDetails.startTime?.toString().trim() || '';
    const hasTime = startTime !== '';
    
    if (inteviewDate && hasTime) {
      if (startTime.includes('T') || startTime.includes('Z')) {
        const date = new Date(startTime);
        if (!isNaN(date.getTime())) {
          const offsetMinutes = this.parseUtcOffsetToMinutes(this.userUtcOffset);
          const localDateTime = new Date(date.getTime() + (offsetMinutes * 60 * 1000));
          const hours = localDateTime.getUTCHours().toString().padStart(2, '0');
          const minutes = localDateTime.getUTCMinutes().toString().padStart(2, '0');
          return `${hours}:${minutes}`;
        }
      }
      const converted = this.convertUtcDateTimeToUserTimezone(
        inteviewDate,
        startTime,
        this.userUtcOffset
      );
      return converted.time !== 'N/A' ? converted.time : '';
    }
    
    if (inteviewDate) {
      const date = new Date(inteviewDate);
      if (!isNaN(date.getTime())) {
        const hours = date.getUTCHours().toString().padStart(2, '0');
        const minutes = date.getUTCMinutes().toString().padStart(2, '0');
        return `${hours}:${minutes}`;
      }
    }
    
    return '';
  }

  getCurrentRound(): string {
    const upcomingInterview = this.getUpcomingInterviewDetails();
    return upcomingInterview?.interviewDetails?.currentRound?.toString() || '';
  }

  getUpcomingInterviewType(): string {
    const upcomingInterview = this.getUpcomingInterviewDetails();
    if (upcomingInterview?.interviewDetails?.interviewType) {
      return this.getInterviewTypeName(upcomingInterview.interviewDetails.interviewType);
    }
    return '';
  }

  getRescheduledCount(): string {
    const upcomingInterview = this.getUpcomingInterviewDetails();
    
    if (upcomingInterview?.interviewDetails?.rescheduleCount !== undefined) {
      return upcomingInterview.interviewDetails.rescheduleCount.toString();
    }
    
    return '0';
  }

  getRoundForCurrentInterview(): any {
    if (!this.interviewId || !this.allInterviewRoundDetails?.length) return null;

    const matchingRound = this.allInterviewRoundDetails.find((round: any) => {
      const scheduleId = round?.interviewDetails?.interviewScheduleID ?? round?.scheduleInterviewID;
      return scheduleId != null && scheduleId === this.interviewId;
    });

    return matchingRound ?? null;
  }

  getUpcomingInterviewDetails(): any {
    const roundForCurrent = this.getRoundForCurrentInterview();
    if (roundForCurrent) return roundForCurrent;
    const now = new Date();
    const scheduledInterview = this.allInterviewRoundDetails.find((round: any) => {
      const status = round.interviewDetails?.status || round.interviewStatus;
      const interviewDate = round.interviewDetails?.inteviewDate || round.interviewStartTime;

      return status === 'InterviewScheduled' &&
             interviewDate &&
             new Date(interviewDate) >= now;
    });
    if (scheduledInterview) {
      return scheduledInterview;
    }
    if (this.allInterviewRoundDetails.length > 0) {
      return this.allInterviewRoundDetails[this.allInterviewRoundDetails.length - 1];
    }
    return null;
  }

  canJoinInterview(): boolean {
    const upcomingInterview = this.getUpcomingInterviewDetails();
    if (!upcomingInterview?.interviewDetails) {
      return false;
    }
    
    const interviewDetails = upcomingInterview.interviewDetails;
    const status = interviewDetails.status;
    const interviewDate = interviewDetails.inteviewDate;
    
    if (!interviewDate) {
      return false;
    }
    
    const now = new Date();
    const startTime = new Date(interviewDate);
    const timeDiffMinutes = (startTime.getTime() - now.getTime()) / (1000 * 60);
    
    return status === 'InterviewScheduled' && 
           timeDiffMinutes <= 15 && 
           timeDiffMinutes >= -60;
  }

  canReschedule(): boolean {
    const upcomingInterview = this.getUpcomingInterviewDetails();
    if (!upcomingInterview?.interviewDetails) {
      return false;
    }
    
    const status = upcomingInterview.interviewDetails.status;
    return status === 'InterviewScheduled' || status === 'EmailSent';
  }

  canCancel(): boolean {
    const upcomingInterview = this.getUpcomingInterviewDetails();
    if (!upcomingInterview?.interviewDetails) {
      return false;
    }
    
    const status = upcomingInterview.interviewDetails.status;
    return status === 'InterviewScheduled' || status === 'EmailSent';
  }

  joinInterview(): void {
    const upcomingInterview = this.getUpcomingInterviewDetails();
    const meetingLink = upcomingInterview?.interviewDetails?.meetingLink || upcomingInterview?.meetingLink;
    
    if (meetingLink) {
      window.open(meetingLink, '_blank');
    } else {
      this.toastService.add({
        severity: 'info',
        summary: 'Info',
        detail: 'Interview link not available yet'
      });
    }
  }

  rescheduleInterview(): void {
    const upcomingInterview = this.getUpcomingInterviewDetails();
    const scheduleInterviewID = upcomingInterview?.interviewDetails?.interviewScheduleID || 
                                upcomingInterview?.scheduleInterviewID;
    
    if (scheduleInterviewID) {
      this.router.navigate(['/jobseeker/reschedule-set-availability'], {
        queryParams: { 
          scheduleInterviewID: scheduleInterviewID 
        }
      });
    }
  }

  cancelInterview(): void {
    const upcomingInterview = this.getUpcomingInterviewDetails();
    const scheduleInterviewID = upcomingInterview?.interviewDetails?.interviewScheduleID || 
                                upcomingInterview?.scheduleInterviewID;
    
    if (scheduleInterviewID) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Cancel Interview',
        detail: 'Are you sure you want to cancel this interview?',
        sticky: true
      });
    }
  }

  getWorkModeForInterview(): string {
    const modeOfWork = this.jobDetails?.modeOfWork;
    if (!modeOfWork) return 'Not Specified';
    
    const modes: { [key: number]: string } = {
      1: 'Onsite',
      2: 'Remote',
      3: 'Hybrid'
    };
    return modes[modeOfWork] || 'Not Specified';
  }

  getLocationNamesForInterview(): string {
    if (!this.jobDetails?.jobLocations?.length) return 'Not Specified';

    const locations: string[] = this.jobDetails.jobLocations.map((loc: any) => {
      const city = loc.cityName || this.masterMapData?.['cities']?.[loc.cityID] || '';
      const state = loc.stateName || this.masterMapData?.['states']?.[loc.stateID] || '';
      const country = loc.countryName || this.masterMapData?.['countries']?.[loc.countryID] || '';

      const parts = [city, state, country].filter((p) => !!p);
      return parts.join(', ');
    }).filter((l: string) => !!l);

    return locations.length ? locations.join(' | ') : 'Not Specified';
  }

  getSalaryRangeForInterview(): string {
    const salaryRange = this.jobDetails?.salaryRange;
    if (salaryRange) {
      const parts = salaryRange.split('-').map((s: string) => s.trim());
      if (parts.length === 2) {
        return `$${parts[0]}-$${parts[1]}`;
      }
      return salaryRange;
    }
    return 'Not Specified';
  }

  getJobTypeForInterview(): string {
    if (this.jobDetails?.jobTypeID && this.masterMapData['jobTypes']) {
      return this.masterMapData['jobTypes'][this.jobDetails.jobTypeID] || 'Not Specified';
    }
    return 'Not Specified';
  }

  getCompanyNameForInterview(): string {
    return this.jobDetails?.companyName || 'N/A';
  }

  getCompanyWebsiteForInterview(): string {
    return this.jobDetails?.companyWebsiteUrl || '';
  }

  getCompanyLogoForInterview(): string {
    return this.companyLogoUrl || '';
  }

  loadCompanyLogoForInterview() {
    const logoPath = this.jobDetails?.companyLogoPath;
    if (logoPath) {
      this.commonService.getFiles(logoPath).subscribe({
        next: (res: Blob) => {
          if (res && res.size > 0) {
            const url = URL.createObjectURL(res);
            const img = new Image();
            img.src = url;
            img.onload = () => {
              this.companyLogoUrl = url;
            };
            img.onerror = () => {
              URL.revokeObjectURL(url);
              this.companyLogoUrl = '';
            };
          } else {
            this.companyLogoUrl = '';
          }
        },
        error: (_err) => {
          this.companyLogoUrl = '';
        }
      });
    } else {
      this.companyLogoUrl = '';
    }
  }

  getCompanyLocationForInterview(): string {
    const location = this.jobDetails?.companyLocation;
    if (location) {
      const parts: string[] = [];
      
      if (location.companyAddress) {
        parts.push(location.companyAddress);
      }
      
      if (location.countryName) {
        parts.push(location.countryName);
      } else if (location.countryID && this.masterMapData['countries']) {
        parts.push(this.masterMapData['countries'][location.countryID]);
      }
      
      return parts.length > 0 ? parts.join(' / ') : '';
    }
    return '';
  }

  getCompanySizeForInterview(): string {
    return this.jobDetails?.companySizeName || '';
  }

  getProcessedDescriptionForInterview(): string {
    if (!this.jobDetails?.description) return '';
    
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = this.jobDetails.description;
    
    const sectionsToRemove = [
      'Job Title and Overview:',
      'Job Title and Overview',
      'Location & Work Mode:',
      'Location & Work Mode',
      'Location and Work Mode:',
      'Location and Work Mode',
      'Salary Range:',
      'Salary Range',
      'Role Overview:',
      'Role Overview'
    ];

    const headingsToStyle = [
      'Key Responsibilities:',
      'Key Responsibilities',
      'Required Skills & Experience:',
      'Required Skills & Experience',
      'Required Skills and Experience:',
      'Required Skills and Experience',
      'Requirements:',
      'Requirements',
      'What We Offer:',
      'What We Offer',
      'Education & Certifications:',
      'Education & Certifications',
      'Education and Certifications:',
      'Education and Certifications',
      'Additional Information:',
      'Additional Information'
    ];
    
    const strongElements = tempDiv.querySelectorAll('strong, b');
    strongElements.forEach((element: any) => {
      const text = element.textContent?.trim() || '';
      
      if (sectionsToRemove.some(section => text === section)) {
        element.remove();
      }
      
      if (headingsToStyle.some(heading => text === heading || text === heading.replace(':', ''))) {
        element.classList.add('section-heading-style');
      }
    });
    
    const paragraphs = tempDiv.querySelectorAll('p');
    paragraphs.forEach((element: any) => {
      const text = element.textContent?.trim() || '';
      
      if (sectionsToRemove.some(section => text === section)) {
        element.remove();
      }
    });
    
    return tempDiv.innerHTML;
  }

  onBack() {
    if (this.viewMode === 'interview') {
      this.router.navigate(['/jobseeker/interviews']);
    } else {
      this.goBack();
    }
  }

  fetchUserUtcOffset(): void {
    const userId = this.candidateService.getUserID() ?? this.candidateDetails?.userID;
    if (!userId) return;

    this.companyService.getCompanyUser(userId).subscribe({
      next: (response: any) => {
        const offset = response?.data?.utcOffset;
        if (offset && typeof offset === 'string' && offset.trim()) {
          this.userUtcOffset = offset.trim();
        }
      },
      error: (_err: any) => {
      }
    });
  }

  private parseTimezoneOffsetToUtcFormat(offsetStr: string): string {
    if (!offsetStr) return '+00:00';
    const match = offsetStr.replace(/\s*GMT.*$/i, '').trim().match(/^([+-])(\d{1,2}):(\d{2})$/);
    if (match) {
      const hours = match[2].padStart(2, '0');
      return `${match[1]}${hours}:${match[3]}`;
    }
    return '+00:00';
  }

  private parseUtcOffsetToMinutes(utcOffset: string): number {
    if (!utcOffset) return 0;
    try {
      if (typeof utcOffset === 'string') {
        const match = utcOffset.match(/^([+-])(\d{1,2}):(\d{2})$/);
        if (match) {
          const [, sign, hours, minutes] = match;
          const offsetMinutes = parseInt(hours, 10) * 60 + parseInt(minutes, 10);
          return sign === '-' ? -offsetMinutes : offsetMinutes;
        }
      }
      return 0;
    } catch {
      return 0;
    }
  }

  private parseTimeString12Hour(timeStr: string): { hours: number; minutes: number } | null {
    if (!timeStr) return null;
    const time = timeStr.trim().toUpperCase();
    const ampmMatch = time.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
    if (ampmMatch) {
      let hours = parseInt(ampmMatch[1], 10);
      const minutes = parseInt(ampmMatch[2], 10);
      const ampm = ampmMatch[3];
      if (ampm === 'PM' && hours !== 12) hours += 12;
      else if (ampm === 'AM' && hours === 12) hours = 0;
      return { hours, minutes };
    }
    const time24Match = time.match(/^(\d{1,2}):(\d{2})$/);
    if (time24Match) {
      const hours = parseInt(time24Match[1], 10);
      const minutes = parseInt(time24Match[2], 10);
      if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
        return { hours, minutes };
      }
    }
    return null;
  }

  private convertUtcDateTimeToUserTimezone(
    utcDateString: string,
    utcTimeString: string,
    utcOffset: string
  ): { date: string; time: string } {
    try {
      if (!utcDateString) {
        return { date: 'N/A', time: utcTimeString || 'N/A' };
      }
      let dateStr = utcDateString.trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        dateStr = dateStr + 'T00:00:00Z';
      } else if (!dateStr.endsWith('Z') && !dateStr.match(/[+-]\d{2}:\d{2}$/)) {
        dateStr = dateStr + 'Z';
      }
      const utcDate = new Date(dateStr);
      if (isNaN(utcDate.getTime())) {
        return { date: 'N/A', time: utcTimeString || 'N/A' };
      }
      const timeParts = this.parseTimeString12Hour(utcTimeString || '00:00 AM');
      if (!timeParts) {
        return { date: 'N/A', time: utcTimeString || 'N/A' };
      }
      const utcDateTime = new Date(Date.UTC(
        utcDate.getUTCFullYear(),
        utcDate.getUTCMonth(),
        utcDate.getUTCDate(),
        timeParts.hours,
        timeParts.minutes,
        0,
        0
      ));
      const offsetMinutes = this.parseUtcOffsetToMinutes(utcOffset || '+00:00');
      const localDateTime = new Date(utcDateTime.getTime() + (offsetMinutes * 60 * 1000));
      const localYear = localDateTime.getUTCFullYear();
      const localMonth = localDateTime.getUTCMonth();
      const localDay = localDateTime.getUTCDate();
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const formattedDate = `${monthNames[localMonth]} ${localDay}, ${localYear}`;
      const hoursStr = String(localDateTime.getUTCHours()).padStart(2, '0');
      const minutesStr = String(localDateTime.getUTCMinutes()).padStart(2, '0');
      const formattedTime = `${hoursStr}:${minutesStr}`;
      return { date: formattedDate, time: formattedTime };
    } catch {
      return { date: 'N/A', time: utcTimeString || 'N/A' };
    }
  }

  ngOnDestroy(): void {
    if (this.routeSubscription) {
      this.routeSubscription.unsubscribe();
    }
  }
}
