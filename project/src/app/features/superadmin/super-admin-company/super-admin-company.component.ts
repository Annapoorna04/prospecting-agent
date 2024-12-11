import { Component, OnInit } from '@angular/core';
import { SuperAdminServiceService } from '../super-admin-service.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { Router } from '@angular/router';
import { ActivatedRoute } from '@angular/router';
import { CompanyService } from '../../company/services/company.service';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { UserService } from '../../../shared/services/user.service';
import { filter } from 'rxjs';
import { CommonService } from '../../../shared/services/common.service';
import { environment } from '../../../../environments/environment';

interface SuperAdminCompany {
  company: string;
  logoUrl: string;
  registrationDate: Date;
  paymentDate: Date;
  location: string;
  plan: 'Free' | 'Basic' | 'Premium';
  status: 'Active' | 'Inactive';
}
interface FilterParametersComapnyDashboard {
  searchParameter: string;
  startDate: Date | any;
  endDate: Date | any;
  status: [boolean] ;
  planType: string[];
  pageOffSet: number;
  pageSize: number;
  sortByNew: boolean;
  companyID: number;

}
interface FilterParametersRegisteredComapnyDashboard{
  searchParameter :string;
  startDate: Date | any;
  endDate : Date| any;
  status:[boolean];
  planType: string [];
  sortByNew:boolean;
  pageOffSet: number;
  pageSize: number;
}

export interface SubscribedSuperAdminResponse {
  success: boolean;
  statusCode: number;
  data: {
    companyProfiles: [];
    companyStatusCount: [
      {
        companyStatus: string;
        count: number;
      }
    ],
    planTypeCount: PlanType[],
    totalPages: number;
    totalRecords: number;
  },
  message: string;
}

interface PlanType {
  planType: number;
  count: number;
}
interface CompanyProfile {
  companyID: number;
  companyName: string;
  currentPlan: string;
  status: string;
  address: string;
  companyLogoPath: string;
  paymentDate: string;
  registeredDate: string;
}

export interface SubscribedSuperAdminPayload {
  searchParameter: string;
  startDate: any;
  endDate: any;
  status: boolean[],
  planType: any[],
  sortByNew: boolean;
  pageOffSet: number;
  pageSize: number;
}
export interface  RegisterCompanySuperAdminPayload {
  searchParameter: string;
  startDate: string;
  endDate: string;
  status: [true],
  planType: [],
  sortByNew: boolean;
  pageOffSet: number;
  pageSize: number;
}
export interface RegisterCompany {
  companyName: string;
  currentPlan: string;
  status: string;
  registeredDate: string;
  address: string;
  companyLogoPath: string;
}
export interface PaginatorEvent {
  first: number;
  rows: number;
  page: number;
  pageCount: number;
}
interface PlanTypeItem {
  planType: number | string; // Numeric ID from the API
  count: number;    // Count value
}

@Component({
  selector: 'hb-super-admin-company',
  templateUrl: './super-admin-company.component.html',
  styleUrl: './super-admin-company.component.scss'
})

export class SuperAdminCompanyComponent implements OnInit {
  filterPayload!: SubscribedSuperAdminPayload
  filterRegisteredPayload!:RegisterCompanySuperAdminPayload
  companyProfiles: any[] = [];
  totalPages: number = 0;
  totalRecords: number = 0;
  companyStatusCount: any[] = [];
  pageSizeOption: any[] = [
    { name: '10', value: 10 },
    { name: '20', value: 20 },
    { name: '30', value: 30 },
    { name: '40', value: 40 },
  ];
  sortByOption: any[] = [
    { name: 'Asc', value: 'asc' },
    { name: 'Desc', value: 'desc' },
  ];
  filterFormGroup: any;
  planTypeCount: any[] = [];
  first: number = 1;
  rows: number = 10;
  currentPage: any = 1
  pageOffSet: number = 1;
  pageSize: number = 10;
  activeIndex: number = 0;
  // selectedTabIndex: number = 0; 
  subscribedCompanyList: CompanyProfile[] = [];
  registeredCompanyList: CompanyProfile[] = [];
  // data: { searchParameter?: string } = {};
  registerPendingCompanyProfiles: any[] = [];
  loginData: any = '';
  userImageUrl: any;
  userProfile = {
    userProfile: "dGVzdA==",
    userProfileFileType: "png",
  }
  images = {
    dummy: `${environment.imageSrc}/dummy-user.png`,
    nodata: `${environment.imageSrc}/nodata.png`,
    user: `${environment.imageSrc}/userimage-new.png`,
  };
  registerPendingCompanyList: any[] = []; // Mapped list for display
  registerPendingTotalPages: number = 0; // Total pages for pagination
  registerPendingTotalRecords: number = 0; // Total records count
  isSubscription: boolean = true;
  isRegistration: boolean = false;
  superadmincompany: SuperAdminCompany[] = [];
  companyList: CompanyProfile[] = [];
  subCompanyList: any[] = [];
  subscribedList = [];
  registrationPendingList = [];

  checkedCompanyStatus: { [key: string]: boolean } = {};
  checkedPlanType: { [key: string]: boolean } = {};
  pageArray: Array<number> = [1];
  validImage = false;
  subscribeResponse: any;


  paginationArray: any[] = []
  interviewList: any = []
  currentDate: Date = new Date();
  typesTemp: any

  // filterParams!: FilterParametersComapnyDashboard;
  filterParamsRegister!: FilterParametersRegisteredComapnyDashboard;
  companyResponse: any;

  constructor(
    private superAdminServiceService: SuperAdminServiceService,
    private router: Router,
    private route: ActivatedRoute,
    public companySerice: CompanyService,
    private fb: FormBuilder,
    private toastService: MessageService,
    private userService: UserService,
    private loadingService: LoadingSpinnerService,
    private CommonService: CommonService,
  ) { 
    this.userImageUrl = this.images.dummy;
  }

  ngOnInit(): void {
    this.buildFilterPayload();
    this.buildRegisterPayload();

    // this.fetchCompanyProfiles();
    // this.fetchRegisterPendingCompanyProfiles();
    let data = localStorage.getItem('loginData');
    if (data) {
      this.loginData = JSON.parse(data);
    }
    // this.fetchAndMapPlanTypeCount();
    this.fetchCompanyData();
    this.filterFormGroup = this.fb.group({
      bulkAction: [''],
      pageSize: new FormControl(10),
      sortBy: new FormControl('asc') 
    });
  }

  onTabChange(event: any): void {
    this.activeIndex = event.index;
    this.buildRegisterPayload()
    
    this.fetchCompanyData();
  }

  fetchCompanyData(): void {
    console.log('this active', this.activeIndex)
    if (this.activeIndex === 0) {
      this.fetchCompanyProfiles();
    } else if (this.activeIndex === 1) {
      this.fetchRegisterPendingCompanyProfiles();
    }
  }

  buildFilterPayload() {
    this.filterPayload = {
      searchParameter: '',
      startDate: '',
      endDate: '',
      status: [true],
      planType: [],
      sortByNew: true,
      pageOffSet: 1,
      pageSize: 10
    }
    
    // this.initializeCheckedCompanyStatus();
  }
  buildRegisterPayload(){
    this.filterRegisteredPayload = {
      searchParameter: '',
      startDate: '',
      endDate: '',
      status: [true],
      planType: [],
      sortByNew: true,
      pageOffSet: 1,
      pageSize: 10
    }
  }
  // initializeCheckedCompanyStatus() {
  //   this.checkedCompanyStatus = {};
  //   this.companyStatusCount?.forEach(status => {
  //       this.checkedCompanyStatus[status.companyStatus] =true;
  //   });
  // }
  mapResponseTosubCompanyList(res: any): any[] {
    const companyProfiles = res?.data?.companyProfiles || [];
    return companyProfiles.map((profile: any) => ({
      id: profile.companyID || 0,
      logo: profile.companyLogoPath || '../../../../assets/icons/logo-1 1.svg',
      name: profile.companyName || 'Unknown Company', // Use companyName or default
      registrationDate: profile.registeredDate, // Format registration date
      paymentDate: profile.paymentDate, // Format payment date
      plan: profile.currentPlan, // Map plan type from subscriptionName
      status: profile.status, // Determine status from isActive
      // location: profile.location || 'Location Not Available', // Use provided location or default
    }));
  }

  mapResponseToRegisterCompanyList(res: any): any[] {
    const companyProfiles = res?.data?.companyProfiles || [];
    return companyProfiles.map((profile: any) => ({
      id: profile.companyID || 0,
      logo: profile.companyLogoPath || '../../../../assets/icons/logo-1 1.svg',
      name: profile.companyName || 'Unknown Company',
      registrationDate: profile.registeredDate
        ? this.formatDate(profile.registeredDate)
        : 'N/A',
      plan: profile.currentPlan || 'N/A',
      // paymentDate: profile.paymentDate, 
      status: profile.status,
      location: profile.address || 'Location Not Available',
    }));
  }

  onPageSubChange(e: any): void {
    console.log({ e })
    if (e.page + 1 !== this.pageOffSet || e.rows !== this.filterPayload.pageSize) {
      this.filterPayload.pageOffSet = e.page + 1;
      this.filterPayload.pageSize = e.rows;
      if (this.isSubscription) {
        this.fetchCompanyProfiles();
      } else if (this.isRegistration) {
        this.fetchRegisterPendingCompanyProfiles();
      }
    }

  }

  fetchCompanyProfiles(): void {
    this.loadingService.showLoading()
    const filters = { ...this.filterPayload };
    filters.startDate = filters.startDate ? this.formatDate(filters.startDate) : '';
    filters.endDate = filters.endDate ? this.formatDate(filters.endDate) : '';
    filters.searchParameter = filters.searchParameter?.trim();
    this.superAdminServiceService.getSuperAdminProfile(filters).subscribe({
      next: (response) => {
        this.toastService.add({
          summary: 'Success',
          severity: 'success',
          detail: 'Company data fetched successfully.',
        });
        this.subscribeResponse = response.data
        if (response.success && response.data) {
          this.companyProfiles = response.data.companyProfiles;
          this.totalPages = response.data.totalPages;
          this.totalRecords = response.data.totalRecords;
          this.companyStatusCount = response.data.companyStatusCount;
          this.planTypeCount = response.data.planTypeCount;
          // Map the respo  nse data to the desired format
          this.subCompanyList = this.mapResponseTosubCompanyList(response);
          this.subCompanyList.map((superData: any) => {
            if (superData?.logo) {
              this.CommonService.getFiles(superData?.logo).subscribe({
                next: (res: Blob) => {
                  const url = URL.createObjectURL(res);
                  const img = new Image();
                  img.src = url;
                  img.onload = () => {
                    superData.logo = url;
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
          })
        }
        this.loadingService.hideLoading()
      },
      error: (err) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: this.userService.getErrorMassage(),
        });
      },
    });
  }

  onCompanyNameClick(data: any): void {
    this.router.navigateByUrl(`superAdmin/company/view-superadmin-company?companyID=${data.id}`)
  }
  

  fetchRegisterPendingCompanyProfiles(): void {
    this.loadingService.showLoading();
    const filters = {...this.filterPayload};
    filters.startDate = filters.startDate ? this.formatDate(filters.startDate):'';
    filters.endDate = filters.endDate ? this.formatDate(filters.endDate):'';
    filters.searchParameter = filters.searchParameter?.trim();
    this.loadingService.showLoading();
    this.superAdminServiceService.getRegisterAdminProfile(filters).subscribe({
      next: (response) => {
        this.loadingService.hideLoading()
        console.log('Fetched Register Pending Companies:', response);
        if (response.success && response.data) {
          this.buildRegisterPayload();
          this.subscribeResponse = response.data;
          this.registerPendingCompanyList = this.mapResponseToRegisterCompanyList(response);
          this.registerPendingCompanyList.map((superData:any)=> {
            if(superData?.logo){
              this.CommonService.getFiles(superData?.logo).subscribe({
                next: (res: Blob) => {
                  const url = URL.createObjectURL(res);
                  const img = new Image();
                  img.src = url;
                  img.onload = () => {
                    superData.logo = url;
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
          })
          this.registerPendingCompanyProfiles = response.data.companyProfiles || [];
          this.companyStatusCount = response.data.companyStatusCount
          this.planTypeCount = response.data.planTypeCount
          this.registerPendingTotalPages = response.data.totalPages || 0;
          this.registerPendingTotalRecords = response.data.totalRecords || 0;
        }
        this.loadingService.hideLoading();
      },
      error: (err) => {
        console.error('Error fetching register pending profiles:', err);
        this.loadingService.hideLoading();
      },
    });
  }

  // getCompany(): void {
  //   const filters = { ...this.filterParams };
  //   filters.startDate = filters.startDate ? this.formatDate(filters.startDate) : '';
  //   filters.endDate = filters.endDate ? this.formatDate(filters.endDate) : '';
  //   filters.searchParameter = filters.searchParameter?.trim();
  //   this.loadingService.showLoading();
  //   this.superAdminServiceService.getSuperAdminProfile(this.filterPayload).subscribe({
  //     next: (response: any) => {
  //       if (response.success) {
  //         this.subscribeResponse = response.data;
  //         this.loadingService.hideLoading();
  //         // const { companyProfiles, companyStatusCount, planTypeCount } = response.data;
  //         this.buildFilterPayload()
  //         // this.registerPendingCompanyList = companyProfiles;
  //         this.subCompanyList = this.mapResponseTosubCompanyList(response);
  //         // this.registerPendingCompanyList = this.mapResponseToRegisterCompanyList(response);
  //         this.pageArray = Array.from(
  //           { length: response?.data?.totalPages },
  //           (_, i) => i + 1
  //         );

  //       } else {
  //         this.loadingService.hideLoading();
  //         this.toastService.add({
  //           summary: 'Error - Apply Filter',
  //           severity: 'error',
  //           detail: response.message,
  //         });
  //       }
  //     },
  //     error: () => {
  //       // Handle API error
  //       this.loadingService.hideLoading();
  //       this.toastService.add({
  //         summary: 'Error - Apply Filter',
  //         severity: 'error',
  //         detail: this.userService.getErrorMassage(),
  //       });
  //     },
  //   });
  // }

  onApplyFilterClick() {
    this.filterPayload.pageOffSet = 1
    if (this.activeIndex === 0) {
      this.fetchCompanyData();
    } else if (this.activeIndex === 1) {
      this.fetchRegisterPendingCompanyProfiles();
    }
  }

  onClearCompanyFilterClick() {
    this.loadingService.showLoading();

    // Reset company-related filters
    for (const planType of this.planTypeCount) {
      this.checkedPlanType[planType.planType] = false;
    }
    for (const companyStatus of this.companyStatusCount) {
      this.checkedCompanyStatus[companyStatus.companyStatus] = false;
    }
    // Reset pagination and call getCompany
    this.buildFilterPayload()
    this.fetchCompanyData();
  }


  onChangeCompanyStatus(companyStatus: any, event: Event) {
    // Update the checkbox state
    this.checkedCompanyStatus[companyStatus.companyStatus] = (event.target as HTMLInputElement).checked;

    // If the checkbox is checked, add the status to the filter parameters
    if ((event.target as HTMLInputElement).checked) {
      // Check if the status is Active or not, then map it to boolean
      const status = companyStatus.companyStatus === 'Active'; // Example: 'Active' -> true, 'Inactive' -> false
      this.filterPayload.status = [true];
    } else {
      // If unchecked, remove the status from the filter parameters
      const status = companyStatus.companyStatus === 'Inactive'; // Example: 'Active' -> true, 'Inactive' -> false
      this.filterPayload.status = [false];
    }
    const checkedStatuses = Object.keys(this.checkedCompanyStatus)
        .filter(key => this.checkedCompanyStatus[key]);
    this.filterPayload.status = checkedStatuses.length > 0 ? [true] : [false]; 
  }

  onChangePlanType(planType: any, event: Event) {
    this.checkedPlanType[planType.planType] = (event.target as HTMLInputElement).checked;

    if ((event.target as HTMLInputElement).checked) {
      this.filterPayload.planType.push(planType.planType);
    } else {
      this.filterPayload.planType = this.filterPayload.planType.filter(
        (type) => type !== planType.planType
      );
    }
  }

  onPageSizeChange(event: any) {
    // this.filterParams.pageOffSet = 1;
    this.filterPayload.pageSize = event.value;
    this.fetchCompanyProfiles();
  }

    onChangeSortBy(event: any, activeTabIndex:number) {
      // this.filterPayload.sortByNew = event.value == 'asc' ? true : false;
      // this.fetchCompanyProfiles();
      // this.filterRegisteredPayload.sortByNew = event.value == 'asc' ? true : false;
      // this.fetchRegisterPendingCompanyProfiles();
      const isAscending = event.value === 'asc';

      // Check the active tab index
      if (activeTabIndex === 0) {
        // Subscribed tab
        this.filterPayload.sortByNew = isAscending;
        this.fetchCompanyProfiles();
      } else if (activeTabIndex === 1) {
        // Registration Pending tab
        this.filterRegisteredPayload.sortByNew = isAscending;
        this.fetchRegisterPendingCompanyProfiles();
      }
    }

  formatDate(date: Date): Date {
    return new Date(new Date(date).getTime() -
      new Date(date).getTimezoneOffset() * 60000
    )
  }

  getPlanName(planType: number): string {
    if (planType == 8) {
      return 'Pay as you go'
    } else if (planType == 9) {
      return 'Starter Talent Hub'
    } else if (planType == 10) {
      return 'Pro Talent Hub'
    } else {
      return 'Enterprise Talent Mastery'
    }
  }
}






