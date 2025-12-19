import { Component, ElementRef, Inject, PLATFORM_ID, ViewChild } from '@angular/core';
import { CandidateService } from '../candidate.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { JobSearcher, SearchJobResponse } from '../candidate';
import { ICity, ICountry } from '../../../shared/models/master-data.model';
import { MessageService } from 'primeng/api';
import { ActivatedRoute, NavigationStart, Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { Store } from '@ngrx/store';
import { IAppState } from '../../../core/store/core.state';
import { loadMasterDataAction } from '../../../core/store/master-data/master-data.actions';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { CommonService } from '../../../shared/services/common.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'hb-candidate-jobs',
  templateUrl: './candidate-jobs.component.html',
  styleUrl: './candidate-jobs.component.scss'
})
export class CandidateJobsComponent {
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
  
  // Additional properties for AI job matches functionality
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
  
  // New filter properties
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
  loggedInCandidate: any
  currentUrl: any
  clientPage = false
  companyPage: any = false
  params: any
  searchValue: any = ''
  suggestions: any[] = []
  public routerSubscription: Subscription | undefined;
  applyingJobIds: Set<number> = new Set(); // Track which jobs are currently being applied to
  constructor(private toastService: MessageService,
    private candidateService: CandidateService,
    private loaderService: LoadingSpinnerService,
    private element: ElementRef,
    private commonService: CommonService,
    private store: Store<IAppState>,
    private router: Router,
    private loadingService: LoadingSpinnerService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private Route: ActivatedRoute) {
    this.Route.params.subscribe((e: any) => {
      this.params = e
    })
  }
  ngOnInit(): void {

    if (isPlatformBrowser(this.platformId)) {
      let data: any = localStorage.getItem('hiperbrains-state');
      if (data) {
        data = JSON.parse(data)
      }
      if (!data?.core?.masterData) {
        this.loadingService.showLoading()
        this.commonService.getMasterData().subscribe(masterData => {
          this.loadingService.hideLoading()
          this.store.dispatch(loadMasterDataAction({ masterData }));
        })
      }
    }

    // Load master data for dynamic filters
    this.store.select(selectMasterData).subscribe(masterData => {
      if (masterData) {
        this.masterData = masterData;
        this.cities = masterData.cities || [];
        this.filteredCities = this.cities.slice(0, 10); // Show first 10 cities initially
        this.jobTypes = masterData.jobTypes || [];
        
        // Salary range is already initialized in property declarations
      }
    });

    this.currentUrl = this.router.url
    this.clientPage = this.router.url.startsWith('/jobseeker') ? false : this.router.url.startsWith('/jobs') ? true : false
    this.companyPage = this.router.url.startsWith('/jobs/career') ? true : false
    this.pageOffSet = 1;
    this.isSortByNew = false;
    this.selectedCity = [];
    this.selectedJob = null;
    this.salaryRange = [0, 100];
    this.clonedSalaryRange = this.salaryRange,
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
      companyCode: this.companyPage ? this.params?.companyId : null,
      userID: this.clientPage ? null : this.candidateService.getUserID(),
      searchParam: ''
    };

    this.jobs = this.candidateService.getSkills();

    // Cities are loaded from master data above, no need to load again

    this.configureExperienceRange();
    if (isPlatformBrowser(this.platformId)) {
      const filterForm = localStorage.getItem("candidate-jobs-filter");
      const salaryRange = localStorage.getItem("candidate-jobs-salaryRange-filter");
      if(filterForm){
        this.jobSearcherPayload = JSON.parse(filterForm);
        this.displayMaxExperience = this.jobSearcherPayload.maxExp;
        this.displayMinExperience = this.jobSearcherPayload.minExp;
        this.searchValue = this.jobSearcherPayload.searchParam;
        this.selectedCountry = this.jobSearcherPayload.countryID;
        
        // Sync selectedLocations with loaded filter
        if (this.jobSearcherPayload.cityID && Array.isArray(this.jobSearcherPayload.cityID)) {
          this.selectedLocations = this.jobSearcherPayload.cityID.map((id: number | string) => Number(id));
        }
      }
      if(salaryRange){
        this.salaryRange = JSON.parse(salaryRange);
      }
    }
    this.onSearch(false);

    this.routerSubscription = this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
      this.handleNavigation(event.url);
      }
    });
    
    // Listen for search events from header navbar
    if (isPlatformBrowser(this.platformId)) {
      window.addEventListener('jobSearch', this.handleJobSearchEvent);
    }
  }
  increaseAppliedJobCount(count: number) {
    this.searchJobResponse.data.totalApplied = count;
  }
  increaseSavedJobCount(count: number) {
    this.searchJobResponse.data.totalSaved = count;
  }
  configureSalaryRange() {
    // if(this.salaryRange[0] > this.salaryRange[1]){
    //   this.salaryRange[0] = this.salaryRange[1]-1
    // }
    // this.salaryRange = this.clonedSalaryRange 
    const maxSalary = this.searchJobResponse.data.maxSalary;
    this.displayMinSalary = Math.ceil(this.salaryRange[0] / 100 * maxSalary);
    if(this.salaryRange[1] == this.searchJobResponse.data.maxSalary){
      this.displayMaxSalary = Math.ceil(maxSalary)
    } else {
      this.displayMaxSalary = Math.ceil(this.salaryRange[1] / 100 * maxSalary);
    }
    // if (this.salaryRange[1] === 100) {
    //   this.jobSearcherPayload.maxSalary = null;
    // } else {
      // }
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
  workPlaceChanged(value: any, ev: any) {
    const isChecked = ev.target.checked;
    if (!isChecked) {
      const index = this.jobSearcherPayload.modeOfWork.indexOf(value);
      if (index !== -1) {
        this.jobSearcherPayload.modeOfWork.splice(index, 1);
      }
    } else {
      this.jobSearcherPayload.modeOfWork.push(value);
    }
  }

  jobTypeChanged(value: any, ev: any) {
    const isChecked = ev.target.checked;
    if (!isChecked) {
      const index = this.jobSearcherPayload.jobTypeID.indexOf(value);
      if (index !== -1) {
        this.jobSearcherPayload.jobTypeID.splice(index, 1);
      }
    } else {
      this.jobSearcherPayload.jobTypeID.push(value);
    }
  }
  convertToArr(value: any): Array<string> {
    if (Array.isArray(value)) {
      return value;
    } else {
      value = [value];
    }
    return value
  }

  onSearch(isManual: boolean) {
    this.loaderService.showLoading()
    this.loading = true;
    
    // Update job searcher payload with current filter values
    this.jobSearcherPayload = {
      ...this.jobSearcherPayload,
      jobTitle: this.selectedJob,
      cityID: this.selectedLocations, // send numbers
      countryID: this.selectedCountry,
      minSalary: this.minSalary || this.MIN_SALARY,
      maxSalary: this.maxSalary,
      minExp: this.experienceRange[0],
      maxExp: this.experienceRange[1],
      modeOfWork: this.selectedWorkModes, // send numbers
      jobTypeID: this.selectedJobTypes, // send numbers
      pageOffSet: this.pageOffSet,
      sortByNew: this.isSortByNew,
      userID: this.candidateService.getUserID(),
      searchParam: this.searchValue ? this.searchValue : ''
    };
    
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem("candidate-jobs-filter",JSON.stringify(this.jobSearcherPayload));
      localStorage.setItem("candidate-jobs-salaryRange-filter",JSON.stringify(this.salaryRange));
    }
    
    // Safely clone salaryRange with fallback
    this.clonedSalaryRange = this.salaryRange ? JSON.parse(JSON.stringify(this.salaryRange)) : [this.MIN_SALARY, this.MAX_SALARY];
    
    console.log('Job Search Screen Payload:', this.jobSearcherPayload);
    
    if (this.clientPage) {
      this.candidateService.searchJobsClient(this.jobSearcherPayload).subscribe({
        next: (res: SearchJobResponse) => {
          this.searchJobResponse = res;
          this.loading = false;
          this.salaryRange = this.clonedSalaryRange;
          this.configureSalaryRange();
          this.loaderService.hideLoading();
          
          // Apply client-side location filtering
          this.applyLocationFilter();
        },
        error: (err) => {
          this.onerror(err);
        }
      });
    } else {
      this.candidateService.searchPostedJWithParamForJobMatches(this.jobSearcherPayload).subscribe({
        next: (res: SearchJobResponse) => {
          console.log('Job Search Screen API Response:', res);
          console.log('Total jobs received:', res?.data?.searchJobDataList?.length);
          console.log('First 3 jobs:', res?.data?.searchJobDataList?.slice(0, 3).map(j => ({ 
            title: j.title, 
            postedDate: j.postedDate,
            jobPostID: j.jobPostID 
          })));
          
          this.searchJobResponse = res;
          this.loading = false;
          this.salaryRange = this.clonedSalaryRange;
          this.configureSalaryRange();
          this.loaderService.hideLoading();
          
          // Apply client-side location filtering
          this.applyLocationFilter();
        },
        error: (err) => {
          this.loading = false;
          this.onerror(err);
        }
      });
    }
  }

  // Apply client-side location filtering
  applyLocationFilter(): void {
    if (this.selectedLocations.length > 0 && this.searchJobResponse?.data?.searchJobDataList) {
      // Get selected city names from city IDs
      const selectedCityNames = this.selectedLocations.map(cityId => {
        const city = this.cities.find(c => c.cityID === cityId);
        return city?.cityName?.toLowerCase();
      }).filter(name => name);
      
      // Filter jobs to only include those from selected cities
      const filteredJobs = this.searchJobResponse.data.searchJobDataList.filter(job => {
        if (!job.location || job.location.length === 0) {
          return false;
        }
        
        // Check if any job location matches any selected city name
        const jobLocationNames = job.location.map(loc => loc.toLowerCase());
        return jobLocationNames.some(jobLocation => 
          selectedCityNames.some(selectedCity => 
            selectedCity && (jobLocation.includes(selectedCity) || selectedCity.includes(jobLocation))
          )
        );
      });
      
      // Update the response with filtered jobs
      this.searchJobResponse.data.searchJobDataList = filteredJobs;
      this.searchJobResponse.data.totalRecords = filteredJobs.length;
    }
  }

  onerror(err: any): void {
    if(isPlatformBrowser(this.platformId)){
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
  validateParams(): string {
    if (!this.selectedCountry) {
      this.toastService.add({
        severity: 'error',
        summary: 'Select Country',
        detail: 'Please choose one country',
        life: 2500
      });
      return 'invalid';
    }
    return 'valid';
  }

  filterAppliedJobs() {
    this.loaderService.showLoading();
    this.router.navigateByUrl('/jobseeker/applied-jobs');
  }
  filterSavedJobs() {
    this.loaderService.showLoading();
    this.router.navigateByUrl('/jobseeker/saved-jobs');
  }
  sortJobs(option: string) {
    this.isSortByNew = option === 'Oldest';
    this.onSearch(true);
  }


  clearFilter() {
    const checkboxes = this.element.nativeElement.querySelectorAll('input[type="checkbox"]');
    checkboxes.forEach((checkbox: HTMLInputElement) => {
      checkbox.checked = false;
    });
    
    // Reset all filter values
    this.searchValue = ''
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
    this.selectedCountry = this.clientPage ? null : this.candidateService.getCountryID();
    this.salaryRange = [0, 100];
    localStorage.removeItem('candidate-jobs-filter');
    localStorage.removeItem('candidate-jobs-salaryRange-filter');
    
    this.toastService.add({
      severity: 'success',
      summary: 'Clear Filter',
      detail: 'Filters are cleared.',
      life: 2000
    });
    
    // Reload jobs with cleared filters
    this.onSearch(true);
  }

  newPage(pageNumber: number) {
    this.pageOffSet = pageNumber;
    this.onSearch(true);
  }

  search(event: any){
    this.candidateService.jobsuggestions(event.query).subscribe({
      next: (res: any) => {
        this.suggestions = res.data;
      }, error: (err: Error) => {

      }
    })
  }

  getCheckedStatus(checkboxId: string) {
    switch (checkboxId) {
      case 'defaultCheck1':
        if (this.jobSearcherPayload.modeOfWork.includes(1)) {
          return true;
        }
        break;
      case 'defaultCheck2':
        if (this.jobSearcherPayload.modeOfWork.includes(2)) {
          return true;
        }
        break;
      case 'defaultCheck3':
        if (this.jobSearcherPayload.modeOfWork.includes(3)) {
          return true;
        }
        break;
      case 'defaultCheck4':
        if (this.jobSearcherPayload.modeOfWork.includes(4)) {
          return true;
        }
        break;
      case 'defaultCheck5':
        if (this.jobSearcherPayload.jobTypeID.includes(1)) {
          return true;
        }
        break;
      case 'defaultCheck6':
        if (this.jobSearcherPayload.jobTypeID.includes(2)) {
          return true;
        }
        break;
      case 'defaultCheck7':
        if (this.jobSearcherPayload.jobTypeID.includes(3)) {
          return true;
        }
        break;
      case 'defaultCheck8':
        if (this.jobSearcherPayload.jobTypeID.includes(4)) {
          return true;
        }
        break;
      case 'defaultCheck9':
        if (this.jobSearcherPayload.jobTypeID.includes(5)) {
          return true;
        }
        break;
      default:
        return false;
        break;
    }
    return false;
  }

  handleNavigation(targetUrl: string): void {
    const allowedRoutes = [
      '/jobseeker/candidate-jobs',
      '/jobseeker/view-job-details',
      '/jobseeker/applied-jobs',
      '/jobseeker/saved-jobs',
    ];

    const isAllowed = allowedRoutes.some((route) =>
      targetUrl.startsWith(route)
    );

    if (!isAllowed) {
      localStorage.removeItem('candidate-jobs-filter');
      localStorage.removeItem('candidate-jobs-salaryRange-filter');
    }
}

  ngOnDestroy(): void {
    if(isPlatformBrowser(this.platformId)){
      localStorage.removeItem('candidate-jobs-filter');
      localStorage.removeItem('candidate-jobs-salaryRange-filter');
      
      // Clean up event listener
      window.removeEventListener('jobSearch', this.handleJobSearchEvent);
    }
  }
  
  private handleJobSearchEvent = (event: any) => {
    this.searchValue = event.detail.searchValue;
    this.onSearch(true);
  }

  goBack(): void {
    this.router.navigate(['/jobseeker/candidate-dashboard']);
  }

  // Dynamic location search functionality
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

  onMilesChange(): void {
    this.onSearch(true);
  }

  onSalaryChange(): void {
    // Ensure min doesn't exceed max and values are within bounds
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
    // Ensure min doesn't exceed max
    if (this.minSalary > this.maxSalary) {
      this.minSalary = this.maxSalary;
    }
    if (this.minSalary < this.MIN_SALARY) {
      this.minSalary = this.MIN_SALARY;
    }
    this.onSearch(true);
  }

  onMaxSalaryChange(): void {
    // Ensure max doesn't go below min
    if (this.maxSalary < this.minSalary) {
      this.maxSalary = this.minSalary;
    }
    if (this.maxSalary > this.MAX_SALARY) {
      this.maxSalary = this.MAX_SALARY;
    }
    this.onSearch(true);
  }

  onPostedTimeChange(): void {
    this.onSearch(true);
  }

  onLocationChange(): void {
    this.onSearch(true);
  }

  // New filter methods
  switchTab(tab: string): void {
    this.activeTab = tab;
    this.loaderService.showLoading();
    
    if (tab === 'applied') {
      this.loadAppliedJobs();
    } else if (tab === 'saved') {
      this.loadSavedJobs();
    } else {
      this.loadAllJobs();
    }
  }

  loadAppliedJobs(): void {
    const payload = {
      userId: this.candidateService.getUserID(),
      pageSize: 10,
      pageNumber: 1,
      startDate: null,
      endDate: null
    };
    
    this.candidateService.getAppliedJobs(payload).subscribe({
      next: (res: SearchJobResponse) => {
        this.searchJobResponse = res;
        this.loaderService.hideLoading();
      },
      error: (err) => {
        this.onerror(err);
      }
    });
  }

  loadSavedJobs(): void {
    this.candidateService.getSavedJobs(this.candidateService.getUserID(), 1).subscribe({
      next: (res: SearchJobResponse) => {
        this.searchJobResponse = res;
        this.loaderService.hideLoading();
      },
      error: (err) => {
        this.onerror(err);
      }
    });
  }

  loadAllJobs(): void {
    this.onSearch(true);
  }

  // Toggle location selection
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
    // Update the experience range based on the slider value (single slider for max experience)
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

  // Helper methods for job card display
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

  getCompanyLogoUrl(companyName: string | undefined): string {
    return 'assets/images/dummy-company-logo.png';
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
    this.router.navigate(['/jobseeker/view-job-details', jobId]);
  }

  saveJob(job: any): void {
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
          console.error('Error saving job:', error);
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
            console.error('Error unsaving job:', error);
          }
        });
      } else {
        job.isSaved = false;
      }
    }
  }

  applyToJob(job: any): void {
    // Prevent duplicate clicks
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
        console.error('Error applying to job:', error);
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to apply to job',
          life: 2500
        });
      }
    });
  }

}

