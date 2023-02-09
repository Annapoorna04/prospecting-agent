import { Injectable } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { ICompanyDetailsFormGroup, IcompanyBasicDetailsFormGroup, ICompanyProfileRequestPayload, ICompanyProfileFormGroup } from '../models/company.model';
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

@Injectable({
  providedIn: 'root'
})
export class CompanyService {
  currentCompany: ICompany | null;
  currentUser?: ICurrentUser | null;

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

  createCompanyBasicDetailsFormGroup(countryName: string, isEditMode = false): FormGroup {
    return new FormGroup<IcompanyBasicDetailsFormGroup>({
      companyName: new FormControl({ value: this.currentCompany?.companyName ?? '', disabled: !isEditMode }, { nonNullable: true }),
      country: new FormControl({ value: countryName, disabled: !isEditMode }, { nonNullable: true }),
      countryId: new FormControl({ value: this.currentCompany?.countryID ?? 1, disabled: !isEditMode }, { nonNullable: true }),
      email: new FormControl({ value: this.currentUser?.email ?? '', disabled: true }, { nonNullable: true }),
      firstName: new FormControl({ value: this.currentUser?.firstName ?? '', disabled: !isEditMode }, { nonNullable: true }),
      lastName: new FormControl({ value: this.currentUser?.lastName ?? '', disabled: !isEditMode }, { nonNullable: true }),
    });
  }

  createDetailsFormGroup(): FormGroup {
    return new FormGroup<ICompanyDetailsFormGroup>({
      logo: new FormControl(this.currentCompany?.companyLogo ?? '../../../../../assets/images/dummy-user.png', { nonNullable: true }),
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

  updateCompanyprofile(requestPayload: ICompanyProfileRequestPayload) {
    const url = `${environment.aggBaseUrl}/Company/update`;

    return this.http.put<any>(url, requestPayload);
  }
}
