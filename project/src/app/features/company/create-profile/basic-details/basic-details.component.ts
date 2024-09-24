import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Inject,
  OnDestroy,
  OnInit,
  Output,
  PLATFORM_ID,
  TemplateRef,
  ViewChild,
} from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { select, Store } from '@ngrx/store';
import { MessageService } from 'primeng/api';
import {
  Subscription,
  debounceTime,
  filter,
  lastValueFrom,
  map,
  switchMap,
  take,
  takeWhile,
  tap,
} from 'rxjs';
import { setCurrentCompanyAction } from '../../../../core/store/company/company.actions';
import { IAppState } from '../../../../core/store/core.state';
import { selectMasterData } from '../../../../core/store/master-data/master-data.selectors';
import {
  ICity,
  ICountry,
  IMasterData,
  IState,
} from '../../../../shared/models/master-data.model';
import {
  ICompanyProfileCreateRequest,
  ICompanyProfileFormGroup,
} from '../../models/company.model';
import { CompanyService } from '../../services/company.service';
import {
  ILocation,
  ISocialMedia,
} from '../../../../shared/models/shared.models';
import { ICompanyBenefit } from '../../job-post/models/job-post.model';
import { addCompanyBenefits } from '../../../../core/store/company/company.actions';
import { ICurrentUser } from '../../../../core/interfaces/current-user';
import {
  getDefaultCompany,
  ICompany,
} from '../../../../core/interfaces/company';
import { SocialMediaValidators } from '../../../../shared/validators/social-media-url.validators';
import { CommonService } from '../../../../shared/services/common.service';
import { updateUserData } from '../../../../core/store/core.actions';
import { selectLoggedInUser } from '../../../../core/store/core.selectors';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { environment } from '../../../../../environments/environment';
import {
  getDefaultMasterData,
  IMasterDataState,
} from '../../../../core/store/master-data/master-data.state';
import { ConfigurationOptions, ContentOptionsEnum } from 'intl-input-phone';
import { UserService } from '../../../../shared/services/user.service';
import { CountryService } from '../../services/country.service';
import { OtpVerificationService } from '../../../../shared/components/otp-verification/otp-verification.service';
@Component({
  selector: 'hb-basic-details',
  templateUrl: './basic-details.component.html',
  styleUrls: ['./basic-details.component.scss'],
})
export class CompanyBasicDetailsComponent implements OnInit, OnDestroy {
  @HostListener('click', ['$event'])
  onClick(event: any) {
    const clickedElement = event.target;
    if (clickedElement.classList.contains('phoneNumberInput')) {
      this.setPhoneValidation();
    }
  }

  @Output() onStepSelection: EventEmitter<number> = new EventEmitter<number>();
  isEditing: boolean = false;
  selectedDataIndexWhileEditing: number = 0;
  companyProfileForm!: FormGroup<ICompanyProfileFormGroup>;
  masterData: IMasterData | IMasterDataState | null = getDefaultMasterData();
  isEditMode = false;
  companyId?: number = 0;
  currentCompany: ICompany | null = getDefaultCompany();
  countryId: number = 0;
  states?: IState[] = [];
  cities?: ICity[] = [];
  isdCodes?: ICountry[] = [];
  companyLocations: ILocation[] = [];
  loginData: any;
  selectedSocialMedias: {
    socialMediaID: number | null;
    socialMediaLink: string | null;
    icon: string | null;
  }[] = [];

  phoneNumber: FormGroup = new FormGroup({});
  phoneNoBinding: string = '';
  // customCountryList1 : CustomCountryModel[] = [];
  mediaIconMappings: { [key: number]: string } = {
    1: 'pi-linkedin',
    2: 'pi-facebook',
    3: 'pi-instagram',
    4: 'pi-twitter',
    5: 'pi-github',
  };
  selectedMediaId: number = 1;
  socialMediaData: Array<{
    socialMediaID: number | null;
    socialMediaName: string | null;
  }> = [];
  filter: boolean = false;
  editable: boolean = false;
  companyBenefits: {
    benefitID: number | null;
    title: string | null;
    description: string | null;
  }[] = [];
  isAlive = true;
  locationDisplay: boolean = false;
  benefitsmodal: boolean = false;
  socialMediaModel: boolean = false;
  images = {
    nodata: `${environment.imageSrc}/nodata.png`,
    dummy: './../../../../../assets/images/dummy-user.png',
  };
  isPhoneValid = false;

  socialMediaErrorMessages: { [key: string]: string } = {
    invalidFacebookUrl: 'Invalid Facebook URL.',
    invalidGithubUrl: 'Invalid Github URL.',
    invalidLinkedinUrl: 'Invalid LinkedIn URL.',
    invalidInstagramUrlValidator: 'Invalid Instagram URL.',
    invalidTwitterUrlValidator: 'Invalid Twitter URL.',
  };

  isVerified: string = '';
  otpPopup: boolean = false;
  companyImageSrc = environment.companyLogoSrc;

  companyLogoUrl: string = '';

  @ViewChild('phoneNoSelector') phoneNoSelector!: TemplateRef<unknown>;
  @ViewChild('companyLogoArea') companyLogoArea!: TemplateRef<unknown>;
  locationFormGroup = new FormGroup({
    countryID: new FormControl(0, [Validators.required]),
    stateID: new FormControl(null, [Validators.required]),
    cityID: new FormControl(0, [Validators.required]),
    streetAddress: new FormControl('', [Validators.required]),
    zipCode: new FormControl('', [
      Validators.required,
      Validators.minLength(5),
      Validators.maxLength(10),
    ]),
  });

  companyBenefitFormGroup = new FormGroup({
    title: new FormControl('', [Validators.required]),
    description: new FormControl('', [Validators.required]),
    benefitID: new FormControl(0),
  });

  socialMediaFormGroup = new FormGroup({
    socialMediaID: new FormControl(null, [Validators.required]),
    socialMediaLink: new FormControl(null, [Validators.required]),
    icon: new FormControl(''),
  });

  vatEnabled: boolean = false;

  configOption: ConfigurationOptions = new ConfigurationOptions();
  NumberModel: string = '';
  IsRequired: boolean = false;
  IsPhoneHit: boolean = false;
  selectedCountry: any;
  obs: Subscription = new Subscription();
  isCanada = false;

  constructor(
    private companyService: CompanyService,
    private toastService: MessageService,
    private store: Store<IAppState>,
    private router: Router,
    private userService: UserService,
    private loadingService: LoadingSpinnerService,
    private otpVerificationService: OtpVerificationService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    // if (isPlatformBrowser(this.platformId)) {
    // let loginData: any = localStorage.getItem('loginData')
    // this.loginData = JSON.parse(loginData)
    //   if (+loginData?.companyID > 0) {
    //     this.router.navigate(['/company/dashboard']);

    // }
    this.configOption.SelectorClass = 'InputValidation2';
    this.configOption.OptionTextTypes.push(ContentOptionsEnum.Flag);
    this.configOption.OptionTextTypes.push(ContentOptionsEnum.CountryPhoneCode);
    this.configOption.IsShowAllOtherCountry = false;
    // }
  }
  ngOnInit() {
    this.loginData = this.userService.getLoginData();
    this.getSocialMediaDatas();
    this.store
      .pipe(
        select(selectMasterData),
        filter((data) => !!data),
        take(1),
        switchMap((masterData) => {
          this.masterData = masterData;
          // //console.log('master data', this.masterData);

          return this.companyService.createCompanyForm();
        }),
        map(({ companyFormGroup, currentCompany }) => {
          // if (isPlatformBrowser(this.platformId)) {
          //   let loginData: any = localStorage.getItem('loginData')
          //   loginData = JSON.parse(loginData)
          //   let phoneTemp = loginData?.companyProfile?.phone
          //   if (phoneTemp) {
          //     const [countrycode, restdata] = phoneTemp.split('-')
          //     this.NumberModel = countrycode
          //   }
          // }

          // this.phoneNumber.get('phone')?.setValue({})

          //mapping phone number and country code function starts
          let phonenumber = currentCompany?.phone;
          this.companyProfileForm = companyFormGroup;

          this.currentCompany = currentCompany;
          this.companyImageSrc =
            environment.companyLogoSrc +
            this.companyProfileForm.controls.additionalDetails.controls
              .companyLogo.value;
          this.companyBenefits =
            currentCompany?.benefits?.map((m) => {
              return {
                title: m.benefitName,
                description: m.description,
                benefitID: m.benefitID,
              };
            }) ?? [];
          this.countryId = this.currentCompany?.countryID ?? 0;
          this.locationFormGroup.patchValue({ countryID: this.countryId });

          this.isdCodes =
            this.masterData?.countries?.filter((c) => c.isActive)?.sort() ?? [];
          this.isdCodes.sort((a, b) => (a.isdCode ?? 0) - (b.isdCode ?? 0));
          // this.isdCodes.map((country)=>{
          //   this.customCountryList1.push({ISOCode : country.countryShortCode,CountryPhoneCode:`+${country.isdCode}`});
          // })
          // //console.log(this.isdCodes,"isd  codes ")
          // this.countryId === 101 ? this.vatEnabled = true : this.vatEnabled = false;
          this.vatEnabled = this.countryId === 101;
          //console.log('VAT enabled for this country:', this.vatEnabled);

          this.disableBasicInfo();
          this.setStates(this.countryId);
          this.locationFormGroup.patchValue({
            countryID: this.countryId,
          });

          // this.masterData?.countries?.forEach((e: any) => {
          //   if (e.countryID == this.loginData?.countryID) {
          //     this.selectedCountry = e.isdCode
          //     this.companyProfileForm?.controls?.additionalDetails?.get('phoneISDCode')?.setValue(e.isdCode);
          //     if (e.countryName == "Canada") {
          //       this.isCanada = true
          //     }
          //   }
          // })

          //console.log("isCanada", this.isCanada);

          this.setValidators();
        })
      )
      .pipe(
        switchMap(() => {
          return this.store.pipe(select(selectLoggedInUser)).pipe(
            tap((user) => {
              if (!!this.loginData?.mobile) {
                const codenmobile = this.loginData?.mobile?.split('-');
                const mblno = codenmobile[1];
                const isdcode = this.loginData?.mobile?.startsWith('+')
                  ? codenmobile[0].slice(1)
                  : codenmobile[0];
                this.companyProfileForm?.controls?.additionalDetails.patchValue(
                  { phoneNumber: mblno, phoneISDCode: isdcode }
                );
                this.selectedCountry = isdcode;
                this.checkMobileVerified();
              } else {
                this.masterData?.countries?.forEach((e: any) => {
                  if (e.countryID == user?.countryID) {
                    this.selectedCountry = e.isdCode;
                    this.companyProfileForm?.controls?.additionalDetails.patchValue(
                      { phoneISDCode: this.selectedCountry }
                    );
                    this.companyProfileForm?.controls?.additionalDetails
                      ?.get('phoneISDCode')
                      ?.setValue(e.isdCode);
                    if (e.countryName == 'Canada') {
                      this.isCanada = true;
                    }
                  }
                });
                //     this.companyProfileForm.controls.additionalDetails.controls.phoneISDCode.setValue(user?.mobile ?? '');
                // this.companyProfileForm.controls.additionalDetails.controls.phoneNumber.setValue(
                //   user?.phone ?? ''
                // );
              }

              //console.log('-------------------here inside oninit pipe');
            })
          );
        })
      )
      .subscribe();

    this.obs = this.locationFormGroup.controls['streetAddress'].valueChanges
      .pipe(debounceTime(500))
      .subscribe((data: any) => {
        //console.log("searched data", data);
        //console.log("existed selected data name", this.currentSelectedLocation?.name);

        if (this.isEditing && this.idEditLoadedFirst) {
          this.idEditLoadedFirst = false;
          return;
        }

        if (this.currentSelectedLocation?.name === data) {
          this.showSuggestionDropdown = false;
          return;
        }
        let temp = data;
        this.serachLocations(temp);
      });
  }

  idEditLoadedFirst = true;

  locationSuggestionList: any = [];
  showSuggestionDropdown = false;
  async serachLocations(data: any) {
    //console.log("location data", data);
    let result = await lastValueFrom(
      this.companyService.searchLocationsLocal(
        data.replace(/,/g, '%2c').replace(/ /g, '%20')
      )
    );
    //console.log("location search result", result);
    this.showSuggestionDropdown = true;
    this.locationSuggestionList = result.predictions;
  }

  currentSelectedLocation: any;

  async getPlaceDetails(data: any) {
    this.currentSelectedLocation = data;
    //console.log("currentSelectedLocation", data);
    this.locationFormGroup.get('countryID')?.setValue(null);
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

    let countryListTemp: any = this.masterData?.countries;
    let selectedCountry: any;
    temp.address_components.forEach((e: any) => {
      if (e?.types && e?.types?.includes('country')) {
        selectedCountry = countryListTemp.filter((daat: any) => {
          return daat.countryName.toLowerCase() == e?.long_name.toLowerCase();
        });
        //console.log("selectd country", selectedCountry);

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
        //console.log("selectd selectedState", selectedState);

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
        //console.log("Selected city:", selectedCity);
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
  }

  onVerifyClick() {
    if (
      this.companyProfileForm?.controls?.additionalDetails?.get('phoneNumber')
    ) {
      this.loadingService.showLoading();
      this.otpVerificationService
        .sendotp(
          `+${
            this.companyProfileForm.controls.additionalDetails.get(
              'phoneISDCode'
            )?.value
          }-${
            this.companyProfileForm.controls.additionalDetails.get(
              'phoneNumber'
            )?.value
          }`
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

  checkMobileVerified() {
    if (
      this.companyProfileForm?.controls?.additionalDetails?.get('phoneNumber')
        ?.value &&
      (
        this.companyProfileForm?.controls?.additionalDetails?.get('phoneNumber')
          ?.value || ''
      ).length > 3
    ) {
      // this.loadingService.showLoading();
      const phoneno = `+${this.selectedCountry}-${
        this.companyProfileForm.controls.additionalDetails.get('phoneNumber')
          ?.value
      }`;
      const phoneNumber = encodeURIComponent(phoneno);
      this.otpVerificationService.ismobileverified(phoneNumber).subscribe(
        (res) => {
          if (res.data) {
            this.isVerified = 'verified';
            let loginData: any = this.userService.getLoginData();
            this.isVerified = 'verified';
            loginData.mobile = phoneno;
            // this.loginData["mobile"] = phoneno;

            localStorage.setItem('loginData', JSON.stringify(loginData));
            // this.loginData["mobile"] = phoneno;
            // localStorage.setItem("loginData",JSON.stringify(this.loginData));
          } else {
            this.isVerified = 'notverified';
            // this.toastService.add({
            //   summary: 'Mobile Verification',
            //   severity: 'warn',
            //   detail: 'Please verify your mobile.',
            // });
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
    // this.isVerified = 'verified';
    // this.interviewerservice.isPhoneVerified.next('notverified');
  }

  async validateLocal(data: any) {
    let result = await lastValueFrom(
      this.companyService.validateAddressLocal(
        data.replace(/,/g, '%2c').replace(/ /g, '%20')
      )
    );
    //console.log(result);
  }

  hideDropdown() {
    setTimeout(() => {
      this.showSuggestionDropdown = false;
    }, 200);
  }

  setPhoneValidation() {
    this.companyProfileForm?.controls?.additionalDetails
      ?.get('phoneNumber')
      ?.markAsTouched();
  }

  updateValue(e: any) {
    //console.log(e);
    const checkPrevSetMobile =
      this.companyProfileForm?.controls?.additionalDetails?.get(
        'phoneNumber'
      )?.value;
    if (!e.validNumber) this.isVerified = '';
    this.companyProfileForm?.controls?.additionalDetails
      ?.get('phoneNumber')
      ?.setValue(e.number);
    this.companyProfileForm?.controls?.additionalDetails
      ?.get('phoneISDCode')
      ?.setValue(e.countryCode.substring(1));
    // if(!!!e.number)
    // debugger;
    this.selectedCountry = e.countryCode.substring(1);
    this.isPhoneValid = e.validNumber;
    if (this.isPhoneValid && checkPrevSetMobile !== e.number) {
      //uncomment
      // this.checkMobileVerified();
    }

    console.log(this.companyProfileForm);
  }

  requiredFlagChange(isRequired: boolean) {
    this.IsPhoneHit = true;
    this.IsRequired = isRequired;
  }

  public onNumberChange(event: any) {
    let phoneno = event.Number;
    this.IsPhoneHit = false;
    if (phoneno.includes(')')) {
      phoneno = phoneno.split(')')[1];
      phoneno = phoneno.replace(/\D/g, '');
    } else phoneno = phoneno.replace(/^\+\d+\s*|\s*/g, '');
    this.companyProfileForm.controls.additionalDetails.patchValue({
      phoneISDCode: event.CountryModel.CountryPhoneCode.replace(/\s/g, ''),
      phoneNumber: phoneno,
    });

    //console.log(this.companyProfileForm.value, 'number change');
  }

  public getSocialMediaDatas(): void {
    this.socialMediaData = [
      {
        socialMediaID: 1,
        socialMediaName: 'Linked In',
      },
      {
        socialMediaID: 2,
        socialMediaName: 'Facebook',
      },
      {
        socialMediaID: 3,
        socialMediaName: 'Instagram',
      },
      {
        socialMediaID: 4,
        socialMediaName: 'Twitter',
      },
      {
        socialMediaID: 5,
        socialMediaName: 'Github',
      },
    ];
  }

  public onSelect(event: any): void {
    //console.log(event, 'event selected onSelect');
  }

  setStates(countryId: number | null): void {
    // //console.log(this.masterData?.countries,"pkpkpkpkpk");
    // this.masterData?.countries?.filter(c => //console.log(c.countryName))?.sort() ?? [];
    this.states = this.masterData?.states
      ?.filter((s) => s.countryID === countryId)
      .sort((a, b) => a.stateName.localeCompare(b.stateName));
    if (this.states?.length)
      this.setCities(this.currentCompany?.stateID ?? this.states[0].stateID);

    this.locationFormGroup.get('zipCode')?.setValue(null);
    // this.locationFormGroup.get('streetAddress')?.setValue(null);
    this.locationFormGroup.get('cityID')?.setValue(null);
    // this.companyProfileForm.controls.additionalDetails.
  }

  setCities(stateId: number): void {
    this.cities = this.masterData?.cities
      ?.filter((s) => s.stateID === stateId)
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName));
  }

  disableBasicInfo(): void {
    const basicDetailsFormGroup = this.companyProfileForm.controls.basicDetails;
    Object.keys(basicDetailsFormGroup.controls).forEach((controlName) => {
      const control = basicDetailsFormGroup.get(controlName) as FormControl;
      // control.setValidators(Validators.required);
    });
    basicDetailsFormGroup.get('email')?.disable();
    this.companyProfileForm.controls.additionalDetails
      .get('colorTheme')
      ?.disable();
    //console.log(this.companyProfileForm.controls);
  }

  setValidators(): void {
    // const requiredFields = [
    //   'phoneNumber',
    //   // 'mobileNumber',
    //   'industryId',
    //   'webSiteUrl',
    //   'aboutCompany'
    // ];
    const additionalDetailsFormGroup =
      this.companyProfileForm.controls.additionalDetails;
    // requiredFields.forEach(field => {
    //   additionalDetailsFormGroup.get(field)?.setValidators();
    // });
    // // companyBenefitFormGroup
    // additionalDetailsFormGroup.get('webSiteUrl')?.setValidators([, Validators.maxLength(50),Validators.minLength(3),Validators.pattern('(https?://)?([\\da-z.-]+)\\.([a-z.]{2,6})[/\\w .-]*/?')])
    // additionalDetailsFormGroup.get('aboutCompany')?.setValidators([,Validators.minLength(20)])
    const currentCountryIsd =
      this.isdCodes?.find((i) => i.countryID === this.countryId)?.isdCode ?? 1;
    // additionalDetailsFormGroup.get('phoneISDCode')?.setValue(currentCountryIsd);
    // additionalDetailsFormGroup.get('mobileISDCode')?.setValue(currentCountryIsd);

    // additionalDetailsFormGroup.get('phoneISDCode')?.disable();
    // additionalDetailsFormGroup.get('mobileISDCode')?.disable();
    // additionalDetailsFormGroup.get('colorTheme')?.disable();
  }

  onSave() {
    //uncomment
    // if (this.isVerified !== 'verified') {
    //   this.toastService.add({
    //     severity: 'error',
    //     summary: 'Verification',
    //     detail: 'Please verify your Mobile number before proceeding further.',
    //     life: 3000,
    //   });
    //   return;
    // }
    this.companyProfileForm.markAllAsTouched();

    //uncomment
    // if (this.companyProfileForm.invalid || !this.isPhoneValid) return;

    if (this.companyProfileForm.invalid) return;
    if (this.companyProfileForm.valid) {
      // Show the loading spinner
      this.loadingService.showLoading();
      //console.log('companyBenefits : ', this.companyBenefits);
      const benefits = this.companyBenefits.map((f) => {
        return {
          benefitID: f.benefitID ?? 0,
          benefitName: f.title,
          companyID: this.companyService.currentCompany?.companyID ?? 0,
          description: f.description,
          createdBy: null,
          createdDate: null,
          isActive: true,
          isDeleted: false,
          modifiedBy: null,
          modifiedDate: null,
        } as ICompanyBenefit;
      });
      const socialmedias = this.selectedSocialMedias.map((f) => {
        return {
          companySocialMediaLinksID: 0,
          companyID: this.companyService.currentCompany?.companyID ?? 0,
          socialMediaID: f.socialMediaID,
          socialMediaLink: f.socialMediaLink,
          createdBy: null,
          createdDate: null,
          modifiedBy: null,
          modifiedDate: null,
          isActive: true,
          isDeleted: false,
        } as ISocialMedia;
      });
      const updatedCompany = this.companyService.createProfilePayload(
        this.companyProfileForm,
        this.companyLocations,
        benefits,
        socialmedias
      );
      //console.log('Updated company: ', updatedCompany);
      if (updatedCompany.companyProfile?.companyID === 0) {
        this.companyService.createCompanyprofile(updatedCompany).subscribe({
          next: (response) => {
            this.loadingService.hideLoading();
            if (response?.data) {
              let temp: any = localStorage.getItem('loginData');
              if (temp) temp = JSON.parse(temp);
              let formObject = { ...temp };
              formObject.companyCode = response?.data.companyCode;
              formObject.companyID = response.data.companyID;
              localStorage.setItem('loginData', JSON.stringify(formObject));
              this.loginData = formObject;

              this.toastService.add({
                summary: 'Create Profile',
                severity: 'success',
                detail: response.message,
              });

              // const userData = this.companyProfileForm?.controls?.basicDetails.value
              // const compData:any = {
              //   companyID: response.data.companyID,
              //   companyName: updatedCompany.companyProfile.companyName,
              //   countryID: userData.countryID,
              //   email: userData.email,
              //   firstName: userData.firstName,
              //   lastName: userData.lastName,
              //   userID: updatedCompany.companyProfile.userID,
              //   companyCode: response.data.companyCode
              // }
              // this.userService.storeCompanyProfile(compData);
              // this.userService.storeCompanyUserProfile(compData);

              const compData = {
                ...updatedCompany,
                companyBenefits: this.companyBenefits.map((f) => {
                  const benefitID =
                    f.benefitID === 0 || f.benefitID === null
                      ? response.data.companyBenefits.find(
                          (s: ICompanyBenefit) => s.benefitName === f.title
                        )?.benefitID
                      : f.benefitID;
                  return {
                    benefitID,
                    benefitName: f.title,
                    companyID:
                      this.companyService.currentCompany?.companyID ?? 0,
                    description: f.description,
                    createdBy:
                      this.companyService.currentUser?.userID?.toString() ??
                      'NA',
                    createdDate: new Date(),
                    isActive: true,
                    isDeleted: false,
                  } as ICompanyBenefit;
                }),
              };
              this.setCurrentCompany(compData);
              this.router.navigate(['/company/paymentPlan']);
            }
            this.loadingService.hideLoading();
          },
          error: (error) => {
            this.loadingService.hideLoading();
            this.toastService.add({
              summary: 'Create Profile',
              severity: 'error',
              detail: `Error ${this.userService.getErrorMassage()}`,
            });
          },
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
            this.loadingService.hideLoading();
            if (response?.data) {
              this.toastService.add({
                summary: 'Update Profile',
                severity: 'success',
                detail: response.message,
              });
              const compData = {
                ...updatedCompany,
                companyBenefits: this.companyBenefits.map((f) => {
                  const benefitID =
                    f.benefitID === 0 || f.benefitID === null
                      ? response.companyBenefits.find(
                          (s: ICompanyBenefit) => s.benefitName === f.title
                        )?.benefitID
                      : f.benefitID;
                  return {
                    benefitID,
                    benefitName: f.title,
                    companyID:
                      this.companyService.currentCompany?.companyID ?? 0,
                    description: f.description,
                    createdBy:
                      this.companyService.currentUser?.userID?.toString() ??
                      'NA',
                    createdDate: new Date(),
                    isActive: true,
                    isDeleted: false,
                  } as ICompanyBenefit;
                }),
              };
              this.onStepSelection.emit(1);
              this.setCurrentCompany(compData);
            }
          },
          error: (error) => {
            this.loadingService.hideLoading();
            this.toastService.add({
              summary: 'Update Profile',
              severity: 'error',
              detail: `Error ${this.userService.getErrorMassage()}`,
            });
          },
        });
      }
    }
  }

  onChange(event: any) {
    const mediaIcon = this.mediaIconMappings[event.value];
    this.socialMediaFormGroup.patchValue({
      icon: mediaIcon,
      socialMediaID: event.value,
    });

    // Reset and enable the socialMediaLink control
    const socialMediaLinkControl =
      this.socialMediaFormGroup.get('socialMediaLink');
    socialMediaLinkControl?.reset();
    socialMediaLinkControl?.enable();

    // Clear existing validators before applying new ones
    socialMediaLinkControl?.clearValidators();

    // Apply new validators
    socialMediaLinkControl?.setValidators([
      SocialMediaValidators.mediaValidator(event?.value),
    ]);

    // Update value and validity
    socialMediaLinkControl?.updateValueAndValidity();
  }

  getSocialMediaErrorMessage(errorType: string) {
    return this.socialMediaErrorMessages[errorType] || '';
  }

  setCurrentCompany(updatedCompany: ICompanyProfileCreateRequest): void {
    const company = {
      ...updatedCompany.companyProfile,
      companyLocations: updatedCompany.companyLocations,
      userID: updatedCompany.userID,
      industryRoleID: 0,
    };
    //console.log('Set updated company profile info:', updatedCompany);
    this.store.dispatch(setCurrentCompanyAction({ company }));
    this.store.dispatch(
      addCompanyBenefits({ benefits: updatedCompany.companyBenefits })
    );
  }

  updateUserData() {
    this.store
      .pipe(select(selectLoggedInUser), take(1))
      .pipe(
        switchMap((data) => {
          const user = {
            ...data,
            // mobile: this.companyProfileForm.controls.additionalDetails.controls.mobileNumber.value,
            phone:
              this.companyProfileForm.controls.additionalDetails.controls
                .phoneNumber.value,
          } as ICurrentUser;
          return this.companyService.updateCompanyUser(user).pipe(
            map((response) => {
              if (response.statusCode === 200) {
                this.store.dispatch(updateUserData({ updateduser: user }));
                this.toastService.add({
                  summary: 'Update User',
                  severity: 'success',
                  detail: response.message,
                });
              } else {
                this.toastService.add({
                  summary: 'Update User',
                  severity: 'error',
                  detail: response.message,
                });
              }
            })
          );
        })
      )
      .subscribe();
  }

  ngOnDestroy(): void {
    this.isAlive = false;
  }
  addlocationmodal() {
    this.locationDisplay = true;
    this.filter = true;
    this.editable = true;
  }

  uploadLogoFile(event: any) {
    const mime = event.target?.files[0]?.type;
    const imageSize = event.target?.files[0]?.size;
    if (imageSize > 2 * 1024 * 1024) {
      this.toastService.add({
        summary: 'Upload Logo',
        severity: 'error',
        detail: 'Image size should be less than 2MB',
      });
    } else if (
      !['image/jpeg', 'image/png', 'image/jpg', 'image/webp'].includes(mime)
    ) {
      this.toastService.add({
        summary: 'ImageUpload',
        severity: 'error',
        detail: 'The file format is not supported',
      });
    } else {
      let reader = new FileReader();
      reader.readAsDataURL(event.target.files[0]); // read file as data url
      reader.onload = (e) => {
        this.companyLogoUrl = e.target?.result as string;
        this.companyProfileForm.controls.additionalDetails.patchValue({
          companyLogo: this.companyLogoUrl.split(',')[1],
          companyLogoFileType: mime.split('/')[1],
        });
        this.toastService.add({
          summary: 'Upload Logo',
          severity: 'success',
          detail: 'Image uploaded successfully.',
        });
      };
    }
  }
  validLocation: any;
  async closeModal() {
    if (this.isLocationValid()) return;
    let result: any = null;
    // result = await this.validateAddress()
    // //console.log(result);

    // if (!result) {
    //   this.validLocation = "false"
    //   this.toastService.add({
    //     summary: 'Error',
    //     severity: 'error',
    //     detail: 'Invalid Zip code',
    //   });
    //   this.locationSuggestionList = []
    //   this.showSuggestionDropdown = false
    //   this.currentSelectedLocation = null
    //   return
    // }
    // else {
    this.validLocation = 'true';
    this.addLocation();
    this.locationDisplay = false;
    // }
  }

  public async addLocation(isFromAddMore = false) {
    if (this.isLocationValid()) return;
    let result: any = true;
    const data = {
      ...this.locationFormGroup.getRawValue(),
      ...{
        companyLocationID: 0,
        companyID: 0,
        isPrimary: !!this.companyLocations.length ? false : true,
      },
    };

    const index = this.companyLocations.findIndex(
      (e) =>
        e.countryID == data.countryID &&
        e.stateID == data.stateID &&
        e.cityID == data.cityID &&
        e.streetAddress == data.streetAddress &&
        e.zipCode == data.zipCode &&
        e.companyLocationID == data.companyLocationID &&
        e.companyID == data.companyID
    );

    if (this.checkExistingData(data)) {
      if (this.isEditing) {
        if (
          !(
            this.companyLocations[index]?.countryID ==
              this.companyLocations[this.selectedDataIndexWhileEditing]
                ?.countryID &&
            this.companyLocations[index]?.stateID ==
              this.companyLocations[this.selectedDataIndexWhileEditing]
                ?.stateID &&
            this.companyLocations[index]?.cityID ==
              this.companyLocations[this.selectedDataIndexWhileEditing]
                ?.cityID &&
            this.companyLocations[index]?.streetAddress ==
              this.companyLocations[this.selectedDataIndexWhileEditing]
                ?.streetAddress &&
            this.companyLocations[index]?.zipCode ==
              this.companyLocations[this.selectedDataIndexWhileEditing]
                ?.zipCode &&
            this.companyLocations[index]?.companyLocationID ==
              this.companyLocations[this.selectedDataIndexWhileEditing]
                ?.companyLocationID &&
            this.companyLocations[index]?.companyID ==
              this.companyLocations[this.selectedDataIndexWhileEditing]
                ?.companyID
          )
        ) {
          this.toastService.add({
            summary: 'Location',
            severity: 'error',
            detail: 'Location already exists.',
          });
          this.locationSuggestionList = [];
          this.showSuggestionDropdown = false;
          this.currentSelectedLocation = null;
          return;
        }
      } else {
        this.toastService.add({
          summary: 'Location',
          severity: 'error',
          detail: 'Location already exists.',
        });
        this.locationSuggestionList = [];
        this.showSuggestionDropdown = false;
        this.currentSelectedLocation = null;
        return;
      }
    }

    this.validLocation = 'true';

    if (!this.isEditing) {
      this.companyLocations.push(data);
      if (!isFromAddMore) {
        this.toastService.add({
          summary: 'Location',
          severity: 'success',
          detail: 'Location has been added successfully.',
        });
      } else {
        this.toastService.add({
          summary: 'Location',
          severity: 'success',
          detail: 'Location has been added successfully.',
        });
      }
    } else {
      this.companyLocations[this.selectedDataIndexWhileEditing] = data;
      this.toastService.add({
        summary: 'Location',
        severity: 'success',
        detail: 'Location has been edited successfully.',
      });
    }
    this.locationFormGroup.reset();

    this.locationSuggestionList = [];
    this.showSuggestionDropdown = false;
    this.currentSelectedLocation = null;
    this.locationFormGroup.patchValue({ countryID: this.countryId });
    // }
  }

  checkExistingData(data: any) {
    for (const e of this.companyLocations) {
      if (
        e.countryID == data.countryID &&
        e.stateID == data.stateID &&
        e.cityID == data.cityID &&
        e.streetAddress == data.streetAddress &&
        e.zipCode == data.zipCode &&
        e.companyLocationID == data.companyLocationID &&
        e.companyID == data.companyID
      ) {
        return true;
      }
    }
    return false;
  }

  addCompanyBenefit(isFromAddMore = false) {
    if (this.isBenefitValid()) return;
    const data = this.companyBenefitFormGroup.getRawValue();

    const index = this.companyBenefits.findIndex(
      (obj) => obj.title === data.title
    );

    if (index > -1) {
      if (this.isEditing) {
        if (
          this.companyBenefits[index]?.title !=
          this.companyBenefits[this.selectedDataIndexWhileEditing]?.title
        ) {
          this.toastService.add({
            summary: 'Benefit',
            severity: 'error',
            detail: 'Benefit already exists.',
          });
          return;
        }
      } else {
        this.toastService.add({
          summary: 'Benefit',
          severity: 'error',
          detail: 'Benefit already exists.',
        });
        return;
      }
    }

    if (!this.isEditing) {
      this.companyBenefits.push(data);
      if (isFromAddMore) {
        this.toastService.add({
          summary: 'Benefit',
          severity: 'success',
          detail: 'Benefit has been added successfully.',
        });
      } else {
        this.toastService.add({
          summary: 'Benefit',
          severity: 'success',
          detail: 'Benefit has been added successfully.',
        });
      }
    } else {
      this.companyBenefits[this.selectedDataIndexWhileEditing] = data;
      this.toastService.add({
        summary: 'Benefit',
        severity: 'success',
        detail: 'Benefit has been edited successfully.',
      });
    }
    this.companyBenefitFormGroup.reset();
    if (!isFromAddMore) {
      this.benefitsmodal = false;
    }
  }

  public addSocialMedia(isFromAddMore = false) {
    this.socialMediaFormGroup.markAllAsTouched();
    if (
      this.socialMediaFormGroup.invalid ||
      !this.socialMediaFormGroup.controls.socialMediaID.value
    )
      return;
    // let data = this.socialMediaFormGroup.value
    // const index = this.selectedSocialMedias.findIndex(obj => obj.socialMediaID === data.socialMediaID && obj.socialMediaLink === data.socialMediaLink);
    // if (index > -1) {
    //   this.toastService.add({
    //     summary: 'Social media',
    //     severity: 'error',
    //     detail: 'Social media already exists.',
    //   });
    //   return
    // }

    const data = this.socialMediaFormGroup.value;

    const index = this.selectedSocialMedias.findIndex(
      (obj) =>
        obj.socialMediaID === data.socialMediaID &&
        obj.socialMediaLink === data.socialMediaLink
    );

    if (index > -1) {
      if (this.isEditing) {
        if (
          !(
            this.selectedSocialMedias[index]?.socialMediaID ==
              this.selectedSocialMedias[this.selectedDataIndexWhileEditing]
                ?.socialMediaID &&
            this.selectedSocialMedias[index]?.socialMediaLink ==
              this.selectedSocialMedias[this.selectedDataIndexWhileEditing]
                ?.socialMediaLink
          )
        ) {
          this.toastService.add({
            summary: 'Social media',
            severity: 'error',
            detail: 'Social media already exists.',
          });
          return;
        }
      } else {
        this.toastService.add({
          summary: 'Social media',
          severity: 'error',
          detail: 'Social media already exists.',
        });
        return;
      }
    }

    if (!this.isEditing) {
      this.selectedSocialMedias.push(this.socialMediaFormGroup.getRawValue());
      if (isFromAddMore) {
        this.toastService.add({
          summary: 'Benefit',
          severity: 'success',
          detail: 'Social Media has been added successfully.',
        });
      } else {
        this.toastService.add({
          summary: 'Social Media',
          severity: 'success',
          detail: 'Social Media is added successfully.',
        });
        this.socialMediaModel = false;
      }
    } else {
      this.selectedSocialMedias[this.selectedDataIndexWhileEditing] =
        this.socialMediaFormGroup.getRawValue();
      this.toastService.add({
        summary: 'Social Media',
        severity: 'success',
        detail: 'Social Media is edited successfully.',
      });
      this.socialMediaModel = false;
    }
    this.socialMediaFormGroup.reset();
  }

  removeCompanyBenefit(benefit: any): void {
    const index = this.companyBenefits.indexOf(benefit);
    if (index > -1) {
      this.companyBenefits.splice(index, 1);
    }
    this.toastService.add({
      summary: 'Company Benefit',
      severity: 'success',
      detail: 'Company Benefit has been removed successfully.',
    });
  }

  removeLocation(location: ILocation): void {
    const index = this.companyLocations.indexOf(location);
    if (index > -1) {
      this.companyLocations.splice(index, 1);
    }
    this.toastService.add({
      summary: 'Location',
      severity: 'success',
      detail: 'Location has been removed successfully.',
    });
  }

  removeSocialMedia(socialMedia: any): void {
    const index = this.selectedSocialMedias.indexOf(socialMedia);
    if (index > -1) {
      this.selectedSocialMedias.splice(index, 1);
    }
    this.toastService.add({
      summary: 'Social Media',
      severity: 'success',
      detail: 'Social Media has been removed successfully.',
    });
  }

  addbenefitsmodal() {
    this.benefitsmodal = true;
  }

  addSocialMediaModal() {
    this.isEditing = false;
    this.socialMediaFormGroup.get('socialMediaLink')?.disable();
    let mapMediaId: number | null =
      this.socialMediaFormGroup.get('socialMediaID')?.value ?? null;
    this.socialMediaFormGroup.get('socialMediaLink')?.markAsPristine();
    this.socialMediaFormGroup
      .get('socialMediaLink')
      ?.setValidators([SocialMediaValidators.mediaValidator(mapMediaId)]);
    this.socialMediaFormGroup.updateValueAndValidity();
    this.socialMediaModel = true;
  }

  public editParticularData<T>(
    selectedFormGroup: FormGroup,
    selectedData: any,
    selectedDataKey: string,
    index: number
  ): void {
    this.isEditing = true;
    this.idEditLoadedFirst = true;
    this.selectedDataIndexWhileEditing = index;
    this.populateFormForEdit(selectedFormGroup, selectedData);

    //console.log(selectedData);

    this.states = this.masterData?.states?.filter((dat: any) => {
      return dat?.countryID == selectedData?.countryID;
    });

    this.cities = this.masterData?.cities?.filter((dat: any) => {
      return dat?.stateID == selectedData?.stateID;
    });

    switch (selectedDataKey) {
      case 'Media':
        const socialMediaLinkData = JSON.parse(
          JSON.stringify(
            this.socialMediaFormGroup.get('socialMediaLink')?.value
          )
        );
        this.socialMediaFormGroup.get('socialMediaLink')?.reset();
        this.socialMediaModel = true;
        this.socialMediaFormGroup.get('socialMediaLink')?.markAsPristine();
        this.socialMediaFormGroup.get('socialMediaLink')?.enable();
        let mapMediaId: number | null =
          this.socialMediaFormGroup.get('socialMediaID')?.value ?? null;
        //console.log(mapMediaId);
        this.socialMediaFormGroup.clearValidators();
        this.socialMediaFormGroup
          .get('socialMediaLink')
          ?.setValidators([
            SocialMediaValidators.mediaValidator(
              mapMediaId ? mapMediaId : null
            ),
          ]);
        this.socialMediaFormGroup.updateValueAndValidity();
        this.socialMediaFormGroup
          .get('socialMediaLink')
          ?.setValue(socialMediaLinkData);
        break;

      case 'Location':
        this.locationDisplay = true;
        break;

      case 'Benefit':
        this.benefitsmodal = true;
        break;
    }
  }

  // Method to populate the form with existing data for editing
  populateFormForEdit(selectedFormGroup: FormGroup, media: any) {
    selectedFormGroup.patchValue(media);
  }

  public closePopup() {
    this.locationDisplay = false;
    this.benefitsmodal = false;
    this.socialMediaModel = false;
  }

  isLocationValid() {
    this.locationFormGroup.get('countryID')?.markAsTouched();
    this.locationFormGroup.get('streetAddress')?.markAsTouched();
    this.locationFormGroup.get('cityID')?.markAsTouched();
    this.locationFormGroup.get('stateID')?.markAsTouched();
    this.locationFormGroup.get('zipCode')?.markAsTouched();
    if (
      this.locationFormGroup.invalid ||
      this.locationFormGroup.get('countryID')?.value === null ||
      this.locationFormGroup.get('cityID')?.value === null ||
      this.locationFormGroup.get('stateID')?.value === null ||
      this.locationFormGroup.get('streetAddress')?.value === null ||
      this.locationFormGroup.get('streetAddress')?.value === '' ||
      this.locationFormGroup.get('zipCode')?.value === '' ||
      this.locationFormGroup.get('zipCode')?.value === null
    ) {
      return true;
    }
    return false;
  }

  async validateAddress() {
    if (
      this.locationFormGroup.invalid ||
      this.locationFormGroup.get('countryID')?.value === null ||
      this.locationFormGroup.get('cityID')?.value === null ||
      this.locationFormGroup.get('stateID')?.value === null ||
      this.locationFormGroup.get('streetAddress')?.value === null ||
      this.locationFormGroup.get('streetAddress')?.value === '' ||
      this.locationFormGroup.get('zipCode')?.value === '' ||
      this.locationFormGroup.get('zipCode')?.value === null
    )
      return;

    let cityname: any = this.masterData?.cities?.filter((e: any) => {
      return e.cityID == this.locationFormGroup.get('cityID')?.value;
    });

    let countyName: any = this.masterData?.countries?.filter((e: any) => {
      return e.countryID == this.locationFormGroup.get('countryID')?.value;
    });

    let stateName: any = this.masterData?.states?.filter((e: any) => {
      return e.stateID == this.locationFormGroup.get('stateID')?.value;
    });

    //console.log(cityname, countyName, stateName);
    const Address = `${this.locationFormGroup.get('streetAddress')?.value},${
      this.locationFormGroup.get('zipCode')?.value
    },${countyName[0]?.countryName},${stateName[0]?.stateName},${
      cityname[0]?.cityName
    }`;
    let result: any = null;
    result = await lastValueFrom(
      this.companyService.validateAddress(
        Address.replace(/,/g, '%2c').replace(/ /g, '%20')
      )
    );
    let temp: any = null;
    temp = result.results;
    let validAddress: any = null;
    validAddress = false;
    temp[0]?.address_components.forEach((e: any) => {
      if (e?.types && e?.types?.includes('postal_code')) {
        if (e?.long_name == this.locationFormGroup.get('zipCode')?.value) {
          //console.log("valid address");
          validAddress = true;
          return;
        }
      }
    });

    return validAddress;
  }

  isBenefitValid() {
    this.companyBenefitFormGroup.get('title')?.markAsTouched();
    this.companyBenefitFormGroup.get('description')?.markAsTouched();
    if (
      this.companyBenefitFormGroup.invalid ||
      this.companyBenefitFormGroup.get('title')?.value === null ||
      this.companyBenefitFormGroup.get('title')?.value === '' ||
      this.companyBenefitFormGroup.get('description')?.value === null ||
      this.companyBenefitFormGroup.get('description')?.value === ''
    ) {
      return true;
    }
    return false;
  }

  cancel(particularFormGroup: FormGroup) {
    particularFormGroup.reset();
    this.locationFormGroup.patchValue({ countryID: this.countryId });
    this.isEditing = false;
    this.locationSuggestionList = [];
    this.showSuggestionDropdown = false;
    this.currentSelectedLocation = null;
  }

  public requiredErrorCondition(particularFormGroup: FormGroup, field: string) {
    const fieldControl = particularFormGroup.get(field);
    return fieldControl?.errors?.['required'] && fieldControl?.['touched']
      ? true
      : false;
  }

  // public requiredArrayErrorCondition(formGroup: FormGroup | FormArray, controlName: string, index?: number) {
  //   const control = index !== undefined
  //     ? (formGroup as FormArray).at(index)?.get(controlName)
  //     : formGroup.get(controlName);

  //   if (control) {
  //     if (control instanceof FormControl) {
  //       // Check for regular FormControl
  //       return control?.errors?.['required'] && control.touched
  //     } else if (control instanceof FormArray) {
  //       // Check for FormArray
  //       const controls = control.controls as FormControl[];
  //       return controls.some((ctrl) => ctrl?.errors?.['required'] && ctrl.touched)
  //     }
  //   }

  //   return false;
  // }
}
