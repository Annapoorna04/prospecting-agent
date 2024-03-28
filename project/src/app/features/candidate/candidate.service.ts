import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { BehaviorSubject, Observable, map } from 'rxjs';
import { CandidatePayload, JobSearcher, JobStatus, SearchJobResponse } from './candidate';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

@Injectable()
export class CandidateService {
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
                if(this.masterData){
                this.skills = this.masterData.skills;
                this.cities = this.masterData.cities;
                this.countries = this.masterData.countries;
                }
            }
        }
        console.log('constructed candidate service', this.masterData);
    }
    getCandidateData(companyID: number | null = null): Observable<CandidatePayload> {
        const url = `${environment.aggBaseUrl}/Candidate/getprofile?userID=${this.loginData.user.userID}`;
        return this.http.get<CandidatePayload>(url);
    }
    
    getAvailabilityByUser(){
        const url = `${environment.aggBaseUrl}/ScheduleInterview/getavailability?userID=${this.loginData.user.userID}`;
        return this.http.get<CandidatePayload>(url);
    }

    getCandidateDataById(candidateId: number): Observable<CandidatePayload> {
        const url = `${environment.aggBaseUrl}/Candidate/getprofile?userID=${candidateId}`;
        return this.http.get<CandidatePayload>(url);
    }
    getCountryID(): any {
        return this.loginData.user.countryID;
    }
    getUserCity():any{
        return this.loginData.userDetail.address;
    }
    getSkills(): any {
        return this.skills;
    }
    getUserState(): any {
        return this.loginData.userDetail.stateID;
    }
    getCities(): any {
        return this.cities;
    }
    getUserMobile():any {
        return this.loginData.user.mobile;
    }
    getFullName(): any{
        return this.loginData.user.firstName +' ' + this.loginData.user.lastname;
    }

    getCountries(): any {
        return this.countries;
    }
    getUserID(): any {
        return this.loginData.user.userID;
    }
    getUserEmail(): any {
        return this.loginData.user.email;
    }

    searchJobs(jobSearcherPayload: JobSearcher): Observable<SearchJobResponse> {
        const url = `${environment.aggBaseUrl}/Candidate/searchjobs`;
        return this.http.post<SearchJobResponse>(url, jobSearcherPayload);
    }
    getAppliedJobs(userID: number, pageNumber: number, pageSize: number = 8): Observable<SearchJobResponse> {
        const url = `${environment.aggBaseUrl}/Candidate/getcandidateappliedjobs?userID=${userID}&pageSize=${pageSize}&pageNumber=${pageNumber}`;
        return this.http.get<SearchJobResponse>(url);
    }

    getSavedJobs(userID: number, pageNumber: number, pageSize: number = 8): Observable<SearchJobResponse> {
        const url = `${environment.aggBaseUrl}/Candidate/getcandidatesavedjobs?userID=${userID}&pageSize=${pageSize}&pageNumber=${pageNumber}`;
        return this.http.get<SearchJobResponse>(url);
    }
    deleteSavedJob(userSavedJobPostID: number | undefined): Observable<SearchJobResponse> {
        const url = `${environment.aggBaseUrl}/Candidate/deletecandidatesavedjobs?usersavedjobpostD=${userSavedJobPostID}`;
        return this.http.delete<SearchJobResponse>(url);
    }
    applyJob(jobStatus: JobStatus): Observable<JobStatus> {
        const url = `${environment.aggBaseUrl}/Candidate/createcandidatejobapplied`;
        return this.http.post<any>(url, jobStatus).pipe(
            map(res => res.data)
        );
    }
    saveJob(jobStatus: JobStatus): Observable<any> {
        const url = `${environment.aggBaseUrl}/Candidate/createcandidatesavedjob`;
        return this.http.post<any>(url, jobStatus).pipe(
            map(res => res.data)
        );
    }
}
