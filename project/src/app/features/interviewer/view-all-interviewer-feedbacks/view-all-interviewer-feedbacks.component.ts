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
  get roundedOverallRating(): number {
    return Math.round(this.overallRating);
  }
  ratingsBreakdown = [
    { stars: 5, count: 0 },
    { stars: 4, count: 0 },
    { stars: 3, count: 0 },
    { stars: 2, count: 0 },
    { stars: 1, count: 0 },
  ];
  feedbacks: any[] = [];
  currentPage: number = 1;
  pageSize: number = 10;
  totalPages: number = 1;
  totalRecords: number = 0;
  sortByOption = [
    { name: 'Ascending by date', value: 'asc' },
    { name: 'Descending by date', value: 'desc' },
  ];
  selectedSortBy: string = 'desc';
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
    const payload = {
      userID: userID,
      pageOffSet: this.currentPage,
      pageSize: this.pageSize,
      sortBy: this.selectedSortBy === 'asc' ? 'asc' : 'desc'
    };
    this.spinnerService.showLoading();
    this.interviewerService.getinterviewerrating(payload).subscribe({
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
    let feedbacksArray: any[] = [];
    // Check for ratings array (actual API response structure)
    if (data.ratings && Array.isArray(data.ratings)) {
      feedbacksArray = data.ratings;
    }
    // Fallback to other possible structures
    else if (Array.isArray(data)) {
      feedbacksArray = data;
    }
    else if (Array.isArray(data.feedbacks)) {
      feedbacksArray = data.feedbacks;
    }
    else if (data.feedbackList && Array.isArray(data.feedbackList)) {
      feedbacksArray = data.feedbackList;
    }
    else if (data.interviewRatings && Array.isArray(data.interviewRatings)) {
      feedbacksArray = data.interviewRatings;
    }
    // Map the feedbacks array
    this.feedbacks = feedbacksArray.map((feedback: any) => {
      const rawDate = feedback.createdDate || feedback.date || feedback.modifiedDate;
      return {
        id: feedback.interviewerRatingID || feedback.id || feedback.feedbackID,
        name: feedback.companyUserName || feedback.name || feedback.candidateName || feedback.companyUserID?.toString() || 'Anonymous',
        company: feedback.companyName || feedback.company || 'Unknown',
        rating: feedback.rating || feedback.overallRating || 0,
        date: this.formatDate(rawDate),
        content: feedback.feedbackDescription || feedback.content || feedback.personalityFeedback || feedback.feedback || ''
      };
    });
    // Get pagination info from API response
    this.totalRecords = data.totalCount || data.totalRecords || this.feedbacks.length;
    this.totalPages = data.totalPages || Math.ceil(this.totalRecords / this.pageSize) || 1;
    this.currentPage = data.currentPage || data.pageOffSet || this.currentPage;
    // Get overall rating from API response or calculate from current page data
    if (data.averageRating !== undefined && data.averageRating !== null) {
      this.overallRating = data.averageRating;
    } else if (this.feedbacks.length > 0) {
      // Fallback: calculate from current page feedbacks if averageRating not provided
      const sum = this.feedbacks.reduce((acc, f) => acc + (f.rating || 0), 0);
      this.overallRating = sum / this.feedbacks.length;
    } else {
      this.overallRating = 0;
    }
    // Set total reviews count
    this.totalReviews = this.totalRecords;
    // Process ratings breakdown
    if (data.ratingsBreakdown && Array.isArray(data.ratingsBreakdown)) {
      this.ratingsBreakdown = data.ratingsBreakdown.map((item: any) => ({
        stars: item.stars || item.rating,
        count: item.count || item.total || 0
      }));
    } else {
      // Calculate breakdown from current page feedbacks if not provided
      this.calculateRatingsBreakdown();
    }
  }
  calculateRatingsBreakdown(): void {
    this.ratingsBreakdown = [
      { stars: 5, count: 0 },
      { stars: 4, count: 0 },
      { stars: 3, count: 0 },
      { stars: 2, count: 0 },
      { stars: 1, count: 0 },
    ];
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
  onChangeSortBy(value: string): void {
    this.selectedSortBy = value;
    this.currentPage = 1;
    this.loadAllFeedbacks();
  }
  onPageChange(page: number): void {
    if (page !== this.currentPage && page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadAllFeedbacks();
    }
  }
}