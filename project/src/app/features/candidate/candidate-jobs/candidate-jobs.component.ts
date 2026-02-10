import { Component, ElementRef, Inject, PLATFORM_ID, ViewChild } from '@angular/core';
import { CandidateService } from '../candidate.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { JobSearcher, SearchJobResponse } from '../candidate';
import { ICity, ICountry, IState } from '../../../shared/models/master-data.model';
import { MessageService } from 'primeng/api';
import { ActivatedRoute, NavigationStart, Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { Store } from '@ngrx/store';
import { IAppState } from '../../../core/store/core.state';
import { loadMasterDataAction } from '../../../core/store/master-data/master-data.actions';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { CommonService } from '../../../shared/services/common.service';
import { Subject, Subscription } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { CurrencyCode } from '../../company/job-post/enums/job-masters-enum';
import { BrandThemeService } from '../../../shared/services/brand-theme.service';
import { CompanyService } from '../../company/services/company.service';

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
  totalPages: number = 1;
  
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
  
  // Custom dropdown options for career page
  sortByOptions: any[] = [
    { label: 'Newest first', value: 'newest-first' },
    { label: 'Oldest first', value: 'oldest-first' },
    { label: 'Salary: High to Low', value: 'salary-high' },
    { label: 'Salary: Low to High', value: 'salary-low' },
    { label: 'Relevance', value: 'relevance' }
  ];
  
  jobPostedTimeOptions: any[] = [
    { label: 'Last Week', value: 'week' },
    { label: 'Last 15 days', value: '15days' },
    { label: 'This month', value: 'month' },
    { label: 'Last 3 months', value: '3months' },
    { label: 'Last 6 months', value: '6months' }
  ];
  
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
  companyBoardLogoUrl: string | null = null;
  /** Company name from branding API; used for navbar initial avatar when logo is missing or loading. */
  companyBoardNameForAvatar: string | null = null;
  searchValue: any = ''
  suggestions: any[] = []
  public routerSubscription: Subscription | undefined;
  applyingJobIds: Set<number> = new Set(); // Track which jobs are currently being applied to
  private searchInput$ = new Subject<void>();
  private searchInputSubscription?: Subscription;
  private searchRequestId = 0;
  constructor(private toastService: MessageService,
    private candidateService: CandidateService,
    private loaderService: LoadingSpinnerService,
    private element: ElementRef,
    private commonService: CommonService,
    private store: Store<IAppState>,
    private router: Router,
    private loadingService: LoadingSpinnerService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private Route: ActivatedRoute,
    private brandThemeService: BrandThemeService,
    private companyService: CompanyService) {
    this.Route.params.subscribe((e: any) => {
      this.params = e;
    });
    const initialUrl = this.router.url || '';
    this.currentUrl = initialUrl;
    this.companyPage = initialUrl.startsWith('/jobs/career');
    this.clientPage = initialUrl.startsWith('/jobseeker')
      ? false
      : initialUrl.startsWith('/jobs') && !this.companyPage;
  }
  ngOnInit(): void {
    this.currentUrl = this.router.url
    this.clientPage = this.router.url.startsWith('/jobseeker') ? false : this.router.url.startsWith('/jobs') ? true : false
    this.companyPage = this.router.url.startsWith('/jobs/career') ? true : false

    if (isPlatformBrowser(this.platformId)) {
      if (this.companyPage) {
        this.initializeBrandingForCareerPage();
      } else {
        const loginDataRaw = localStorage.getItem('loginData');
        if (loginDataRaw) {
          try {
            const loginData = JSON.parse(loginDataRaw);
            const companyId = loginData?.companyID ?? null;
            this.brandThemeService.loadTheme(companyId, {
              primaryColor: loginData?.themeColour || undefined
            });
          } catch {
            this.brandThemeService.loadTheme();
          }
        } else {
          this.brandThemeService.loadTheme();
        }
      }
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
        // Don't show cities by default - only show after search (same as ai-job-matches)
        this.filteredCities = this.companyPage ? [] : this.cities.slice(0, 10);
        this.jobTypes = masterData.jobTypes || [];
        
        // Salary range is already initialized in property declarations
      }
    });

    this.pageOffSet = 1;
    this.isSortByNew = false;
    
    // Initialize filteredCities as empty for career page before master data loads
    if (this.companyPage) {
      this.filteredCities = [];
      this.selectedSortBy = 'newest-first';
      this.sortBy = 'postedDate';
      this.sortOrder = 'desc';
      this.selectedPostedTime = '6months'; // Set default for career page
      this.isSortByNew = true;
      // Navbar shows company initial avatar until logo is loaded; no HiperBrains fallback
    }
    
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
      userID: (this.companyPage || this.clientPage) ? null : this.candidateService.getUserID(),
      searchParam: '',
      jobPostedTime: '6months',
      sortBy: 'postedDate',
      sortOrder: 'desc'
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
    if (this.companyPage) {
      this.searchInputSubscription = this.searchInput$
        .pipe(debounceTime(400))
        .subscribe(() => {
          this.pageOffSet = 1;
          this.onSearch(true);
        });
    }
  }

  onSearchInput(): void {
    if (this.companyPage) {
      this.searchInput$.next();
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
    this.searchRequestId++;
    const currentRequestId = this.searchRequestId;
    this.loaderService.showLoading()
    this.loading = true;
    
    // Update job searcher payload with current filter values
    this.jobSearcherPayload = {
      ...this.jobSearcherPayload,
      jobTitle: this.selectedJob || null,
      cityID: this.selectedLocations || [],
      countryID: this.selectedCountry || 0,
      minSalary: this.minSalary || this.MIN_SALARY,
      maxSalary: this.maxSalary || null,
      minExp: this.experienceRange[0] || 0,
      maxExp: this.experienceRange[1] || null,
      modeOfWork: this.selectedWorkModes || [],
      jobTypeID: this.selectedJobTypes || [],
      pageOffSet: this.pageOffSet || 1,
      sortByNew: this.isSortByNew,
      companyCode: this.companyPage ? this.params?.companyId : null,
      userID: (this.companyPage || this.clientPage) ? null : this.candidateService.getUserID(),
      searchParam: this.searchValue ? this.searchValue : '',
      jobPostedTime: this.selectedPostedTime || '6months',
      sortBy: this.sortBy || 'postedDate',
      sortOrder: this.sortOrder || 'desc'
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
          if (currentRequestId !== this.searchRequestId) return;
          // Ensure response has proper structure
          if (res && res.data) {
            if (!res.data.searchJobDataList) {
              res.data.searchJobDataList = [];
            }
            this.searchJobResponse = res;
            this.totalPages = res.data?.totalPages || 1;
          } else {
            // Initialize with empty structure if response is invalid
            this.searchJobResponse = {
              success: true,
              statusCode: 200,
              message: '',
              data: {
                searchJobDataList: [],
                totalApplied: 0,
                totalSaved: 0,
                totalRecords: 0,
                totalPages: 0,
                maxSalary: 0
              }
            };
            this.totalPages = 1;
          }
          this.loading = false;
          this.salaryRange = this.clonedSalaryRange;
          if (res?.data?.maxSalary) {
            this.configureSalaryRange();
          }
          this.loaderService.hideLoading();
          
          // Apply client-side location filtering
          this.applyLocationFilter();
        },
        error: (err) => {
          if (currentRequestId !== this.searchRequestId) return;
          this.loading = false;
          this.loaderService.hideLoading();
          this.onerror(err);
        }
      });
    } else {
      this.candidateService.searchPostedJWithParamForJobMatches(this.jobSearcherPayload).subscribe({
        next: (res: SearchJobResponse) => {
          if (currentRequestId !== this.searchRequestId) return;
          console.log('Job Search Screen API Response:', res);
          console.log('Total jobs received:', res?.data?.searchJobDataList?.length);
          
          // Ensure response has proper structure
          if (res && res.data) {
            if (!res.data.searchJobDataList) {
              res.data.searchJobDataList = [];
            }
            this.searchJobResponse = res;
            this.totalPages = res.data?.totalPages || 1;
            if (res.data.searchJobDataList && res.data.searchJobDataList.length > 0) {
              console.log('First 3 jobs:', res.data.searchJobDataList.slice(0, 3).map(j => ({ 
                title: j.title, 
                postedDate: j.postedDate,
                jobPostID: j.jobPostID 
              })));
            }
          } else {
            // Initialize with empty structure if response is invalid
            this.searchJobResponse = {
              success: true,
              statusCode: 200,
              message: '',
              data: {
                searchJobDataList: [],
                totalApplied: 0,
                totalSaved: 0,
                totalRecords: 0,
                totalPages: 0,
                maxSalary: 0
              }
            };
            this.totalPages = 1;
          }
          this.loading = false;
          this.salaryRange = this.clonedSalaryRange;
          if (res?.data?.maxSalary) {
            this.configureSalaryRange();
          }
          this.loaderService.hideLoading();
          
          this.applyJobPostedTimeFilter();
          this.applyLocationFilter();
          if (this.companyPage) {
            this.applyClientSideSorting();
          }
        },
        error: (err) => {
          if (currentRequestId !== this.searchRequestId) return;
          this.loading = false;
          this.loaderService.hideLoading();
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

  private applyJobPostedTimeFilter(): void {
    const list = this.searchJobResponse?.data?.searchJobDataList;
    if (!list || !Array.isArray(list) || !this.selectedPostedTime) {
      return;
    }
    let maxAgeDays: number;
    switch (this.selectedPostedTime) {
      case 'week':
        maxAgeDays = 7;
        break;
      case '15days':
        maxAgeDays = 15;
        break;
      case 'month':
        maxAgeDays = 30;
        break;
      case '3months':
        maxAgeDays = 90;
        break;
      case '6months':
        maxAgeDays = 180;
        break;
      default:
        return;
    }

    const now = new Date().getTime();
    const msPerDay = 24 * 60 * 60 * 1000;

    const filtered = list.filter(job => {
      if (!job?.postedDate) {
        return false;
      }
      const date = new Date(job.postedDate).getTime();
      if (Number.isNaN(date)) {
        return false;
      }
      const diffDays = (now - date) / msPerDay;
      return diffDays <= maxAgeDays;
    });

    this.searchJobResponse.data.searchJobDataList = filtered;
    this.searchJobResponse.data.totalRecords = filtered.length;
  }

  private applyClientSideSorting(): void {
    if (!this.companyPage) {
      return;
    }

    const list = this.searchJobResponse?.data?.searchJobDataList;
    if (!list || !Array.isArray(list) || list.length === 0) {
      return;
    }

    const getTime = (job: any): number => {
      if (!job?.postedDate) return 0;
      const t = new Date(job.postedDate).getTime();
      return Number.isNaN(t) ? 0 : t;
    };

    const sortMode = this.selectedSortBy || 'newest-first';
    const sortedList = [...list];
    
    if (sortMode === 'oldest-first') {
      sortedList.sort((a, b) => {
        const aTime = getTime(a);
        const bTime = getTime(b);
        return aTime - bTime;
      });
    } else if (sortMode === 'newest-first') {
      sortedList.sort((a, b) => {
        const aTime = getTime(a);
        const bTime = getTime(b);
        return bTime - aTime;
      });
    }
    
    this.searchJobResponse.data.searchJobDataList = sortedList;
  }

  onerror(err: any): void {
    if(isPlatformBrowser(this.platformId)){
    this.loading = false;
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
    // Don't show cities by default for career page, show for other pages
    this.filteredCities = this.companyPage ? [] : this.cities.slice(0, 10);
    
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
    this.searchInputSubscription?.unsubscribe();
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

  goToHome(): void {
    this.router.navigate(['/home']);
  }

  goToSignup(): void {
    this.router.navigate(['/login/candidate']);
  }

  // Dynamic location search functionality
  onLocationSearch(event: any): void {
    const query = event.target.value.toLowerCase().trim();
    if (query.length > 0) {
      // Filter cities based on search query
      this.filteredCities = this.cities.filter(city => 
        city.cityName.toLowerCase().includes(query)
      ).slice(0, 10);
    } else {
      // For career page, don't show any cities if search is empty
      // For other pages, show first 10 cities
      this.filteredCities = this.companyPage ? [] : this.cities.slice(0, 10);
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
    // This method is kept for backward compatibility, but onJobPostedTimeChange is used for custom dropdown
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


  onSortChange(selectedOption?: any): void {
    // Handle both direct value and custom dropdown event (custom dropdown emits the option object)
    let sortValue: string;
    if (selectedOption && typeof selectedOption === 'object' && selectedOption.value) {
      sortValue = selectedOption.value;
      this.selectedSortBy = sortValue;
    } else if (selectedOption) {
      sortValue = selectedOption;
      this.selectedSortBy = sortValue;
    } else {
      sortValue = this.selectedSortBy;
    }
    
    switch (sortValue) {
      case 'ascending-date':
      case 'oldest-first':
        this.sortBy = 'postedDate';
        this.sortOrder = 'asc';
        this.isSortByNew = false;
        break;
      case 'descending-date':
      case 'newest-first':
        this.sortBy = 'postedDate';
        this.sortOrder = 'desc';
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
      default:
        this.sortBy = 'postedDate';
        this.sortOrder = 'desc';
        break;
    }
    this.onSearch(true);
  }
  
  onJobPostedTimeChange(selectedOption?: any): void {
    // Handle both direct value and custom dropdown event (custom dropdown emits the option object)
    if (selectedOption && typeof selectedOption === 'object' && selectedOption.value) {
      this.selectedPostedTime = selectedOption.value;
    } else if (selectedOption) {
      this.selectedPostedTime = selectedOption;
    }
    this.onSearch(true);
  }


  formatPostedDate(postedDate: string | undefined): string {
    if (!postedDate) return 'Recently posted';
    
    try {
      const date = new Date(postedDate);
      const now = new Date();
      const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
      
      if (diffInSeconds < 60) {
        return 'Just now';
      }
      
      const diffInMinutes = Math.floor(diffInSeconds / 60);
      if (diffInMinutes < 60) {
        return `${diffInMinutes} ${diffInMinutes === 1 ? 'minute' : 'minutes'} ago`;
      }
      
      const diffInHours = Math.floor(diffInMinutes / 60);
      if (diffInHours < 24) {
        return `${diffInHours} ${diffInHours === 1 ? 'hour' : 'hours'} ago`;
      }
      
      const diffInDays = Math.floor(diffInHours / 24);
      if (diffInDays < 7) {
        return `${diffInDays} ${diffInDays === 1 ? 'day' : 'days'} ago`;
      }
      
      const diffInWeeks = Math.floor(diffInDays / 7);
      if (diffInWeeks < 4) {
        return `${diffInWeeks} ${diffInWeeks === 1 ? 'week' : 'weeks'} ago`;
      }
      
      const diffInMonths = Math.floor(diffInDays / 30);
      if (diffInMonths < 12) {
        const months = diffInMonths === 0 ? 1 : diffInMonths;
        return `${months} ${months === 1 ? 'month' : 'months'} ago`;
      }
      
      const diffInYears = Math.floor(diffInDays / 365);
      return `${diffInYears} ${diffInYears === 1 ? 'year' : 'years'} ago`;
    } catch (error) {
      return 'Recently posted';
    }
  }

  /**
   * Formats job location with country: "Chennai, India" or "Chennai, Mumbai, India" when same country,
   * or "Chennai, India; Dubai, UAE" when different countries.
   */
  formatJobLocation(job: any): string {
    const locations = job?.location || job?.jobPostLocations || [];
    if (!locations || locations.length === 0) return 'Location not specified';

    const cities = this.masterData?.cities || this.cities || [];
    const states = (this.masterData?.states || []) as IState[];
    const countries = (this.masterData?.countries || []) as ICountry[];

    const pairs: { cityName: string; countryName: string }[] = [];
    for (const loc of locations) {
      const locStr = String(loc || '').trim();
      if (!locStr) continue;
      const city = cities.find((c: ICity) => c.cityName?.toLowerCase() === locStr.toLowerCase());
      if (city) {
        const state = states.find(s => s.stateID === city.stateID);
        const country = state ? countries.find(c => c.countryID === state.countryID) : null;
        const countryName = country?.countryName ?? '';
        pairs.push({ cityName: locStr, countryName });
      } else {
        pairs.push({ cityName: locStr, countryName: '' });
      }
    }

    if (pairs.length === 0) return 'Location not specified';
    const withCountry = pairs.filter(p => p.countryName);
    const withoutCountry = pairs.filter(p => !p.countryName);
    const parts: string[] = [];
    if (withCountry.length > 0) {
      const uniqueCountries = [...new Set(withCountry.map(p => p.countryName))];
      if (uniqueCountries.length === 1) {
        parts.push(`${withCountry.map(p => p.cityName).join(', ')}, ${uniqueCountries[0]}`);
      } else {
        parts.push(withCountry.map(p => `${p.cityName}, ${p.countryName}`).join('; '));
      }
    }
    if (withoutCountry.length > 0) {
      parts.push(withoutCountry.map(p => p.cityName).join(', '));
    }
    return parts.join('; ') || 'Location not specified';
  }

  getCurrencyForJob(job: any): string | undefined {
    const locationCurrency = this.getCurrencyForJobFromLocation(job);
    if (locationCurrency) return locationCurrency;
    if (job?.currency) {
      const normalized = String(job.currency).toUpperCase().trim();
      if (['USD', 'INR', 'AED', '1', '2', '3'].includes(normalized)) {
        return job.currency;
      }
    }
    return undefined;
  }

  private getCurrencyForJobFromLocation(job: any): string | undefined {
    const locations = job?.location || job?.jobPostLocations || [];
    const cities = this.masterData?.cities || this.cities || [];
    const states = this.masterData?.states || [];
    const countries = this.masterData?.countries || [];
    for (const loc of locations) {
      const locStr = String(loc || '').trim();
      if (!locStr) continue;
      const city = cities.find((c: ICity) =>
        c.cityName?.toLowerCase() === locStr.toLowerCase()
      );
      if (city) {
        const state = states.find((s: { stateID: number; countryID: number }) =>
          s.stateID === city.stateID
        );
        if (state) {
          const country = countries.find((c: { countryID: number }) =>
            c.countryID === state.countryID
          );
          if (country) {
            const currency = this.getCurrencyByCountryId(country.countryID);
            if (currency) return currency;
          }
        }
      }
    }
    for (const loc of locations) {
      const locStr = String(loc || '').toLowerCase();
      if (locStr.includes('maharashtra') || locStr.includes('telangana') || locStr.includes('india') ||
          ['mumbai', 'pune', 'hyderabad', 'delhi', 'bangalore', 'chennai', 'ahmadnagar', 'vijayawada'].some(c => locStr.includes(c))) {
        return CurrencyCode.INR;
      }
      if (locStr.includes('dubai') || locStr.includes('abu dhabi') || locStr.includes('sharjah') ||
          locStr.includes('uae') || locStr.includes('ajman') || locStr.includes('fujairah')) {
        return CurrencyCode.AED;
      }
      if (locStr.includes('usa') || locStr.includes('united states') || locStr.includes('canada')) {
        return CurrencyCode.USD;
      }
    }
    return undefined;
  }

  private getCurrencyByCountryId(countryID: number): string | undefined {
    switch (countryID) {
      case 39:
      case 233:
        return CurrencyCode.USD;
      case 231:
        return CurrencyCode.AED;
      case 101:
        return CurrencyCode.INR;
      default:
        return undefined;
    }
  }

  getCurrencySymbol(currency?: string): string {
    if (!currency) {
      return '$'; 
    }
    
    const normalizedCurrency = currency.toString().toUpperCase().trim();
    
    switch (normalizedCurrency) {
      case CurrencyCode.INR:
      case 'INR':
      case '2':
        return '₹';
      case CurrencyCode.USD:
      case 'USD':
      case '1':
        return '$';
      case CurrencyCode.AED:
      case 'AED':
      case '3':
        return 'AED '; 
      default:
        return '$'; 
    }
  }

  formatSalary(compensation: number | undefined, payScalePeriod: number | undefined, minPay?: number, maxPay?: number | null, currency?: string, job?: any): string {
    const resolvedCurrency = currency || (job ? this.getCurrencyForJob(job) : undefined);
    const currencySymbol = this.getCurrencySymbol(resolvedCurrency);

    if (minPay !== undefined && maxPay !== null && maxPay !== undefined) {
      const formattedMin = `${currencySymbol}${minPay.toLocaleString()}`;
      const formattedMax = `${currencySymbol}${maxPay.toLocaleString()}`;
      return `${formattedMin} - ${formattedMax}`;
    }
    
    if (!compensation) return 'Salary not specified';
    
    const formattedAmount = `${currencySymbol}${compensation.toLocaleString()}`;
    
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
    if (this.companyPage && this.companyBoardLogoUrl) {
      return this.companyBoardLogoUrl;
    }
    return 'assets/images/dummy-company-logo.png';
  }

  private loadCompanyBoardLogo(companyLogoPath: string): void {
    if (!companyLogoPath) {
      return;
    }
    if (companyLogoPath.startsWith('http://') || companyLogoPath.startsWith('https://')) {
      this.companyBoardLogoUrl = companyLogoPath;
      return;
    }

    this.commonService.getFiles(companyLogoPath).subscribe({
      next: (blob: Blob) => {
        const url = URL.createObjectURL(blob);
        this.companyBoardLogoUrl = url;
      },
      error: () => {
        // Keep companyBoardLogoUrl null so navbar shows company initial avatar
      }
    });
  }

  private loadCompanyLogoById(companyId: number): void {
    if (!companyId) {
      return;
    }
    this.companyService.getBrandingByCompanyId(companyId).subscribe({
      next: (response: any) => {
        const data = response?.data;
        if (!data) {
          return;
        }
        this.applyBrandingFromResponse(data);
      },
      error: () => {
      }
    });
  }

  private initializeBrandingForCareerPage(): void {
    const companyCode = this.params?.companyId;

    if (companyCode) {
      this.companyService.getBrandingByCompanyCode(companyCode).subscribe({
        next: (response: any) => {
          const data = response?.data;
          if (!data) {
            return;
          }
          this.applyBrandingFromResponse(data);
        },
        error: () => {
        }
      });
    }
  }

  private applyBrandingFromResponse(data: any): void {
    const primary = data?.themePrimaryColor;
    const secondary = data?.themeSecondaryColor;
    const companyId = data?.companyID ?? null;
    this.companyBoardNameForAvatar = data?.companyName ?? null;

    if (primary || secondary) {
      const fallbackPrimary = '#22bd52';
      const fallbackSecondary = '#004d73';
      this.brandThemeService.updateTheme(
        {
          primaryColor: primary || fallbackPrimary,
          secondaryColor: secondary || fallbackSecondary
        },
        companyId
      );
    }

    const logo = data?.companyLogo;
    if (logo) {
      this.loadCompanyBoardLogo(logo);
    }
  }

  /** Navbar: company logo URL when available, otherwise company initial avatar (for loading or when logo absent). */
  get navbarLogoOrAvatarUrl(): string {
    if (this.companyBoardLogoUrl) {
      return this.companyBoardLogoUrl;
    }
    const nameOrCode = this.companyBoardNameForAvatar ?? this.params?.companyId;
    return this.getCompanyInitialsAvatar(nameOrCode);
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
    const skills = job.jobPostSkills || job.jobSkills || [];
    return skills.slice(0, 3);
  }

  hasMoreSkills(job: any): boolean {
    const skills = job.jobPostSkills || job.jobSkills || [];
    return skills.length > 3;
  }

  getMoreSkillsCount(job: any): number {
    const skills = job.jobPostSkills || job.jobSkills || [];
    return skills.length - 3;
  }

  getMatchPercentage(job: any): number {
    return job.matchPercentage || 0;
  }

  viewJobDetails(jobId: number): void {
    const userId = this.candidateService.getUserID();
    const isLoggedIn = userId !== null && userId !== undefined && userId !== 0 && userId !== '';
    
    if (!isLoggedIn) {
      const redirectUrl = this.companyPage 
        ? `/jobs/career/${this.params?.companyId}` 
        : `/jobseeker/view-job-details/${jobId}`;
      
      sessionStorage.setItem('redirectLink', redirectUrl);
      this.toastService.add({
        severity: this.companyPage ? 'info' : 'error',
        summary: 'Login Required',
        detail: this.companyPage ? 'Please login or signup' : 'Please login as candidate to view job details',
        life: 2500
      });
      this.router.navigateByUrl(`/login/candidate`);
      return;
    }
    
    this.router.navigate(['/jobseeker/view-job-details', jobId]);
  }

  saveJob(job: any): void {
    const userId = this.candidateService.getUserID();
    const isLoggedIn = userId !== null && userId !== undefined && userId !== 0 && userId !== '';
    
    if (!isLoggedIn) {
   
      if (this.companyPage) {
 
        sessionStorage.setItem('saveJobFromCareer', JSON.stringify({
          jobPostID: job.jobPostID,
          companyCode: this.params?.companyId
        }));
       
        this.toastService.add({
          severity: 'info',
          summary: 'Login Required',
          detail: 'Please login or signup',
          life: 2500
        });
        this.router.navigateByUrl(`/login/candidate`);
        return;
      }
      
      // Regular flow for non-career pages
      const redirectUrl = `/jobseeker/view-job-details/${job.jobPostID}`;
      sessionStorage.setItem('redirectLink', redirectUrl);
      this.toastService.add({
        severity: 'error',
        summary: 'Login Required',
        detail: 'Please login as candidate to save this job',
        life: 2500
      });
      this.router.navigateByUrl(`/login/candidate`);
      return;
    }

    const newSavedState = !job.isSaved;
    const userEmail = this.candidateService.getUserEmail() || '';
    
    const payload = {
      userID: userId,
      jobPostID: job.jobPostID,
      createdBy: userEmail,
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
    const userId = this.candidateService.getUserID();
    const isLoggedIn = userId !== null && userId !== undefined && userId !== 0 && userId !== '';
    if (!isLoggedIn) {
      sessionStorage.setItem('redirectLink', `/jobseeker/view-job-details/${job.jobPostID}`);
      this.toastService.add({
        severity: this.companyPage ? 'info' : 'error',
        summary: 'Login Required',
        detail: this.companyPage ? 'Please login or signup' : 'Please login as candidate to apply to this job',
        life: 2500
      });
      this.router.navigateByUrl(`/login/candidate`);
      return;
    }


    if (job.isApplied || this.applyingJobIds.has(job.jobPostID)) {
      return;
    }

    this.applyingJobIds.add(job.jobPostID);
    const userEmail = this.candidateService.getUserEmail() || '';
    const payload = {
      userID: userId,
      jobPostID: job.jobPostID,
      createdBy: userEmail,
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
  paginateList(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.pageOffSet = page;
      this.onSearch(true);
      if (isPlatformBrowser(this.platformId)) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  }

  getCurrentPage(): number {
    return this.pageOffSet || 1;
  }

  get hasActiveFilters(): boolean {
    const hasSearch = !!this.searchValue && this.searchValue.toString().trim().length > 0;
    const hasLocations = Array.isArray(this.selectedLocations) && this.selectedLocations.length > 0;
    const hasJobTypes = Array.isArray(this.selectedJobTypes) && this.selectedJobTypes.length > 0;
    const hasWorkModes = Array.isArray(this.selectedWorkModes) && this.selectedWorkModes.length > 0;
    const hasExperienceFilter = this.experienceRange && (this.experienceRange[0] !== 0 || this.experienceRange[1] !== 30);
    const hasSalaryFilter = this.minSalary !== this.MIN_SALARY || this.maxSalary !== this.MAX_SALARY;

    return hasSearch || hasLocations || hasJobTypes || hasWorkModes || hasExperienceFilter || hasSalaryFilter;
  }
}

