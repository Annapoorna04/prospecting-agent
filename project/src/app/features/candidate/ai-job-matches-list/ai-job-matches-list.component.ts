import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import moment from 'moment';
import { CandidateService } from '../candidate.service';
import { JobSearcher } from '../candidate';
import { Store } from '@ngrx/store';
import { IAppState } from '../../../core/store/core.state';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { FormBuilder, FormGroup } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs';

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
    private store: Store<IAppState>,
    private fb: FormBuilder
  ) {}

  ngOnInit(): void {
    this.buildFilterForm();
    this.loadMasterData();
    this.loadUserPreferences();
    this.loadJobMatches();
    this.setupFilterListeners();
    this.setupSearchListener();
  }

  setupSearchListener(): void {
    // Listen for search events from header
    this.searchEventListener = (event: any) => {
      const searchValue = event.detail?.searchValue;
      if (searchValue) {
        this.filterForm.patchValue({ searchParam: searchValue });
        this.applyClientSideFiltering();
      }
    };
    window.addEventListener('jobSearch', this.searchEventListener);
  }

  ngOnDestroy(): void {
    // Clean up event listener
    if (this.searchEventListener) {
      window.removeEventListener('jobSearch', this.searchEventListener);
    }
  }

  buildFilterForm(): void {
    this.filterForm = this.fb.group({
      cityID: [[]],              // Location filter
      minSalary: [this.MIN_SALARY],
      maxSalary: [null],
      jobPostedTime: ['month'],  // When job was posted
      sortBy: ['matchPercentage'], // Sort option
      sortOrder: ['desc'],
      pageOffSet: [1],
      pageSize: [this.pageSize],
      searchParam: ['']
    });
  }

  setupFilterListeners(): void {
    // Listen to filter changes and reset to page 1
    // Note: We don't use automatic listeners for all fields because array comparisons 
    // with distinctUntilChanged don't work well. Instead, we call applyClientSideFiltering() 
    // manually after filter changes (like location toggles)
    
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
          
          // If we already have jobs loaded, just re-apply filtering
          if (this.jobMatches.length > 0) {
            this.applyClientSideFiltering();
          } else {
            this.loadJobMatches();
          }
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
    
    // Note: The API doesn't filter by location on server side, so we need to fetch ALL results
    // We'll make multiple API calls to get all pages, then do client-side filtering
    this.fetchAllPages();
  }

  async fetchAllPages(): Promise<void> {
    const formValues = this.filterForm.value;
    
    // First call to get total pages
    const initialPayload: JobSearcher = {
      jobTitle: null,
      cityID: [],
      countryID: 0,
      minSalary: formValues.minSalary || 0,
      maxSalary: formValues.maxSalary || null,
      maxExp: null,
      minExp: 0,
      modeOfWork: [],
      jobTypeID: [],
      pageOffSet: 1,
      sortByNew: false,
      companyCode: null,
      userID: this.candidateService.getUserID(),
      searchParam: formValues.searchParam || ''
    };
    
    console.log('🚀 Fetching first page for instant display...');

    this.candidateService.searchjobswithparam(initialPayload).subscribe({
      next: async (response) => {
        if (response.success && response.data) {
          const totalPages = response.data.totalPages || 1;
          const totalRecords = response.data.totalRecords || 0;
          
          console.log('📊 API returned totalPages:', totalPages);
          console.log('📊 API returned totalRecords:', totalRecords);
          
          // Store first page jobs
          this.jobMatches = [...response.data.searchJobDataList];
          
          console.log('✅ Page 1 loaded instantly with', response.data.searchJobDataList.length, 'jobs');
          
          // Show first page immediately for better UX
          this.applyClientSideFiltering();
          this.loading = false; // Hide main loading spinner
          
          // Fetch remaining pages in background for progressive loading
          if (totalPages > 1) {
            this.isLoadingMore = true;
            this.loadingProgress = Math.round((1 / totalPages) * 100);
            
            console.log(`🔄 Loading remaining ${totalPages - 1} pages in background...`);
            
            // Batch requests in groups to avoid overwhelming the server
            const batchSize = 20; // Increased batch size for faster loading
            
            for (let startPage = 2; startPage <= totalPages; startPage += batchSize) {
              const endPage = Math.min(startPage + batchSize - 1, totalPages);
              
              const batchPromises: Promise<any>[] = [];
              for (let page = startPage; page <= endPage; page++) {
                const pagePayload: JobSearcher = {
                  ...initialPayload,
                  pageOffSet: page
                };
                
                batchPromises.push(
                  this.candidateService.searchjobswithparam(pagePayload).toPromise()
                );
              }
              
              try {
                const batchResults = await Promise.all(batchPromises);
                
                batchResults.forEach((result: any) => {
                  if (result?.success && result?.data?.searchJobDataList) {
                    this.jobMatches.push(...result.data.searchJobDataList);
                  }
                });
                
                // Update progress
                this.loadingProgress = Math.round((this.jobMatches.length / totalRecords) * 100);
                
                // Progressively update the UI as more data loads
                this.applyClientSideFiltering();
                
                console.log(`📦 Loaded ${this.jobMatches.length}/${totalRecords} jobs (${this.loadingProgress}%)`);
                
              } catch (error) {
                console.error('❌ Error fetching batch:', error);
              }
            }
            
            this.isLoadingMore = false;
            console.log('🎉 All data loaded! Total jobs:', this.jobMatches.length);
          }
        } else {
          this.loading = false;
        }
      },
      error: (error) => {
        console.error('Error loading job matches:', error);
        this.loading = false;
      }
    });
  }

  applyClientSideFiltering(): void {
    const formValues = this.filterForm.value;
    let filtered = [...this.jobMatches];
    
    // Apply location filter (client-side)
    if (formValues.cityID && formValues.cityID.length > 0) {
      const selectedCityNames = formValues.cityID.map((cityId: number) => {
        const city = this.cities.find(c => c.cityID === cityId);
        return city?.cityName?.toLowerCase();
      }).filter((name: string | undefined) => name);
      
      console.log('Filtering by city names:', selectedCityNames);
      
      filtered = filtered.filter(job => {
        if (!job.location || job.location.length === 0) {
          return false;
        }
        
        // Check if any job location matches any selected city name
        const jobLocationNames = job.location.map((loc: string) => loc.toLowerCase());
        const matches = jobLocationNames.some((jobLocation: string) => 
          selectedCityNames.some((selectedCity: string) => 
            selectedCity && (jobLocation.includes(selectedCity) || selectedCity.includes(jobLocation))
          )
        );
        
        return matches;
      });
      
      console.log('Jobs after location filtering:', filtered.length);
    }
    
    // Apply job posted time filter (client-side)
    if (formValues.jobPostedTime) {
      const postedTimeFilter = formValues.jobPostedTime;
      const currentDate = new Date();
      
      console.log('Filtering by job posted time:', postedTimeFilter);
      
      filtered = filtered.filter(job => {
        if (!job.postedDate) {
          return true; // Include jobs without posted date
        }
        
        const jobPostedDate = new Date(job.postedDate);
        const daysDifference = Math.floor((currentDate.getTime() - jobPostedDate.getTime()) / (1000 * 60 * 60 * 24));
        
        switch(postedTimeFilter) {
          case 'week':
            return daysDifference <= 7;
          case '15days':
            return daysDifference <= 15;
          case 'month':
            return daysDifference <= 30;
          case '3months':
            return daysDifference <= 90;
          case '6months':
            return daysDifference <= 180;
          default:
            return true; // Include all if no valid filter
        }
      });
      
      console.log('Jobs after job posted time filtering:', filtered.length);
    }
    
    // Apply salary filter (client-side)
    const minSalary = formValues.minSalary || this.MIN_SALARY;
    const maxSalary = formValues.maxSalary;
    
    if (minSalary > this.MIN_SALARY || maxSalary) {
      console.log('Filtering by salary range:', minSalary, 'to', maxSalary || 'max');
      
      filtered = filtered.filter(job => {
        const jobSalary = job.compensation || 0;
        
        const meetsMin = jobSalary >= minSalary;
        const meetsMax = !maxSalary || jobSalary <= maxSalary;
        
        return meetsMin && meetsMax;
      });
      
      console.log('Jobs after salary filtering:', filtered.length);
    }
    
    // Enrich the filtered data
    let enrichedJobs = filtered.map((job: any) => this.enrichJobData(job));
    
    // Apply client-side sorting
    const sortBy = formValues.sortBy || 'matchPercentage';
    const sortOrder = formValues.sortOrder || 'desc';
    
    console.log('Sorting by:', sortBy, sortOrder);
    
    enrichedJobs = enrichedJobs.sort((a, b) => {
      let compareValue = 0;
      
      switch(sortBy) {
        case 'matchPercentage':
          compareValue = (a.matchPercentage || 0) - (b.matchPercentage || 0);
          break;
        case 'postedDate':
          const dateA = new Date(a.postedDate || 0).getTime();
          const dateB = new Date(b.postedDate || 0).getTime();
          compareValue = dateA - dateB;
          break;
        case 'salary':
          compareValue = (a.compensation || 0) - (b.compensation || 0);
          break;
        default:
          compareValue = 0;
      }
      
      // Apply sort order (desc = descending, asc = ascending)
      return sortOrder === 'desc' ? -compareValue : compareValue;
    });
    
    console.log('Jobs after sorting:', enrichedJobs.length);
    
    // Calculate pagination
    const currentPage = formValues.pageOffSet || 1;
    this.totalJobs = enrichedJobs.length;
    this.totalPages = Math.max(1, Math.ceil(this.totalJobs / this.pageSize)); // Ensure at least 1 page
    
    // Apply client-side pagination
    const startIndex = (currentPage - 1) * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    this.filteredJobMatches = enrichedJobs.slice(startIndex, endIndex);
    
    console.log('Total filtered jobs:', this.totalJobs);
    console.log('Total pages:', this.totalPages);
    console.log('Current page:', currentPage);
    console.log('Showing jobs:', startIndex, 'to', endIndex);
  }

  enrichJobData(job: any): any {
    const baseMatchPercentage = job.matchPercentage || 0;
    
    // Calculate individual match percentages for hover overlay
    const workExperienceMatch = Math.min(100, this.calculateWorkExperienceMatch(job));
    const skillsMatch = Math.min(100, this.calculateSkillsMatch(job));
    const locationMatch = Math.min(100, this.calculateLocationMatch(job));
    const educationMatch = Math.min(100, this.calculateEducationMatch(job));
    
    return {
      ...job,
      formattedPostedDate: moment(job.postedDate).fromNow(),
      formattedSalary: this.formatSalary(job.compensation, job.payScalePeriod),
      locationString: job.location && job.location.length > 0 
        ? job.location.join(', ') 
        : 'Location not specified',
      modeOfWorkLabel: this.getModeOfWorkLabel(job.modeOfWork),
      skills: job.jobSkills || [],
      skillsPreview: job.jobSkills ? job.jobSkills.slice(0, 3) : [],
      hasMoreSkills: job.jobSkills && job.jobSkills.length > 3,
      moreSkillsCount: job.jobSkills ? job.jobSkills.length - 3 : 0,
      matchPercentage: baseMatchPercentage,
      // Individual match breakdown for hover overlay
      workExperienceMatch: workExperienceMatch,
      skillsMatch: skillsMatch,
      locationMatch: locationMatch,
      educationMatch: educationMatch,
      isSaved: job.isSaved || false,
      isApplied: job.isApplied || false,
      companyLogoUrl: this.getCompanyLogoUrl(job.companyName),
      jobTypeLabel: job.jobType,
      rounds: job.rounds,
      currentRound: job.currentRound,
      jobPostCode: job.jobPostCode,
      isVerifiedCandidate: job.isVerifiedCandidate,
      matchedSkills: job.matchedSkills || [],
      userSkills: job.userSkills || [],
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
    
    // Apply client-side sorting instantly (no API call needed)
    this.applyClientSideFiltering();
  }

  formatSalary(compensation: number, payScalePeriod: number): string {
    if (!compensation) return 'Salary not specified';
    
    const formattedAmount = `$${compensation.toLocaleString()}`;
    const periodMap: { [key: number]: string } = {
      1: 'per hour',
      2: 'per day',
      3: 'per month',
      4: 'per year'
    };
    
    const period = periodMap[payScalePeriod] || '';
    return period ? `${formattedAmount} ${period}` : formattedAmount;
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
    if (!companyName) return '?';
    const words = companyName.trim().split(/\s+/);
    if (words.length === 1) {
      return companyName.substring(0, 2).toUpperCase();
    } else {
      return (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
    }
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
    event.target.src = this.getCompanyInitialsAvatar(job.companyName);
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
    if (!job.isApplied) {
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
          job.isApplied = true;
          job.jobAppliedID = response.jobAppliedID;
        },
        error: (error) => {
          console.error('Error applying to job:', error);
        }
      });
    }
  }

  goBack(): void {
    this.router.navigate(['/jobseeker/candidate-dashboard']);
  }

  // Tab functionality methods
  switchTab(tab: string): void {
    this.activeTab = tab;
    this.loading = true;
    this.filterForm.get('pageOffSet')?.setValue(1, { emitEvent: false }); // Reset to first page when switching tabs
    
    switch(tab) {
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
    this.candidateService.getAppliedJobs(this.candidateService.getUserID()).subscribe({
      next: (response) => {
        if (response.success && response.data.searchJobDataList) {
          this.appliedJobs = response.data.searchJobDataList.map((job: any) => 
            this.enrichJobData(job)
          );
          this.filteredJobMatches = [...this.appliedJobs];
          this.totalJobs = response.data.totalRecords || 0;
        }
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading applied jobs:', error);
        this.loading = false;
      }
    });
  }

  loadSavedJobs(): void {
    this.candidateService.getSavedJobs(this.candidateService.getUserID(), 0).subscribe({
      next: (response) => {
        if (response.success && response.data.searchJobDataList) {
          this.savedJobs = response.data.searchJobDataList.map((job: any) => 
            this.enrichJobData(job)
          );
          this.filteredJobMatches = [...this.savedJobs];
          this.totalJobs = response.data.totalRecords || 0;
        }
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading saved jobs:', error);
        this.loading = false;
      }
    });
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
    
    // Re-apply client-side filtering and pagination
    this.applyClientSideFiltering();
  }

  removeLocation(locationId: number): void {
    const currentLocations = this.filterForm.get('cityID')?.value || [];
    const updatedLocations = currentLocations.filter((id: number) => id !== locationId);
    this.filterForm.patchValue({ cityID: updatedLocations });
    this.filterForm.get('pageOffSet')?.setValue(1, { emitEvent: false });
    
    // Re-apply client-side filtering and pagination
    this.applyClientSideFiltering();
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
    
    // Update form values which will trigger the listener
    this.filterForm.patchValue({
      minSalary: minSalary || this.MIN_SALARY,
      maxSalary: maxSalary || null
    });
  }

  onPostedTimeChange(): void {
    this.filterForm.get('pageOffSet')?.setValue(1, { emitEvent: false });
    
    // If we already have jobs loaded, just re-apply filtering
    if (this.jobMatches.length > 0) {
      this.applyClientSideFiltering();
    } else {
      this.loadJobMatches();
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
      jobPostedTime: 'month',
      sortBy: 'matchPercentage',
      sortOrder: 'desc',
      pageOffSet: 1,
      searchParam: ''
    });
    
    // If we already have jobs loaded, just re-apply filtering
    if (this.jobMatches.length > 0) {
      this.applyClientSideFiltering();
    } else {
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
    const jobSkills = job.jobSkills || [];
    const matchedSkills = job.matchedSkills || [];
    
    if (jobSkills.length === 0) return 0;
    
    const matchRatio = matchedSkills.length / jobSkills.length;
    return Math.round(matchRatio * 100);
  }

  calculateLocationMatch(job: any): number {
    // Calculate based on location preference
    const selectedLocations = this.getSelectedLocations();
    
    if (!job.location || job.location.length === 0 || selectedLocations.length === 0) {
      return 0;
    }

    // Check if any job location matches selected preferences
    for (const jobLocationName of job.location) {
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
      
      // Re-apply client-side pagination (no need to call API again)
      this.applyClientSideFiltering();
      
      // Scroll to top of the job list
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  }
  
  getCurrentPage(): number {
    return this.filterForm.get('pageOffSet')?.value || 1;
  }
}

