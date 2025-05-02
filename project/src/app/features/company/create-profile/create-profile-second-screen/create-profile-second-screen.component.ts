import { Component, OnInit, AfterViewInit, HostListener, ElementRef, ViewChild  } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { MenuItem, MessageService } from 'primeng/api';
import { Observable, Subscription, debounceTime, lastValueFrom } from 'rxjs';
import { IAppState } from '../../../../core/store/core.state';
import { selectLoggedInUserName } from '../../../../core/store/core.selectors';
import { selectMasterData } from '../../../../core/store/master-data/master-data.selectors';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ICity, ISkill, IState } from '../../../../shared/models/master-data.model';
import { UserService } from '../../../../shared/services/user.service';
import { CompanyService } from '../../services/company.service';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { Router } from '@angular/router';
import { CommonService } from '../../../../shared/services/common.service';
import { PostJobService } from '../../job-post/post-job.service';
import { loadMasterDataAction } from '../../../../core/store/master-data/master-data.actions';
import { NewSkillUtilService } from '../../../../shared/new-skill-util.service';

@Component({
  selector: 'hb-create-profile-second-screen',
  templateUrl: './create-profile-second-screen.component.html',
  styleUrls: ['./create-profile-second-screen.component.scss'],
})
export class CreateProfileSecondScreenComponent implements OnInit, AfterViewInit  {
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
    monthsOfExperience: new FormControl(0),
  });
  userUploadImage: string = '';
  images = {
    nodata: `/assets/app-images/nodata.png`,
    dummy: `/assets/app-images/dummy-user.png`,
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
  selectedCountryName: string = '';
  @ViewChild('newskilladded', { read: ElementRef }) newskilladdedRef!: ElementRef;
  dropdownOpen = false;
  searchTerm: string = '';

  constructor(
    private router: Router,
    private store: Store<IAppState>,
    private userService: UserService,
    private companyService: CompanyService,
    private toastService: MessageService,
    private commonService: CommonService,
    private jobPostService: PostJobService,
    private newSkillUtilService: NewSkillUtilService,
    private loadingService: LoadingSpinnerService
  ) { }
  ngAfterViewInit(): void {
    this.createCompanyUserForm.controls.yearsOfExperience.setValue(0);
    this.createCompanyUserForm.controls.monthsOfExperience.setValue(0);
  }

  ngOnInit() {

    this.obs = this.createCompanyUserForm?.controls['address']?.valueChanges
    .pipe(debounceTime(500))
    .subscribe((data: any) => {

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
      this.calculateYearsOfExpInMonths(this.createCompanyUserForm.controls.yearsOfExperience.value, this.createCompanyUserForm.controls.monthsOfExperience.value);
    } else {
      skills = {
        userProfileID: 0,
        skillID: this.createCompanyUserForm.controls.userSkills.value,
        yearsOfExperience:
          this.calculateYearsOfExpInMonths(this.createCompanyUserForm.controls.yearsOfExperience.value, this.createCompanyUserForm.controls.monthsOfExperience.value),
        modifiedBy: null,
        modifiedDate: null,
        isActive: true,
      };
      this.userSkills.push(skills);
    }
    this.createCompanyUserForm.controls.userSkills.reset();
    this.createCompanyUserForm.controls.yearsOfExperience.setValue(0);
    this.createCompanyUserForm.controls.monthsOfExperience.setValue(0);
  }

  removeSkill(skill: any) {
    this.userSkills = this.userSkills.filter(
      (skills) => skills.skillID !== skill.skillID
    );
  }

  onSave() {
    //uncomment
    if (this.isVerified == 'notverified') {
      this.toastService.add({
        severity: 'error',
        summary: 'Verification',
        detail: 'Please verify your Mobile number before proceeding further.',
        life: 3000
      });
      return
    }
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
    this.createCompanyUserForm.controls.postalCode.setValue('')
  }

  setCities(stateId: number | null): void {
    this.cities = this.masterData?.cities
      ?.filter((s: any) => s.stateID === stateId)
      ?.sort((a: any, b: any) => a.cityName.localeCompare(b.cityName));
  }

  updateValue(e: any) {
    this.selectedCountryName = e?.countryName;
    if (!e.validNumber)
      this.isVerified = '';
    const checkPrevSetMobile = this.createCompanyUserForm?.get('phoneNumber')?.value;
    this.createCompanyUserForm?.get('phoneNumber')?.setValue(e.number);
    this.createCompanyUserForm?.get('phoneISDCode')?.setValue(e.countryCode.substring(1));
    this.selectedCountry = e.countryCode.substring(1);
    this.number = e.countryCode + '-' + e.number;
    this.isPhoneValid = e.validNumber;
    if(e.countryCode == '+91'){
      this.isVerified = ''
      this.isCanada = false;
    }else if(this.selectedCountryName !== "United States"){
      this.isCanada = true;
    }else{
      this.isCanada = false;
    }
  }

  handleFileUpload(event: any) {
    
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
    
    this.createCompanyUserForm.get('countryID')?.setValue(this.loginData?.countryID)
    this.createCompanyUserForm.get('stateID')?.setValue(null)
    this.createCompanyUserForm.get('cityID')?.setValue(null)
    this.createCompanyUserForm.get('postalCode')?.setValue(null)
    this.loadingService.showLoading();
    try {
      let result = await lastValueFrom(
        this.companyService.getPlaceDetailLocal(
          this.currentSelectedLocation.place_id
        )
      );
    this.showSuggestionDropdown = false
    this.currentSelectedLocation = result?.result
    this.createCompanyUserForm.get('address')?.setValue(result?.result?.name)

    let temp = result?.result
    let countryListTemp: any = this.masterData?.countries
    let selectedCountry: any;
  
    temp.address_components.forEach((e: any) => {
      if (e?.types?.includes("country")) {
        selectedCountry = countryListTemp.filter((daat: any) => {
          return daat.countryName.toLowerCase() == e?.long_name.toLowerCase()
        })
        if (selectedCountry.length > 0) {
          this.createCompanyUserForm.get('countryID')?.setValue(selectedCountry[0]?.countryID)
          this.setStates(selectedCountry[0]?.countryID)
        }
      }
    })

    let stateListTemp: any = this.masterData?.states?.filter((dat: any) => {
      return dat?.countryID == selectedCountry[0]?.countryID
    })

    let selectedState: any
    temp.address_components.forEach((e: any) => {
      if (e?.types && e?.types?.includes("administrative_area_level_1")) {
        selectedState = stateListTemp.filter((daat: any) => {
          return daat.stateName.toLowerCase() == e?.long_name.toLowerCase()
        })
        

        if (selectedState.length > 0) {
          this.createCompanyUserForm.get('stateID')?.setValue(selectedState[0].stateID)
          this.setCities(selectedState[0].stateID)
        }
      }
    })

    let cityList: any = this.masterData?.cities?.filter((dat: any) => {
      return dat?.stateID == selectedState[0]?.stateID
    })

    

    let selectedCity: any
    for (const e of temp.address_components) {
      if (e?.types && (e?.types?.includes("administrative_area_level_2") || e?.types?.includes("administrative_area_level_3") || e?.types?.includes("locality"))) {
        selectedCity = cityList.filter((data: any) => {
          return data.cityName.toLowerCase() == e?.long_name.toLowerCase();
        });
        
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

  } catch {}
  finally {
    this.loadingService.hideLoading()
  }


  }

  async serachLocations(data: any) {
    
    if (!data) return
    let result = await lastValueFrom(this.companyService.searchLocationsLocal(data.replace(/,/g, '%2c').replace(/ /g, '%20')))
    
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
  calculateYearsOfExpInMonths(years: any, months: any) {
    if (years === undefined) {
      return '';
    }
    return (years * 12) + months;
  }
  applyMonthsToYearAndMonths(year: any): string {
    if (year === undefined) {
      return '';
    }
    if (typeof year === 'string' && (year.includes('yr') || year.includes('month'))) {
      return year;
    }
    if (year !== null) {
      const months = year;
      const years = Math.floor(months / 12);
      const remainingMonths = months % 12;

      let result = '';
      if (years > 0) {
        result += `${years} yr${years !== 1 ? 's' : ''}`;
      }
      if (remainingMonths > 0) {
        result += (result ? ' ' : '') + `${remainingMonths} month${remainingMonths !== 1 ? 's' : ''}`;
      }
      return result || '0 yrs 0 months';
    }
    return year;
  }

  onMobileVerified(status: boolean) {
    this.isVerified = status ? 'verified' : 'notverified';
  }
  
   onDropdownOpen(): void {
        setTimeout(() => {
          this.dropdownOpen = true;
        }, 0);
      }
  
      onFilter(event: any): void {
        this.searchTerm = event?.filter || '';
      }
    
  
      @HostListener('document:click', ['$event'])
      async onOutsideClick(event: MouseEvent): Promise<void> {
        const targetElement = event.target as HTMLElement;
      
        const isInsideDropdown =
          this.newskilladdedRef?.nativeElement.contains(targetElement) ||
          !!targetElement.closest('p-dropdown');            
  
        if (!isInsideDropdown && this.dropdownOpen) {
          this.dropdownOpen = false;
          await this.onDropdownClose(this.createCompanyUserForm);
        }
      }
      
      onDropdownClose(targetFormGroup: FormGroup): void {
        const search = (this.searchTerm || '').trim();
        if (!search) return;
      
        const alreadyExists = this.masterData.skills?.some(
          (s: ISkill) => s.skillName.toLowerCase() === search.toLowerCase()
        );
      
        if (!alreadyExists) {
          this.addNewSkill(search, targetFormGroup).then(() => {
            this.searchTerm = '';
          }).catch(() => {
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: 'Failed to add skill.',
              life: 3000
            });
          });
        }
      }

      
      
      addNewSkill(searchedSkill: string, targetFormGroup: FormGroup): Promise<void> {
        return new Promise((resolve, reject) => {
          if (!searchedSkill || !searchedSkill.trim()) return resolve();
      
          const lowerSearched = searchedSkill.trim().toLowerCase();
          const alreadyExists = this.masterData?.skills?.some(
            (skill: ISkill) => skill.skillName.trim().toLowerCase() === lowerSearched
          );
      
          if (alreadyExists) return resolve();
      
          this.loadingService.showLoading();
      
          const payload = {
            skillName: searchedSkill,
            skillCategoryID: 0,
            createdBy: this.loginData?.email || 'system',
          };
      
          this.jobPostService.getAddSkill(payload).subscribe({
            next: (response) => {
              if (response?.success) {
                this.commonService.getMasterData().subscribe({
                  next: (masterData: any) => {
                    this.store.dispatch(loadMasterDataAction({ masterData }));
                    this.loadingService.hideLoading();
      
                    setTimeout(() => {
                      const matchedSkill = masterData?.skills?.find(
                        (e: any) =>
                          e.skillName.trim().toLowerCase() === searchedSkill.trim().toLowerCase()
                      );
      
                      if (!matchedSkill) {
                        this.toastService.add({
                          severity: 'error',
                          summary: 'Error',
                          detail: 'Skill not found in updated master data.',
                        });
                        return reject();
                      }
      
                      targetFormGroup.get('userSkills')?.setValue(matchedSkill.skillID);
      
                      resolve();
                    }, 300);
                  },
                  error: () => {
                    this.loadingService.hideLoading();
                    this.toastService.add({
                      severity: 'error',
                      summary: 'Error',
                      detail: 'Failed to refresh master data.',
                    });
                    reject();
                  },
                });
              } else {
                this.loadingService.hideLoading();
                this.toastService.add({
                  severity: 'error',
                  summary: 'Error',
                  detail: response?.message || 'Add skill failed.',
                });
                reject();
              }
            },
            error: (error) => {
              this.loadingService.hideLoading();
              this.toastService.add({
                severity: 'error',
                summary: 'Error',
                detail: error?.error?.message || 'Failed to add skill.',
              });
              reject();
            },
          });
        });
      }

}
