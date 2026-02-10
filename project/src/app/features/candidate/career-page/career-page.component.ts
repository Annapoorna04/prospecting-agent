import { Component, ElementRef, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { CandidateService } from '../candidate.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { SearchJobResponse } from '../candidate';
import { ICity, ICountry } from '../../../shared/models/master-data.model';
import { MessageService } from 'primeng/api';
import { ActivatedRoute, Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { Store } from '@ngrx/store';
import { IAppState } from '../../../core/store/core.state';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { CommonService } from '../../../shared/services/common.service';
import { UserService } from '../../../shared/services/user.service';

@Component({
  selector: 'hb-career-page',
  templateUrl: './career-page.component.html',
  styleUrl: './career-page.component.scss'
})
export class CareerPageComponent implements OnInit {
  // Constants
  readonly MIN_SALARY = 0;
  readonly MAX_SALARY = 100000;
  
  cities!: ICity[];
  jobs: any;
  countries!: ICountry[];
  displayMinSalary: any;
  displayMaxSalary: any;
  displayMinExperience: any;
  displayMaxExperience: any;
  jobSearcherPayload!: any;
  salaryRange!: [number, number];
  clonedSalaryRange!: [number, number];
  selectedCity!: Array<number>;
  selectedCountry!: number;
  selectedJob!: string | null;
  searchJobResponse!: SearchJobResponse;
  pageOffSet!: number;
  isSortByNew!: boolean;
  
  // Additional properties
  loading: boolean = false;
  locationSearchQuery: string = '';
  selectedLocations: number[] = [];
  filteredCities: ICity[] = [];
  milesRadius: number = 50;
  minSalary: number = this.MIN_SALARY;
  maxSalary: number = this.MAX_SALARY;
  selectedPostedTime: string = 'month';
  sortBy: string = 'matchPercentage';
  sortOrder: string = 'desc';
  
  // Filter properties
  activeTab: string = 'all';
  selectedSortBy: string = 'ascending-date';
  experienceRange: [number, number] = [0, 30];
  selectedJobTypes: number[] = [];
  selectedWorkModes: number[] = [];
  
  // Master data properties
  masterData: any;
  jobTypes: any[] = [];
  workModes: any[] = [
    { id: 1, name: 'Onsite' },
    { id: 2, name: 'Remote' },
    { id: 3, name: 'Hybrid' }
  ];
  
  companyId: string = '';
  searchValue: any = '';
  suggestions: any[] = [];
  applyingJobIds: Set<number> = new Set();
  isLoggedIn: boolean = false;

  constructor(
    private toastService: MessageService,
    private candidateService: CandidateService,
    private loaderService: LoadingSpinnerService,
    private element: ElementRef,
    private commonService: CommonService,
    private store: Store<IAppState>,
    private router: Router,
    private loadingService: LoadingSpinnerService,
    private userService: UserService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private route: ActivatedRoute
  ) {
    this.route.params.subscribe((params: any) => {
      this.companyId = params.companyId || '';
    });
  }

  ngOnInit(): void {
    // Check if user is logged in
    if (isPlatformBrowser(this.platformId)) {
      const loginData = this.userService.getLoginData();
      this.isLoggedIn = !!loginData;
    }

    if (isPlatformBrowser(this.platformId)) {
      let data: any = localStorage.getItem('hiperbrains-state');
      if (data) {
        data = JSON.parse(data);
      }
      if (!data?.core?.masterData) {
        this.loadingService.showLoading();
        this.commonService.getMasterData().subscribe(masterData => {
          this.loadingService.hideLoading();
        });
      }
    }

    // Load master data
    this.store.select(selectMasterData).subscribe(masterData => {
      if (masterData) {
        this.masterData = masterData;
        this.cities = masterData.cities || [];
        this.filteredCities = this.cities.slice(0, 10);
        this.jobTypes = masterData.jobTypes || [];
      }
    });

    this.pageOffSet = 1;
    this.isSortByNew = false;
    this.selectedCity = [];
    this.selectedJob = null;
    this.salaryRange = [0, 100];
    this.clonedSalaryRange = this.salaryRange;
    this.experienceRange = [0, 30];
    this.countries = this.candidateService.getCountries();

    this.jobSearcherPayload = {
      jobTitle: null,
      cityID: [],
      countryID: this.selectedCountry,
      minSalary: 0,
      maxSalary: null,
      maxExp: null,
      minExp: 1,
      modeOfWork: [],
      jobTypeID: [],
      pageOffSet: 1,
      sortByNew: this.isSortByNew,
      companyCode: this.companyId,
      userID: this.isLoggedIn ? this.candidateService.getUserID() : null,
      searchParam: ''
    };

    this.jobs = this.candidateService.getSkills();
    this.configureExperienceRange();
    this.onSearch(false);
  }

  configureSalaryRange() {
    const maxSalary = this.searchJobResponse.data.maxSalary;
    this.displayMinSalary = Math.ceil(this.salaryRange[0] / 100 * maxSalary);
    if (this.salaryRange[1] == this.searchJobResponse.data.maxSalary) {
      this.displayMaxSalary = Math.ceil(maxSalary);
    } else {
      this.displayMaxSalary = Math.ceil(this.salaryRange[1] / 100 * maxSalary);
    }
    this.jobSearcherPayload.maxSalary = this.displayMaxSalary;
    this.jobSearcherPayload.minSalary = this.displayMinSalary;
  }

  configureExperienceRange() {
    const maxExperience = 15;
    this.displayMinExperience = Math.round(this.experienceRange[0] / 100 * maxExperience);
    this.displayMaxExperience = Math.round(this.experienceRange[1] / 100 * maxExperience);
    if (this.experienceRange[1] === 100) {
      this.jobSearcherPayload.maxExp = null;
    } else {
      this.jobSearcherPayload.maxExp = this.displayMaxExperience;
    }
    this.jobSearcherPayload.minExp = this.displayMinExperience;
  }

  onSearch(isManual: boolean) {
    this.loaderService.showLoading();
    this.loading = true;
    
    this.jobSearcherPayload = {
      ...this.jobSearcherPayload,
      jobTitle: this.selectedJob,
      cityID: this.selectedLocations,
      countryID: this.selectedCountry,
      minSalary: this.minSalary || this.MIN_SALARY,
      maxSalary: this.maxSalary,
      minExp: this.experienceRange[0],
      maxExp: this.experienceRange[1],
      modeOfWork: this.selectedWorkModes,
      jobTypeID: this.selectedJobTypes,
      pageOffSet: this.pageOffSet,
      sortByNew: this.isSortByNew,
      companyCode: this.companyId,
      userID: this.isLoggedIn ? this.candidateService.getUserID() : null,
      searchParam: this.searchValue ? this.searchValue : ''
    };
    
    this.clonedSalaryRange = this.salaryRange ? JSON.parse(JSON.stringify(this.salaryRange)) : [this.MIN_SALARY, this.MAX_SALARY];
    
    this.candidateService.searchJobsClient(this.jobSearcherPayload).subscribe({
      next: (res: SearchJobResponse) => {
        this.searchJobResponse = res;
        this.loading = false;
        this.salaryRange = this.clonedSalaryRange;
        this.configureSalaryRange();
        this.loaderService.hideLoading();
        this.applyLocationFilter();
      },
      error: (err) => {
        this.onerror(err);
      }
    });
  }

  applyLocationFilter(): void {
    if (this.selectedLocations.length > 0 && this.searchJobResponse?.data?.searchJobDataList) {
      const selectedCityNames = this.selectedLocations.map(cityId => {
        const city = this.cities.find(c => c.cityID === cityId);
        return city?.cityName?.toLowerCase();
      }).filter(name => name);
      
      const filteredJobs = this.searchJobResponse.data.searchJobDataList.filter(job => {
        if (!job.location || job.location.length === 0) {
          return false;
        }
        
        const jobLocationNames = job.location.map(loc => loc.toLowerCase());
        return jobLocationNames.some(jobLocation => 
          selectedCityNames.some(selectedCity => 
            selectedCity && (jobLocation.includes(selectedCity) || selectedCity.includes(jobLocation))
          )
        );
      });
      
      this.searchJobResponse.data.searchJobDataList = filteredJobs;
      this.searchJobResponse.data.totalRecords = filteredJobs.length;
    }
  }

  onerror(err: any): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loaderService.hideLoading();
      let errorSummary = 'Error Occurred';
      let errorDetail = 'An unexpected error occurred. Please try again later.';
      if (err?.error?.message) {
        errorSummary = 'Error';
        errorDetail = err.error.message;
      }
      this.toastService.add({
        severity: 'error',
        summary: errorSummary,
        detail: errorDetail,
        life: 2500
      });
    }
  }

  clearFilter() {
    const checkboxes = this.element.nativeElement.querySelectorAll('input[type="checkbox"]');
    checkboxes.forEach((checkbox: HTMLInputElement) => {
      checkbox.checked = false;
    });
    
    this.searchValue = '';
    this.selectedLocations = [];
    this.selectedJobTypes = [];
    this.selectedWorkModes = [];
    this.experienceRange = [0, 30];
    this.minSalary = this.MIN_SALARY;
    this.maxSalary = this.MAX_SALARY;
    this.locationSearchQuery = '';
    this.filteredCities = this.cities.slice(0, 10);
    
    this.jobSearcherPayload.modeOfWork = [];
    this.jobSearcherPayload.jobTypeID = [];
    this.selectedCountry = 0;
    this.salaryRange = [0, 100];
    
    this.toastService.add({
      severity: 'success',
      summary: 'Clear Filter',
      detail: 'Filters are cleared.',
      life: 2000
    });
    
    this.onSearch(true);
  }

  newPage(pageNumber: number) {
    this.pageOffSet = pageNumber;
    this.onSearch(true);
  }

  search(event: any) {
    this.candidateService.jobsuggestions(event.query).subscribe({
      next: (res: any) => {
        this.suggestions = res.data;
      },
      error: (err: Error) => {
        // Handle error
      }
    });
  }

  onLocationSearch(event: any): void {
    const query = event.target.value.toLowerCase();
    if (query.length > 0) {
      this.filteredCities = this.cities.filter(city => 
        city.cityName.toLowerCase().includes(query)
      ).slice(0, 10);
    } else {
      this.filteredCities = this.cities.slice(0, 10);
    }
  }

  removeLocation(locationId: number): void {
    this.selectedLocations = this.selectedLocations.filter(id => id !== locationId);
    this.onLocationChange();
  }

  getLocationName(locationId: number): string {
    const city = this.cities.find(c => c.cityID === locationId);
    return city?.cityName || 'Unknown';
  }

  onLocationChange(): void {
    this.onSearch(true);
  }

  toggleLocation(locationId: number, locationName: string): void {
    const index = this.selectedLocations.indexOf(locationId);
    if (index > -1) {
      this.selectedLocations.splice(index, 1);
    } else {
      this.selectedLocations.push(locationId);
    }
    this.onSearch(true);
  }

  toggleJobType(jobTypeId: number, jobTypeName: string): void {
    const index = this.selectedJobTypes.indexOf(jobTypeId);
    if (index > -1) {
      this.selectedJobTypes.splice(index, 1);
    } else {
      this.selectedJobTypes.push(jobTypeId);
    }
    this.onSearch(true);
  }

  toggleWorkMode(workModeId: number, workModeName: string): void {
    const index = this.selectedWorkModes.indexOf(workModeId);
    if (index > -1) {
      this.selectedWorkModes.splice(index, 1);
    } else {
      this.selectedWorkModes.push(workModeId);
    }
    this.onSearch(true);
  }

  onExperienceChange(): void {
    this.experienceRange = [0, this.experienceRange[1]];
    this.configureExperienceRange();
    this.onSearch(true);
  }

  onSortChange(): void {
    switch (this.selectedSortBy) {
      case 'ascending-date':
        this.isSortByNew = false;
        break;
      case 'descending-date':
        this.isSortByNew = true;
        break;
      case 'salary-high':
        this.sortBy = 'salary';
        this.sortOrder = 'desc';
        break;
      case 'salary-low':
        this.sortBy = 'salary';
        this.sortOrder = 'asc';
        break;
      case 'relevance':
        this.sortBy = 'matchPercentage';
        this.sortOrder = 'desc';
        break;
    }
    this.onSearch(true);
  }

  onSalaryChange(): void {
    if (this.minSalary > this.maxSalary) {
      this.minSalary = this.maxSalary;
    }
    if (this.minSalary < this.MIN_SALARY) {
      this.minSalary = this.MIN_SALARY;
    }
    if (this.maxSalary > this.MAX_SALARY) {
      this.maxSalary = this.MAX_SALARY;
    }
    this.onSearch(true);
  }

  onMinSalaryChange(): void {
    if (this.minSalary > this.maxSalary) {
      this.minSalary = this.maxSalary;
    }
    if (this.minSalary < this.MIN_SALARY) {
      this.minSalary = this.MIN_SALARY;
    }
    this.onSearch(true);
  }

  onMaxSalaryChange(): void {
    if (this.maxSalary < this.minSalary) {
      this.maxSalary = this.minSalary;
    }
    if (this.maxSalary > this.MAX_SALARY) {
      this.maxSalary = this.MAX_SALARY;
    }
    this.onSearch(true);
  }

  formatPostedDate(postedDate: string | undefined): string {
    if (!postedDate) return 'Recently posted';
    const moment = require('moment');
    return moment(postedDate).fromNow();
  }

  formatSalary(compensation: number | undefined, payScalePeriod: number | undefined): string {
    if (!compensation) return 'Salary not specified';
    
    const formattedAmount = `$${compensation.toLocaleString()}`;
    
    const periodMap: { [key: number]: string } = {
      1: 'per hour',
      2: 'per day',
      3: 'per month',
      4: 'per year'
    };
    
    const period = payScalePeriod ? periodMap[payScalePeriod] || '' : '';
    return period ? `${formattedAmount} ${period}` : formattedAmount;
  }

  getModeOfWorkLabel(modeOfWork: number | undefined): string {
    if (!modeOfWork) return 'Mode not specified';
    
    const modeMap: { [key: number]: string } = {
      1: 'On-site',
      2: 'Remote',
      3: 'Hybrid'
    };
    
    return modeMap[modeOfWork] || 'Mode not specified';
  }

  getCompanyInitials(companyName: string | undefined): string {
    if (!companyName) return '?';
    
    const words = companyName.trim().split(/\s+/);
    
    if (words.length === 1) {
      return companyName.substring(0, 2).toUpperCase();
    } else {
      return (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
    }
  }

  getCompanyInitialsAvatar(companyName: string | undefined): string {
    const initials = this.getCompanyInitials(companyName);
    const backgroundColor = this.getColorFromString(companyName);
    
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">
        <rect width="48" height="48" fill="${backgroundColor}" rx="6"/>
        <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" 
              fill="white" font-family="Arial, sans-serif" font-size="18" font-weight="600">
          ${initials}
        </text>
      </svg>
    `;
    
    return 'data:image/svg+xml;base64,' + btoa(svg);
  }

  getColorFromString(str: string | undefined): string {
    if (!str) return '#6366f1';
    
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    
    const colors = [
      '#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6',
      '#06b6d4', '#f97316', '#84cc16', '#a855f7', '#14b8a6', '#f43f5e'
    ];
    
    return colors[Math.abs(hash) % colors.length];
  }

  onImageError(event: any, job: any): void {
    event.target.src = this.getCompanyInitialsAvatar(job.companyName);
  }

  getSkillsPreview(job: any): string[] {
    const skills = job.jobSkills || [];
    return skills.slice(0, 3);
  }

  hasMoreSkills(job: any): boolean {
    const skills = job.jobSkills || [];
    return skills.length > 3;
  }

  getMoreSkillsCount(job: any): number {
    const skills = job.jobSkills || [];
    return skills.length - 3;
  }

  getMatchPercentage(job: any): number {
    return job.matchPercentage || 0;
  }

  viewJobDetails(jobId: number): void {
    if (this.isLoggedIn) {
      this.router.navigate(['/jobseeker/view-job-details', jobId]);
    } else {
      this.router.navigate(['/jobs/career', this.companyId, jobId]);
    }
  }

  redirectToLogin(type: string, job: any): void {
    sessionStorage.setItem('redirectLink', `/jobseeker/view-job-details/${job.jobPostID}`);
    this.toastService.add({
      severity: 'error',
      summary: 'Login',
      detail: `Please login to ${type} jobs`,
      life: 2500
    });
    this.router.navigateByUrl(`/login/candidate`);
  }

  applyToJob(job: any): void {
    if (!this.isLoggedIn) {
      this.redirectToLogin('apply to', job);
      return;
    }

    if (job.isApplied || this.applyingJobIds.has(job.jobPostID)) {
      return;
    }

    this.applyingJobIds.add(job.jobPostID);
    const payload = {
      userID: this.candidateService.getUserID(),
      jobPostID: job.jobPostID,
      createdBy: this.candidateService.getUserEmail(),
      createdDate: new Date().toISOString(),
      isActive: true,
      status: 'Applied'
    };

    this.candidateService.applyJob(payload).subscribe({
      next: (response) => {
        this.applyingJobIds.delete(job.jobPostID);
        job.isApplied = true;
        job.jobAppliedID = response.jobAppliedID;
        this.toastService.add({
          severity: 'success',
          summary: 'Applied Successfully',
          detail: 'You have successfully applied to this job',
          life: 2500
        });
      },
      error: (error) => {
        this.applyingJobIds.delete(job.jobPostID);
        // Check if the error is related to expired job
        const errorMessage = error?.error?.message || error?.message || '';
        const isExpiredJob = errorMessage.toLowerCase().includes('expired');
        
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: isExpiredJob ? 'Expired the posted job' : 'Failed to apply to job',
          life: 2500
        });
      }
    });
  }

  saveJob(job: any): void {
    if (!this.isLoggedIn) {
      this.redirectToLogin('save', job);
      return;
    }

    const newSavedState = !job.isSaved;
    
    const payload = {
      userID: this.candidateService.getUserID(),
      jobPostID: job.jobPostID,
      createdBy: this.candidateService.getUserEmail(),
      createdDate: new Date().toISOString(),
      isActive: true
    };

    if (newSavedState) {
      this.candidateService.saveJob(payload).subscribe({
        next: (response) => {
          job.isSaved = true;
          job.userSavedJobPostID = response.userSavedJobPostID;
          this.toastService.add({
            severity: 'success',
            summary: 'Job Saved',
            detail: 'Job saved successfully',
            life: 2500
          });
        },
        error: (error) => {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to save job',
            life: 2500
          });
        }
      });
    } else {
      if (job.userSavedJobPostID) {
        this.candidateService.deleteSavedJob(job.userSavedJobPostID).subscribe({
          next: (response) => {
            job.isSaved = false;
            job.userSavedJobPostID = null;
            this.toastService.add({
              severity: 'success',
              summary: 'Job Unsaved',
              detail: 'Job removed from saved list',
              life: 2500
            });
          },
          error: (error) => {
            // Handle error
          }
        });
      } else {
        job.isSaved = false;
      }
    }
  }
}

