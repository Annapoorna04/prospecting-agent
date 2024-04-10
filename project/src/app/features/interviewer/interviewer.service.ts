import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';
import { environment } from '../../../environments/environment';

@Injectable()
export class InterviewerService {
  masterData: any;
  loginData: any;
  skills: any;
  cities: any;
  countries: any;
  constructor(private http: HttpClient, @Inject(PLATFORM_ID) private platformId: Object) {
    this.initializeVariables();
}
initializeVariables() {
    if (isPlatformBrowser(this.platformId)) {
        let data = localStorage.getItem('loginData');
        if (data) {
            this.loginData = JSON.parse(data);
        }
        let initial = localStorage.getItem('hiperbrains-state');
        if (initial) {
            this.masterData = JSON.parse(initial).core.masterData;
            if (this.masterData) {
                this.skills = this.masterData.skills;
                this.cities = this.masterData.cities;
                this.countries = this.masterData.countries;
            }
        }
    }
    console.log('constructed interviewer service', this.masterData);
}
registerThroughInvite(interviewer: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/Account/interviewer-registration`, interviewer);
  }

  interviewerRegistration(interviewer: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/Account/interviewer-registration`, interviewer);
  }

  interviewerProfileCreation(payload: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/Interviewer/create`, payload);
  }

  interviewerProfileAdditionalDetails(payload: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/Interviewer/createinterviewerdetails`, payload);
  }

  uploadinterviewerId(body:any,id:any){
    return this.http.put<any>(`${environment.aggBaseUrl}/Interviewer/uploadkycdocument?userID=${id}`, body);
  }
  
  uploadinterviewerPhoto(body:any,id:any){
    return this.http.put<any>(`${environment.aggBaseUrl}/Interviewer/uploadkycphoto?userID=${id}`, body);
  }

  interviewerKycDetailsSubmit(payload: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/Interviewer/createkycdetails`, payload);
  }
}
