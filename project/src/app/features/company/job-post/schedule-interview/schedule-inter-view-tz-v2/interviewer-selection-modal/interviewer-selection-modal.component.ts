import { Component, EventEmitter, Input, Output, OnChanges, SimpleChanges } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { TimezoneService } from '../../../../../../shared/services/timezone.service';

interface UserProfile {
  userProfileID: number;
  userID: number;
  user: {
    userID: number;
    identityUserID: string;
    email: string;
    firstName: string;
    lastname: string;
    phone: string;
    mobile: string;
    countryID: number;
    isVerified: boolean;
    resume?: string;
    containerName?: string;
    isIDVerified: boolean;
    createdBy: string;
    createdDate: string;
    modifiedBy: string;
    modifiedDate: string;
    isActive: boolean;
    isDeleted: boolean;
    profilePhoto?: string;
    timezone?: string; // Added timezone to UserProfile interface
  };
  userSkills: any[];
  userDetails: {
    detailID: number;
    gender: string;
    dateOfBirth: string;
    language: string;
    userProfileID: number;
    address: string;
    stateID: number;
    cityID: number;
    postalCode: string;
    professionalSummary: string;
    overallExperience: number;
    createdBy: string;
    createdDate: string;
    modifiedDate: string;
    isActive: boolean;
    isDeleted: boolean;
  };
}

interface Interviewer {
  score: number;
  userAvailabilityDayTime: any[];
  userAvailabilityDateTime: any[];
  userProfiles: UserProfile;
  hourlyRate: number;
  isExternalInterviewer: boolean;
  processedSlots: string[];
  matchingSlots: string[];
}

@Component({
  selector: 'app-interviewer-selection-modal',
  templateUrl: './interviewer-selection-modal.component.html',
  styleUrls: ['./interviewer-selection-modal.component.scss']
})
export class InterviewerSelectionModalComponent implements OnChanges {
  @Input() isVisible: boolean = false;
  @Input() interviewers: Interviewer[] = [];
  @Input() previouslySelectedInterviewers: Interviewer[] = [];
  @Output() closeModal = new EventEmitter<void>();
  @Output() interviewersSelected = new EventEmitter<Interviewer[]>();

  searchForm: FormGroup;
  filteredInterviewers: Interviewer[] = [];
  selectedInterviewers: Interviewer[] = [];
  // Removed maxSelection and showMaxSelectionMessage

  constructor(private fb: FormBuilder, private timezoneService: TimezoneService) {
    this.searchForm = this.fb.group({
      searchTerm: ['']
    });

    // Setup search with debounce
    this.searchForm.get('searchTerm')?.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged()
      )
      .subscribe(searchTerm => {
        this.filterInterviewers(searchTerm);
      });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (this.interviewers) {
      this.filteredInterviewers = [...this.interviewers];
    }
    
    // Handle visibility changes
    if (changes['isVisible'] && this.isVisible) {
      // Use previously selected interviewers if available
      if (this.previouslySelectedInterviewers && this.previouslySelectedInterviewers.length > 0) {
        this.selectedInterviewers = [...this.previouslySelectedInterviewers];
      } else {
        // Only clear if no previously selected interviewers
        this.selectedInterviewers = [];
      }
      this.preventBodyScroll();
    } else if (changes['isVisible'] && !this.isVisible) {
      this.restoreBodyScroll();
    }
    
    // Handle changes to previouslySelectedInterviewers (when navigating back from second modal)
    if (changes['previouslySelectedInterviewers'] && this.isVisible) {
      // Update selected interviewers with the new previouslySelectedInterviewers
      this.selectedInterviewers = [...(this.previouslySelectedInterviewers || [])];
    }
  }

  private preventBodyScroll(): void {
    document.body.style.overflow = 'hidden';
  }

  private restoreBodyScroll(): void {
    document.body.style.overflow = '';
  }



  filterInterviewers(searchTerm: string): void {
    if (!searchTerm.trim()) {
      this.filteredInterviewers = [...this.interviewers];
    } else {
      this.filteredInterviewers = this.interviewers.filter(interviewer => {
        const fullName = `${interviewer.userProfiles.user.firstName} ${interviewer.userProfiles.user.lastname}`.toLowerCase();
        return fullName.includes(searchTerm.toLowerCase());
      });
    }
  }

  onInterviewerSelect(interviewer: Interviewer): void {
    const index = this.selectedInterviewers.findIndex(
      selected => selected.userProfiles.userProfileID === interviewer.userProfiles.userProfileID
    );

    if (index > -1) {
      // Remove if already selected
      this.selectedInterviewers.splice(index, 1);
    } else {
      // Add if not selected (no limit)
      this.selectedInterviewers.push(interviewer);
    }
  }

  isInterviewerSelected(interviewer: Interviewer): boolean {
    return this.selectedInterviewers.some(
      selected => selected.userProfiles.userProfileID === interviewer.userProfiles.userProfileID
    );
  }

  getInterviewerFullName(interviewer: Interviewer): string {
    return `${interviewer.userProfiles.user.firstName} ${interviewer.userProfiles.user.lastname}`;
  }



  getInterviewerTimezone(interviewer: Interviewer): string {
    if (interviewer?.userProfiles?.user?.countryID) {
      return this.timezoneService.getTimezoneByCountryId(interviewer.userProfiles.user.countryID);
    }
    return 'UTC';
  }

  getInterviewerTimezoneAbbreviation(interviewer: Interviewer): string {
    if (interviewer?.userProfiles?.user?.countryID) {
      const timezone = this.timezoneService.getTimezoneByCountryId(interviewer.userProfiles.user.countryID);
      return this.timezoneService.getTimezoneAbbreviation(timezone);
    }
    return 'UTC';
  }

  onCancel(): void {
    // Clear selected interviewers when canceling
    this.selectedInterviewers = [];
    this.restoreBodyScroll();
    this.closeModal.emit();
  }

  onConfirm(): void {
    this.restoreBodyScroll();
    this.interviewersSelected.emit(this.selectedInterviewers);
  }

  // Removed canSelectMore and showMaxSelectionMessage logic

  getSelectionCount(): number {
    return this.selectedInterviewers.length; // Only selected interviewers count
  }

  resetModalState(): void {
    // Clear selected interviewers
    this.selectedInterviewers = [];
    // Clear search
    this.searchForm.patchValue({ searchTerm: '' });
    // Reset filtered interviewers
    this.filteredInterviewers = [...this.interviewers];
    // Hide max selection message
    // Removed showMaxSelectionMessage reset
  }
} 