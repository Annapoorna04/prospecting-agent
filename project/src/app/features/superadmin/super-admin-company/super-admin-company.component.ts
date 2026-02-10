import { Component, Input, OnInit, ViewChild } from '@angular/core';
import { SuperAdminServiceService } from '../super-admin-service.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { Router } from '@angular/router';
import { ActivatedRoute } from '@angular/router';
import { CompanyService } from '../../company/services/company.service';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { MenuItem, MessageService } from 'primeng/api';
import { UserService } from '../../../shared/services/user.service';
import { CommonService } from '../../../shared/services/common.service';
import { Panel } from 'primeng/panel';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { response } from 'express';
import { SuperAdminPrivilegeService } from '../services/super-admin-privilege.service';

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
export interface deactivateCompanyPayload{
  companyID: number;
  deactivationReason:string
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
  status: boolean[],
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
export interface sendReminderPayload {
  email: string;
}
interface PlanTypeItem {
  planType: number | string;
  count: number;
}

@Component({
  selector: 'hb-super-admin-company',
  templateUrl: './super-admin-company.component.html',
  styleUrl: './super-admin-company.component.scss'
})

export class SuperAdminCompanyComponent implements OnInit {
  @Input() companyId!: string;
  @ViewChild('toggleablePanel') toggleablePanel: Panel | any;
  @ViewChild('toggleablePanel1') toggleablePanel1: Panel | any;
  @ViewChild('toggleablePanel2') toggleablePanel2: Panel | any;
  @ViewChild('toggleablePanel3') toggleablePanel3: Panel | any;
  filterPayload!: SubscribedSuperAdminPayload;
  filterRegisteredPayload!: RegisterCompanySuperAdminPayload;
  companyProfiles: any[] = [];
  totalPages: number = 0;
  totalRecords: number = 0;
  companyStatusCount: any[] = [];
  dialogVisible: boolean = false;
  reminderVisible: boolean = false;
  deactiveConfirmation: boolean = false;
  deactivationConfirmed: boolean = false;
  deactivationReason: string =''
  pageSizeOption: any[] = [
    { name: '10', value: 10 },
    { name: '20', value: 20 },
    { name: '30', value: 30 },
    { name: '40', value: 40 },
  ];
  currentDate: Date = new Date();
  sortByOption: any[] = [
    { name: 'Asc', value: 'asc' },
    { name: 'Desc', value: 'desc' },
  ];
  filterFormGroup: any;
  planTypeCount: any[] = [];
  selectAllState: boolean = false;
  // Fix: Track selected company IDs across all pages
  selectedCompanyIds: Set<number> = new Set<number>();
  isSelectAllMode: boolean = false; // Track if "Select All" mode is active
  firstSubscription: number = 0;
  rowsSubscription: number = 10;
  firstRegistration: number = 0;
  rowsRegistration: number = 10;
  confirmationMessage = '';
  message: string = '';
  block: any;
  selectedCompany: any
  items = [
    {
      label: 'status',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="25" height="26" viewBox="0 0 25 26" fill="none">
          <g clip-path="url(#clip0_14329_39439)">
          <path d="M5.83341 4.66666C6.27544 4.66666 6.69937 4.84225 7.01193 5.15481C7.32449 5.46737 7.50008 5.8913 7.50008 6.33332C7.50008 6.77535 7.32449 7.19927 7.01193 7.51183C6.69937 7.82439 6.27544 7.99999 5.83341 7.99999C5.39139 7.99999 4.96746 7.82439 4.6549 7.51183C4.34234 7.19927 4.16675 6.77535 4.16675 6.33332C4.16675 5.8913 4.34234 5.46737 4.6549 5.15481C4.96746 4.84225 5.39139 4.66666 5.83341 4.66666Z" stroke="#22BD52" stroke-width="1.66667"/>
          <path d="M19.1666 1.33334H5.83325C4.50717 1.33334 3.2354 1.86013 2.29772 2.79781C1.36004 3.73549 0.833252 5.00726 0.833252 6.33334C0.833252 7.65943 1.36004 8.9312 2.29772 9.86888C3.2354 10.8066 4.50717 11.3333 5.83325 11.3333H19.1666C19.8232 11.3333 20.4734 11.204 21.08 10.9527C21.6866 10.7015 22.2378 10.3332 22.7021 9.86888C23.1664 9.40458 23.5347 8.85339 23.786 8.24676C24.0373 7.64013 24.1666 6.98995 24.1666 6.33334C24.1666 5.67673 24.0373 5.02655 23.786 4.41993C23.5347 3.8133 23.1664 3.2621 22.7021 2.79781C22.2378 2.33352 21.6866 1.96522 21.08 1.71395C20.4734 1.46267 19.8232 1.33334 19.1666 1.33334ZM19.1666 21.3333C18.7246 21.3333 18.3006 21.1577 17.9881 20.8452C17.6755 20.5326 17.4999 20.1087 17.4999 19.6667C17.4999 19.2246 17.6755 18.8007 17.9881 18.4882C18.3006 18.1756 18.7246 18 19.1666 18C19.6086 18 20.0325 18.1756 20.3451 18.4882C20.6577 18.8007 20.8333 19.2246 20.8333 19.6667C20.8333 20.1087 20.6577 20.5326 20.3451 20.8452C20.0325 21.1577 19.6086 21.3333 19.1666 21.3333Z" stroke="#22BD52" stroke-width="1.66667"/>
          <path d="M5.83325 24.6667H19.1666C20.4927 24.6667 21.7644 24.1399 22.7021 23.2022C23.6398 22.2645 24.1666 20.9927 24.1666 19.6667C24.1666 18.3406 23.6398 17.0688 22.7021 16.1311C21.7644 15.1934 20.4927 14.6667 19.1666 14.6667H5.83325C4.50717 14.6667 3.2354 15.1934 2.29772 16.1311C1.36004 17.0688 0.833252 18.3406 0.833252 19.6667C0.833252 20.9927 1.36004 22.2645 2.29772 23.2022C3.2354 24.1399 4.50717 24.6667 5.83325 24.6667Z" stroke="#22BD52" stroke-width="1.66667"/>
          </g>
          <defs>
          <clipPath id="clip0_14329_39439">
          <rect width="25" height="25" fill="white" transform="translate(0 0.5)"/>
          </clipPath>
          </defs>
          </svg>`,



    },
    {
      label: 'Payment History',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path d="M14.5491 12C14.5491 12.663 14.2857 13.2989 13.8168 13.7678C13.348 14.2366 12.7121 14.5 12.0491 14.5C11.386 14.5 10.7501 14.2366 10.2813 13.7678C9.81246 13.2989 9.54907 12.663 9.54907 12C9.54907 11.337 9.81246 10.7011 10.2813 10.2322C10.7501 9.76339 11.386 9.5 12.0491 9.5C12.7121 9.5 13.348 9.76339 13.8168 10.2322C14.2857 10.7011 14.5491 11.337 14.5491 12Z" stroke="#5856D6" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M18.51 12H18.5M5.5 12H5.491M2 12C2 8.463 2 6.694 3.053 5.513C3.22167 5.32367 3.40633 5.14967 3.607 4.991C4.862 4 6.741 4 10.5 4H13.5C17.259 4 19.138 4 20.392 4.99C20.5933 5.15 20.7783 5.32433 20.947 5.513C22 6.693 22 8.463 22 12C22 15.537 22 17.306 20.947 18.487C20.7774 18.6767 20.5917 18.8514 20.392 19.009C19.138 20 17.26 20 13.5 20H10.5C6.741 20 4.862 20 3.607 19.01C3.40756 18.852 3.2222 18.677 3.053 18.487C2 17.307 2 15.537 2 12Z" stroke="#5856D6" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`,
    },

  ]
  reminder = [
    {
      label: 'status',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="25" height="26" viewBox="0 0 25 26" fill="none">
          <g clip-path="url(#clip0_14329_39439)">
          <path d="M5.83341 4.66666C6.27544 4.66666 6.69937 4.84225 7.01193 5.15481C7.32449 5.46737 7.50008 5.8913 7.50008 6.33332C7.50008 6.77535 7.32449 7.19927 7.01193 7.51183C6.69937 7.82439 6.27544 7.99999 5.83341 7.99999C5.39139 7.99999 4.96746 7.82439 4.6549 7.51183C4.34234 7.19927 4.16675 6.77535 4.16675 6.33332C4.16675 5.8913 4.34234 5.46737 4.6549 5.15481C4.96746 4.84225 5.39139 4.66666 5.83341 4.66666Z" stroke="#22BD52" stroke-width="1.66667"/>
          <path d="M19.1666 1.33334H5.83325C4.50717 1.33334 3.2354 1.86013 2.29772 2.79781C1.36004 3.73549 0.833252 5.00726 0.833252 6.33334C0.833252 7.65943 1.36004 8.9312 2.29772 9.86888C3.2354 10.8066 4.50717 11.3333 5.83325 11.3333H19.1666C19.8232 11.3333 20.4734 11.204 21.08 10.9527C21.6866 10.7015 22.2378 10.3332 22.7021 9.86888C23.1664 9.40458 23.5347 8.85339 23.786 8.24676C24.0373 7.64013 24.1666 6.98995 24.1666 6.33334C24.1666 5.67673 24.0373 5.02655 23.786 4.41993C23.5347 3.8133 23.1664 3.2621 22.7021 2.79781C22.2378 2.33352 21.6866 1.96522 21.08 1.71395C20.4734 1.46267 19.8232 1.33334 19.1666 1.33334ZM19.1666 21.3333C18.7246 21.3333 18.3006 21.1577 17.9881 20.8452C17.6755 20.5326 17.4999 20.1087 17.4999 19.6667C17.4999 19.2246 17.6755 18.8007 17.9881 18.4882C18.3006 18.1756 18.7246 18 19.1666 18C19.6086 18 20.0325 18.1756 20.3451 18.4882C20.6577 18.8007 20.8333 19.2246 20.8333 19.6667C20.8333 20.1087 20.6577 20.5326 20.3451 20.8452C20.0325 21.1577 19.6086 21.3333 19.1666 21.3333Z" stroke="#22BD52" stroke-width="1.66667"/>
          <path d="M5.83325 24.6667H19.1666C20.4927 24.6667 21.7644 24.1399 22.7021 23.2022C23.6398 22.2645 24.1666 20.9927 24.1666 19.6667C24.1666 18.3406 23.6398 17.0688 22.7021 16.1311C21.7644 15.1934 20.4927 14.6667 19.1666 14.6667H5.83325C4.50717 14.6667 3.2354 15.1934 2.29772 16.1311C1.36004 17.0688 0.833252 18.3406 0.833252 19.6667C0.833252 20.9927 1.36004 22.2645 2.29772 23.2022C3.2354 24.1399 4.50717 24.6667 5.83325 24.6667Z" stroke="#22BD52" stroke-width="1.66667"/>
          </g>
          <defs>
          <clipPath id="clip0_14329_39439">
          <rect width="25" height="25" fill="white" transform="translate(0 0.5)"/>
          </clipPath>
          </defs>
          </svg>`,

    },
    {
      label: 'Send Reminder',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
      <g clip-path="url(#clip0_14374_39836)">
      <path d="M21.6732 18.5533C21.0303 17.9802 20.4675 17.3232 19.9999 16.6C19.4894 15.6017 19.1834 14.5115 19.0999 13.3933V10.1C19.1043 8.34373 18.4672 6.6463 17.3084 5.32663C16.1495 4.00697 14.5486 3.15589 12.8065 2.93332V2.07332C12.8065 1.83728 12.7128 1.6109 12.5459 1.44399C12.379 1.27709 12.1526 1.18332 11.9165 1.18332C11.6805 1.18332 11.4541 1.27709 11.2872 1.44399C11.1203 1.6109 11.0265 1.83728 11.0265 2.07332V2.94665C9.30004 3.18527 7.71852 4.04149 6.57489 5.35672C5.43126 6.67196 4.80302 8.35708 4.80654 10.1V13.3933C4.72304 14.5115 4.41705 15.6017 3.90654 16.6C3.44712 17.3216 2.89333 17.9785 2.25987 18.5533C2.18876 18.6158 2.13176 18.6927 2.09268 18.7789C2.0536 18.8651 2.03332 18.9587 2.0332 19.0533V19.96C2.0332 20.1368 2.10344 20.3064 2.22847 20.4314C2.35349 20.5564 2.52306 20.6267 2.69987 20.6267H21.2332C21.41 20.6267 21.5796 20.5564 21.7046 20.4314C21.8296 20.3064 21.8999 20.1368 21.8999 19.96V19.0533C21.8997 18.9587 21.8795 18.8651 21.8404 18.7789C21.8013 18.6927 21.7443 18.6158 21.6732 18.5533ZM3.41987 19.2933C4.04014 18.6941 4.58627 18.0227 5.04654 17.2933C5.68961 16.0876 6.06482 14.7573 6.14654 13.3933V10.1C6.1201 9.31868 6.25115 8.54004 6.5319 7.81043C6.81265 7.08083 7.23734 6.41518 7.7807 5.85312C8.32406 5.29106 8.97496 4.8441 9.69466 4.53884C10.4143 4.23357 11.1881 4.07626 11.9699 4.07626C12.7516 4.07626 13.5254 4.23357 14.2451 4.53884C14.9648 4.8441 15.6157 5.29106 16.159 5.85312C16.7024 6.41518 17.1271 7.08083 17.4078 7.81043C17.6886 8.54004 17.8196 9.31868 17.7932 10.1V13.3933C17.8749 14.7573 18.2501 16.0876 18.8932 17.2933C19.3535 18.0227 19.8996 18.6941 20.5199 19.2933H3.41987Z" fill="#5856D6"/>
      <path d="M11.9996 22.8533C12.4195 22.8437 12.8225 22.6858 13.1373 22.4076C13.4521 22.1295 13.6583 21.7489 13.7196 21.3333H10.2129C10.2759 21.7602 10.4918 22.1497 10.8204 22.4293C11.1491 22.7089 11.5681 22.8596 11.9996 22.8533Z" fill="#5856D6"/>
      </g>
      <defs>
      <clipPath id="clip0_14374_39836">
      <rect width="24" height="24" fill="white"/>
      </clipPath>
      </defs>
      </svg>`
    }

  ]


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
    dummy: `/assets/app-images/dummy-user.png`,
    nodata: `/assets/app-images/nodata.png`,
    user: `/assets/app-images/userimage-new.png`,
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
  deactivate: any = null;
  activate: any = null

  maxEndDate: Date | null = null; // Limit for End Date

  checkedCompanyStatus: { [key: string]: boolean } = {};
  checkedPlanType: { [key: string]: boolean } = {};
  selectedStates: { [key: string]: boolean } = {};
  pageArray: Array<number> = [1];
  subscribeResponse: any
  validImage = false;
  registerResponse: any;
  startDate: any;
  endDate: any;
  companyID?: number;
  email?: string


  paginationArray: any[] = []
  interviewList: any = []
  // currentDate: Date = new Date();
  typesTemp: any;
  userImageUrl: any;
  filterParamsRegister!: FilterParametersRegisteredComapnyDashboard;
  companyDeactivatePayload!:deactivateCompanyPayload;

  companyResponse: any;

  // Cached privilege checks
  canViewCompanies: boolean = false;
  canUpdateCompanies: boolean = false;
  canDeleteCompanies: boolean = false;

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
    private sanitizer: DomSanitizer,
    private activatedRoute: ActivatedRoute,
    private privilegeService: SuperAdminPrivilegeService,
  ) {
    this.userImageUrl = this.images.dummy;
  }

  changeStatus(status: string, data: any) {
    if (status == 'status') {
      // Check if user has Update/Delete privilege for status changes
      if (!this.canUpdateCompanies && !this.canDeleteCompanies) {
        this.toastService.add({
          severity: 'error',
          summary: 'Access Denied',
          detail: 'You do not have permission to change company status.',
          life: 3000
        });
        return;
      }
      
      this.deactiveConfirmation = true;
      this.selectedCompany = data;
      if (this.activeIndex === 0) {
        if (data.status === 'Active') {

          this.confirmationMessage = 'Are you sure you want to deactivate it?';
        }
        else if (data.status === 'Inactive') {
          this.confirmationMessage = 'Are you sure you want to activate it?';
        }
      }

    } else {
      // Check View privilege for transaction history
      if (!this.canViewCompanies) {
        this.toastService.add({
          severity: 'error',
          summary: 'Access Denied',
          detail: 'You do not have permission to view transaction history.',
          life: 3000
        });
        return;
      }
      this.router.navigateByUrl(`superAdmin/company/transaction-history?companyID=${data.id}&companyName=${data.name}`);
    }
    console.log("check",data)
  }

  changeStatusRegister(label: string, data: any) {
    if (label === 'status') {
      // Check if user has Update/Delete privilege for status changes
      if (!this.canUpdateCompanies && !this.canDeleteCompanies) {
        this.toastService.add({
          severity: 'error',
          summary: 'Access Denied',
          detail: 'You do not have permission to change company status.',
          life: 3000
        });
        return;
      }
      
      this.dialogVisible = true;
      if (this.activeIndex === 1) {
        if (data.status === 'Pending') {
          this.confirmationMessage = 'Are you sure you want to Activate it?';
        } else if (data.status === 'Active') {
          this.confirmationMessage = 'Are you sure you  want to Deactivate it?';
        } else if (data.status === 'Inactive') {
          this.confirmationMessage = 'Are you sure you want to Activate it?';
        }
      }
      // this.fetchDeactivateData(data.companyId) 
      this.selectedCompany = data;
    } else if (label === 'Send Reminder') {
      // Check View privilege for sending reminders
      if (!this.canViewCompanies) {
        this.toastService.add({
          severity: 'error',
          summary: 'Access Denied',
          detail: 'You do not have permission to send reminders.',
          life: 3000
        });
        return;
      }
      this.fetchSendReminderData(data.email)
    }
  }



  ngOnInit(): void {
    // Cache privilege checks once
    this.canViewCompanies = this.privilegeService.hasPrivilege('Companies Management', 'View');
    this.canUpdateCompanies = this.privilegeService.hasPrivilege('Companies Management', 'Update');
    this.canDeleteCompanies = this.privilegeService.canPerformAction('Companies Management', 'Update/Delete');
    
    // If user doesn't have View access, redirect or show message
    if (!this.canViewCompanies) {
      this.toastService.add({
        severity: 'error',
        summary: 'Access Denied',
        detail: 'You do not have permission to view Companies Management.',
        life: 5000
      });
      this.router.navigate(['/superAdmin/dashboard']);
      return;
    }
    
    this.buildFilterPayload();
    this.buildRegisterPayload();
    // this.fetchCompanyProfiles();
    // this.fetchRegisterPendingCompanyProfiles();
    this.loginData = this.userService.getLoginData()
    // this.fetchAndMapPlanTypeCount();
    this.fetchCompanyData()
    console.log('tttt', this.companyStatusCount);
    this.filterFormGroup = this.fb.group({
      bulkAction: [''],
      pageSize: new FormControl(10),
      sortBy: new FormControl('asc')
    });

    this.activatedRoute.queryParams.subscribe((params) => {
      if (Object.keys(params).length) {
        this.filterPayload = {
          searchParameter: params['searchParameter'] || '',
          startDate: params['startDate'] || '',
          endDate: params['endDate'] || '',
          status: params['status'] ? JSON.parse(params['status']) : [],
          planType: params['planType'] ? JSON.parse(params['planType']) : [],
          sortByNew: params['sortByNew'] === 'true', // Ensure boolean value
          pageOffSet: params['pageOffSet'] || 1,
          pageSize: params['pageSize'] || 10,
          // companyID: params['companyID'] || null,

        };
      }
    });
    this.fetchCompanyData()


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
  openDialog(companyId: string): void {
    this.companyId = companyId; // Assign the company ID
    console.log('Company ID in openDialog:', this.companyId); // Debugging log
    this.dialogVisible = true; // Show the dialog
  }


  onTabChange(event: any): void {
    this.activeIndex = event.index;
    // this.filterFormGroup.controls.sortBy.setValue('asc'); 
    // this.filterFormGroup.controls.pageSize.reset(null);
    this.filterFormGroup = this.fb.group({
      pageSize: new FormControl(10),
      sortBy: new FormControl('asc')
    });
    // Fix: Clear selection when switching tabs
    this.selectedCompanyIds.clear();
    this.isSelectAllMode = false;
    this.selectAllState = false;
    
    if (this.activeIndex === 0) {
      this.filterPayload.pageSize = 10;
      this.filterPayload.sortByNew = false;
      this.firstSubscription = 0;
      this.rowsSubscription = 10;

    } else {
      this.filterRegisteredPayload.pageSize = 10;
      this.filterRegisteredPayload.sortByNew = false;
      this.firstRegistration = 0;
      this.rowsRegistration = 10;
      this.router.navigate([], {
        relativeTo: this.activatedRoute,
        queryParams: {},
      });
    }
    this.pageOffSet = 0;
    this.buildRegisterPayload();
    this.buildFilterPayload();
    this.fetchCompanyData();

  }

  fetchCompanyData(): void {
    null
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
      status: [],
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
      status: [], // Empty status to get all, then filter client-side for Pending
      planType: [],
      sortByNew: true,
      pageOffSet: 1,
      pageSize: 10,
    }
  }

  mapResponseTosubCompanyList(res: any): any[] {
    const companyProfiles = res?.data?.companyProfiles || [];
    return companyProfiles.map((profile: any) => {
      const companyId = profile.companyID || 0;
      // Fix: Restore selection state from tracked IDs or select all mode
      const isSelected = this.isSelectAllMode || this.selectedCompanyIds.has(companyId);
      return {
        id: companyId,
        logo: profile.companyLogoPath || '../../../../assets/icons/logo-1 1.svg',
        name: profile.companyName || 'Unknown Company',
        registrationDate: profile.registeredDate,
        paymentDate: profile.paymentDate,
        plan: profile.currentPlan,
        status: profile.status,
        location: profile.address || 'N/A',
        selected: isSelected
      };
    });
  }

  mapResponseToRegisterCompanyList(res: any): any[] {
    const companyProfiles = res?.data?.companyProfiles || [];
    // Filter to only show companies with status "Pending" in Registration Pending tab
    const pendingCompanies = companyProfiles.filter((profile: any) => 
      profile.status?.toLowerCase() === 'pending'
    );
    return pendingCompanies.map((profile: any) => {
      const companyId = profile.companyID || 0;
      // Fix: Restore selection state from tracked IDs or select all mode
      const isSelected = this.isSelectAllMode || this.selectedCompanyIds.has(companyId);
      return {
        id: companyId,
        logo: profile.companyLogoPath || '../../../../assets/icons/logo-1 1.svg',
        name: profile.companyName || 'Unknown Company',
        registrationDate: profile.registeredDate
          ? this.formatDate(profile.registeredDate)
          : 'N/A',
        plan: profile.currentPlan || 'N/A',
        status: profile.status,
        location: profile.address || 'N/A',
        email: profile.email,
        selected: isSelected
      };
    });
  }

  getCurrentPageSubscription(): number {
    return Math.floor(this.firstSubscription / this.rowsSubscription) + 1;
  }

  getTotalPagesSubscription(): number {
    const totalRecords = this.subscribeResponse?.totalRecords || 0;
    return Math.ceil(totalRecords / this.rowsSubscription);
  }

  getCurrentPageRegistration(): number {
    return Math.floor(this.firstRegistration / this.rowsRegistration) + 1;
  }

  getTotalPagesRegistration(): number {
    const totalRecords = this.registerResponse?.totalRecords || 0;
    return Math.ceil(totalRecords / this.rowsRegistration);
  }

  onCustomPageChangeSubscription(page: number) {
    this.firstSubscription = (page - 1) * this.rowsSubscription;
    this.filterPayload.pageOffSet = page;
    this.fetchCompanyData();
  }

  onCustomPageChangeRegistration(page: number) {
    this.firstRegistration = (page - 1) * this.rowsRegistration;
    this.filterRegisteredPayload.pageOffSet = page;
    this.fetchRegisterPendingCompanyProfiles();
  }

  onPageSubChange(e: any): void {
    console.log({ e })
    // Fix: Don't reset selection - maintain across pagination
    
    // if (this.activeIndex === 0) {
    //   if (e.page + 1 !== this.filterPayload.pageOffSet || e.rows !== this.filterPayload.pageSize) {
    //     console.log('Updating Subscription Payload...');
    //     this.filterPayload.pageOffSet = e.page + 1;
    //     this.filterPayload.pageSize = e.rows;
    //     this.fetchCompanyData();
    //   }
    // } else {
    //   if (e.page + 1 !== this.filterRegisteredPayload.pageOffSet || e.rows !== this.filterRegisteredPayload.pageSize) {
    //     console.log('Updating Registration Payload...');
    //     this.filterRegisteredPayload.pageOffSet = e.page + 1;
    //     this.filterRegisteredPayload.pageSize = e.rows;
    //     this.fetchRegisterPendingCompanyProfiles();
    //   }
    // }
    if (this.activeIndex === 0) {
      // this.firstSubscription = e.first;
      // this.rowsSubscription = e.rows;

      this.filterPayload.pageOffSet = e.page + 1;
      // this.filterPayload.pageSize = e.rows;
      this.fetchCompanyData();
    } else {
      this.firstRegistration = e.first;
      this.rowsRegistration = e.rows;

      this.filterRegisteredPayload.pageOffSet = e.page + 1;
      // this.filterRegisteredPayload.pageSize = e.rows;
      this.fetchRegisterPendingCompanyProfiles();
    }

  }

  fetchSendReminderData(email: any): void {
    this.loadingService.showLoading()
    const payload: {
      email: string
    } = {
      email: email
    }
    this.superAdminServiceService.getSendReminder(payload).subscribe({
      next: (response: any) => {
        this.ngOnInit()
        this.loadingService.hideLoading()
        this.reminderVisible = true;
        setTimeout(() => {
          this.reminderVisible = false;
        }, 2000);
      },
      error: (error) => {
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: 'Failed to Sent the Reminder',
          life: 5000
        })
      }
    })
  }

  fetchDeactivateData(): void {
    this.loadingService.showLoading()
    this.companyDeactivatePayload ={
      companyID:this.selectedCompany.id,
      deactivationReason :this.deactivationReason
    }
    this.deactivationConfirmed = false;
    this.superAdminServiceService.getDeactivateData(this.companyDeactivatePayload).subscribe({
      next: (response: any) => {
        this.toastService.add({
          summary: 'Success',
          severity: 'success',
          detail:this.selectedCompany.status? 'Deactivate Data Fetched Successfully':'Activate Data Fetched Successfully',
          life: 5000
        });
        this.fetchCompanyData();
        // this.ngOnInit()
        this.loadingService.hideLoading()

      },
      error: (error) => {
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: 'Failed to fetch Deactivate Data',
          life: 5000
        });
        this.loadingService.hideLoading()
      },
    })
  }


  fetchActivateData(companyId: string): void {
    this.loadingService.showLoading()
    this.superAdminServiceService.getActivateData(companyId).subscribe({
      next: (response: any) => {
        this.toastService.add({
          summary: 'Success',
          severity: 'success',
          detail: 'Activate Data Fetched Successfully',
          life: 5000
        });
        // this.ngOnInit()
        this.fetchCompanyData();
        this.loadingService.hideLoading()

      },
      error: (error) => {
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: 'Failed to fetch Activate Data ',
          life: 5000
        });
        this.loadingService.hideLoading()
      },

    })
  }




  fetchCompanyProfiles(): void {
    this.loadingService.showLoading();
    const filters = { ...this.filterPayload };
    filters.startDate = filters.startDate ? this.formatDate(filters.startDate) : '';
    filters.endDate = filters.endDate ? this.formatDate(filters.endDate) : '';
    filters.searchParameter = filters.searchParameter !== undefined ? filters.searchParameter.trim() : '';
    const filterForm = this.filterPayload;
    const queryParams = {
      filter: encodeURIComponent(JSON.stringify(filters))
    }

    this.superAdminServiceService.getSuperAdminProfile(filters).subscribe({
      next: (response) => {
        this.loadingService.hideLoading();
        if (response.success && response.data) {
          this.subscribeResponse = response.data;
          this.companyProfiles = response.data.companyProfiles;
          this.totalPages = response.data.totalPages;
          this.totalRecords = response.data.totalRecords;
          this.companyStatusCount = response.data.companyStatusCount;
          this.planTypeCount = response.data.planTypeCount;

          // Map the response data to the desired format
          this.subCompanyList = this.mapResponseTosubCompanyList(response);
          // Fix: Update selectAllState based on current page items
          this.updateSelectAllState();
          this.subCompanyList.forEach((superData: any) => {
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
                },
                error: () => {
                  superData.logo = this.images.dummy;
                }
              });
            }
          });

          // Construct the dynamic toast message
          let statusText = '';
          if (filters.status && filters.status.length) {
            statusText = filters.status
              .map((status: boolean) => (status ? 'Active' : 'Inactive'))
              .join(', ');
          }
          const startDateFormatted = filters.startDate ? new Date(filters.startDate).toDateString() : '';
          const endDateFormatted = filters.endDate ? new Date(filters.endDate).toDateString() : '';

          // if (filters.startDate && filters.endDate) {
          //   this.toastService.add({
          //     summary: 'Success',
          //     severity: 'success',
          //     detail: `Date Range: ${startDateFormatted} to ${endDateFormatted}.`,
          //   });
          // // } else if (filters.searchParameter) {
          // //   this.toastService.add({
          // //     summary: 'Success',
          // //     severity: 'success',
          // //     detail: `Search: "${filters.searchParameter}".`,
          // //   });
          // } else if (filters.status && filters.status.length) {
          //   this.toastService.add({
          //     summary: 'Success',
          //     severity: 'success',
          //     detail: `Company Status: ${statusText}.`,
          //   });
          // } else if (filters.planType && filters.planType.length) {
          //   this.toastService.add({
          //     summary: 'Success',
          //     severity: 'success',
          //     detail: `Plan Type: ${filters.planType.join(', ')}.`,
          //   });
        }
        // else {
        //   this.toastService.add({
        //     summary: 'Warning',
        //     severity: 'warn',
        //     detail: 'No filters applied.',
        //   });
        // }
        //   } else {
        //     this.toastService.add({
        //       summary: 'Warning',
        //       severity: 'warn',
        //       detail: 'No data returned from the server based on the applied filters.',
        //     });
        //   }
        // },
        // error: () => {
        //   this.loadingService.hideLoading(); // Ensure loading is hidden in case of error
        //   this.toastService.add({
        //     summary: 'Error',
        //     severity: 'error',
        //     detail: this.userService.getErrorMassage(),
        //   });
      }
    });
  }


  onCompanyNameClick(data: any): void {
    // Check if user has View privilege
    if (!this.canViewCompanies) {
      this.toastService.add({
        severity: 'error',
        summary: 'Access Denied',
        detail: 'You do not have permission to view company details.',
        life: 3000
      });
      return;
    }
    this.router.navigateByUrl(`superAdmin/company/view-superadmin-company?companyID=${data.id}`)
  }


  fetchRegisterPendingCompanyProfiles(): void {
    this.loadingService.showLoading();
    const filters = { ...this.filterRegisteredPayload };
    filters.startDate = filters.startDate ? this.formatDate(filters.startDate) : '';
    filters.endDate = filters.endDate ? this.formatDate(filters.endDate) : '';
    filters.searchParameter = filters.searchParameter !== undefined ? filters.searchParameter.trim() : '';
    const queryParams = {
      filter: encodeURIComponent(JSON.stringify(filters))
    }

    this.superAdminServiceService.getRegisterAdminProfile(filters).subscribe({
      next: (response) => {
        // this.toastService.add({
        //   summary: 'Success',
        //   severity: 'success',
        //   detail: 'Resgistration pending data fetched successfully.',
        // });
        this.loadingService.hideLoading()
        console.log('Fetched Register Pending Companies:', response);
        if (response.success && response.data) {
          // this.subscribeResponse = response.data;
          this.registerResponse = response.data
          this.totalPages = response.data.totalPages;
          this.totalRecords = response.data.totalRecords;
          this.registerPendingCompanyList = this.mapResponseToRegisterCompanyList(response);
          // Fix: Update selectAllState based on current page items
          this.updateSelectAllState();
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

            if(superData?.status?.toLowerCase() == 'pending'){
              superData.menuList = this.reminder.filter(x => x.label != 'status')
            } else {
              superData.menuList = this.reminder
            }
          })
          this.registerPendingCompanyProfiles = response.data.companyProfiles || [];
          this.companyStatusCount = response.data.companyStatusCount
          this.planTypeCount = response.data.planTypeCount
          this.planTypeCount = response.data.totalRecords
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
    // Fix: Clear selection when filters are applied (dataset changes)
    this.selectedCompanyIds.clear();
    this.isSelectAllMode = false;
    this.selectAllState = false;
    
    this.filterRegisteredPayload.pageOffSet = 1;
    this.filterPayload.pageOffSet = 1;
    this.filterRegisteredPayload.pageOffSet = 1;
    this.filterRegisteredPayload.pageOffSet = 1;
    if (this.activeIndex === 0) {
      const formValue = this.filterPayload;
      // Fix Bug #2: Only include date params if they are valid dates
      const formattedStartDate = formValue.startDate ? this.formatDate(formValue.startDate) : '';
      const formattedEndDate = formValue.endDate ? this.formatDate(formValue.endDate) : '';
      const queryParams: any = {
        searchParameter: formValue.searchParameter || '',
        status: formValue.status || [],
        planType: formValue.planType || [],
        sortByNew: true,
        pageOffSet: 1,
        pageSize: 10
      };
      // Only add date params if they are valid (not empty strings)
      if (formattedStartDate) {
        queryParams.startDate = formattedStartDate;
      }
      if (formattedEndDate) {
        queryParams.endDate = formattedEndDate;
      }
      this.router.navigate([], {
        relativeTo: this.activatedRoute,
        queryParams: queryParams,
      });
      this.fetchCompanyData();
    } else if (this.activeIndex === 1) {
      const formValues = this.filterRegisteredPayload;
      // Fix Bug #2: Only include date params if they are valid dates
      const formattedStartDate = formValues.startDate ? this.formatDate(formValues.startDate) : '';
      const formattedEndDate = formValues.endDate ? this.formatDate(formValues.endDate) : '';
      const queryParams: any = {
        searchParameter: formValues.searchParameter || '',
        status: formValues.status || [],
        planType: formValues.planType || [],
        sortByNew: true,
        pageOffSet: 1,
        pageSize: 10
      };
      // Only add date params if they are valid (not empty strings)
      if (formattedStartDate) {
        queryParams.startDate = formattedStartDate;
      }
      if (formattedEndDate) {
        queryParams.endDate = formattedEndDate;
      }
      this.router.navigate([], {
        relativeTo: this.activatedRoute,
        queryParams: queryParams,
      });
      this.fetchCompanyData();
    }

  }
  getMaxEndDate(): Date {
    return this.filterPayload.endDate ? this.filterPayload.endDate : this.currentDate;
  }

  onClearCompanyFilterClick() {
    // Fix: Clear selection when filters are cleared (dataset changes)
    this.selectedCompanyIds.clear();
    this.isSelectAllMode = false;
    this.selectAllState = false;
    
    this.loadingService.showLoading();
    //reset company and registration 
    this.buildFilterPayload()
    this.buildRegisterPayload();
    this.fetchCompanyData();
    this.router.navigate([], {
      relativeTo: this.activatedRoute,
      queryParams: {},
    });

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
    if (companyStatus.companyStatus === 'Active' && isChecked) {
      this.checkedCompanyStatus['Inactive'] = false;
    } else if (companyStatus.companyStatus === 'Inactive' && isChecked) {
      this.checkedCompanyStatus['Active'] = false;
    }
    this.checkedCompanyStatus[companyStatus.companyStatus] = (event.target as HTMLInputElement).checked;
    this.checkedCompanyStatus[companyStatus.companyStatus] = isChecked;
    const checkedStatuses = Object.keys(this.checkedCompanyStatus)
      .filter(key => this.checkedCompanyStatus[key]);
    this.filterPayload.status = checkedStatuses.length
      ? (checkedStatuses.includes('Active') ? [true] : [false])
      : [];
    // For Registration Pending tab, always keep status empty to get all, then filter client-side for Pending
    // Don't allow status filtering in Registration Pending tab - it should only show Pending companies
    if (this.activeIndex === 1) {
      this.filterRegisteredPayload.status = [];
    } else {
      const checkedStatusRegister = Object.keys(this.checkedCompanyStatus).filter(key => this.checkedCompanyStatus[key]);
      this.filterRegisteredPayload.status = checkedStatusRegister.length
        ? (checkedStatusRegister.includes('Active') ? [true] : [false])
        : [];
    }


  }

  onChangePlanType(planType: any, event: Event) {
    const isChecked = (event.target as HTMLInputElement).checked;
    this.checkedPlanType[planType.planType] = (event.target as HTMLInputElement).checked;
    console.log("check", this.checkedPlanType[planType.planType])

    if ((event.target as HTMLInputElement).checked) {
      this.filterPayload.planType.push(planType.planType);
    } else {
      this.filterPayload.planType = this.filterPayload.planType.filter(
        (type) => type !== planType.planType
      );
    }
    this.checkedPlanType[planType.planType] = (event.target as HTMLInputElement).checked;
    this.checkedPlanType[planType.planType] = isChecked;
    const planTypeCheck = Object.keys(this.checkedPlanType).filter(key => this.checkedPlanType[key]);
    // this.filterPayload.status = planTypeCheck.length > 0 ? [true] : [false];
  }
  onChangeSelectDate() {

  }

  // Fix Bug #1: Handle search on Enter key press
  onSearchKeyPress(event: Event): void {
    // (keyup.enter) only fires when Enter is pressed, so we can directly call apply filter
    this.onApplyFilterClick();
  }

  // Fix Bug #1: Handle search input change (debounced)
  onSearchInputChange(): void {
    // Reset to first page when searching
    if (this.activeIndex === 0) {
      this.filterPayload.pageOffSet = 1;
    } else {
      this.filterRegisteredPayload.pageOffSet = 1;
    }
    // Trigger search after a short delay (debounce)
    // For now, we'll trigger on Enter or Apply Filter button
    // Real-time search can be added with RxJS debounceTime if needed
  }

  onPageSizeChange(event: any) {
    // Fix: Don't reset selection - maintain across pagination
    this.filterPayload.pageSize = event.value;
    this.filterRegisteredPayload.pageSize = event.value;
    this.rowsSubscription = event.value
    this.rowsRegistration = event.value

    if (this.activeIndex === 0) {
      this.fetchCompanyProfiles()
    } else if (this.activeIndex == 1) {
      this.fetchRegisterPendingCompanyProfiles();
    }
  }
  onChangeSortBy(event: any, activeTabIndex: number) {
    // this.filterPayload.sortByNew = event.value == 'asc' ? true : false;
    // this.fetchCompanyProfiles();
    // this.filterRegisteredPayload.sortByNew = event.value == 'asc' ? true : false;
    // this.fetchRegisterPendingCompanyProfiles();
    const isAscending = event.value === 'asc';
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

  formatDate(date: Date | any): any {
    // Fix Bug #2: Check if date is valid before formatting
    if (!date || date === '' || date === null || date === undefined) {
      return '';
    }
    
    // Check if date is a valid Date object or can be converted to one
    const parsedDate = new Date(date);
    if (isNaN(parsedDate.getTime())) {
      return '';
    }
    
    const month = (parsedDate.getMonth() + 1).toString().padStart(2, '0'); // Add 1 because months are 0-based
    const day = parsedDate.getDate().toString().padStart(2, '0');
    const year = parsedDate.getFullYear();
    ; `${month}/${day}/${year}`
    return new Date(new Date(date).getTime() -

      new Date(date).getTimezoneOffset() * 60000
    )
  }
  onSelectAll(event: any): void {
    // Fix: Track selection across all pages
    this.isSelectAllMode = this.selectAllState;
    
    if (this.activeIndex === 0) {
      // Subscribed tab
      this.subCompanyList.forEach(data => {
        data.selected = this.selectAllState;
        if (this.selectAllState) {
          // Add to selected set
          this.selectedCompanyIds.add(data.id);
        } else {
          // Remove from selected set
          this.selectedCompanyIds.delete(data.id);
        }
      });
    } else {
      // Registration Pending tab
      this.registerPendingCompanyList.forEach(data => {
        data.selected = this.selectAllState;
        if (this.selectAllState) {
          // Add to selected set
          this.selectedCompanyIds.add(data.id);
        } else {
          // Remove from selected set
          this.selectedCompanyIds.delete(data.id);
        }
      });
    }
  }
  onCheckboxChange(data: any) {
    console.log(`${data.name} selection state:`, data.selected);

    // Fix: Update tracked selection set
    if (data.selected) {
      this.selectedCompanyIds.add(data.id);
      // If checking while in select all mode, we can stay in select all mode
    } else {
      // If unchecking while in select all mode, add all other current page items to tracked set, then exit select all mode
      if (this.isSelectAllMode) {
        const currentList = this.activeIndex === 0 ? this.subCompanyList : this.registerPendingCompanyList;
        currentList.forEach(item => {
          if (item.id !== data.id) {
            this.selectedCompanyIds.add(item.id);
          }
        });
        this.isSelectAllMode = false;
      }
      this.selectedCompanyIds.delete(data.id);
    }

    // Update selectAllState based on current page
    this.updateSelectAllState();
  }

  // Fix: Helper method to update selectAllState based on current page items
  updateSelectAllState(): void {
    let allSelected: boolean;
    let noneSelected: boolean;
    
    if (this.activeIndex === 0) {
      // Subscribed tab
      allSelected = this.subCompanyList.length > 0 && this.subCompanyList.every(item => item.selected);
      noneSelected = this.subCompanyList.length === 0 || this.subCompanyList.every(item => !item.selected);
    } else {
      // Registration Pending tab
      allSelected = this.registerPendingCompanyList.length > 0 && this.registerPendingCompanyList.every(item => item.selected);
      noneSelected = this.registerPendingCompanyList.length === 0 || this.registerPendingCompanyList.every(item => !item.selected);
    }

    if (allSelected) {
      this.selectAllState = true; // All checkboxes on current page are selected
    } else if (noneSelected) {
      this.selectAllState = false; // None of the checkboxes on current page are selected
    } else {
      this.selectAllState = false; // Partial selection on current page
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

  onConfirm(): void {
    if (this.selectedCompany.status?.toLowerCase() === 'active') {
      this.deactiveConfirmation = false
      this.fetchDeactivateData()
    } else if (this.selectedCompany?.status?.toLowerCase() === 'inactive') {
      this.deactiveConfirmation = false
      this.fetchActivateData(this.selectedCompany.id);
    }

  }
  deactivePopup(): void {
    if (this.selectedCompany?.status?.toLowerCase() === 'active') {
      this.deactivationConfirmed = true;
    } else {
      this.onConfirm(); 
    }
  }

  getStatus(status: string) {
    if (status == 'Active') {
      return 'De-Activate'
    } else return 'Activate'
  }
  shouldShowReminder(reminderLabel: string, status: string): boolean {
   
    if (reminderLabel?.trim().toLowerCase() === 'Status' && status?.toLowerCase() === 'Pending') {
      return false;
    }
    // if (reminderLabel.trim() === 'Send Reminder' && status === 'Inactive') {
    //   return false;
    // }
    return true;
  }

  onBack() {
    window.history.back();
  }
   
  }







