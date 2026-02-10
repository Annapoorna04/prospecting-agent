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

  uploadCandidateId(body: any, id: any) {
    return this.http.put<any>(`${environment.aggBaseUrl}/Candidate/uploadkycdocument?userID=${id}`, body);
  }

  uploadCandidatePhoto(body: any, id: any) {
    return this.http.put<any>(`${environment.aggBaseUrl}/Candidate/uploadkycphoto?userID=${id}`, body);
  }

  candidateKycDetailsSubmit(payload: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/Candidate/createkycdetails`, payload);
  }

  inviteUser(body: any) {
    const url = `${this.aggBaseUrl}/Company/invitecompanyuser`;
    return this.http.post<any>(url, body);
  }

  createCupon(body: any) {
    let url: any
    if (body.couponID == 0) {
      url = `${this.aggBaseUrl}/Admin/createcoupon`;
    } else {
      url = `${this.aggBaseUrl}/Admin/updatecoupon`;
    }
    return this.http.post<any>(url, body);
  }

  getAllCupon() {
    const url = `${this.aggBaseUrl}/Admin/getallcoupons`;
    return this.http.post<any>(url, {});
  }

  parseResume(file: File, jobDescription: string = '', requiredSkills: string = '', jobLocation: string = ''){
    const formData = new FormData();
    formData.append('resume', file);
    formData.append('jobDescription', jobDescription);
    formData.append('requiredSkills', requiredSkills);
    formData.append('jobLocation', jobLocation);
    return this.http.post<any>(`${environment.aggBaseUrl}/Common/parseResume`, formData);
  }

  saveuserdetailsfromresume(payload: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/Candidate/saveuserdetailsfromresume`, payload);
  }

}
