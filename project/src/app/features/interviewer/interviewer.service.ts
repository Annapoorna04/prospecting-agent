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
  apiURL = environment.aggBaseUrl;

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
    //console.log('constructed interviewer service', this.masterData);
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
    return this.http.put<any>(`${environment.aggBaseUrl}/Candidate/uploadkycdocument?userID=${id}`, body);
  }
  
  uploadinterviewerPhoto(body:any,id:any){
    return this.http.put<any>(`${environment.aggBaseUrl}/Candidate/uploadkycphoto?userID=${id}`, body);
  }

  interviewerKycDetailsSubmit(payload: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/Candidate/createkycdetails`, payload);
  }

  interviewerBasicDetailsSubmit(payload: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/Interviewer/create`, payload);
  }

  interviewerSkillsDetailsSubmit(payload: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/Interviewer/createskills`, payload);
  }

  interviewerEmploymentDetailsSubmit(payload: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/Interviewer/createemployments`, payload);
  }

  interviewerBankDetailsSubmit(payload: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/Interviewer/createbankdetails`, payload);
  }

  interviewerPreferanceDetailsSubmit(payload: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/Interviewer/createpreference`, payload);
  }

  getinterviewerfeedback(interviewID: number,userID:number) {
    return this.http.get(this.apiURL + `/ScheduleInterview/getinterviewerfeedbackbyid?interviewID=${interviewID}&userID=${userID}`);
  }

  interviewerfeedback(data: interviewFeedPayload) {
    return this.http.post(this.apiURL + `/Interviewer/createcandidatefeedback`, data);
  }

  getinterviewerdashboardinterviewsdatasummary(interviewID: number) {
    interviewID = 957
    return this.http.get(this.apiURL + `/Interviewer/getinterviewerdashboardinterviewsdatasummary?externalInterviewerUserId=${interviewID}`);
  }

  getinterviewdashboardinterviewsection(interviewID: number) {
    interviewID = 957
    return this.http.get(this.apiURL + `/Interviewer/getinterviewdashboardinterviewsection?externalInterviewerUserId=${interviewID}`);
  }
}

export type interviewFeedPayload = {
    interviewScheduleID: number,
    communication: number,
    technicalAbilty: number,
    attitude: number,
    presentation: number,
    personalityFeedback: string,
    skillsFeedback: string,
    overallopinion: string,
    token: string,
    interviewerID: number,
    candidateID: number,
    createdDate: Date,
    modifiedBy:  Date,
    isActive: boolean,
    isDeleted: boolean
}