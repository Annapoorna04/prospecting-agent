import { Component, EventEmitter, HostListener, Inject, OnDestroy, OnInit, Output, PLATFORM_ID, TemplateRef, ViewChild } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, FormArray, Validators, ValidatorFn, AbstractControl } from '@angular/forms';
import { Router } from '@angular/router';
import { select, Store } from '@ngrx/store';
import { MessageService } from 'primeng/api';
import { Subscription, debounceTime, filter, lastValueFrom, map, switchMap, take, tap } from 'rxjs';
import { setCurrentCompanyAction } from '../../../../core/store/company/company.actions';
import { IAppState } from '../../../../core/store/core.state';
import { selectMasterData } from '../../../../core/store/master-data/master-data.selectors';
import { ICity, ICountry, IMasterData, IState } from '../../../../shared/models/master-data.model';
import { ICompanyProfileCreateRequest, ICompanyProfileFormGroup } from '../../models/company.model';
import { CompanyService } from '../../services/company.service';
import { ILocation, ISocialMedia } from '../../../../shared/models/shared.models';
import { ICompanyBenefit } from '../../job-post/models/job-post.model';
import { addCompanyBenefits } from '../../../../core/store/company/company.actions';
import { ICurrentUser } from '../../../../core/interfaces/current-user';
import { getDefaultCompany, ICompany } from '../../../../core/interfaces/company';
import { SocialMediaValidators } from '../../../../shared/validators/social-media-url.validators';
import { PostalCodeValidators } from '../../../../shared/validators/postal-code.validator';
import { updateUserData } from '../../../../core/store/core.actions';
import { selectLoggedInUser } from '../../../../core/store/core.selectors';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { environment } from '../../../../../environments/environment';
import { getDefaultMasterData, IMasterDataState } from '../../../../core/store/master-data/master-data.state';
import { ConfigurationOptions, ContentOptionsEnum } from 'intl-input-phone';
import { UserService } from '../../../../shared/services/user.service';
import { CountryService } from '../../services/country.service';
import { HttpClient } from '@angular/common/http';
import { ALLOWED_COUNTRIES, COUNTRY_NAME_TO_ID_MAP } from '../../../../shared/constants/shared.constants';
// import { OtpVerificationService } from '../../../../shared/components/otp-verification/otp-verification.service';

@Component({
  selector: 'hb-basic-details',
  templateUrl: './basic-details.component.html',
  styleUrls: ['./basic-details.component.scss'],
})
export class CompanyBasicDetailsComponent implements OnInit, OnDestroy {
  // @HostListener('click', ['$event'])
  // onClick(event: any) {
  //   const clickedElement = event.target;
  //   if (clickedElement.classList.contains('phoneNumberInput')) {
  //     this.setPhoneValidation();
  //   }
  // }

  @Output() onStepSelection: EventEmitter<number> = new EventEmitter<number>();
  isEditing: boolean = false;
  selectedDataIndexWhileEditing: number = 0;
  companyProfileForm!: FormGroup<ICompanyProfileFormGroup>;
  nestedCompanyProfileForm!: FormGroup<ICompanyProfileFormGroup>;
  masterData: IMasterData | IMasterDataState | null = getDefaultMasterData();
  isEditMode = false;
  companyId?: number = 0;
  currentCompany: ICompany | null = getDefaultCompany();
  countryId: number = 0;
  states?: IState[] = [];
  cities?: ICity[] = [];
  isdCodes?: ICountry[] = [];
  loginData: any;
  selectedSocialMedias: {
    socialMediaID: number | null;
    socialMediaLink: string | null;
    icon: string | null;
  }[] = [];

  phoneNumber: FormGroup = new FormGroup({});
  phoneNoBinding: string = '';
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
  isAlive = true;
  locationDisplay: boolean = false;
  benefitsmodal: boolean = false;
  socialMediaModel: boolean = false;
  images = {
    nodata: `/assets/app-images/nodata.png`,
    dummy: './../../../../../assets/images/dummy-user.png',
  };
  // isPhoneValid = false;

  socialMediaErrorMessages: { [key: string]: string } = {
    invalidFacebookUrl: 'Invalid Facebook URL.',
    invalidGithubUrl: 'Invalid Github URL.',
    invalidLinkedinUrl: 'Invalid LinkedIn URL.',
    invalidInstagramUrlValidator: 'Invalid Instagram URL.',
    invalidTwitterUrlValidator: 'Invalid Twitter URL.',
  };

  isVerified: string = '';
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
    githubUrl: new FormControl('', [SocialMediaValidators.mediaValidator(5)]),
    linkedinUrl: new FormControl('', [SocialMediaValidators.mediaValidator(1)]),
    twitterUrl: new FormControl('', [SocialMediaValidators.mediaValidator(4)]),
    instagramUrl: new FormControl('', [SocialMediaValidators.mediaValidator(3)]),
    facebookUrl: new FormControl('', [SocialMediaValidators.mediaValidator(2)]),
  });

  showAdditionalSocialMedia: boolean = false;
  vatEnabled: boolean = false;

  configOption: ConfigurationOptions = new ConfigurationOptions();
  NumberModel: string = '';
  IsRequired: boolean = false;
  IsPhoneHit: boolean = false;
  selectedCountry: any;
  selectedCountryName: string = '';
  selectedCountryObj: any = null;
  obs: Subscription = new Subscription();
  isCanada = false;

  currentPage: number = 1;
  submitted: boolean = false;

  get companyForm(): FormGroup<{
    email: FormControl<string>;
    firstName: FormControl<string>;
    lastName: FormControl<string>;
    companyName: FormControl<string>;
    phone: FormControl<string>;
    phoneCountry: FormControl<string | null>;
    industry: FormControl<number | null>;
    companySize: FormControl<number | null>;
    revenue: FormControl<number | null>;
    websiteUrl: FormControl<string>;
    description: FormControl<string>;
    companyBenefits: FormArray<any>;
  }> {
    return (this.companyProfileForm as unknown) as FormGroup<{
      email: FormControl<string>;
      firstName: FormControl<string>;
      lastName: FormControl<string>;
      companyName: FormControl<string>;
      phone: FormControl<string>;
      phoneCountry: FormControl<string | null>;
      industry: FormControl<number | null>;
      companySize: FormControl<number | null>;
      revenue: FormControl<number | null>;
      websiteUrl: FormControl<string>;
      description: FormControl<string>;
      companyBenefits: FormArray<any>;
    }>;
  }

  companyLogoError: boolean = false;
  // phoneInputBlurred: boolean = false;

  locationForm!: FormGroup;

  private addressLine1Subs: WeakMap<AbstractControl, any> = new WeakMap();
  _addressLine1ActiveGroup: FormGroup<any> | null = null;

  showSuggestionDropdowns: boolean[] = [];
  ignoreNextInputEvents: boolean[] = [];

  // Add state for OTP dialog
  otpDialogVisible = false;
  otpPhoneNumber = '';
  otpCountryCode = '';
  otpCountryName = '';
  otpVerified = false;

  constructor(
    private companyService: CompanyService,
    private toastService: MessageService,
    private store: Store<IAppState>,
    private router: Router,
    private userService: UserService,
    private loadingService: LoadingSpinnerService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private countryService: CountryService,
    private fb: FormBuilder,
    private http: HttpClient,
    // private otpVerificationService: OtpVerificationService
  ) {
    this.configOption.SelectorClass = 'InputValidation2';
    this.configOption.OptionTextTypes.push(ContentOptionsEnum.Flag);
    this.configOption.OptionTextTypes.push(ContentOptionsEnum.CountryPhoneCode);
    this.configOption.IsShowAllOtherCountry = false;
  }
  ngOnInit() {
    this.loginData = this.userService.getLoginData();
    this.getSocialMediaDatas();
    this.store
      .pipe(
        select(selectMasterData),
        filter((data) => !!data),
        take(1),
        tap((masterData) => {
        }),
        switchMap((masterData) => {
          this.masterData = masterData;
          return this.companyService.createCompanyForm();
        }),
        map(({ companyFormGroup, currentCompany }) => {
          let phonenumber = currentCompany?.phone;
          this.nestedCompanyProfileForm = companyFormGroup;
          this.companyProfileForm = this.flattenCompanyForm(companyFormGroup);

          this.currentCompany = currentCompany;
          const benefits = (currentCompany?.benefits ?? []).map((m) => this.fb.group({
            title: [m.benefitName, Validators.required],
            description: [m.description, Validators.required],
            benefitID: [m.benefitID]
          }));
          const benefitsArray = this.companyProfileForm.get('companyBenefits') as unknown as FormArray<any>;
          benefitsArray.clear();
          if (benefits.length === 0) {
            benefitsArray.push(this.fb.group({ title: '', description: '', benefitID: null }));
          } else {
            benefits.forEach(b => benefitsArray.push(b));
            const last = benefitsArray.at(benefitsArray.length - 1);
            if (last.get('title')?.value || last.get('description')?.value) {
              benefitsArray.push(this.fb.group({ title: '', description: '', benefitID: null }));
            }
          }
          this.countryId = this.currentCompany?.countryID ?? 0;
          this.locationFormGroup.patchValue({ countryID: this.countryId });

          // Use CountryService to get phone countries with UAE included
          const countryList = this.countryService.GetCountryList();
          this.isdCodes = countryList
            .filter((c: any) => ALLOWED_COUNTRIES.includes(c.Name))
            .sort((a: any, b: any) => a.Name.localeCompare(b.Name))
            .map((c: any) => ({
              label: `${c.CountryPhoneCode.trim()} ${c.ISOCode}`.trim(),
              value: `${c.CountryPhoneCode.trim()}_${c.ISOCode}`.trim(),
              ISOCode: c.ISOCode,
              ...c
            }));
          this.vatEnabled = this.countryId === 101;

          this.disableBasicInfo();
          this.setStates(this.countryId);
          this.locationFormGroup.patchValue({
            countryID: this.countryId,
          });

          this.setValidators();
          const phoneCountryControl = this.companyForm.get('phoneCountry');
          if (phoneCountryControl && !phoneCountryControl.value) {
            const usCountry = this.countries.find(
              (c: any) =>
                (c.ISOCode === 'US' || c.Name === 'United States') &&
                c.value.startsWith('+1_')
            );
            if (usCountry) {
              phoneCountryControl.setValue(usCountry.value);
            }
          }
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
                ((this.companyProfileForm?.get('phone') as unknown) as FormControl<any>)?.setValue(mblno);
                ((this.companyProfileForm?.get('phoneISDCode') as unknown) as FormControl<any>)?.setValue(isdcode);
                this.selectedCountry = isdcode;
              } else {
                this.masterData?.countries?.forEach((e: any) => {
                  if (e.countryID == user?.countryID) {
                    this.selectedCountry = e.isdCode;
                    ((this.companyProfileForm?.get('phoneISDCode') as unknown) as FormControl<any>)?.setValue(this.selectedCountry);
                    if (e.countryName == 'Canada') {
                      this.isCanada = true;
                    }
                  }
                });
              }
            })
          );
        })
      )
      .subscribe();

    this.locationForm = this.fb.group({
      locations: this.fb.array([this.createLocationGroup()])
    });

    // Update postal code validation for all locations
    this.updateAllLocationPostalCodeValidations();

    this.obs = this.locationFormGroup.controls['streetAddress'].valueChanges
      .pipe(debounceTime(500))
      .subscribe((data: any) => {
        if (this.isEditing && this.idEditLoadedFirst) {
          this.idEditLoadedFirst = false;
          return;
        }
        if (this.currentSelectedLocation?.name === data) {
          this.showSuggestionDropdowns[0] = false;
          return;
        }
        let temp = data;
        this.serachLocations(temp);
      });

    this.setupAddressLine1Autocomplete();
  }

  idEditLoadedFirst = true;

  locationSuggestionList: any = [];
  locationSuggestionLists: { [key: number]: any[] } = {};
  currentSelectedLocation: any;

  async serachLocations(data: any, locationIndex?: number) {
    let result = await lastValueFrom(
      this.companyService.searchLocationsLocal(
        data.replace(/,/g, '%2c').replace(/ /g, '%20')
      )
    );
    if (locationIndex !== undefined) {
      this.locationSuggestionLists[locationIndex] = result.predictions;
    } else {
      this.locationSuggestionList = result.predictions;
    }
  }

  async getPlaceDetails(data: any) {
    this.currentSelectedLocation = data;
    this.locationFormGroup.get('countryID')?.setValue(null);
    this.locationFormGroup.get('stateID')?.setValue(null);
    this.locationFormGroup.get('cityID')?.setValue(null);
    this.locationFormGroup.get('zipCode')?.setValue(null);
    this.loadingService.showLoading();
    try {
      let result = await lastValueFrom(
        this.companyService.getPlaceDetailLocal(
          this.currentSelectedLocation.place_id
        )
      );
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
    } catch { }
    finally {
      this.loadingService.hideLoading();
    }
  }

  async validateLocal(data: any) {
    let result = await lastValueFrom(
      this.companyService.validateAddressLocal(
        data.replace(/,/g, '%2c').replace(/ /g, '%20')
      )
    );
  }

  hideDropdown(index: number) {
    setTimeout(() => {
      this.showSuggestionDropdowns[index] = false;
      this.locationSuggestionLists[index] = [];
    }, 200);
  }

  // setPhoneValidation() {
  //   this.companyProfileForm?.get('phone')?.markAsTouched();
  // }

  updateValue(e: any) {
    this.selectedCountryName = e?.countryName || e?.countryDetail?.countryName || '';
    this.selectedCountryObj = e?.countryDetail;
    const checkPrevSetMobile = this.companyProfileForm?.get('phone')?.value;
    if (!e.validNumber) this.isVerified = '';
    ((this.companyProfileForm?.get('phone') as unknown) as FormControl<any>)?.setValue(e.number);
    ((this.companyProfileForm?.get('phoneISDCode') as unknown) as FormControl<any>)?.setValue(e.countryCode.substring(1));
    ((this.companyProfileForm?.get('phoneCountry') as unknown) as FormControl<any>)?.setValue(e.countryCode); // keep in sync
    this.selectedCountry = e.countryCode.substring(1);
    // this.isPhoneValid = e.validNumber;
    if (e.countryCode == '+91') {
      this.isVerified = '';
      this.isCanada = false;
    } else if (this.selectedCountryName !== 'United States') {
      this.isCanada = true;
    } else {
      this.isCanada = false;
    }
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

  public toggleAdditionalSocialMedia(): void {
    this.showAdditionalSocialMedia = !this.showAdditionalSocialMedia;
  }

  public onSelect(event: any): void {
  }

  setStates(countryId: number | null): void {
    this.states = this.masterData?.states
      ?.filter((s) => s.countryID === countryId)
      .sort((a, b) => a.stateName.localeCompare(b.stateName));
    if (this.states?.length)
      this.setCities(this.currentCompany?.stateID ?? this.states[0].stateID);

    this.locationFormGroup.get('zipCode')?.setValue(null);
    this.locationFormGroup.get('cityID')?.setValue(null);
  }

  setCities(stateId: number): void {
    this.cities = this.masterData?.cities
      ?.filter((s) => s.stateID === stateId)
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName));
  }

  disableBasicInfo(): void {
    if (this.companyProfileForm.get('email')) {
      this.companyProfileForm.get('email')?.disable();
    }
    if (this.companyProfileForm.get('colorTheme')) {
      this.companyProfileForm.get('colorTheme')?.disable();
    }
  }

  setValidators(): void {
    const additionalDetailsFormGroup =
      this.nestedCompanyProfileForm.get('additionalDetails') as FormGroup;
    if (additionalDetailsFormGroup && additionalDetailsFormGroup.get('companyLogo')) {
      additionalDetailsFormGroup.get('companyLogo')?.clearValidators();
      additionalDetailsFormGroup.get('companyLogo')?.updateValueAndValidity();
    }
    if (additionalDetailsFormGroup && additionalDetailsFormGroup.get('companyLogoFileType')) {
      additionalDetailsFormGroup.get('companyLogoFileType')?.clearValidators();
      additionalDetailsFormGroup.get('companyLogoFileType')?.updateValueAndValidity();
    }
    const currentCountryIsd =
      this.isdCodes?.find((i) => i.countryID === this.countryId)?.isdCode ?? 1;
  }

  onSave() {
    this.submitted = true;
    this.companyProfileForm.markAllAsTouched();
    this.locationForm.markAllAsTouched();
    this.socialMediaFormGroup.markAllAsTouched();

    if (this.companyProfileForm.invalid) {
      return;
    }

    this.selectedSocialMedias = [
      {
        socialMediaID: 5, // Github
        socialMediaLink: this.socialMediaFormGroup.get('githubUrl')?.value ?? null,
        icon: 'pi-github'
      },
      {
        socialMediaID: 1, // LinkedIn
        socialMediaLink: this.socialMediaFormGroup.get('linkedinUrl')?.value ?? null,
        icon: 'pi-linkedin'
      },
      {
        socialMediaID: 4, // Twitter
        socialMediaLink: this.socialMediaFormGroup.get('twitterUrl')?.value ?? null,
        icon: 'pi-twitter'
      },
      {
        socialMediaID: 3, // Instagram
        socialMediaLink: this.socialMediaFormGroup.get('instagramUrl')?.value ?? null,
        icon: 'pi-instagram'
      },
      {
        socialMediaID: 2, // Facebook
        socialMediaLink: this.socialMediaFormGroup.get('facebookUrl')?.value ?? null,
        icon: 'pi-facebook'
      }
    ].filter(s => !!s.socialMediaLink);

    const benefits = this.companyBenefits.controls
      .map((f: any) => {
        return {
          benefitID: f.get('benefitID')?.value ?? 0,
          benefitName: f.get('title')?.value,
          companyID: this.companyService.currentCompany?.companyID ?? 0,
          description: f.get('description')?.value,
          createdBy: null,
          createdDate: null,
          isActive: true,
          isDeleted: false,
          modifiedBy: null,
          modifiedDate: null,
        };
      })
      .filter(b => b.benefitName && b.description);

    const locations = (this.locationForm.get('locations') as FormArray).controls
      .map((group: AbstractControl, idx: number) => {
        const val = (group as FormGroup).value;
        return {
          countryID: typeof val.country === 'object' && val.country !== null ? val.country.value : val.country,
          stateID: typeof val.state === 'object' && val.state !== null ? val.state.value : val.state,
          cityID: typeof val.city === 'object' && val.city !== null ? val.city.value : val.city,
          streetAddress: val.addressLine1,
          zipCode: val.postalCode,
          companyLocationID: 0,
          companyID: 0,
          isPrimary: idx === 0 // first location as primary, adjust logic if needed
        };
      })
      .filter(loc => loc.streetAddress && loc.countryID && loc.stateID && loc.cityID && loc.zipCode);

    const socialmedias = this.selectedSocialMedias
      .filter(f => f.socialMediaID !== null)
      .map((f) => {
        return {
          companySocialMediaLinksID: 0,
          companyID: this.companyService.currentCompany?.companyID ?? 0,
          socialMediaID: f.socialMediaID as number,
          socialMediaLink: f.socialMediaLink ?? "",
          createdBy: null,
          createdDate: null,
          modifiedBy: null,
          modifiedDate: null,
          isActive: true,
          isDeleted: false,
        };
      });

    // Sync phone and ISD code from flat form to nested form before payload creation
    const phoneValue = this.companyForm.get('phone')?.value;
    const phoneStr = typeof phoneValue === 'string' ? phoneValue : '';
    const isdValue = this.companyForm.get('phoneISDCode')?.value;
    const isdNum = isdValue !== undefined && isdValue !== null ? Number(isdValue) : 1;
    this.nestedCompanyProfileForm.get('additionalDetails.phoneNumber')?.setValue(phoneStr);
    this.nestedCompanyProfileForm.get('additionalDetails.phoneISDCode')?.setValue(isdNum);
    const updatedCompany = this.companyService.createProfilePayload(
      this.nestedCompanyProfileForm,
      locations,
      benefits,
      socialmedias
    );

    if (updatedCompany.companyProfile?.companyID === 0) {
      this.loadingService.showLoading();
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

            const compData = {
              ...updatedCompany,
              companyBenefits: this.companyBenefits.controls.map((f: any) => {
                const benefitID =
                  f.get('benefitID')?.value === 0 || f.get('benefitID')?.value === null
                    ? response.data.companyBenefits.find(
                      (s: any) => s.benefitName === f.get('title')?.value
                    )?.benefitID
                    : f.get('benefitID')?.value;
                return {
                  benefitID,
                  benefitName: f.get('title')?.value,
                  companyID:
                    this.companyService.currentCompany?.companyID ?? 0,
                  description: f.get('description')?.value,
                  createdBy:
                    this.companyService.currentUser?.userID?.toString() ??
                    'NA',
                  createdDate: new Date(),
                  isActive: true,
                  isDeleted: false,
                  modifiedBy: null,
                  modifiedDate: null,
                };
              }),
            };
            this.setCurrentCompany(compData);
            this.router.navigate(['/company/paymentPlan']);
          }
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
    }
  }

  onChange(event: any) {
    const mediaIcon = this.mediaIconMappings[event.value];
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
      this.companyLogoError = true;
      this.toastService.add({
        summary: 'Upload Logo',
        severity: 'error',
        detail: 'Image size should be less than 2MB',
      });
    } else if (
      !['image/jpeg', 'image/png', 'image/jpg', 'image/webp'].includes(mime)
    ) {
      this.companyLogoError = true;
      this.toastService.add({
        summary: 'ImageUpload',
        severity: 'error',
        detail: 'The file format is not supported',
      });
    } else {
      this.companyLogoError = false;
      let reader = new FileReader();
      reader.readAsDataURL(event.target.files[0]);
      reader.onload = (e) => {
        this.companyLogoUrl = e.target?.result as string;
        this.nestedCompanyProfileForm.get('additionalDetails.companyLogo')?.setValue(this.companyLogoUrl.split(',')[1]);
        this.nestedCompanyProfileForm.get('additionalDetails.companyLogoFileType')?.setValue(mime.split('/')[1]);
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
    this.validLocation = 'true';
    this.addLocation();
    this.locationDisplay = false;
  }

  public async addLocation(isFromAddMore = false) {
    if (this.currentPage === 2 && this.locationForm && this.locationForm.get('locations')) {
      (this.locationForm.get('locations') as FormArray).push(this.createLocationGroup());
      this.setupAddressLine1Autocomplete();
      return;
    }
    if (this.isLocationValid()) return;
    let result: any = true;
    const data = {
      ...this.locationFormGroup.getRawValue(),
      ...{
        companyLocationID: 0,
        companyID: 0,
        isPrimary: !!this.locations.length ? false : true,
      },
    };

    const index = this.locations.controls.findIndex(
      (e) =>
        e.value.countryID == data.countryID &&
        e.value.stateID == data.stateID &&
        e.value.cityID == data.cityID &&
        e.value.streetAddress == data.streetAddress &&
        e.value.zipCode == data.zipCode &&
        e.value.companyLocationID == data.companyLocationID &&
        e.value.companyID == data.companyID
    );

    if (this.checkExistingData(data)) {
      if (this.isEditing) {
        if (
          !(
            this.locations.controls[index].value.countryID ==
            this.locations.controls[this.selectedDataIndexWhileEditing].value.countryID &&
            this.locations.controls[index].value.stateID ==
            this.locations.controls[this.selectedDataIndexWhileEditing].value.stateID &&
            this.locations.controls[index].value.cityID ==
            this.locations.controls[this.selectedDataIndexWhileEditing].value.cityID &&
            this.locations.controls[index].value.streetAddress ==
            this.locations.controls[this.selectedDataIndexWhileEditing].value.streetAddress &&
            this.locations.controls[index].value.zipCode ==
            this.locations.controls[this.selectedDataIndexWhileEditing].value.zipCode &&
            this.locations.controls[index].value.companyLocationID ==
            this.locations.controls[this.selectedDataIndexWhileEditing].value.companyLocationID &&
            this.locations.controls[index].value.companyID ==
            this.locations.controls[this.selectedDataIndexWhileEditing].value.companyID
          )
        ) {
          this.toastService.add({
            summary: 'Location',
            severity: 'error',
            detail: 'Location already exists.',
          });
          this.locationSuggestionList = [];
          this.locationSuggestionLists[index] = [];
          this.showSuggestionDropdowns[index] = false;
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
        this.locationSuggestionLists[index] = [];
        this.showSuggestionDropdowns[index] = false;
        this.currentSelectedLocation = null;
        return;
      }
    }

    this.validLocation = 'true';

    if (!this.isEditing) {
      this.locations.push(this.fb.group({
        addressLine1: [data.streetAddress, Validators.required],
        addressLine2: [''],
        country: [data.countryID, Validators.required],
        state: [data.stateID, Validators.required],
        city: [data.cityID, Validators.required],
        postalCode: [data.zipCode, [Validators.required, PostalCodeValidators.postalCodeValidator(data.countryID || undefined)]],
        isHeadquarter: [data.isPrimary]
      }));
      this.toastService.add({
        summary: 'Location',
        severity: 'success',
        detail: 'Location has been added successfully.',
      });
    } else {
      this.locations.controls[this.selectedDataIndexWhileEditing].patchValue(data);
      this.toastService.add({
        summary: 'Location',
        severity: 'success',
        detail: 'Location has been edited successfully.',
      });
    }
    this.locationFormGroup.reset();

    this.locationSuggestionList = [];
    this.locationSuggestionLists = {};
    this.showSuggestionDropdowns[index] = false;
    this.currentSelectedLocation = null;
    this.locationFormGroup.patchValue({ countryID: this.countryId });
  }

  checkExistingData(data: any) {
    for (const e of this.locations.controls) {
      if (
        e.value.countryID == data.countryID &&
        e.value.stateID == data.stateID &&
        e.value.cityID == data.cityID &&
        e.value.streetAddress == data.streetAddress &&
        e.value.zipCode == data.zipCode &&
        e.value.companyLocationID == data.companyLocationID &&
        e.value.companyID == data.companyID
      ) {
        return true;
      }
    }
    return false;
  }

  addCompanyBenefit() {
    const benefitsArray = this.companyBenefits;
    const last = benefitsArray.at(benefitsArray.length - 1);
    if (!last.get('title')?.value || !last.get('description')?.value) {
      last.get('title')?.markAsTouched();
      last.get('description')?.markAsTouched();
      return;
    }

    const duplicate = benefitsArray.controls.slice(0, -1).some(b => b.get('title')?.value === last.get('title')?.value);
    if (duplicate) {
      this.toastService.add({
        summary: 'Benefit',
        severity: 'error',
        detail: 'Benefit already exists.',
      });
      return;
    }
    benefitsArray.push(this.fb.group({ title: '', description: '', benefitID: null }));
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

    const Address = `${this.locationFormGroup.get('streetAddress')?.value},${this.locationFormGroup.get('zipCode')?.value
      },${countyName[0]?.countryName},${stateName[0]?.stateName},${cityname[0]?.cityName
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
    this.locationSuggestionLists = {};
    this.showSuggestionDropdowns = [false];
    this.ignoreNextInputEvents = [false];
    this.currentSelectedLocation = null;
  }

  public requiredErrorCondition(particularFormGroup: FormGroup, field: string) {
    const fieldControl = particularFormGroup.get(field);
    return fieldControl?.errors?.['required'] && fieldControl?.['touched']
      ? true
      : false;
  }

  // onMobileVerified(status: boolean) {
  //   this.isVerified = status ? 'verified' : 'notverified';
  // }

  onNext() {
    this.submitted = true;
    if (this.currentPage === 1) {
      if (this.companyProfileForm.valid) {
        const phoneNumber = this.companyForm.get('phone')?.value || '';
        const countryObj = this.selectedCountryObj;
        let dialCode = String(countryObj?.dial_code ?? countryObj?.CountryPhoneCode ?? '');
        if (!dialCode.startsWith('+')) {
          dialCode = '+' + dialCode;
        }
        const countryName = String(countryObj?.name?.common ?? countryObj?.countryName ?? countryObj?.Name ?? countryObj?.label ?? '');
        // OTP VERIFICATION - TEMPORARILY DISABLED
        // Since OTP is disabled, always proceed to next step
        this.currentPage = 2;
        this.submitted = false;
      }
    } else if (this.currentPage === 2) {
      const locationsArray = this.locationForm.get('locations') as FormArray;
      let allValid = true;
      locationsArray.controls.forEach((locationGroup: AbstractControl) => {
        locationGroup.markAllAsTouched();
        if (locationGroup.invalid) {
          allValid = false;
        }
      });
      if (allValid) {
        this.currentPage = 3;
        this.submitted = false;
      }
    }
  }

  onBack() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.submitted = false;
    }
  }

  skipForNow() {
    if (this.currentPage === 3) {
      this.onSave();
    } else {
      this.currentPage = 3;
      this.submitted = false;
    }
  }

  get countries() {
    const countryList = this.countryService.GetCountryList();
    return countryList
      .filter((c: any) => ALLOWED_COUNTRIES.includes(c.Name))
      .sort((a: any, b: any) => a.Name.localeCompare(b.Name))
      .map((c: any) => ({
        label: `${c.CountryPhoneCode.trim()} ${c.ISOCode}`.trim(),
        value: `${c.CountryPhoneCode.trim()}_${c.ISOCode}`.trim(),
        ISOCode: c.ISOCode,
        ...c
      }));
  }
  get industries() {
    return (this.masterData && Array.isArray(this.masterData.industries) && this.masterData.industries.length > 0)
      ? this.masterData.industries.map(i => ({ ...i, label: i.industryName, value: i.industryID }))
      : [];
  }
  get companySizes() {
    return (this.masterData && Array.isArray(this.masterData.companySizes) && this.masterData.companySizes.length > 0)
      ? this.masterData.companySizes.map(s => ({ ...s, label: s.companySizeName, value: s.companySizeID }))
      : [];
  }
  get revenues() {
    return (this.masterData && Array.isArray(this.masterData.companyRevenues) && this.masterData.companyRevenues.length > 0)
      ? this.masterData.companyRevenues.map(r => ({ ...r, label: r.companyRevenueName, value: r.companyRevenueID }))
      : [];
  }
  get citiesList() {
    return Array.isArray(this.cities) ? this.cities : [];
  }
  // onPhoneCountryChange(event: any) {
  //   this.companyForm.get('phoneCountry')?.setValue(event?.value ?? null);
  // }
  onIndustryChange(selected: any) {
    this.companyForm.get('industry')?.setValue(selected?.value ?? null);
  }
  onCompanySizeChange(selected: any) {
    this.companyForm.get('companySize')?.setValue(selected?.value ?? null);
  }
  onRevenueChange(selected: any) {
    this.companyForm.get('revenue')?.setValue(selected?.value ?? null);
  }
  removeCompanyBenefit(i: number) {
    if (typeof i === 'number' && i >= 0 && i < this.companyBenefits.length) {
      this.companyBenefits.removeAt(i);
    }
  }
  removeLocation(i: number) {
    if (typeof i === 'number' && i >= 0 && i < this.locations.length) {
      this.locations.removeAt(i);
      delete this.locationSuggestionLists[i];
      const newLocationSuggestionLists: { [key: number]: any[] } = {};
      Object.keys(this.locationSuggestionLists).forEach(key => {
        const oldIndex = parseInt(key);
        if (oldIndex > i) {
          newLocationSuggestionLists[oldIndex - 1] = this.locationSuggestionLists[oldIndex];
        } else if (oldIndex < i) {
          newLocationSuggestionLists[oldIndex] = this.locationSuggestionLists[oldIndex];
        }
      });
      this.locationSuggestionLists = newLocationSuggestionLists;
    }
  }
  get locations(): FormArray<any> {
    return this.locationForm.get('locations') as unknown as FormArray<any>;
  }

  get companyBenefitsCompat() {
    return {
      controls: (Array.isArray(this.companyBenefits) ? this.companyBenefits : []).map((b) => ({
        get: (key: string) => ({ value: (b as any)[key], errors: undefined }),
        value: b,
      })),
      length: Array.isArray(this.companyBenefits) ? this.companyBenefits.length : 0,
      push: (val: any) => this.companyBenefits.push(val),
    };
  }
  get statesCompat() {
    return Array.isArray(this.states) ? this.states : [];
  }

  flattenCompanyForm(nestedForm: FormGroup<any>): FormGroup {
    // const tenDigitsValidator: ValidatorFn = (control: AbstractControl) => {
    //   const value = control.value || '';
    //   if (value.length > 0 && value.length !== 10) {
    //     return { tenDigits: true };
    //   }
    //   return null;
    // };
    return new FormGroup({
      email: nestedForm.get('basicDetails.email') as FormControl,
      firstName: nestedForm.get('basicDetails.firstName') as FormControl,
      lastName: nestedForm.get('basicDetails.lastName') as FormControl,
      companyName: nestedForm.get('basicDetails.companyName') as FormControl,
      phone: new FormControl(
        nestedForm.get('additionalDetails.phoneNumber')?.value || '',
        [
          // Validators.required,
          // Validators.maxLength(10),
          // Validators.minLength(10),
          // Validators.pattern(/^[0-9]*$/),
          // tenDigitsValidator
        ]
      ),
      phoneCountry: new FormControl(nestedForm.get('additionalDetails.phoneISDCode')?.value ?? null, []),
      phoneISDCode: new FormControl(nestedForm.get('additionalDetails.phoneISDCode')?.value ?? null),
      industry: new FormControl(nestedForm.get('additionalDetails.industryId')?.value ?? null),
      companySize: new FormControl(nestedForm.get('additionalDetails.companySizeId')?.value ?? null),
      revenue: new FormControl(nestedForm.get('additionalDetails.revenueId')?.value ?? null),
      websiteUrl: nestedForm.get('additionalDetails.webSiteUrl') as FormControl,
      description: nestedForm.get('additionalDetails.aboutCompany') as FormControl,
      companyBenefits: this.fb.array([
        this.fb.group({ title: '', description: '', benefitID: null })
      ])
    });
  }

  get companyBenefits(): FormArray<any> {
    return this.companyProfileForm.get('companyBenefits') as unknown as FormArray<any>;
  }

  // onPhoneInput(event: any) {
  //   const input = event.target as HTMLInputElement;
  //   input.value = input.value.replace(/[^0-9]/g, '');
  //   ((this.companyForm.get('phone') as unknown) as FormControl<string>)?.setValue(input.value, { emitEvent: false });
  // }

  // isPhoneTenDigitsError(): boolean {
  //   const phoneControl = this.companyForm.get('phone');
  //   return !!(
  //     phoneControl &&
  //     phoneControl.errors &&
  //     phoneControl.errors['tenDigits'] &&
  //     (this.phoneInputBlurred || this.submitted)
  //   );
  // }

  // onPhoneBlur() {
  //   this.phoneInputBlurred = true;
  // }

  get selectedIndustry() {
    return this.industries.find(i => i.value === this.companyForm.get('industry')?.value) || null;
  }
  get selectedCompanySize() {
    return this.companySizes.find(s => s.value === this.companyForm.get('companySize')?.value) || null;
  }
  get selectedRevenue() {
    return this.revenues.find(r => r.value === this.companyForm.get('revenue')?.value) || null;
  }

  get selectedPhoneCountry() {
    return this.countries.find(
      c => c.value === this.companyForm.get('phoneCountry')?.value
    ) || null;
  }

  createLocationGroup(): FormGroup {
    return this.fb.group({
      addressLine1: ['', Validators.required],
      addressLine2: [''],
      country: [null, Validators.required],
      state: [null, Validators.required],
      city: [null, Validators.required],
      postalCode: ['', [Validators.required, PostalCodeValidators.postalCodeValidator()]],
      isHeadquarter: [false]
    });
  }

  get locationCountries() {
    // Use CountryService for consistency and to include UAE
    const countryList = this.countryService.GetCountryList();
    return countryList
      .filter((c: any) => ALLOWED_COUNTRIES.includes(c.Name))
      .sort((a: any, b: any) => a.Name.localeCompare(b.Name))
      .map((c: any) => ({ 
        label: c.Name, 
        value: COUNTRY_NAME_TO_ID_MAP[c.Name] || c.Name,
        countryID: COUNTRY_NAME_TO_ID_MAP[c.Name] || null
      }));
  }

  onLocationCountryChange(selected: any, location: AbstractControl) {
    const group = location as FormGroup;
    const countryObj = this.locationCountries.find(c => c.value === (selected?.value ?? selected));
    group.patchValue({ country: countryObj, state: null, city: null });

    // Update postal code validation based on selected country
    const countryId = countryObj?.value;
    PostalCodeValidators.updatePostalCodeValidation(group, countryId);
  }

  onLocationStateChange(selected: any, location: AbstractControl) {
    const group = location as FormGroup;
    const states = this.getStatesForLocation(location);
    const stateObj = states.find(s => s.value === (selected?.value ?? selected));
    group.patchValue({ state: stateObj, city: null });
  }

  getStatesForLocation(location: AbstractControl) {
    const group = location as FormGroup;
    const country = group.get('country')?.value;
    let countryId: number | string | null | undefined;
    
    if (typeof country === 'object' && country !== null) {
      // If country is an object, get the countryID from it
      countryId = country.countryID || country.value;
    } else {
      // If country is a direct value (country ID), use it directly
      countryId = country;
    }
    // Get states from master data
    let states = (this.masterData?.states ?? [])
      .filter((s: any) => s.countryID == countryId);
    
    
    return states
      .sort((a: any, b: any) => a.stateName.localeCompare(b.stateName))
      .map((s: any) => ({ label: s.stateName, value: s.stateID }));
  }

  getCitiesForLocation(location: AbstractControl) {
    const group = location as FormGroup;
    const state = group.get('state')?.value;
    const stateId: number | string | null | undefined = typeof state === 'object' && state !== null ? state.value : state;
    
    // Get cities from master data
    let cities = (this.masterData?.cities ?? [])
      .filter((c: any) => c.stateID == stateId);
    
    
    return cities
      .sort((a: any, b: any) => a.cityName.localeCompare(b.cityName))
      .map((c: any) => ({ label: c.cityName, value: c.cityID }));
  }

  setupAddressLine1Autocomplete() {
    const locationsArray = this.locationForm?.get('locations') as FormArray;
    if (!locationsArray) return;
    locationsArray.controls.forEach((locationGroup: AbstractControl, idx: number) => {
      if (locationGroup instanceof FormGroup) {
        this.subscribeToAddressLine1(locationGroup, idx);
      }
    });
  }

  subscribeToAddressLine1(locationGroup: FormGroup<any>, index: number) {
    if (this.addressLine1Subs.has(locationGroup)) return;
    const sub = locationGroup.get('addressLine1')?.valueChanges
      .pipe(debounceTime(500))
      .subscribe((data: string) => {
        if (this.isEditing && this.idEditLoadedFirst) {
          this.idEditLoadedFirst = false;
          return;
        }
        if (this.currentSelectedLocation?.name === data) {
          this.showSuggestionDropdowns[index] = false;
          return;
        }
        this.serachLocations(data, index);
        this._addressLine1ActiveGroup = locationGroup;
      });
    this.addressLine1Subs.set(locationGroup, sub);
  }

  onAddressLine1Input(index: number) {
    if (this.ignoreNextInputEvents[index]) {
      this.ignoreNextInputEvents[index] = false;
      return;
    }
    this.showSuggestionDropdowns[index] = true;
  }

  onAddressSuggestionSelect(suggestion: any, index: number) {
    if (this._addressLine1ActiveGroup) {
      this.getPlaceDetailsForLocation(suggestion, this._addressLine1ActiveGroup, index);
    }
    this.showSuggestionDropdowns[index] = false;
    this.ignoreNextInputEvents[index] = true;
  }

  async getPlaceDetailsForLocation(data: any, locationGroup: FormGroup<any>, index: number) {
    this.loadingService.showLoading();
    try {
      let result = await lastValueFrom(
        this.companyService.getPlaceDetailLocal(data.place_id)
      );
      const temp = result?.result;
      locationGroup.get('addressLine1')?.setValue(temp?.name);

      let selectedCountry: any;
      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes('country')) {
          const countryRaw = (this.masterData?.countries ?? []).find(
            (c: any) => c.countryName.toLowerCase() === e?.long_name.toLowerCase()
          );
          selectedCountry = this.locationCountries.find(
            (c: any) => c.value === countryRaw?.countryID
          );
          if (selectedCountry) {
            locationGroup.get('country')?.setValue(selectedCountry);
            PostalCodeValidators.updatePostalCodeValidation(locationGroup, selectedCountry.value);
          }
        }
      });

      let selectedState: any;
      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes('administrative_area_level_1')) {
          const stateRaw = (this.masterData?.states ?? []).find(
            (s: any) =>
              s.countryID === selectedCountry?.value &&
              s.stateName.toLowerCase() === e?.long_name.toLowerCase()
          );
          selectedState = this.getStatesForLocation(locationGroup).find(
            (s: any) => s.value === stateRaw?.stateID
          );
          if (selectedState) {
            locationGroup.get('state')?.setValue(selectedState);
          }
        }
      });

      let selectedCity: any;
      for (const e of temp.address_components) {
        if (
          e?.types &&
          (e?.types?.includes('administrative_area_level_2') ||
            e?.types?.includes('administrative_area_level_3') ||
            e?.types?.includes('locality'))
        ) {
          const cityRaw = (this.masterData?.cities ?? []).find(
            (c: any) =>
              c.stateID === selectedState?.value &&
              c.cityName.toLowerCase() === e?.long_name.toLowerCase()
          );
          selectedCity = this.getCitiesForLocation(locationGroup).find(
            (c: any) => c.value === cityRaw?.cityID
          );
          if (selectedCity) {
            locationGroup.get('city')?.setValue(selectedCity);
            break;
          }
        }
      }

      temp.address_components.forEach((e: any) => {
        if (e?.types && e?.types?.includes('postal_code')) {
          locationGroup.get('postalCode')?.setValue(e?.long_name);
        }
      });

      this.showSuggestionDropdowns[index] = false;
      this.locationSuggestionLists[index] = [];
      this.locationSuggestionList = [];
      this.currentSelectedLocation = null;
    } finally {
      this.loadingService.hideLoading();
    }
  }

  // Handle OTP dialog close/verification
  onOtpDialogClose(verified: boolean) {
    this.otpDialogVisible = false;
    if (verified) {
      this.otpVerified = true;
      this.currentPage = 2;
      this.submitted = false;
    }
  }

  updateAllLocationPostalCodeValidations(): void {
    const locationsArray = this.locationForm?.get('locations') as FormArray;
    if (!locationsArray) return;

    locationsArray.controls.forEach((locationGroup: AbstractControl) => {
      if (locationGroup instanceof FormGroup) {
        const country = locationGroup.get('country')?.value;
        const countryId = typeof country === 'object' && country !== null ? country.value : country;
        PostalCodeValidators.updatePostalCodeValidation(locationGroup, countryId);
      }
    });
  }
}
