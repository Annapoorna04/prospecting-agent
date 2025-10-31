import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { CompanyService } from '../../company/services/company.service';
import { UserService } from '../../../shared/services/user.service';
import { Store } from '@ngrx/store';
import { IAppState } from '../../../core/store/core.state';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { TimezoneService } from '../../../shared/services/timezone.service';
import { CandidateService } from '../candidate.service';
import { CommonService } from '../../../shared/services/common.service';

@Component({
  selector: 'hb-candidate-view-interview',
  templateUrl: './candidate-view-interview.component.html',
  styleUrls: ['./candidate-view-interview.component.scss']
})
export class CandidateViewInterviewComponent implements OnInit, OnDestroy {
  
  interviewId: number | null = null;
  candidateDetails: any = {};
  jobDetails: any = {};
  allInterviewRoundDetails: any[] = [];
  items: any[] = [];
  appliedDate: string | null = null;
  expandedRounds: { [key: number]: boolean } = {};
  masterData: any;
  masterMapData: { [key: string]: { [key: number]: string } } = {};
  isLoading: boolean = true;
  activeTab: string = 'job';
  candidateTimezone: string = '';
  companyLogoUrl: string = '';
  
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private companyService = inject(CompanyService);
  private loadingService = inject(LoadingSpinnerService);
  private toastService = inject(MessageService);
  private store = inject(Store<IAppState>);
  private userService = inject(UserService);
  private timezoneService = inject(TimezoneService);
  private candidateService = inject(CandidateService);
  private commonService = inject(CommonService);

  ngOnInit() {
    this.loadingService.showLoading();
    
    // Get master data from store
    this.store.select(selectMasterData).subscribe(masterData => {
      if (masterData) {
        this.masterData = masterData;
        this.buildMasterMapData();
      }
    });

    // Get interview ID from route
    this.route.paramMap.subscribe((params: any) => {
      if (params.params && params.params.id) {
        this.interviewId = parseInt(params.params.id, 10);
        this.getInterviewDetails();
      }
    });
  }

  buildMasterMapData() {
    const masterIDFields = [
      'skills', 'jobTypes', 'industries', 'countries', 'states', 'cities', 'interviewTypes'
    ];

    masterIDFields.forEach(field => {
      if (this.masterData && this.masterData[field]) {
        this.masterMapData[field] = {};
        this.masterData[field].forEach((item: any) => {
          const idField = field === 'skills' ? 'skillID' :
                         field === 'jobTypes' ? 'jobTypeID' :
                         field === 'industries' ? 'industryID' :
                         field === 'countries' ? 'countryID' :
                         field === 'states' ? 'stateID' :
                         field === 'cities' ? 'cityID' :
                         field === 'interviewTypes' ? 'interviewTypeID' : '';
          
          const nameField = field === 'skills' ? 'name' :
                           field === 'jobTypes' ? 'jobTypeName' :
                           field === 'industries' ? 'industryName' :
                           field === 'countries' ? 'countryName' :
                           field === 'states' ? 'stateName' :
                           field === 'cities' ? 'cityName' :
                           field === 'interviewTypes' ? 'interviewTypeName' : '';

          if (idField && nameField && item[idField]) {
            this.masterMapData[field][item[idField]] = item[nameField];
          }
        });
      }
    });
  }

  getInterviewDetails() {
    this.companyService.getInterviewDetails(this.interviewId).subscribe({
      next: (data: any) => {
        if (data.success) {
          this.candidateDetails = data.data?.candidateDetails || {};
          this.jobDetails = data.data?.jobDetails || {};
          this.allInterviewRoundDetails = data.data?.interviewRoundDetails || [];
          
          this.extractAndFormatAppliedDate(data.data);
          this.buildTimelineItems();
          this.loadCompanyLogo();
          this.isLoading = false;
          this.loadingService.hideLoading();
          
          // Fetch candidate profile for timezone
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
            // Get timezone name from the timezoneID
            const timezoneName = this.timezoneService.getTimezoneByCountryId(userDetails.timezoneID);
            this.candidateTimezone = this.timezoneService.formatTimezoneForDisplay(`${this.timezoneService.getTimezoneOffset(timezoneName)} GMT`);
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
      
      // Check for appliedDate in the round itself
      if (firstRound.appliedDate) {
        this.appliedDate = this.formatDate(firstRound.appliedDate);
        return;
      }
      
      // Check for appliedDate in manualShortListDetail
      if (firstRound.manualShortListDetail?.shortListedDate) {
        this.appliedDate = this.formatDate(firstRound.manualShortListDetail.shortListedDate);
        return;
      }
      
      // Fallback to interview date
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

  formatDate(dateString: string): string {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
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
    return this.jobDetails?.jobPostSkills || [];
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
    // Calculate the blue line height based on completed rounds
    const completedRounds = this.allInterviewRoundDetails.filter(
      (roundData: any) => roundData?.interviewDetails?.status === 'InterviewCompleted'
    ).length;
    
    // Each round takes approximately 200px, adjust as needed
    const pixelsPerRound = 200;
    const appliedHeight = 100; // Height for applied section
    
    return `${appliedHeight + (completedRounds * pixelsPerRound)}px`;
  }

  isBotInterview(index: number): boolean {
    const roundData = this.allInterviewRoundDetails[index];
    return roundData?.interviewDetails?.interviewType === 1; // Bot interview type is 1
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
    
    // Check if startTime is provided
    if (upcomingInterview?.interviewDetails?.startTime) {
      // If startTime is a full datetime
      if (upcomingInterview.interviewDetails.startTime.includes('T') || upcomingInterview.interviewDetails.startTime.includes('Z')) {
        const date = new Date(upcomingInterview.interviewDetails.startTime);
        return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
      }
      // If startTime is just a time string (HH:mm)
      return upcomingInterview.interviewDetails.startTime;
    }
    
    // Fallback to inteviewDate if startTime is not available
    if (upcomingInterview?.interviewDetails?.inteviewDate) {
      const date = new Date(upcomingInterview.interviewDetails.inteviewDate);
      return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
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
    
    // Check if reschedule count is available in interview details
    if (upcomingInterview?.interviewDetails?.rescheduleCount !== undefined) {
      return upcomingInterview.interviewDetails.rescheduleCount.toString();
    }
    
    // Otherwise, return 0
    return '0';
  }

  getUpcomingInterviewDetails(): any {
    // Find the upcoming or in-progress interview
    const now = new Date();
    
    // First, try to find a scheduled interview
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
    
    // If no upcoming interview, get the latest interview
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
    
    // Allow joining 15 minutes before the interview starts
    return status === 'InterviewScheduled' && 
           timeDiffMinutes <= 15 && 
           timeDiffMinutes >= -60; // And up to 60 minutes after start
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
      // Show confirmation dialog
      this.toastService.add({
        severity: 'warn',
        summary: 'Cancel Interview',
        detail: 'Are you sure you want to cancel this interview?',
        sticky: true
      });
      // You can implement a proper confirmation dialog here
    }
  }

  getWorkMode(): string {
    const modeOfWork = this.jobDetails?.modeOfWork;
    if (!modeOfWork) return 'Not Specified';
    
    const modes: { [key: number]: string } = {
      1: 'Onsite',
      2: 'Remote',
      3: 'Hybrid'
    };
    return modes[modeOfWork] || 'Not Specified';
  }

  getLocationNames(): string {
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

  getSalaryRange(): string {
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

  getJobType(): string {
    if (this.jobDetails?.jobTypeID && this.masterMapData['jobTypes']) {
      return this.masterMapData['jobTypes'][this.jobDetails.jobTypeID] || 'Not Specified';
    }
    return 'Not Specified';
  }

  getCompanyName(): string {
    return this.jobDetails?.companyName || 'N/A';
  }

  getCompanyWebsite(): string {
    return this.jobDetails?.companyWebsiteUrl || '';
  }

  getCompanyLogo(): string {
    return this.companyLogoUrl || '';
  }

  loadCompanyLogo() {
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

  getCompanyLocation(): string {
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

  getCompanySize(): string {
    return this.jobDetails?.companySizeName || '';
  }

  getCompanyInitials(companyName: string | undefined): string {
    if (!companyName) return 'NA';
    const words = companyName.trim().split(' ');
    if (words.length === 1) {
      return words[0].substring(0, 2).toUpperCase();
    }
    return (words[0][0] + words[words.length - 1][0]).toUpperCase();
  }

  getProcessedDescription(): string {
    if (!this.jobDetails?.description) return '';
    
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = this.jobDetails.description;
    
    // Only remove these specific section headings (NOT Key Responsibilities, Requirements, What We Offer, Skills)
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

    // Section headings that should be kept and styled as block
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
    
    // Remove all strong/bold tags that contain ONLY these specific section headings
    const strongElements = tempDiv.querySelectorAll('strong, b');
    strongElements.forEach((element: any) => {
      const text = element.textContent?.trim() || '';
      
      // Only remove if it's exactly one of the headings to remove
      if (sectionsToRemove.some(section => text === section)) {
        element.remove();
      }
      
      // Add class to section headings that should be styled as blocks
      if (headingsToStyle.some(heading => text === heading || text === heading.replace(':', ''))) {
        element.classList.add('section-heading-style');
      }
    });
    
    // Remove all paragraph tags that only contain these specific section headings
    const paragraphs = tempDiv.querySelectorAll('p');
    paragraphs.forEach((element: any) => {
      const text = element.textContent?.trim() || '';
      
      // Only remove if paragraph contains exactly one of these headings
      if (sectionsToRemove.some(section => text === section)) {
        element.remove();
      }
    });
    
    return tempDiv.innerHTML;
  }

  onBack() {
    this.router.navigate(['/jobseeker/interviews']);
  }

  ngOnDestroy(): void {
    // Cleanup if needed
  }
}

