import { Component, OnInit, OnDestroy } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { combineLatest, take, map } from 'rxjs';
import { ICompany } from 'src/app/core/interfaces/company';
import { ICurrentUser } from 'src/app/core/interfaces/current-user';
import { selectCurrentCompany } from 'src/app/core/store/company/company.selectors';
import { selectLoggedInUser } from 'src/app/core/store/core.selectors';
import { IAppState } from 'src/app/core/store/core.state';
import { FormGroup, Validators } from '@angular/forms';
import { ICompanyProfileRequestPayload, IEditCompanyAdditionalDetailsFormGroup, IEditCompanyBasicDetailsFormGroup, IEditCompanyFormGroup, overWriteCompanyProfileRequest } from '../models/company.model';
import { CompanyService } from '../services/company.service';
import { MessageService } from 'primeng/api';
import { ICity, ICountry, IMasterData, IState } from 'src/app/shared/models/master-data.model';
import { getDefaultMasterData, IMasterDataState } from 'src/app/core/store/master-data/master-data.state';
import { selectMasterData } from 'src/app/core/store/master-data/master-data.selectors';
import { setCurrentCompanyAction } from 'src/app/core/store/company/company.actions';
import { MessageConstants } from 'src/app/shared/constants/shared.constants';
import { setLoginUserAction } from 'src/app/core/store/core.actions';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'hb-view-company-profile',
  templateUrl: './view-company-profile.component.html',
  styleUrls: ['./view-company-profile.component.scss']
})
export class ViewCompanyProfileComponent implements OnInit, OnDestroy {
  display: boolean = false;
  basicDetailsModalDisplay: boolean = false;
  accountDetailsModalDisplay: boolean = false;
  additionalDetailsModalDisplay: boolean = false;
  currentCompany!: ICompany | null;
  currentUser!: ICurrentUser | null;
  editCompanyProfileForm!: FormGroup<IEditCompanyFormGroup>;
  masterData: IMasterData | IMasterDataState | null = getDefaultMasterData();
  countryId: number = 0;
  states?: IState[] = [];
  cities?: ICity[] = [];
  isdCodes?: ICountry[] = [];
  isAlive = true;
  activeTab = 0;

  constructor(
    private store: Store<IAppState>,
    private companyService: CompanyService,
    private toastService: MessageService
  ) { }

  ngOnInit(): void {
    combineLatest([
      this.store.pipe(select(selectCurrentCompany)),
      this.store.pipe(select(selectLoggedInUser)),
      this.store.pipe(select(selectMasterData), take(1))
    ]).pipe(
      map(([company, user, masterData]) => {
        this.currentCompany = company;
        this.currentUser = user;
        this.masterData = masterData;

        this.countryId = this.currentCompany?.countryID ?? 0;
        this.isdCodes = this.masterData?.countries?.filter(c => c.isActive)?.sort() ?? [];
        this.isdCodes.sort((a, b) => (a.isdCode ?? 0) - (b.isdCode ?? 0));

        this.editCompanyProfileForm = this.companyService.createEditProfileFormGroup(this.currentCompany, this.currentUser);
        this.setStates(this.countryId);
        this.setValidators();
        const basicDetailsFormGroup = this.editCompanyProfileForm.controls.basicDetails;
        const currentCountryIsd = this.isdCodes?.find(i => i.countryID === this.countryId)?.isdCode ?? 1;
        this.editCompanyProfileForm.controls.basicDetails.get('phoneISDCode')?.setValue(currentCountryIsd);
        basicDetailsFormGroup.get('mobileISDCode')?.setValue(currentCountryIsd);
      })
    ).subscribe();
  }

  toggleBasicDetailsModal() {
    this.basicDetailsModalDisplay = !this.basicDetailsModalDisplay;
  }

  toggleAccountDetailsModal() {
    this.accountDetailsModalDisplay = !this.accountDetailsModalDisplay;
  }
  toggleAdditionalDetailsModal() {
    this.additionalDetailsModalDisplay = !this.additionalDetailsModalDisplay;
  }

  setStates(countryId: number): void {
    this.states = this.masterData?.states
      ?.filter(s => s.countryID === countryId)
      .sort((a, b) => a.stateName.localeCompare(b.stateName));
    if (this.states ) this.setCities(this.currentCompany?.stateID ?? this.states[0].stateID);
  }

  setCities(stateId: number): void {
    this.cities = this.masterData?.cities
      ?.filter(s => s.stateID === stateId)
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName));
  }

  setValidators(): void {
    const requiredFields = [
      'phoneNumber',
      'mobileNumber',
      'stateId',
      'cityId',
      'industryId',
      'postalCode',
      'webSiteUrl'
    ];
    const basicDetailsFormGroup = this.editCompanyProfileForm.controls.basicDetails;
    requiredFields.forEach(field => {
      basicDetailsFormGroup.get(field)?.setValidators(Validators.required);
    });

    const currentCountryIsd = this.isdCodes?.find(i => i.countryID === this.countryId)?.isdCode ?? 1;
    basicDetailsFormGroup.get('phoneISDCode')?.setValue(currentCountryIsd);
    basicDetailsFormGroup.get('mobileISDCode')?.setValue(currentCountryIsd);

    // basicDetailsFormGroup.get('phoneISDCode')?.disable(); TODO: Discuss and disable changing ISD codes.
    // basicDetailsFormGroup.get('mobileISDCode')?.disable();
    basicDetailsFormGroup.get('colorTheme')?.disable();
  }

  onSave(modal: string): void {
    const basicDetails: FormGroup<IEditCompanyBasicDetailsFormGroup> = this.editCompanyProfileForm.controls.basicDetails;
    const addDetails: FormGroup<IEditCompanyAdditionalDetailsFormGroup> = this.editCompanyProfileForm.controls.additionalDetails;

    const updatedUser: ICurrentUser = {
      companyID: this.currentCompany?.companyID ?? 0,
      email: addDetails.controls.email.value,
      firstName: addDetails.controls.firstName.value,
      lastname: addDetails.controls.lastName.value,
      roles: this.currentUser?.roles ?? [],
      userType: this.currentUser?.userType ?? ''
    }
    const updatedCompany: ICompanyProfileRequestPayload = {
      companyID: this.currentCompany?.companyID ?? 0,
      companyName: addDetails.value.companyName ?? '',
      countryID: addDetails.value.countryId ?? 1,
      BusinessEmail: addDetails.controls.email.value,
      firstName: addDetails.controls.firstName.value,
      lastName: addDetails.controls.lastName.value,
      companyLogo: addDetails.controls.logo.value,
      phoneNumber: basicDetails.value.phoneISDCode + '-' + basicDetails.value.phoneNumber,
      mobileNumber: addDetails.value.mobileISDCode + '-' + addDetails.value.mobileNumber,
      stateID: addDetails.value.stateId ?? 1,
      cityID: addDetails.value.cityId ?? 1,
      industryID: basicDetails.value.industryId ?? 1,
      departmentID: basicDetails.value.departmentId ?? 1,
      roleID: basicDetails.value.roleId ?? 1,
      zipCode: basicDetails.value.postalCode ?? '',
      companySizeID: basicDetails.value.companySizeId ?? 1,
      companyWebsiteUrl: addDetails.value.webSiteUrl ?? '',
      companyAddress: basicDetails.value.address ?? '',
      companyRevenueID: basicDetails.value.revenueId ?? 1,
      vat: basicDetails.value.vat ?? '',
      themeColour: basicDetails.value.themeColour ?? '',
      isActive: true,
      isDeleted: false
    };

    this.companyService.updateCompanyprofile(updatedCompany).subscribe({
      next: (response) => {
        if (response?.status === MessageConstants.success) {
          this.toastService.add({
            summary: 'Profile Update',
            severity: 'success',
            detail: 'Profile details updated successfully..'
          });


          this.store.dispatch(setCurrentCompanyAction({
            company: {
              ...updatedCompany,
              mobileCode: addDetails.value.mobileISDCode ?? 1,
              phoneCode: basicDetails.value.phoneISDCode ?? 1,
              mobileNumber: addDetails.value.mobileNumber?.split('-')[1] ?? addDetails.value.mobileNumber?.split('-')[0] ?? '',
              phoneNumber: basicDetails.value.phoneNumber?.split('-')[1] ?? basicDetails.value.phoneNumber?.split('-')[0] ?? ''
            }
          }));

          this.store.dispatch(setLoginUserAction(updatedUser));

          if (modal === 'basicDetailsModalDisplay') this.toggleBasicDetailsModal();
          else if (modal === 'accountDetailsModalDisplay') this.toggleAccountDetailsModal();
          else if (modal === 'additionalDetailsModalDisplay') this.toggleAdditionalDetailsModal();
        }
      }
    });
  }

  openModal() {
    if (this.activeTab === 0) {
      this.toggleBasicDetailsModal();
    } else {
      this.toggleAccountDetailsModal();
    }
  }

  ngOnDestroy(): void {
    this.isAlive = false;
  }
  images = {
    dummy: `${environment.imageSrc}/dummy-user.png`,
  }
}
