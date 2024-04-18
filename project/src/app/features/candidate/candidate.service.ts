import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { BehaviorSubject, Observable, catchError, map, throwError } from 'rxjs';
import { CandidatePayload, JobSearcher, JobStatus, SearchJobResponse } from './candidate';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ISetAvailability } from '../company/models/company.model';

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
                if (this.masterData) {
                    this.skills = this.masterData.skills;
                    this.cities = this.masterData.cities;
                    this.countries = this.masterData.countries;
                }
            }
        }
        console.log('constructed candidate service', this.masterData);
    }
    getCandidateData(companyID: number | null = null): Observable<CandidatePayload> {
        const url = `${environment.aggBaseUrl}/Candidate/getprofile?userID=${this.loginData?.user?.userID}`;
        return this.http.get<CandidatePayload>(url);
    }

    getAvailabilityByUser() {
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
    getUserCity(): any {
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
    getUserMobile(): any {
        return this.loginData.user.mobile;
    }
    getFullName(): any {
        return this.loginData.user.firstName + ' ' + this.loginData.user.lastname;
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



    postCandidateSkills(body: any) {
        // const url = `${environment.aggBaseUrl}/Candidate/getprofile?userID=${candidateId}`;
        const url = `${environment.aggBaseUrl}/Candidate/createskills`;
        return this.http.post(url, body);
    }


    postCandidateEmployment(body: any) {
        console.log(body);

        const url = `${environment.aggBaseUrl}/Candidate/createemployments`;
        return this.http.post(url, body);
    }

    postCandidateEducations(body: any) {
        const url = `${environment.aggBaseUrl}/Candidate/createeducations`;
        return this.http.post(url, body);
    }

    postCandidateWorkpermits(body: any) {
        const url = `${environment.aggBaseUrl}/Candidate/createworkpermits`;
        return this.http.post(url, body);
    }

    postCandidatejobpreference(body: any) {
        const url = `${environment.aggBaseUrl}/Candidate/createjobpreference`;
        return this.http.post(url, body);
    }


    putCandidateSkills(body: any) {
        // const url = `${environment.aggBaseUrl}/Candidate/getprofile?userID=${candidateId}`;
        const url = `${environment.aggBaseUrl}/Candidate/updateskills`;
        return this.http.put(url, body);
    }

    putCandidatebasicDetails(body: any) {
        // const url = `${environment.aggBaseUrl}/Candidate/getprofile?userID=${candidateId}`;
        const url = `${environment.aggBaseUrl}/Candidate/update`;
        return this.http.put(url, body);
    }

    updateCompanyUserProfile(user: any, userId: any): Observable<any> {

        const formData = new FormData();
        formData.append('file', user[0]);
        return this.http.post<any>(`${environment.aggBaseUrl}/Company/uploaduserlogo?userID=${userId}`, formData);
    }




    putCandidateEmployment(body: any) {
        const url = `${environment.aggBaseUrl}/Candidate/updateemployments`;
        return this.http.put(url, body);
    }

    putCandidateEducations(body: any) {
        const url = `${environment.aggBaseUrl}/Candidate/updateeducations`;
        return this.http.put(url, body);
    }

    putCandidateWorkpermits(body: any) {
        const url = `${environment.aggBaseUrl}/Candidate/updateworkpermit`;
        return this.http.put(url, body);
    }

    putCandidatejobpreference(body: any) {
        const url = `${environment.aggBaseUrl}/Candidate/updatejobpreference`;
        return this.http.put(url, body);
    }


    deleteCandidateSkills(body: any) {
        const url = `${environment.aggBaseUrl}/Candidate/deleteskill?userSkillID=${body}`;
        return this.http.delete(url);
    }


    deleteCandidateEmployment(body: any) {
        const url = `${environment.aggBaseUrl}/Candidate/deleteemployment?userEmploymentID=${body}`;
        return this.http.delete(url);
    }

    deleteCandidateEducations(body: any) {
        const url = `${environment.aggBaseUrl}/Candidate/deleteeducation?userEducationID=${body}`;
        return this.http.delete(url);
    }

    deleteCandidateWorkpermits(body: any) {
        const url = `${environment.aggBaseUrl}/Candidate/deleteworkpermit?userWorkPermitID=${body}`;
        return this.http.delete(url);
    }

    deleteCandidatejobpreference(body: any) {
        const url = `${environment.aggBaseUrl}/Candidate/deletejobpreference?userJobPreferenceID=${body}`;
        return this.http.delete(url);
    }

    uploadCanddiateResume(userID: number, files: any) {
        const formData = new FormData();
        console.log(files);

        formData.append('file', files);
        return this.http.put<any>(`${environment.aggBaseUrl}/Candidate/uploadresume?userID=${userID}`, formData)
    }

    getAvailabilityRedirect(token?: any) {
        const url = `${environment.aggBaseUrl}/ScheduleInterview/getuseravailability?token=${token}`;
        return this.http.get<any>(url)
    }

    setAvailability(payload: ISetAvailability) {
        const url = `${environment.aggBaseUrl}/ScheduleInterview/setavailability`;
        return this.http.post<any>(url, payload);
    }


    setAvailabilityRedirect(payload: ISetAvailability) {
        const url = `${environment.aggBaseUrl}/ScheduleInterview/setuseravailability`;
        return this.http.post<any>(url, payload);
    }

    getCandidateAvailability() {
        const url = `${environment.aggBaseUrl}/ScheduleInterview/getavailability?userID=${this.loginData?.companyID ? this.loginData?.companyID : this.loginData.user.userID}`;
        return this.http.get(url);
    }

    validateAddress(street: string, city: string, country: string, postalCode: string): Observable<any> {
        const query = `${encodeURIComponent(street)},${encodeURIComponent(city)},${encodeURIComponent(country)},${encodeURIComponent(postalCode)}`;
        const url = `https://nominatim.openstreetmap.org/search?q=${query}&format=json&addressdetails=1`;

        return this.http.get<any[]>(url).pipe(
            catchError(error => {
                console.error('Error validating address:', error);
                return throwError('Address validation failed');
            })
        );
    }
}
