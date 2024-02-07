import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class CandidateSharedService {
  readonly aggBaseUrl = environment.aggBaseUrl;

  constructor(private http: HttpClient) { }

  registerThroughInvite(candidate: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/Account/candidate-registration`, candidate);
  }

  candidateRegistration(candidate: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/Account/candidate-registration`, candidate);
  }

  candidateProfileCreation(payload: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/Candidate/create`, payload);
  }

  candidateProfileAdditionalDetails(payload: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/Candidate/createcandidatedetails`, payload);
  }


  inviteUser(body:any) {
    const url = `${this.aggBaseUrl}/Company/invitecompanyuser`;
    return this.http.post<any>(url, body);
  }
}
