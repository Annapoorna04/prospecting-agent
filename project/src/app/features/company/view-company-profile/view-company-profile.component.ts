import { debounceTime, lastValueFrom, Subscription, switchMap, take } from 'rxjs';
import { select, Store } from '@ngrx/store';
import { MessageService } from 'primeng/api';
import { combineLatest, map, takeWhile } from 'rxjs';
import { IAppState } from '../../../core/store/core.state';
import { Component, OnInit, OnDestroy, PLATFORM_ID, Inject, ViewChild, ChangeDetectorRef } from '@angular/core';
import { CompanyService } from '../services/company.service';
import { ICompanyBenefit } from '../job-post/models/job-post.model';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ICurrentUser } from '../../../core/interfaces/current-user';
import { CommonService } from '../../../shared/services/common.service';
import { selectLoggedInUser } from '../../../core/store/core.selectors';
import { ILocation } from '../../../shared/models/shared.models';
import { updateUserData } from '../../../core/store/core.actions';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { ICity, ICountry, IMasterData, IState } from '../../../shared/models/master-data.model';
import { IEditCompanyFormGroup } from '../models/company.model';
import { IMasterDataState, getDefaultMasterData } from '../../../core/store/master-data/master-data.state';
import { UserService } from '../../../shared/services/user.service';
import { isPlatformBrowser } from '@angular/common';
import { Event, NavigationExtras, NavigationStart, Router } from '@angular/router';
import { HeaderNavbarComponent } from '../../../shared/components/layout/header-navbar/header-navbar.component';

@Component({
  selector: 'hb-view-company-profile',
  templateUrl: './view-company-profile.component.html',
  styleUrls: ['./view-company-profile.component.scss'],
})
export class ViewCompanyProfileComponent implements OnInit, OnDestroy {
  @ViewChild(HeaderNavbarComponent, { static: false }) headerCompnent!: HeaderNavbarComponent;
  Math = Math;
  isVerified = '';
  selectedCountry: any;
  isCanada: boolean = false;
  visible: boolean = false;
  private routerSubscription?: Subscription;
  display: boolean = false;
  basicDetailsModalDisplay: boolean = false;
  accountDetailsModalDisplay: boolean = false;
  additionalDetailsModalDisplay: boolean = false;
  currentCompany!: any;
  currentUser!: ICurrentUser | null;
  editCompanyProfileForm!: FormGroup<IEditCompanyFormGroup>;
  masterData: IMasterData | IMasterDataState | null = getDefaultMasterData();
  latestUserRoles: string[] = []; // Store the latest roles from backend API
  countryId: number = 0;
  states?: IState[] = [];
  cities?: ICity[] = [];
  isdCodes?: ICountry[] = [];
  isAlive = true;
  activeTab = 0;
  locations: ILocation[] = [];
  mode: string = '';
  benefitEditID: number = 0;
  locationEditID: number = 0;
  benefitDeleteID: number = 0;
  locationDeleteID: number = 0;
  benefitToDelete: any;
  locationToDelete: any;
  deleteModal: boolean = false;
  message: string = '';
  clonedCompanyDetails: any;
  phone: string = '';
  images = {
    dummy: `/assets/app-images/dummy-user.png`,
    nodata: `/assets/app-images/nodata.png`,
  };
  loginData: any;
  companyLogoUrl: any;
  showLocations = false;
  isPhoneValid = false;
  validImage: boolean = false;
  locationFormGroup = new FormGroup({
    countryID: new FormControl(0, [Validators.required]),
    stateID: new FormControl(0, [Validators.required]),
    cityID: new FormControl(0, [Validators.required]),
    streetAddress: new FormControl('', [Validators.required]),
    zipCode: new FormControl('', [
      Validators.required,
      Validators.minLength(5),
      Validators.maxLength(10),
    ]),
    isDeleted: new FormControl(false),
  });
  editOnly: boolean = false;
  benefitFormGroup = new FormGroup({
    benefitID: new FormControl(0),
    benefitName: new FormControl('', [Validators.required]),
    benefitDescription: new FormControl('', [Validators.required]),
    status: new FormControl(false),
    isDeleted: new FormControl(false),
  });
  socialMediaFormGroup = new FormGroup({
    socialMediaID: new FormControl(0),
    socialMediaName: new FormControl(''),
    socialMediaLink: new FormControl(''),
  });
  imageEdited: boolean = false
  companyBenefits: ICompanyBenefit[] = [];
  showCompanyBenefitsModal: boolean = false;
  filter: boolean = false;
  statusOptions = [
    { label: 'Active', value: true },
    { label: 'InActive', value: false },
  ];

  companyLogo = {
    companyLogo: 'dGVzdA==',
    companyLogoFileType: 'png',
  };

  selectedCountryName: string = '';

  constructor(
    private store: Store<IAppState>,
    private companyService: CompanyService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private userService: UserService,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
    private CommonService: CommonService,
    private cdr: ChangeDetectorRef
  ) {
    if (isPlatformBrowser(this.platformId)) {
      let data = localStorage.getItem('loginData');
      if (data) {
        this.loginData = JSON.parse(data);
      }
    }
    this.companyLogoUrl = this.images.dummy;
  }

  ngOnInit(): void {
    this.obs = this.locationFormGroup?.controls['streetAddress']?.valueChanges
      .pipe(debounceTime(300))
      .subscribe((data: any) => {
        if (this.currentSelectedLocation?.name === data) {
          this.showSuggestionDropdown = false;
          return;
        }
        if (data && data.trim().length > 0) {
          let temp = data;
          this.serachLocations(temp);
        } else {
          this.showSuggestionDropdown = false;
          this.locationSuggestionList = [];
        }
      });

    this.loadingService.showLoading();
    combineLatest([
      this.store.pipe(select(selectLoggedInUser)),
      this.store.pipe(select(selectMasterData)),
    ])
      .pipe(
        takeWhile(() => this.isAlive),
        map(([user, masterData]) => {
          this.currentUser = user;
          this.masterData = masterData;
        })
      )
      .subscribe();

    // Fetch latest user roles from backend to display correct role
    this.loadLatestUserRoles();

    this.companyService.getcompany(this.loginData.companyID).subscribe({
      next: (response) => {
        if (response.success) {
          this.loadingService.hideLoading();
          this.currentCompany = response.data;
          this.companyBenefits = [...response.data.companyBenefits];
          this.updateLocation();
          this.currentCompany.companyLogoUrl = this.companyLogoUrl;
          if (response?.data?.companyLogo) {
            let userData = JSON.parse(localStorage.getItem('loginData') || '{}');
            userData.companyLogoPath = response?.data?.companyLogo;
            localStorage.setItem('loginData', JSON.stringify(userData));
            
            // Notify header-navbar to update images (this will handle both user image and company logo)
            // Don't call setUserImage() directly as notifyProfileImageUpdated() will trigger it
            this.CommonService.notifyProfileImageUpdated();
            
            // Don't download logo here - wait for header-navbar to load it and reuse it
            // Use a polling approach to check for the logo from header-navbar
            let attempts = 0;
            const maxAttempts = 10; // Check up to 10 times (2 seconds total)
            const checkInterval = setInterval(() => {
              attempts++;
              if (this.headerCompnent && this.headerCompnent.companyLogoUrl && this.headerCompnent.validCompanyLogo) {
                // Use the logo from header-navbar to avoid duplicate download
                this.companyLogoUrl = this.headerCompnent.companyLogoUrl;
                this.validImage = true;
                clearInterval(checkInterval);
              } else if (attempts >= maxAttempts) {
                // After max attempts, if header-navbar still doesn't have it, don't download
                // Just set validImage to false - header-navbar will handle the display
                this.validImage = false;
                clearInterval(checkInterval);
              }
            }, 200); // Check every 200ms
          } else {
            this.validImage = false;
          }
          this.clonedCompanyDetails = JSON.parse(
            JSON.stringify(this.currentCompany)
          );
          this.editCompanyProfileForm =
            this.companyService.createEditProfileFormGroup(
              this.currentCompany,
              this.currentUser
            );

          this.countryId = this.loginData?.countryID ?? 0;
          this.isdCodes =
            this.masterData?.countries?.filter((c) => c.isActive)?.sort() ?? [];
          this.isdCodes.sort((a, b) => (a.isdCode ?? 0) - (b.isdCode ?? 0));
          this.setStates(response.data.countryId);
          this.isImageValid(`${this.companyLogoUrl}`).then((e: any) => {
            this.validImage = e;
          });

          this.loginData.mobile = this.currentCompany.phone;
          if (!!this.currentCompany?.phone) {
            let match = this.currentCompany.phone.match(/\+(\d+)-(\d+)/);
            if (match) {
              const currentCountryIsd = match[1];
              const remainingNumbers = match[2];
              this.selectedCountry = currentCountryIsd;

              let country = this.masterData?.countries?.find((c: any) => c.isdCode?.toString() === currentCountryIsd);

              if (currentCountryIsd === '1' && country) {
                if (this.isCanada) {
                  country = this.masterData?.countries?.find((c: any) => c.countryName === 'Canada');
                } else {
                  country = this.masterData?.countries?.find((c: any) => c.countryName === 'United States of America');
                }
              }

              this.selectedCountryName = this.mapCountryName(country?.countryName || '') || '';

              this.editCompanyProfileForm?.controls?.basicDetails.patchValue({
                phoneNumber: remainingNumbers,
                phoneISDCode: currentCountryIsd,
              });
            }
          }
        }
      },
      error: (error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          summary: 'Error - View Profile',
          severity: 'error',
          detail: this.userService.getErrorMassage(),
        });
      },
    });
    if (this.currentUser?.userType == 'COMPANY_ADMIN') {
      this.editOnly = true;
    } else {
      this.editOnly = false;
    }

    this.routerSubscription = this.router.events.subscribe((event: Event) => {
      if (
        (event as any).url != '/company/view-profile' &&
        event instanceof NavigationStart
      ) {
        if (!this.disableSaveButton()) {
          alert(
            'Unsaved changes detected! Please save changes before proceeding.'
          );
          const extras: NavigationExtras = {
            skipLocationChange: true,
          };
          this.router.navigate([], extras);
        }
      }
    });
  }

  setPhoneNumber() {
    let match = this.currentCompany.phone.match(/\+(\d+)-(\d+)/);
    if (match) {
      const currentCountryIsd = match[1];
      const remainingNumbers = match[2];
      this.editCompanyProfileForm.controls.basicDetails
        .get('phoneISDCode')
        ?.setValue(currentCountryIsd);
      this.editCompanyProfileForm.controls.basicDetails
        .get('phoneNumber')
        ?.setValue(remainingNumbers);
    }
  }

  toggleBasicDetailsModal() {
    this.basicDetailsModalDisplay = !this.basicDetailsModalDisplay;

    if (this.editCompanyProfileForm && this.currentCompany) {
      const formData = {
        aboutCompany: this.currentCompany.aboutCompany || '',
        industryId: this.currentCompany.industryID || 0,
        companySizeId: this.currentCompany.companySizeID || 0,
        revenueId: this.currentCompany.companyRevenueID || 0,
      };

      this.editCompanyProfileForm.controls.basicDetails.patchValue(formData);

      if (!!this.currentCompany?.phone) {
        let match = this.currentCompany.phone.match(/\+(\d+)-(\d+)/);
        if (match) {
          const currentCountryIsd = match[1];
          const remainingNumbers = match[2];
          this.selectedCountry = currentCountryIsd;

          let country = this.masterData?.countries?.find((c: any) => c.isdCode?.toString() === currentCountryIsd);

          if (currentCountryIsd === '1' && country) {
            if (this.isCanada) {
              country = this.masterData?.countries?.find((c: any) => c.countryName === 'Canada');
            } else {
              country = this.masterData?.countries?.find((c: any) => c.countryName === 'United States of America');
            }
          }

          this.selectedCountryName = this.mapCountryName(country?.countryName || '') || '';

          this.editCompanyProfileForm.controls.basicDetails.patchValue({
            phoneNumber: remainingNumbers,
            phoneISDCode: currentCountryIsd,
          });
        }
      }
    }
  }

  toggleAccountDetailsModal() {
    this.accountDetailsModalDisplay = !this.accountDetailsModalDisplay;
  }
  toggleAdditionalDetailsModal() {
    this.additionalDetailsModalDisplay = !this.additionalDetailsModalDisplay;
  }

  setStates(countryId: number): void {
    this.states = this.masterData?.states
      ?.filter((s) => s.countryID === countryId)
      .sort((a, b) => a.stateName.localeCompare(b.stateName));
    if (this.mode === 'edit') {
      this.setCities(this.locationFormGroup.controls.stateID.value);
    } else {
      if (this.states?.length)
        this.setCities(
          this.currentCompany?.stateID ?? this.states?.[0]?.stateID
        );
    }
  }

  clearPostalCode() {
    this.locationFormGroup.controls.zipCode.setValue('')
    this.locationFormGroup.controls.cityID.setValue(null)
    this.cities = []
  }

  setCities(stateId: number | null): void {
    this.cities = this.masterData?.cities
      ?.filter((s) => s.stateID === stateId)
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName));
  }

  setValidators(): void {
    const requiredFields = [
      'phoneNumber',
      'mobileNumber',
      'industryId',
      'webSiteUrl',
      'aboutCompany',
    ];
    const basicDetailsFormGroup =
      this.editCompanyProfileForm.controls.basicDetails;
    requiredFields.forEach((field) => {
      basicDetailsFormGroup.get(field)?.setValidators(Validators.required);
    });

    const currentCountryIsd =
      this.isdCodes?.find((i) => i.countryID === this.countryId)?.isdCode ?? 1;
    basicDetailsFormGroup.get('phoneISDCode')?.setValue(currentCountryIsd);
    basicDetailsFormGroup.get('colorTheme')?.disable();
  }

  checkDublicateBenefit(benefit: any) {
    if (
      this.companyBenefits.find((x) => x.benefitName === benefit.benefitName)
    ) {
      return true;
    } else return false;
  }

  addBenefits(type: string) {
    const companyBenefits = {
      benefitID: this.benefitFormGroup.controls.benefitID.value,
      benefitName: this.benefitFormGroup.controls.benefitName.value,
      companyID: this.loginData?.companyID ?? 0,
      description: this.benefitFormGroup.controls.benefitDescription.value,
      isActive: true,
      isDeleted: false,
    } as ICompanyBenefit;
    if (this.mode == 'add') {
      if (this.checkDublicateBenefit(companyBenefits)) {
        this.toastService.add({
          summary: 'Benefits',
          severity: 'error',
          detail: 'Cannot add same benefit name!',
        });
        return;
      }
      this.companyBenefits.push(companyBenefits);
      this.currentCompany.companyBenefits.push(companyBenefits);
      this.toastService.add({
        summary: 'Benefits',
        severity: 'success',
        detail:
          'Benefit added successfully. Please click on Save button to save changes.',
      });
      if (type === 'addone') {
        this.toggleCompanyBenefitsModal();
      }
      this.benefitFormGroup.get('benefitName')?.reset();
      this.benefitFormGroup.get('benefitDescription')?.reset();
    } else {
      this.companyBenefits[this.benefitEditID].benefitName =
        companyBenefits.benefitName;
      this.companyBenefits[this.benefitEditID].description =
        companyBenefits.description;
      this.toastService.add({
        summary: 'Benefits',
        severity: 'success',
        detail:
          'Benefit updated successfully. Please click on Save button to save changes.',
      });
      this.toggleCompanyBenefitsModal();
    }
  }

  addmoreBenefits() {
    this.addBenefits('addmore');
  }

  onAddUpdateBenefits() {
    this.addBenefits('addone');
  }

  onSave() {
    this.loadingService.showLoading();
    let companyProfile = {
      companyID: this.currentCompany.companyID,
      companyName: this.currentCompany.companyName,
      industryID: this.currentCompany.industryID,
      companySizeID: this.currentCompany.companySizeID,
      companyWebsiteUrl: this.currentCompany.companyWebsiteUrl,
      companyAddress: this.currentCompany.companyAddress,
      companyRevenueID: this.currentCompany.companyRevenueID,
      vat: '',
      themeColour: '',
      aboutCompany: this.currentCompany.aboutCompany,
      countryID: this.currentCompany.countryID,
      userID: this.loginData.userID,
      companyCode: this.currentCompany.companyCode,
      containerName: 'string',
      phone: this.currentCompany.phone,
      createdBy: 'string',
      createdDate: this.currentCompany.createdDate,
      modifiedBy: 'string',
      modifiedDate: this.currentCompany.modifiedDate,
      isActive: true,
      isDeleted: false,
    };

    let finalPayload = this.preparePayload(
      companyProfile,
      this.currentCompany.companyLocations,
      this.currentCompany.companyBenefits,
      this.currentCompany.companySocialMediaLinks,
      this.companyLogo
    );
    this.companyService.updateCompanyprofile(finalPayload).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        if (res.success) {
          if (res?.data?.companyLogo) {
            let userData = JSON.parse(localStorage.getItem('loginData') || '{}');
            userData.companyLogoPath = res.data.companyLogo;
            localStorage.setItem('loginData', JSON.stringify(userData));
            if (this.headerCompnent) {
              this.headerCompnent.setUserImage();
            }
            this.CommonService.notifyProfileImageUpdated();
          }
          this.toastService.add({
            summary: 'Company Profile',
            severity: 'success',
            detail: 'Changes saved successfully.',
          });
          this.imageEdited = false;
          this.ngOnInit();
        } else {
          this.toastService.add({
            summary: 'Company Profile',
            severity: 'success',
            detail: res.message,
          });
        }
      },
      error: (error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          summary: 'Login Failed',
          severity: 'error',
          detail: this.userService.getErrorMassage(),
        });
      },
    });
  }

  preparePayload(
    companyProfile: any,
    companyLocations: any,
    companyBenefits: any,
    companySocialMediaLinks: any,
    companyLogo: any
  ) {
    let companyObjectModifiers = [
      'basicdetails',
      'companybenefits',
      'locations',
      'socialmedialinks',
      'companylogo',
    ];
    if (
      this.deepValueEqual(
        this.clonedCompanyDetails.companyLocations,
        companyLocations
      )
    ) {
      companyLocations = [];
      companyObjectModifiers = companyObjectModifiers.filter(
        (modifier) => modifier !== 'locations'
      );
    }
    if (
      this.deepValueEqual(
        this.clonedCompanyDetails.companyBenefits,
        companyBenefits
      )
    ) {
      companyObjectModifiers = companyObjectModifiers.filter(
        (modifier) => modifier !== 'companybenefits'
      );
      companyBenefits = [];
    }
    if (
      this.deepValueEqual(
        this.clonedCompanyDetails.companySocialMediaLinks,
        companySocialMediaLinks
      )
    ) {
      companyObjectModifiers = companyObjectModifiers.filter(
        (modifier) => modifier !== 'socialmedialinks'
      );
      companySocialMediaLinks = [];
    }
    if (
      this.checkBasicDetails(this.clonedCompanyDetails, this.currentCompany)
    ) {
      companyObjectModifiers = companyObjectModifiers.filter(
        (modifier) => modifier !== 'basicdetails'
      );
      companyProfile = {};
    }
    if (this.clonedCompanyDetails.companyLogoUrl === this.companyLogoUrl) {
      companyObjectModifiers = companyObjectModifiers.filter(
        (modifier) => modifier !== 'companylogo'
      );
    }
    return {
      userID: this.loginData.userID,
      companyProfile,
      companyLocations,
      companyBenefits,
      companySocialMediaLinks,
      companyObjectModifiers,
      companyLogo,
    };
  }

  deepValueEqual(obj1: any, obj2: any): boolean {
    const stringifiedObj1 = JSON.stringify(obj1);
    const stringifiedObj2 = JSON.stringify(obj2);

    return stringifiedObj1 === stringifiedObj2;
  }

  checkBasicDetails(clonedCompanyDetails: any, currentCompany: any): boolean {
    if (
      clonedCompanyDetails?.industryID === currentCompany?.industryID &&
      clonedCompanyDetails?.companySizeID === currentCompany?.companySizeID &&
      clonedCompanyDetails?.companyRevenueID ===
      currentCompany?.companyRevenueID &&
      clonedCompanyDetails?.aboutCompany === currentCompany?.aboutCompany &&
      clonedCompanyDetails?.phone === currentCompany?.phone
    ) {
      return true;
    } else return false;
  }

  disableSaveButton() {
    if (
      this.deepValueEqual(
        this.clonedCompanyDetails?.companyLocations,
        this.currentCompany?.companyLocations
      ) &&
      this.deepValueEqual(
        this.clonedCompanyDetails?.companyBenefits,
        this.currentCompany?.companyBenefits
      ) &&
      this.checkBasicDetails(this.clonedCompanyDetails, this.currentCompany) &&
      !this.imageEdited
    ) {
      return true;
    } else return false;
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

  openLocationModal(mode: string, location?: any, index?: number) {
    this.addlocationmodal();
    this.mode = mode;
    if (mode === 'edit') {
      this.locationEditID = index || 0;
      this.locationFormGroup.patchValue(location);
      this.setStates(location.countryID);
    }
  }

  addlocationmodal() {
    this.filter = true;
    this.showLocations = true;
  }

  closeModal() {
    this.states = [];
    this.cities = [];
    this.locationFormGroup.reset();
  }

  addLocationModal() {
    if (this.mode === 'edit') {
      this.locations[this.locationEditID].cityID =
        this.locationFormGroup.controls['cityID'].value;
      this.locations[this.locationEditID].stateID =
        this.locationFormGroup.controls['stateID'].value;
      this.locations[this.locationEditID].streetAddress =
        this.locationFormGroup.controls['streetAddress'].value;
      this.locations[this.locationEditID].zipCode =
        this.locationFormGroup.controls['zipCode'].value;
      this.locations[this.locationEditID].countryID =
        this.locationFormGroup.controls['countryID'].value;
      this.toastService.add({
        summary: 'Location',
        severity: 'success',
        detail:
          'Location updated successfully. Please click on Save button to save changes.',
      });
      this.showLocations = false;
      this.locationFormGroup.reset();
    } else {
      this.addLocation('addone');
    }
    this.updateLocation();
  }

  checkDublicateLocation(temp: any): boolean {
    if (
      this.locations.find(
        (loc) =>
          loc.countryID == temp.countryID &&
          loc.stateID == temp.stateID &&
          loc.cityID == temp.cityID &&
          loc.streetAddress == temp.streetAddress &&
          loc.zipCode == temp.zipCode
      )
    ) {
      return true;
    } else return false;
  }

  addLocation(type: string) {
    let temp: any = {
      ...this.locationFormGroup.getRawValue(),
      ...{
        companyID: this.loginData.companyID,
        companyLocationID: 0,
        isPrimary: this.locations ? false : true,
        isDeleted: false,
      },
    };
    if (this.checkDublicateLocation(temp)) {
      this.toastService.add({
        summary: 'Locations',
        severity: 'error',
        detail: 'Cannot add dublicate entries!',
      });
      return;
    }
    this.currentCompany.companyLocations.push(temp);
    this.locationFormGroup.reset();
    this.toastService.add({
      summary: 'Locations',
      severity: 'success',
      detail:
        'Location added successfully. Please click on Save button to save changes.',
    });
    this.updateLocation();
    if (type !== 'addmore') {
      this.showLocations = false;
      this.locationFormGroup.reset();
    }
  }

  updateLocation() {
    let temp = [...this.currentCompany.companyLocations];
    this.locations = temp.filter((e: any) => !e?.isDeleted);
  }

  removeLocation(location: ILocation, index: number): void {
    this.deleteModal = true;
    this.message = 'Do you really want to delete this location?';
    this.locationToDelete = location;
    this.locationDeleteID = index;
    this.activeTab = 2;
  }

  onDelete() {
    if (this.activeTab === 2) {
      this.currentCompany.companyLocations =
        this.currentCompany.companyLocations.map((x: any) => {
          if (
            x.countryID == this.locationToDelete.countryID &&
            x.stateID == this.locationToDelete.stateID &&
            x.cityID == this.locationToDelete.cityID &&
            x.streetAddress == this.locationToDelete.streetAddress &&
            x.zipCode == this.locationToDelete.zipCode
          ) {
            let temp = { ...x };
            temp.isDeleted = true;
            return temp;
          } else return x;
        });

      this.updateLocation();
      this.toastService.add({
        summary: 'Locations',
        severity: 'success',
        detail:
          'Location removed successfully. Please click on Save button to save changes.',
      });
    } else if (this.activeTab === 1) {
      this.companyBenefits = this.companyBenefits.filter(
        (x) => x.benefitName !== this.benefitToDelete.benefitName
      );
      this.currentCompany.companyBenefits =
        this.currentCompany.companyBenefits.map((x: ICompanyBenefit) => {
          if (x.benefitName == this.benefitToDelete.benefitName) {
            let temp = { ...x };
            temp.isDeleted = true;
            return temp;
          } else return x;
        });
      this.toastService.add({
        summary: 'Benefits',
        severity: 'success',
        detail:
          'Benefit removed successfully. Please click on Save button to save changes.',
      });
    }
    this.deleteModal = false;
  }

  updateBasicDetails() {
    if (this.isVerified == 'notverified') {
      this.toastService.add({
        severity: 'error',
        summary: 'Verification',
        detail: 'Please verify your Mobile number before proceeding further.',
        life: 3000,
      });
      return;
    }

    const formValues = this.editCompanyProfileForm?.controls?.basicDetails.value;

    this.currentCompany.aboutCompany = formValues.aboutCompany;

    this.currentCompany.industryID = formValues.industryId && typeof formValues.industryId === 'object'
      ? (formValues.industryId as any).industryID
      : formValues.industryId;

    this.currentCompany.companySizeID = formValues.companySizeId && typeof formValues.companySizeId === 'object'
      ? (formValues.companySizeId as any).companySizeID
      : formValues.companySizeId;

    this.currentCompany.companyRevenueID = formValues.revenueId && typeof formValues.revenueId === 'object'
      ? (formValues.revenueId as any).companyRevenueID
      : formValues.revenueId;

    this.currentCompany.phone = this.phone;

    this.cdr.detectChanges();

    this.toggleBasicDetailsModal();
    this.toastService.add({
      summary: 'Basic Details',
      severity: 'success',
      detail:
        'Details updated successfully. Please click on Save button to save changes.',
    });
  }

  // saveProfilePhoto(){
  //   this.companyLogoUrl = this.companyLogoUrlPopup;
  //   this.companyLogo = {
  //     companyLogo: this.companyLogoUrl.split(',')[1],
  //     companyLogoFileType:  this.companyLogoUrl.split('/')[1],
  //   }
  //   this.toggleAdditionalDetailsModal();
  //   this.toastService.add({
  //     summary: 'Upload Logo',
  //     severity: 'success',
  //     detail: 'Image updated successfully. Please click on Save button to save changes.',
  //   });
  // }

  handleFileUpload(event: any) {
    const mime = event.target?.files[0]?.type;
    const imageSize = event.target?.files[0]?.size;
    if (imageSize > 2 * 1024 * 1024) {
      this.toastService.add({
        summary: 'Upload Logo',
        severity: 'error',
        detail: 'Image size should be less than 2MB',
      });
    } else {
      let reader = new FileReader();
      reader.readAsDataURL(event.target.files[0]);
      reader.onload = (e) => {
        this.companyLogoUrl = e.target?.result as string;
        this.companyLogo = {
          companyLogo: this.companyLogoUrl.split(',')[1],
          companyLogoFileType: mime.split('/')[1],
        };
        this.imageEdited = true;
        this.toastService.add({
          summary: 'Upload Logo',
          severity: 'success',
          detail:
            'Image updated successfully. Please click on Save button to save changes.',
        });
        this.validImage = true;
      };
    }
  }

  createProfileDisplayUrl(file: any) {
    let reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      this.companyLogoUrl = event.target?.result;
    };
  }

  handleFileSelect(event: any) {
  }

  openUpdateBenefitsModal(
    benefit: ICompanyBenefit | null,
    mode: string,
    index?: number
  ) {
    this.benefitFormGroup.controls.benefitID.setValue(benefit?.benefitID ?? 0);
    this.benefitFormGroup.controls.benefitName.setValue(
      benefit?.benefitName ?? ''
    );
    this.benefitFormGroup.controls.benefitDescription.setValue(
      benefit?.description ?? ''
    );
    this.benefitFormGroup.controls.status.setValue(benefit?.isActive ?? true);
    this.benefitFormGroup.controls.benefitName.markAsUntouched();
    this.benefitFormGroup.controls.benefitDescription.markAsUntouched();
    this.mode = mode;
    this.benefitEditID = index || 0;
    this.showCompanyBenefitsModal = true;
  }

  toggleCompanyBenefitsModal() {
    this.benefitFormGroup.controls.benefitID.setValue(0);
    this.benefitFormGroup.controls.benefitName.setValue(null);
    this.benefitFormGroup.controls.benefitDescription.setValue(null);
    this.benefitFormGroup.controls.status.setValue(true);
    this.showCompanyBenefitsModal = false;
  }

  deleteBenefit(benefit: ICompanyBenefit, index: number) {
    this.deleteModal = true;
    this.benefitToDelete = benefit;
    this.benefitDeleteID = index;
    this.message = 'Do you really want to delete this benefit?';
    this.activeTab = 1;
  }

  replaceUnderScore(value: any) {
    value = value?.replace(/_/g, ' ');
    return value?.toLowerCase().replace(/\b[a-z]/g, function (letter: any) {
      return letter.toUpperCase();
    });
  }

  ngOnDestroy(): void {
    this.isAlive = false;
    if (this.routerSubscription) {
      this.routerSubscription.unsubscribe();
    }
  }

  updateUserData() {
    this.store
      .pipe(select(selectLoggedInUser), take(1))
      .pipe(
        switchMap((data) => {
          const user = {
            ...data,
            phone:
              this.editCompanyProfileForm.controls.basicDetails.controls
                .phoneNumber.value,
          } as ICurrentUser;
          return this.companyService.updateCompanyUser(user).pipe(
            map((response) => {
              if (response.statusCode === 200) {
                this.store.dispatch(updateUserData({ updateduser: user }));
              }
            })
          );
        })
      )
      .subscribe();
  }

  updateValue(e: any) {
    this.selectedCountryName = e?.countryName ?? '';
    const checkPrevSetMobile =
      this.editCompanyProfileForm?.controls?.basicDetails?.get(
        'phoneNumber'
      )?.value;
    if (!e.validNumber) {
      this.isVerified = '';
    }
    this.editCompanyProfileForm.controls.basicDetails
      .get('phoneNumber')
      ?.setValue(e.number);
    this.editCompanyProfileForm.controls.basicDetails
      .get('phoneISDCode')
      ?.setValue(e.countryCode.substring(1));
    this.selectedCountry = e.countryCode.substring(1);
    this.currentCompany['phone'] = e.countryCode + '-' + e.number;
    this.phone = e.countryCode + '-' + e.number;
    this.isPhoneValid = e.validNumber;
    if (e.countryCode == '+91') {
      this.isVerified = ''
      this.isCanada = false;
    } else if (e.countryCode == '+1') {
      if (this.selectedCountryName === "Canada") {
        this.isCanada = true;
      } else {
        this.isCanada = false;
      }
    } else {
      this.isCanada = false;
    }
  }

  validateBasicDetails(): boolean {
    let fgBasicDetails = this.editCompanyProfileForm?.controls?.basicDetails;

    if (
      fgBasicDetails.controls.aboutCompany.value == '' ||
      fgBasicDetails.controls.industryId.value == 0 ||
      fgBasicDetails.controls.companySizeId.value == 0 ||
      fgBasicDetails.controls.revenueId.value == 0
    ) {
      return true;
    } else {
      return false;
    }
  }

  isImageValid(imageUrl: string): Promise<boolean> {
    return new Promise<boolean>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        resolve(true);
      };
      img.onerror = () => {
        resolve(false);
      };
      img.src = imageUrl;
    });
  }

  currentSelectedLocation: any;

  async getPlaceDetails(data: any) {
    this.currentSelectedLocation = data;
    this.showSuggestionDropdown = false;
    this.locationFormGroup
      .get('countryID')
      ?.setValue(this.loginData?.countryID);
    this.locationFormGroup.get('stateID')?.setValue(null);
    this.locationFormGroup.get('cityID')?.setValue(null);
    this.locationFormGroup.get('zipCode')?.setValue(null);
    this.loadingService.showLoading()
    try {
      let result = await lastValueFrom(
        this.companyService.getPlaceDetailLocal(
          this.currentSelectedLocation.place_id
        )
      );
      this.showSuggestionDropdown = false;
      this.currentSelectedLocation = result?.result;
      this.locationFormGroup.get('streetAddress')?.setValue(result?.result?.name);

      let temp = result?.result;

      let countryListTemp: any = this.masterData?.countries;
      let selectedCountry: any;
      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes('country')) {
          selectedCountry = countryListTemp.filter((daat: any) => {
            return daat.countryName.toLowerCase() == e?.long_name.toLowerCase();
          });
          if (selectedCountry.length > 0) {
            this.locationFormGroup
              .get('countryID')
              ?.setValue(selectedCountry[0]?.countryID);
            this.setStates(selectedCountry[0]?.countryID);
          }
        }
      });

      let stateListTemp: any = this.masterData?.states?.filter((dat: any) => {
        return dat?.countryID == selectedCountry[0]?.countryID;
      });

      let selectedState: any;
      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes('administrative_area_level_1')) {
          selectedState = stateListTemp.filter((daat: any) => {
            return daat.stateName.toLowerCase() == e?.long_name.toLowerCase();
          });

          if (selectedState.length > 0) {
            this.locationFormGroup
              .get('stateID')
              ?.setValue(selectedState[0].stateID);
            this.setCities(selectedState[0].stateID);
          }
        }
      });

      let cityList: any = this.masterData?.cities?.filter((dat: any) => {
        return dat?.stateID == selectedState[0]?.stateID;
      });

      let selectedCity: any;
      for (const e of temp.address_components) {
        if (
          e?.types &&
          (e?.types?.includes('administrative_area_level_2') ||
            e?.types?.includes('administrative_area_level_3') ||
            e?.types?.includes('locality'))
        ) {
          selectedCity = cityList.filter((data: any) => {
            return data.cityName.toLowerCase() == e?.long_name.toLowerCase();
          });
          if (selectedCity.length > 0) {
            this.locationFormGroup
              .get('cityID')
              ?.setValue(selectedCity[0].cityID);
            break;
          }
        }
      }

      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes('postal_code')) {
          this.locationFormGroup.get('zipCode')?.setValue(e?.long_name);
        }
      });
    }
    catch { }
    finally {
      this.loadingService.hideLoading();
    }
  }

  async serachLocations(data: any) {
    if (!data) return;
    let result = await lastValueFrom(
      this.companyService.searchLocationsLocal(
        data.replace(/,/g, '%2c').replace(/ /g, '%20')
      )
    );
    this.showSuggestionDropdown = true;
    this.locationSuggestionList = result.predictions;
  }

  obs: Subscription = new Subscription();

  locationSuggestionList: any = [];
  showSuggestionDropdown = false;

  hideDropdown() {
    this.showSuggestionDropdown = false;
  }

  onInputFocus() {
    const streetAddressControl = this.locationFormGroup.get('streetAddress');
    if (streetAddressControl?.value &&
      typeof streetAddressControl.value === 'string' &&
      streetAddressControl.value.trim().length > 0) {
      this.showSuggestionDropdown = true;
    }
  }

  async validateLocal(data: any) {
    let result = await lastValueFrom(
      this.companyService.validateAddressLocal(
        data.replace(/,/g, '%2c').replace(/ /g, '%20')
      )
    );
  }

  onMobileVerified(status: boolean) {
    this.isVerified = status ? 'verified' : 'notverified';
  }

  private mapCountryName(masterDataCountryName: string): string {
    if (!masterDataCountryName) return '';
    const countryNameMap: { [key: string]: string } = {
      'United States of America': 'United States',
      'India': 'India',
      'Canada': 'Canada',
    };

    return countryNameMap[masterDataCountryName] || masterDataCountryName;
  }

  scrollToSection(sectionId: string) {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  getProfileCompletionPercentage(): number {
    let completedFields = 0;
    let totalFields = 0;

    if (this.currentCompany) {
      totalFields += 6;
      if (this.currentCompany.industryID) completedFields++;
      if (this.currentCompany.companySizeID) completedFields++;
      if (this.currentCompany.companyWebsiteUrl) completedFields++;
      if (this.currentCompany.companyRevenueID) completedFields++;
      if (this.currentCompany.aboutCompany) completedFields++;
      if (this.currentCompany.phone) completedFields++;
    }

    totalFields += 1;
    if (this.companyBenefits && this.companyBenefits.length > 0) completedFields++;

    totalFields += 1;
    if (this.locations && this.locations.length > 0) completedFields++;

    return totalFields > 0 ? Math.round((completedFields / totalFields) * 100) : 0;
  }

  /**
   * Load the latest user roles from backend API
   * This ensures the displayed role matches what's in the database
   */
  loadLatestUserRoles() {
    if (this.loginData?.userID) {
      this.companyService.getCompanyUser(this.loginData.userID).subscribe({
        next: (response: any) => {
          if (response.success && response.data?.userRoles) {
            this.latestUserRoles = response.data.userRoles;
          }
        },
        error: (err) => {
          // Silently fail - we'll fallback to cached userType
        }
      });
    }
  }

  /**
   * Get the display role - prioritize latest roles from backend, fallback to cached userType
   */
  getDisplayRole(): string {
    // If we have latest roles from backend, use the first one
    if (this.latestUserRoles && this.latestUserRoles.length > 0) {
      return this.latestUserRoles[0];
    }
    
    // Fallback to cached userType
    if (this.currentUser?.userType) {
      return this.currentUser.userType;
    }
    
    // Final fallback
    return 'USER';
  }
}
