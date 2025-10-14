import { Component, OnInit, OnDestroy, Input, OnChanges, SimpleChanges, Output, EventEmitter } from '@angular/core';
import { CompanyService } from '../../../services/company.service';
import { LoadingSpinnerService } from '../../../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';
import { Subscription } from 'rxjs';
import { UserService } from '../../../../../shared/services/user.service';

interface PerformanceData {
  category: string;
  categoryLine1: string;
  categoryLine2: string;
  scheduled: number;
  completed: number;
}

@Component({
  selector: 'hb-performance-statistics',
  templateUrl: './performance-statistics.component.html',
  styleUrl: './performance-statistics.component.scss'
})
export class PerformanceStatisticsComponent implements OnInit, OnDestroy, OnChanges {
  @Input() selectedUser: any = null;
  @Input() dateFilterParams: any = null;
  @Output() onStartLoading = new EventEmitter<void>();
  @Output() onFinishLoading = new EventEmitter<void>();
  performanceData: PerformanceData[] = [];
  isLoading = false;
  private subscription = new Subscription();

  constructor(
    private companyService: CompanyService,
    private loaderService: LoadingSpinnerService,
    private messageService: MessageService,
    private userService: UserService
  ) {}

  ngOnInit(): void {
    this.loadPerformanceData();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['dateFilterParams'] || changes['selectedUser']) {
      this.loadPerformanceData();
    }
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  loadPerformanceData(): void {
    this.onStartLoading.emit();
    this.isLoading = true;
    this.loaderService.showLoading();

    // Get login data from userService
    const loginData: any = this.userService.getLoginData();
    if (!loginData) {
      this.handleError('Login data not found');
      this.isLoading = false;
      this.loaderService.hideLoading();
      return;
    }

    try {
      const userID = loginData?.userID;
      const companyID = loginData?.companyID;
      
        const requestBody = {
          companyAdminID: userID,
          companyID: companyID,
          startDate: (this.dateFilterParams?.startDate && this.dateFilterParams?.endDate) ? this.dateFilterParams.startDate : null,
          endDate: (this.dateFilterParams?.startDate && this.dateFilterParams?.endDate) ? this.dateFilterParams.endDate : null,
          selectedUserID: this.selectedUser?.userID || null
        };

      console.log('Loading performance data with:', requestBody);

      this.subscription.add(
        this.companyService.getCompanyDahboardCardData(requestBody).subscribe({
          next: (response: any) => {
            console.log('Performance data response:', response);
            if (response?.data) {
              this.processPerformanceData(response.data);
            } else {
              console.warn('No data in response:', response);
              this.processPerformanceData({});
            }
            this.isLoading = false;
            this.loaderService.hideLoading();
            this.onFinishLoading.emit();
          },
          error: (error: any) => {
            console.error('Error loading performance data:', error);
            this.handleError('Failed to load performance data');
            this.isLoading = false;
            this.loaderService.hideLoading();
            this.onFinishLoading.emit();
          }
        })
      );
    } catch (error) {
      console.error('Error parsing login data:', error);
      this.handleError('Invalid login data format');
      this.isLoading = false;
      this.loaderService.hideLoading();
      this.onFinishLoading.emit();
    }
  }

  private processPerformanceData(data: any): void {
    const totalInterviewsStatusCount = data?.totalInterviewsStatusCount || [];
    
    this.performanceData = [
      { category: 'Bot Interview', categoryLine1: 'Bot', categoryLine2: 'Interview', scheduled: 0, completed: 0 },
      { category: 'Coding Test', categoryLine1: 'Coding', categoryLine2: 'Test', scheduled: 0, completed: 0 },
      { category: 'Virtual Technical', categoryLine1: 'Virtual', categoryLine2: 'Technical', scheduled: 0, completed: 0 },
      { category: 'Virtual Non-technical', categoryLine1: 'Virtual', categoryLine2: 'Non-technical', scheduled: 0, completed: 0 }
    ];

    let hasData = false;

    const scheduledStatuses = [
      'InterviewScheduled',
      'Pending',
      'Rescheduled', 
      'SpecialInterviewScheduled',
      'LinkResent',
      'RescheduleTriggered',
      'NoShow' 
    ];

    const completedStatuses = [
      'InterviewCompleted',
      'Shortlisted',
      'Rejected'
    ];

    totalInterviewsStatusCount.forEach((item: any) => {
      const { status, count, interviewType, interviewingType } = item;
      
      if (count > 0) {
        hasData = true;
        
        let categoryIndex = -1;
        
        if (interviewType === 'Bot') {
          categoryIndex = 0; 
        } else if (interviewType === 'Coding') {
          categoryIndex = 1; 
        } else if (interviewType === 'Virtual') {
          
          if (interviewingType === 'Technical') {
            categoryIndex = 2; 
          } else {
            categoryIndex = 3;
          }
        }

        if (categoryIndex >= 0) {
         
          if (scheduledStatuses.includes(status)) {
            this.performanceData[categoryIndex].scheduled += count;
          } else if (completedStatuses.includes(status)) {
            this.performanceData[categoryIndex].completed += count;
          }
        }
      }
    });

    if (!hasData) {
      this.performanceData = [];
    }
  }

  private handleError(message: string): void {
    this.messageService.add({
      severity: 'error',
      summary: 'Error',
      detail: message,
      life: 3000
    });
  }

  getMaxValue(): number {
    const maxScheduled = Math.max(...this.performanceData.map(item => item.scheduled));
    const maxCompleted = Math.max(...this.performanceData.map(item => item.completed));
    return Math.max(maxScheduled, maxCompleted);
  }

  getBarHeight(value: number): string {
    const maxValue = this.getMaxValue();
    if (maxValue === 0) return '0%';
    const percentage = (value / maxValue) * 100;
    const minHeight = value > 0 ? 5 : 0;    
    return `${Math.max(percentage, minHeight)}%`;
  }
  getBarHeightProportional(value: number): string {
    const maxValue = this.getMaxValue();
    if (maxValue === 0) return '0%';
    const logMax = Math.log10(maxValue + 1);
    const logValue = Math.log10(value + 1);    
    const percentage = (logValue / logMax) * 100;
    const minHeight = value > 0 ? 8 : 0;    
    return `${Math.max(percentage, minHeight)}%`;
  }
  getDisplayValue(value: number): string {
    if (value === 0) return '';
    return value.toString();
  }
  shouldShowValue(value: number): boolean {
    return value > 0;
  }
}
