import { Component, EventEmitter, OnDestroy, OnInit, Output, TemplateRef, ViewChild } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { select, Store } from '@ngrx/store';
import { MessageService } from 'primeng/api';
import { filter, map, switchMap, take, takeWhile } from 'rxjs';
import { getDefaultCompany, ICompany } from 'src/app/core/interfaces/company';
import { setCurrentCompanyAction } from 'src/app/core/store/company/company.actions';
import { IAppState } from 'src/app/core/store/core.state';
import { selectMasterData } from 'src/app/core/store/master-data/master-data.selectors';
import { getDefaultMasterData, IMasterDataState } from 'src/app/core/store/master-data/master-data.state';
import { MessageConstants } from 'src/app/shared/constants/shared.constants';
import { ICity, ICountry, IMasterData, IState } from 'src/app/shared/models/master-data.model';
import { IcompanyBasicDetailsFormGroup, ICompanyDetailsFormGroup, ICompanyProfileCreateRequest, ICompanyProfileFormGroup } from '../../models/company.model';
import { CompanyService } from '../../services/company.service';
import { environment } from 'src/environments/environment';
import { ILocation } from 'src/app/shared/models/shared.models';
import { UserService } from 'src/app/shared/services/user.service';
@Component({
  selector: 'hb-basic-details',
  templateUrl: './basic-details.component.html',
  styleUrls: ['./basic-details.component.scss']
})
export class CompanyBasicDetailsComponent implements OnInit, OnDestroy {
  @Output() onStepSelection: EventEmitter<number> = new EventEmitter<number>();

  companyProfileForm!: FormGroup<ICompanyProfileFormGroup>;
  masterData: IMasterData | IMasterDataState | null = getDefaultMasterData();
  isEditMode = false;
  companyId?: number = 0;

  currentCompany: ICompany | null = getDefaultCompany();
  countryId: number = 0;
  states?: IState[] = [];
  cities?: ICity[] = [];
  isdCodes?: ICountry[] = [];
  locations: ILocation[] = [];
  isAlive = true;
  @ViewChild('companyLogoArea') companyLogoArea!: TemplateRef<unknown>;
  locationFormGroup = new FormGroup({
    countryID: new FormControl(0, [Validators.required]),
    stateID: new FormControl(0, [Validators.required]),
    cityID: new FormControl(0, [Validators.required]),
    zipCode: new FormControl('', [Validators.required])
  })

  constructor(private companyService: CompanyService,
    private toastService: MessageService,
    private store: Store<IAppState>,
    private userService: UserService,
    private router: Router) {
  }


  ngOnInit() {
    this.store.pipe(select(selectMasterData),
      filter(data => !!data),
      take(1),
      switchMap((masterData) => {
        this.masterData = masterData;
        return this.companyService.createCompanyForm();
      }),
      map(({ companyFormGroup, currentCompany }) => {
        this.companyProfileForm = companyFormGroup;
        this.currentCompany = currentCompany;

        this.countryId = this.currentCompany?.countryID ?? 0;
        this.isdCodes = this.masterData?.countries?.filter(c => c.isActive)?.sort() ?? [];
        this.isdCodes.sort((a, b) => (a.isdCode ?? 0) - (b.isdCode ?? 0));

        this.disableBasicInfo();
        this.setStates(this.countryId);
        this.setValidators();
      })
    ).subscribe();
  }

  setStates(countryId: number): void {
    this.states = this.masterData?.states
      ?.filter(s => s.countryID === countryId)
      .sort((a, b) => a.stateName.localeCompare(b.stateName));
    if (this.states) this.setCities(this.currentCompany?.stateID ?? this.states[0].stateID);
  }

  setCities(stateId: number): void {
    this.cities = this.masterData?.cities
      ?.filter(s => s.stateID === stateId)
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName));
  }

  disableBasicInfo(): void {
    const basicDetailsFormGroup = this.companyProfileForm.controls.basicDetails;
    Object.keys(basicDetailsFormGroup.controls).forEach((controlName) => {
      const control = basicDetailsFormGroup.get(controlName) as FormControl;
      control.setValidators(Validators.required)
    });
    basicDetailsFormGroup.get('email')?.disable();
    console.log(this.companyProfileForm.controls);
  }

  setValidators(): void {
    const requiredFields = [
      'phoneNumber',
      'mobileNumber',
      'industryId',
      'webSiteUrl'
    ];
    const additionalDetailsFormGroup = this.companyProfileForm.controls.additionalDetails;
    requiredFields.forEach(field => {
      additionalDetailsFormGroup.get(field)?.setValidators(Validators.required);
    });

    const currentCountryIsd = this.isdCodes?.find(i => i.countryID === this.countryId)?.isdCode ?? 1;
    additionalDetailsFormGroup.get('phoneISDCode')?.setValue(currentCountryIsd);
    additionalDetailsFormGroup.get('mobileISDCode')?.setValue(currentCountryIsd);

    additionalDetailsFormGroup.get('phoneISDCode')?.disable();
    additionalDetailsFormGroup.get('mobileISDCode')?.disable();
    additionalDetailsFormGroup.get('colorTheme')?.disable();
  }

  onSave() {
    const updatedCompany =  this.companyService.createProfilePayload(this.companyProfileForm, this.locations); //this.createProfilePayload();

    if (updatedCompany.companyProfile?.companyID === 0 ) {
      this.companyService.createCompanyprofile(updatedCompany).subscribe({
        next: (response) => {
          if (response?.status === MessageConstants.success) {
            this.toastService.add({
              summary: 'Create Profile',
              severity: 'success',
              detail: 'Profile - Details updated successfully..'
            });
            // TODO: Implement in Update Profile
            // this.store.dispatch(setCurrentCompanyAction({
            //   company: {
            //     ...updatedCompany,
            //     mobileCode: addDetails.value.mobileISDCode ?? 1,
            //     phoneCode: addDetails.value.phoneISDCode ?? 1
            //   }
            // }));
            this.onStepSelection.emit(2);
            this.router.navigate(['company/dashboard']);
          }
        }
      });
    } else {
      this.companyService.updateCompanyprofile(updatedCompany).subscribe({
        next: (response) => {
          if (response?.status === MessageConstants.success) {
            this.toastService.add({
              summary: 'Update Profile',
              severity: 'success',
              detail: 'Profile - Details updated successfully..'
            });
            // TODO: Implement in Update Profile
            this.store.dispatch(setCurrentCompanyAction({
              company: {
                ...updatedCompany.companyProfile,
                locations: updatedCompany.locations,
                userID: updatedCompany.UserID,
                industryRoleID: 0
              }
            }));
            // this.onStepSelection.emit(2);
            this.router.navigate(['company/dashboard']);
          }
        }
      });
    }
    
  }
 
  ngOnDestroy(): void {
    this.isAlive = false;
  }
  display: boolean = false;
  benefitsmodal:boolean=false;
  addbenefitsmodal() {
    this.benefitsmodal = true;
  }
  addlocationmodal() {
    this.display = true;
  }
  images = {
    nodata: `${environment.imageSrc}/nodata.png`,
  }

  uploadLogoFile(event: any) {
    console.log('File Upload:', event.target.files);
    this.companyProfileForm.controls.additionalDetails.patchValue({
      logo: event.target.files
    });
    console.log('Test file', this.companyProfileForm.controls.additionalDetails.value);
  }

  closeModal() {
    this.addLocation();
    this.display = false;
  }

  addLocation() {
    this.locations.push(this.locationFormGroup.getRawValue());

    console.log(this.locations);
    this.locationFormGroup.reset();
  }

  getCountryName(countryID: number | null): string {
    return this.masterData?.countries?.find(c => c.countryID === countryID)?.countryName ?? '';
  }

  getStateName(stateID: number | null): string {
    return this.masterData?.states?.find(s => s.stateID === stateID)?.stateName ?? '';
  }

  getCityName(cityID: number | null): string {
    return this.masterData?.cities?.find(c => c.cityID === cityID)?.cityName ?? '';
  }

  removeLocation(location: ILocation): void {
    const index = this.locations.indexOf(location);
    if (index > -1) {
      this.locations.splice(index, 1);
    }
  }
}
