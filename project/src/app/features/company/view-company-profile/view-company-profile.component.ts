import {
  debounceTime,
  lastValueFrom,
  Subscription,
  switchMap,
  take,
} from 'rxjs';
import { select, Store } from '@ngrx/store';
import { MessageService } from 'primeng/api';
import { combineLatest, map, takeWhile } from 'rxjs';
import { IAppState } from '../../../core/store/core.state';
import {
  Component,
  OnInit,
  OnDestroy,
  PLATFORM_ID,
  Inject,
} from '@angular/core';
import { CompanyService } from '../services/company.service';
import { environment } from '../../../../environments/environment';
import { ICompanyBenefit } from '../job-post/models/job-post.model';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ICurrentUser } from '../../../core/interfaces/current-user';
import { CommonService } from '../../../shared/services/common.service';
import { selectLoggedInUser } from '../../../core/store/core.selectors';
import { ILocation } from '../../../shared/models/shared.models';
import { updateUserData } from '../../../core/store/core.actions';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import {
  ICity,
  ICountry,
  IMasterData,
  IState,
} from '../../../shared/models/master-data.model';
import { IEditCompanyFormGroup } from '../models/company.model';
import {
  IMasterDataState,
  getDefaultMasterData,
} from '../../../core/store/master-data/master-data.state';
import { UserService } from '../../../shared/services/user.service';
import { isPlatformBrowser } from '@angular/common';
import {
  Event,
  NavigationExtras,
  NavigationStart,
  Router,
} from '@angular/router';
import { OtpVerificationService } from '../../../shared/components/otp-verification/otp-verification.service';

@Component({
  selector: 'hb-view-company-profile',
  templateUrl: './view-company-profile.component.html',
  styleUrls: ['./view-company-profile.component.scss'],
})
export class ViewCompanyProfileComponent implements OnInit, OnDestroy {
  isVerified = '';
  otpPopup: boolean = false;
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
    dummy: `${environment.imageSrc}/dummy-user.png`,
    nodata: `${environment.imageSrc}/nodata.png`,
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

  constructor(
    private store: Store<IAppState>,
    private companyService: CompanyService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private userService: UserService,
    private router: Router,
    private otpVerificationService: OtpVerificationService,
    @Inject(PLATFORM_ID) private platformId: Object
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
      .pipe(debounceTime(500))
      .subscribe((data: any) => {
        //console.log("searched data", data);
        //console.log("existed selected data name", this.currentSelectedLocation?.name);

        // if (this.isEditing && this.idEditLoadedFirst) {
        //   this.idEditLoadedFirst = false
        //   return
        // }

        if (this.currentSelectedLocation?.name === data) {
          this.showSuggestionDropdown = false;
          return;
        }
        let temp = data;
        this.serachLocations(temp);
      });

    this.loadingService.showLoading();
    combineLatest([
      this.store.pipe(select(selectLoggedInUser)),
      this.store.pipe(select(selectMasterData)),
    ])
      .pipe(
        takeWhile(() => this.isAlive),
        map(([user, masterData]) => {
          //console.log('benefits', this.companyBenefits);
          this.currentUser = user;
          this.masterData = masterData;
          //   this.masterData?.countries?.forEach((e: any) => {
          //     if (e.countryID == this.loginData?.countryID) {
          //       this.editCompanyProfileForm?.controls?.basicDetails?.controls.phoneISDCode.setValue(e.isdCode);

          //       this.selectedCountry = e.isdCode;
          //       if (e.countryName == "Canada") {
          //         this.isCanada = true
          //       }

          //     }
          // });
        })
      )
      .subscribe();

    this.companyService.getcompany(this.loginData.companyID).subscribe({
      next: (response) => {
        if (response.success) {
          this.loadingService.hideLoading();
          this.currentCompany = response.data;
          this.companyBenefits = [...response.data.companyBenefits];
          // this.locations = response.data.companyLocations;
          this.updateLocation();

          this.companyLogoUrl = response?.data?.companyLogo
            ? environment.companyProfileImg +
              response?.data?.companyCode +
              '/' +
              response?.data?.companyLogo
            : this.images.dummy;
          this.currentCompany.companyLogoUrl = this.companyLogoUrl;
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
          // this.setPhoneNumber();
          this.isImageValid(`${this.companyLogoUrl}`).then((e: any) => {
            this.validImage = e;
          });

          this.loginData.mobile = this.currentCompany.phone;
          if (!!this.loginData?.mobile) {
            const codenmobile = this.currentCompany?.phone?.split('-');
            const mblno = codenmobile[1];
            const isdcode = this.currentCompany?.phone?.startsWith('+')
              ? codenmobile[0].slice(1)
              : codenmobile[0];
            this.selectedCountry = isdcode;
            this.editCompanyProfileForm?.controls?.basicDetails.patchValue({
              phoneNumber: mblno,
              phoneISDCode: isdcode,
            });
          }

          // console.log("basic details", this.editCompanyProfileForm)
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

    // combineLatest([
    //   this.store.pipe(select(selectCurrentCompany)),
    //   this.store.pipe(select(selectLoggedInUser)),
    //   this.store.pipe(select(selectMasterData))
    // ]).pipe(takeWhile(() => this.isAlive),
    //   map(([company, user, masterData]) => {
    //     //console.log('benefits', this.companyBenefits);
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
        // Handle navigation start event
        //console.log('Navigation started');
        if (!this.disableSaveButton()) {
          alert(
            'Unsaved changes detected! Please save changes before proceeding.'
          );
          const extras: NavigationExtras = {
            skipLocationChange: true, // Prevents the URL from updating
          };
          this.router.navigate([], extras);
        }
      }
    });
  }

  checkMobileVerified() {
    if (
      this.editCompanyProfileForm?.controls?.basicDetails?.controls?.phoneNumber
        ?.value &&
      (
        this.editCompanyProfileForm?.controls?.basicDetails?.controls
          ?.phoneNumber?.value || ''
      ).length > 3
    ) {
      // this.loadingService.showLoading();
      const phoneno = `+${this.selectedCountry}-${this.editCompanyProfileForm.controls.basicDetails.controls.phoneNumber.value}`;
      const phoneNumber = encodeURIComponent(phoneno);

      this.otpVerificationService.ismobileverified(phoneNumber).subscribe(
        (res) => {
          if (res.data) {
            this.isVerified = 'verified';
            this.loginData['mobile'] = phoneno;
            localStorage.setItem('loginData', JSON.stringify(this.loginData));
          } else {
            this.isVerified = 'notverified';
          }
          // this.loadingService.hideLoading();
        },
        (error) => {
          // this.loadingService.hideLoading();
          this.toastService.add({
            summary: 'Mobile Verification',
            severity: 'error',
            detail: `Error ${this.userService.getErrorMassage()}`,
          });
        }
      );
    }
  }

  onVerifyClick() {
    if (
      this.editCompanyProfileForm?.controls?.basicDetails?.controls?.phoneNumber
        ?.value
    ) {
      this.loadingService.showLoading();
      this.otpVerificationService
        .sendotp(
          `+${this.selectedCountry}-${this.editCompanyProfileForm?.controls?.basicDetails?.controls?.phoneNumber?.value}`
        )
        .subscribe(
          (res) => {
            // console.log(res);
            this.otpPopup = true;
            // this.toastService.add({
            //   severity: 'success',
            //   summary: 'Send OTP',
            //   detail: `OTP has been send successfully.`
            // });
            this.loadingService.hideLoading();
          },
          (error) => {
            this.loadingService.hideLoading();
            // this.otpPopup = true;
            this.toastService.add({
              summary: 'Send OTP',
              severity: 'error',
              detail: `Error ${error.message}`,
            });
          }
        );
    }
  }

  closingOtpPopup(event: boolean) {
    this.otpPopup = false;
    if (event) {
      this.checkMobileVerified();
    }
  }

  setPhoneNumber() {
    var match = this.currentCompany.phone.match(/\+(\d+)-(\d+)/);
    if (match) {
      const currentCountryIsd = match[1];
      const remainingNumbers = match[2];
      // //console.log(extractedNumbers);
      // const currentCountryIsd = this.isdCodes?.find(i => i.countryID === this.countryId)?.isdCode ?? 1;
      this.editCompanyProfileForm.controls.basicDetails
        .get('phoneISDCode')
        ?.setValue(currentCountryIsd);
      this.editCompanyProfileForm.controls.basicDetails
        .get('phoneNumber')
        ?.setValue(remainingNumbers);
    }
  }

  toggleBasicDetailsModal() {
    //console.log("details",this.editCompanyProfileForm?.controls?.basicDetails)
    // this.setPhoneNumber();
    this.basicDetailsModalDisplay = !this.basicDetailsModalDisplay;
    // debugger;
    if (!!this.loginData?.mobile) {
      const codenmobile = this.loginData?.mobile?.split('-');
      const mblno = codenmobile[1];
      const isdcode = this.loginData?.mobile?.startsWith('+')
        ? codenmobile[0].slice(1)
        : codenmobile[0];
      this.selectedCountry = isdcode;
      this.editCompanyProfileForm?.controls?.basicDetails.patchValue({
        phoneNumber: mblno,
        phoneISDCode: isdcode,
      });
      this.checkMobileVerified();
    }
  }

  toggleAccountDetailsModal() {
    this.accountDetailsModalDisplay = !this.accountDetailsModalDisplay;
  }
  toggleAdditionalDetailsModal() {
    this.additionalDetailsModalDisplay = !this.additionalDetailsModalDisplay;
  }

  setStates(countryId: number): void {
    console.log(countryId);
    console.log(this.mode);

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
    // basicDetailsFormGroup.get('mobileISDCode')?.setValue(currentCountryIsd);

    // TODO: Discuss and disable changing ISD codes.
    // basicDetailsFormGroup.get('phoneISDCode')?.disable();
    // basicDetailsFormGroup.get('mobileISDCode')?.disable();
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
    //console.log("benefitFormGroup.controls", this.benefitFormGroup.controls)
    this.addBenefits('addone');
  }

  onSave() {
    this.loadingService.showLoading();
    //console.log(this.clonedCompanyDetails)
    // let companyDetails = JSON.parse(JSON.stringify(this.currentCompany))
    // delete companyDetails.companyLocations;
    // delete companyDetails.companyBenefits;
    // delete companyDetails.companySocialMediaLinks;
    // //console.log("after deleting",companyDetails)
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

    // const benefits = this.companyBenefits.map((f) => {
    //   return {
    //     benefitID: f.benefitID ?? 0,
    //     benefitName: f.title,
    //     companyID: this.companyService.currentCompany?.companyID ?? 0,
    //     description: f.description,
    //     createdBy: null,
    //     createdDate: null,
    //     isActive: true,
    //     isDeleted: false,
    //     modifiedBy: null,
    //     modifiedDate: null,
    //   } as ICompanyBenefit;
    // })

    let finalPayload = this.preparePayload(
      companyProfile,
      this.currentCompany.companyLocations,
      this.currentCompany.companyBenefits,
      this.currentCompany.companySocialMediaLinks,
      this.companyLogo
    );
    //console.log("finalPayload", finalPayload);
    this.companyService.updateCompanyprofile(finalPayload).subscribe({
      next: (res: any) => {
        //console.log("update company",res)
        this.loadingService.hideLoading();
        if (res.success) {
          this.toastService.add({
            summary: 'Company Profile',
            severity: 'success',
            detail: 'Changes saved successfully.',
          });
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
      this.clonedCompanyDetails?.companyLogoUrl === this.companyLogoUrl
    ) {
      return true;
    } else return false;
  }

  // onSave(modal?: string): void {
  //   // this.loadingService.showLoading();
  //   //console.log("benefitFormGroup.controls", this.benefitFormGroup.controls)
  //   const companyBenefits = {
  //     benefitID: this.benefitFormGroup.controls.benefitID.value,
  //     benefitName: this.benefitFormGroup.controls.benefitName.value,
  //     companyID: this.companyService.currentUser?.companyID ?? 0,
  //     description: this.benefitFormGroup.controls.benefitDescription.value,
  //     isActive: true,
  //     isDeleted: false
  //   } as ICompanyBenefit;
  //   if(this.mode == 'add'){
  //     this.companyBenefits.push(companyBenefits);
  //   } else {
  //     // let editedCompanyBenefit = this.companyBenefits.findIndex(x => x.benefitID == this.benefitFormGroup.controls.benefitID.value)
  //     // if(this.benefitEditID){
  //       this.companyBenefits[this.benefitEditID].benefitName = companyBenefits.benefitName;
  //       this.companyBenefits[this.benefitEditID].description = companyBenefits.description;
  //       //console.log(this.companyBenefits)
  //     // }
  //   }
  //   const  companySocialMediaLinks ={
  //     companyID: 0,
  //     socialMediaID: this.socialMediaFormGroup.controls.socialMediaID.value,
  //     socialMediaLink:  this.socialMediaFormGroup.controls.socialMediaLink.value,
  //     createdBy: this.companyService.currentUser?.userID?.toString() ?? 'NA',
  //     createdDate: new Date(),
  //     modifiedBy: null,
  //     modifiedDate: new Date(),
  //     isActive: true,
  //     isDeleted: false,
  //   } as ISocialMedia
  //   const updatedCompany = this.companyService.editProfilePayload(this.editCompanyProfileForm, this.locations, [companyBenefits],[companySocialMediaLinks]);

  //   if (modal === 'companyBenefitsModal' && !this.benefitFormGroup.controls.benefitName.value) {
  //     this.benefitFormGroup.controls.benefitName.markAsTouched();
  //     return;
  //   }
  //           if (modal === 'basicDetailsModalDisplay') this.toggleBasicDetailsModal();
  //         else if (modal === 'accountDetailsModalDisplay') this.toggleAccountDetailsModal();
  //         else if (modal === 'additionalDetailsModalDisplay') this.toggleAdditionalDetailsModal();
  //         else if (modal === 'companyBenefitsModal') this.toggleCompanyBenefitsModal();

  //   const addDetails: FormGroup<IEditCompanyAdditionalDetailsFormGroup> = this.editCompanyProfileForm.controls.additionalDetails;

  //   const updatedUser: ICurrentUser = {
  //     ...this.currentUser,
  //     companyID: this.currentCompany?.companyID ?? 0,
  //     email: addDetails.controls.email.value,
  //     firstName: addDetails.controls.firstName.value,
  //     lastname: addDetails.controls.lastName.value,
  //     roles: this.currentUser?.roles ?? [],
  //     userType: this.currentUser?.userType ?? '',
  //     // mobile: this.editCompanyProfileForm.controls.basicDetails.controls.mobileNumber.value,
  //     phone: this.editCompanyProfileForm.controls.basicDetails.controls.phoneNumber.value,
  //   }
  //   // this.companyService.updateCompanyprofile(updatedCompany).subscribe({
  //   //   next: (response) => {
  //   //     if (response?.userID) {
  //   //       this.toastService.add({
  //   //         summary: 'Profile Update',
  //   //         severity: 'success',
  //   //         detail: 'Profile details updated successfully..'
  //   //       });
  //   //       this.loadingService.hideLoading();
  //   //       this.store.dispatch(setCurrentCompanyAction({
  //   //         company: {
  //   //           ...this.currentCompany,
  //   //           ...updatedCompany.companyProfile,
  //   //           createdBy: this.currentUser?.email ?? '',
  //   //           modifiedBy: this.currentUser?.email ?? '',
  //   //           createdDate: this.currentCompany?.createdDate ?? new Date(),
  //   //           modifiedDate: new Date(),
  //   //           locations: response.locations,
  //   //           userID: updatedCompany.userID,
  //   //           // industryRoleID: updatedCompany.companyProfile.industryRoleID,
  //   //           companyLogo: addDetails.controls.companyLogo.value,
  //   //           companyLogoFileType: addDetails.controls.companyLogoFileType.value
  //   //         }
  //   //       }));
  //   //       if (response.companyBenefits.length) {
  //   //         this.store.dispatch(updateCompanyBenefit({ benefit: response.companyBenefits[0] }));
  //   //       }

  //   //       this.store.dispatch(setLoginUserAction(updatedUser));

  //   //       if (modal === 'basicDetailsModalDisplay') this.toggleBasicDetailsModal();
  //   //       else if (modal === 'accountDetailsModalDisplay') this.toggleAccountDetailsModal();
  //   //       else if (modal === 'additionalDetailsModalDisplay') this.toggleAdditionalDetailsModal();
  //   //       else if (modal === 'companyBenefitsModal') this.toggleCompanyBenefitsModal();
  //   //     }
  //   //   },

  //   //   error: () => {
  //   //     this.loadingService.hideLoading();
  //   //     this.toastService.add({
  //   //       severity: 'error',
  //   //       summary: 'Error',
  //   //       detail: 'An error occurred while updating the profile.'
  //   //     });
  //   //   },
  //   //   complete: () => {
  //   //     this.loadingService.hideLoading();
  //   //   }
  //   // });

  // }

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
      //console.log(this.currentCompany.companyLocations);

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
    if (this.isVerified !== 'verified') {
      this.toastService.add({
        severity: 'error',
        summary: 'Verification',
        detail: 'Please verify your Mobile number before proceeding further.',
        life: 3000,
      });
      return;
    }
    //console.log("update details", this.editCompanyProfileForm?.controls?.basicDetails)
    this.currentCompany.aboutCompany =
      this.editCompanyProfileForm?.controls?.basicDetails.value.aboutCompany;
    this.currentCompany.industryID =
      this.editCompanyProfileForm?.controls?.basicDetails.value.industryId;
    this.currentCompany.companySizeID =
      this.editCompanyProfileForm?.controls?.basicDetails.value.companySizeId;
    this.currentCompany.companyRevenueID =
      this.editCompanyProfileForm?.controls?.basicDetails.value.revenueId;
    this.currentCompany.phone = this.phone;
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
  //   //console.log(this.companyLogo);
  //   this.toggleAdditionalDetailsModal();
  //   this.toastService.add({
  //     summary: 'Upload Logo',
  //     severity: 'success',
  //     detail: 'Image updated successfully. Please click on Save button to save changes.',
  //   });
  // }

  handleFileUpload(event: any) {
    //console.log('Test File Upload Event:', event);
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
      reader.readAsDataURL(event.target.files[0]); // read file as data url
      reader.onload = (e) => {
        this.companyLogoUrl = e.target?.result as string;
        this.companyLogo = {
          companyLogo: this.companyLogoUrl.split(',')[1],
          companyLogoFileType: mime.split('/')[1],
        };
        //console.log("company logo",this.companyLogo)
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
    reader.readAsDataURL(file); // read file as data url
    reader.onload = (event) => {
      // called once readAsDataURL is completed
      this.companyLogoUrl = event.target?.result;
    };
  }

  handleFileSelect(event: any) {
    //console.log('Test File Select Event:', event);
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
            // mobile: this.editCompanyProfileForm.controls.basicDetails.controls.mobileNumber.value,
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
    const checkPrevSetMobile =
      this.editCompanyProfileForm?.controls?.basicDetails?.get(
        'phoneNumber'
      )?.value;
    if (!e.validNumber) this.isVerified = '';
    this.editCompanyProfileForm.controls.basicDetails
      .get('phoneNumber')
      ?.setValue(e.number);
    this.editCompanyProfileForm.controls.basicDetails
      .get('phoneISDCode')
      ?.setValue(e.countryCode.substring(1));
    this.selectedCountry = e.countryCode.substring(1);
    this.currentCompany['phone'] = this.loginData.mobile;
    this.phone = e.countryCode + '-' + e.number;
    this.isPhoneValid = e.validNumber;
    if (this.isPhoneValid && checkPrevSetMobile !== e.number) {
      this.checkMobileVerified();
    }
    // this.isPhoneValid = e.validNumber
    // //console.log(this.companyProfileForm)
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
    } else return false;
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
    //console.log("currentSelectedLocation", data);
    this.locationFormGroup
      .get('countryID')
      ?.setValue(this.loginData?.countryID);
    this.locationFormGroup.get('stateID')?.setValue(null);
    this.locationFormGroup.get('cityID')?.setValue(null);
    this.locationFormGroup.get('zipCode')?.setValue(null);
    let result = await lastValueFrom(
      this.companyService.getPlaceDetailLocal(
        this.currentSelectedLocation.place_id
      )
    );
    this.showSuggestionDropdown = false;
    this.currentSelectedLocation = result?.result;
    this.locationFormGroup.get('streetAddress')?.setValue(result?.result?.name);
    //console.log("place details data ", result);

    let temp = result?.result;

    console.log('selected place details', temp);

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

    // if (selectedCountry[0].countryID != this.loginData?.countryID) {

    //   let originalCountry = this.masterData?.countries
    //   originalCountry = countryListTemp.filter((daat: any) => {
    //     return daat.countryID == this.loginData?.countryID
    //   })
    //   this.locationFormGroup.get('countryID')?.setValue(this.loginData?.countryID)
    //   this.locationFormGroup.get('stateID')?.setValue(null)
    //   this.locationFormGroup.get('cityID')?.setValue(null)
    //   this.locationFormGroup.get('zipCode')?.setValue(null)

    //   if (originalCountry) {
    //     this.toastService.add({
    //       severity: 'error',
    //       summary: 'Location',
    //       detail: `Please select address inside ${originalCountry[0].countryName}`,
    //       life: 3000
    //     });
    //     return
    //   }

    // }

    let stateListTemp: any = this.masterData?.states?.filter((dat: any) => {
      return dat?.countryID == selectedCountry[0]?.countryID;
    });

    let selectedState: any;
    temp.address_components.forEach((e: any) => {
      if (e?.types && e?.types?.includes('administrative_area_level_1')) {
        selectedState = stateListTemp.filter((daat: any) => {
          return daat.stateName.toLowerCase() == e?.long_name.toLowerCase();
        });
        console.log('selectd selectedState', selectedState);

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

    // console.log({cityList});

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
        console.log('Selected city:', selectedCity);
        if (selectedCity.length > 0) {
          this.locationFormGroup
            .get('cityID')
            ?.setValue(selectedCity[0].cityID);
          break; // Exit the loop once the condition is met
        }
      }
    }

    temp.address_components.forEach((e: any) => {
      if (e?.types && e?.types?.includes('postal_code')) {
        this.locationFormGroup.get('zipCode')?.setValue(e?.long_name);
      }
    });

    console.log('form value', this.locationFormGroup.value);
  }

  async serachLocations(data: any) {
    console.log('location data', data);
    if (!data) return;
    let result = await lastValueFrom(
      this.companyService.searchLocationsLocal(
        data.replace(/,/g, '%2c').replace(/ /g, '%20')
      )
    );
    console.log('location search result', result);
    this.showSuggestionDropdown = true;
    this.locationSuggestionList = result.predictions;
  }

  obs: Subscription = new Subscription();

  locationSuggestionList: any = [];
  showSuggestionDropdown = false;

  hideDropdown() {
    setTimeout(() => {
      this.showSuggestionDropdown = false;
    }, 200);
  }

  async validateLocal(data: any) {
    let result = await lastValueFrom(
      this.companyService.validateAddressLocal(
        data.replace(/,/g, '%2c').replace(/ /g, '%20')
      )
    );
    console.log(result);
  }
}
