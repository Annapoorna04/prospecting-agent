import { Component, Input, OnInit } from '@angular/core';
import { CandidateService } from '../../../candidate.service';
import { JobSearcher, SearchJobResponse } from '../../../candidate';
import { Router } from '@angular/router';
import { LoadingSpinnerService } from '../../../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';

interface ApplicationJob {
  jobPostID: number;
  title: string;
  companyName: string;
  status: string;
  appliedDate?: string;
  currentStage: string;
  stages: ApplicationStage[];
  jobPostCode: string;
  compensation?: number;
  location?: string[];
  modeOfWork?: number;
  currentRound?: number;
  totalRounds?: number;
  rounds?: number;
  hasSpecialRound?: boolean;
}

interface ApplicationStage {
  name: string;
  status: 'completed' | 'current' | 'pending';
  isActive: boolean;
}

@Component({
  selector: 'hb-application-tracker-candidate',
  templateUrl: './application-tracker-candidate.component.html',
  styleUrl: './application-tracker-candidate.component.scss'
})
export class ApplicationTrackerCandidateComponent implements OnInit {
  @Input() userId: number = 0;

  applications: ApplicationJob[] = [];
  loading = false;
  totalApplications = 0;

  constructor(
    private candidateService: CandidateService,
    private router: Router,
    private loaderService: LoadingSpinnerService,
    private toastService: MessageService
  ) {}

  ngOnInit(): void {
    if (this.userId > 0) {
      this.loadAppliedJobs();
    }
  }

  loadAppliedJobs(): void {
    this.loading = true;
    this.loaderService.showLoading();
    
    const payload: JobSearcher = {
      jobTitle: null,
      cityID: [],
      countryID: 0,
      minSalary: 0,
      maxSalary: null,
      maxExp: null,
      minExp: 1,
      modeOfWork: [],
      jobTypeID: [],
      pageOffSet: 1,
      sortByNew: false,
      companyCode: null,
      userID: this.userId,
      searchParam: ''
    };

    this.candidateService.searchPostedJWithParamAppliedJobsOnly(payload).subscribe({
      next: (res) => {
        if (res?.data) {
          this.processApplications(res.data);
          this.totalApplications = res.data.totalApplied || 0;
        }
        this.loading = false;
        this.loaderService.hideLoading();
      },
      error: (err) => {
        this.loading = false;
        this.loaderService.hideLoading();
        let error: any = sessionStorage.getItem('errorMassage');
        this.toastService.add({
          severity: 'error',
          summary: 'Error loading applications',
          detail: error || 'Failed to load application data',
          life: 3000
        });
      }
    });
  }

  processApplications(data: any): void {
    console.log('Processing applications:', data);
    
    if (data.searchJobDataList && Array.isArray(data.searchJobDataList)) {
      this.applications = data.searchJobDataList
        .filter((job: any) => job.isApplied) // Only show applied jobs
        .map((job: any) => {
          console.log('Individual job data:', job);
          return this.mapToApplicationJob(job);
        });
    }
    
    console.log('Processed applications:', this.applications);
  }

  mapToApplicationJob(job: any): ApplicationJob {
    return {
      jobPostID: job.jobPostID,
      title: job.title,
      companyName: job.companyName,
      status: job.status || 'Applied',
      appliedDate: job.appliedDate,
      currentStage: this.getCurrentStageFromRound(job.currentRound),
      stages: this.getApplicationStagesFromRound(job.currentRound, job.rounds),
      jobPostCode: job.jobPostCode,
      compensation: job.compensation,
      location: job.location,
      modeOfWork: job.modeOfWork,
      currentRound: job.currentRound || 0,
      totalRounds: job.totalRounds || 0,
      rounds: job.rounds || 3, // Use the rounds property from API
      hasSpecialRound: job.hasSpecialRound || false
    };
  }

  getCurrentStageFromRound(currentRound: number): string {
    if (currentRound === 0) {
      return 'Applied';
    } else if (currentRound >= 1) {
      return `Round ${currentRound}`;
    }
    return 'Applied';
  }

  getApplicationStagesFromRound(currentRound: number, totalRounds: number): ApplicationStage[] {
    const stages: ApplicationStage[] = [
      { name: 'Applied', status: 'completed', isActive: true }
    ];

    // Add rounds dynamically based on totalRounds
    const rounds = totalRounds || 3;
    for (let i = 1; i <= rounds; i++) {
      stages.push({ name: `Round ${i}`, status: 'pending', isActive: false });
    }

    // Handle current round
    if (currentRound === 0) {
      // Still at Applied stage
      stages[0].status = 'current';
    } else if (currentRound >= 1) {
      // Mark previous rounds as completed
      for (let i = 1; i < currentRound; i++) {
        stages[i].status = 'completed';
        stages[i].isActive = true;
      }
      // Mark current round
      if (currentRound <= rounds) {
        stages[currentRound].status = 'current';
        stages[currentRound].isActive = true;
      }
    }

    return stages;
  }

  isStageCompleted(stageName: string, currentStage: string): boolean {
    const stageOrder = ['Applied', 'Round 1', 'Round 2', 'Round 3'];
    const stageIndex = stageOrder.indexOf(stageName);
    const currentIndex = stageOrder.indexOf(currentStage);
    
    return stageIndex < currentIndex;
  }

  navigateToJobDetails(jobPostID: number): void {
    this.router.navigate([`jobseeker/view-job-details/${jobPostID}`]);
  }

  onViewAllApplications(): void {
    this.router.navigate(['jobseeker/candidate-jobs'], { queryParams: { isApplied: true } });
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

  formatDate(dateString: string | undefined): string {
    if (!dateString) return '';
    
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (error) {
      console.error('Error formatting date:', error);
      return dateString;
    }
  }

  getStatusBadgeClass(status: string): string {
    switch (status?.toLowerCase()) {
      case 'applied':
        return 'status-applied';
      case 'shortlisted':
      case 'round 1':
      case 'round 2':
      case 'round 3':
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

  // Progress bar methods (copied from view-applied-candidate component)
  getRoundsArray(application: ApplicationJob): string[] {
    const rounds = ['Applied'];
    // Use the rounds property from the job data
    const totalRounds = application?.rounds || 3; // Default to 3 rounds if not provided
    for (let i = 1; i <= totalRounds; i++) {
      rounds.push('Round ' + i);
    }
    // Removed Final Selection - last round is now Round N
    if (application?.status === 'SpecialInterviewScheduled' || application?.hasSpecialRound) {
      rounds.push('Special Round');
    }
    return rounds;
  }

  getDotClass(round: string, i: number, application: ApplicationJob): string {
    const current = application?.currentRound || 0;
    const status = (application?.status || '').toLowerCase();
    const rounds = this.getRoundsArray(application);
    const isLastRound = i === rounds.length - 1;
    
    // Applied stage (index 0)
    if (i === 0) {
      if (current === 0) {
        return 'dot-applied'; // Yellow when currentRound = 0
      } else {
        return 'dot-completed'; // Dark blue when currentRound > 0
      }
    }
    
    // Special Round handling
    if (round === 'Special Round') {
      return application?.status === 'SpecialInterviewScheduled' ? 'dot-current' : 'dot-upcoming';
    }
    
    // Last round handling
    if (isLastRound && round === 'Special Round') {
      if (i < current) {
        return 'dot-completed'; // Dark blue for completed rounds
      } else if (i === current) {
        if (status === 'decisionpending' || status === 'finalreview') {
          return 'dot-completed';
        }
        return 'dot-current'; // Yellow for current round
      } else {
        return 'dot-upcoming'; // Grey for future rounds
      }
    }
    
    // Regular rounds
    if (i === current) {
      return 'dot-current'; // Yellow for current round
    }
    if (i < current) {
      return 'dot-completed'; // Dark blue for completed rounds
    }
    return 'dot-upcoming'; // Grey for future rounds
  }

  getDotPosition(i: number, total: number): number {
    if (total <= 1) return 0;
    return (i / (total - 1)) * 100;
  }

  getLabelPosition(i: number, total: number): number {
    if (total <= 1) return 0;
    const basePosition = (i / (total - 1)) * 100;
    if (i === 0) {
      return Math.max(1, basePosition);
    }
    return basePosition;
  }

  getLineColorForSegment(segmentIndex: number, application: ApplicationJob): string {
    const currentRound = application?.currentRound || 0;
    const status = (application?.status || '').toLowerCase();
    const rounds = this.getRoundsArray(application);
    
    // If currentRound is 0 (Applied), show partial blue line
    if (currentRound === 0) {
      if (segmentIndex === 0) {
        return '#52ABD7'; // Light blue for partial progress
      }
      return '#E9E9E9'; // Grey for remaining
    }
    
    // If currentRound > 0, show blue lines up to current round
    if (segmentIndex < currentRound) {
      return '#52ABD7'; // Light blue for completed segments
    }
    
    // Current segment and future segments are grey
    return '#E9E9E9'; // Grey for current and future segments
  }

  getPartialLinePosition(segmentIndex: number, application: ApplicationJob): number {
    const status = (application?.status || '').toLowerCase();
    const rounds = this.getRoundsArray(application);
    if (status === 'applied' && segmentIndex === 0) {
      const startPos = this.getDotPosition(0, rounds.length);
      const endPos = this.getDotPosition(1, rounds.length);
      const segmentLength = endPos - startPos;
      return startPos + (segmentLength * 0.05);
    }
    return this.getDotPosition(segmentIndex + 1, rounds.length);
  }

  shouldShowBlueSegment(segmentIndex: number, application: ApplicationJob): boolean {
    const currentRound = application?.currentRound || 0;
    return currentRound === 0 && segmentIndex === 0;
  }

  shouldShowGreySegment(segmentIndex: number, application: ApplicationJob): boolean {
    const currentRound = application?.currentRound || 0;
    return currentRound === 0 && segmentIndex === 0;
  }
}
