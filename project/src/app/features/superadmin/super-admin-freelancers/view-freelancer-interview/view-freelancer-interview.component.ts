import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FreelancerInterviewService, FreelancerInterviewHistory } from '../../services/freelancer-interview.service';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'hb-view-freelancer-interview',
  templateUrl: './view-freelancer-interview.component.html',
  styleUrls: ['./view-freelancer-interview.component.scss']
})
export class ViewFreelancerInterviewComponent implements OnInit {
  freelancerUserId!: number;
  history: FreelancerInterviewHistory | null = null;
  loading: boolean = false;
  items: any[] = []; // Interview rounds for timeline
  expandedRounds: { [key: number]: boolean } = {};
  botResultPopup: boolean = false;
  botResultData: any = {};
  Math = Math;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private freelancerInterviewService: FreelancerInterviewService,
    private spinnerService: LoadingSpinnerService,
    private toastService: MessageService
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.freelancerUserId = +params['id'];
      if (this.freelancerUserId) {
        this.loadHistory();
      }
    });
  }

  loadHistory(): void {
    this.loading = true;
    this.spinnerService.showLoading();
    this.freelancerInterviewService.getInterviewHistory(this.freelancerUserId).subscribe({
      next: (response) => {
        this.history = response.data || response;
        this.transformHistoryToRounds();
        this.loading = false;
        this.spinnerService.hideLoading();
      },
      error: (error) => {
        console.error('Failed to load interview history:', error);
        this.loading = false;
        this.spinnerService.hideLoading();
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: 'Failed to load interview history'
        });
      }
    });
  }

  transformHistoryToRounds(): void {
    if (!this.history || !this.history.interviews) {
      this.items = [];
      return;
    }

    // Transform interview history into rounds format
    this.items = this.history.interviews.map((interview: any, index: number) => {
      const interviewType = interview.interviewType === 1 ? 'Bot Interview' : 'Coding Test';
      const roundNumber = index + 1;
      return {
        label: `Round ${roundNumber} - ${interviewType}`,
        interview: interview,
        index: index
      };
    });
  }

  onBack(): void {
    this.router.navigateByUrl('superAdmin/freelancers');
  }

  toggleRoundDetails(index: number): void {
    this.expandedRounds[index] = !this.expandedRounds[index];
  }

  isBotInterview(index: number): boolean {
    const interview = this.items[index]?.interview;
    return interview?.interviewType === 1;
  }

  isInterviewCompleted(index: number): boolean {
    const interview = this.items[index]?.interview;
    return interview?.status === 'Completed';
  }

  getRoundDate(index: number): string | null {
    const interview = this.items[index]?.interview;
    if (interview?.scheduledDate) {
      return new Date(interview.scheduledDate).toLocaleDateString();
    }
    return null;
  }

  getRoundStatus(index: number): string | null {
    const interview = this.items[index]?.interview;
    return interview?.status || null;
  }

  getRoundInterviewType(index: number): string | null {
    const interview = this.items[index]?.interview;
    if (interview?.interviewType === 1) return 'Bot Interview';
    if (interview?.interviewType === 2) return 'Coding Test';
    return null;
  }

  getRoundStartTime(index: number): string | null {
    const interview = this.items[index]?.interview;
    if (interview?.startTime) {
      return new Date(interview.startTime).toLocaleTimeString();
    }
    return null;
  }

  getRoundEndTime(index: number): string | null {
    const interview = this.items[index]?.interview;
    if (interview?.endTime) {
      return new Date(interview.endTime).toLocaleTimeString();
    }
    return null;
  }

  getDotClass(label: string, index: number): string {
    const interview = this.items[index]?.interview;
    if (!interview) return 'pending';
    
    if (interview.status === 'Completed') return 'completed';
    if (interview.status === 'Scheduled') return 'active';
    return 'pending';
  }

  formatStatusDisplayName(status: string | null): string {
    if (!status) return '';
    return status.replace(/([A-Z])/g, ' $1').trim();
  }

  getStatusClass(status: string | null): string {
    if (!status) return '';
    const statusLower = status.toLowerCase();
    if (statusLower.includes('completed') || statusLower.includes('passed')) return 'status-completed';
    if (statusLower.includes('scheduled') || statusLower.includes('pending')) return 'status-pending';
    if (statusLower.includes('failed') || statusLower.includes('rejected')) return 'status-rejected';
    return 'status-pending';
  }

  shouldShowVideoThumbnail(index: number): boolean {
    const interview = this.items[index]?.interview;
    return !!(interview?.results && interview.results[0]?.recordingUrl);
  }

  viewInterviewScore(index: number): void {
    const interview = this.items[index]?.interview;
    if (!interview?.freelancerInterviewScheduleID) {
      this.toastService.add({
        summary: 'Error',
        severity: 'error',
        detail: 'Interview schedule ID is not available.'
      });
      return;
    }
    this.spinnerService.showLoading();
    this.freelancerInterviewService.getBotInterviewDetails(interview.freelancerInterviewScheduleID).subscribe({
      next: (res: any) => {
        this.spinnerService.hideLoading();
        this.botResultPopup = true;
        this.botResultData = res.data || res;
      },
      error: (err: Error) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: 'Failed to load bot interview details'
        });
      }
    });
  }

  // Violation methods (matching candidate view structure)
  hasViolations(): boolean {
    return !!(this.botResultData?.botViolationTracking &&
      this.botResultData.botViolationTracking.length > 0);
  }

  getFacialViolations(): any[] {
    if (!this.botResultData?.botViolationTracking) return [];
    return this.botResultData.botViolationTracking.filter((violation: any) =>
      ['NoFace', 'MultipleFaces', 'LookingUp', 'LookingDown', 'LookingLeft', 'LookingRight', 'LookingAway'].includes(violation.violation)
    );
  }

  getKeyboardViolations(): any[] {
    if (!this.botResultData?.botViolationTracking) return [];
    return this.botResultData.botViolationTracking.filter((violation: any) =>
      ['CopyingAttempt', 'ScreenshotAttempt', 'TabSwitching', 'ForbiddenKey'].includes(violation.violation)
    );
  }

  getVoiceViolations(): any[] {
    if (!this.botResultData?.botViolationTracking) return [];
    return this.botResultData.botViolationTracking.filter((violation: any) =>
      ['VoiceDetected', 'MultipleVoiceDetected'].includes(violation.violation)
    );
  }

  getViolationLabel(violation: string): string {
    const labels: { [key: string]: string } = {
      'NoFace': 'No face detected',
      'MultipleFaces': 'Multi-face violations',
      'LookingUp': 'Looked up',
      'LookingDown': 'Looked down',
      'LookingLeft': 'Looked left',
      'LookingRight': 'Looked right',
      'LookingAway': 'Looking away',
      'VoiceDetected': 'Voice detected',
      'MultipleVoiceDetected': 'Multiple voices detected',
      'CopyingAttempt': 'Copy/Paste attempt',
      'ScreenshotAttempt': 'Screenshot attempt',
      'TabSwitching': 'Tab switching',
      'ForbiddenKey': 'Forbidden key pressed'
    };
    return labels[violation] || violation;
  }

  getViolationProgressPercentage(value: number, threshold: number): number {
    if (!threshold || threshold === 0) return 0;
    return Math.min((value / threshold) * 100, 100);
  }

  getProgressBarClass(value: number, threshold: number): string {
    if (value > threshold) return 'exceeded';
    if (value > threshold * 0.8) return 'warning';
    return 'normal';
  }

  getScoreClass(value: number, threshold: number): string {
    if (value > threshold) return 'exceeded';
    if (value > threshold * 0.8) return 'warning';
    return 'normal';
  }

  getSkillScoreClass(score: number, totalScore: number): string {
    const percentage = (score / totalScore) * 100;
    if (percentage < 50) return 'low-score';
    return '';
  }

  viewVideo(index: number): void {
    const interview = this.items[index]?.interview;
    if (interview?.results && interview.results[0]?.recordingUrl) {
      window.open(interview.results[0].recordingUrl, '_blank');
    }
  }

  confirmBeforeShare(event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    // Share functionality can be implemented later
    this.toastService.add({
      summary: 'Info',
      severity: 'info',
      detail: 'Share functionality coming soon'
    });
  }
}
