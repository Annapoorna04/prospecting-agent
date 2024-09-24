import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { MenuItem, MessageService } from 'primeng/api';
import { Observable, Subscription, debounceTime, filter, lastValueFrom, of, switchMap, take } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import { IAppState } from '../../../../core/store/core.state';
import { selectLoggedInUserName } from '../../../../core/store/core.selectors';
import { selectMasterData } from '../../../../core/store/master-data/master-data.selectors';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ICity, IState } from '../../../../shared/models/master-data.model';
import { UserService } from '../../../../shared/services/user.service';
import { CompanyService } from '../../services/company.service';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { Router } from '@angular/router';
import { OtpVerificationService } from '../../../../shared/components/otp-verification/otp-verification.service';
import { CommonService } from '../../../../shared/services/common.service';

@Component({
  selector: 'hb-create-profile-second-screen',
  templateUrl: './create-profile-second-screen.component.html',
  styleUrls: ['./create-profile-second-screen.component.scss'],
})
export class CreateProfileSecondScreenComponent implements OnInit {
  isVerified: string = '';
  selectedCountry: any;
  selectedStep = 0;
  isCanada: boolean = false;
  steps: MenuItem[] = [{ label: 'User Details' }];
  loggedInUserName$?: Observable<string>; // = of('');
  masterData: any;
  states?: IState[] = [];
  cities?: ICity[] = [];
  filter: boolean = true;
  imageFile: any;
  maxDate: Date = new Date();
  createCompanyUserForm = new FormGroup({
    userLogo: new FormControl(''),
    phoneNumber: new FormControl(''),
    jobTitle: new FormControl(''),
    departmentID: new FormControl('', [Validators.required]),
    phoneISDCode: new FormControl(''),
    gender: new FormControl('', [Validators.required]),
    countryID: new FormControl(null, [Validators.required]),
    stateID: new FormControl(null, [Validators.required]),
    cityID: new FormControl(null, [Validators.required]),
    address: new FormControl('', [Validators.required]),
    zipCode: new FormControl(''),
    postalCode: new FormControl('', [
      Validators.required,
      Validators.minLength(5),
      Validators.maxLength(10),
    ]),
    professionalSummary: new FormControl(''),
    executiveSummary: new FormControl(''),
    industryRoleID: new FormControl('', [Validators.required]),
    userID: new FormControl(''),
    phone: new FormControl(''),
    mobile: new FormControl(''),
    userSkills: new FormControl(''),
    createdBy: new FormControl(''),
    createdDate: new FormControl(''),
    modifiedBy: new FormControl(''),
    modifiedDate: new FormControl(''),
    isActive: new FormControl(''),
    dateOfBirth: new FormControl('', { validators: [Validators.required] }),
    overallExperience: new FormControl(0, [Validators.required]),
    yearsOfExperience: new FormControl(0, [Validators.required]),
  });
  userUploadImage: string = '';
  images = {
    nodata: `${environment.imageSrc}/nodata.png`,
    dummy: `${environment.imageSrc}/dummy-user.png`,
  };
  number: string = '';
  gender = [
    {
      genderName: 'Male',
    },
    {
      genderName: 'Female',
    },
  ];
  loggedInUser: any;
  userSkills: any[] = [];
  isPhoneValid = false;
  loginData: any;
  otpPopup: boolean = false;

  constructor(
    private router: Router,
    private store: Store<IAppState>,
    private userService: UserService,
    private companyService: CompanyService,
    private toastService: MessageService,
    private commonService: CommonService,
    private loadingService: LoadingSpinnerService,
    private otpVerificationService: OtpVerificationService
  ) { }

  ngOnInit() {

    this.obs = this.createCompanyUserForm?.controls['address']?.valueChanges
    .pipe(debounceTime(500))
    .subscribe((data: any) => {
      //console.log("searched data", data);
      //console.log("existed selected data name", this.currentSelectedLocation?.name);

      // if (this.isEditing && this.idEditLoadedFirst) {
      //   this.idEditLoadedFirst = false
      //   return
      // }

      if (this.currentSelectedLocation?.name === data) {
        this.showSuggestionDropdown = false
        return
      }
      let temp = data
      this.serachLocations(temp)
    });



    this.loginData = this.userService.getLoginData();
    this.loggedInUserName$ = this.store.pipe(select(selectLoggedInUserName));
    this.store.select(selectMasterData).subscribe((masterData) => {
      this.masterData = masterData;




      if (!!this.loginData?.mobile) {
        const codenmobile = this.loginData?.mobile?.split("-");
        const mblno = codenmobile[1];
        const isdcode = (this.loginData?.mobile?.startsWith('+')) ? (codenmobile[0].slice(1)) : (codenmobile[0]);
        this.selectedCountry = isdcode;
        this.createCompanyUserForm?.patchValue({ phoneNumber: mblno, phoneISDCode: isdcode })
      }

    });
    this.loggedInUser = this.userService.getLoginData();
  }

  addSkills() {
    let skills: any = [];
    const index = this.userSkills.findIndex(
      (skill) =>
        skill.skillID === this.createCompanyUserForm.controls.userSkills.value
    );
    if (index !== -1) {
      this.userSkills[index].yearsOfExperience =
        this.createCompanyUserForm.controls.yearsOfExperience.value;
    } else {
      skills = {
        userProfileID: 0,
        skillID: this.createCompanyUserForm.controls.userSkills.value,
        yearsOfExperience:
          this.createCompanyUserForm.controls.yearsOfExperience.value,
        modifiedBy: null,
        modifiedDate: null,
        isActive: true,
      };
      this.userSkills.push(skills);
    }
    this.createCompanyUserForm.controls.userSkills.reset();
    this.createCompanyUserForm.controls.yearsOfExperience.setValue(0);
  }

  checkMobileVerified() {

    if (this.createCompanyUserForm.get('phoneNumber')?.value && (this.createCompanyUserForm.get('phoneNumber')?.value || "").length > 3) {
      // this.loadingService.showLoading();
      const phoneno = `+${this.selectedCountry}-${this.createCompanyUserForm.get('phoneNumber')?.value}`
      const phoneNumber = encodeURIComponent(phoneno);

      this.otpVerificationService.ismobileverified(phoneNumber).subscribe(res => {
        if (res.data) {
          this.isVerified = 'verified';
          this.loginData["mobile"] = phoneno;
          localStorage.setItem("loginData", JSON.stringify(this.loginData));
        }
        else {
          this.isVerified = 'notverified';
        }
        // this.loadingService.hideLoading();
      }, (error) => {
        // this.loadingService.hideLoading();
        this.toastService.add({
          summary: 'Mobile Verification',
          severity: 'error',
          detail: `Error ${this.userService.getErrorMassage()}`,
        });
      });
    }
    // this.isVerified = 'verified';
    // this.interviewerservice.isPhoneVerified.next('notverified');
  }

  onVerifyClick() {
    if (this.createCompanyUserForm.get('phoneNumber')) {
      this.loadingService.showLoading();
      this.otpVerificationService.sendotp(`+${this.selectedCountry}-${this.createCompanyUserForm.get('phoneNumber')?.value}`).subscribe(res => {
        // console.log(res);
        this.otpPopup = true;
        // this.toastService.add({
        //   severity: 'success',
        //   summary: 'Send OTP',
        //   detail: `OTP has been send successfully.`
        // });
        this.loadingService.hideLoading();
      }, (error) => {
        this.loadingService.hideLoading();
        // this.otpPopup = true;
        this.toastService.add({
          summary: 'Send OTP',
          severity: 'error',
          detail: `Error ${error.message}`,
        })
      })
    }
  }

  closingOtpPopup(event: boolean) {
    this.otpPopup = false;
    if (event) {
      this.checkMobileVerified();
    }
  }

  removeSkill(skill: any) {
    this.userSkills = this.userSkills.filter(
      (skills) => skills.skillID !== skill.skillID
    );
  }

  onSave() {
    //uncomment
    // if (this.isVerified !== 'verified') {
    //   this.toastService.add({
    //     severity: 'error',
    //     summary: 'Verification',
    //     detail: 'Please verify your Mobile number before proceeding further.',
    //     life: 3000
    //   });
    //   return
    // }
    this.loadingService.showLoading();
    this.companyService
      .uploadUserProfilePhoto(this.loggedInUser.userID, this.imageFile)
      .subscribe({
        next: (imgres) => {
          if (imgres.statusCode === 200) {
            this.companyService
              .createuserprofileview(this.preparePayload(imgres.data))
              .subscribe({
                next: (response) => {
                  if (response.statusCode === 200) {
                    this.loadingService.hideLoading();
                    this.toastService.add({
                      summary: 'Create User Profile',
                      severity: 'success',
                      detail: response.message,
                    });
                    let loginData: any = localStorage.getItem('loginData');
                    if (loginData) {
                      loginData = JSON.parse(loginData);
                      loginData.userProfileID = 1;
                      localStorage.setItem(
                        'loginData',
                        JSON.stringify(loginData)
                      );
                    }
                    this.router.navigate(['/company/dashboard']);
                  } else {
                    this.loadingService.hideLoading();
                    this.toastService.add({
                      summary: 'Create User Profile',
                      severity: 'error',
                      detail: response.message,
                    });
                  }
                },
                error: (error) => {
                  this.loadingService.hideLoading();
                  this.toastService.add({
                    summary: 'Create User Profile',
                    severity: 'error',
                    detail: `Error ${this.userService.getErrorMassage()}`,
                  });
                },
              });
          } else {
            this.loadingService.hideLoading();
            this.toastService.add({
              summary: 'Create User Profile',
              severity: 'error',
              detail: imgres.message,
            });
          }
        },
        error: (error) => {
          this.loadingService.hideLoading();
          this.toastService.add({
            summary: 'Create User Profile',
            severity: 'error',
            detail: `Error ${this.userService.getErrorMassage()}`,
          });
        },
      });
  }

  preparePayload(image: string) {
    return {
      gender: this.createCompanyUserForm.controls.gender.value,
      maritalStatus: null,
      dateOfBirth: this.createCompanyUserForm.controls.dateOfBirth.value,
      language: null,
      address: this.createCompanyUserForm.controls.address.value,
      stateID: this.createCompanyUserForm.controls.stateID.value,
      cityID: this.createCompanyUserForm.controls.cityID.value,
      postalCode: this.createCompanyUserForm.controls.postalCode.value,
      professionalSummary: '',
      executiveSummary: null,
      industryRoleID: this.createCompanyUserForm.controls.industryRoleID.value,
      departmentID: this.createCompanyUserForm.controls.departmentID.value,
      userID: this.loggedInUser.userID,
      phone: '',
      profilePhoto: image,
      mobile: this.number,
      countryID: this.createCompanyUserForm.controls.countryID.value,
      userSkills: this.userSkills,
      overallExperience:
        this.createCompanyUserForm.controls.overallExperience.value,
      createdBy: null,
      createdDate: new Date(),
      modifiedBy: null,
      modifiedDate: new Date(),
      isActive: true,
      detailID: 0,
      userprofileID: 0,
    };
  }

  setStates(countryId: number): void {
    this.states = this.masterData?.states
      ?.filter((s: any) => s.countryID === countryId)
      .sort((a: any, b: any) => a.stateName.localeCompare(b.stateName));
    this.setCities(this.createCompanyUserForm.controls.stateID.value);
  }

  setCities(stateId: number | null): void {
    this.cities = this.masterData?.cities
      ?.filter((s: any) => s.stateID === stateId)
      ?.sort((a: any, b: any) => a.cityName.localeCompare(b.cityName));
  }

  updateValue(e: any) {
    if (!e.validNumber)
      this.isVerified = '';
    const checkPrevSetMobile = this.createCompanyUserForm?.get('phoneNumber')?.value;
    this.createCompanyUserForm?.get('phoneNumber')?.setValue(e.number);
    this.createCompanyUserForm?.get('phoneISDCode')?.setValue(e.countryCode.substring(1));
    this.selectedCountry = e.countryCode.substring(1);
    this.number = e.countryCode + '-' + e.number;
    this.isPhoneValid = e.validNumber;
    if (this.isPhoneValid && checkPrevSetMobile !== e.number) {
      //uncomment
      // this.checkMobileVerified();
    }
  }

  handleFileUpload(event: any) {
    //console.log('Test File Upload Event:', event);
    const mime = event.target?.files[0]?.type;
    const imageSize = event.target?.files[0]?.size;
    const allowedExtensions = ['.png', '.jpg', '.jpeg', '.webp'];
    if (imageSize > 2 * 1024 * 1024) {
      this.toastService.add({
        summary: 'Upload Logo',
        severity: 'error',
        detail: 'Image size should be less than 2MB',
      });
    } else if (
      !this.isValidFileExtension(event.target.files[0].name, allowedExtensions)
    ) {
      this.toastService.add({
        summary: 'Upload Logo',
        severity: 'error',
        detail: 'Invalid file type. Please select a valid image file.',
      });
    } else {
      let reader = new FileReader();
      this.imageFile = event.target.files;
      reader.readAsDataURL(event.target.files[0]); // read file as data url
      reader.onload = (e) => {
        this.userUploadImage = e.target?.result as string;
        this.toastService.add({
          summary: 'Upload Logo',
          severity: 'success',
          detail:
            'Image updated successfully. Please click on Save button to save changes.',
        });
      };
    }
  }

  isValidFileExtension(
    fileName: string | undefined,
    allowedExtensions: string[]
  ): boolean {
    if (!fileName) {
      return false;
    }

    const fileExtension = fileName.split('.').pop()?.toLowerCase();
    return !!fileExtension && allowedExtensions.includes('.' + fileExtension);
  }

  onDOBChange() {
    if (this.createCompanyUserForm.get('dateOfBirth')?.value) {
      if (!this.commonService.isEighteenOrOlder(this.createCompanyUserForm.get('dateOfBirth')?.value || '')) {
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Age should be atleast 18 years.',
          life: 3000
        });
        this.createCompanyUserForm.get('dateOfBirth')?.setValue(null);
      }
    }
  }


  currentSelectedLocation: any


  async getPlaceDetails(data: any) {
    this.currentSelectedLocation = data
    //console.log("currentSelectedLocation", data);
    this.createCompanyUserForm.get('countryID')?.setValue(this.loginData?.countryID)
    this.createCompanyUserForm.get('stateID')?.setValue(null)
    this.createCompanyUserForm.get('cityID')?.setValue(null)
    this.createCompanyUserForm.get('postalCode')?.setValue(null)
    let result = await lastValueFrom(this.companyService.getPlaceDetailLocal(this.currentSelectedLocation.place_id))
    this.showSuggestionDropdown = false
    this.currentSelectedLocation = result?.result
    this.createCompanyUserForm.get('address')?.setValue(result?.result?.name)
    //console.log("place details data ", result);


    let temp = result?.result

    console.log('selected place details', temp);


    let countryListTemp: any = this.masterData?.countries
    let selectedCountry: any
    temp.address_components.forEach((e: any) => {
      if (e?.types && e?.types?.includes("country")) {
        selectedCountry = countryListTemp.filter((daat: any) => {
          return daat.countryName.toLowerCase() == e?.long_name.toLowerCase()
        })
        if (selectedCountry.length > 0) {
          this.createCompanyUserForm.get('countryID')?.setValue(selectedCountry[0]?.countryID)
          this.setStates(selectedCountry[0]?.countryID)
        }
      }
    })

    // if (selectedCountry[0].countryID != this.loginData?.countryID) {

    //   let originalCountry = this.masterData?.countries
    //   originalCountry = countryListTemp.filter((daat: any) => {
    //     return daat.countryID == this.loginData?.countryID
    //   })
    //   this.createCompanyUserForm.get('countryID')?.setValue(this.loginData?.countryID)
    //   this.createCompanyUserForm.get('stateID')?.setValue(null)
    //   this.createCompanyUserForm.get('cityID')?.setValue(null)
    //   this.createCompanyUserForm.get('postalCode')?.setValue(null)

    //   this.toastService.add({
    //     severity: 'error',
    //     summary: 'Location',
    //     detail: `Please select address inside ${originalCountry[0].countryName}`,
    //     life: 3000
    //   });
    //   return
    // }


    let stateListTemp: any = this.masterData?.states?.filter((dat: any) => {
      return dat?.countryID == selectedCountry[0]?.countryID
    })

    let selectedState: any
    temp.address_components.forEach((e: any) => {
      if (e?.types && e?.types?.includes("administrative_area_level_1")) {
        selectedState = stateListTemp.filter((daat: any) => {
          return daat.stateName.toLowerCase() == e?.long_name.toLowerCase()
        })
        console.log("selectd selectedState", selectedState);

        if (selectedState.length > 0) {
          this.createCompanyUserForm.get('stateID')?.setValue(selectedState[0].stateID)
          this.setCities(selectedState[0].stateID)
        }
      }
    })

    let cityList: any = this.masterData?.cities?.filter((dat: any) => {
      return dat?.stateID == selectedState[0]?.stateID
    })

    // console.log({cityList});

    let selectedCity: any
    for (const e of temp.address_components) {
      if (e?.types && (e?.types?.includes("administrative_area_level_2") || e?.types?.includes("administrative_area_level_3") || e?.types?.includes("locality"))) {
        selectedCity = cityList.filter((data: any) => {
          return data.cityName.toLowerCase() == e?.long_name.toLowerCase();
        });
        console.log("Selected city:", selectedCity);
        if (selectedCity.length > 0) {
          this.createCompanyUserForm.get('cityID')?.setValue(selectedCity[0].cityID);
          break; // Exit the loop once the condition is met
        }
      }
    }

    temp.address_components.forEach((e: any) => {
      if (e?.types && e?.types?.includes("postal_code")) {
        this.createCompanyUserForm.get('postalCode')?.setValue(e?.long_name)
      }
    })

    console.log('form value', this.createCompanyUserForm.value);


  }

  async serachLocations(data: any) {
    console.log("location data", data);
    if (!data) return
    let result = await lastValueFrom(this.companyService.searchLocationsLocal(data.replace(/,/g, '%2c').replace(/ /g, '%20')))
    console.log("location search result", result);
    this.showSuggestionDropdown = true
    this.locationSuggestionList = result.predictions
  }

  obs: Subscription = new Subscription

  locationSuggestionList: any = []
  showSuggestionDropdown = false

  hideDropdown() {
    setTimeout(() => {
      this.showSuggestionDropdown = false
    }, 200)
  }

  async validateLocal(data: any) {
    let result = await lastValueFrom(this.companyService.validateAddressLocal(data.replace(/,/g, '%2c').replace(/ /g, '%20')))
    console.log(result);
  }





}
