import { Component, OnInit } from '@angular/core';
import { SuperAdminServiceService } from '../super-admin-service.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { Router } from '@angular/router';
import { ActivatedRoute } from '@angular/router';
import { CompanyService } from '../../company/services/company.service';

interface SuperAdminCompany {
  company: string;
  logoUrl: string;
  registrationDate: Date;
  paymentDate: Date;
  location: string;
  plan: 'Free' | 'Basic' | 'Premium';
  status: 'Active' | 'Inactive';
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

@Component({
  selector: 'hb-super-admin-company',
  templateUrl: './super-admin-company.component.html',
  styleUrl: './super-admin-company.component.scss'
})

export class SuperAdminCompanyComponent implements OnInit {
  filterPayload!: SubscribedSuperAdminPayload
  companyProfiles: any[] = [];
  totalPages: number = 0;
  totalRecords: number = 0;
  companyStatusCount: any[] = [];
  first: number = 1;
  rows: number = 10;
  currentPage: any = 1
  pageOffSet: number = 1;
  pageSize: number = 10;
  registerPendingCompanyProfiles: any[] = []; // Array to hold raw company profile data
  registerPendingCompanyList: any[] = []; // Mapped list for display
  registerPendingTotalPages: number = 0; // Total pages for pagination
  registerPendingTotalRecords: number = 0; // Total records count
  isSubscription: boolean = true;
  isRegistration: boolean = false;
  superadmincompany: SuperAdminCompany[] = [];
  subCompanyList: any[] = [];
  subscribedList = [];
  registrationPendingList = [];

  constructor(
    private superAdminServiceService: SuperAdminServiceService,
    private loader: LoadingSpinnerService,
    private router: Router,
    private route: ActivatedRoute,
    public companySerice: CompanyService,
  ) { }

  ngOnInit(): void {
    this.buildFilterPayload()
    this.fetchCompanyProfiles();
    this.fetchRegisterPendingCompanyProfiles();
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
  }

  mapResponseTosubCompanyList(res: any): any[] {
    const companyProfiles = res?.data?.companyProfiles || [];
    return companyProfiles.map((profile: any) => ({
      id: profile.companyID || 0,
      logo: profile.logoUrl || '../../../../assets/icons/logo-1 1.svg',
      name: profile.companyName || 'Unknown Company', // Use companyName or default
      registrationDate: profile.registeredDate, // Format registration date
      paymentDate: profile.paymentDate, // Format payment date
      plan: profile.subscriptionName, // Map plan type from subscriptionName
      status: profile.status, // Determine status from isActive
      location: profile.location || 'Location Not Available', // Use provided location or default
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
      location: profile.address || 'Location Not Available',
    }));
  }

  onPageSubChange(e: any): void {
    console.log({ e })
    if (e.page + 1 !== this.pageOffSet || e.rows !== this.pageSize) {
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
    this.loader.showLoading()
    this.superAdminServiceService.getSuperAdminProfile(this.filterPayload).subscribe({
      next: (response) => {
        console.log('Fetched Company Profiles:', response);
        if (response.success && response.data) {
          // Extract the company profiles and pagination details
          this.companyProfiles = response.data.companyProfiles;
          this.totalPages = response.data.totalPages;
          this.totalRecords = response.data.totalRecords;
          this.companyStatusCount = response.data.companyStatusCount;
          this.registerPendingCompanyList = this.mapResponseToRegisterCompanyList(response);
          // Map the respo  nse data to the desired format
          this.subCompanyList = this.mapResponseTosubCompanyList(response);
        }
        this.loader.hideLoading()
      },
      error: (err) => {
        console.error('Error fetching company profiles:', err);
      },
    });
  }
  onCompanyNameClick(data:any):void{
    // sessionStorage.setItem('selectedJobPostedby', data?.postedBY)
    console.log('Data received:', data); 
    console.log('Company ID:', data?.id); 
    this.router.navigateByUrl(`superAdmin/company/view-superadmin-company?companyID=${data.id}`)
  }
  fetchRegisterPendingCompanyProfiles(): void {
    this.loader.showLoading();
    this.superAdminServiceService.getRegisterAdminProfile(this.filterPayload).subscribe({
      next: (response) => {
        console.log('Fetched Register Pending Companies:', response);
        if (response.success && response.data) {
          this.registerPendingCompanyProfiles = response.data.companyProfiles || [];
          this.registerPendingTotalPages = response.data.totalPages || 0;
          this.registerPendingTotalRecords = response.data.totalRecords || 0;
          this.registerPendingCompanyList = this.mapResponseToRegisterCompanyList(response);
        }
        this.loader.hideLoading();
      },
      error: (err) => {
        console.error('Error fetching register pending profiles:', err);
        this.loader.hideLoading();
      },
    });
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
}
