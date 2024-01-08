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
import { filter, map, switchMap, take, takeWhile, tap } from 'rxjs';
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
import { selectCurrentCompany } from '../../../../core/store/company/company.selectors';
import { environment } from '../../../../../environments/environment';
import {
  getDefaultMasterData,
  IMasterDataState,
} from '../../../../core/store/master-data/master-data.state';
import {
  ConfigurationOptions,
  ContentOptionsEnum,
  CustomCountryModel,
} from 'intl-input-phone';
import { UserService } from '../../../../shared/services/user.service';
import { NONE_TYPE } from '@angular/compiler';
import { CountryService } from '../../services/country.service';
import { isPlatformBrowser } from '@angular/common';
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
      this.setPhoneValidation()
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
  isPhoneValid = false

  socialMediaErrorMessages: { [key: string]: string } = {
    invalidFacebookUrl: 'Invalid Facebook URL.',
    invalidGithubUrl: 'Invalid Github URL.',
    invalidLinkedinUrl: 'Invalid LinkedIn URL.',
    invalidInstagramUrlValidator: 'Invalid Instagram URL.',
    invalidTwitterUrlValidator: 'Invalid Twitter URL.',
  };

  companyImageSrc = environment.companyLogoSrc;

  companyLogoUrl: string = '';

  @ViewChild('phoneNoSelector') phoneNoSelector!: TemplateRef<unknown>;
  @ViewChild('companyLogoArea') companyLogoArea!: TemplateRef<unknown>;
  locationFormGroup = new FormGroup({
    countryID: new FormControl(0, []),
    stateID: new FormControl(0, []),
    cityID: new FormControl(0, []),
    streetAddress: new FormControl('', []),
    zipCode: new FormControl('', [
      Validators.minLength(5),
      Validators.maxLength(10),
    ]),
  });

  companyBenefitFormGroup = new FormGroup({
    title: new FormControl('', []),
    description: new FormControl('', []),
    benefitID: new FormControl(0),
  });

  socialMediaFormGroup = new FormGroup({
    socialMediaID: new FormControl(0, []),
    socialMediaLink: new FormControl('', []),
    icon: new FormControl(''),
  });

  vatEnabled: boolean = false;

  configOption: ConfigurationOptions = new ConfigurationOptions();
  NumberModel: string = '';
  IsRequired: boolean = false;
  IsPhoneHit: boolean = false;

  constructor(
    private companyService: CompanyService,
    private toastService: MessageService,
    private store: Store<IAppState>,
    private router: Router,
    private userService: UserService,
    private loadingService: LoadingSpinnerService,
    private commonService: CommonService,
    private coutrysrvc: CountryService,
    private fb: FormBuilder,
    private el: ElementRef,
    @Inject(PLATFORM_ID) private platformId: Object,

  ) {
    // if (isPlatformBrowser(this.platformId)) {
    //   let loginData: any = localStorage.getItem('loginData')
    //   loginData = JSON.parse(loginData)
    //   if (+loginData?.companyID > 0) {
    //     this.router.navigate(['/company/dashboard']);
    //   }
      this.configOption.SelectorClass = 'InputValidation2';
      this.configOption.OptionTextTypes.push(ContentOptionsEnum.Flag);
      this.configOption.OptionTextTypes.push(ContentOptionsEnum.CountryPhoneCode);
      this.configOption.IsShowAllOtherCountry = false;
    // }

  }

  ngOnInit() {

    this.getSocialMediaDatas();
    this.store
      .pipe(
        
        select(selectMasterData),
        filter((data) => !!data),
        take(1),
        switchMap((masterData) => {

          this.masterData = masterData;
          // console.log('master data', this.masterData);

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
          // console.log(this.isdCodes,"isd  codes ")
          // this.countryId === 101 ? this.vatEnabled = true : this.vatEnabled = false;
          this.vatEnabled = this.countryId === 101;
          console.log('VAT enabled for this country:', this.vatEnabled);

          this.disableBasicInfo();
          this.setStates(this.countryId);
          this.locationFormGroup.patchValue({
            countryID: this.countryId,
          });
          this.setValidators();
        })
      )
      .pipe(
        switchMap(() => {
          return this.store.pipe(select(selectLoggedInUser)).pipe(
            tap((user) => {
              // this.companyProfileForm.controls.additionalDetails.controls.mobileNumber.setValue(user?.mobile ?? '');
              this.companyProfileForm.controls.additionalDetails.controls.phoneNumber.setValue(
                user?.phone ?? ''
              );
              console.log('-------------------here inside oninit pipe');
              
            })
          );
        })
      )
      .subscribe();
  }

  setPhoneValidation() {
    this.companyProfileForm?.controls?.additionalDetails?.get('phoneNumber')?.markAsTouched()
  }

  updateValue(e: any) {
    console.log(e);
    this.companyProfileForm?.controls?.additionalDetails?.get('phoneNumber')?.setValue(e.number)
    this.companyProfileForm?.controls?.additionalDetails?.get('phoneISDCode')?.setValue(e.countryCode)
    this.isPhoneValid = e.validNumber

    console.log(this.companyProfileForm)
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
    console.log(this.companyProfileForm.value, 'number change');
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
    console.log(event, 'event selected onSelect');
  }

  setStates(countryId: number | null): void {
    // console.log(this.masterData?.countries,"pkpkpkpkpk");
    // this.masterData?.countries?.filter(c => console.log(c.countryName))?.sort() ?? [];
    this.states = this.masterData?.states
      ?.filter((s) => s.countryID === countryId)
      .sort((a, b) => a.stateName.localeCompare(b.stateName));
    if (this.states?.length)
      this.setCities(this.currentCompany?.stateID ?? this.states[0].stateID);

    this.locationFormGroup.get('zipCode')?.setValue(null);
    this.locationFormGroup.get('streetAddress')?.setValue(null);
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
    console.log(this.companyProfileForm.controls);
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
    additionalDetailsFormGroup.get('phoneISDCode')?.setValue(currentCountryIsd);
    // additionalDetailsFormGroup.get('mobileISDCode')?.setValue(currentCountryIsd);

    // additionalDetailsFormGroup.get('phoneISDCode')?.disable();
    // additionalDetailsFormGroup.get('mobileISDCode')?.disable();
    // additionalDetailsFormGroup.get('colorTheme')?.disable();
  }

  onSave() {
    if (this.companyProfileForm.valid) {
      // Show the loading spinner
      this.loadingService.showLoading();
      console.log('companyBenefits : ', this.companyBenefits);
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
      console.log('Updated company: ', updatedCompany);
      if (updatedCompany.companyProfile?.companyID === 0) {
        this.companyService.createCompanyprofile(updatedCompany).subscribe({
          next: (response) => {
            this.loadingService.hideLoading();
            if (response?.data) {
              let temp: any = localStorage.getItem('loginData');
              temp = JSON.parse(temp);
              let formObject = { ...temp };
              formObject.companyCode = response?.data.companyCode;
              formObject.companyID = response.data.companyID;
              localStorage.setItem('loginData', JSON.stringify(formObject));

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
              this.router.navigate(['/company/paymentPlan'])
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
      industryRoleID: null,
    };
    console.log('Set updated company profile info:', updatedCompany);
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

  closeModal() {
    this.addLocation();
    this.locationDisplay = false;
  }

  public addLocation(isFromAddMore = false) {
    const data = {
      ...this.locationFormGroup.getRawValue(),
      ...{
        companyLocationID: 0,
        companyID: 0,
        isPrimary: !!this.companyLocations.length ? false : true,
      },
    };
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
    this.locationFormGroup.patchValue({ countryID: this.countryId });
  }

  addCompanyBenefit(isFromAddMore = false) {
    const data = this.companyBenefitFormGroup.getRawValue();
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
    this.selectedDataIndexWhileEditing = index;
    this.populateFormForEdit(selectedFormGroup, selectedData);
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
        console.log(mapMediaId);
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
    if (
      this.locationFormGroup.invalid ||
      this.locationFormGroup.get('countryID')?.value === null ||
      this.locationFormGroup.get('cityID')?.value === null ||
      this.locationFormGroup.get('stateID')?.value === 0 ||
      this.locationFormGroup.get('streetAddress')?.value === null ||
      this.locationFormGroup.get('streetAddress')?.value === '' ||
      this.locationFormGroup.get('zipCode')?.value === '' ||
      this.locationFormGroup.get('zipCode')?.value === null
    ) {
      return true;
    }
    return false;
  }

  isBenefitValid() {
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
