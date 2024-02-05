import { ResolveFn } from '@angular/router';
import { Candidate } from '../candidate';
import { inject } from '@angular/core';
import { CandidateService } from '../candidate.service';

export const candidateProfileResolver: ResolveFn<Candidate> = (route, state) => {
  const candidateService=inject(CandidateService)
  return candidateService.getCandidateData();
};
