import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import moment from 'moment';
import { CandidateService } from '../candidate.service';
import { JobSearcher } from '../candidate';
import { Store } from '@ngrx/store';
import { IAppState } from '../../../core/store/core.state';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';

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
export class AiJobMatchesListComponent implements OnInit {
  // Constants
  readonly MIN_SALARY = 0;
  readonly MAX_SALARY = 100000;
  
  jobMatches: any[] = [];
  filteredJobMatches: any[] = [];
  loading = true;
  
  // Filter options
  preferredLocations: LocationOption[] = [];
  selectedLocations: number[] = [];
  milesRadius: number = 50; // Default 50 miles
  milesOptions: number[] = [0, 25, 50, 75, 100, 125, 150, 175, 200];
  
  // Master data
  cities: any[] = [];
  masterData: any;
  
  // Pagination
  totalJobs: number = 0;
  
  // Sort options
  sortBy: string = 'matchPercentage'; // 'matchPercentage', 'postedDate', 'salary'
  sortOrder: string = 'desc';

  // Additional filter properties
  locationSearchQuery: string = '';
  minSalary: number | null = this.MIN_SALARY;
  maxSalary: number | null = this.MAX_SALARY;
  selectedPostedTime: string = 'month';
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

  constructor(
    private candidateService: CandidateService,
    private router: Router,
    private store: Store<IAppState>
  ) {}

  ngOnInit(): void {
    this.loadMasterData();
    this.loadUserPreferences();
    this.loadJobMatches();
  }

  loadMasterData(): void {
    this.store.select(selectMasterData).subscribe(masterData => {
      if (masterData) {
        this.masterData = masterData;
        this.cities = masterData.cities || [];
        this.filteredCities = this.cities.slice(0, 20); // Show first 20 cities initially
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
            
            // Pre-select all preferred locations
            this.selectedLocations = this.preferredLocations.map(loc => loc.cityID);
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
    
    const payload: JobSearcher = {
      jobTitle: null,
      cityID: [],
      countryID: 0,
      minSalary: 0,
      maxSalary: null,
      maxExp: null,
      minExp: 0,
      modeOfWork: [],
      jobTypeID: [],
      pageOffSet: 1,
      sortByNew: true,
      companyCode: null,
      userID: this.candidateService.getUserID(),
      searchParam: ''
    };

    this.candidateService.searchPostedJWithParamAppliedJobsOnly(payload).subscribe({
      next: (response) => {
        if (response.success && response.data.searchJobDataList) {
          this.jobMatches = response.data.searchJobDataList.map((job: any) => 
            this.enrichJobData(job)
          );
          
          this.totalJobs = this.jobMatches.length;
          this.applyFilters();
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
    const locationBonus = this.calculateLocationMatchBonus(job);
    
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
      baseMatchPercentage: baseMatchPercentage,
      locationBonus: locationBonus,
      matchPercentage: Math.min(100, baseMatchPercentage + locationBonus),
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
      matchReasons: this.getMatchReasons(job, locationBonus)
    };
  }

  calculateLocationMatchBonus(job: any): number {
    if (!job.location || job.location.length === 0 || this.selectedLocations.length === 0) {
      return 0;
    }

    let maxBonus = 0;

    // Check each job location against selected preferred locations
    for (const jobLocationName of job.location) {
      const jobCity = this.cities.find(c => 
        c.cityName.toLowerCase() === jobLocationName.toLowerCase()
      );

      if (!jobCity) continue;

      for (const preferredCityID of this.selectedLocations) {
        const preferredCity = this.preferredLocations.find(l => l.cityID === preferredCityID);
        
        if (!preferredCity) continue;

        // Exact match gets maximum bonus
        if (jobCity.cityID === preferredCity.cityID) {
          maxBonus = Math.max(maxBonus, 20);
          continue;
        }

        // Calculate distance if coordinates available
        if (jobCity.latitude && jobCity.longitude && 
            preferredCity.latitude && preferredCity.longitude) {
          
          const distance = this.calculateDistance(
            jobCity.latitude,
            jobCity.longitude,
            preferredCity.latitude,
            preferredCity.longitude
          );

          // Award bonus based on proximity within selected radius
          if (distance <= this.milesRadius) {
            const proximityScore = 20 * (1 - distance / this.milesRadius);
            maxBonus = Math.max(maxBonus, proximityScore);
          }
        }
      }
    }

    return Math.round(maxBonus);
  }

  calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    // Haversine formula to calculate distance in miles
    const R = 3959; // Earth's radius in miles
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);
    
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;
    
    return distance;
  }

  toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  applyFilters(): void {
    let filtered = this.jobMatches.map(job => this.enrichJobData(job));
    
    // Apply location filter if locations are selected
    if (this.selectedLocations.length > 0) {
      const selectedCityNames = this.selectedLocations.map(cityId => {
        const city = this.cities.find(c => c.cityID === cityId);
        return city?.cityName?.toLowerCase();
      }).filter(name => name);
      
      filtered = filtered.filter(job => {
        if (!job.location || job.location.length === 0) {
          return false; // Exclude jobs with no location when filter is active
        }
        
        // Check if any job location matches any selected city name
        const jobLocationNames = job.location.map((loc: string) => loc.toLowerCase());
        return jobLocationNames.some((jobLocation: string) => 
          selectedCityNames.some(selectedCity => 
            selectedCity && (jobLocation.includes(selectedCity) || selectedCity.includes(jobLocation))
          )
        );
      });
    }
    
    // Apply salary filter
    if (this.minSalary !== null || this.maxSalary !== null) {
      filtered = filtered.filter(job => {
        const salary = job.compensation || 0;
        const min = this.minSalary || this.MIN_SALARY;
        const max = this.maxSalary || this.MAX_SALARY;
        return salary >= min && salary <= max;
      });
    }
    
    // Sort the filtered results
    this.filteredJobMatches = filtered.sort((a, b) => {
      const modifier = this.sortOrder === 'desc' ? -1 : 1;
      
      switch(this.sortBy) {
        case 'matchPercentage':
          return modifier * (a.matchPercentage - b.matchPercentage);
        case 'postedDate':
          return modifier * (new Date(b.postedDate).getTime() - new Date(a.postedDate).getTime());
        case 'salary':
          return modifier * ((a.compensation || 0) - (b.compensation || 0));
        default:
          return 0;
      }
    });
  }

  onLocationChange(): void {
    this.applyFilters();
  }

  onMilesChange(): void {
    this.applyFilters();
  }

  onSortChange(sortBy: string): void {
    if (this.sortBy === sortBy) {
      this.sortOrder = this.sortOrder === 'desc' ? 'asc' : 'desc';
    } else {
      this.sortBy = sortBy;
      this.sortOrder = 'desc';
    }
    this.applyFilters();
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

  getMatchReasons(job: any, locationBonus: number): string[] {
    const reasons: string[] = [];
    
    if (locationBonus > 0) {
      reasons.push('Location');
    }
    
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
      // Show first 20 cities when search is empty
      this.filteredCities = this.cities.slice(0, 20);
    } else {
      // Filter cities based on search query
      this.filteredCities = this.cities
        .filter(city => city.cityName.toLowerCase().includes(query))
        .slice(0, 20); // Limit to 20 results
    }
  }

  toggleLocation(cityID: number, cityName: string): void {
    const index = this.selectedLocations.indexOf(cityID);
    
    if (index > -1) {
      // Remove location if already selected
      this.selectedLocations.splice(index, 1);
    } else {
      // Add location if not selected
      this.selectedLocations.push(cityID);
    }
    
    this.onLocationChange();
  }

  removeLocation(locationId: number): void {
    this.selectedLocations = this.selectedLocations.filter(id => id !== locationId);
    this.onLocationChange();
  }

  getLocationName(locationId: number): string {
    const city = this.cities.find(c => c.cityID === locationId);
    return city?.cityName || 'Unknown';
  }

  onSalaryChange(): void {
    this.applyFilters();
  }

  onPostedTimeChange(): void {
    this.applyFilters();
  }

  clearAllFilters(): void {
    this.selectedLocations = [];
    this.milesRadius = 50;
    this.minSalary = this.MIN_SALARY;
    this.maxSalary = this.MAX_SALARY;
    this.selectedPostedTime = 'all';
    this.sortBy = 'matchPercentage';
    this.sortOrder = 'desc';
    this.locationSearchQuery = '';
    this.filteredCities = this.cities.slice(0, 20); // Reset to first 20 cities
    this.applyFilters();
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
    if (!job.location || job.location.length === 0 || this.selectedLocations.length === 0) {
      return 0;
    }

    // Check if any job location matches selected preferences
    for (const jobLocationName of job.location) {
      const jobCity = this.cities.find(c => 
        c.cityName.toLowerCase() === jobLocationName.toLowerCase()
      );

      if (jobCity && this.selectedLocations.includes(jobCity.cityID)) {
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
  toggleJobPostedDropdown(): void {
    this.isJobPostedDropdownOpen = !this.isJobPostedDropdownOpen;
  }

  selectJobPostedOption(value: string, event: Event): void {
    event.stopPropagation();
    this.selectedPostedTime = value;
    this.isJobPostedDropdownOpen = false;
    this.onPostedTimeChange();
  }

  getSelectedJobPostedText(): string {
    const option = this.jobPostedOptions.find(opt => opt.value === this.selectedPostedTime);
    return option ? option.label : 'This month';
  }
}

