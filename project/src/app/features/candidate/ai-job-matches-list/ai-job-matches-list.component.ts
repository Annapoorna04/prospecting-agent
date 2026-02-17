

import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import moment from 'moment';
import { CandidateService } from '../candidate.service';
import { JobSearcher } from '../candidate';
import { Store } from '@ngrx/store';
import { IAppState } from '../../../core/store/core.state';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { FormBuilder, FormGroup } from '@angular/forms';
import { debounceTime, distinctUntilChanged, Subscription } from 'rxjs';
import { CurrencyCode } from '../../company/job-post/enums/job-masters-enum';

interface LocationOption {
  cityID: number;
  cityName: string;
  latitude?: number;
  longitude?: number;
  stateID?: number;
  countryID?: number;
}

@Component({
  selector: 'hb-ai-job-matches-list',
  templateUrl: './ai-job-matches-list.component.html',
  styleUrls: ['./ai-job-matches-list.component.scss']
})
export class AiJobMatchesListComponent implements OnInit, OnDestroy {
  // Constants
  readonly MIN_SALARY = 0;
  readonly MAX_SALARY = 100000;

  jobMatches: any[] = [];
  filteredJobMatches: any[] = [];
  loading = true;
  isLoadingMore = false;
  loadingProgress = 0; // Percentage of data loaded

  // Event listener reference for cleanup
  private searchEventListener: any;
  private routeParamsSubscription?: Subscription;

  // Filter options
  preferredLocations: LocationOption[] = [];
  milesRadius: number = 50; // Default 50 miles
  milesOptions: number[] = [0, 25, 50, 75, 100, 125, 150, 175, 200];

  // Master data
  cities: any[] = [];
  masterData: any;

  // Pagination
  totalJobs: number = 0;
  totalPages: number = 0;
  pageSize: number = 10;

  // Additional filter properties
  locationSearchQuery: string = '';
  filteredCities: any[] = [];

  // Tab functionality
  activeTab: string = 'ai-matches'; // 'ai-matches', 'applied', 'saved'
  appliedJobs: any[] = [];
  savedJobs: any[] = [];
  applyingJobIds: Set<number> = new Set(); // Track which jobs are currently being applied to
  // Title management
  pageTitle: string = 'Job Matches'; // Dynamic title based on how page was accessed
  // Server totals for applied tab
  private appliedServerTotalPages: number = 1;
  private appliedServerTotalRecords: number = 0;
  // Applied tab filters/options
  appliedCompanyOptions: string[] = [];
  selectedCompanies: string[] = [];
  roundFilter: any = null;
  appliedRoundOptions = [
    { value: null, label: 'All' },
    { value: 1, label: 'Round 1' },
    { value: 2, label: 'Round 2' },
    { value: 3, label: 'Round 3' },
    { value: 4, label: 'Round 4' },
    { value: 5, label: 'Round 5' }
  ];
  // Sort options for header controls (Best match removed for Applied tab)
  sortOptions = [
    { value: 'date-desc', label: 'Descending by date' },
    { value: 'date-asc', label: 'Ascending by date' }
  ];

  // Custom dropdown properties
  isJobPostedDropdownOpen: boolean = false;
  jobPostedOptions = [
    { value: 'month', label: 'This month' },
    { value: 'week', label: 'Last Week' },
    { value: '15days', label: 'Last 15 days' },
    { value: 'month', label: 'Last Month' },
    { value: '3months', label: 'Last 3 months' },
    { value: '6months', label: 'Last 6 months' }
  ];

  // Filter Form
  filterForm!: FormGroup;

  constructor(
    private candidateService: CandidateService,
    private router: Router,
    private route: ActivatedRoute,
    private store: Store<IAppState>,
    private fb: FormBuilder
  ) { }

  ngOnInit(): void {
    // Check for tab query parameter
    const tab = this.route.snapshot.queryParams['tab'];
    if (tab && ['ai-matches', 'applied', 'saved'].includes(tab)) {
      this.activeTab = tab;
    }

    // Check if page was accessed via search from header navbar
    const fromSearch = this.route.snapshot.queryParams['fromSearch'];
    if (fromSearch === 'true') {
      this.pageTitle = 'Job Search';
    } else {
      this.pageTitle = 'Job Matches';
    }

    this.buildFilterForm();
    this.loadMasterData();
    this.loadUserPreferences();

    // Subscribe to route query params to update title dynamically
    this.routeParamsSubscription = this.route.queryParams.subscribe(params => {
      const fromSearch = params['fromSearch'];
      if (fromSearch === 'true') {
        this.pageTitle = 'Job Search';
      } else {
        this.pageTitle = 'Job Matches';
      }
    });

    // Load data based on active tab
    if (this.activeTab === 'applied') {
      this.loadAppliedJobs();
    } else if (this.activeTab === 'saved') {
      this.loadSavedJobs();
    } else {
      this.loadJobMatches();
    }

    this.setupFilterListeners();
    this.setupSearchListener();
  }

  setupSearchListener(): void {
    // Listen for search events from header
    if (typeof window === 'undefined') {
      return; // Skip in SSR
    }

    this.searchEventListener = (event: any) => {
      const searchValue = event.detail?.searchValue;
      if (searchValue !== undefined) {
        // Update query params to maintain the fromSearch flag
        // The subscription will automatically update the title
        this.router.navigate([], {
          queryParams: { fromSearch: 'true' },
          queryParamsHandling: 'merge'
        });
        this.filterForm.patchValue({ searchParam: searchValue, pageOffSet: 1 });
        this.loadJobMatches();
      }
    };
    window.addEventListener('jobSearch', this.searchEventListener);
  }

  ngOnDestroy(): void {
    // Clean up event listener
    if (this.searchEventListener && typeof window !== 'undefined') {
      window.removeEventListener('jobSearch', this.searchEventListener);
    }
    // Clean up route params subscription
    if (this.routeParamsSubscription) {
      this.routeParamsSubscription.unsubscribe();
    }
  }

  buildFilterForm(): void {
    this.filterForm = this.fb.group({
      cityID: [[]],              // Location filter
      minSalary: [this.MIN_SALARY],
      maxSalary: [null],
      jobPostedTime: ['6months'],
      sortBy: ['matchPercentage'], // default for better job match UX consistency
      sortOrder: ['desc'],
      pageOffSet: [1],
      pageSize: [this.pageSize],
      searchParam: ['']
    });
  }

  setupFilterListeners(): void {
    // Listen to filter changes and reset to page 1
    // Only set up listeners for simple value fields that benefit from debouncing
    const debouncedFields = ['minSalary', 'maxSalary'];

    debouncedFields.forEach(fieldName => {
      this.filterForm.get(fieldName)?.valueChanges
        .pipe(
          debounceTime(500),
          distinctUntilChanged()
        )
        .subscribe(() => {
          this.filterForm.get('pageOffSet')?.setValue(1, { emitEvent: false });
          this.loadJobMatches();
        });
    });
  }

  loadMasterData(): void {
    this.store.select(selectMasterData).subscribe(masterData => {
      if (masterData) {
        this.masterData = masterData;
        this.cities = masterData.cities || [];
        this.filteredCities = []; // Don't show cities by default
      }
    });
  }

  loadUserPreferences(): void {
    // Load user's preferred locations from their profile
    this.candidateService.getCandidateData().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          const userProfile = response.data;

          // Get preferred locations from user job preferences
          if (userProfile.userLocationPreferences && userProfile.userLocationPreferences.length > 0) {
            this.preferredLocations = userProfile.userLocationPreferences.map((loc: any) => {
              const city = this.cities.find(c => c.cityID === loc.cityID);
              return {
                cityID: loc.cityID,
                cityName: city?.cityName || 'Unknown',
                latitude: city?.latitude,
                longitude: city?.longitude,
                stateID: city?.stateID,
                countryID: city?.countryID
              };
            });

            // Don't pre-select locations - let user choose if they want to filter
            // this.selectedLocations = this.preferredLocations.map(loc => loc.cityID);
          }
        }
      },
      error: (error) => {
        console.error('Error loading user preferences:', error);
      }
    });
  }

  loadJobMatches(): void {
    this.loading = true;
    const formValues = this.filterForm.value;

    const payload: JobSearcher = {
      jobTitle: null,
      cityID: formValues.cityID || [],
      countryID: 0,
      minSalary: formValues.minSalary || 0,
      maxSalary: formValues.maxSalary || null,
      minExp: 0,
      maxExp: null,
      modeOfWork: [],
      jobTypeID: [],
      pageOffSet: formValues.pageOffSet || 1,
      sortByNew: false, // Deprecated, kept for compatibility
      companyCode: null,
      userID: this.candidateService.getUserID(),
      searchParam: formValues.searchParam || '',
      jobPostedTime: formValues.jobPostedTime || '6months',
      sortBy: formValues.sortBy || 'postedDate',
      sortOrder: formValues.sortOrder || 'desc'
    };

    const isBestMatch = (payload.sortBy || '').toLowerCase() === 'matchpercentage';
    const api$ = isBestMatch
      ? this.candidateService.searchBestMatchWithCache(payload)
      : this.candidateService.searchPostedJWithParamForJobMatches(payload);

    api$.subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.filteredJobMatches = (response.data.searchJobDataList || []).map((job: any) => this.enrichJobData(job));
          this.totalJobs = response.data.totalRecords || 0;
          this.totalPages = response.data.totalPages || 1;
        }
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading job matches:', error);
        this.loading = false;
      }
    });
  }

  enrichJobData(job: any): any {
    const baseMatchPercentage = job.matchPercentage || 0;

    // Handle both jobSkills (new API) and jobPostSkills (Saved API)
    const skills = job.jobSkills || job.jobPostSkills || [];

    // Calculate individual match percentages for hover overlay
    const workExperienceMatch = Math.min(100, this.calculateWorkExperienceMatch(job));
    const skillsMatch = Math.min(100, this.calculateSkillsMatch(job));
    const locationMatch = Math.min(100, this.calculateLocationMatch(job));
    const educationMatch = Math.min(100, this.calculateEducationMatch(job));

    return {
      ...job,
      formattedPostedDate: job.postedDate ? moment(job.postedDate).fromNow() : 'Unknown',
      formattedSalary: this.formatSalary(job.minPay, job.maxPay, job.payScalePeriod, job.currency),
      locationString: (job.location || job.jobPostLocations || []).length > 0
        ? (job.location || job.jobPostLocations).join(', ')
        : 'Location not specified',
      modeOfWorkLabel: this.getModeOfWorkLabel(job.modeOfWork),
      skills: skills,
      skillsPreview: skills.slice(0, 3),
      hasMoreSkills: skills.length > 3,
      moreSkillsCount: skills.length - 3,
      matchPercentage: Math.round(baseMatchPercentage),
      // Individual match breakdown for hover overlay
      workExperienceMatch: workExperienceMatch,
      skillsMatch: skillsMatch,
      locationMatch: locationMatch,
      educationMatch: educationMatch,
      isSaved: job.isSaved || false,
      isApplied: job.isApplied || this.candidateService.isJobLocallyApplied(job.jobPostID),
      companyLogoUrl: this.getCompanyLogoUrl(job.companyName),
      jobTypeLabel: job.jobType,
      rounds: job.rounds,
      // Same as Application Tracker: normalize null/undefined to 0, keep 1/2/3 from same API (searchPostedJWithParamAppliedJobsOnly)
      currentRound: job.currentRound ?? (job as any).CurrentRound ?? 0,
      jobPostCode: job.jobPostCode || '',
      isVerifiedCandidate: job.isVerifiedCandidate || false,
      matchedSkills: job.matchedSkills || [],
      userSkills: job.userSkills || [],
      userSavedJobPostID: job.userSavedJobPostID,
      matchReasons: this.getMatchReasons(job)
    };
  }

  onSortChange(sortBy: string): void {
    const currentSortBy = this.filterForm.get('sortBy')?.value;
    const currentSortOrder = this.filterForm.get('sortOrder')?.value;

    console.log('Sort clicked:', sortBy, 'Current:', currentSortBy, currentSortOrder);

    if (currentSortBy === sortBy) {
      // Toggle sort order
      const newOrder = currentSortOrder === 'desc' ? 'asc' : 'desc';
      console.log('Toggling sort order to:', newOrder);
      this.filterForm.patchValue({
        sortOrder: newOrder
      });
    } else {
      // New sort field, default to desc
      console.log('Changing sort field to:', sortBy);
      this.filterForm.patchValue({
        sortBy: sortBy,
        sortOrder: 'desc'
      });
    }

    this.filterForm.get('pageOffSet')?.setValue(1, { emitEvent: false });
    if (this.activeTab === 'saved') {
      this.applySavedJobsFilters();
    } else if (this.activeTab === 'ai-matches') {
      this.loadJobMatches();
    }
  }

  getCurrencySymbol(currency?: string): string {
    if (!currency) {
      return '$'; // Default to USD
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
        return 'AED '; // AED typically uses the code
      default:
        return '$'; // Default to USD
    }
  }

  formatSalary(minPay: number, maxPay: number, payScalePeriod: number, currency?: string): string {
    if (!minPay && !maxPay) return 'Salary not specified';

    // Get the currency symbol
    const currencySymbol = this.getCurrencySymbol(currency);

    // Map payScalePeriod to readable format
    // 1 = Hourly, 2 = Daily, 3 = Monthly, 4 = Yearly
    const periodMap: { [key: number]: string } = {
      1: 'per hour',
      2: 'per day',
      3: 'per month',
      4: 'per year'
    };

    const period = periodMap[payScalePeriod] || '';

    if (minPay && maxPay && minPay !== maxPay) {
      const formattedMin = `${currencySymbol}${minPay.toLocaleString()}`;
      const formattedMax = `${currencySymbol}${maxPay.toLocaleString()}`;
      return period ? `${formattedMin}-${formattedMax} ${period}` : `${formattedMin}-${formattedMax}`;
    } else {
      const amount = minPay || maxPay;
      const formattedAmount = `${currencySymbol}${amount.toLocaleString()}`;
      return period ? `${formattedAmount} ${period}` : formattedAmount;
    }
  }

  getModeOfWorkLabel(modeOfWork: number): string {
    const modeMap: { [key: number]: string } = {
      1: 'On-site',
      2: 'Remote',
      3: 'Hybrid'
    };
    return modeMap[modeOfWork] || 'Mode not specified';
  }

  getCompanyLogoUrl(companyName: string): string {
    return 'assets/images/dummy-company-logo.png';
  }

  getCompanyInitials(companyName: string): string {
    if (!companyName || companyName.trim() === '') return '';

    // Clean the company name by trimming and removing extra spaces
    const cleanName = companyName.trim().replace(/\s+/g, ' ');
    const words = cleanName.split(' ').filter(word => word.length > 0);

    if (words.length >= 2) {
      // Take first letter of first two words
      const firstInitial = words[0][0] || '';
      const secondInitial = words[1][0] || '';
      return (firstInitial + secondInitial).toUpperCase();
    } else if (words.length === 1 && words[0].length >= 2) {
      // Take first two letters of single word
      return words[0].substring(0, 2).toUpperCase();
    } else if (words.length === 1 && words[0].length === 1) {
      // Single character - duplicate it
      return (words[0] + words[0]).toUpperCase();
    }

    // Fallback - return empty string to show grey background
    return '';
  }

  getCompanyInitialsAvatar(companyName: string): string {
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

  getColorFromString(str: string): string {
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
    // Hide the image and let the initials display
    event.target.style.display = 'none';
  }

  getMatchReasons(job: any): string[] {
    const reasons: string[] = [];

    if (job.matchedSkills && job.matchedSkills.length > 0) {
      reasons.push('Skills');
    }

    if (job.jobSkills && job.jobSkills.length > 0 && !reasons.includes('Skills')) {
      reasons.push('Skills');
    }

    if (job.rounds) {
      reasons.push('Experience');
    }

    if (reasons.length === 0) {
      return ['Experience', 'Skills', 'Location', 'Education'];
    }

    if (reasons.length > 0 && !reasons.includes('Education')) {
      reasons.push('Education');
    }

    return reasons;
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
        },
        error: (error) => {
          console.error('Error saving job:', error);
        }
      });
    } else {
      if (job.userSavedJobPostID) {
        this.candidateService.deleteSavedJob(job.userSavedJobPostID).subscribe({
          next: (response) => {
            job.isSaved = false;
            job.userSavedJobPostID = null;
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
        job.jobAppliedID = response?.jobAppliedID;
      },
      error: (error) => {
        this.applyingJobIds.delete(job.jobPostID);
        this.candidateService.markJobAsLocallyApplied(job.jobPostID);
        job.isApplied = true;
        console.error('Error applying to job:', error);
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/jobseeker/candidate-dashboard']);
  }

  // Tab functionality methods
  switchTab(tab: string): void {
    this.activeTab = tab;
    this.loading = true;
    this.filterForm.get('pageOffSet')?.setValue(1, { emitEvent: false }); // Reset to first page when switching tabs

    switch (tab) {
      case 'ai-matches':
        this.loadJobMatches();
        break;
      case 'applied':
        this.loadAppliedJobs();
        break;
      case 'saved':
        this.loadSavedJobs();
        break;
    }
  }

  loadAppliedJobs(): void {
    // Use the same API as application tracker for real round info
    const sortBy = this.filterForm.get('sortBy')?.value || 'postedDate';
    const sortOrder = this.filterForm.get('sortOrder')?.value || 'desc';
    // Map sortBy/sortOrder to API's isAscending boolean
    const isAscending = sortBy === 'postedDate' && sortOrder === 'asc';

    // Same API as Application Tracker (searchPostedJWithParamAppliedJobsOnly) – same payload shape and currentRound logic
    const payload: any = {
      jobTitle: null,
      cityID: [],
      countryID: 0,
      minSalary: 0,
      maxSalary: null,
      maxExp: null,
      minExp: 1,
      modeOfWork: [],
      jobTypeID: [],
      pageOffSet: this.getCurrentPage(),
      sortByNew: isAscending,
      companyCode: null,
      userID: this.candidateService.getUserID(),
      searchParam: this.filterForm.get('searchParam')?.value || ''
    };
    this.candidateService.searchPostedJWithParamAppliedJobsOnly(payload).subscribe({
      next: (response) => {
        if (response?.success && response?.data?.searchJobDataList) {
          this.appliedJobs = response.data.searchJobDataList.map((job: any) => this.enrichJobData(job));
          this.prepareAppliedFilterOptions();
          // These fields may or may not be present; fallback safely
          this.appliedServerTotalRecords = response.data.totalRecords || response.data.totalApplied || this.appliedJobs.length;
          this.appliedServerTotalPages = response.data.totalPages || Math.max(1, Math.ceil(this.appliedServerTotalRecords / this.pageSize));
          this.totalJobs = this.appliedServerTotalRecords;
          this.totalPages = this.appliedServerTotalPages;
          this.applyAppliedFilters();
        }
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading applied jobs:', error);
        this.loading = false;
      }
    });
  }

  // tracker API already returns rounds/currentRound; no secondary enrichment needed

  loadSavedJobs(): void {
    this.loading = true;
    const currentPage = this.getCurrentPage();
    this.candidateService.getSavedJobs(this.candidateService.getUserID(), currentPage, this.pageSize).subscribe({
      next: (response) => {
        if (response.success && response.data.searchJobDataList) {
          this.savedJobs = response.data.searchJobDataList.map((job: any) =>
            this.enrichJobData(job)
          );
          // Store total records for pagination
          this.totalJobs = response.data.totalRecords || 0;
          this.totalPages = response.data.totalPages || 1;
          // Apply filters to saved jobs
          this.applySavedJobsFilters();
        }
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading saved jobs:', error);
        this.loading = false;
      }
    });
  }

  applySavedJobsFilters(): void {
    if (!this.savedJobs || this.savedJobs.length === 0) {
      this.filteredJobMatches = [];
      return;
    }

    const formValues = this.filterForm.value;
    let filtered = [...this.savedJobs];

    // Filter by location (cityID)
    const selectedLocations = formValues.cityID || [];
    if (selectedLocations.length > 0) {
      filtered = filtered.filter(job => {
        const jobLocations = job.location || job.jobPostLocations || [];
        return jobLocations.some((loc: string) => {
          const city = this.cities.find(c =>
            c.cityName.toLowerCase() === loc.toLowerCase()
          );
          return city && selectedLocations.includes(city.cityID);
        });
      });
    }

    // Filter by salary range
    const minSalary = formValues.minSalary || this.MIN_SALARY;
    const maxSalary = formValues.maxSalary;
    if (minSalary > this.MIN_SALARY || maxSalary) {
      filtered = filtered.filter(job => {
        // Use maxPay for comparison if available, otherwise minPay
        const jobSalary = job.maxPay || job.minPay || 0;
        const matchesMin = jobSalary >= minSalary;
        const matchesMax = maxSalary ? jobSalary <= maxSalary : true;
        return matchesMin && matchesMax;
      });
    }

    // Filter by job posted time
    const jobPostedTime = formValues.jobPostedTime || '6months';
    if (jobPostedTime && jobPostedTime !== '6months') {
      const daysToSubtract: { [key: string]: number } = {
        'week': 7,
        '15days': 15,
        'month': 30,
        '3months': 90,
        '6months': 180
      };
      const days = daysToSubtract[jobPostedTime] || 180;
      const cutoffDate = moment().subtract(days, 'days');
      filtered = filtered.filter(job => {
        if (!job.postedDate) return true;
        const postedDate = moment(job.postedDate);
        return postedDate.isAfter(cutoffDate);
      });
    }

    // Apply sorting
    const sortBy = formValues.sortBy || 'postedDate';
    const sortOrder = formValues.sortOrder || 'desc';

    filtered.sort((a, b) => {
      let aValue: any;
      let bValue: any;

      if (sortBy === 'matchPercentage') {
        aValue = a.matchPercentage || 0;
        bValue = b.matchPercentage || 0;
      } else if (sortBy === 'salary') {
        aValue = a.maxPay || a.minPay || 0;
        bValue = b.maxPay || b.minPay || 0;
      } else if (sortBy === 'postedDate') {
        aValue = a.postedDate ? moment(a.postedDate).valueOf() : 0;
        bValue = b.postedDate ? moment(b.postedDate).valueOf() : 0;
      } else {
        return 0;
      }

      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : aValue < bValue ? -1 : 0;
      } else {
        return aValue < bValue ? 1 : aValue > bValue ? -1 : 0;
      }
    });

    // Check if any filters are applied
    const hasFilters = selectedLocations.length > 0 ||
      minSalary > this.MIN_SALARY ||
      maxSalary ||
      (jobPostedTime && jobPostedTime !== '6months');

    // Update filtered results and pagination
    if (hasFilters) {
      // Client-side filtering: reset pagination and apply client-side pagination
      this.totalJobs = filtered.length;
      this.totalPages = Math.ceil(filtered.length / this.pageSize) || 1;
      // Apply pagination
      const pageStart = (this.getCurrentPage() - 1) * this.pageSize;
      const pageEnd = pageStart + this.pageSize;
      this.filteredJobMatches = filtered.slice(pageStart, pageEnd);
    } else {
      // No filters: use server pagination (already paginated)
      this.filteredJobMatches = filtered;
      // Restore original totals if needed
      if (this.savedJobs.length > 0) {
        // Server pagination totals are already set from loadSavedJobs
      }
    }
  }

  // Additional methods for the new UI
  onLocationSearch(event: any): void {
    const query = this.locationSearchQuery.toLowerCase().trim();

    if (query.length === 0) {
      // Don't show any cities when search is empty
      this.filteredCities = [];
    } else {
      // Filter cities based on search query
      this.filteredCities = this.cities
        .filter(city => city.cityName.toLowerCase().includes(query))
        .slice(0, 20); // Limit to 20 results
    }
  }

  toggleLocation(cityID: number, cityName: string): void {
    const currentLocations = this.filterForm.get('cityID')?.value || [];
    const index = currentLocations.indexOf(cityID);

    if (index > -1) {
      // Remove location if already selected
      currentLocations.splice(index, 1);
    } else {
      // Add location if not selected
      currentLocations.push(cityID);
    }

    this.filterForm.patchValue({ cityID: [...currentLocations] }); // Create new array reference
    this.filterForm.get('pageOffSet')?.setValue(1, { emitEvent: false });

    // Re-apply filtering based on active tab
    if (this.activeTab === 'saved') {
      this.applySavedJobsFilters();
    } else if (this.activeTab === 'ai-matches') {
      this.loadJobMatches();
    }
  }

  removeLocation(locationId: number): void {
    const currentLocations = this.filterForm.get('cityID')?.value || [];
    const updatedLocations = currentLocations.filter((id: number) => id !== locationId);
    this.filterForm.patchValue({ cityID: updatedLocations });
    this.filterForm.get('pageOffSet')?.setValue(1, { emitEvent: false });

    // Re-apply filtering based on active tab
    if (this.activeTab === 'saved') {
      this.applySavedJobsFilters();
    } else if (this.activeTab === 'ai-matches') {
      this.loadJobMatches();
    }
  }

  getSelectedLocations(): number[] {
    return this.filterForm.get('cityID')?.value || [];
  }

  getLocationName(locationId: number): string {
    const city = this.cities.find(c => c.cityID === locationId);
    return city?.cityName || 'Unknown';
  }

  onSalaryChange(): void {
    const minSalary = this.filterForm.get('minSalary')?.value;
    const maxSalary = this.filterForm.get('maxSalary')?.value;

    // Update form values
    this.filterForm.patchValue({
      minSalary: minSalary || this.MIN_SALARY,
      maxSalary: maxSalary || null,
      pageOffSet: 1
    });

    // Re-apply filtering based on active tab
    if (this.activeTab === 'saved') {
      this.applySavedJobsFilters();
    } else if (this.activeTab === 'ai-matches') {
      // The debounce listener will handle this for AI matches
      this.filterForm.get('pageOffSet')?.setValue(1, { emitEvent: false });
    }
  }

  onPostedTimeChange(): void {
    this.filterForm.get('pageOffSet')?.setValue(1, { emitEvent: false });

    // Re-apply filtering based on active tab
    if (this.activeTab === 'saved') {
      this.applySavedJobsFilters();
    } else if (this.activeTab === 'ai-matches') {
      this.loadJobMatches();
    }
  }

  // Header controls: search and sort
  onHeaderSearchInput(value: string): void {
    this.filterForm.patchValue({ searchParam: value, pageOffSet: 1 });
    if (this.activeTab === 'applied') {
      this.loadAppliedJobs();
    } else if (this.activeTab === 'ai-matches') {
      this.loadJobMatches();
    } else if (this.activeTab === 'saved') {
      this.loadSavedJobs();
    }
  }

  onSortSelect(option: any): void {
    const raw = option?.value ?? option;
    let sortBy = 'postedDate';
    let sortOrder: 'asc' | 'desc' = 'desc';
    if (raw === 'date-desc') { sortBy = 'postedDate'; sortOrder = 'desc'; }
    if (raw === 'date-asc') { sortBy = 'postedDate'; sortOrder = 'asc'; }
    // match-desc removed for Applied tab - only date sorting available
    this.filterForm.patchValue({ sortBy, sortOrder, pageOffSet: 1 });
    if (this.activeTab === 'applied') {
      this.loadAppliedJobs();
    } else if (this.activeTab === 'ai-matches') {
      this.loadJobMatches();
    } else if (this.activeTab === 'saved') {
      this.loadSavedJobs();
    }
  }

  clearAllFilters(): void {
    this.locationSearchQuery = '';
    this.filteredCities = []; // Don't show cities by default

    // Reset form to initial values
    this.filterForm.patchValue({
      cityID: [],
      minSalary: this.MIN_SALARY,
      maxSalary: null,
      jobPostedTime: '6months',
      sortBy: 'matchPercentage',
      sortOrder: 'desc',
      pageOffSet: 1,
      searchParam: ''
    });

    // Re-apply filtering based on active tab
    if (this.activeTab === 'saved') {
      this.loadSavedJobs();
    } else if (this.activeTab === 'ai-matches') {
      this.loadJobMatches();
    }
  }

  // Individual match calculation methods for hover overlay
  calculateWorkExperienceMatch(job: any): number {
    // Calculate based on user's experience vs job requirements
    // This is a simplified calculation - you can enhance based on actual data
    const userExperience = 5; // This should come from user profile
    const jobMinExp = job.minExp || 0;
    const jobMaxExp = job.maxExp || 10;

    if (userExperience >= jobMinExp && userExperience <= jobMaxExp) {
      return 90; // High match
    } else if (userExperience >= jobMinExp - 1 && userExperience <= jobMaxExp + 1) {
      return 70; // Medium match
    } else {
      return 50; // Low match
    }
  }

  calculateSkillsMatch(job: any): number {
    // Calculate based on matched skills vs total job skills
    const jobSkills = job.jobSkills || job.jobPostSkills || [];
    const matchedSkills = job.matchedSkills || [];

    if (jobSkills.length === 0) return 0;

    const matchRatio = matchedSkills.length / jobSkills.length;
    return Math.round(matchRatio * 100);
  }

  calculateLocationMatch(job: any): number {
    // Calculate based on location preference
    const selectedLocations = this.getSelectedLocations();
    const jobLocations = job.location || job.jobPostLocations || [];

    if (!jobLocations || jobLocations.length === 0 || selectedLocations.length === 0) {
      return 0;
    }

    // Check if any job location matches selected preferences
    for (const jobLocationName of jobLocations) {
      const jobCity = this.cities.find(c =>
        c.cityName.toLowerCase() === jobLocationName.toLowerCase()
      );

      if (jobCity && selectedLocations.includes(jobCity.cityID)) {
        return 100; // Perfect location match
      }
    }

    return 0; // No location match
  }

  calculateEducationMatch(job: any): number {
    // Calculate based on education requirements
    // This is a simplified calculation - you can enhance based on actual data
    const userEducation = 'Bachelor'; // This should come from user profile
    const jobEducation = job.education || 'Bachelor';

    const educationLevels = ['High School', 'Diploma', 'Bachelor', 'Master', 'PhD'];
    const userLevel = educationLevels.indexOf(userEducation);
    const jobLevel = educationLevels.indexOf(jobEducation);

    if (userLevel >= jobLevel) {
      return 80; // User meets or exceeds requirements
    } else {
      return 40; // User below requirements
    }
  }

  // Get circumference for dynamic SVG spinners
  getCircumference(): number {
    const radius = 25; // Circle radius
    return 2 * Math.PI * radius; // ~157.08
  }

  // Custom dropdown methods
  onJobPostedChange(selectedOption: any): void {
    const value = selectedOption?.value || selectedOption;
    this.filterForm.patchValue({ jobPostedTime: value });
    this.onPostedTimeChange();
  }

  // Pagination method
  paginateList(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.filterForm.get('pageOffSet')?.setValue(page, { emitEvent: false });
      // Re-apply client-side pagination depending on the active tab
      if (this.activeTab === 'ai-matches') {
        this.loadJobMatches();
      } else if (this.activeTab === 'applied') {
        this.loadAppliedJobs();
      } else if (this.activeTab === 'saved') {
        this.loadSavedJobs();
      }

      // Scroll to top of the job list
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  }

  getCurrentPage(): number {
    return this.filterForm.get('pageOffSet')?.value || 1;
  }

  // ===== Applied Tab Helpers =====
  prepareAppliedFilterOptions(): void {
    const companies = new Set<string>();
    this.appliedJobs.forEach(job => {
      if (job?.companyName) companies.add(job.companyName);
    });
    this.appliedCompanyOptions = Array.from(companies).sort();
  }

  toggleCompanyFilter(company: string): void {
    const idx = this.selectedCompanies.indexOf(company);
    if (idx > -1) {
      this.selectedCompanies.splice(idx, 1);
    } else {
      this.selectedCompanies.push(company);
    }
    this.filterForm.get('pageOffSet')?.setValue(1, { emitEvent: false });
    this.applyAppliedFilters();
  }

  onRoundFilterChange(selected: any): void {
    this.roundFilter = selected?.value ?? selected ?? null;
    this.filterForm.get('pageOffSet')?.setValue(1, { emitEvent: false });
    this.applyAppliedFilters();
  }

  clearAppliedFilters(): void {
    this.selectedCompanies = [];
    this.roundFilter = null;
    this.filterForm.get('pageOffSet')?.setValue(1, { emitEvent: false });
    this.applyAppliedFilters();
  }

  applyAppliedFilters(): void {
    const hasClientFilters = (this.selectedCompanies.length > 0) || (this.roundFilter !== null && this.roundFilter !== undefined);

    let list = [...this.appliedJobs];
    if (hasClientFilters) {
      if (this.selectedCompanies.length > 0) {
        list = list.filter(j => this.selectedCompanies.includes(j.companyName));
      }
      if (this.roundFilter !== null && this.roundFilter !== undefined) {
        list = list.filter(j => {
          const currentRound = j.currentRound ?? 0;
          return currentRound === this.roundFilter;
        });
      }
      // Client-side filtered within current page only
      this.totalJobs = list.length;
      this.totalPages = 1;
      this.filteredJobMatches = list;
    } else {
      // No client filters; rely on server paging
      this.totalJobs = this.appliedServerTotalRecords || list.length;
      this.totalPages = this.appliedServerTotalPages || 1;
      this.filteredJobMatches = list;
    }
  }

  /** Returns badge text: "Apply" when not applied, "Applied" when round 0, "Round 1/2/3" when in that round. */
  getStatusBadgeText(application: any): string {
    if (!application?.isApplied) return 'Apply';
    const round = application?.currentRound ?? 0;
    if (round === 0) return 'Applied';
    return 'Round ' + round;
  }

  getStatusBadgeClass(status: string): string {
    switch ((status || '').toLowerCase()) {
      case 'applied':
        return 'status-applied';
      case 'shortlisted':
      case 'round 1':
      case 'round 2':
      case 'round 3':
      case 'interview':
        return 'status-in-progress';
      case 'selected':
      case 'final selection':
        return 'status-selected';
      case 'rejected':
        return 'status-rejected';
      default:
        return 'status-applied';
    }
  }

  // ===== Timeline Helpers (same logic as Application Tracker - same API) =====
  getRoundsArray(application: any): string[] {
    const rounds: string[] = ['Applied'];
    const totalRounds = application?.rounds || 3;
    for (let i = 1; i <= totalRounds; i++) {
      rounds.push('Round ' + i);
    }
    if (application?.status === 'SpecialInterviewScheduled' || application?.hasSpecialRound) {
      rounds.push('Special Round');
    }
    return rounds;
  }

  getDotClass(round: string, i: number, application: any): string {
    const current = application?.currentRound ?? 0;
    const status = (application?.status || '').toLowerCase();
    const rounds = this.getRoundsArray(application);
    const isLastRound = i === rounds.length - 1;
    if (i === 0) {
      return current === 0 ? 'dot-current' : 'dot-completed';
    }
    if (round === 'Special Round') {
      return application?.status === 'SpecialInterviewScheduled' ? 'dot-current' : 'dot-upcoming';
    }
    if (isLastRound && round === 'Special Round') {
      if (i < current) return 'dot-completed';
      if (i === current) return (status === 'decisionpending' || status === 'finalreview') ? 'dot-completed' : 'dot-current';
      return 'dot-upcoming';
    }
    if (i === current) return 'dot-current';
    if (i < current) return 'dot-completed';
    return 'dot-upcoming';
  }

  getDotPosition(i: number, total: number): number {
    if (total <= 1) return 0;
    return (i / (total - 1)) * 100;
  }

  getLabelPosition(i: number, total: number): number {
    if (total <= 1) return 0;
    const basePosition = (i / (total - 1)) * 100;
    if (i === 0) return Math.max(1, basePosition);
    return basePosition;
  }

  getLineColorForSegment(segmentIndex: number, application: any): string {
    const currentRound = application?.currentRound ?? 0;
    if (currentRound === 0) {
      if (segmentIndex === 0) return '#52ABD7';
      return '#E9E9E9';
    }
    if (segmentIndex < currentRound) return '#52ABD7';
    return '#E9E9E9';
  }

  getPartialLinePosition(segmentIndex: number, application: any): number {
    const rounds = this.getRoundsArray(application);
    const currentRound = application?.currentRound ?? 0;
    if (currentRound === 0 && segmentIndex === 0) {
      const startPos = this.getDotPosition(0, rounds.length);
      const endPos = this.getDotPosition(1, rounds.length);
      const segmentLength = endPos - startPos;
      return startPos + (segmentLength * 0.05);
    }
    return this.getDotPosition(segmentIndex + 1, rounds.length);
  }

  shouldShowBlueSegment(segmentIndex: number, application: any): boolean {
    const currentRound = application?.currentRound ?? 0;
    return currentRound === 0 && segmentIndex === 0;
  }

  shouldShowGreySegment(segmentIndex: number, application: any): boolean {
    const currentRound = application?.currentRound ?? 0;
    return currentRound === 0 && segmentIndex === 0;
  }
}

