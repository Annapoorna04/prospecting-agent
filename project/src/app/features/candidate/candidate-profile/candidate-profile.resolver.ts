import { ResolveFn } from '@angular/router';
import { CandidatePayload } from '../candidate';
import { inject } from '@angular/core';
import { CandidateService } from '../candidate.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';

export const candidateProfileResolver: ResolveFn<CandidatePayload> = (route, state) => {
  const candidateService=inject(CandidateService)
  // const loaderService = inject(LoadingSpinnerService)
  // loaderService.showLoading()
  return candidateService.getCandidateData();
};
