import { Component, EventEmitter, OnDestroy, OnInit, Output, TemplateRef, ViewChild } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { select, Store } from '@ngrx/store';
import { MessageService } from 'primeng/api';
import { filter, map, switchMap, take, takeWhile, tap } from 'rxjs';
import { getDefaultCompany, ICompany } from 'src/app/core/interfaces/company';
import { setCurrentCompanyAction } from 'src/app/core/store/company/company.actions';
import { IAppState } from 'src/app/core/store/core.state';
import { selectMasterData } from 'src/app/core/store/master-data/master-data.selectors';
import { getDefaultMasterData, IMasterDataState } from 'src/app/core/store/master-data/master-data.state';
import { MessageConstants } from 'src/app/shared/constants/shared.constants';
import { ICity, ICountry, IMasterData, IState } from 'src/app/shared/models/master-data.model';
import { ICompanyProfileCreateRequest, ICompanyProfileFormGroup, IEditCompanyAdditionalDetailsFormGroup } from '../../models/company.model';
import { CompanyService } from '../../services/company.service';
import { environment } from 'src/environments/environment';
import { ILocation } from 'src/app/shared/models/shared.models';
import { selectCurrentCompany } from 'src/app/core/store/company/company.selectors';
import { ICompanyBenefit } from '../../job-post/models/job-post.model';
import { addCompanyBenefits } from '../../../../core/store/company/company.actions';
import { LoadingSpinnerService } from 'src/app/shared/services/loading-spinner.service';
import { selectLoggedInUser } from 'src/app/core/store/core.selectors';
import { updateUserData } from 'src/app/core/store/core.actions';
import { ICurrentUser } from 'src/app/core/interfaces/current-user';
import { CommonService } from 'src/app/shared/services/common.service';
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
  filter: boolean = false;
  editable: boolean = false;
  companyBenefits: { benefitID: number | null, title: string | null, description: string | null }[] = [];
  isAlive = true;
  display: boolean = false;
  benefitsmodal: boolean = false;
  images = {
    nodata: `${environment.imageSrc}/nodata.png`,
    dummy: `${environment.imageSrc}/dummy-user.png`
  };

  companyImageSrc = environment.companyLogoSrc;

  companyLogoUrl: string | ArrayBuffer | null | undefined = '';

  @ViewChild('companyLogoArea') companyLogoArea!: TemplateRef<unknown>;
  locationFormGroup = new FormGroup({
    countryID: new FormControl(0, [Validators.required]),
    stateID: new FormControl(0, [Validators.required]),
    cityID: new FormControl(0, [Validators.required]),
    zipCode: new FormControl('')
  })

  companyBenefitFormGroup = new FormGroup({
    title: new FormControl('', [Validators.required]),
    description: new FormControl(''),
    benefitID: new FormControl(0)
  })

  vatEnabled: boolean = false;

  constructor(private companyService: CompanyService,
    private toastService: MessageService,
    private store: Store<IAppState>,
    private router: Router,
    private loadingService: LoadingSpinnerService,private commonService:CommonService) {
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
        this.companyImageSrc = environment.companyLogoSrc + this.companyProfileForm.controls.additionalDetails.controls.logo.value;
        this.companyBenefits = currentCompany?.benefits?.map(m => {
          return {
            title: m.benefitName,
            description: m.description,
            benefitID: m.benefitID
          }
        }) ?? [];
        this.countryId = this.currentCompany?.countryID ?? 0;
        this.isdCodes = this.masterData?.countries?.filter(c => c.isActive)?.sort() ?? [];
        this.isdCodes.sort((a, b) => (a.isdCode ?? 0) - (b.isdCode ?? 0));

        // this.countryId === 101 ? this.vatEnabled = true : this.vatEnabled = false;
        this.vatEnabled = this.countryId === 101;
        console.log('VAT enabled for this country:', this.vatEnabled);

        this.disableBasicInfo();
        this.setStates(this.countryId);
        this.locationFormGroup.patchValue({
          countryID: this.countryId
        })
        this.setValidators();
      })
    ).pipe(switchMap(() => {
      return this.store.pipe(select(selectLoggedInUser)).pipe(tap(user => {
        this.companyProfileForm.controls.additionalDetails.controls.mobileNumber.setValue(user?.mobile ?? '');
        this.companyProfileForm.controls.additionalDetails.controls.phoneNumber.setValue(user?.phone ?? '');
      }))
    })).subscribe();
  }

  setStates(countryId: any): void {
    // console.log(this.masterData?.countries,"pkpkpkpkpk");
    // this.masterData?.countries?.filter(c => console.log(c.countryName))?.sort() ?? [];
    this.states = this.masterData?.states?.filter(s => s.countryID === countryId).sort((a, b) => a.stateName.localeCompare(b.stateName));
    if (this.states?.length)
      this.setCities(this.currentCompany?.stateID ?? this.states[0].stateID);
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
    this.companyProfileForm.controls.additionalDetails.get('colorTheme')?.disable();
    console.log(this.companyProfileForm.controls);
  }

  setValidators(): void {
    const requiredFields = [
      // 'phoneNumber',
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

    // additionalDetailsFormGroup.get('phoneISDCode')?.disable();
    // additionalDetailsFormGroup.get('mobileISDCode')?.disable();
    // additionalDetailsFormGroup.get('colorTheme')?.disable();
  }

  onSave() {
    // Show the loading spinner
    this.loadingService.showLoading();
    console.log('Company Profile Form isValid:', this.companyProfileForm.valid);
    console.log('Company Profile Form:', this.companyProfileForm);
    if (this.companyProfileForm.valid) {
      const benefits = this.companyBenefits.filter(f => f.benefitID === 0 || f.benefitID === null).map(f => {
        return {
          benefitID: 0,
          benefitName: f.title,
          companyID: this.companyService.currentCompany?.companyID ?? 0,
          description: f.description,
          createdBy: this.companyService.currentUser?.userID?.toString() ?? 'NA',
          createdDate: new Date(),
          isActive: true,
          isDeleted: false,
        } as ICompanyBenefit
      })
      const updatedCompany = this.companyService.createProfilePayload(this.companyProfileForm, this.locations, benefits); //this.createProfilePayload();
      this.updateUserData();
      if (updatedCompany.companyProfile?.companyID === 0) {
        this.companyService.createCompanyprofile(updatedCompany).subscribe({
          next: (response) => {
            if (response?.companyProfile) {
              this.toastService.add({
                summary: 'Create Profile',
                severity: 'success',
                detail: 'Profile - Details added successfully..'
              });
              const compData = {
                ...updatedCompany,
                companyBenefits: this.companyBenefits.map(f => {
                  const benefitID = f.benefitID === 0 || f.benefitID === null ? response.companyBenefits.find((s: any) => s.benefitName === f.title)?.benefitID : f.benefitID;
                  return {
                    benefitID,
                    benefitName: f.title,
                    companyID: this.companyService.currentCompany?.companyID ?? 0,
                    description: f.description,
                    createdBy: this.companyService.currentUser?.userID?.toString() ?? 'NA',
                    createdDate: new Date(),
                    isActive: true,
                    isDeleted: false,
                  } as ICompanyBenefit
                })
              }
              this.setCurrentCompany(compData);
              this.onStepSelection.emit(2);
              this.router.navigate(['company/dashboard']);
            }
          }
        });
      } else {
        const basicFormGroup = this.companyProfileForm?.controls?.basicDetails;
        const updateData = {
          ...updatedCompany,
          firstName: basicFormGroup.controls.firstName.value,
          lastName: basicFormGroup.controls.lastName.value,
          companyID: this.currentCompany?.companyID ?? 0,
        };
        this.companyService.updateCompanyprofile(updateData).subscribe({
          next: (response) => {
            if (response?.companyProfile) {
              this.toastService.add({
                summary: 'Update Profile',
                severity: 'success',
                detail: 'Profile - Details updated successfully..'
              });
              const compData = {
                ...updatedCompany,
                companyBenefits: this.companyBenefits.map(f => {
                  const benefitID = f.benefitID === 0 || f.benefitID === null ? response.companyBenefits.find((s: any) => s.benefitName === f.title)?.benefitID : f.benefitID;
                  return {
                    benefitID,
                    benefitName: f.title,
                    companyID: this.companyService.currentCompany?.companyID ?? 0,
                    description: f.description,
                    createdBy: this.companyService.currentUser?.userID?.toString() ?? 'NA',
                    createdDate: new Date(),
                    isActive: true,
                    isDeleted: false,
                  } as ICompanyBenefit
                })
              }
              this.setCurrentCompany(compData);
              this.onStepSelection.emit(2);
              this.router.navigate(['company/dashboard']);
            }
          }
        });
      }
    }
  }

  setCurrentCompany(updatedCompany: ICompanyProfileCreateRequest): void {
    const company = {
      ...updatedCompany.companyProfile,
      locations: updatedCompany.locations,
      userID: updatedCompany.userID,
      industryRoleID: 1
    }
    console.log("Set updated company profile info:", updatedCompany);
    this.store.dispatch(setCurrentCompanyAction({ company }));
    this.store.dispatch(addCompanyBenefits({ benefits: updatedCompany.companyBenefits }));

    /**
     * TODO: Below code need to check with Balaji once
     */
    // this.store.pipe(select(selectCurrentCompany), take(1), map(cc => {
    //   const currentCompany = cc;
    //   this.store.dispatch(setCurrentCompanyAction({
    //     company: {
    //       ...currentCompany,
    //       ...updatedCompany.companyProfile,
    //       locations: updatedCompany.locations,
    //       userID: updatedCompany.userID,
    //       industryRoleID: 1
    //     }
    //   }));
    // }));

  }

  updateUserData() {
    this.store.pipe(select(selectLoggedInUser),take(1)).pipe(switchMap(data => {
      const user = {
        ...data,
        mobile: this.companyProfileForm.controls.additionalDetails.controls.mobileNumber.value,
        phone: this.companyProfileForm.controls.additionalDetails.controls.phoneNumber.value,
      } as ICurrentUser;
      return this.companyService.updateCompanyUser(user).pipe(map(response => {
        if (response.statusCode === 200) {
          this.store.dispatch(updateUserData({ updateduser: user }));
          this.toastService.add({
            summary: 'Update User',
            severity: 'success',
            detail: 'user - Details added successfully..'
          });
        } else {
          this.toastService.add({
            summary: 'Update User',
            severity: 'error',
            detail: 'Failed to update user details'
          });
        }
      }))
    })).subscribe();
  }

  ngOnDestroy(): void {
    this.isAlive = false;
  }
  addlocationmodal() {
    this.display = true;
    this.filter = true;
    this.editable = true;
  }

  uploadLogoFile(event: any) {
    console.log('File Upload:', event.target.files);
    this.companyProfileForm.controls.additionalDetails.patchValue({
      logo: event.target.files
    });
    this.createProfileDisplayUrl(event.target.files[0]);
    console.log('Test file', this.companyProfileForm.controls.additionalDetails.value);
    this.commonService.uploadCompanyLogo(this.companyService.currentUser?.companyID ?? 0, event.target.files).subscribe((response:any) => {
      this.companyProfileForm.controls.additionalDetails.controls.logo.setValue(response.src.toString());
      this.companyImageSrc = environment.companyLogoSrc + this.companyProfileForm.controls.additionalDetails.controls.logo.value;
      console.log('File upload to backend response:', response);
    });
  }

  createProfileDisplayUrl(file: any) {
    let reader = new FileReader();

    reader.readAsDataURL(file); // read file as data url

    reader.onload = (event) => { // called once readAsDataURL is completed
      this.companyLogoUrl = event.target?.result;
    }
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

  addCompanyBenefit(isFromAddMore = false) {
    this.companyBenefits.push(this.companyBenefitFormGroup.getRawValue());

    console.log(this.companyBenefits);
    this.companyBenefitFormGroup.reset();
    if (!isFromAddMore) {
      this.benefitsmodal = false;
    }
  }


  removeCompanyBenefit(benefit: any): void {
    this.loadingService.showLoading();
    if (benefit.benefitID > 0) {
      this.companyService.deleteBenefit(benefit.benefitID).subscribe({
        next: (response: any) => {
          if (response?.statusCode === 200) {
            const index = this.companyBenefits.indexOf(benefit);
            if (index > -1) {
              this.companyBenefits.splice(index, 1);
            }
            this.loadingService.hideLoading();
            this.toastService.add({
              summary: 'Delete benefit',
              severity: 'success',
              detail: 'Benefit deleted successfully..'
            });
          } else {
            this.loadingService.hideLoading();
            this.toastService.add({
              summary: 'Delete benefit',
              severity: 'error',
              detail: 'Benefit deletion failed..'
            });
          }
        }
      });
    }
    else {
      const index = this.companyBenefits.indexOf(benefit);
      if (index > -1) {
        this.companyBenefits.splice(index, 1);
      }
      this.loadingService.hideLoading();
      this.toastService.add({
        summary: 'Delete benefit',
        severity: 'success',
        detail: 'Benefit deleted successfully..'
      });
    }

  }

  removeLocation(location: ILocation): void {
    const index = this.locations.indexOf(location);
    if (index > -1) {
      this.locations.splice(index, 1);
    }
  }

  addbenefitsmodal() {
    this.benefitsmodal = true;
  }
}
