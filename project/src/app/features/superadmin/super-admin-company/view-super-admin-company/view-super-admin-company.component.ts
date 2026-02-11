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
      this.companyID = params['companyID'] || null;
      if (this.companyID) {
        this.getcompany(this.companyID);
        this.getStatistic(this.companyID);
        this.getAccountDeatails(this.companyID);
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

        if (this.currentCompany?.companyLogo) {
          this.CommonService.getFiles(this.fetchedData).subscribe({
            next: (res: Blob) => {
              const url = URL.createObjectURL(res);
              const img = new Image();
              img.src = url;
              img.onload = () => {
                this.companyLogoUrl = url;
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
      return;
    }
    this.superAdminServiceService.getStatisticsData(companyId).subscribe({
      next: (response: any) => {
        this.statistics = response.data
      },
      error: (error: any) => {
        // Error handled silently
      }
    })
  }
  getAccountDeatails(companyId: string | undefined | null): void {
    if (!companyId) {
      return;
    }
    this.superAdminServiceService.getAccountDetails(companyId).subscribe({
      next: (response: any) => {
        this.accountDetails = response.data
      },
      error: (error: any) => {
        // Error handled silently
      }
    })
  }

  loadCompanyData(companyID: string): void {
    // Method placeholder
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
  formatDate(date: string | Date | null | undefined): string {
    if (!date) {
      return 'N/A';
    }
    try {
      const dateObj = typeof date === 'string' ? new Date(date) : date;
      if (isNaN(dateObj.getTime())) {
        return 'N/A';
      }
      return dateObj.toLocaleDateString('en-US', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return 'N/A';
    }
  }
  back() {
    window.history.back();
  }

  getCreditUsageByFeature(): any[] {
    if (!this.accountDetails) return [];
    // Handle both camelCase and PascalCase property names
    return this.accountDetails.creditUsageByFeature || this.accountDetails.CreditUsageByFeature || [];
  }

  getFeaturePointsUsed(feature: any): number {
    // Handle both camelCase and PascalCase, and ensure 0 is returned (not treated as falsy)
    const pointsUsed = feature?.pointsUsed ?? feature?.PointsUsed ?? 0;
    return pointsUsed;
  }

  getFeatureUsageCount(feature: any): number {
    // Handle both camelCase and PascalCase, and ensure 0 is returned (not treated as falsy)
    const usageCount = feature?.usageCount ?? feature?.UsageCount ?? 0;
    return usageCount;
  }

  getFeatureUsagePercentage(feature: any): string {
    const pointsUsed = this.getFeaturePointsUsed(feature);
    const totalUsed = this.accountDetails?.creditsUsed ?? this.accountDetails?.CreditsUsed ?? 0;
    
    if (totalUsed === 0) {
      return '0.0% of total usage';
    }
    
    const percentage = (pointsUsed / totalUsed) * 100;
    return `${percentage.toFixed(1)}% of total usage`;
  }

  getFeatureCostPerUse(feature: any): number {
    return feature?.costPerUse ?? feature?.CostPerUse ?? 0;
  }

  getFeatureAveragePoints(feature: any): string {
    const avg = feature?.averagePointsPerUse ?? feature?.AveragePointsPerUse ?? 0;
    // Match calculation format: PointsUsed / UsageCount (same as backend)
    if (avg > 0) {
      return avg.toFixed(2);
    }
    return '0.00';
  }

  getSubscriptionPlanDetails(): any {
    return this.accountDetails?.subscriptionPlanDetails || this.accountDetails?.SubscriptionPlanDetails;
  }

  getDaysRemaining(): number {
    const details = this.getSubscriptionPlanDetails();
    return details?.daysRemaining ?? details?.DaysRemaining ?? 0;
  }

  getAutoRenewal(): boolean {
    const details = this.getSubscriptionPlanDetails();
    return details?.autoRenewal ?? details?.AutoRenewal ?? false;
  }

  getOnHold(): boolean {
    const details = this.getSubscriptionPlanDetails();
    return details?.onHold ?? details?.OnHold ?? false;
  }

  getFeaturePercentage(feature: any): number {
    const pointsUsed = this.getFeaturePointsUsed(feature);
    const totalUsed = this.accountDetails?.creditsUsed ?? this.accountDetails?.CreditsUsed ?? 0;
    
    if (totalUsed === 0) {
      return 0;
    }
    
    return (pointsUsed / totalUsed) * 100;
  }

  getFeatureColor(index: number): string {
    const colors = [
      '#22BD52', // Green
      '#3B82F6', // Blue
      '#F59E0B', // Amber
      '#8B5CF6', // Purple
      '#EC4899', // Pink
      '#10B981', // Emerald
      '#F97316', // Orange
      '#06B6D4', // Cyan
    ];
    return colors[index % colors.length];
  }

  // Get activity name - use FeatureName to match terminology from credit-point component's Activity column
  // The credit-point component shows ProvidedServiceName which corresponds to FeatureName in the account details
  getActivityName(activity: any): string {
    // Use FeatureName directly (matches the terminology used in credit-point component's Activity column)
    // FeatureName comes from the backend and maps to the same service names shown in credit-point usage
    return activity.featureName || activity.FeatureName || activity.featureCode || activity.FeatureCode || 'Unknown Activity';
  }
  onBack() {
    window.history.back();
  }

}
