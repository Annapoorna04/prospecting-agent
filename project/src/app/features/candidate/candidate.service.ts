import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { Observable, catchError, map, mergeMap, take, throwError } from 'rxjs';
import { CandidatePayload, CandidateInvitationResponse, JobSearcher, JobStatus, SearchJobResponse } from './candidate';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ISetAvailability } from '../company/models/company.model';
import { DateTime } from 'luxon';

import { UserService } from '../../shared/services/user.service';
import { Store, select } from '@ngrx/store';
import { selectMasterData } from '../../core/store/master-data/master-data.selectors';
import { IAppState } from '../../core/store/core.state';
import { masterIDFields } from '../../shared/pipes/id-to-name-converter.pipe';
@Injectable()
export class CandidateService {
    masterData: any;
    loginData: any;
    skills: any;
    cities: any;
    countries: any;
    currentTiemZone: any

    // Best-match cache (per user + filters + page)
    private bestMatchCache = new Map<string, { expiresAt: number; response: SearchJobResponse }>();
    private readonly BEST_MATCH_TTL_MS = 600000; // 10 minutes
    
    // Track locally applied jobs to preserve state across component recreations
    private locallyAppliedJobIds = new Set<number>();

    weekDays = [
        { name: 'Monday', code: 'MON', value: 0 },
        { name: 'Tuesday', code: 'TUE', value: 1 },
        { name: 'Wednesday', code: 'WED', value: 2 },
        { name: 'Thursday', code: 'THU', value: 3 },
        { name: 'Friday', code: 'FRI', value: 4 },
        { name: 'Saturday', code: 'SAT', value: 5 },
        { name: 'Sunday', code: 'SUN', value: 6 }
    ]

    constructor(private http: HttpClient, @Inject(PLATFORM_ID) private platformId: Object,
        public store: Store<IAppState>,
        private userService: UserService) {
        this.initializeVariables();
        this.currentTiemZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    }
    initializeVariables() {
        if (isPlatformBrowser(this.platformId)) {
            this.loginData = this.userService.getLoginData()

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
    }
    getCandidateData(companyID: number | null = null): Observable<CandidatePayload> {
        this.loginData = this.userService.getLoginData()
        const userID = this.loginData?.user?.userID;

        if (!userID) {
            return throwError(() => new Error('Missing user ID while fetching candidate profile.'));
        }

        const url = `${environment.aggBaseUrl}/Candidate/getprofile?userID=${userID}`;
        return this.http.get<CandidatePayload>(url);
    }
    retrieveIDVerificationStatus(payload: { userID: number }) {
        return this.http.post(`${environment.aggBaseUrl}/Payment/RetrieveIDVerificationStatus`, null, {
            params: { userID: payload.userID }
        });
    }
    getInterviewerData(companyID: number | null = null): Observable<CandidatePayload> {
        this.loginData = this.userService.getLoginData()
        const userID = this.loginData?.user?.userID;

        if (!userID) {
            return throwError(() => new Error('Missing user ID while fetching interviewer profile.'));
        }

        const url = `${environment.aggBaseUrl}/Interviewer/getprofile?userID=${userID}`;
        return this.http.get<CandidatePayload>(url);
    }

    getAvailabilityByUser() {
        this.loginData = this.userService.getLoginData()

        const url = `${environment.aggBaseUrl}/ScheduleInterview/getavailability?userID=${this.loginData.user.userID}`;
        return this.http.get<CandidatePayload>(url);
    }

    getCandidateDataById(candidateId: number): Observable<CandidatePayload> {
        const url = `${environment.aggBaseUrl}/Candidate/getprofile?userID=${candidateId}`;
        return this.http.get<CandidatePayload>(url);
    }



    getCountryID(): any {
        return this.loginData?.user?.countryID;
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
        return this.loginData?.user?.userID;
    }
    getUserEmail(): any {
        return this.loginData.user.email;
    }

    searchJobs(jobSearcherPayload: JobSearcher): Observable<SearchJobResponse> {
        const url = `${environment.aggBaseUrl}/Candidate/searchjobs`;
        return this.http.post<SearchJobResponse>(url, jobSearcherPayload);
    }

    searchJobsClient(jobSearcherPayload: JobSearcher): Observable<SearchJobResponse> {
        const url = `${environment.aggBaseUrl}/Candidate/jobs`;
        return this.http.post<SearchJobResponse>(url, jobSearcherPayload);
    }

    searchjobswithparam(jobSearcherPayload: JobSearcher): Observable<SearchJobResponse> {
        const url = `${environment.aggBaseUrl}/Candidate/searchjobswithparam`;
        return this.http.post<SearchJobResponse>(url, jobSearcherPayload);
    }

    searchPostedJWithParamForJobMatches(jobSearcherPayload: JobSearcher): Observable<SearchJobResponse> {
        const url = `${environment.aggBaseUrl}/Candidate/searchPostedJWithParamForJobMatches`;
        return this.http.post<SearchJobResponse>(url, jobSearcherPayload);
    }

    private buildBestMatchCacheKey(payload: any): string {
        const keyObj = {
            u: payload.userID,
            c: (payload.cityID || []).slice().sort(),
            p: payload.pageOffSet || 1,
            min: payload.minSalary || 0,
            max: payload.maxSalary || null,
            jp: (payload.jobPostedTime || '6months').toString().toLowerCase(),
            s: (payload.sortBy || 'matchPercentage').toString().toLowerCase(),
            o: (payload.sortOrder || 'desc').toString().toLowerCase(),
            q: (payload.searchParam || '').toString().trim()
        };
        return 'bm:' + JSON.stringify(keyObj);
    }

    searchBestMatchWithCache(jobSearcherPayload: JobSearcher): Observable<SearchJobResponse> {
        const isBestMatch = (jobSearcherPayload as any).sortBy && ((jobSearcherPayload as any).sortBy as string).toLowerCase() === 'matchpercentage';
        if (!isBestMatch) {
            return this.searchPostedJWithParamForJobMatches(jobSearcherPayload);
        }
        const key = this.buildBestMatchCacheKey(jobSearcherPayload as any);
        const now = Date.now();
        const cached = this.bestMatchCache.get(key);
        if (cached && cached.expiresAt > now) {
            return new Observable<SearchJobResponse>(sub => { sub.next(cached.response); sub.complete(); });
        }
        return this.searchPostedJWithParamForJobMatches(jobSearcherPayload).pipe(
            map((res) => {
                // store only successful responses
                if (res?.success) {
                    this.bestMatchCache.set(key, { expiresAt: now + this.BEST_MATCH_TTL_MS, response: res });
                    // Basic LRU-like trim
                    if (this.bestMatchCache.size > 100) {
                        const first = this.bestMatchCache.keys().next().value;
                        if (first) {
                            this.bestMatchCache.delete(first);
                        }
                    }
                }
                return res;
            })
        );
    }

    searchPostedJWithParamAppliedJobsOnly(jobSearcherPayload: JobSearcher): Observable<SearchJobResponse> {
        const url = `${environment.aggBaseUrl}/Candidate/searchPostedJWithParamAppliedJobsOnly`;
        return this.http.post<SearchJobResponse>(url, jobSearcherPayload);
    }


    // getAppliedJobs(userID: number, pageNumber: number, pageSize: number = 8): Observable<SearchJobResponse> {
    //     const url = `${environment.aggBaseUrl}/Candidate/getcandidateappliedjobs?userID=${userID}&pageSize=${pageSize}&pageNumber=${pageNumber}`;
    //     return this.http.get<SearchJobResponse>(url);
    // }

    getAppliedJobs(payload: any): Observable<SearchJobResponse> {
        const url = `${environment.aggBaseUrl}/Candidate/getcandidateappliedjobs`;
        return this.http.post<SearchJobResponse>(url, payload);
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
            map(res => {
                // Track this job as locally applied to preserve state across component recreations
                if (res?.data?.jobAppliedID && jobStatus.jobPostID) {
                    this.locallyAppliedJobIds.add(jobStatus.jobPostID);
                }
                return res.data;
            })
        );
    }

    /**
     * Check if a job was applied locally (in this session)
     * This helps preserve applied state even when API returns stale cached data
     */
    isJobLocallyApplied(jobPostID: number): boolean {
        return this.locallyAppliedJobIds.has(jobPostID);
    }

    /**
     * Clear locally applied jobs (useful for logout or session reset)
     */
    clearLocallyAppliedJobs(): void {
        this.locallyAppliedJobIds.clear();
    }
    saveJob(jobStatus: JobStatus): Observable<any> {
        const url = `${environment.aggBaseUrl}/Candidate/createcandidatesavedjob`;
        return this.http.post<any>(url, jobStatus).pipe(
            map(res => res.data)
        );
    }



    postCandidateSkills(body: any) {
        const url = `${environment.aggBaseUrl}/Candidate/createskills`;
        return this.http.post(url, body);
    }


    postCandidateEmployment(body: any) {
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
        const url = `${environment.aggBaseUrl}/Candidate/updateskills`;
        return this.http.put(url, body);
    }

    putCandidatebasicDetails(body: any) {
        const url = `${environment.aggBaseUrl}/Candidate/update`;
        return this.http.put(url, body);
    }

    putInterviewerbasicDetails(body: any) {
        const url = `${environment.aggBaseUrl}/Interviewer/update`;
        return this.http.put(url, body);
    }



    postInterviewerSkills(body: any) {
        const url = `${environment.aggBaseUrl}/Interviewer/createskills`;
        return this.http.post(url, body);
    }


    postInterviewerEmployment(body: any) {

        const url = `${environment.aggBaseUrl}/Interviewer/createemployments`;
        return this.http.post(url, body);
    }

    postInterviewerEducations(body: any) {
        const url = `${environment.aggBaseUrl}/Interviewer/createeducations`;
        return this.http.post(url, body);
    }

    postInterviewerWorkpermits(body: any) {
        const url = `${environment.aggBaseUrl}/Interviewer/createworkpermits`;
        return this.http.post(url, body);
    }

    postInterviewerjobpreference(body: any) {
        const url = `${environment.aggBaseUrl}/Interviewer/createpreference`;
        return this.http.post(url, body);
    }

    postInterviewerBankingDetails(body: any) {
        const url = `${environment.aggBaseUrl}/Interviewer/createbankdetails`;
        return this.http.post(url, body);
    }


    putInterviewerSkills(body: any) {
        const url = `${environment.aggBaseUrl}/Interviewer/updateskills`;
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

    putInterviewerBankingDetails(body: any) {
        const url = `${environment.aggBaseUrl}/Interviewer/updatebankdetails`;
        return this.http.put(url, body);
    }


    putInterviewerEmployment(body: any) {
        const url = `${environment.aggBaseUrl}/Interviewer/updateemployments`;
        return this.http.put(url, body);
    }

    putInterviewerEducations(body: any) {
        const url = `${environment.aggBaseUrl}/Interviewer/updateeducations`;
        return this.http.put(url, body);
    }

    putInterviewerWorkpermits(body: any) {
        const url = `${environment.aggBaseUrl}/Interviewer/updateworkpermit`;
        return this.http.put(url, body);
    }

    putInterviewerjobpreference(body: any) {
        const url = `${environment.aggBaseUrl}/Interviewer/updatepreference`;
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

    deleteInterviewerSkills(body: any, userProfileID: any) {
        const url = `${environment.aggBaseUrl}/Interviewer/deleteskills`;
        let params = new HttpParams()
            .set('userSkillID', body)
            .set('userProfileID', userProfileID.toString()); // Ensure params are strings

        return this.http.delete(url, { params });
    }

    deleteInterviewerEmployment(body: any) {
        const url = `${environment.aggBaseUrl}/Interviewer/deleteintervieweremployment?userEmploymentID=${body}`;
        return this.http.delete(url);
    }

    deleteInterviewerWorkpermits(body: any) {
        const url = `${environment.aggBaseUrl}/Interviewer/deleteworkpermit?userWorkPermitID=${body}`;
        return this.http.delete(url);
    }

    deleteInterviewerjobpreference(body: any) {
        const url = `${environment.aggBaseUrl}/Interviewer/deleteinterviewerpreference?interviewPreferenceId=${body}`;
        return this.http.delete(url);
    }

    deleteInterviewerBankingDetails(body: any) {
        const url = `${environment.aggBaseUrl}/Interviewer/deletebankdetails?interviewerBankDetailID=${body}`;
        return this.http.delete(url);
    }

    uploadCanddiateResume(userID: number, files: any) {
        const formData = new FormData();
        formData.append('file', files);
        return this.http.put<any>(`${environment.aggBaseUrl}/Candidate/uploadresume?userID=${userID}`, formData)
    }

    getAvailabilityRedirect(token?: any) {
        const url = `${environment.aggBaseUrl}/ScheduleInterview/getuseravailability?token=${token}`;
        return this.http.get<any>(url).pipe(
            map(response => {
                let result = this.remove12Data(response)
                let data12 = result.data12
                result = this.getCurrentTimezoneDateTime(response)
                let finalResult: any = { data: result }
                finalResult = { data: this.mergeSameDateData(finalResult) }
                finalResult.data12 = data12
                finalResult.data = this.cleanAndMergeAvailability(finalResult.data)
                return finalResult;
            })
        );
    }

    setAvailability(payload: ISetAvailability) {
        let temp: any
        if (!payload?.dataChangedToUtc) {
            let originalTemp = JSON.parse(JSON.stringify(payload))
            temp = this.ChangeToUTC(payload)
            temp = { ...originalTemp, ...temp }
            temp.userID = `${this.loginData?.companyID ? this.loginData?.userID : this.loginData.user.userID}`
        } else {
            payload.userID = Number(`${this.loginData?.companyID ? this.loginData?.userID : this.loginData.user.userID}`)
        }
        const url = `${environment.aggBaseUrl}/ScheduleInterview/setavailability`;
        return this.http.post<any>(url, payload?.dataChangedToUtc ? payload : temp);
    }


    setAvailabilityRedirect(payload: ISetAvailability) {
        let originalTemp = JSON.parse(JSON.stringify(payload))
        let temp: any = this.ChangeToUTC(payload)
        temp = { ...originalTemp, ...temp }
        const url = `${environment.aggBaseUrl}/ScheduleInterview/setuseravailability`;
        return this.http.post<any>(url, temp);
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


    getCandidateAvailability(id?: any) {
        this.loginData = this.userService.getLoginData()
        const url = `${environment.aggBaseUrl}/ScheduleInterview/getavailability?userID=${id ? id : this.loginData?.companyID ? this.loginData?.userID : this.loginData.user?.userID}`;
        return this.http.get(url).pipe(
            map(response => {
                let result = this.remove12Data(response)
                let data12 = result.data12
                result = this.getCurrentTimezoneDateTime(response)
                let finalResult: any = { data: result }
                finalResult = { data: this.mergeSameDateData(finalResult) }
                finalResult.data12 = data12
                finalResult.data = this.cleanAndMergeAvailability(finalResult.data)
                return finalResult;
            })
        );
    }


    getValue(value: any, idType: any) {
        let transformedValue = '';
        return this.store.pipe(
            select(selectMasterData),
            map(masterData => {
                if (value) {
                    switch (idType) {
                        case masterIDFields.countryID:
                            transformedValue = masterData?.countries?.find(c => c.countryID === value)?.countryName ?? '';
                            break;
                        case masterIDFields.stateID:
                            transformedValue = masterData?.states?.find(c => c.stateID === value)?.stateName ?? '';
                            break;
                        case masterIDFields.cityID:
                            transformedValue = masterData?.cities?.find(c => c.cityID === value)?.cityName ?? '';
                            break;
                        case masterIDFields.industryID:
                            transformedValue = masterData?.industries?.find(c => c.industryID === value)?.industryName ?? '';
                            break;
                        case masterIDFields.departmentID:
                            transformedValue = masterData?.departments?.find(c => c.departmentID === value)?.departmentName ?? '';
                            break;
                        case masterIDFields.companySizeID:
                            transformedValue = masterData?.companySizes?.find(c => c.companySizeID === value)?.companySizeName ?? '';
                            break;
                        case masterIDFields.companyRevenueID:
                            transformedValue = masterData?.companyRevenues?.find(c => c.companyRevenueID === value)?.companyRevenueName ?? '';
                            break;
                        case masterIDFields.roleID:
                            transformedValue = masterData?.roles?.find(c => c.roleID === value)?.roleName ?? '';
                            break;
                        case masterIDFields.industryRoleID:
                            transformedValue = masterData?.industryRoles?.find(c => c.industryRoleID === value)?.industryRoleName ?? '';
                            break;
                        case masterIDFields.skillID:
                            transformedValue = masterData?.skills?.find(c => c.skillID === value)?.skillName ?? '';
                            break;
                        case masterIDFields.degreeID:
                            transformedValue = masterData?.degrees?.find(c => c.degreeID === value)?.degreeName ?? '';
                            break;
                        case masterIDFields.interviewTypeID:
                            transformedValue = masterData?.interviewTypes?.find(c => c.interviewTypeID === value)?.interviewTypeName ?? '';
                            break;
                        case masterIDFields.jobTypeID:
                            transformedValue = masterData?.jobTypes?.find(c => c.jobTypeID === value)?.jobTypeName ?? '';
                            break;
                        default:
                            break;
                    }
                }
                return transformedValue;
            }),
            take(1)
        );
    }


    getInterviewerAndAvailability(payload: any) {
        const url = `${environment.aggBaseUrl}/ScheduleInterview/GetUserAvailabilityFilter`;

        let params = new HttpParams()
            .set('start', this.formatDate(payload.start))
            .set('end', this.formatDate(payload.end))
            .set('JobPostID', (payload.JobPostID))
            .set('Round', (payload.Round))
            .set('CompanyID', (payload.CompanyID))
            .set('PageOffSet', (payload.PageOffSet))
            .set('PageSize', (payload.PageSize))
            .set('score', (payload.score ? payload.score : 0))
            .set('name', payload.name)

        return this.http.get(url, { params }).pipe(
            mergeMap(async (response: any) => {
                let resolvedData = response.data.availableUsers
                let UpdatedData: any = []
                resolvedData.forEach((rdata: any, index: any) => {
                    let userProfile = rdata.userProfiles
                    let result: any = this.remove12Data({ data: rdata })
                    let data12 = result.data12
                    result = this.getCurrentTimezoneDateTime(result)
                    let finalResult = { data: result }
                    let daataaa = this.mergeSameDateData(finalResult)
                    UpdatedData.push({
                        userAvailabilityDateTime: daataaa.userAvailabilityDateTime,
                        userAvailabilityDayTime: daataaa.userAvailabilityDayTime,
                        userProfiles: userProfile,
                        data12: data12,
                        score: rdata.score,
                        hourlyRate: rdata.hourlyRate,
                        isExternalInterviewer: rdata.isExternalInterviewer,
                    })
                })
                return { data: UpdatedData, totalCount: response.data.totalCount, totalPage: response.data.totalPage };
            })
        );
    }

    convertToStartOfDay(dateString: string): string {
        const date = new Date(dateString);
        const startOfDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
        return startOfDay.toISOString();
    }

    getInterviewerDatabyId(interviewerId: number): Observable<CandidatePayload> {
        const url = `${environment.aggBaseUrl}/Interviewer/getprofile?userID=${interviewerId}`;
        return this.http.get<CandidatePayload>(url);
    }

    formatDate(dateStr: string): string {
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) {
            throw new Error('Invalid date format');
        }
        const day = ('0' + date.getDate()).slice(-2);
        const month = ('0' + (date.getMonth() + 1)).slice(-2);
        const year = date.getFullYear();
        return `${year}-${month}-${day}`;
    }

    remove12Data(data: any) {
        let data12: any = []
        let temp: any = <any>{}
        let newDataWeek = data?.data.userAvailabilityDayTime.map((e: any, index: any) => {
            let fo = { ...e }
            if (fo?.availabilityTimeDTO.length > 0) {
                fo?.availabilityTimeDTO.forEach((dat: any, innerInd: any) => {
                    if (dat?.startTime == "12:00 AM" && dat?.endTime == "12:00 AM") {
                        fo?.availabilityTimeDTO.splice(innerInd, 1)
                    }
                })
                return fo
            }
        })
        newDataWeek = newDataWeek.filter((e: any, index: any) => {
            return e?.availabilityTimeDTO.length > 0
        })


        let newData = data?.data.userAvailabilityDateTime.map((e: any, index: any) => {
            let fo = { ...e }
            if (fo?.availabilityTimeDTO.length > 0) {
                fo?.availabilityTimeDTO.forEach((dat: any, innerInd: any) => {
                    if ((dat?.startTime == "12:00 AM" || dat?.startTime == "12:00 PM") && (dat?.endTime == "12:00 AM" || dat?.endTime == "12:00 PM")) {
                        data12.push(JSON.parse(JSON.stringify(fo)))
                        fo?.availabilityTimeDTO.splice(innerInd, 1)
                    }
                })
                return fo
            }
        })

        newData = newData.filter((e: any, index: any) => {
            return e?.availabilityTimeDTO.length > 0
        })


        temp.userAvailabilityDayTime = newDataWeek
        temp.userAvailabilityDateTime = newData
        return { data: temp, data12: data12 }
    }

    mergeSameDateData(data: any) {
        const temp = { ...data?.data };

        // Normalize date to 'YYYY-MM-DD'
        temp.userAvailabilityDateTime = temp.userAvailabilityDateTime.map((entry: any) => {
            const dateObj = new Date(entry.date);
            const normalizedDate = dateObj.toISOString().split('T')[0]; // YYYY-MM-DD
            return {
                ...entry,
                date: normalizedDate,
            };
        });

        // Group by normalized date
        const grouped = this.groupObjectsByDate(temp.userAvailabilityDateTime) as any[][];

        // Merge availabilityTimeDTO arrays for the same date
        temp.userAvailabilityDateTime = grouped.map((group: any[]) => {
            const [firstEntry] = group;
            return {
                date: firstEntry.date,
                availabilityTimeDTO: group.flatMap(e => e.availabilityTimeDTO),
            };
        });

        // Apply time filtering
        temp.userAvailabilityDateTime.forEach((entry: any) => {
            entry.availabilityTimeDTO = this.filterAvailabilityTimes(entry.availabilityTimeDTO);
        });

        return temp;
    }


    filterAvailabilityTimes(times: any): any {
        const timeMap = new Map<string, any>();
        times.forEach((time: any) => {
            const key = `${time.startTime}-${time.endTime}`;
            if (!timeMap.has(key)) {
                timeMap.set(key, []);
            }
            timeMap.get(key)?.push(time);
        });
        const filteredTimes: any = [];
        timeMap.forEach(group => {
            if (group.length > 1) {
                const scheduledTimes = group.filter((time: any) => time.isInterviewScheduled);
                if (scheduledTimes.length > 0) {
                    filteredTimes.push(scheduledTimes[0]);
                } else {
                    filteredTimes.push(group[0]);
                }
            } else {
                filteredTimes.push(group[0]);
            }
        });

        return filteredTimes;
    }
    groupObjectsByDate(array: any) {
        const grouped: any = {};
        array.forEach((obj: any) => {
            const date = obj.date.split('T')[0];
            if (!grouped[date]) {
                grouped[date] = [];
            }
            grouped[date].push(obj);
        });

        return Object.values(grouped);
    }

    getCurrentTimezoneDateTime(data: any) {
        const temp = data.data ? data.data : data;

        const result: any = {
            userAvailabilityDateTime: [],
            userAvailabilityDayTime: []
        };

        // Handle specific date-time availability
        temp.userAvailabilityDateTime?.forEach((e: any) => {
            const baseDate = DateTime.fromISO(e.date); // assuming ISO string
            const fo: any = { date: e.date, availabilityTimeDTO: [] };

            e.availabilityTimeDTO?.forEach((te: any) => {
                if (te?.startTime === te?.endTime) return;

                let startTime = this.roundTime(this.convertToTargetTimeZone(te.startTime));
                let endTime = this.roundTime(this.convertToTargetTimeZone(te.endTime));

                const innerFo: any = {
                    startTime,
                    isInterviewScheduled: te?.isInterviewScheduled,
                    interviewScheduleID: te?.interviewScheduleID,
                    interviewScheduleTitle: te?.interviewScheduleTitle,
                    companyName: te?.companyName,
                    interviewStatus: te?.interviewStatus,
                    interviewType: te?.interviewType,
                    jobPostTitle: te?.jobPostTitle
                };

                if (te.endTime === '12:00 AM' || this.checkTime(startTime, endTime)) {
                    innerFo.endTime = startTime;

                    const nextDay = baseDate.plus({ days: 1 }).toUTC().toISO();
                    result.userAvailabilityDateTime.push({
                        date: nextDay,
                        availabilityTimeDTO: [{ ...innerFo, startTime, endTime }]
                    });

                } else {
                    innerFo.endTime = endTime;
                    fo.availabilityTimeDTO.push(innerFo);
                }
            });

            if (fo.availabilityTimeDTO.length > 0) {
                result.userAvailabilityDateTime.push(fo);
            }
        });

        // Handle recurring day-based availability
        temp.userAvailabilityDayTime?.forEach((e: any) => {
            const fo: any = { day: e.day, availabilityTimeDTO: [] };
            let dayIndex = this.weekDays.findIndex(day => day.name === e.day);
            dayIndex = dayIndex === 6 ? 0 : dayIndex + 1; // Wrap Sunday to Monday

            e.availabilityTimeDTO?.forEach((te: any) => {
                if (te?.startTime === te?.endTime) return;

                let startTime = this.roundTime(this.convertToTargetTimeZone(te.startTime));
                let endTime = this.roundTime(this.convertToTargetTimeZone(te.endTime));

                const innerFo: any = { startTime };

                if (te.endTime === '12:00 AM' || this.checkTime(startTime, endTime)) {
                    innerFo.endTime = startTime;

                    const nextDay = this.weekDays[dayIndex].name;
                    result.userAvailabilityDayTime.push({
                        day: nextDay,
                        availabilityTimeDTO: [{ startTime, endTime }]
                    });

                } else {
                    innerFo.endTime = endTime;
                    fo.availabilityTimeDTO.push(innerFo);
                }
            });

            if (fo.availabilityTimeDTO.length > 0) {
                result.userAvailabilityDayTime.push(fo);
            }
        });

        return result;
    }



    roundTime(time: string): string {
        let dt = DateTime.fromFormat(time, 'h:mm a');
        if (!dt.isValid) dt = DateTime.fromFormat(time, 'hh:mm a');
        if (!dt.isValid) return time;

        const roundedMinutes = Math.ceil(dt.minute / 5) * 5;
        dt = dt.set({ minute: 0, second: 0, millisecond: 0 }).plus({ minutes: roundedMinutes });
        return dt.toFormat('hh:mm a');
    }

    convertToTargetTimeZone(time: string) {
        const formats = time.includes(':') ? ['h:mm', 'h:mm a'] : ['h', 'h a'];
        let timeUTC: any;
        for (const format of formats) {
            timeUTC = DateTime.fromFormat(time, format, { zone: 'UTC' });
            if (timeUTC.isValid) {
                break;
            }
        }
        if (!timeUTC.isValid) {
            return null;
        }
        let convertedTime = timeUTC.setZone(this.currentTiemZone).toFormat('h:mm a');
        return convertedTime;
    }

    checkTime(start: any, end: any) {
        if (end.trim() === '12:00 AM') {
            return false;
        }

        const parse = (t: string) => {
            let d = DateTime.fromFormat(t, 'h:mm a');
            if (!d.isValid) d = DateTime.fromFormat(t, 'hh:mm a');
            if (!d.isValid) d = DateTime.fromFormat(t, 'HH:mm');
            return d;
        };
        const startTime = parse(start);
        const endTime = parse(end);

        if (!startTime.isValid || !endTime.isValid) return false;
        return startTime > endTime;
    }

    generateTimeArray(): { name: string, value: string }[] {
        const times: { name: string, value: string }[] = [];

        for (let h = 0; h < 24; h++) {
            const hour24 = h;
            const hour = (hour24 < 10) ? '0' + hour24 : hour24; // Add leading zero if hour is less than 10
            times.push({ name: `${hour}:00`, value: `${hour24}:00` });
        }
        return times;
    }


    ChangeToUTC(data: any) {
        let temp = data

        temp.userAvailabilityDateTime = temp.userAvailabilityDateTime.map((e: any, index: any) => {
            let fo = { ...e }
            if (fo.date) {
                const dt = typeof fo.date === 'string' ? DateTime.fromISO(fo.date) : DateTime.fromJSDate(fo.date);
                fo.date = dt.isValid ? dt.toFormat("yyyy-MM-dd'T'HH:mm:ss'Z'") : fo.date;
            }
            return fo
        })
        let result = this.getCurrentTimezoneDateTimeset(temp)
        let finalResult: any = this.mergeSameDateDataSet(result)
        return finalResult
    }


    cleanAndMergeAvailability(data: any): any {
        let temp: any = JSON.parse(JSON.stringify(data));

        // Remove entries with empty availabilityTimeDTO arrays in userAvailabilityDateTime
        temp.userAvailabilityDateTime = temp.userAvailabilityDateTime.filter((entry: any) => {
            return entry.availabilityTimeDTO.length > 0;
        });

        // Remove entries with empty availabilityTimeDTO arrays in userAvailabilityDayTime
        temp.userAvailabilityDayTime = temp.userAvailabilityDayTime.filter((entry: any) => {
            return entry.availabilityTimeDTO.length > 0;
        });

        // Merge availabilityTimeDTO arrays with the same day in userAvailabilityDayTime
        let mergedDayTime: any = {};
        temp.userAvailabilityDayTime.forEach((entry: any) => {
            const day = entry.day;
            if (!mergedDayTime[day]) {
                mergedDayTime[day] = [];
            }
            mergedDayTime[day] = mergedDayTime[day].concat(entry.availabilityTimeDTO);
        });

        // Convert mergedDayTime back to array format and sort by day
        temp.userAvailabilityDayTime = Object.keys(mergedDayTime).map((day) => {
            return {
                day: day,
                availabilityTimeDTO: mergedDayTime[day].sort((a: any, b: any) => {
                    return this.compareTime(a.startTime, b.startTime);
                }),
            };
        }).sort((a: any, b: any) => {
            if (a.day < b.day) return -1;
            if (a.day > b.day) return 1;
            return 0;
        });

        // Sort userAvailabilityDateTime by date
        temp.userAvailabilityDateTime.sort((a: any, b: any) => {
            return this.compareDates(a.date, b.date);
        });

        // Sort availabilityTimeDTO within userAvailabilityDateTime entries
        temp.userAvailabilityDateTime.forEach((entry: any) => {
            entry.availabilityTimeDTO.sort((a: any, b: any) => {
                return this.compareTime(a.startTime, b.startTime);
            });
        });

        return temp;
    }

    compareTime(timeA: string, timeB: string): number {
        const [hoursA, minutesA] = this.parseTime(timeA);
        const [hoursB, minutesB] = this.parseTime(timeB);

        if (hoursA !== hoursB) {
            return hoursA - hoursB;
        } else {
            return minutesA - minutesB;
        }
    }

    parseTime(timeStr: string): [number, number] {
        const [time, period] = timeStr.split(' ');
        const [hours, minutes] = time.split(':').map(Number);
        if (period === 'PM' && hours < 12) {
            return [hours + 12, minutes];
        } else if (period === 'AM' && hours === 12) {
            return [0, minutes];
        }
        return [hours, minutes];
    }

    compareDates(dateA: string, dateB: string): number {
        const parsedDateA = new Date(dateA).getTime();
        const parsedDateB = new Date(dateB).getTime();
        return parsedDateA - parsedDateB;
    }



    mergeSameDateDataSet(data: any) {
        let temp = { ...data }

        temp.userAvailabilityDateTime = temp.userAvailabilityDateTime.map((e: any, index: any) => {
            let fo = { ...e }
            if (fo.date) {
                const dt = typeof fo.date === 'string' ? DateTime.fromISO(fo.date) : DateTime.fromJSDate(fo.date);
                fo.date = dt.isValid ? dt.toFormat("yyyy-MM-dd'T'HH:mm:ss'Z'") : fo.date;
            }
            return fo
        })

        let nedData = this.groupObjectsByDate(temp.userAvailabilityDateTime)
        temp.userAvailabilityDateTime = []
        nedData.forEach((e: any) => {
            let fo: any = {}
            fo.date = e[0].date
            fo.availabilityTimeDTO = []
            e.forEach((ea: any) => {
                fo.availabilityTimeDTO.push(...ea.availabilityTimeDTO)
            })
            temp.userAvailabilityDateTime.push(fo)
        })

        return temp
    }

    getCurrentTimezoneDateTimeset(data: any) {
        let temp = data

        let result: any = {
            userAvailabilityDateTime: [],
            userAvailabilityDayTime: []
        }

        temp.userAvailabilityDateTime.forEach((e: any, index: any) => {
            let fo: any = {}
            fo.date = e.date
            fo.availabilityTimeDTO = []
            e.availabilityTimeDTO.forEach((te: any, innerIndex: any) => {
                let convertedStartTime = null
                let convertedEndTime = null
                if (te?.startTime !== te?.endTime) {
                    convertedStartTime = this.convertToTargetTimeZoneSet(te?.startTime)
                    convertedEndTime = this.convertToTargetTimeZoneSet(te?.endTime)
                    convertedStartTime = this.roundTime(convertedStartTime)
                    convertedEndTime = this.roundTime(convertedEndTime)
                    let innerFo: any = {}
                    innerFo.startTime = convertedStartTime

                    innerFo.isInterviewScheduled = te?.isInterviewScheduled
                    innerFo.interviewScheduleID = te?.interviewScheduleID
                    innerFo.interviewScheduleTitle = te?.interviewScheduleTitle

                    if (this.checkTime(convertedStartTime, convertedEndTime)) {
                        innerFo.endTime = "12:00 AM"
                        let newFo: any = {}
                        const dateTime = DateTime.fromISO(e.date);
                        fo.date = dateTime.minus({ days: 1 }).toUTC().toString();
                        newFo.date = e.date
                        newFo.availabilityTimeDTO = [
                            { startTime: "12:00 AM", endTime: convertedEndTime }
                        ]
                        result.userAvailabilityDateTime.push(newFo)
                    } else {
                        innerFo.endTime = convertedEndTime
                    }
                    fo.availabilityTimeDTO.push(innerFo)
                }
            })
            result.userAvailabilityDateTime.push(fo)
        })

        temp.userAvailabilityDayTime.forEach((e: any, index: any) => {
            let fo: any = {}
            fo.day = e.day

            let dayIndex: any = this.weekDays.findIndex(day => day.name === e.day);
            dayIndex = dayIndex == 0 ? 6 : dayIndex - 1

            fo.availabilityTimeDTO = []
            e.availabilityTimeDTO.forEach((te: any, innerIndex: any) => {
                if (te?.startTime !== te?.endTime) {
                    let convertedStartTime = this.convertToTargetTimeZoneSet(te?.startTime)
                    let convertedEndTime = this.convertToTargetTimeZoneSet(te?.endTime)

                    convertedStartTime = this.roundTime(convertedStartTime)
                    convertedEndTime = this.roundTime(convertedEndTime)

                    let innerFo: any = {}
                    innerFo.startTime = convertedStartTime
                    if (this.checkTime(convertedStartTime, convertedEndTime)) {
                        innerFo.endTime = "12:00 AM"
                        let newFo: any = {}
                        fo.day = this.weekDays[dayIndex].name
                        newFo.day = e?.day
                        newFo.availabilityTimeDTO = [
                            { startTime: "12:00 AM", endTime: convertedEndTime }
                        ]
                        result.userAvailabilityDayTime.push(newFo)
                    } else {
                        innerFo.endTime = convertedEndTime
                    }
                    fo.availabilityTimeDTO.push(innerFo)
                }
            })
            result.userAvailabilityDayTime.push(fo)
        })

        return result

    }

    convertToTargetTimeZoneSet(time: string) {
        const formats = time.includes(':') ? ['h:mm', 'h:mm a'] : ['h', 'h a'];
        let timeUTC: any;
        for (const format of formats) {
            timeUTC = DateTime.fromFormat(time, format, { zone: this.currentTiemZone });
            if (timeUTC.isValid) {
                break;
            }
        }
        if (!timeUTC.isValid) {
            return null;
        }
        let convertedTime = timeUTC.setZone('UTC').toFormat('h:mm a');
        return convertedTime;
    }

    getcandidatefeedbackbyid(interviewScheduleID: number, userID: number) {
        const url = `${environment.aggBaseUrl}/ScheduleInterview/getcandidatefeedbackbyid?interviewID=${interviewScheduleID}&userID=${userID}`;
        return this.http.get(url);
    }

    candidatefeedback(data: any) {
        return this.http.post(`${environment.aggBaseUrl}/Candidate/createinterviewerfeedback`, data);
    }

    getCandidateApplicationCount(uId: number, dateFrom?: Date | '', dateTo?: Date | ''): Observable<DataResponseType<TUserDetail>> {
        let payload = {
            userId: uId,
            startDate: dateFrom || null,
            endDate: dateTo || null
        }
        // return this.http.get<DataResponseType<TUserDetail>>(`${environment.aggBaseUrl}/ScheduleInterview/getCandidateApplicationCount?userId=${uId}`)
        return this.http.post<DataResponseType<TUserDetail>>(`${environment.aggBaseUrl}/ScheduleInterview/getCandidateApplicationCount`, payload);
    }

    getJobSeekerInterviewSchedule(uId: number, dateFrom?: Date | "", dateTo?: Date | ''): Observable<DataResponseType<TJobSeekerInterviewSchedule>> {
        let payload = {
            userId: uId,
            startDate: dateFrom || null,
            endDate: dateTo || null
        }
        return this.http.post<DataResponseType<TJobSeekerInterviewSchedule>>(`${environment.aggBaseUrl}/ScheduleInterview/GetJobSeekerInterviewSchedule`, payload);
    }

    cancelinterviewbycandidate(data: { interviewScheduleID: number, userID: number, candidateUserID: number, interviewerUserID: number, jobPostID: number }) {
        return this.http.post(`${environment.aggBaseUrl}/ScheduleInterview/cancelbycandidate`, data)
    }

    jobsuggestions(searchParam: string) {
        return this.http.get(`${environment.aggBaseUrl}/Candidate/jobsuggestions?searchParam=${searchParam}`)
    }

    getInterviewerSlots(interviewerEmail: string, jobId: string, nextRound: number) {
        const url = `${environment.aggBaseUrl}/ScheduleInterview/getavailabilityforinterview?email=${interviewerEmail}&jobPostID=${jobId}&round=${nextRound}`;

        return this.http.get(url).pipe(
            mergeMap(async (response: any) => {
                let resolvedData = response.data
                return resolvedData;
                // let UpdatedData: any = []
                // let userProfile = resolvedData.userProfiles
                // let result: any = this.remove12Data({ data: resolvedData })
                // let data12 = result.data12
                // result = this.getCurrentTimezoneDateTime(result)
                // let finalResult = { data: result }
                // let daataaa = this.mergeSameDateData(finalResult)
                // UpdatedData.push({
                //     userAvailabilityDateTime: daataaa.userAvailabilityDateTime,
                //     userAvailabilityDayTime: daataaa.userAvailabilityDayTime,
                //     userProfiles: userProfile,
                //     data12: data12,
                //     score: resolvedData.score
                // })
                // return { data: UpdatedData, totalCount: response.data.totalCount, totalPage: response.data.totalPage };
            })
        );
    }
    getRequestforavailability(userID: any, jobPostID: any) {
        const url = `${environment.aggBaseUrl}/ScheduleInterview/requestforavailability?userID=${userID}&jobPostID=${jobPostID}`;
        return this.http.get<any>(url);
    }

    getCandidateAvailabilityV2(userId: string, date: string) {
        this.loginData = this.userService.getLoginData();
        const url = `${environment.aggBaseUrl}/ScheduleInterview/getavailabilityv2?userID=${userId}&date=${date}`;
        return this.http.get<any>(url);
    }

    getInterviewerAndAvailabilityV2(payload: any) {
        this.loginData = this.userService.getLoginData();
        const url = `${environment.aggBaseUrl}/ScheduleInterview/GetUserAvailabilityFilterv2`;

        let params = new HttpParams()
            .set('start', payload.start)
            .set('end', payload.end)
            .set('JobPostID', (payload.JobPostID))
            .set('Round', (payload.Round))
            .set('CompanyID', (payload.CompanyID))
            .set('PageOffSet', (payload.PageOffSet))
            .set('PageSize', (payload.PageSize))
            .set('score', (payload.score ? payload.score : 0))
            .set('name', payload.name)

        return this.http.get(url, { params }).pipe(
            mergeMap(async (response: any) => {
                let resolvedData = response.data.availableUsers
                let UpdatedData: any = []
                resolvedData.forEach((rdata: any, index: any) => {
                    let userProfile = rdata.userProfiles
                    let result: any = this.remove12Data({ data: rdata })
                    let data12 = result.data12
                    result = this.getCurrentTimezoneDateTime(result)
                    let finalResult = { data: result }
                    let daataaa = this.mergeSameDateData(finalResult)
                    UpdatedData.push({
                        userAvailabilityDateTime: daataaa.userAvailabilityDateTime,
                        userAvailabilityDayTime: daataaa.userAvailabilityDayTime,
                        userProfiles: userProfile,
                        data12: data12,
                        score: rdata.score,
                        hourlyRate: rdata.hourlyRate,
                        isExternalInterviewer: rdata.isExternalInterviewer,
                    })
                })
                return { data: UpdatedData, totalCount: response.data.totalCount, totalPage: response.data.totalPage };
            })
        );
    }

    getSelectedFreelanceInterviewers(jobPostID: number, round: number) {
        const url = `${environment.aggBaseUrl}/ScheduleInterview/freelanceinterviewers`;

        const params = new HttpParams()
            .set('jobPostID', jobPostID)
            .set('round', round);

        return this.http.get<any>(url, { params });
    }

    postCandidateInvitation(payload: any): Observable<CandidateInvitationResponse> {
        const url = `${environment.aggBaseUrl}/Company/candidateinvitationbyuploadresume`;
        return this.http.post<CandidateInvitationResponse>(url, payload);
    }

    postCandidateInvitation2(payload: any): Observable<CandidateInvitationResponse> {
        const url = `${environment.aggBaseUrl}/Company/candidateinvitationbyuploadresume2`;
        return this.http.post<CandidateInvitationResponse>(url, payload);
    }

    checkUserExistsByEmail(email: string): Observable<any> {
        const url = `${environment.aggBaseUrl}/Company/checkUserExistsByEmail?email=${email}`;
        return this.http.get<any>(url);
    }

    // Certificate API methods
    submitCertificate(certificateData: any): Observable<any> {
        const url = `${environment.aggBaseUrl}/Common/UserCreateCertificate`;
        return this.http.post<any>(url, certificateData);
    }

    updateCertificate(certificateData: any): Observable<any> {
        const url = `${environment.aggBaseUrl}/Common/UserUpdateCertificate`;
        return this.http.put<any>(url, certificateData);
    }

    deleteCertificate(certificateId: number, userId: number): Observable<any> {
        const url = `${environment.aggBaseUrl}/Common/UserDeleteCertificate?certificateID=${certificateId}&userID=${userId}`;
        return this.http.delete<any>(url);
    }

    // Get skill questions for quiz
    getSkillQuestions(payload: { skillName: string }): Observable<any> {
        const url = `${environment.aggBaseUrl}/Common/getskillquestions`;
        return this.http.post<any>(url, payload);
    }
    updateUserDetail(body: any) {
        const url = `${environment.aggBaseUrl}/Candidate/update`;
        return this.http.put(url, body);
    }
}

export type TUserDetail = {
    jobApplyed: number | undefined,
    profileViewers: number | undefined,
    scheduledInterview: number | undefined
}

export type TJobSeekerInterviewSchedule = {
    todayInterview: Array<
        {
            interviewscheduleID?: number,
            jobRole?: string,
            status?: string,
            maxExp: number,
            minExp: number,
            joinLink: string
        }
    >,
    upCommingInterview: Array<
        {
            interviewscheduleID?: number,
            jobRole?: string,
            scheduledDate?: Date,
            startTime?: string,
            profilePhoto?: string,
            notProfilePhoto?: string
            localDate?: string | null,
            localTime?: string | null
        }
    >
}
