import { Component, Input, OnInit, OnChanges, SimpleChanges, Output, EventEmitter } from '@angular/core';
import { CompanyService } from '../../../services/company.service';
import { UserService } from '../../../../../shared/services/user.service';

interface CandidatePipelineData {
  [key: string]: number;
}

interface PipelineStage {
  key: string;
  label: string;
  barClass: string;
  value: number;
}

@Component({
  selector: 'hb-candidate-pipeline',
  templateUrl: './candidate-pipeline.component.html',
  styleUrl: './candidate-pipeline.component.scss'
})
export class CandidatePipelineComponent implements OnInit, OnChanges {
  @Input() selectedUser: any = null;
  @Input() dateFilterParams: any = null;
  @Output() onStartLoading = new EventEmitter<void>();
  @Output() onFinishLoading = new EventEmitter<void>();
  pipelineData: CandidatePipelineData | null = null;
  pipelineStages: PipelineStage[] = [];
  isLoading = true;
  hasError = false;
  errorMessage = '';
  private isLoadingData = false; // Guard to prevent duplicate calls

  constructor(private companyService: CompanyService, private userService: UserService) {}

  ngOnInit(): void {
    this.loadPipelineData();
  }

  ngOnChanges(changes: SimpleChanges): void {
    // Prevent duplicate calls - only reload if not already loading and inputs actually changed
    if ((changes['dateFilterParams'] || changes['selectedUser']) && !this.isLoadingData) {
      this.loadPipelineData();
    }
  }

  private loadPipelineData(): void {
    // Prevent duplicate calls
    if (this.isLoadingData) {
      return;
    }
    
    this.isLoadingData = true;
    this.onStartLoading.emit();
    this.isLoading = true;
    this.hasError = false;
    this.errorMessage = '';

    const loginData: any = this.userService.getLoginData();
    const companyID = loginData?.companyID;
    
    if (!companyID) {
      // company id is missing from login data
      this.handleError('Unable to load pipeline data');
      this.isLoadingData = false;
      this.onFinishLoading.emit();
      return;
    }

    this.companyService.getCandidatePipeline(companyID).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        this.isLoadingData = false;
        if (res?.success && res?.data) {
          this.pipelineData = res.data;
          this.generatePipelineStages();
        } else {
          this.handleError('Invalid response format');
        }
        this.onFinishLoading.emit();
      },
      error: (err) => {
        this.isLoading = false;
        this.isLoadingData = false;
        this.handleError('Failed to load pipeline data');
        console.error('Error fetching candidate pipeline:', err);
        this.onFinishLoading.emit();
      }
    });
  }

  private handleError(message: string): void {
    this.hasError = true;
    this.errorMessage = message;
    this.pipelineStages = [];
  }

  retryLoad(): void {
    this.loadPipelineData();
  }

  private generatePipelineStages(): void {
    if (!this.pipelineData) return;

    this.pipelineStages = Object.entries(this.pipelineData)
      .filter(([_, value]) => value > 0)
      .map(([key, value], index) => {
        return {
          key,
          label: this.formatKeyToLabel(key),
          barClass: `bar-${key}`,
          value
        };
      });
    this.pipelineStages.sort((a, b) => b.value - a.value);
  }

  private formatKeyToLabel(key: string): string {
    return key
      .replace(/[_-]/g, ' ')
      .replace(/([A-Z])/g, ' $1')
      .replace(/\s+/g, ' ') 
      .replace(/^./, str => str.toUpperCase())
      .trim();
  }

  getMaxPipelineValue(): number {
    if (!this.pipelineStages.length) return 1;
    return Math.max(...this.pipelineStages.map(stage => stage.value));
  }

  getBarWidth(stage: PipelineStage, index: number): string {
    if (index === 0) return '100%'; 
    const stepRatio = 0.85; 
    let percent = 100;
    for (let i = 0; i < index; i++) {
      percent *= stepRatio;
    }
    percent = Math.max(percent, 20); 
    return `${percent}%`;
  }

  getTotalCount(): number {
    return this.pipelineStages.reduce((total, stage) => total + stage.value, 0);
  }

  formatNumber(value: number): string {
    return value.toLocaleString();
  }

  getStagePercentage(stage: PipelineStage): string {
    const total = this.getTotalCount();
    const percentage = total ? ((stage.value / total) * 100) : 0;
    return `${percentage.toFixed(1)}%`;
  }
}
