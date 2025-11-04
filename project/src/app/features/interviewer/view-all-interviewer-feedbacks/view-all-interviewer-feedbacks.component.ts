import { Component, OnInit } from '@angular/core';
import { InterviewerService } from '../interviewer.service';
import { UserService } from '../../../shared/services/user.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'hb-view-all-interviewer-feedbacks',
  templateUrl: './view-all-interviewer-feedbacks.component.html',
  styleUrls: [ './view-all-interviewer-feedbacks.component.scss' ]
})
export class ViewAllInterviewerFeedbacksComponent implements OnInit {
  math = Math;
  overallRating: number = 0;
  totalReviews: number = 0;
  ratingsBreakdown = [
    { stars: 5, count: 0 },
    { stars: 4, count: 0 },
    { stars: 3, count: 0 },
    { stars: 2, count: 0 },
    { stars: 1, count: 0 },
  ];

  feedbacks: any[] = [];

  // Sort dropdown options and state
  sortByOption = [
    { name: 'Most recent', value: 'recent' },
    { name: 'Highest rating', value: 'high' },
    { name: 'Lowest rating', value: 'low' },
  ];
  selectedSortBy: string = 'recent';

  loginData: any;

  constructor(
    private interviewerService: InterviewerService,
    private userService: UserService,
    private spinnerService: LoadingSpinnerService,
    private toastService: MessageService
  ) {
    this.loginData = this.userService.getLoginData();
  }

  ngOnInit(): void {
    this.loadAllFeedbacks();
  }

  loadAllFeedbacks(): void {
    const userID = this.loginData?.user?.userID;
    if (!userID) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'User ID not found. Please login again.',
        life: 2500
      });
      return;
    }

    this.spinnerService.showLoading();
    this.interviewerService.getallfeedbackforuser(userID).subscribe({
      next: (response: any) => {
        this.spinnerService.hideLoading();
        if (response.success && response.data) {
          this.processFeedbackData(response.data);
        } else {
          this.toastService.add({
            severity: 'warn',
            summary: 'No Data',
            detail: response.message || 'No feedbacks available.',
            life: 2500
          });
        }
      },
      error: (error: any) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: error.error?.message || 'Failed to load feedbacks. Please try again.',
          life: 2500
        });
      }
    });
  }

  processFeedbackData(data: any): void {
    // Process feedbacks array
    if (Array.isArray(data.feedbacks)) {
      this.feedbacks = data.feedbacks.map((feedback: any) => ({
        id: feedback.id || feedback.feedbackID,
        name: feedback.name || feedback.candidateName || 'Anonymous',
        company: feedback.company || feedback.companyName || 'Unknown',
        rating: feedback.rating || feedback.overallRating || 0,
        date: this.formatDate(feedback.date || feedback.createdDate || feedback.modifiedDate),
        content: feedback.content || feedback.personalityFeedback || feedback.feedback || ''
      }));
    }

    // Process overall rating
    this.overallRating = data.overallRating || data.averageRating || 0;
    this.totalReviews = data.totalReviews || data.totalCount || this.feedbacks.length;

    // Process ratings breakdown
    if (data.ratingsBreakdown && Array.isArray(data.ratingsBreakdown)) {
      this.ratingsBreakdown = data.ratingsBreakdown.map((item: any) => ({
        stars: item.stars || item.rating,
        count: item.count || item.total || 0
      }));
    } else {
      // Calculate breakdown from feedbacks if not provided
      this.calculateRatingsBreakdown();
    }

    // Apply sorting
    this.applySorting();
  }

  calculateRatingsBreakdown(): void {
    // Reset breakdown
    this.ratingsBreakdown = [
      { stars: 5, count: 0 },
      { stars: 4, count: 0 },
      { stars: 3, count: 0 },
      { stars: 2, count: 0 },
      { stars: 1, count: 0 },
    ];

    // Count ratings from feedbacks
    this.feedbacks.forEach(feedback => {
      const rating = Math.round(feedback.rating);
      if (rating >= 1 && rating <= 5) {
        const breakdown = this.ratingsBreakdown.find(r => r.stars === rating);
        if (breakdown) {
          breakdown.count++;
        }
      }
    });
  }

  formatDate(dateString: string | Date): string {
    if (!dateString) return '';
    try {
      const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
      const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };
      return new Intl.DateTimeFormat('en-US', options).format(date);
    } catch {
      return '';
    }
  }

  applySorting(): void {
    if (!this.feedbacks || this.feedbacks.length === 0) return;

    if (this.selectedSortBy === 'recent') {
      this.feedbacks.sort((a, b) => {
        try {
          const dateA = new Date(a.date).getTime();
          const dateB = new Date(b.date).getTime();
          if (isNaN(dateA) || isNaN(dateB)) return 0;
          return dateB - dateA; // Most recent first
        } catch {
          return 0;
        }
      });
    } else if (this.selectedSortBy === 'high') {
      this.feedbacks.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (this.selectedSortBy === 'low') {
      this.feedbacks.sort((a, b) => (a.rating || 0) - (b.rating || 0));
    }
  }

  onChangeSortBy(value: string): void {
    this.selectedSortBy = value;
    this.applySorting();
  }
}