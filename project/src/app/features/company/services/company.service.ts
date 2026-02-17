import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { select, Store } from '@ngrx/store';
import { map, switchMap, catchError } from 'rxjs';
import { filter } from 'rxjs';
import { combineLatest } from 'rxjs';
import { Observable, Subject } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { IInviteCandidateFormGroup } from '../../../shared/models/candidate.model';
import { ICompanyBenefit } from '../job-post/models/job-post.model';
import { ICompany, getDefaultCompany } from '../../../core/interfaces/company';
import { ICurrentUser } from '../../../core/interfaces/current-user';
import { ICountry } from '../../../shared/models/master-data.model';
import { IAppState } from '../../../core/store/core.state';
import { selectCurrentCompany } from '../../../core/store/company/company.selectors';
import { selectLoggedInUser } from '../../../core/store/core.selectors';
import { selectCountryById } from '../../../core/store/master-data/master-data.selectors';
import { environment } from '../../../../environments/environment';
import { ILocation, ISocialMedia } from '../../../shared/models/shared.models';
import { ICompanyDetailsFormGroup, ICompanyProfileCreateRequest, ICompanyProfileFormGroup, ICompanyProfileUpdateRequest, ICompanyUser, IEditCompanyAdditionalDetailsFormGroup, IEditCompanyBasicDetailsFormGroup, IEditCompanyFormGroup, IEditCompanyUserFormGroup, ISetAvailability, IcompanyBasicDetailsFormGroup, ITopRecruiterResponse, ITopRecruiterItem, IClientConfiguration } from '../models/company.model';
import { DateTime } from 'luxon';
import moment from 'moment';
import { isPlatformBrowser } from '@angular/common';

export type IRoleAndPrivilege = {
  companyRoleID: number,
  companyRoleName: string,
  description: string,
  featurePrivilegeList: Array<{
    featureID: number,
    activity: string
  }>,
  associatedUsers: number
}

@Injectable({
  providedIn: 'root'
})
export class CompanyService {
  currentCompany: ICompany | null;
  currentUser?: ICurrentUser | null;
  currentCountry!: ICountry | undefined;
  currentTiemZone: any
  val = { "success": true, "statusCode": 200, "data": { "totalRecords": 5, "pageoffSet": 1, "companyUsers": [{ "userID": 355, "firstName": "sharath", "lastName": "nandala", "email": "test@nscp.com", "mobile": "", "roleName": "COMPANY_ADMIN", "isActive": true, "isApproved": true, "designation": "" }, { "userID": 356, "firstName": "saceda", "lastName": "solutions", "email": "Test1@nscp.com", "mobile": "", "roleName": "COMPANY_USER", "isActive": true, "isApproved": false, "designation": "" }, { "userID": 357, "firstName": "saceda", "lastName": "solutions", "email": "Test2@nscp.com", "mobile": "", "roleName": "COMPANY_USER", "isActive": true, "isApproved": false, "designation": "DotNetTechLead" }, { "userID": 358, "firstName": "saceda", "lastName": "solutions", "email": "Test3@nscp.com", "mobile": "", "roleName": "COMPANY_USER", "isActive": true, "isApproved": false, "designation": "HrSeniorManager" }, { "userID": 359, "firstName": "saceda", "lastName": "solutions", "email": "Test4@nscp.com", "mobile": "", "roleName": "COMPANY_USER", "isActive": true, "isApproved": false, "designation": "HrJuniorManager" }] }, "message": "fetched Users response data !!" }


  weekDays = [
    { name: 'Monday', code: 'MON', value: 0 },
    { name: 'Tuesday', code: 'TUE', value: 1 },
    { name: 'Wednesday', code: 'WED', value: 2 },
    { name: 'Thursday', code: 'THU', value: 3 },
    { name: 'Friday', code: 'FRI', value: 4 },
    { name: 'Saturday', code: 'SAT', value: 5 },
    { name: 'Sunday', code: 'SUN', value: 6 }
  ]

  private profileUpdated$ = new Subject<void>();
  profileUpdatePending = false;

  constructor(private store: Store<IAppState>, @Inject(PLATFORM_ID) private platformId: Object, private http: HttpClient) {
    this.currentCompany = getDefaultCompany();
    this.currentTiemZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  }

  notifyProfileUpdated(): void {
    this.profileUpdatePending = true;
    this.profileUpdated$.next();
  }

  onProfileUpdated(): Observable<void> {
    return this.profileUpdated$.asObservable();
  }

  isCompanyAdminUser(): boolean {
    if (!isPlatformBrowser(this.platformId)) {
      return false;
    }

    const rawLoginData = localStorage.getItem('loginData');
    if (!rawLoginData) {
      return false;
    }

    try {
      const parsedData = JSON.parse(rawLoginData);
      const userType = parsedData?.userType?.[0];
      return typeof userType === 'string' && userType.toUpperCase().replace(/\s+/g, '_') === 'COMPANY ADMIN';
    } catch {
      return false;
    }
  }

  hasUserManagementUpdateAndActivateDeactivate(): boolean {
    if (!isPlatformBrowser(this.platformId)) {
      return false;
    }

    const rawLoginData = localStorage.getItem('loginData');
    if (!rawLoginData) {
      return false;
    }

    try {
      const parsedData = JSON.parse(rawLoginData);
      const userType = parsedData?.userType?.[0];
      
      // Check for COMPANY_ADMIN with either underscore or space
      const isCompanyAdmin = userType && (
        userType.toUpperCase() === 'COMPANY_ADMIN' || 
        userType.toUpperCase() === 'COMPANY ADMIN' ||
        userType.toUpperCase().replace(/\s+/g, '_') === 'COMPANY_ADMIN'
      );
      
      // Company Admin has access by default
      if (isCompanyAdmin) {
        return true;
      }

      // Check if user has both Update and Activate/Deactivate permissions for User Management (feature ID 3)
      const roleTemp = parsedData?.userFeatureActivityDTOs;
      if (roleTemp && Array.isArray(roleTemp)) {
        const userManagementFeatures = roleTemp.filter((e: any) => e.featureID == 3);
        if (userManagementFeatures.length === 0) {
          return false;
        }
        
        const hasUpdate = userManagementFeatures.some((e: any) => e.activityName === 'Update');
        const hasActivateDeactivate = userManagementFeatures.some((e: any) => e.activityName === 'Activate/Deactivate');
        
        return hasUpdate && hasActivateDeactivate;
      }
    } catch {
      return false;
    }
    
    return false;
  }

  getRoleManagementPrivilege(featureId: any, featurename?: any, checkmail?: any): boolean {
    if (isPlatformBrowser(this.platformId)) {
      let temp: any = localStorage.getItem('loginData');
      if (temp) {
        const parsedData = JSON.parse(temp);
        const userType = parsedData?.userType?.[0];
        
        // Check for COMPANY_ADMIN with either underscore or space
        const isCompanyAdmin = userType && (
          userType.toUpperCase() === 'COMPANY_ADMIN' || 
          userType.toUpperCase() === 'COMPANY ADMIN' ||
          userType.toUpperCase().replace(/\s+/g, '_') === 'COMPANY_ADMIN'
        );
        
        if (isCompanyAdmin && featurename != 'No Access') {
          return true;
        }
        if (checkmail) {
          let sessionMail = sessionStorage.getItem('selectedJobPostedby')
          let loginMail = JSON.parse(temp)?.email
          if (sessionMail == loginMail) {
            return true
          }
        }
        let roleTemp = parsedData?.userFeatureActivityDTOs;
        if (roleTemp && Array.isArray(roleTemp)) {
          let newTemp = roleTemp.filter((e: any) => e.featureID == featureId);
          if (newTemp.length === 0) {
            return false;
          } else {
            if (featurename) {
              let activityExists = newTemp.some((e: any) => e.activityName === featurename);
              return activityExists;
            }
          }
        }
      }
    }
    return false; // Default return in case conditions above are not met  
  }

  getRoutePrivilage(idValue: any, valueType: any, idValue2?: any, checkMail?: any, hasMultipleEntryPoint?: any) {
    if (isPlatformBrowser(this.platformId)) {
      let temp: any = localStorage.getItem('loginData');
      if (temp) {
        const userType = JSON.parse(temp)?.userType[0];
        // Check for COMPANY_ADMIN with either underscore or space
        const isCompanyAdmin = userType && (
          userType.toUpperCase() === 'COMPANY_ADMIN' || 
          userType.toUpperCase() === 'COMPANY ADMIN' ||
          userType.toUpperCase().replace(/\s+/g, '_') === 'COMPANY_ADMIN'
        );
        if (isCompanyAdmin) {
          return true;
        }
        if (checkMail) {
          let sessionMail = sessionStorage.getItem('selectedJobPostedby')
          let loginMail = JSON.parse(temp)?.email
          if (sessionMail == loginMail) {
            return true
          }
        }
        let roleTemp = JSON.parse(temp)?.userFeatureActivityDTOs;
        if (roleTemp && Array.isArray(roleTemp)) {
          let newTemp = roleTemp.filter((e: any) => {
            if (valueType == 'featureId') {
              return e.featureID == idValue
            } else {
              if (hasMultipleEntryPoint) {
                return roleTemp.some((item: any) => item.activityID == e.activityID && e?.featureID == idValue2);
              } else {
                return e.activityID == idValue && e?.featureID == idValue2
              }
            }
          }
          );
          if (newTemp.length > 0 && newTemp[0]?.activityName != 'No Access') {
            return true
          }
        }
      }
    }
    return false
  }

  private static userCompanyCache: Map<number, any> = new Map();
  private static userCompanyLoading: Map<number, boolean> = new Map();

  getCompanyUser(userId: any) {
    if (!userId) {
      return this.http.get(`${environment.aggBaseUrl}/Company/getusercompany?UserID=${userId}`);
    }

    // Check cache first
    if (CompanyService.userCompanyCache.has(userId)) {
      return new Observable(observer => {
        observer.next(CompanyService.userCompanyCache.get(userId)!);
        observer.complete();
      });
    }

    // Check if already loading
    if (CompanyService.userCompanyLoading.get(userId)) {
      return new Observable(observer => {
        // Wait for the existing call to complete
        const checkInterval = setInterval(() => {
          if (CompanyService.userCompanyCache.has(userId)) {
            clearInterval(checkInterval);
            observer.next(CompanyService.userCompanyCache.get(userId)!);
            observer.complete();
          }
        }, 100);
        // Timeout after 5 seconds
        setTimeout(() => {
          clearInterval(checkInterval);
          if (!CompanyService.userCompanyCache.has(userId)) {
            observer.error('Timeout waiting for user company data');
          }
        }, 5000);
      });
    }

    CompanyService.userCompanyLoading.set(userId, true);
    return this.http.get(`${environment.aggBaseUrl}/Company/getusercompany?UserID=${userId}`).pipe(
      map((response: any) => {
        try {
          if (isPlatformBrowser(this.platformId)) {
            const utcOffset = response?.data?.utcOffset;
            if (typeof utcOffset === 'string' && utcOffset.trim()) {
              localStorage.setItem('userUtcOffset', utcOffset);
            }
          }
        } catch {
        }

        CompanyService.userCompanyCache.set(userId, response);
        CompanyService.userCompanyLoading.set(userId, false);
        return response;
      }),
      catchError(error => {
        CompanyService.userCompanyLoading.set(userId, false);
        throw error;
      })
    );
  }

  getRolePrivilageList() {
    if (isPlatformBrowser(this.platformId)) {
      let temp: any = localStorage.getItem('loginData')
      temp = JSON.parse(temp)
      return temp?.userFeatureActivityDTOs ? temp?.userFeatureActivityDTOs : null
    }
  }

  getallcompanyfeaturesActivity() {
    const url = `${environment.aggBaseUrl}/Company/getallcompanyfeatureactivity`;
    return this.http.get<any>(url)
  }

  createCompanyForm(): Observable<{
    companyFormGroup: FormGroup<ICompanyProfileFormGroup>,
    currentCompany: ICompany | null
  }> {
    return combineLatest([
      this.store.pipe(
        select(selectCurrentCompany),
        filter(company => !!company)
      ),
      this.store.pipe(
        select(selectLoggedInUser),
        filter(user => !!user)
      )
    ]).pipe(
      switchMap(([currentCompany, user]) => {
        return this.store.pipe(
          select(selectCountryById(currentCompany?.countryID ?? 0)),
          map(country => {
            this.currentCompany = currentCompany;
            this.currentUser = user;
            this.currentCountry = country;

            const companyFormGroup: FormGroup<ICompanyProfileFormGroup> = new FormGroup({
              basicDetails: this.createCompanyBasicDetailsFormGroup(country?.countryName ?? ''),
              additionalDetails: this.createDetailsFormGroup()
            });
            return { companyFormGroup, currentCompany };
          })
        );
      })
    );
  }

  createCompanyBasicDetailsFormGroup(countryName: string, isEditMode = false): FormGroup<IcompanyBasicDetailsFormGroup> {
    return new FormGroup<IcompanyBasicDetailsFormGroup>({
      companyName: new FormControl({ value: this.currentCompany?.companyName ?? '', disabled: !isEditMode }, { nonNullable: true }),
      country: new FormControl({ value: countryName, disabled: !isEditMode }, { nonNullable: true }),
      countryID: new FormControl({ value: this.currentCompany?.countryID ?? 1, disabled: !isEditMode }, { nonNullable: true }),
      email: new FormControl({ value: this.currentUser?.email ?? '', disabled: true }, { nonNullable: true }),
      firstName: new FormControl({ value: this.currentUser?.firstName ?? '', disabled: !isEditMode }, { nonNullable: true }),
      lastName: new FormControl({ value: this.currentUser?.lastname ?? '', disabled: !isEditMode }, { nonNullable: true }),
    });
  }

  createDetailsFormGroup(): FormGroup {
    return new FormGroup<ICompanyDetailsFormGroup>({
      companyLogo: new FormControl(this.currentCompany?.companyLogo ?? '', { nonNullable: false, validators: [] }),
      companyLogoFileType: new FormControl(this.currentCompany?.companyLogoFileType ?? '', { nonNullable: false }),
      phoneISDCode: new FormControl(this.currentCompany?.phoneCode ?? 1, { nonNullable: true }),
      phoneNumber: new FormControl(this.currentCompany?.phoneNumber ?? '', { nonNullable: true, validators: [Validators.required] }),
      industryId: new FormControl(this.currentCompany?.industryID ?? null, { nonNullable: true, validators: [] }),
      companySizeId: new FormControl(this.currentCompany?.companySizeID ?? null, { nonNullable: true }),
      revenueId: new FormControl(this.currentCompany?.companyRevenueID ?? null, { nonNullable: false }),
      webSiteUrl: new FormControl(this.currentCompany?.companyWebsiteUrl ?? '', {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern('(https?://)?([\\dA-Za-z.-]+)\\.([a-z.]{2,6})[/\\w .-]*/?(?<!\\.)')]
      }),
      address: new FormControl(this.currentCompany?.companyAddress ?? '', { nonNullable: true }),
      vat: new FormControl(this.currentCompany?.vat ?? '', { nonNullable: true }),
      colorTheme: new FormControl(this.currentCompany?.themeColour ?? '', { nonNullable: true }),
      aboutCompany: new FormControl(this.currentCompany?.aboutCompany ?? '', { nonNullable: true, validators: [] })
    });
  }

  createEditProfileFormGroup(company: ICompany | null, user: ICurrentUser | null): FormGroup<IEditCompanyFormGroup> {
    this.currentCompany = company;
    this.currentUser = user;

    return new FormGroup<IEditCompanyFormGroup>({
      additionalDetails: this.editAdditionalDetailsFormGroup(),
      basicDetails: this.editBasicDetailsFormGroup()
    });
  }

  editAdditionalDetailsFormGroup(): FormGroup<IEditCompanyAdditionalDetailsFormGroup> {
    return new FormGroup<IEditCompanyAdditionalDetailsFormGroup>({
      companyName: new FormControl(this.currentCompany?.companyName ?? '', { nonNullable: true }),
      country: new FormControl(this.currentCountry?.countryName ?? '', { nonNullable: true }),
      countryID: new FormControl(this.currentUser?.countryID ?? 1, { nonNullable: true }),
      email: new FormControl(this.currentUser?.email ?? '', { nonNullable: true }),
      firstName: new FormControl(this.currentUser?.firstName ?? '', { nonNullable: true }),
      lastName: new FormControl(this.currentUser?.lastname ?? '', { nonNullable: true }),
      companyLogo: new FormControl(this.currentCompany?.companyLogo ?? '', { nonNullable: true }),
      companyLogoFileType: new FormControl(this.currentCompany?.companyLogo ?? '', { nonNullable: true }),
      webSiteUrl: new FormControl(this.currentCompany?.companyWebsiteUrl ?? '', { nonNullable: true }),
      stateId: new FormControl(this.currentCompany?.stateID ?? 1, { nonNullable: true }),
      cityId: new FormControl(this.currentCompany?.cityID ?? 1, { nonNullable: true }),
    });
  }

  editBasicDetailsFormGroup(): FormGroup<IEditCompanyBasicDetailsFormGroup> {
    return new FormGroup<IEditCompanyBasicDetailsFormGroup>({
      phoneISDCode: new FormControl(this.currentCompany?.phoneCode ?? 1, { nonNullable: true }),
      phoneNumber: new FormControl(this.currentCompany?.phoneNumber?.split('-')?.[1] ?? this.currentCompany?.phoneNumber?.split('-')?.[0] ?? 'NA', { nonNullable: true }),
      industryId: new FormControl(this.currentCompany?.industryID ?? null, { nonNullable: true }),
      companySizeId: new FormControl(this.currentCompany?.companySizeID ?? null, { nonNullable: true }),
      revenueId: new FormControl(this.currentCompany?.companyRevenueID ?? 1, { nonNullable: true }),
      address: new FormControl(this.currentCompany?.companyAddress ?? '', { nonNullable: true }),
      vat: new FormControl(this.currentCompany?.vat ?? '', { nonNullable: true }),
      themeColour: new FormControl(this.currentCompany?.themeColour ?? '', { nonNullable: true }),
      aboutCompany: new FormControl(this.currentCompany?.aboutCompany ?? '', { nonNullable: true })
    });
  }

  createProfilePayload(companyProfileForm: FormGroup<ICompanyProfileFormGroup>,
    companyLocations: ILocation[], companyBenefits: ICompanyBenefit[], companySocialMediaLinks: ISocialMedia[]): ICompanyProfileCreateRequest {
    const basicDetails: FormGroup<IcompanyBasicDetailsFormGroup> = companyProfileForm.controls.basicDetails;
    const addDetails: FormGroup<ICompanyDetailsFormGroup> = companyProfileForm.controls.additionalDetails;
    return {
      companyProfile: {
        companyID: this.currentCompany?.companyID ?? 0,
        companyName: basicDetails.controls.companyName.value,
        companyLogo: null,
        phone: addDetails.controls.phoneNumber.value ? "+" + addDetails.controls.phoneISDCode.value + "-" + addDetails.controls.phoneNumber.value : null,
        aboutCompany: addDetails.controls.aboutCompany.value,
        industryID: addDetails.controls.industryId.value ?? null,
        companySizeID: addDetails.controls.companySizeId.value ?? null,
        companyWebsiteUrl: addDetails.controls.webSiteUrl.value,
        companyAddress: addDetails.controls.address.value ?? null,
        companyRevenueID: addDetails.controls.revenueId.value ?? null,
        vat: addDetails.controls.vat.value ?? null,
        themeColour: addDetails.controls.colorTheme.value ?? null,
        countryID: basicDetails.controls.countryID.value ?? 0,
        userID: this.currentCompany?.userID ?? 0,
        companyCode: null,
        containerName: null,
        createdBy: null,
        modifiedBy: null,
        createdDate: null,
        modifiedDate: null,
        isActive: true,
        isDeleted: false
      },
      companyLocations,
      companyBenefits,
      companySocialMediaLinks,
      companyLogo: addDetails.controls.companyLogo.value ?? null,
      companyLogoFileType: addDetails.controls.companyLogoFileType.value ?? null
    }
  }

  editProfilePayload(editCompanyProfileForm: FormGroup<IEditCompanyFormGroup>, companyLocations: ILocation[], companyBenefits: ICompanyBenefit[], companySocialMediaLinks: ISocialMedia[]): ICompanyProfileUpdateRequest {
    const basicDetails: FormGroup<IEditCompanyBasicDetailsFormGroup> = editCompanyProfileForm.controls.basicDetails;
    const addDetails: FormGroup<IEditCompanyAdditionalDetailsFormGroup> = editCompanyProfileForm.controls.additionalDetails;

    return {
      userID: this.currentCompany?.userID ?? 0,
      firstName: addDetails.controls.firstName.value,
      lastName: addDetails.controls.lastName.value,
      countryID: addDetails.controls.countryID.value,
      companyLocations,
      companyProfile: {
        companyID: this.currentCompany?.companyID ?? 0,
        companyName: addDetails.controls.companyName.value,
        companyLogo: addDetails.controls.companyLogo.value,
        aboutCompany: basicDetails.controls.aboutCompany.value,
        phone: "+" + basicDetails.controls.phoneISDCode.value + "-" + basicDetails.controls.phoneNumber.value,
        industryID: basicDetails.controls.industryId.value || null,
        companySizeID: basicDetails.controls.companySizeId.value || null,
        companyWebsiteUrl: addDetails.controls.webSiteUrl.value,
        companyAddress: basicDetails.controls.address.value,
        companyRevenueID: basicDetails.controls.revenueId.value,
        vat: basicDetails.controls.vat.value,
        themeColour: basicDetails.controls.themeColour.value,
        countryID: null,
        userID: null,
        companyCode: null,
        containerName: null,
        createdBy: this.currentCompany?.createdBy ?? '',
        modifiedBy: this.currentUser?.userID?.toString() ?? 'NA',
        createdDate: new Date(),
        modifiedDate: new Date(),
        isActive: true,
        isDeleted: false
      },
      companyBenefits,
      companySocialMediaLinks,
      companyLogo: addDetails.controls.companyLogo.value ?? null,
      companyLogoFileType: addDetails.controls.companyLogoFileType.value ?? null
    }
  }

  createCompanyprofile(requestPayload: ICompanyProfileCreateRequest) {
    const url = `${environment.aggBaseUrl}/Company/create`;

    return this.http.post<any>(url, requestPayload);
  }

  validateAddress(payload: any) {
    return this.http.get<any>(`${environment.aggBaseUrl}/Common/validateaddress?address=${payload}`)
  }

  validateAddressLocal(payload: any) {
    return this.http.get<any>(`http://192.168.1.193:9000/api/google/place-geocode/${payload}`)
  }

  searchLocationsLocal(payload: any) {
    return this.http.get<any>(`${environment.aggBaseUrl}/Common/autocompleteaddress?address=${payload}`)
  }

  getPlaceDetailLocal(payload: any) {
    return this.http.get<any>(`${environment.aggBaseUrl}/Common/placedetailsaddress?address=${payload}`)
  }

  editCompanyUserFormGroup(): FormGroup<IEditCompanyUserFormGroup> {
    return new FormGroup<IEditCompanyUserFormGroup>({
      firstName: new FormControl('', { nonNullable: true }),
      lastName: new FormControl('', { nonNullable: true }),
      email: new FormControl('', { nonNullable: true }),
      phoneISDCode: new FormControl(1, { nonNullable: true }),
      phone: new FormControl('', { nonNullable: true }),
      mobileISDCode: new FormControl(1, { nonNullable: true }),
      mobile: new FormControl('', { nonNullable: true }),
      roleName: new FormControl('', { nonNullable: true }),
      isActive: new FormControl(false, { nonNullable: true }),
    });
  }

  updateCompanyUser(user: any): Observable<any> {
    return this.http.put<any>(`${environment.aggBaseUrl}/Company/updateuser`, user);
  }

  updateCompanyUserNew(user: any): Observable<any> {
    return this.http.put<any>(`${environment.aggBaseUrl}/Company/updateuserprofileview`, user);
  }

  updateCompanyUserProfile(user: any, userId: any): Observable<any> {

    const formData = new FormData();
    formData.append('file', user[0]);
    return this.http.post<any>(`${environment.aggBaseUrl}/Company/uploaduserlogo?userID=${userId}`, formData);
  }

  deleteCompanyUser(userID: number | undefined): Observable<any> {
    return this.http.post(`${environment.aggBaseUrl}/Company/deleteuser?userId=${userID}`, {});
  }

  getAllCompanies(): Observable<ICompany[]> {
    const url = `${environment.aggBaseUrl}/Company/getall`;

    return this.http.get<ICompany[]>(url);
  }

  getCompanyUsers(body: any) {
    const url = `${environment.aggBaseUrl}/Company/getcompanyusersbyfilter`;
    return this.http.post<any>(url, body)
  }

  getInterviewers(isInternal: any, email: any, companyID: any) {
    return this.http.get<any>(`${environment.aggBaseUrl}/ScheduleInterview/getinterviewers?isInternal=${isInternal}&companyId=${companyID}`);
  }

  getCompanyUsersInterviewersRecruiters(companyID: number, searchText: string = '') {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/getcompanyusersinterviewersrecruiters?companyID=${companyID}&searchText=${searchText}`;
    return this.http.get<any>(url);
  }

  getAllInterviewers(companyID: number, searchText?: string) {
    let url = `${environment.aggBaseUrl}/ScheduleInterview/getallinterviewers?companyID=${companyID}`;
    if (searchText) {
      url += `&searchText=${searchText}`;
    }
    return this.http.get<any>(url);
  }

  getAvailabilityV2(userID: number, date: string) {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/getavailabilityv2?userID=${userID}&date=${date}`;
    return this.http.get<any>(url);
  }

  getJobsPostDetails() {
    return this.http.get<any>(`${environment.aggBaseUrl}/JobPosting/getbypostingid`)
  }

  getCompanyUsersListWithFilter(body: any) {
    const url = `${environment.aggBaseUrl}/Company/getcompanyusersbyfilter`;
    return this.http.post<any>(url, body)
  }

  changeUserStatus(body: any) {
    const url = `${environment.aggBaseUrl}/Company/changeuserstatus`;
    return this.http.put<any>(url, body)
  }

  getCandidates(): Observable<any> {
    return this.http.get<any>(`${environment.aggBaseUrl}/Company/getall`);
  }

  inviteCandidateFormGroup(): FormGroup<IInviteCandidateFormGroup> {
    return new FormGroup<IInviteCandidateFormGroup>({
      firstName: new FormControl('', { nonNullable: true }),
      lastName: new FormControl('', { nonNullable: true }),
      email: new FormControl('', { nonNullable: true }),
      userType: new FormControl('', { nonNullable: true }),
      status: new FormControl('', { nonNullable: true })
    });
  }

  inviteCandidate(candidate: any): Observable<any> {
    return this.http.post<any>(`${environment.aggBaseUrl}/Company/invitecandidate`, candidate);
  }

  getAllInviteCanditate(companyID: any): Observable<any> {
    return this.http.get<any>(`${environment.aggBaseUrl}/Company/getinvitedcandiates?companyId=${companyID}`);
  }

  deleteBenefit(benefitId: number) {
    const url = `${environment.aggBaseUrl}/Company/deletecompanybenefit?benefitId=${benefitId}`;
    return this.http.delete<boolean>(url);
  }

  getcompany(companyId: number | null | undefined) {
    return this.http.get<any>(`${environment.aggBaseUrl}/Company/getcompany?companyID=${companyId}`)
  }

  getCompanyBenefits(companyID: number | null = null): Observable<getCompanyBenefitsResponse> {
    const url = `${environment.aggBaseUrl}/Company/getCompanyBenefits?companyID=${companyID}`;
    return this.http.get<getCompanyBenefitsResponse>(url);
  }

  getInterviewersRateCount(maxRate: number | null | undefined) {
    return this.http.get<any>(`${environment.aggBaseUrl}/JobPosting/getinterviewerscount?maxRate=${maxRate}`)
  }

  getExtIntRateAndCountBySkillIdAndExp(body: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/JobPosting/getinterviewerscount`, body);
  }

  updateCompanyprofile(companyDetails: any) {
    return this.http.put<any>(`${environment.aggBaseUrl}/Company/update`, companyDetails)
  }

  createuserprofileview(body: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/Company/createuserprofileview`, body);
  }

  uploadUserProfilePhoto(userID: number, files: any) {
    const formData = new FormData();
    formData.append('file', files[0]);
    return this.http.post<any>(`${environment.aggBaseUrl}/Company/uploaduserlogo?userID=${userID}`, formData)
  }

  getAvailabilityRedirect(token: any) {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/getuseravailability?token=${token}`;
    return this.http.get<any>(url).pipe(
      map(response => {
        let result = this.remove12Data(response)
        let data12 = result.data12
        result = this.getCurrentTimezoneDateTime(response)
        let finalResult = { data: result, data12: data12 }
        finalResult = { data: this.mergeSameDateData(finalResult), data12: data12 }
        finalResult.data?.data?.userAvailabilityDateTime.forEach((e: any) => {
          e.date = this.convertToStartOfDay(e.date)
        })
        finalResult.data12 = data12
        finalResult.data = this.cleanAndMergeAvailability(finalResult.data)
        return finalResult;
      }))
  }

  convertToStartOfDay(dateString: string): string {
    const date = new Date(dateString);
    const startOfDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
    return startOfDay.toISOString();
  }

  cleanAndMergeAvailability(data: any): any {
    let temp: any = JSON.parse(JSON.stringify(data));

    temp.userAvailabilityDateTime = temp.userAvailabilityDateTime.filter((entry: any) => {
      return entry.availabilityTimeDTO.length > 0;
    });

    temp.userAvailabilityDayTime = temp.userAvailabilityDayTime.filter((entry: any) => {
      return entry.availabilityTimeDTO.length > 0;
    });

    let mergedDayTime: any = {};
    temp.userAvailabilityDayTime.forEach((entry: any) => {
      const day = entry.day;
      if (!mergedDayTime[day]) {
        mergedDayTime[day] = [];
      }
      mergedDayTime[day] = mergedDayTime[day].concat(entry.availabilityTimeDTO);
    });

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

  setAvailability(payload: ISetAvailability) {
    let temp: any
    if (!payload?.dataChangedToUtc) {
      let originalTemp = JSON.parse(JSON.stringify(payload))
      temp = this.ChangeToUTC(payload)
      temp = { ...originalTemp, ...temp }
    }
    const url = `${environment.aggBaseUrl}/ScheduleInterview/setavailability`;
    return this.http.post<any>(url, payload?.dataChangedToUtc ? payload : temp);
  }

  setAvailabilityRedirect(payload: ISetAvailability) {
    let temp: any
    if (!payload?.dataChangedToUtc) {
      let originalTemp = JSON.parse(JSON.stringify(payload))
      let temp: any = this.ChangeToUTC(payload)
      temp = { ...originalTemp, ...temp }
    }
    const url = `${environment.aggBaseUrl}/ScheduleInterview/setuseravailability`;
    return this.http.post<any>(url, payload?.dataChangedToUtc ? payload : temp);
  }

  private static companyUsersCache: Map<number, getCompanyUsersResponse> = new Map();
  private static companyUsersLoading: Map<number, boolean> = new Map();

  getCompanyUsersByID(companyId: number | null = null): Observable<getCompanyUsersResponse> {
    if (!companyId) {
      return this.http.get<getCompanyUsersResponse>(`${environment.aggBaseUrl}/Company/getUsers?companyId=${companyId}`);
    }

    // Check cache first
    if (CompanyService.companyUsersCache.has(companyId)) {
      return new Observable(observer => {
        observer.next(CompanyService.companyUsersCache.get(companyId)!);
        observer.complete();
      });
    }

    // Check if already loading
    if (CompanyService.companyUsersLoading.get(companyId)) {
      return new Observable(observer => {
        // Wait for the existing call to complete
        const checkInterval = setInterval(() => {
          if (CompanyService.companyUsersCache.has(companyId)) {
            clearInterval(checkInterval);
            observer.next(CompanyService.companyUsersCache.get(companyId)!);
            observer.complete();
          }
        }, 100);
        // Timeout after 5 seconds
        setTimeout(() => {
          clearInterval(checkInterval);
          if (!CompanyService.companyUsersCache.has(companyId)) {
            observer.error('Timeout waiting for company users');
          }
        }, 5000);
      });
    }

    CompanyService.companyUsersLoading.set(companyId, true);
    const url = `${environment.aggBaseUrl}/Company/getUsers?companyId=${companyId}`;
    return this.http.get<getCompanyUsersResponse>(url).pipe(
      map(Data => {
        Data.data.map(obj => obj.fullName = obj.firstName + ' ' + obj.lastName);
        Data.data.map(obj => obj.poc = obj.firstName + ' ' + obj.lastName + ' (' + obj.email + ')')
        // Cache the result
        CompanyService.companyUsersCache.set(companyId, Data);
        CompanyService.companyUsersLoading.set(companyId, false);
        return Data;
      }),
      catchError(error => {
        CompanyService.companyUsersLoading.set(companyId, false);
        throw error;
      })
    );
  }

  redeemCoupon(body: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/Company/redeemcoupon`, body)
  }

  mergeSameDateData(data: any) {
    let temp = { ...data?.data }

    temp.userAvailabilityDateTime = temp.userAvailabilityDateTime.map((e: any, index: any) => {
      let fo = { ...e }
      fo.date = moment(fo.date).format("YYYY-MM-DDTHH:mm:ss[Z]")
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


    temp.userAvailabilityDateTime.forEach((e: any) => {
      e.availabilityTimeDTO = this.filterAvailabilityTimes(e.availabilityTimeDTO);
    })
    return temp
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
    let temp = data.data ? data.data : data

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
          convertedStartTime = this.convertToTargetTimeZone(te?.startTime)
          convertedEndTime = this.convertToTargetTimeZone(te?.endTime)
          let innerFo: any = {}
          innerFo.startTime = convertedStartTime
          innerFo.isInterviewScheduled = te?.isInterviewScheduled
          innerFo.interviewScheduleID = te?.interviewScheduleID
          innerFo.interviewScheduleTitle = te?.interviewScheduleTitle
          innerFo.companyName = te?.companyName
          innerFo.interviewStatus = te?.interviewStatus
          innerFo.interviewType = te?.interviewType
          innerFo.jobPostTitle = te?.jobPostTitle
          if (te?.endTime == '12:00 AM') {
            innerFo.endTime = convertedStartTime
            let newFo: any = {}
            const dateTime = DateTime.fromISO(e.date);
            newFo.date = dateTime.plus({ days: 1 }).toUTC().toString();
            newFo.availabilityTimeDTO = [
              { ...innerFo, startTime: convertedStartTime, endTime: convertedEndTime }
            ]
            result.userAvailabilityDateTime.push(newFo)
            return
          }


          if (this.checkTime(convertedStartTime, convertedEndTime)) {
            innerFo.endTime = convertedStartTime
            let newFo: any = {}
            const dateTime = DateTime.fromISO(e.date);
            newFo.date = dateTime.plus({ days: 1 }).toUTC().toString();
            newFo.availabilityTimeDTO = [
              { startTime: convertedStartTime, endTime: convertedEndTime }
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
      dayIndex = dayIndex == 6 ? 0 : dayIndex + 1

      fo.availabilityTimeDTO = []
      e.availabilityTimeDTO.forEach((te: any, innerIndex: any) => {
        if (te?.startTime !== te?.endTime) {
          let convertedStartTime = this.convertToTargetTimeZone(te?.startTime)
          let convertedEndTime = this.convertToTargetTimeZone(te?.endTime)

          convertedStartTime = this.roundTime(convertedStartTime)
          convertedEndTime = this.roundTime(convertedEndTime)

          let innerFo: any = {}
          innerFo.startTime = convertedStartTime

          if (te?.endTime == '12:00 AM') {
            innerFo.endTime = convertedStartTime
            let newFo: any = {}
            newFo.day = this.weekDays[dayIndex].name
            newFo.availabilityTimeDTO = [
              { startTime: convertedStartTime, endTime: convertedEndTime }
            ]
            result.userAvailabilityDayTime.push(newFo)
            return
          }

          if (this.checkTime(convertedStartTime, convertedEndTime)) {
            innerFo.endTime = convertedStartTime
            let newFo: any = {}
            newFo.day = this.weekDays[dayIndex].name
            newFo.availabilityTimeDTO = [
              { startTime: convertedStartTime, endTime: convertedEndTime }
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

  roundTime(time: string): string {
    const momentTime = moment(time, 'hh:mm A');
    const roundedTime = momentTime.minute(Math.ceil(momentTime.minute() / 5) * 5);
    return roundedTime.format('hh:mm A');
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
    // Parse times using moment.js
    const startTime = moment(start, 'HH:mm A');
    const endTime = moment(end, 'HH:mm A');
    // Check if startTime is after endTime (spans midnight)
    const spansMidnight = startTime.isAfter(endTime);

    return spansMidnight;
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
      fo.date = moment(fo.date).format("YYYY-MM-DDTHH:mm:ss[Z]")
      return fo
    })
    let result = this.getCurrentTimezoneDateTimeset(temp)
    let finalResult: any = this.mergeSameDateDataSet(result)
    return finalResult
  }

  mergeSameDateDataSet(data: any) {
    let temp = { ...data }

    temp.userAvailabilityDateTime = temp.userAvailabilityDateTime.map((e: any, index: any) => {
      let fo = { ...e }
      fo.date = moment(fo.date).format("YYYY-MM-DDTHH:mm:ss[Z]")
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

  getInterviewDetails(interviewScheduleID: number | null) {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/get?interviewScheduleID=${interviewScheduleID}`;
    return this.http.get<any>(url);
  }

  bulkUpload(userID: number, files: any) {
    const formData = new FormData();
    formData.append('file', files);
    return this.http.post<any>(`${environment.aggBaseUrl}/Company/companyuserbulkupload?userID=${userID}`, formData)
  }

  bulkUploadNew(data: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/Company/companyuserbulkupload`, data)
  }

  checkForDuplicateUser(data: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/Company/companyuservalidationbulkupload`, data)
  }

  getallcompanyfeatures() {
    const url = `${environment.aggBaseUrl}/Company/getallcompanyfeatures`;
    return this.http.get<any>(url)
  }

  addcompanyrole(body: any) {
    const url = `${environment.aggBaseUrl}/Company/addcompanyrole`;
    return this.http.post<any>(url, body)
  }

  getallrolesandprivilege(companyID: number): Observable<DataResponseType<IRoleAndPrivilege[]>> {
    const url = `${environment.aggBaseUrl}/Company/getallrolesandprivilege?companyID=${companyID}`;
    return this.http.get<DataResponseType<IRoleAndPrivilege[]>>(url)
  }

  updatecompanyroleprivileges(body: any) {
    const url = `${environment.aggBaseUrl}/Company/updatecompanyroleprivileges`;
    return this.http.put<any>(url, body)
  }

  deletecompanyroles(roleID: number) {
    const url = `${environment.aggBaseUrl}/Company/deletecompanyroles?roleID=${roleID}`;
    return this.http.delete<any>(url)
  }

  bulkuploadusertemplate(companyId: number) {
    const url = `${environment.aggBaseUrl}/Company/bulkuploadusertemplate?companyId=${companyId}`;
    return this.http.get(url, { responseType: 'blob' })
  }

  getprivilegeforroles(roleIDs: number[]) {
    const queryString = roleIDs.map(role => `roleIDs=${role}`).join('&');
    const url = `${environment.aggBaseUrl}/Company/getprivilegeforroles?${queryString}`;
    return this.http.get<any>(url)
  }

  getcompanyuserdetails(userID: number) {
    const url = `${environment.aggBaseUrl}/Company/getcompanyuserdetails?userID=${userID}`;
    return this.http.get<any>(url)
  }

  updatecompanyuser(body: any) {
    const url = `${environment.aggBaseUrl}/Company/updatecompanyuser`;
    return this.http.put<any>(url, body)
  }

  getinterviewrecordingsaccesslink(interviewScheduleID: number | null) {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/getRecordings?interviewID=${interviewScheduleID}`;
    return this.http.get<any>(url)
  }

  getinterviewrecordingslink(interviewScheduleID: number | null) {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/getRecordings?interviewID=${interviewScheduleID}`;
    return this.http.get<any>(url)
  }

  getCompanyDahboardCardData(body: any) {
    const url = `${environment.aggBaseUrl}/Company/companydashboardcarddata`;
    return this.http.post<any>(url, body)
  }

  getCompanyDahboardGraphData(body: any) {
    const url = `${environment.aggBaseUrl}/Company/companydashboardgraphdata`;
    return this.http.post<any>(url, body)
  }

  getbotinterviewdetails(interviewScheduleID: number | null) {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/getbotinterviewdetails?interviewID=${interviewScheduleID}`;
    return this.http.get<any>(url)
  }

  inviteexternalinterviewer(payload: any) {
    const url = `${environment.aggBaseUrl}/company/inviteexternalinterviewer`;
    return this.http.post<any>(url, payload)
  }

  updateInterviewDetails(interviewData: any): Observable<any> {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/scheduleinterview`;
    return this.http.post(url, interviewData);
  }

  manualShortlist(interviewData: any): Observable<any> {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/manualshortlist`;
    return this.http.post(url, interviewData);
  }

  reschedulebot(interviewID: number) {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/reschedulebot?interviewID=${interviewID}`;
    return this.http.get(url);
  }

  reschedulecodinginterview(interviewID: number) {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/reschedulecodinginterview?interviewID=${interviewID}`;
    return this.http.get(url);
  }

  botManualSchedule(interviewData: any) {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/schedulebotinterview`;
    return this.http.post(url, interviewData);
  }

  scheduleCodingInterview(interviewData: any) {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/schedulecodinginterview`;
    return this.http.post(url, interviewData);
  }

  scheduleTelephonicInterview(interviewData: any) {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/scheduletelephonicinterview`;
    return this.http.post(url, interviewData);
  }

  getoutlookavailability(interviewData: any): Observable<any> {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/getoutlookavailibility`;
    return this.http.post<any>(url, interviewData);
  }

  cancelOutlookEvent(eventId: string, email?: string, startTime?: string, endTime?: string, interviewScheduleID?: number): Observable<any> {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/canceloutlookevent`;
    const body: any = { eventId };
    if (email) body.email = email;
    if (startTime) body.startTime = startTime;
    if (endTime) body.endTime = endTime;
    if (interviewScheduleID) body.interviewScheduleID = interviewScheduleID;
    return this.http.post<any>(url, body);
  }

  exportExcelForJobSeekersApplied(jobPostID: number) {
    const url = `${environment.aggBaseUrl}/Company/getappliedcandidateexcel?jobPostID=${jobPostID}`;
    return this.http.get(url, { responseType: 'blob' })
  }

  getRecordingLink(interviewID: number, userID: number): Observable<any> {
    const url = `${environment.apiUrl}/Company/getrecordinglink?interviewID=${interviewID}&userID=${userID}`;
    return this.http.get<any>(url);
  }

  getRecordingByToken(token: string): Observable<any> {
    const url = `${environment.apiUrl}/ScheduleInterview/getrecordingswithlink?token=${token}`;
    return this.http.get(url);
  }

  exportBillingReportExcel(dateRange: string[], companyCode: string) {
  const url = `${environment.aggBaseUrl}/Company/getbillingreportexcel`;
  const body = {
    dateRange: dateRange,
    companyCode: companyCode
  };
  return this.http.post(url, body, { responseType: 'blob' });
}

  sendOtpToEmail(firstName: string, lastName: string, email: string, consentGiven: boolean): Observable<any> {
    const url = `${environment.apiUrl}/Company/sendrecordingaccessotpemail`;
    const body = { firstName, lastName, email, consentGiven };
    return this.http.post<any>(url, body);
  }

  verifyOtp(email: string, otp: string): Observable<any> {
    const url = `${environment.apiUrl}/Company/verifyotpinemail`;
    return this.http.post<any>(url, { email, otp });
  }

  logAccess(accessDetails: { firstName: string, lastName: string, email: string, token: string }): Observable<any> {
    const url = `${environment.apiUrl}/Company/logaccess`;
    return this.http.post<any>(url, accessDetails);
  }

  bulkuploadjobposttemplate() {
    const url = `${environment.aggBaseUrl}/Company/bulkuploadjobposttemplate`;
    return this.http.get(url, { responseType: 'blob' });
  }

  getAllFileMasters(
    pageNumber: number,
    pageSize: number,
    sortAscending: boolean,
    companyID: number = 0,
    fromDate?: string,
    toDate?: string,
    fileNameSearch?: string,
    status: string = "",
    source: string = ""
  ) {
    let url = `${environment.aggBaseUrl}/Company/getallfilemasters?pageNumber=${pageNumber}&pageSize=${pageSize}&sortAscending=${sortAscending}&companyID=${companyID}`;

    if (fromDate) {
      url += `&fromDate=${encodeURIComponent(fromDate)}`;
    }
    if (toDate) {
      url += `&toDate=${encodeURIComponent(toDate)}`;
    }
    if (fileNameSearch) {
      url += `&fileNameSearch=${encodeURIComponent(fileNameSearch)}`;
    }

    url += `&status=${encodeURIComponent(status)}&source=${encodeURIComponent(source)}`;

    return this.http.get<any>(url);
  }

  uploadBulkJobsFile(companyCode: string, createdBy: string, file: File) {
    const formData = new FormData();
    formData.append('file', file);

    const url = `${environment.aggBaseUrl}/Company/uploadbulkjobs?companyCode=${companyCode}&createdBy=${createdBy}`;
    return this.http.put<any>(url, formData);
  }

  bulkuploadjobseekerstemplate() {
    const url = `${environment.aggBaseUrl}/Company/bulkuploadjobseekertemplate`;
    return this.http.get(url, { responseType: 'blob' });
  }

  uploadBulkCandidatesFile(createdBy: string, file: File, clientId?: number) {
    const formData = new FormData();
    formData.append('file', file);
  
    let url = `${environment.aggBaseUrl}/Company/uploadbulkcandidates?createdBy=${createdBy}`;
    if (clientId) {
      url += `&clientId=${clientId}`;
    }
    return this.http.put<any>(url, formData);
  }

  downloadBulkJobOrderErrorDetails(fileID: number): Observable<Blob> {
    const url = `${environment.aggBaseUrl}/Company/download-file-errordetails?fileID=${fileID}`;
    return this.http.get(url, { responseType: 'blob' });
  }

  downloadBulkJobseekerErrorDetails(fileID: number): Observable<Blob> {
    const url = `${environment.aggBaseUrl}/Company/download-bulk-jobseeker-errordetails?fileID=${fileID}`;
    return this.http.get(url, { responseType: 'blob' });
  }

  getCandidatePipeline(companyID: number) {
    const url = `${environment.aggBaseUrl}/Company/getcandidatepipeline?companyID=${companyID}`;
    return this.http.get<any>(url);
  }

  getTopRecruiters(companyID: number): Observable<ITopRecruiterResponse> {
    const url = `${environment.apiUrl}/Company/gettoprecruiter?companyID=${companyID}`;
    return this.http.get<ITopRecruiterResponse>(url);
  }
  getInterviewCount(companyId: number, month: number, year: number): Observable<any> {
    const url = `${environment.aggBaseUrl}/Company/getinterviewcount?companyId=${companyId}&month=${month}&year=${year}`;
    return this.http.get<any>(url);
  }

  getClientConfigurations(clientId: number): Observable<{ success: boolean; statusCode: number; data: IClientConfiguration[]; message: string }> {
    const url = `${environment.apiUrl}/Company/getallclientconfigurations?clientId=${clientId}`;
    return this.http.get<{ success: boolean; statusCode: number; data: IClientConfiguration[]; message: string }>(url);
  }

  // Public branding endpoints (aggregator API)
  getBrandingByCompanyCode(companyCode: string) {
    const url = `${environment.apiUrl}/Company/getbranding?companyCode=${encodeURIComponent(companyCode)}`;
    return this.http.get<any>(url);
  }

  getBrandingByCompanyId(companyId: number) {
    const url = `${environment.apiUrl}/Company/getbranding?companyID=${companyId}`;
    return this.http.get<any>(url);
  }

  updateBranding(companyID: number, themePrimaryColor: string, themeSecondaryColor: string) {
    const url = `${environment.apiUrl}/Company/updatebranding`;
    const body = { companyID, themePrimaryColor, themeSecondaryColor };
    return this.http.post<any>(url, body);
  }

  sendJobBoardShareEmail(companyID: number,toEmail: string,jobBoardUrl: string,companyName?: string,invitedByName?: string) {
    const url = `${environment.apiUrl}/Company/sendjobboardshareemail`;
    const body = { companyID, toEmail, jobBoardUrl, companyName, invitedByName };
    return this.http.post<any>(url, body);
  }

  // Get availability for interviewer with full user details
  getAvailabilityForInterviewer(email: string, jobPostID: number, round: number): Observable<any> {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/getavailabilityforinterview?email=${encodeURIComponent(email)}&jobPostID=${jobPostID}&round=${round}`;
    return this.http.get<any>(url);
  }

  sendRecordingShareEmail(payload: any): Observable<any> {
    return this.http.post(`${environment.aggBaseUrl}/company/sendrecordingshareemail`, payload);
  }

  // Get shareable link for interview timeline PDF
  getInterviewTimelineShareLink(interviewId: number): Observable<any> {
    const url = `${environment.aggBaseUrl}/company/getInterviewTimelineShareLink?interviewId=${interviewId}`;
    return this.http.get<any>(url);
  }

  // Send interview timeline PDF link via email
  sendInterviewTimelineShareEmail(payload: {
    companyID: number;
    toEmail: string;
    timelineUrl: string;
    interviewId: number;
    candidateName: string;
    jobTitle: string;
    companyName: string;
    invitedByName: string;
    pdfAttachment: string;
    pdfFileName: string;
  }): Observable<any> {
    const url = `${environment.aggBaseUrl}/company/sendInterviewTimelineShareEmail`;
    return this.http.post<any>(url, payload);
  }

  // Coding Test API Methods
  getcodingquestions(difficulty: string, numberOfQuestions: number, programmingLanguage?: string, jobDescription?: string): Observable<any> {
    const url = `${environment.aggBaseUrl}/Common/getcodingquestions`;
    const body = {
      difficulty,
      numberOfQuestions,
      programmingLanguage: programmingLanguage || '',
      jobDescription: jobDescription || ''
    };
    return this.http.post<any>(url, body);
  }

  getCodingTestQuestionsByToken(token: string): Observable<any> {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/getcodingtestquestions?token=${token}`;
    return this.http.get<any>(url);
  }

  evaluatecodingquestions(payload: any): Observable<any> {
    const url = `${environment.aggBaseUrl}/Common/evaluatecodingquestions`;
    const body = {
      userCode: typeof payload.userCode === 'string' ? payload.userCode : String(payload.userCode ?? ''),
      programmingLanguage: payload.programmingLanguage,
      testCases: payload.testCases || [],
      description: typeof payload.description === 'string' ? payload.description : String(payload.description ?? ''),
      expectedOutput: typeof payload.expectedOutput === 'string' ? payload.expectedOutput : String(payload.expectedOutput ?? '')
    };
    return this.http.post<any>(url, body);
  }

  getCodingTestQuestions(token: string): Observable<any> {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/getcodingtestquestions?token=${token}`;
    return this.http.get<any>(url);
  }

  saveCodingQuestionResult(payload: any): Observable<any> {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/savecodingquestionresultBOT`;
    return this.http.post<any>(url, payload);
  }

  getCodingTestResults(interviewScheduleID: number, jobPostID?: number): Observable<any> {
    // IMPORTANT: This method differentiates between freelancer and candidate interviews based on jobPostID
    // - Freelancer interviews: jobPostID === 1 → uses new endpoint /ScheduleInterview/getcodingtestresults
    // - Candidate interviews: jobPostID !== 1 (or undefined/null) → uses old endpoint /CodingTest/getcodingtestresults
    // This ensures candidate flow is NOT affected by the endpoint change
    const baseUrl = jobPostID === 1 
      ? `${environment.aggBaseUrl}/ScheduleInterview/getcodingtestresults`
      : `${environment.aggBaseUrl}/CodingTest/getcodingtestresults`;
    const url = `${baseUrl}?interviewScheduleID=${interviewScheduleID}`;
    return this.http.get<any>(url);
  }

  getJobMatch(userID: number, jobPostID: number): Observable<any> {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/getjobmatch?userID=${userID}&jobPostID=${jobPostID}`;
    return this.http.get<any>(url);
  }

}

export type getCompanyBenefitsResponse = Prettier<DataResponseType<ICompanyBenefit[]>>
export type getCompanyUsersResponse = Prettier<DataResponseType<ICompanyUser[]>>
