import { Component, Inject, Input, PLATFORM_ID, ViewChild } from '@angular/core';
import { CompanyService } from '../../../company/services/company.service';
import { SuperAdminServiceService } from '../../super-admin-service.service';
import { ICompanyBenefit, IWorkplace } from '../../../company/job-post/models/post-job.model';
import { ICurrentUser } from '../../../../core/interfaces/current-user';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { UserService } from '../../../../shared/services/user.service';
import { ILocation } from '../../../../shared/models/shared.models';
import { ICountry, IMasterData} from '../../../../shared/models/master-data.model';
import { getDefaultMasterData, IMasterDataState } from '../../../../core/store/master-data/master-data.state';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { combineLatest, debounceTime, map, Subscription, takeWhile } from 'rxjs';
import { IAppState } from '../../../../core/store/core.state';
import { select, Store } from '@ngrx/store';
import { selectLoggedInUser } from '../../../../core/store/core.selectors';
import { selectMasterData } from '../../../../core/store/master-data/master-data.selectors';
import { ActivatedRoute } from '@angular/router';
import { HeaderNavbarComponent } from '../../../../shared/components/layout/header-navbar/header-navbar.component';
import { CommonService } from '../../../../shared/services/common.service';
import { response } from 'express';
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
  @ViewChild(HeaderNavbarComponent, { static: false }) headerCompnent!: HeaderNavbarComponent
  @Input() jobPostID?: string;
  @Input() companyID?: string;
  @Input() userID?: string;
  @Input() jobPostCode?: string;
  activeTabIndex = 0
  activeTab = 0;
  loginData: any;
  compantId: any;
  currentCompany!: any;
  locations: ILocation[] = [];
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

  fetchedData: any;
  imageEdited: boolean = false
  benefitEditID: number = 0;
  filter: boolean = false;
  masterData: IMasterData | IMasterDataState | null = getDefaultMasterData();
  showSuggestionDropdown = false;
  countryId: number = 0;
  isAlive = true;
  statistics: any = null;
  accountDetails:any ;
  companyLogoUrl: any;
  validImage: boolean = false;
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
    dummy: `/assets/app-images/dummy-user.png`,
    nodata: `/assets/app-images/nodata.png`,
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
  dummyImageUrl = '../../../../assets/icons/default-profile.svg';

  constructor(
    private store: Store<IAppState>,
    private companyService: CompanyService,
    private superAdminServiceService: SuperAdminServiceService,
    private toastService: MessageService,
    private userService: UserService,
    private loadingService: LoadingSpinnerService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private CommonService: CommonService,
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
      this.loadingService.showLoading();
    this.activatedRoute.queryParams.subscribe((params) => {
      console.log('params', params);
      this.companyID = params['companyID'] || null;
      if (this.companyID) {
        this.getcompany(this.companyID);
        this.getStatistic(this.companyID);
        this.getAccountDeatails(this.companyID);
      } else {
        console.error('Company ID is missing in query parameters.');
      }
    });
  }
  getcompany(companyID: string): void {
    this.loadingService.showLoading()
    const companyIDNumber = Number(companyID);
    this.loadingService.showLoading();
    this.companyService.getcompany(companyIDNumber).subscribe({
      next: (response: any) => {
        this.loadingService.hideLoading();
        this.currentCompany = response.data;
        this.locations = response.companyLocations
        this.companyBenefits =  [...response.data.companyBenefits];
        this.updateLocation();
        this.fetchedData = response.data.companyLogo
        console.log("res", response)

        if (this.currentCompany?.companyLogo) {
          this.CommonService.getFiles(this.fetchedData).subscribe({
            next: (res: Blob) => {
              const url = URL.createObjectURL(res);
              const img = new Image();
              img.src = url;
              img.onload = () => {
                this.companyLogoUrl = url;
                console.log(" this.userImageUrl", this.companyLogoUrl)
                this.loadingService.hideLoading();
              };
              this.validImage = true;
              img.onerror = () => {
                this.validImage = false;
                URL.revokeObjectURL(url);
                this.loadingService.hideLoading();
              };
            }, error: (err: Error) => {
              this.validImage = false;
              this.loadingService.hideLoading();
            }
          })
        }
        

      }
    })
  }
  updateLocation() {
    let temp = [...this.currentCompany.companyLocations];
    this.locations = temp.filter((e: any) => !e?.isDeleted);
  }
  getStatistic(companyId: string | undefined | null): void {
    if (!companyId) {
      console.warn('Company ID is missing. Cannot fetch statistics.');
      return;
    }
    this.superAdminServiceService.getStatisticsData(companyId).subscribe({
      next: (response: any) => {
        this.statistics = response.data
      },
      error: (error: any) => {
        console.error('Error fetching statistics:', error);
      }
    })
  }
  getAccountDeatails(companyId: string | undefined | null): void {
    if (!companyId) {
      console.warn('Company ID is missing. Cannot fetch account details.');
      return;
    }
    this.superAdminServiceService.getAccountDetails(companyId).subscribe({
      next: (response: any) => {
        this.accountDetails = response.data
      },
      error: (error: any) => {
        console.error('Error fetching account details:', error);
      }
    })
  }

  loadCompanyData(companyID: string): void {
    console.log(`Loading data for company ID: ${companyID}`);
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
            life: 5000
          });
          this.imageEdited = false;
          this.ngOnInit();
        } else {
          this.toastService.add({
            summary: 'Company Profile',
            severity: 'success',
            detail: res.message,
            life: 5000
          });
        }
      },
      error: (error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          summary: 'Login Failed',
          severity: 'error',
          detail: this.userService.getErrorMassage(),
          life: 5000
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
  back() {
    window.history.back();
  }

}
