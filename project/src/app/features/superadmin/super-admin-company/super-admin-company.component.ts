import { Component, OnInit, ViewChild } from '@angular/core';
import { SuperAdminServiceService } from '../super-admin-service.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { Router } from '@angular/router';
import { ActivatedRoute } from '@angular/router';
import { CompanyService } from '../../company/services/company.service';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { MenuItem, MessageService } from 'primeng/api';
import { UserService } from '../../../shared/services/user.service';
import { CommonService } from '../../../shared/services/common.service';
import { environment } from '../../../../environments/environment';
import { Panel } from 'primeng/panel';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

interface FilterParametersComapnyDashboard {
  searchParameter: string;
  startDate: Date | any;
  endDate: Date | any;
  status: [boolean];
  planType: string[];
  pageOffSet: number;
  pageSize: number;
  sortByNew: boolean;
  companyID: number;

}
interface FilterParametersRegisteredComapnyDashboard {
  searchParameter: string;
  startDate: Date | any;
  endDate: Date | any;
  status: [boolean];
  planType: string[];
  sortByNew: boolean;
  pageOffSet: number;
  pageSize: number;
}
interface FilterParametersComapnyDashboard {
  searchParameter: string;
  startDate: Date | any;
  endDate: Date | any;
  status: [boolean];
  planType: string[];
  pageOffSet: number;
  pageSize: number;
  sortByNew: boolean;
  companyID: number;

}
interface FilterParametersRegisteredComapnyDashboard {
  searchParameter: string;
  startDate: Date | any;
  endDate: Date | any;
  status: [boolean];
  planType: string[];
  sortByNew: boolean;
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
export interface RegisterCompanySuperAdminPayload {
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
  jobCount: number;
  ebotCount: number;
  videoCount: number;
  jobSekersAppliedCount: number;
  internalInterviewersCount: number;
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
  filterRegisteredPayload!: RegisterCompanySuperAdminPayload
  companyProfiles: any[] = [];
  totalPages: number = 0;
  totalRecords: number = 0;
  companyStatusCount: any[] = [];
  dialogVisible: boolean = false;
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
  block:any;
  items =[
    {
      label: 'De-activate',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="25" height="26" viewBox="0 0 25 26" fill="none">
          <g clip-path="url(#clip0_14329_39439)">
          <path d="M5.83341 4.66666C6.27544 4.66666 6.69937 4.84225 7.01193 5.15481C7.32449 5.46737 7.50008 5.8913 7.50008 6.33332C7.50008 6.77535 7.32449 7.19927 7.01193 7.51183C6.69937 7.82439 6.27544 7.99999 5.83341 7.99999C5.39139 7.99999 4.96746 7.82439 4.6549 7.51183C4.34234 7.19927 4.16675 6.77535 4.16675 6.33332C4.16675 5.8913 4.34234 5.46737 4.6549 5.15481C4.96746 4.84225 5.39139 4.66666 5.83341 4.66666Z" stroke="#1BA80F" stroke-width="1.66667"/>
          <path d="M19.1666 1.33334H5.83325C4.50717 1.33334 3.2354 1.86013 2.29772 2.79781C1.36004 3.73549 0.833252 5.00726 0.833252 6.33334C0.833252 7.65943 1.36004 8.9312 2.29772 9.86888C3.2354 10.8066 4.50717 11.3333 5.83325 11.3333H19.1666C19.8232 11.3333 20.4734 11.204 21.08 10.9527C21.6866 10.7015 22.2378 10.3332 22.7021 9.86888C23.1664 9.40458 23.5347 8.85339 23.786 8.24676C24.0373 7.64013 24.1666 6.98995 24.1666 6.33334C24.1666 5.67673 24.0373 5.02655 23.786 4.41993C23.5347 3.8133 23.1664 3.2621 22.7021 2.79781C22.2378 2.33352 21.6866 1.96522 21.08 1.71395C20.4734 1.46267 19.8232 1.33334 19.1666 1.33334ZM19.1666 21.3333C18.7246 21.3333 18.3006 21.1577 17.9881 20.8452C17.6755 20.5326 17.4999 20.1087 17.4999 19.6667C17.4999 19.2246 17.6755 18.8007 17.9881 18.4882C18.3006 18.1756 18.7246 18 19.1666 18C19.6086 18 20.0325 18.1756 20.3451 18.4882C20.6577 18.8007 20.8333 19.2246 20.8333 19.6667C20.8333 20.1087 20.6577 20.5326 20.3451 20.8452C20.0325 21.1577 19.6086 21.3333 19.1666 21.3333Z" stroke="#1BA80F" stroke-width="1.66667"/>
          <path d="M5.83325 24.6667H19.1666C20.4927 24.6667 21.7644 24.1399 22.7021 23.2022C23.6398 22.2645 24.1666 20.9927 24.1666 19.6667C24.1666 18.3406 23.6398 17.0688 22.7021 16.1311C21.7644 15.1934 20.4927 14.6667 19.1666 14.6667H5.83325C4.50717 14.6667 3.2354 15.1934 2.29772 16.1311C1.36004 17.0688 0.833252 18.3406 0.833252 19.6667C0.833252 20.9927 1.36004 22.2645 2.29772 23.2022C3.2354 24.1399 4.50717 24.6667 5.83325 24.6667Z" stroke="#1BA80F" stroke-width="1.66667"/>
          </g>
          <defs>
          <clipPath id="clip0_14329_39439">
          <rect width="25" height="25" fill="white" transform="translate(0 0.5)"/>
          </clipPath>
          </defs>
          </svg>`,
      command: (event: any) => {
        this.dialogVisible = true;
      }

    },
    {
      label: 'Payment History',
       svg:`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path d="M14.5491 12C14.5491 12.663 14.2857 13.2989 13.8168 13.7678C13.348 14.2366 12.7121 14.5 12.0491 14.5C11.386 14.5 10.7501 14.2366 10.2813 13.7678C9.81246 13.2989 9.54907 12.663 9.54907 12C9.54907 11.337 9.81246 10.7011 10.2813 10.2322C10.7501 9.76339 11.386 9.5 12.0491 9.5C12.7121 9.5 13.348 9.76339 13.8168 10.2322C14.2857 10.7011 14.5491 11.337 14.5491 12Z" stroke="#5856D6" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M18.51 12H18.5M5.5 12H5.491M2 12C2 8.463 2 6.694 3.053 5.513C3.22167 5.32367 3.40633 5.14967 3.607 4.991C4.862 4 6.741 4 10.5 4H13.5C17.259 4 19.138 4 20.392 4.99C20.5933 5.15 20.7783 5.32433 20.947 5.513C22 6.693 22 8.463 22 12C22 15.537 22 17.306 20.947 18.487C20.7774 18.6767 20.5917 18.8514 20.392 19.009C19.138 20 17.26 20 13.5 20H10.5C6.741 20 4.862 20 3.607 19.01C3.40756 18.852 3.2222 18.677 3.053 18.487C2 17.307 2 15.537 2 12Z" stroke="#5856D6" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`,
      command: (event: any) => {
        this.router.navigate(['/superAdmin/company/transaction-history']);
      }
    },
  ]
  currentPage: any = 1
  pageOffSet: number = 1;
  pageSize: number = 10;
  activeIndex: number = 0;
  subscribedCompanyList: CompanyProfile[] = [];
  registeredCompanyList: CompanyProfile[] = [];
  registerPendingCompanyProfiles: any[] = [];
  loginData: any = '';
  // items: MenuItem[] | undefined;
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
  fethedCompanyStatus: any;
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
  // sanitizer: any;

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
    private sanitizer: DomSanitizer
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
    // this.items = [
    //   {
    //     items: [
    //       {
    //         label: 'De-activate',
    //         svg: `<svg xmlns="http://www.w3.org/2000/svg" width="25" height="26" viewBox="0 0 25 26" fill="none">
    //             <g clip-path="url(#clip0_14329_39439)">
    //             <path d="M5.83341 4.66666C6.27544 4.66666 6.69937 4.84225 7.01193 5.15481C7.32449 5.46737 7.50008 5.8913 7.50008 6.33332C7.50008 6.77535 7.32449 7.19927 7.01193 7.51183C6.69937 7.82439 6.27544 7.99999 5.83341 7.99999C5.39139 7.99999 4.96746 7.82439 4.6549 7.51183C4.34234 7.19927 4.16675 6.77535 4.16675 6.33332C4.16675 5.8913 4.34234 5.46737 4.6549 5.15481C4.96746 4.84225 5.39139 4.66666 5.83341 4.66666Z" stroke="#1BA80F" stroke-width="1.66667"/>
    //             <path d="M19.1666 1.33334H5.83325C4.50717 1.33334 3.2354 1.86013 2.29772 2.79781C1.36004 3.73549 0.833252 5.00726 0.833252 6.33334C0.833252 7.65943 1.36004 8.9312 2.29772 9.86888C3.2354 10.8066 4.50717 11.3333 5.83325 11.3333H19.1666C19.8232 11.3333 20.4734 11.204 21.08 10.9527C21.6866 10.7015 22.2378 10.3332 22.7021 9.86888C23.1664 9.40458 23.5347 8.85339 23.786 8.24676C24.0373 7.64013 24.1666 6.98995 24.1666 6.33334C24.1666 5.67673 24.0373 5.02655 23.786 4.41993C23.5347 3.8133 23.1664 3.2621 22.7021 2.79781C22.2378 2.33352 21.6866 1.96522 21.08 1.71395C20.4734 1.46267 19.8232 1.33334 19.1666 1.33334ZM19.1666 21.3333C18.7246 21.3333 18.3006 21.1577 17.9881 20.8452C17.6755 20.5326 17.4999 20.1087 17.4999 19.6667C17.4999 19.2246 17.6755 18.8007 17.9881 18.4882C18.3006 18.1756 18.7246 18 19.1666 18C19.6086 18 20.0325 18.1756 20.3451 18.4882C20.6577 18.8007 20.8333 19.2246 20.8333 19.6667C20.8333 20.1087 20.6577 20.5326 20.3451 20.8452C20.0325 21.1577 19.6086 21.3333 19.1666 21.3333Z" stroke="#1BA80F" stroke-width="1.66667"/>
    //             <path d="M5.83325 24.6667H19.1666C20.4927 24.6667 21.7644 24.1399 22.7021 23.2022C23.6398 22.2645 24.1666 20.9927 24.1666 19.6667C24.1666 18.3406 23.6398 17.0688 22.7021 16.1311C21.7644 15.1934 20.4927 14.6667 19.1666 14.6667H5.83325C4.50717 14.6667 3.2354 15.1934 2.29772 16.1311C1.36004 17.0688 0.833252 18.3406 0.833252 19.6667C0.833252 20.9927 1.36004 22.2645 2.29772 23.2022C3.2354 24.1399 4.50717 24.6667 5.83325 24.6667Z" stroke="#1BA80F" stroke-width="1.66667"/>
    //             </g>
    //             <defs>
    //             <clipPath id="clip0_14329_39439">
    //             <rect width="25" height="25" fill="white" transform="translate(0 0.5)"/>
    //             </clipPath>
    //             </defs>
    //             </svg>`,
    //         command: (event: any) => {
    //           this.dialogVisible = true;
    //         }

    //       },
    //       {
    //         label: 'Payment History',
    //          svg:`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
    //           <path d="M14.5491 12C14.5491 12.663 14.2857 13.2989 13.8168 13.7678C13.348 14.2366 12.7121 14.5 12.0491 14.5C11.386 14.5 10.7501 14.2366 10.2813 13.7678C9.81246 13.2989 9.54907 12.663 9.54907 12C9.54907 11.337 9.81246 10.7011 10.2813 10.2322C10.7501 9.76339 11.386 9.5 12.0491 9.5C12.7121 9.5 13.348 9.76339 13.8168 10.2322C14.2857 10.7011 14.5491 11.337 14.5491 12Z" stroke="#5856D6" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    //           <path d="M18.51 12H18.5M5.5 12H5.491M2 12C2 8.463 2 6.694 3.053 5.513C3.22167 5.32367 3.40633 5.14967 3.607 4.991C4.862 4 6.741 4 10.5 4H13.5C17.259 4 19.138 4 20.392 4.99C20.5933 5.15 20.7783 5.32433 20.947 5.513C22 6.693 22 8.463 22 12C22 15.537 22 17.306 20.947 18.487C20.7774 18.6767 20.5917 18.8514 20.392 19.009C19.138 20 17.26 20 13.5 20H10.5C6.741 20 4.862 20 3.607 19.01C3.40756 18.852 3.2222 18.677 3.053 18.487C2 17.307 2 15.537 2 12Z" stroke="#5856D6" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    //           </svg>`,
    //         command: (event: any) => {
    //           this.router.navigate(['/superAdmin/company/transaction-history']);
    //         }
    //       },
    //     ],
    //   }];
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
  getSvg(svgContent: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(svgContent);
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
  buildRegisterPayload() {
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
    const filters = { ...this.filterRegisteredPayload };
    filters.startDate = filters.startDate ? this.formatDate(filters.startDate) : '';
    filters.endDate = filters.endDate ? this.formatDate(filters.endDate) : '';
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
          this.registerPendingCompanyList.map((superData: any) => {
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
    this.filterRegisteredPayload.pageOffSet = 1;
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


  onChangeCompanyStatus(companyStatus: { companyStatus: string; count: number }, event: Event) {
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
    this.filterPayload.status = planTypeCheck.length > 0 ? [true] : [false];
  }

  onPageSizeChange(event: any) {
    // this.filterParams.pageOffSet = 1;
    this.filterPayload.pageSize = event.value;
    this.fetchCompanyProfiles();
  }

  onChangeSortBy(event: any, activeTabIndex: number) {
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
    this.registerPendingCompanyList.forEach(data => {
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
  onActionClick(mode: string, data: any) {
    this.subCompanyList = data?.jobPostID;

    switch (mode) {
      case 'Deactivate':
        this.deactivateJob(data?.title);
        break;
      case 'PaymentHistory':
        this.showPaymentHistory(data?.jobPostID);
        break;
      default:
        console.warn('Unknown action:', mode);
        break;
    }
  }
  deactivateJob(jobTitle: string) {
    console.log('Deactivating job:', jobTitle);
    // Add your deactivation logic here
  }

  // Method to show payment history
  showPaymentHistory(jobPostID: string) {
    console.log('Showing payment history for JobPostID:', jobPostID);
    // Add your payment history logic here
  }
  onCancel() {
    this.dialogVisible = false;
  }
  onConfirm() {
    this.dialogVisible = false;
  }

}






