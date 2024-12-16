import { Component, OnInit, ViewChild } from '@angular/core';
import { SuperAdminServiceService } from '../super-admin-service.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { Router } from '@angular/router';
import { ActivatedRoute } from '@angular/router';
import { CompanyService } from '../../company/services/company.service';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { UserService } from '../../../shared/services/user.service';
import { CommonService } from '../../../shared/services/common.service';
import { environment } from '../../../../environments/environment';
import { Panel } from 'primeng/panel';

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
  planType: string[],
  sortByNew: boolean;
  pageOffSet: number;
  pageSize: number;
}
export interface  RegisterCompanySuperAdminPayload {
  searchParameter: string;
  startDate: any
  endDate: any
  status: [true],
  planType: [],
  sortByNew: boolean;
  pageOffSet: number;
  pageSize: number;
}
export interface StatisticData {
  jobCount :number;
  ebotCount : number ;
  videoCount: number;
  jobSekersAppliedCount :number;
  internalInterviewersCount:number;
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
  @ViewChild('toggleablePanel') toggleablePanel: Panel | any;
  @ViewChild('toggleablePanel1') toggleablePanel1: Panel | any;
  @ViewChild('toggleablePanel2') toggleablePanel2: Panel | any;
  @ViewChild('toggleablePanel3') toggleablePanel3: Panel | any;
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
  selectAllState: boolean = false;
  first: number = 1;
  rows: number = 10;
  currentPage: any = 1
  pageOffSet: number = 1;
  pageSize: number = 10;
  activeIndex: number = 0;
  subscribedCompanyList: CompanyProfile[] = [];
  registeredCompanyList: CompanyProfile[] = [];
  registerPendingCompanyProfiles: any[] = [];
  loginData: any = '';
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
  subCompanyList: any[] = [];
  subscribedList = [];
  registrationPendingList = [];
  fethedCompanyStatus:any;
  checkboxValue: any
  selectAll: boolean = false;

  checkedCompanyStatus: { [key: string]: boolean } = {};
  checkedPlanType: { [key: string]: boolean } = {};
  selectedStates: { [key: string]: boolean } = {};
  pageArray: Array<number> = [1];
  validImage = false;
  subscribeResponse: any;
  startDate: any;
  endDate: any;


  paginationArray: any[] = []
  interviewList: any = []
  currentDate: Date = new Date();
  typesTemp: any;
  userImageUrl: any;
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
    this.loginData = this.userService.getLoginData()
    // this.fetchAndMapPlanTypeCount();
    this.fetchCompanyData();
   
   
    console.log('tttt', this.companyStatusCount);
    this.filterFormGroup = this.fb.group({
      bulkAction: [''],
      pageSize: new FormControl(10),
      sortBy: new FormControl('asc') 
    });
  }
  ngAfterViewInit(): void {
    this.toggleablePanel.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel1.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel1.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel2.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel2.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel3.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel3.expandIcon = 'pi pi-chevron-up';
  }


  onTabChange(event: any): void {
    this.activeIndex = event.index;
    this.buildRegisterPayload();
    this.buildFilterPayload();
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
      pageSize: 10,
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
                    superData.logo = this.images.dummy;
                    URL.revokeObjectURL(url);
                  };
                }, error: (err: Error) => {
                  superData.logo = this.images.dummy;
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
    const filters = {...this.filterRegisteredPayload};
    filters.startDate = filters.startDate ? this.formatDate(filters.startDate):'';
    filters.endDate = filters.endDate ? this.formatDate(filters.endDate):'';
    filters.searchParameter = filters.searchParameter?.trim();
    this.loadingService.showLoading();
    this.superAdminServiceService.getRegisterAdminProfile(filters).subscribe({
      next: (response) => {
        this.toastService.add({
          summary: 'Success',
          severity: 'success',
          detail: 'Resgistration pending data fetched successfully.',
        });
        this.loadingService.hideLoading()
        console.log('Fetched Register Pending Companies:', response);
        if (response.success && response.data) {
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
                    superData.logo = this.images.dummy;
                    URL.revokeObjectURL(url); 
                  };
                }, error: (err: Error) => {
                  superData.logo = this.images.dummy;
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

  onApplyFilterClick() {
    this.filterPayload.pageOffSet = 1;
    this.filterRegisteredPayload.pageOffSet =1;
    if (this.activeIndex === 0) {
      this.fetchCompanyData();
    } else if (this.activeIndex === 1) {
      this.fetchRegisterPendingCompanyProfiles();
    }
    
   
  }
  onClearCompanyFilterClick() {
    this.loadingService.showLoading();
    //reset company and registration 
    this.buildFilterPayload()
    this.fetchCompanyData();
    this.buildRegisterPayload();

    // Reset company-related filters
    for (const planType of this.planTypeCount) {
      this.checkedPlanType[planType.planType] = false;
    }
    for (const companyStatus of this.companyStatusCount) {
      this.checkedCompanyStatus[companyStatus.companyStatus] = false;
    }
  }


  onChangeCompanyStatus(companyStatus:  { companyStatus: string; count: number }, event: Event) {
    // Update the checkbox state
    const isChecked = (event.target as HTMLInputElement).checked; 
    this.checkedCompanyStatus[companyStatus.companyStatus] = (event.target as HTMLInputElement).checked;
    this.checkedCompanyStatus[companyStatus.companyStatus] = isChecked;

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
    const planTypeCheck = Object.keys(this.checkedPlanType).filter(key => this.checkedPlanType[key]);
    this.filterPayload.status = planTypeCheck.length > 0 ?[true]:[false];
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
  onSelectAll(event: any): void {
    this.subCompanyList.forEach(data => {
      data.selected = this.selectAllState; 
    });
    this.registerPendingCompanyList.forEach(data =>{
      data.selected = this.selectAllState;
    })

  }
  onCheckboxChange(data: any) {
    console.log(`${data.name} selection state:`, data.selected);
  
    // Check if "Select All" should be updated
    const allSelected = this.subCompanyList.every(item => item.selected);
    const noneSelected = this.subCompanyList.every(item => !item.selected);
  
    if (allSelected) {
      this.selectAllState = true; // All checkboxes are selected
    } else if (noneSelected) {
      this.selectAllState = false; // None of the checkboxes are selected
    } else {
      this.selectAllState = false; // Partial selection
    }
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






