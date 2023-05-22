import { Component, OnInit, OnDestroy } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { combineLatest, map, distinctUntilChanged, takeWhile } from 'rxjs';
import { ICompany } from 'src/app/core/interfaces/company';
import { ICurrentUser } from 'src/app/core/interfaces/current-user';
import { selectCurrentCompany } from 'src/app/core/store/company/company.selectors';
import { selectLoggedInUser } from 'src/app/core/store/core.selectors';
import { IAppState } from 'src/app/core/store/core.state';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { IEditCompanyAdditionalDetailsFormGroup, IEditCompanyFormGroup } from '../models/company.model';
import { CompanyService } from '../services/company.service';
import { MessageService } from 'primeng/api';
import { ICity, ICountry, IMasterData, IState } from 'src/app/shared/models/master-data.model';
import { getDefaultMasterData, IMasterDataState } from 'src/app/core/store/master-data/master-data.state';
import { selectMasterData } from 'src/app/core/store/master-data/master-data.selectors';
import { MessageConstants } from 'src/app/shared/constants/shared.constants';
import { setLoginUserAction } from 'src/app/core/store/core.actions';
import { environment } from 'src/environments/environment';
import { ILocation } from 'src/app/shared/models/shared.models';
import { CommonService } from 'src/app/shared/services/common.service';
import { setCurrentCompanyAction } from 'src/app/core/store/company/company.actions';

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
  locations: ILocation[] = [];
  images = {
    dummy: `${environment.imageSrc}/dummy-user.png`,
    nodata: `${environment.imageSrc}/nodata.png`
  };
  showLocations = false;
  locationFormGroup = new FormGroup({
    countryID: new FormControl(0, [Validators.required]),
    stateID: new FormControl(0, [Validators.required]),
    cityID: new FormControl(0, [Validators.required]),
    zipCode: new FormControl('', [Validators.required])
  })
  editOnly : boolean = false;
  constructor(
    private store: Store<IAppState>,
    private companyService: CompanyService,
    private commonService: CommonService,
    private toastService: MessageService
  ) { }

  ngOnInit(): void {
    combineLatest([
      this.store.pipe(select(selectCurrentCompany)),
      this.store.pipe(select(selectLoggedInUser)),
      this.store.pipe(select(selectMasterData))
    ]).pipe(takeWhile(() => this.isAlive),
      map(([company, user, masterData]) => {
        this.currentCompany = company;
        this.currentUser = user;
        this.masterData = masterData;
        this.locations = company?.locations ?? [];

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
    if(this.currentUser?.userType == "COMPANY_ADMIN"){
      this.editOnly = true;
    }else{
      this.editOnly = false;
    }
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
    if (this.states?.length ) this.setCities(this.currentCompany?.stateID ?? this.states?.[0]?.stateID);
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
      'industryId',
      'webSiteUrl',
      'aboutCompany'
    ];
    const basicDetailsFormGroup = this.editCompanyProfileForm.controls.basicDetails;
    requiredFields.forEach(field => {
      basicDetailsFormGroup.get(field)?.setValidators(Validators.required);
    });

    const currentCountryIsd = this.isdCodes?.find(i => i.countryID === this.countryId)?.isdCode ?? 1;
    basicDetailsFormGroup.get('phoneISDCode')?.setValue(currentCountryIsd);
    basicDetailsFormGroup.get('mobileISDCode')?.setValue(currentCountryIsd);

    // TODO: Discuss and disable changing ISD codes.
    // basicDetailsFormGroup.get('phoneISDCode')?.disable(); 
    // basicDetailsFormGroup.get('mobileISDCode')?.disable();
    basicDetailsFormGroup.get('colorTheme')?.disable();
  }

  onSave(modal?: string): void {
    const updatedCompany = this.companyService.editProfilePayload(this.editCompanyProfileForm, this.locations);
    const addDetails: FormGroup<IEditCompanyAdditionalDetailsFormGroup> = this.editCompanyProfileForm.controls.additionalDetails;

    const updatedUser: ICurrentUser = {
      ...this.currentUser,
      companyID: this.currentCompany?.companyID ?? 0,
      email: addDetails.controls.email.value,
      firstName: addDetails.controls.firstName.value,
      lastname: addDetails.controls.lastName.value,
      roles: this.currentUser?.roles ?? [],
      userType: this.currentUser?.userType ?? ''
    }
    
    this.companyService.updateCompanyprofile(updatedCompany).subscribe({
      next: (response) => {
        if (response?.userID) {
          this.toastService.add({
            summary: 'Profile Update',
            severity: 'success',
            detail: 'Profile details updated successfully..'
          });


          this.store.dispatch(setCurrentCompanyAction({
            company: {
              ...this.currentCompany,
              ...updatedCompany.companyProfile,
              createdBy: this.currentUser?.email ?? '',
              modifiedBy: this.currentUser?.email ?? '',
              createdDate: this.currentCompany?.createdDate ?? new Date(),
              modifiedDate: new Date(),
              locations: response.locations,
              userID: updatedCompany.userID,
              industryRoleID: updatedCompany.companyProfile.industryRoleID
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
    } else if (this.activeTab === 2) {
      this.toggleAccountDetailsModal();
    } else if (this.activeTab === 1) {
      this.addlocationmodal();
    }
  }

  addlocationmodal() {
    this.showLocations = true;
  }

  closeModal() {
    this.addLocation();
    this.showLocations = false;
  }

  addLocation() {
    this.locations = [...this.locations, this.locationFormGroup.getRawValue()];
    this.onSave();

    console.log(this.locations);
    this.locationFormGroup.reset();
  }  

  removeLocation(location: ILocation): void {
    let index = -1;
    let loc = [...this.locations];
    if (location.locationID){
      index = this.locations.findIndex(l => l.locationID === location.locationID);
    } else {
      index = this.locations.findIndex(l => l.countryID === location.countryID && l.stateID === location.stateID && l.cityID === location.cityID);
    }
    if (index > -1) {
      loc.splice(index, 1);
    }
    this.locations = [...loc];
    this.onSave();
  }

  handleFileUpload(event: any) {
    console.log('Test File Upload Event:', event);
    if ( !event.errors ) {
      this.commonService.uploadCompanyLogo(event.files).subscribe(response => {
        console.log('File upload to backend response:', response);
      })
    }
  }

  handleFileSelect(event: any) {
    console.log('Test File Select Event:', event);
  }

  ngOnDestroy(): void {
    this.isAlive = false;
  }

}
