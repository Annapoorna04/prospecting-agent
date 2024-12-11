import { booleanAttribute, Component, Inject, Input, PLATFORM_ID, ViewChild } from '@angular/core';
import { Injectable } from '@angular/core';
import { CompanyService } from '../../../company/services/company.service';
import { SuperAdminServiceService } from '../../super-admin-service.service';
import { INPUT } from '@mobiscroll/angular-ivy/dist/js/core/util/events';
import { JobPostService } from '../../../company/job-post/job-post.service';
import { ICompanyBenefit, IWorkplace } from '../../../company/job-post/models/post-job.model';
import { ICurrentUser } from '../../../../core/interfaces/current-user';
import { IEditCompanyFormGroup } from '../../../company/models/company.model';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { OtpVerificationService } from '../../../../shared/components/otp-verification/otp-verification.service';
import { MessageService } from 'primeng/api';
import { UserService } from '../../../../shared/services/user.service';
import { environment } from '../../../../../environments/environment';
import { ILocation } from '../../../../shared/models/shared.models';
import { ICity, ICountry, IMasterData, IState } from '../../../../shared/models/master-data.model';
import { getDefaultMasterData, IMasterDataState } from '../../../../core/store/master-data/master-data.state';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { combineLatest, debounceTime, lastValueFrom, map, Subscription, takeWhile } from 'rxjs';
import { IAppState } from '../../../../core/store/core.state';
import { select, Store } from '@ngrx/store';
import { selectLoggedInUser } from '../../../../core/store/core.selectors';
import { selectMasterData } from '../../../../core/store/master-data/master-data.selectors';
import { NavigationExtras, NavigationStart, Router,Event, ActivatedRoute } from '@angular/router';
import { HeaderNavbarComponent } from '../../../../shared/components/layout/header-navbar/header-navbar.component';
import { CommonService } from '../../../../shared/services/common.service';
import { response } from 'express';
import { number } from 'card-validator';

export interface SubscribedSuperAdminPayload {
  searchParameter: string;
  startDate: string;
  endDate: string;
  status: [],
  planType: [],
  sortByNew: true;
  pageOffSet: number;
  pageSize: number;
}
@Component({
  selector: 'hb-view-super-admin-company',
  templateUrl: './view-super-admin-company.component.html',
  styleUrl: './view-super-admin-company.component.scss'
})
export class ViewSuperAdminCompanyComponent {
  @ViewChild(HeaderNavbarComponent, { static: false }) headerCompnent!:HeaderNavbarComponent
  @Input() jobPostID?: string;
  @Input() companyID?: string;
  @Input() userID?: string;
  @Input() jobPostCode?: string;
  private routerSubscription?: Subscription;
  activeTabIndex = 0
  activeTab = 0;
  loginData: any;
  currentCompany!: any;
  workPlaceTypes: IWorkplace[] = [];
  locations: ILocation[] = [];
  states?: IState[] = [];
  jobPostData: any;
  isVerified = '';
  message: string = '';
  editOnly: boolean = false;
  benefitFormGroup = new FormGroup({
    benefitID: new FormControl(0),
    benefitName: new FormControl('', [Validators.required]),
    benefitDescription: new FormControl('', [Validators.required]),
    status: new FormControl(false),
    isDeleted: new FormControl(false),
  });
  locationToDelete: any;
  selectedCountry: any;
  mode: string = '';
  fetchedData:any;
  imageEdited: boolean = false
  cities?: ICity[] = [];
  showCompanyBenefitsModal: boolean = false;
  showLocations = false;
  benefitEditID: number = 0;
  filter: boolean = false;
  benefitDeleteID: number = 0;
  locationEditID: number = 0;
  locationDeleteID: number = 0;
  editCompanyProfileForm!: FormGroup<IEditCompanyFormGroup>;
  masterData: IMasterData | IMasterDataState | null = getDefaultMasterData();
  basicDetailsModalDisplay: boolean = false;
  accountDetailsModalDisplay: boolean = false;
  additionalDetailsModalDisplay: boolean = false;
  showSuggestionDropdown = false;
  deleteModal: boolean = false;
  benefitToDelete: any;
  countryId: number = 0;
  isAlive = true;
  companyLogoUrl: any;
  validImage: boolean = false;
  locationSuggestionList: any = [];
  clonedCompanyDetails: any;
  currentSelectedLocation: any;
  isdCodes?: ICountry[] = [];
  obs: Subscription = new Subscription();
  companyLogo = {
    companyLogo: 'dGVzdA==',
    companyLogoFileType: 'png',
  };
  companyBenefits: ICompanyBenefit[] = [];
  images = {
    dummy: `${environment.imageSrc}/dummy-user.png`,
    nodata: `${environment.imageSrc}/nodata.png`,
  };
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
  

  currentUser!: ICurrentUser | null;
  masterMapData: any = {};
  jobDataMap: { [key: string]: { [key: number]: string } } = {
    payScalePeriodsMap: {
      1: 'Daily',
      2: 'Hourly',
      3: 'Weekly',
      4: 'Monthly',
      5: 'Annually'
    },
    joiningPeriodsMap: {
      1: 'Immediate',
      2: '15 days',
      3: '1 month',
      4: '2 month',
      5: '3 month'
    },
  }

  
  dummyImageUrl = '../../../../assets/icons/default-profile.svg';
  
  constructor( 
    private store: Store<IAppState>,
    private companyService: CompanyService,
    private superAdminServiceService: SuperAdminServiceService,
    private jobPostService: JobPostService,
    private otpVerificationService: OtpVerificationService,
    private toastService: MessageService,
    private userService :UserService,
    private loadingService: LoadingSpinnerService,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
    private CommonService : CommonService,
    private activatedRoute: ActivatedRoute,
    
  ) { }
  ngOnInit(): void {
    this.obs = this.locationFormGroup?.controls['streetAddress']?.valueChanges
      .pipe(debounceTime(500))
      .subscribe((data: any) => {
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
          this.currentUser = user;
          this.masterData = masterData;
        })
      )
      .subscribe();
// this.loginData = this.userService.getLoginData();
//     this.companyService.getcompany(this.loginData.companyID).subscribe({
//       next: (response) => {
//         if (response.success) {
//           this.loadingService.hideLoading();
//           this.currentCompany = response.data;
//           this.companyBenefits = [...response.data.companyBenefits];
//           this.updateLocation();
//           this.currentCompany.companyLogoUrl = this.companyLogoUrl;
//           if(response?.data?.companyLogo){
//             let userData = JSON.parse(localStorage.getItem('loginData') || '{}');
//             userData.companyLogoPath = response?.data?.companyLogo;
//             localStorage.setItem('loginData', JSON.stringify(userData));
//             this.headerCompnent.setUserImage();
//             this.CommonService.getFiles(response?.data?.companyLogo).subscribe({
//               next: (res: Blob) => {
//                 const url = URL.createObjectURL(res);
//                 const img = new Image();
//                 img.src = url;
//                 img.onload = () => {
//                   this.companyLogoUrl = url;
//                 };
//                 this.validImage = true;
//                 img.onerror = () => {
//                   this.validImage = false;
//                   URL.revokeObjectURL(url); 
//                 };
//               }, error: (err: Error) => {
//                 this.validImage = false;
//               }
//             })
//           } else {
//             this.validImage = false;
//           }
//           this.clonedCompanyDetails = JSON.parse(
//             JSON.stringify(this.currentCompany)
//           );
//           this.editCompanyProfileForm =
//             this.companyService.createEditProfileFormGroup(
//               this.currentCompany,
//               this.currentUser
//             );

//           this.countryId = this.loginData?.countryID ?? 0;
//           this.isdCodes =
//             this.masterData?.countries?.filter((c) => c.isActive)?.sort() ?? [];
//           this.isdCodes.sort((a, b) => (a.isdCode ?? 0) - (b.isdCode ?? 0));
//           this.setStates(response.data.countryId);
//           this.isImageValid(`${this.companyLogoUrl}`).then((e: any) => {
//             this.validImage = e;
//           });

//           this.loginData.mobile = this.currentCompany.phone;
//           if (!!this.loginData?.mobile) {
//             const codenmobile = this.currentCompany?.phone?.split('-');
//             const mblno = codenmobile[1];
//             const isdcode = this.currentCompany?.phone?.startsWith('+')
//               ? codenmobile[0].slice(1)
//               : codenmobile[0];
//             this.selectedCountry = isdcode;
//             this.editCompanyProfileForm?.controls?.basicDetails.patchValue({
//               phoneNumber: mblno,
//               phoneISDCode: isdcode,
//             });
//           }
//         }
//       },
//       error: (error) => {
//         this.loadingService.hideLoading();
//         this.toastService.add({
//           summary: 'Error - View Profile',
//           severity: 'error',
//           detail: this.userService.getErrorMassage(),
//         });
//       },
//     });
//     if (this.currentUser?.userType == 'COMPANY_ADMIN') {
//       this.editOnly = true;
//     } else {
//       this.editOnly = false;
//     }
     

    this.activatedRoute.queryParams.subscribe((params) => {
      this.companyID = params['companyID'] || null;
      if (this.companyID) {
        this.getcompany(this.companyID);
      } else {
        console.error('Company ID is missing in query parameters.');
      }
    });
  }
  getcompany(companyID: string):void {
    const companyIDNumber = Number(companyID);
    this.companyService.getcompany(companyIDNumber).subscribe({next:(response:any)=>{
      this.currentCompany = response.data;
      this.fetchedData = response.data.companyLogo
      console.log("res",response)
      
      if(this.currentCompany?.companyLogo){
        // this.currentCompany = this.mapResponseToSubCompanyList(data);
        this.CommonService.getFiles(this.fetchedData).subscribe({
          next: (res: Blob) => {
            const url = URL.createObjectURL(res);
            const img = new Image();
            img.src = url;
            img.onload = () => {
              this.companyLogoUrl = url;
              console.log(" this.userImageUrl", this.companyLogoUrl)
            };
            this.validImage = true;
            img.onerror = () => {
              this.validImage = false;
              URL.revokeObjectURL(url); 
            };
          }, error: (err: Error) => {
            this.validImage = false;
          }
        })
      }
    }})
  }
  // getRegistercomapny(){
  //   this.companyService.getRegisterAdminProfile().subscribe({next:(response:any)=>{
  //     this.currentCompany = response.data
  //   }})
  // }
  loadCompanyData(companyID: string): void {
    console.log(`Loading data for company ID: ${companyID}`);
    // API call to fetch company data goes here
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
        this.imageEdited = true;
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

  updateLocation() {
    let temp = [...this.currentCompany.companyLocations];
    this.locations = temp.filter((e: any) => !e?.isDeleted);
  }
  
  getJobPostDetails() {
    if (this.jobPostID) {
    this.jobPostService.getJobPostByJobPostId(Number(this.jobPostID)).subscribe((data) => {
      this.jobPostData = data;
    });
  } else {
    console.log('JobPostID is undefined');
  }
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
  toggleAccountDetailsModal() {
    this.accountDetailsModalDisplay = !this.accountDetailsModalDisplay;
  }
  addlocationmodal() {
    this.filter = true;
    this.showLocations = true;
  }
  toggleBasicDetailsModal() {
    this.basicDetailsModalDisplay = !this.basicDetailsModalDisplay;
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
  openLocationModal(mode: string, location?: any, index?: number) {
    this.addlocationmodal();
    this.mode = mode;
    if (mode === 'edit') {
      this.locationEditID = index || 0;
      this.locationFormGroup.patchValue(location);
      this.setStates(location.countryID);
    }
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
  setCities(stateId: number | null): void {
    this.cities = this.masterData?.cities
      ?.filter((s) => s.stateID === stateId)
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName));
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
        },
        (error) => {
          this.toastService.add({
            summary: 'Mobile Verification',
            severity: 'error',
            detail: `Error ${this.userService.getErrorMassage()}`,
          });
        }
      );
    }
  }
  removeLocation(location: ILocation, index: number): void {
    this.deleteModal = true;
    this.message = 'Do you really want to delete this location?';
    this.locationToDelete = location;
    this.locationDeleteID = index;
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
  

  
  loadSubscribedCompanies(): void {
   
    
  }
  changeIndex(index:any){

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
  replaceUnderScore(value: any) {
    value = value?.replace(/_/g, ' ');
    return value?.toLowerCase().replace(/\b[a-z]/g, function (letter: any) {
      return letter.toUpperCase();
    });
  }
  getWorkPlace(workID: number) {
    return this.workPlaceTypes?.find(w => w.workplaceCode === workID)?.workplaceType ?? '';
  }
  checkRole(){
    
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
  deleteBenefit(benefit: ICompanyBenefit, index: number) {
    this.deleteModal = true;
    this.benefitToDelete = benefit;
    this.benefitDeleteID = index;
    this.message = 'Do you really want to delete this benefit?';
  }

  mapResponseToSubCompanyList(res: any): any[] {
    const companyProfiles = res?.data?.companyProfiles || [];
    return companyProfiles.map((profile: any) => ({
      id: profile.companyID || 0,
      logo: profile.companyLogo
        ? `path-to-your-base-url/${profile.companyLogo}`
        : '../../../../assets/icons/logo-1 1.svg',
      name: profile.companyName || 'Unknown Company',
      email: profile.email || 'Email Not Available',
      registrationDate: profile.registeredDate || null,
      paymentDate: profile.paymentDate || null,
      plan: profile.currentPlan || 'No Plan Available',
      status: profile.status || 'Unknown Status',
      location: profile.address || 'Location Not Available',
    }));
  }
  mapResponseToRegisterCompanyList(res: any): any[] {
    const companyProfiles = res?.data?.companyProfiles || [];
    return companyProfiles.map((profile: any) => ({
      id: profile.companyID || 0,
      logo: profile.companyLogo || '../../../../assets/icons/logo-1 1.svg',
      name: profile.companyName || 'Unknown Company',
      registrationDate: profile.registeredDate
        ? this.formatDate(profile.registeredDate)
        : 'N/A',
      plan: profile.currentPlan || 'N/A',
      location: profile.address || 'Location Not Available',
    }));
  }
  private formatDate(dateString: string): string {
    if (!dateString) {
      return 'Date Not Available'; // Handle missing dates gracefully
    }
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  
  }
  back(){
    window.history.back();
  }

}
