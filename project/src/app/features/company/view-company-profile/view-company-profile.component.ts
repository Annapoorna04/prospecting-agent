import { switchMap, take } from 'rxjs';
import { select, Store } from '@ngrx/store';
import { MessageService } from 'primeng/api';
import { combineLatest, map, takeWhile } from 'rxjs';
import { IAppState } from '../../../core/store/core.state';
import { ICompany } from '../../../core/interfaces/company';
import { Component, OnInit, OnDestroy, PLATFORM_ID, Inject } from '@angular/core';
import { CompanyService } from '../services/company.service';
import { environment } from '../../../../environments/environment';
import { ICompanyBenefit } from '../job-post/models/job-post.model';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ICurrentUser } from '../../../core/interfaces/current-user';
import { CommonService } from '../../../shared/services/common.service';
import { selectLoggedInUser } from '../../../core/store/core.selectors';
import { ILocation, ISocialMedia } from '../../../shared/models/shared.models';
import { selectCurrentCompany } from '../../../core/store/company/company.selectors';
import { setLoginUserAction, updateUserData } from '../../../core/store/core.actions';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { ICity, ICountry, IMasterData, IState } from '../../../shared/models/master-data.model';
import { IEditCompanyAdditionalDetailsFormGroup, IEditCompanyFormGroup } from '../models/company.model';
import { IMasterDataState, getDefaultMasterData } from '../../../core/store/master-data/master-data.state';
import { removeCompanyBenefit, setCurrentCompanyAction, updateCompanyBenefit } from '../../../core/store/company/company.actions';
import { UserService } from '../../../shared/services/user.service';
import { isPlatformBrowser } from '@angular/common';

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
  currentCompany!: any;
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
  loginData: any;
  companyLogoUrl: string | ArrayBuffer | null | undefined = '';
  showLocations = false;
  locationFormGroup = new FormGroup({
    countryID: new FormControl(0, [Validators.required]),
    stateID: new FormControl(0, [Validators.required]),
    cityID: new FormControl(0, [Validators.required]),
    streetAddress: new FormControl('', [Validators.required]),
    zipCode: new FormControl('')
  })
  editOnly: boolean = false;
  benefitFormGroup = new FormGroup({
    benefitID: new FormControl(0, [Validators.required]),
    benefitName: new FormControl('', [Validators.required]),
    benefitDescription: new FormControl(''),
    status: new FormControl(false, [Validators.required]),
  });
  socialMediaFormGroup =  new FormGroup({
    socialMediaID: new FormControl(0),
    socialMediaName: new FormControl(''),
    socialMediaLink: new FormControl('')
  })

  companyBenefits: ICompanyBenefit[] = [];
  showCompanyBenefitsModal: boolean = false;
  filter:boolean=false;
  statusOptions = [
    { label: 'Active', value: true },
    { label: 'InActive', value: false }
  ];

  constructor(
    private store: Store<IAppState>,
    private companyService: CompanyService,
    private commonService: CommonService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private userService: UserService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    if(isPlatformBrowser(this.platformId)){
      let data = localStorage.getItem('loginData');
      if(data){
        this.loginData = JSON.parse(data);
      }
    }
   }

  ngOnInit(): void {
    this.loadingService.showLoading();
      combineLatest([
      this.store.pipe(select(selectLoggedInUser)),
      this.store.pipe(select(selectMasterData))
    ]).pipe(takeWhile(() => this.isAlive),
      map(([user, masterData]) => {
        console.log('benefits', this.companyBenefits);
        this.currentUser = user;
        this.masterData = masterData;
      })
    ).subscribe();

    this.companyService.getcompany(this.loginData?.companyID).subscribe({
      next: (response) => {
        if(response.success){
          this.loadingService.hideLoading();
          this.currentCompany = response.data
          this.companyBenefits = response.data.companyBenefits;
          this.locations = response.data.companyLocations;
          this.editCompanyProfileForm = this.companyService.createEditProfileFormGroup(this.currentCompany, this.currentUser);
          this.countryId = this.loginData?.countryID ?? 0;
          this.isdCodes = this.masterData?.countries?.filter(c => c.isActive)?.sort() ?? [];
          this.isdCodes.sort((a, b) => (a.isdCode ?? 0) - (b.isdCode ?? 0));
          this.editCompanyProfileForm = this.companyService.createEditProfileFormGroup(this.currentCompany, this.currentUser);
         this.companyLogoUrl = 'https://hiperbrainsdevstorage.blob.core.windows.net/' + response?.data?.companyCode + '/' + response?.data?.companyLogo;
          this.setStates(this.countryId);
          this.setValidators();
          const basicDetailsFormGroup = this.editCompanyProfileForm.controls.basicDetails;
          const currentCountryIsd = this.isdCodes?.find(i => i.countryID === this.countryId)?.isdCode ?? 1;
          this.editCompanyProfileForm.controls.basicDetails.get('phoneISDCode')?.setValue(currentCountryIsd);
        }
      }, error: (error) => {
        this.loadingService.hideLoading();
          this.toastService.add({
            summary: 'Error - View Profile',
            severity: 'error',
            detail: this.userService.getErrorMassage()
          });
      }
    })
    
    // combineLatest([
    //   this.store.pipe(select(selectCurrentCompany)),
    //   this.store.pipe(select(selectLoggedInUser)),
    //   this.store.pipe(select(selectMasterData))
    // ]).pipe(takeWhile(() => this.isAlive),
    //   map(([company, user, masterData]) => {
    //     console.log('benefits', this.companyBenefits);
    //     this.currentCompany = company;
    //     this.currentUser = user;
    //     this.masterData = masterData;
    //     this.locations = company?.locations ?? [];
    //     this.companyBenefits = company?.benefits ?? [];
    //     this.countryId = this.currentCompany?.countryID ?? 0;
    //     this.isdCodes = this.masterData?.countries?.filter(c => c.isActive)?.sort() ?? [];
    //     this.isdCodes.sort((a, b) => (a.isdCode ?? 0) - (b.isdCode ?? 0));
    //     this.editCompanyProfileForm = this.companyService.createEditProfileFormGroup(this.currentCompany, this.currentUser);
    //    this.companyLogoUrl = environment.companyLogoSrc + this.editCompanyProfileForm.controls.additionalDetails.controls.companyLogo.value;
    //     this.setStates(this.countryId);
    //     this.setValidators();
    //     const basicDetailsFormGroup = this.editCompanyProfileForm.controls.basicDetails;
    //     const currentCountryIsd = this.isdCodes?.find(i => i.countryID === this.countryId)?.isdCode ?? 1;
    //     this.editCompanyProfileForm.controls.basicDetails.get('phoneISDCode')?.setValue(currentCountryIsd);
        
    //     // basicDetailsFormGroup.controls.mobileNumber.setValue(user?.mobile ?? '');
    //     basicDetailsFormGroup.controls.phoneNumber.setValue(user?.phone ?? '');

    //     // basicDetailsFormGroup.get('mobileISDCode')?.setValue(currentCountryIsd);
    //   })
    // ).subscribe();
    if (this.currentUser?.userType == "COMPANY_ADMIN") {
      this.editOnly = true;
    } else {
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
    if (this.states?.length) this.setCities(this.currentCompany?.stateID ?? this.states?.[0]?.stateID);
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
    // basicDetailsFormGroup.get('mobileISDCode')?.setValue(currentCountryIsd);

    // TODO: Discuss and disable changing ISD codes.
    // basicDetailsFormGroup.get('phoneISDCode')?.disable(); 
    // basicDetailsFormGroup.get('mobileISDCode')?.disable();
    basicDetailsFormGroup.get('colorTheme')?.disable();
  }

  onSave(modal?: string): void {
    // this.loadingService.showLoading();
    const companyBenefits = {
      benefitID: this.benefitFormGroup.controls.benefitID.value,
      benefitName: this.benefitFormGroup.controls.benefitName.value,
      companyID: this.companyService.currentUser?.companyID ?? 0,
      description: this.benefitFormGroup.controls.benefitDescription.value,
      isActive: true,
      isDeleted: false
    } as ICompanyBenefit;
    this.companyBenefits.push(companyBenefits);
    const  companySocialMediaLinks ={
      companyID: 0,
      socialMediaID: this.socialMediaFormGroup.controls.socialMediaID.value,
      socialMediaLink:  this.socialMediaFormGroup.controls.socialMediaLink.value,
      createdBy: this.companyService.currentUser?.userID?.toString() ?? 'NA',
      createdDate: new Date(),
      modifiedBy: null,
      modifiedDate: new Date(),
      isActive: true,
      isDeleted: false,
    } as ISocialMedia
    const updatedCompany = this.companyService.editProfilePayload(this.editCompanyProfileForm, this.locations, [companyBenefits],[companySocialMediaLinks]);

    if (modal === 'companyBenefitsModal' && !this.benefitFormGroup.controls.benefitName.value) {
      this.benefitFormGroup.controls.benefitName.markAsTouched();
      return;
    }

    const addDetails: FormGroup<IEditCompanyAdditionalDetailsFormGroup> = this.editCompanyProfileForm.controls.additionalDetails;

    const updatedUser: ICurrentUser = {
      ...this.currentUser,
      companyID: this.currentCompany?.companyID ?? 0,
      email: addDetails.controls.email.value,
      firstName: addDetails.controls.firstName.value,
      lastname: addDetails.controls.lastName.value,
      roles: this.currentUser?.roles ?? [],
      userType: this.currentUser?.userType ?? '',
      // mobile: this.editCompanyProfileForm.controls.basicDetails.controls.mobileNumber.value,
      phone: this.editCompanyProfileForm.controls.basicDetails.controls.phoneNumber.value,
    }
    // this.companyService.updateCompanyprofile(updatedCompany).subscribe({
    //   next: (response) => {
    //     if (response?.userID) {
    //       this.toastService.add({
    //         summary: 'Profile Update',
    //         severity: 'success',          
    //         detail: 'Profile details updated successfully..'
    //       });
    //       this.loadingService.hideLoading();
    //       this.store.dispatch(setCurrentCompanyAction({
    //         company: {
    //           ...this.currentCompany,
    //           ...updatedCompany.companyProfile,
    //           createdBy: this.currentUser?.email ?? '',
    //           modifiedBy: this.currentUser?.email ?? '',
    //           createdDate: this.currentCompany?.createdDate ?? new Date(),
    //           modifiedDate: new Date(),
    //           locations: response.locations,
    //           userID: updatedCompany.userID,
    //           // industryRoleID: updatedCompany.companyProfile.industryRoleID,
    //           companyLogo: addDetails.controls.companyLogo.value,
    //           companyLogoFileType: addDetails.controls.companyLogoFileType.value
    //         }
    //       }));
    //       if (response.companyBenefits.length) {
    //         this.store.dispatch(updateCompanyBenefit({ benefit: response.companyBenefits[0] }));
    //       }

    //       this.store.dispatch(setLoginUserAction(updatedUser));

    //       if (modal === 'basicDetailsModalDisplay') this.toggleBasicDetailsModal();
    //       else if (modal === 'accountDetailsModalDisplay') this.toggleAccountDetailsModal();
    //       else if (modal === 'additionalDetailsModalDisplay') this.toggleAdditionalDetailsModal();
    //       else if (modal === 'companyBenefitsModal') this.toggleCompanyBenefitsModal();
    //     }
    //   },
       
    //   error: () => {
    //     this.loadingService.hideLoading();
    //     this.toastService.add({
    //       severity: 'error',
    //       summary: 'Error',
    //       detail: 'An error occurred while updating the profile.'
    //     });
    //   },
    //   complete: () => {
    //     this.loadingService.hideLoading();
    //   }
    // });
  
  }

  openModal() {
    if (this.activeTab === 0) {
      this.toggleBasicDetailsModal();
    } else if (this.activeTab === 3) {
      this.toggleAccountDetailsModal();
    } else if (this.activeTab === 2) {
      this.addlocationmodal();
    }
  }

  addlocationmodal() {
    this.filter = true;
    this.showLocations = true;
  }

  closeModal() {
    this.addLocation();
    this.showLocations = false;
  }

  addLocation() {
    this.locations = [...this.locations, {...this.locationFormGroup.getRawValue(),...{companyID:0,isPrimary:this.locations?false:true}}];
    this.onSave();

    console.log(this.locations);
    this.locationFormGroup.reset();
  }

  removeLocation(location: ILocation): void {
    let index = -1;
    let loc = [...this.locations];
    if (location.companyLocationID) {
      index = this.locations.findIndex(l => l.companyLocationID === location.companyLocationID);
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
    if (!event.errors) {
      const files = event.target.files;
      if (files && files.length > 0) {
        this.editCompanyProfileForm.controls.additionalDetails.controls.companyLogo.patchValue;
        this.createProfileDisplayUrl(files[0]);
        console.log('Profile Photo file', this.editCompanyProfileForm.controls.additionalDetails.controls.companyLogo.value);
        // Handle company logo upload
        this.commonService.uploadCompanyLogo(this.companyService.currentUser?.companyID ?? 0, files).subscribe((response:any) => {
          this.editCompanyProfileForm.controls.additionalDetails.controls.companyLogo.setValue(response.src);
          console.log('File upload to backend response:', response);
        });
      }
    }
  }

  createProfileDisplayUrl(file: any) {
    let reader = new FileReader();
    reader.readAsDataURL(file); // read file as data url
    reader.onload = (event) => { // called once readAsDataURL is completed
      this.companyLogoUrl = event.target?.result;
    }
  }

  handleFileSelect(event: any) {
    console.log('Test File Select Event:', event);
  }

  openUpdateBenefitsModal(benefit: ICompanyBenefit | null) {
    this.benefitFormGroup.controls.benefitID.setValue(benefit?.benefitID ?? 0);
    this.benefitFormGroup.controls.benefitName.setValue(benefit?.benefitName ?? '');
    this.benefitFormGroup.controls.benefitDescription.setValue(benefit?.description ?? '');
    this.benefitFormGroup.controls.status.setValue(benefit?.isActive ?? true);
    this.benefitFormGroup.controls.benefitName.markAsUntouched();
    this.benefitFormGroup.controls.benefitDescription.markAsUntouched();
    this.showCompanyBenefitsModal = true;
  }

  toggleCompanyBenefitsModal() {
    this.benefitFormGroup.controls.benefitID.setValue(0);
    this.benefitFormGroup.controls.benefitName.setValue(null);
    this.benefitFormGroup.controls.benefitDescription.setValue(null);
    this.benefitFormGroup.controls.status.setValue(true);
    this.showCompanyBenefitsModal = false;
  }

  deleteBenefit(benefit: ICompanyBenefit) {
    this.loadingService.showLoading();
    this.companyService.deleteBenefit(benefit.benefitID).subscribe({
      next: (response: any) => {
        if (response?.statusCode === 200) {
          this.store.dispatch(removeCompanyBenefit({ benefitId: benefit.benefitID }));
          this.toastService.add({
            summary: 'Company Benefit Deleted',
            severity: 'success',
            detail: 'Benefit deleted successfully..'
          });
          this.loadingService.hideLoading();
        } else {
          this.toastService.add({
            summary: 'Delete Company Benefit',
            severity: 'error',
            detail: 'Benefit deleted successfully..'
          });
          this.loadingService.hideLoading();
        }
      }
    });
  }

  replaceUnderScore(value: any)
  {
    value = value?.replace(/_/g, ' ');
    return value?.toLowerCase().replace(/\b[a-z]/g, function(letter: any) {
      return letter.toUpperCase();
    });
  }

  ngOnDestroy(): void {
    this.isAlive = false;
  }

  updateUserData() {
    this.store.pipe(select(selectLoggedInUser),take(1)).pipe(switchMap(data => {
      const user = {
        ...data,
        // mobile: this.editCompanyProfileForm.controls.basicDetails.controls.mobileNumber.value,
        phone: this.editCompanyProfileForm.controls.basicDetails.controls.phoneNumber.value,
      } as ICurrentUser;
      return this.companyService.updateCompanyUser(user).pipe(map(response => {
        if (response.statusCode === 200) {
          this.store.dispatch(updateUserData({ updateduser: user }));
        } 
      }))
    })).subscribe();
  }
}
