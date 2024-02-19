import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { Observable } from 'rxjs';
import { CandidatePayload, JobSearcher, SearchJobResponse } from './candidate';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

@Injectable()
export class CandidateService {
    masterData: any;
    loginData: any;
    countryID: any;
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
                this.countryID = this.loginData.user.countryID;
            }
            let initial = localStorage.getItem('hiperbrains-state');
            if (initial) {
                this.masterData = JSON.parse(initial).core.masterData;
                this.skills = this.masterData.skills;
                this.cities = this.masterData.cities;
                this.countries = this.masterData.countries;
            }
        }
        console.log('constructed candidate service', this.masterData);
    }
    getCandidateData(companyID: number | null = null): Observable<CandidatePayload> {
        const url = `${environment.aggBaseUrl}/Candidate/getprofile?userID=${this.loginData.user.userID}`;
        return this.http.get<CandidatePayload>(url);
    }
    getCountryID(): any {
        return this.countryID;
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
    getCountries(): any {
        return this.countries;
    }
    getUserID(): any {
        return this.loginData.user.userID;
    }

    searchJobs(jobSearcherPayload: JobSearcher): Observable<SearchJobResponse> {
        //        `https://hiperbrains-aggregator-dev.azurewebsites.net/api/Candidate/searchjobs`
        const url = `${environment.aggBaseUrl}/Candidate/searchjobs`;
        return this.http.post<SearchJobResponse>(url, jobSearcherPayload);
    }
    getAppliedJobs(userID: number, pageNumber: number, pageSize: number = 1): Observable<SearchJobResponse> {
        // https://hiperbrains-aggregator-dev.azurewebsites.net/api/Candidate/getcandidateappliedjobs?userID=1&pageSize=1&pageNumber=1
        const url = `${environment.aggBaseUrl}/Candidate/getcandidateappliedjobs?userID=${userID}&pageSize=${pageSize}&pageNumber=${pageNumber}`;
        return this.http.get<SearchJobResponse>(url);
    }

    getSavedJobs(userID: number, pageNumber: number, pageSize: number = 1): Observable<SearchJobResponse> {
        // https://hiperbrains-aggregator-dev.azurewebsites.net/api/Candidate/getcandidatesavedjobs?userID=1&pageSize=1&pageNumber=1
        const url = `${environment.aggBaseUrl}/Candidate/getcandidatesavedjobs?userID=${userID}&pageSize=${pageSize}&pageNumber=${pageNumber}`;
        return this.http.get<SearchJobResponse>(url);
    }
}
