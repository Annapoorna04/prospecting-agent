import { Injectable } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { ICompanyDetailsFormGroup, IcompanyBasicDetailsFormGroup, ICompanyProfileRequestPayload, ICompanyProfileFormGroup, IEditCompanyFormGroup, IEditCompanyAdditionalDetailsFormGroup, IEditCompanyBasicDetailsFormGroup, ICompanyUser } from '../models/company.model';
import { select, Store } from '@ngrx/store';
import { IAppState } from 'src/app/core/store/core.state';
import { getDefaultCompany, ICompany } from 'src/app/core/interfaces/company';
import { selectCurrentCompany } from 'src/app/core/store/company/company.selectors';
import { map, switchMap } from 'rxjs';
import { filter } from 'rxjs';
import { ICurrentUser } from 'src/app/core/interfaces/current-user';
import { combineLatest } from 'rxjs';
import { selectLoggedInUser } from 'src/app/core/store/core.selectors';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { HttpClient } from '@angular/common/http';
import { selectCountryById } from 'src/app/core/store/master-data/master-data.selectors';
import { ICountry } from 'src/app/shared/models/master-data.model';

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
      countryId: new FormControl({ value: this.currentCompany?.countryID ?? 1, disabled: !isEditMode }, { nonNullable: true }),
      email: new FormControl({ value: this.currentUser?.email ?? '', disabled: true }, { nonNullable: true }),
      firstName: new FormControl({ value: this.currentUser?.firstName ?? '', disabled: !isEditMode }, { nonNullable: true }),
      lastName: new FormControl({ value: this.currentUser?.lastname ?? '', disabled: !isEditMode }, { nonNullable: true }),
    });
  }

  createDetailsFormGroup(): FormGroup {
    return new FormGroup<ICompanyDetailsFormGroup>({
      logo: new FormControl(this.currentCompany?.companyLogo ?? `${environment.imageSrc}/dummy-user.png`, { nonNullable: true }),
      // logo: new FormControl(this.currentCompany?.companyLogo ?? '../../../../../assets/images/dummy-user.png', { nonNullable: true }),
      phoneISDCode: new FormControl(this.currentCompany?.phoneCode ?? 1, { nonNullable: true }),
      phoneNumber: new FormControl(this.currentCompany?.phoneNumber ?? '', { nonNullable: true }),
      mobileISDCode: new FormControl(this.currentCompany?.mobileCode ?? 1, { nonNullable: true }),
      mobileNumber: new FormControl(this.currentCompany?.mobileNumber ?? '', { nonNullable: true }),
      stateId: new FormControl(this.currentCompany?.stateID ?? 1, { nonNullable: true }),
      cityId: new FormControl(this.currentCompany?.cityID ?? 1, { nonNullable: true }),
      industryId: new FormControl(this.currentCompany?.industryID ?? 1, { nonNullable: true }),
      departmentId: new FormControl(this.currentCompany?.departmentID ?? 1, { nonNullable: true }),
      roleId: new FormControl(this.currentCompany?.roleID ?? 1, { nonNullable: true }),
      postalCode: new FormControl(this.currentCompany?.zipCode ?? '', { nonNullable: true }),
      companySizeId: new FormControl(this.currentCompany?.companySizeID ?? 1, { nonNullable: true }),
      revenueId: new FormControl(this.currentCompany?.companyRevenueID ?? 1, { nonNullable: true }),
      webSiteUrl: new FormControl(this.currentCompany?.companyWebsiteUrl ?? '', { nonNullable: true }),
      address: new FormControl(this.currentCompany?.companyAddress ?? '', { nonNullable: true }),
      vat: new FormControl(this.currentCompany?.vat ?? '', { nonNullable: true }),
      colorTheme: new FormControl(this.currentCompany?.themeColour ?? '', { nonNullable: true }),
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
      countryId: new FormControl(this.currentCompany?.countryID ?? 1, { nonNullable: true }),
      email: new FormControl(this.currentUser?.email ?? '', { nonNullable: true }),
      firstName: new FormControl(this.currentUser?.firstName ?? '', { nonNullable: true }),
      lastName: new FormControl(this.currentUser?.lastname ?? '', { nonNullable: true }),
      logo: new FormControl(this.currentCompany?.companyLogo ?? `${environment.imageSrc}/dummy-user.png`, { nonNullable: true }),
      // logo: new FormControl(this.currentCompany?.companyLogo ?? '../../../../../assets/images/dummy-user.png', { nonNullable: true }),
      mobileISDCode: new FormControl(this.currentCompany?.mobileCode ?? 1, { nonNullable: true }),
      mobileNumber: new FormControl(this.currentCompany?.mobileNumber.split('-')[1] ?? this.currentCompany?.mobileNumber.split('-')[0] ?? '', { nonNullable: true }),
      webSiteUrl: new FormControl(this.currentCompany?.companyWebsiteUrl ?? '', { nonNullable: true }),
      stateId: new FormControl(this.currentCompany?.stateID ?? 1, { nonNullable: true }),
      cityId: new FormControl(this.currentCompany?.cityID ?? 1, { nonNullable: true }),
    });
  }

  editBasicDetailsFormGroup(): FormGroup<IEditCompanyBasicDetailsFormGroup> {
    return new FormGroup<IEditCompanyBasicDetailsFormGroup>({
      phoneISDCode: new FormControl(this.currentCompany?.phoneCode ?? 1, { nonNullable: true }),
      phoneNumber: new FormControl(this.currentCompany?.phoneNumber.split('-')[1] ?? this.currentCompany?.phoneNumber.split('-')[0] ?? '', { nonNullable: true }),
      industryId: new FormControl(this.currentCompany?.industryID ?? 1, { nonNullable: true }),
      departmentId: new FormControl(this.currentCompany?.departmentID ?? 1, { nonNullable: true }),
      roleId: new FormControl(this.currentCompany?.roleID ?? 1, { nonNullable: true }),
      stateId: new FormControl(this.currentCompany?.stateID ?? 1, { nonNullable: true }),
      cityId: new FormControl(this.currentCompany?.cityID ?? 1, { nonNullable: true }),
      postalCode: new FormControl(this.currentCompany?.zipCode ?? '', { nonNullable: true }),
      companySizeId: new FormControl(this.currentCompany?.companySizeID ?? 1, { nonNullable: true }),
      revenueId: new FormControl(this.currentCompany?.companyRevenueID ?? 1, { nonNullable: true }),
      address: new FormControl(this.currentCompany?.companyAddress ?? '', { nonNullable: true }),
      vat: new FormControl(this.currentCompany?.vat ?? '', { nonNullable: true }),
      themeColour: new FormControl(this.currentCompany?.themeColour ?? '', { nonNullable: true }),
      mobileISDCode: new FormControl(this.currentCompany?.mobileCode ?? 1, { nonNullable: true }),
      mobileNumber: new FormControl(this.currentCompany?.mobileNumber.split('-')[1] ?? this.currentCompany?.mobileNumber.split('-')[0] ?? '', { nonNullable: true }),
    });
  }

  updateCompanyprofile(requestPayload: ICompanyProfileRequestPayload) {
    const url = `${environment.aggBaseUrl}/Company/update`;

    return this.http.put<any>(url, requestPayload);
  }

  getAllCompanies(): Observable<ICompany[]> {
    const url = `${environment.aggBaseUrl}/Company/getall`;

    return this.http.get<ICompany[]>(url);
  }

  getCompanyUsers(): Observable<ICompanyUser[]> {
    return this.http.get<ICompanyUser[]>(`${environment.aggBaseUrl}/Company/getUsers?companyId=1`);
  }
}
