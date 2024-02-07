import { ResolveFn } from '@angular/router';
import { CandidatePayload } from '../candidate';
import { inject } from '@angular/core';
import { CandidateService } from '../candidate.service';

export const candidateProfileResolver: ResolveFn<CandidatePayload> = (route, state) => {
  const candidateService=inject(CandidateService)
  return candidateService.getCandidateData();
};
