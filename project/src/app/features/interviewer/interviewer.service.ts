import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { UserService } from '../../shared/services/user.service';

@Injectable()
export class InterviewerService {
  masterData: any;
  loginData: any;
  skills: any;
  cities: any;
  countries: any;
  apiURL = environment.aggBaseUrl;

  constructor(private http: HttpClient, @Inject(PLATFORM_ID) private platformId: Object, private userService: UserService) {
    this.initializeVariables();
  }

  trimDialCode(value: string, dialCode: string | undefined): string {
    if (dialCode) {
      const cleanedDialCode = dialCode?.replace('+', '');
      if (value?.startsWith(cleanedDialCode)) {
        return value.substring(cleanedDialCode.length);
      }
    }
    return value;
  }

  formatDateToUTC(date: Date) {
    // Get individual components of the date in UTC
    let year = date.getUTCFullYear();
    let month = String(date.getUTCMonth() + 1).padStart(2, '0'); // Months are zero-indexed
    let day = String(date.getUTCDate()).padStart(2, '0');
    let hours = String(date.getUTCHours()).padStart(2, '0');
    let minutes = String(date.getUTCMinutes()).padStart(2, '0');
    let seconds = String(date.getUTCSeconds()).padStart(2, '0');

    // Format the date string
    let utcString = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}+00`;
    return utcString;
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

  uploadinterviewerId(body: any, id: any) {
    return this.http.put<any>(`${environment.aggBaseUrl}/Candidate/uploadkycdocument?userID=${id}`, body);
  }

  uploadinterviewerPhoto(body: any, id: any) {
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

  getinterviewerfeedback(interviewID: number, userID: number) {
    return this.http.get(this.apiURL + `/ScheduleInterview/getinterviewerfeedbackbyid?interviewID=${interviewID}&userID=${userID}`);
  }

  interviewerfeedback(data: interviewFeedPayload) {
    return this.http.post(this.apiURL + `/Interviewer/createcandidatefeedback`, data);
  }

  candidatefeedback(data: any) {
    return this.http.post(this.apiURL + `/ScheduleInterview/interviewerfeedback`, data);
  }

  getinterviewerdashboardinterviewsdatasummary(interviewID: number, dateFrom?: Date | '', dateTo?: Date | '') {
    let startDate = dateFrom ? dateFrom.toISOString() : ''
    let endDate = dateTo ? dateTo.toISOString() : ''
    const url = this.apiURL + `/Interviewer/getinterviewerdashboardinterviewsdatasummary?externalInterviewerUserId=${interviewID}&startDate=${startDate}&endDate=${endDate}`;
    return this.http.get(url);
  }

  getinterviewdashboardinterviewsection(interviewID: number, dateFrom?: Date | '', dateTo?: Date | '') {
    let startDate = dateFrom ? dateFrom.toISOString() : ''
    let endDate = dateTo ? dateTo.toISOString() : ''
    return this.http.get(this.apiURL + `/Interviewer/getinterviewdashboardinterviewsection?externalInterviewerUserId=${interviewID}&startDate=${startDate}&endDate=${endDate}`);
  }

  cancelbyinterviewer(data: { interviewScheduleID: number, userID: number, candidateUserID: number, interviewerUserID: number, jobPostID: number }) {
    return this.http.post(`${environment.aggBaseUrl}/ScheduleInterview/cancelbyinterviewer`, data)
  }

  getcompletedinterviews(payload: { interviewerUserID: number, startDate: any, endDate: any, pageOffSet: number, pageSize: number }) {
    return this.http.post(`${environment.aggBaseUrl}/Interviewer/getcompletedinterviews`, payload)
  }

  getPlatformFee() {
    return this.http.get<any>(`${environment.aggBaseUrl}/Common/getservicechargeforinterview`);
  }

  uploadFreelancerResume(userID: number, file: File) {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.put(`${environment.aggBaseUrl}/Interviewer/uploadfreelancerresume`, formData, {
      params: new HttpParams().set('userID', userID)
    });
  }

  getFreelancerProfile(userID: number) {
    return this.http.get(`${environment.aggBaseUrl}/Interviewer/getfreelancerprofile`, {
      params: new HttpParams().set('userID', userID)
    });
  }

  downloadFreelancerResume(filePath: string) {
    return this.http.get(`${environment.aggBaseUrl}/Interviewer/downloadfreelancerresume`, {
      params: new HttpParams().set('filePath', filePath),
      responseType: 'blob'
    });
  }

  deleteFreelancerResume(userID: number): Observable<any> {
    return this.http.delete<any>(`${environment.aggBaseUrl}/Interviewer/deletefreelancerresume`, {
      params: new HttpParams().set('userID', userID.toString())
    });
  }

  getInterviewCount(externalInterviewerUserId: number, month: number, year: number): Observable<any> {
    const url = `${environment.aggBaseUrl}/Interviewer/getinterviewcount?externalInterviewerUserId=${externalInterviewerUserId}&month=${month}&year=${year}`;
    return this.http.get<any>(url);
  }

  getAvailabilityByUser(): Observable<any> {
    this.loginData = this.userService.getLoginData();
    const url = `${environment.aggBaseUrl}/ScheduleInterview/getavailability?userID=${this.loginData?.companyID ? this.loginData?.userID : this.loginData.user.userID}`;
    return this.http.get<any>(url);
  }

  getinterviewerrating(payload: { userID: number, pageOffSet?: number, pageSize?: number, sortBy?: string }): Observable<any> {
    let params = new HttpParams().set('userID', payload.userID.toString());

    if (payload.pageOffSet !== undefined) {
      params = params.set('pageOffSet', payload.pageOffSet.toString());
    }
    if (payload.pageSize !== undefined) {
      params = params.set('pageSize', payload.pageSize.toString());
    }
    if (payload.sortBy !== undefined) {
      params = params.set('sortBy', payload.sortBy);
    }

    return this.http.get<any>(`${environment.aggBaseUrl}/Interviewer/getinterviewerrating`, { params });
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
  modifiedBy: Date,
  isActive: boolean,
  isDeleted: boolean
}