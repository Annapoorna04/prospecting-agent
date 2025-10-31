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

@Component({
  selector: 'hb-candidate-job-details',
  templateUrl: './candidate-job-details.component.html',
  styleUrl: './candidate-job-details.component.scss'
})
export class CandidateJobDetailsComponent implements OnInit, OnDestroy {

  isApplied: boolean = false;
  isSaved: boolean = false;
  isLoading: boolean = true;
  jobPostData: any;
  jobPostID!: number;
  allAppliedJobs!: SearchJobDataList[];
  masterData: any;
  masterMapData: { [key: string]: { [key: number]: string } } = {};
  requiredSkills: any[] = [];
  desiredSkills: any[] = [];
  companyBenefits: any[] = [];
  activeTab: string = 'details';
  companyName: string = '';
  jobPostedOn: string = '';
  companyLogoPath: string = '';
  companyLogoUrl: string = '';
  companyWebsiteUrl: string = '';
  companyLocation: string = '';
  companySizeName: string = '';
  
  private candidateService = inject(CandidateService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private postJobService = inject(PostJobService);
  private toastService = inject(MessageService);
  private store = inject(Store<IAppState>);
  private loadingService = inject(LoadingSpinnerService);
  private commonService = inject(CommonService);
  private routeSubscription!: Subscription;
  
  currentUrl: any;
  clientPage: any;

  ngOnInit() {
    // Show loading immediately when component initializes
    this.loadingService.showLoading();
    
    this.currentUrl = this.router.url;
    this.clientPage = this.router.url.startsWith('/jobs/view-job-details') || this.router.url.startsWith('/jobs/career') ? true : false;
    
    // Get master data from store
    this.store.select(selectMasterData).subscribe(masterData => {
      if (masterData) {
        this.masterData = masterData;
        this.buildMasterMapData();
      }
    });

    // Get job ID from route
    this.routeSubscription = this.route.paramMap.subscribe(params => {
      const jobIdParam = params.get('jobpost_id') || '0';
      this.jobPostID = parseInt(jobIdParam, 10);
      this.loadJobDetails();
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
      'industries', 'countries', 'states', 'cities', 'departments'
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
                         field === 'departments' ? 'departmentID' : '';
          
          const nameField = field === 'skills' ? 'name' :
                           field === 'qualifications' ? 'qualification' :
                           field === 'specializations' ? 'specialization' :
                           field === 'jobTypes' ? 'jobTypeName' :
                           field === 'industries' ? 'industryName' :
                           field === 'countries' ? 'countryName' :
                           field === 'states' ? 'stateName' :
                           field === 'cities' ? 'cityName' :
                           field === 'departments' ? 'departmentName' : '';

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
    // Default to USD if not specified
    if (!currencyCode) return 'USD';
    return currencyCode === '1' ? 'USD' : 'INR';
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
    if (this.isApplied) {
      this.toastService.add({
        severity: 'info',
        summary: 'Already Applied',
        detail: 'You have already applied to this job'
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
    this.candidateService.applyJob(jobStatus).subscribe({
      next: (response) => {
        this.isApplied = true;
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Successfully applied to the job'
        });
        this.loadingService.hideLoading();
      },
      error: (error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to apply to the job'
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

  ngOnDestroy(): void {
    if (this.routeSubscription) {
      this.routeSubscription.unsubscribe();
    }
  }
}
