import { Injectable } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { select, Store } from '@ngrx/store';
import { map, of, switchMap } from 'rxjs';
import { filter } from 'rxjs';
import { combineLatest } from 'rxjs';
import { Observable } from 'rxjs';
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
import { ICompanyDetailsFormGroup, ICompanyProfileCreateRequest, ICompanyProfileFormGroup, ICompanyProfileUpdateRequest, ICompanyUser, IEditCompanyAdditionalDetailsFormGroup, IEditCompanyBasicDetailsFormGroup, IEditCompanyFormGroup, IEditCompanyUserFormGroup, ISetAvailability, IcompanyBasicDetailsFormGroup } from '../models/company.model';

@Injectable({
  providedIn: 'root'
})
export class CompanyService {
  currentCompany: ICompany | null;
  currentUser?: ICurrentUser | null;
  currentCountry!: ICountry | undefined;

  val = { "success": true, "statusCode": 200, "data": { "totalRecords": 5, "pageoffSet": 1, "companyUsers": [{ "userID": 355, "firstName": "sharath", "lastName": "nandala", "email": "test@nscp.com", "mobile": "", "roleName": "COMPANY_ADMIN", "isActive": true, "isApproved": true, "designation": "" }, { "userID": 356, "firstName": "saceda", "lastName": "solutions", "email": "Test1@nscp.com", "mobile": "", "roleName": "COMPANY_USER", "isActive": true, "isApproved": false, "designation": "" }, { "userID": 357, "firstName": "saceda", "lastName": "solutions", "email": "Test2@nscp.com", "mobile": "", "roleName": "COMPANY_USER", "isActive": true, "isApproved": false, "designation": "DotNetTechLead" }, { "userID": 358, "firstName": "saceda", "lastName": "solutions", "email": "Test3@nscp.com", "mobile": "", "roleName": "COMPANY_USER", "isActive": true, "isApproved": false, "designation": "HrSeniorManager" }, { "userID": 359, "firstName": "saceda", "lastName": "solutions", "email": "Test4@nscp.com", "mobile": "", "roleName": "COMPANY_USER", "isActive": true, "isApproved": false, "designation": "HrJuniorManager" }] }, "message": "fetched Users response data !!" }

  constructor(private store: Store<IAppState>, private http: HttpClient) {
    this.currentCompany = getDefaultCompany();
  }

  getCompanyUser(userId: any) {
    return this.http.get(`${environment.aggBaseUrl}/Company/getusercompany?UserID=${userId}`)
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
    // const logo = this.getLogoPath();
    const logo = this.currentCompany?.companyLogo ? this.getLogoPath() : '';
    return new FormGroup<ICompanyDetailsFormGroup>({
      companyLogo: new FormControl(this.currentCompany?.companyLogo ?? '', { nonNullable: false, validators: [] }),
      companyLogoFileType: new FormControl(this.currentCompany?.companyLogoFileType ?? '', { nonNullable: false }),
      phoneISDCode: new FormControl(this.currentCompany?.phoneCode ?? 1, { nonNullable: true }),
      // phoneNumber: new FormControl(this.currentCompany?.phoneNumber ?? '', { nonNullable: true, validators: [Validators.required,Validators.minLength(10),Validators.maxLength(10)]}),
      phoneNumber: new FormControl(this.currentCompany?.phoneNumber ?? '', { nonNullable: true, validators: [Validators.required] }),
      // mobileISDCode: new FormControl(this.currentCompany?.mobileCode ?? 1, { nonNullable: true }),frz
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

  getLogoPath(): string {
    const logoPath = `${environment.imageSrc}/`;
    const logoFileIndex = this.currentCompany?.companyLogo?.lastIndexOf('/') ?? 0;
    const logoFile = logoFileIndex > 0
      ? this.currentCompany?.companyLogo?.substring(logoFileIndex + 1)
      : 'dummy-user.png';
    return logoPath + logoFile;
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
    const logo = this.getLogoPath();
    return new FormGroup<IEditCompanyAdditionalDetailsFormGroup>({
      companyName: new FormControl(this.currentCompany?.companyName ?? '', { nonNullable: true }),
      country: new FormControl(this.currentCountry?.countryName ?? '', { nonNullable: true }),
      countryID: new FormControl(this.currentUser?.countryID ?? 1, { nonNullable: true }),
      email: new FormControl(this.currentUser?.email ?? '', { nonNullable: true }),
      firstName: new FormControl(this.currentUser?.firstName ?? '', { nonNullable: true }),
      lastName: new FormControl(this.currentUser?.lastname ?? '', { nonNullable: true }),
      companyLogo: new FormControl(this.currentCompany?.companyLogo ?? '', { nonNullable: true }),
      companyLogoFileType: new FormControl(this.currentCompany?.companyLogo ?? '', { nonNullable: true }),
      // mobileISDCode: new FormControl(this.currentCompany?.mobileCode ?? 1, { nonNullable: true }),
      // mobileNumber: new FormControl(this.currentCompany?.mobileNumber?.split('-')?.[1] ?? this.currentCompany?.mobileNumber?.split('-')?.[0] ?? '', { nonNullable: true }),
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
      // mobileISDCode: new FormControl(this.currentCompany?.mobileCode ?? 1, { nonNullable: true }),
      // mobileNumber: new FormControl(this.currentCompany?.mobileNumber?.split('-')?.[1] ?? this.currentCompany?.mobileNumber?.split('-')?.[0] ?? 'NA', { nonNullable: true }),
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
        phone: addDetails.controls.phoneNumber.value ? addDetails.controls.phoneISDCode.value + "-" + addDetails.controls.phoneNumber.value : null,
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
      // companyLogo:  null,
      // companyLogoFileType:  null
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
        phone: basicDetails.controls.phoneISDCode.value + "-" + basicDetails.controls.phoneNumber.value,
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

  // updateCompanyprofile(requestPayload: ICompanyProfileCreateRequest) {
  //   const url = `${environment.aggBaseUrl}/Company/update`;

  //   return this.http.put<any>(url, requestPayload);
  // }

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
    // return of(this.val)
  }

  getCompanyUsersListWithFilter(body: any) {
    const url = `${environment.aggBaseUrl}/Company/getcompanyusersbyfilter`;
    return this.http.post<any>(url, body)
    // return of(this.val)
  }

  changeUserStatus(body: any) {
    const url = `${environment.aggBaseUrl}/Company/changeuserstatus`;
    return this.http.put<any>(url, body)
    // return of(this.val)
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
  getAvailability(userID: number) {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/getavailability?userID=${userID}`;
    return this.http.get<any>(url).pipe(
      map(res => res.data)
    );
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


  getCompanyUsersByID(companyId: number | null = null): Observable<getCompanyUsersResponse> {
    const url = `${environment.aggBaseUrl}/Company/getUsers?companyId=${companyId}`;
    return this.http.get<getCompanyUsersResponse>(url).pipe(
      map(Data => {
        Data.data.map(obj => obj.fullName = obj.firstName + ' ' + obj.lastName);
        Data.data.map(obj => obj.poc = obj.firstName + ' ' + obj.lastName + ' (' + obj.email + ')')
        return Data;
      })
    );
  }

  redeemCoupon(body: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/Company/redeemcoupon`, body)
  }
}

export type getCompanyBenefitsResponse = Prettier<DataResponseType<ICompanyBenefit[]>>
export type getCompanyUsersResponse = Prettier<DataResponseType<ICompanyUser[]>>

