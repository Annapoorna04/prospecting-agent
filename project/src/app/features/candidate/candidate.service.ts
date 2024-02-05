import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Candidate } from './candidate';
import { HttpClient } from '@angular/common/http';

@Injectable()
export class CandidateService {
  getCandidateDataUrl = '/api/candidate';
  // getCandidateEducationUrl = '/api/Candidate/geteducation';
  // getCandidateEmploymentsUrl ='/api/Candidate/geteemployments';
  // getCandidateProjectsUrl = '/api/Candidate/getprojects';
  getCandidateQualificationsUrl = '/api/Candidate/getqualifications';
  // getCandidateWorkPermitsUrl = '/api/Candidate/getworkpermits';
  // getCandidateJobPreferenceUrl = '/api/Candidate/getjobpreference';
  getCandidateSavedJobsUrl = '/api/Candidate/getcandidatesavedjobs';
  getCandidateAppliedJobsUrl = '/api/Candidate/getcandidateappliedjobs';

  constructor(private http:HttpClient) { }
  getCandidateData():Observable<Candidate> {
    return this.http.get<Candidate>(this.getCandidateDataUrl);
  }
}
