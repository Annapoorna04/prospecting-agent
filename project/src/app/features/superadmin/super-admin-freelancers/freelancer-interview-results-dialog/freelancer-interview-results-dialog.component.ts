import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FreelancerInterviewService, FreelancerInterviewHistory } from '../../services/freelancer-interview.service';

@Component({
  selector: 'hb-freelancer-interview-results-dialog',
  templateUrl: './freelancer-interview-results-dialog.component.html',
  styleUrls: ['./freelancer-interview-results-dialog.component.scss']
})
export class FreelancerInterviewResultsDialogComponent implements OnInit {
  @Input() visible: boolean = false;
  @Input() freelancerUserId!: number;
  @Output() visibleChange = new EventEmitter<boolean>();

  history: FreelancerInterviewHistory | null = null;
  loading: boolean = false;
  selectedInterview: any = null;
  showDetailDialog: boolean = false;
  botResultPopup: boolean = false;
  botResultData: any = {};
  Math = Math;

  constructor(private freelancerInterviewService: FreelancerInterviewService) {}

  ngOnInit(): void {
    if (this.visible && this.freelancerUserId) {
      this.loadHistory();
    }
  }

  ngOnChanges(): void {
    if (this.visible && this.freelancerUserId) {
      this.loadHistory();
    }
  }

  loadHistory(): void {
    this.loading = true;
    this.freelancerInterviewService.getInterviewHistory(this.freelancerUserId).subscribe({
      next: (response) => {
        this.history = response.data || response;
      },
      error: (error) => {
        console.error('Failed to load interview history:', error);
      },
      complete: () => {
        this.loading = false;
      }
    });
  }

  getStatusClass(status: string): 'success' | 'info' | 'warning' | 'danger' | 'secondary' {
    const statusMap: Record<string, 'success' | 'info' | 'warning' | 'danger' | 'secondary'> = {
      'Completed': 'success',
      'Scheduled': 'info',
      'InProgress': 'warning',
      'Failed': 'danger',
      'Cancelled': 'secondary',
      'Expired': 'secondary'
    };
    return statusMap[status] || 'secondary';
  }

  getStatusIcon(status: string): string {
    const iconMap: any = {
      'Completed': 'pi-check-circle',
      'Scheduled': 'pi-calendar',
      'InProgress': 'pi-spin pi-spinner',
      'Failed': 'pi-times-circle',
      'Cancelled': 'pi-ban',
      'Expired': 'pi-clock'
    };
    return iconMap[status] || 'pi-info-circle';
  }

  viewDetails(interview: any): void {
    this.selectedInterview = interview;
    this.showDetailDialog = true;
  }

  getOverallScore(interview: any): number {
    if (!interview.results || interview.results.length === 0) return 0;
    
    const totalScore = interview.results.reduce((sum: number, r: any) => sum + r.score, 0);
    const totalPossible = interview.results.reduce((sum: number, r: any) => sum + r.totalScore, 0);
    
    return totalPossible > 0 ? Math.round((totalScore / totalPossible) * 100) : 0;
  }

  getPassFailStatus(interview: any): string {
    if (interview.status !== 'Completed') return '-';
    
    const overallScore = this.getOverallScore(interview);
    return overallScore >= 50 ? 'PASSED' : 'FAILED';
  }

  closeDialog(): void {
    this.visible = false;
    this.visibleChange.emit(false);
  }

  closeDetailDialog(): void {
    this.showDetailDialog = false;
    this.selectedInterview = null;
  }

  isBotInterview(interview: any): boolean {
    return interview?.interviewType === 1;
  }

  isInterviewCompleted(interview: any): boolean {
    return interview?.status === 'Completed';
  }

  viewBotInterviewDetails(interview: any): void {
    if (!interview?.freelancerInterviewScheduleID) {
      console.error('Interview schedule ID is not available.');
      return;
    }
    
    this.loading = true;
    this.freelancerInterviewService.getBotInterviewDetails(interview.freelancerInterviewScheduleID).subscribe({
      next: (res: any) => {
        this.loading = false;
        this.botResultPopup = true;
        this.botResultData = res.data || res;
      },
      error: (err: Error) => {
        this.loading = false;
        console.error('Failed to load bot interview details:', err);
      }
    });
  }

  closeBotResultPopup(): void {
    this.botResultPopup = false;
    this.botResultData = {};
  }

  hasViolations(): boolean {
    return this.botResultData?.botViolationTracking && this.botResultData.botViolationTracking.length > 0;
  }

  getFacialViolations(): any[] {
    if (!this.hasViolations()) return [];
    const facialTypes = ['LookingAway', 'NoFace', 'MultipleFaces', 'LookingUp', 'LookingDown', 'LookingLeft', 'LookingRight'];
    return this.botResultData.botViolationTracking.filter((v: any) => 
      facialTypes.some(type => v.violation?.includes(type) || v.violation === type)
    );
  }

  getVoiceViolations(): any[] {
    if (!this.hasViolations()) return [];
    const voiceTypes = ['VoiceDetected', 'MultipleVoiceDetected'];
    return this.botResultData.botViolationTracking.filter((v: any) => 
      voiceTypes.some(type => v.violation?.includes(type) || v.violation === type)
    );
  }

  getKeyboardViolations(): any[] {
    if (!this.hasViolations()) return [];
    const keyboardTypes = ['CopyingAttempt', 'ScreenshotAttempt', 'TabSwitching', 'ForbiddenKey'];
    return this.botResultData.botViolationTracking.filter((v: any) => 
      keyboardTypes.some(type => v.violation?.includes(type) || v.violation === type)
    );
  }

  getViolationLabel(violation: string): string {
    const labels: any = {
      'LookingAway': 'Looking Away',
      'NoFace': 'No Face Detected',
      'MultipleFaces': 'Multiple Faces',
      'LookingUp': 'Looking Up',
      'LookingDown': 'Looking Down',
      'LookingLeft': 'Looking Left',
      'LookingRight': 'Looking Right',
      'VoiceDetected': 'Voice Detected',
      'MultipleVoiceDetected': 'Multiple Voices',
      'CopyingAttempt': 'Copy/Paste Attempt',
      'ScreenshotAttempt': 'Screenshot Attempt',
      'TabSwitching': 'Tab Switching',
      'ForbiddenKey': 'Forbidden Key Pressed'
    };
    return labels[violation] || violation;
  }

  getViolationProgressPercentage(value: number, threshold: number): number {
    if (threshold === 0) return 0;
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
    if (percentage >= 70) return 'high';
    if (percentage >= 50) return 'medium';
    return 'low';
  }
}

