import { Component, Input, OnInit } from '@angular/core';
import { SearchJobResponse } from '../candidate';
import { CandidateService } from '../candidate.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'hb-saved-jobs',
  templateUrl: './saved-jobs.component.html',
  styleUrl: './saved-jobs.component.scss'
})
export class SavedJobsComponent implements OnInit {
  @Input() savedJob!: SearchJobResponse;
  pageOffSet = 1;
  constructor(private candidateService: CandidateService,
    private loaderService: LoadingSpinnerService,
    private toastService: MessageService) { }
  ngOnInit(): void {
    //console.log('saved-job initialized')
    this.loaderService.showLoading();
    this.candidateService.getSavedJobs(this.candidateService.getUserID(), this.pageOffSet).subscribe({
      next: (res: SearchJobResponse) => {
        this.savedJob = res;
        this.loaderService.hideLoading();
        //console.log('this.savedJob', this.savedJob);
      },
      error: (err) => {
        this.onerror(err);
      }
    })
  }
  onerror(err: any): void {
    this.loaderService.hideLoading();
    //console.log('on error', err)
    let errorSummary = 'Error Occurred';
    let errorDetail = 'An unexpected error occurred. Please try again later.';
    if (err && err.error && err.error.message) {
      errorSummary = 'Error';
      errorDetail = err.error.message;
    }
    this.toastService.add({
      severity: 'error',
      summary: errorSummary,
      detail: errorDetail,
      life: 2500
    });
  }
}
