import { Injectable } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { select, Store } from '@ngrx/store';
import { map, switchMap } from 'rxjs';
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
import { ILocation } from '../../../shared/models/shared.models';
import { ICompanyDetailsFormGroup, ICompanyProfileCreateRequest, ICompanyProfileFormGroup, ICompanyProfileUpdateRequest, ICompanyUser, IEditCompanyAdditionalDetailsFormGroup, IEditCompanyBasicDetailsFormGroup, IEditCompanyFormGroup, IEditCompanyUserFormGroup, IcompanyBasicDetailsFormGroup } from '../models/company.model';

@Injectable({
  providedIn: 'root'
})
export class CompanyService {
  currentCompany: ICompany | null;
  currentUser?: ICurrentUser | null;
  currentCountry!: ICountry | undefined;

  constructor(private store: Store<IAppState>, private http: HttpClient) {
    this.currentCompany = getDefaultCompany();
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
      logo: new FormControl(this.currentCompany?.companyLogo ?? '', { nonNullable: true }),
      phoneISDCode: new FormControl(this.currentCompany?.phoneCode ?? 1, { nonNullable: true }),
      phoneNumber: new FormControl(this.currentCompany?.phoneNumber ?? '', { nonNullable: true }),
      mobileISDCode: new FormControl(this.currentCompany?.mobileCode ?? 1, { nonNullable: true }),
      mobileNumber: new FormControl(this.currentCompany?.mobileNumber ?? '', { nonNullable: true }),
      industryId: new FormControl(this.currentCompany?.industryID ?? 1, { nonNullable: true, validators: [Validators.required] }),
      departmentId: new FormControl(this.currentCompany?.departmentID ?? 0, { nonNullable: true }),
      industryRoleID: new FormControl(this.currentCompany?.industryRoleID ?? 1, { nonNullable: true, validators: [Validators.required] }),
      companySizeId: new FormControl(this.currentCompany?.companySizeID ?? 0, { nonNullable: true }),
      revenueId: new FormControl(this.currentCompany?.companyRevenueID ?? 0, { nonNullable: true }),
      webSiteUrl: new FormControl(this.currentCompany?.companyWebsiteUrl ?? '', {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern('(https?://)?([\\da-z.-]+)\\.([a-z.]{2,6})[/\\w .-]*/?')]
      }),
      address: new FormControl(this.currentCompany?.companyAddress ?? '', { nonNullable: true }),
      vat: new FormControl(this.currentCompany?.vat ?? '', { nonNullable: true }),
      colorTheme: new FormControl(this.currentCompany?.themeColour ?? '', { nonNullable: true }),
      aboutCompany: new FormControl(this.currentCompany?.aboutCompany ?? '', { nonNullable: true, validators: [Validators.required] })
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
      logo: new FormControl(this.currentCompany?.companyLogo ?? '', { nonNullable: true }),
      mobileISDCode: new FormControl(this.currentCompany?.mobileCode ?? 1, { nonNullable: true }),
      mobileNumber: new FormControl(this.currentCompany?.mobileNumber?.split('-')?.[1] ?? this.currentCompany?.mobileNumber?.split('-')?.[0] ?? '', { nonNullable: true }),
      webSiteUrl: new FormControl(this.currentCompany?.companyWebsiteUrl ?? '', { nonNullable: true }),
      stateId: new FormControl(this.currentCompany?.stateID ?? 1, { nonNullable: true }),
      cityId: new FormControl(this.currentCompany?.cityID ?? 1, { nonNullable: true }),
    });
  }

  editBasicDetailsFormGroup(): FormGroup<IEditCompanyBasicDetailsFormGroup> {
    return new FormGroup<IEditCompanyBasicDetailsFormGroup>({
      phoneISDCode: new FormControl(this.currentCompany?.phoneCode ?? 1, { nonNullable: true }),
      phoneNumber: new FormControl(this.currentCompany?.phoneNumber?.split('-')?.[1] ?? this.currentCompany?.phoneNumber?.split('-')?.[0] ?? 'NA', { nonNullable: true }),
      industryId: new FormControl(this.currentCompany?.industryID ?? 1, { nonNullable: true }),
      departmentId: new FormControl(this.currentCompany?.departmentID ?? 1, { nonNullable: true }),
      industryRoleID: new FormControl(this.currentCompany?.industryRoleID ?? 1, { nonNullable: true }),
      companySizeId: new FormControl(this.currentCompany?.companySizeID ?? 1, { nonNullable: true }),
      revenueId: new FormControl(this.currentCompany?.companyRevenueID ?? 1, { nonNullable: true }),
      address: new FormControl(this.currentCompany?.companyAddress ?? '', { nonNullable: true }),
      vat: new FormControl(this.currentCompany?.vat ?? '', { nonNullable: true }),
      themeColour: new FormControl(this.currentCompany?.themeColour ?? '', { nonNullable: true }),
      mobileISDCode: new FormControl(this.currentCompany?.mobileCode ?? 1, { nonNullable: true }),
      mobileNumber: new FormControl(this.currentCompany?.mobileNumber?.split('-')?.[1] ?? this.currentCompany?.mobileNumber?.split('-')?.[0] ?? 'NA', { nonNullable: true }),
      aboutCompany: new FormControl(this.currentCompany?.aboutCompany ?? '', { nonNullable: true })
    });
  }

  createProfilePayload(companyProfileForm: FormGroup<ICompanyProfileFormGroup>,
    locations: ILocation[],companyBenefits:ICompanyBenefit[]): ICompanyProfileCreateRequest {
    const basicDetails: FormGroup<IcompanyBasicDetailsFormGroup> = companyProfileForm.controls.basicDetails;
    const addDetails: FormGroup<ICompanyDetailsFormGroup> = companyProfileForm.controls.additionalDetails;

    return {
      userID: this.currentCompany?.userID ?? 0,
      locations,
      companyProfile: {
        companyID: this.currentCompany?.companyID ?? 0,
        companyName: basicDetails.controls.companyName.value,
        companyLogo: addDetails.controls.logo.value,
        aboutCompany: addDetails.controls.aboutCompany.value,
        industryID: addDetails.controls.industryId.value,
        departmentID: addDetails.controls.departmentId.value,
        industryRoleID: addDetails.controls.industryRoleID.value,
        companySizeID: addDetails.controls.companySizeId.value,
        companyWebsiteUrl: addDetails.controls.webSiteUrl.value,
        companyAddress: addDetails.controls.address.value,
        companyRevenueID: addDetails.controls.revenueId.value,
        vat: addDetails.controls.vat.value,
        themeColour: addDetails.controls.colorTheme.value,
        createdBy: this.currentCompany?.createdBy ?? '',
        modifiedBy: this.currentUser?.userID?.toString() ?? 'NA',
        createdDate: new Date(),
        modifiedDate: new Date(),
        isActive: true,
        isDeleted: false
      },
      companyBenefits
    }
  }

  editProfilePayload(editCompanyProfileForm: FormGroup<IEditCompanyFormGroup>, locations: ILocation[],companyBenefits:ICompanyBenefit[]): ICompanyProfileUpdateRequest {
    const basicDetails: FormGroup<IEditCompanyBasicDetailsFormGroup> = editCompanyProfileForm.controls.basicDetails;
    const addDetails: FormGroup<IEditCompanyAdditionalDetailsFormGroup> = editCompanyProfileForm.controls.additionalDetails;
    
    return {
      userID: this.currentCompany?.userID ?? 0,
      firstName: addDetails.controls.firstName.value,
      lastName: addDetails.controls.lastName.value,
      countryID: addDetails.controls.countryID.value,
      locations,
      companyProfile: {
        companyID: this.currentCompany?.companyID ?? 0,
        companyName: addDetails.controls.companyName.value,
        companyLogo: addDetails.controls.logo.value,
        aboutCompany: basicDetails.controls.aboutCompany.value,
        industryID: basicDetails.controls.industryId.value,
        departmentID: basicDetails.controls.departmentId.value,
        industryRoleID: basicDetails.controls.industryRoleID.value,
        companySizeID: basicDetails.controls.companySizeId.value,
        companyWebsiteUrl: addDetails.controls.webSiteUrl.value,
        companyAddress: basicDetails.controls.address.value,
        companyRevenueID: basicDetails.controls.revenueId.value,
        vat: basicDetails.controls.vat.value,
        themeColour: basicDetails.controls.themeColour.value,
        createdBy: this.currentCompany?.createdBy ?? '',
        modifiedBy: this.currentUser?.userID?.toString() ?? 'NA',
        createdDate: new Date(),
        modifiedDate: new Date(),
        isActive: true,
        isDeleted: false
      },
      companyBenefits
    }
  }

  createCompanyprofile(requestPayload: ICompanyProfileCreateRequest) {
    const url = `${environment.aggBaseUrl}/Company/create`;

    return this.http.post<any>(url, requestPayload);
  }

  updateCompanyprofile(requestPayload: ICompanyProfileCreateRequest) {
    const url = `${environment.aggBaseUrl}/Company/update`;

    return this.http.put<any>(url, requestPayload);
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

  deleteCompanyUser(userID: number | undefined): Observable<any> {
    return this.http.post(`${environment.aggBaseUrl}/Company/deleteuser?userId=${userID}`, {});
  }

  getAllCompanies(): Observable<ICompany[]> {
    const url = `${environment.aggBaseUrl}/Company/getall`;

    return this.http.get<ICompany[]>(url);
  }

  getCompanyUsers(companyId: number | undefined): Observable<ICompanyUser[]> {
    const url = `${environment.aggBaseUrl}/Company/getUsers?companyId=${companyId}`;
    return this.http.get<ICompanyUser[]>(url).pipe(
      map(data => {
        data.map(obj => obj.fullName = obj.firstName + ' ' + obj.lastName);
        return data;
      })
    );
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
}