import { Component, Inject, PLATFORM_ID, ViewChild } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ICompanyUser, IEditCompanyUserFormGroup } from '../models/company.model';
import { CompanyService } from '../services/company.service';
import { getDefaultCompany, ICompany } from '../../../core/interfaces/company';
import { ICountry } from '../../../shared/models/master-data.model';
import { MessageService, ConfirmationService } from 'primeng/api';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { NavigationStart, Router } from '@angular/router';
import { Subscription, debounceTime } from 'rxjs';
import { UserService } from '../../../shared/services/user.service';
import * as XLSX from 'xlsx';
import saveAs from 'file-saver';
import { validateEmailWithTwoDotsMax } from '../../../shared/validators/email-validators';
import { isPlatformBrowser } from "@angular/common";
import { Calendar } from 'primeng/calendar';


@Component({
  selector: 'hb-bulk-upload',
  templateUrl: './bulk-upload.component.html',
  styleUrl: './bulk-upload.component.scss'
})
export class BulkUploadComponent {

  public routerSubscription: Subscription | undefined;

  constructor(
    public companyService: CompanyService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private fb: FormBuilder,

    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    if (this.loginData) {
      try {
        this.loginData = JSON.parse(this.loginData);
      } catch (e) {
        this.loginData = null;
      }
    }
  }
  @ViewChild('calendarRef') calendarRef!: Calendar;
  company: ICompany = getDefaultCompany();
  loginData: any = localStorage.getItem('loginData')
  selectedOption: string | null = null;
  finalResult: any
  failureData: any
  showBulkErrorReportTrue = false
  userListForm: FormGroup = new FormGroup({})
  approvedUsers: ICompanyUser[] = [];
  pendingUsers: ICompanyUser[] = [];
  pendingUsersCount: number = 0;
  pendingUsersCountDisplay: string = '0';
  approvedgridActions: any[] = [];
  pendinggridActions: any[] = [];
  currentCompany!: ICompany | null;
  gridColumns: any = [];
  clonedUsers: { [s: string]: any; } = {};
  users: any[] = []
  allUsers: any[] = [];
  totalRecord: any = null
  currentPage: any = 1
  rowPerpage: any = 10
  showRoleError = false;
  displayActionModal: boolean = false;
  identityUserID: string | undefined = '';
  editUser: any | null = null;
  editUserModal: boolean = false;
  deleteUserModal: boolean = false;
  disableDelete: boolean = false;
  obs: Subscription = new Subscription;
  toDeleteIndex: number = -1;
  showFileUpload: boolean = false;
  fileSelected: boolean = false;
  selectedFile: any;
  allRoles: any;
  searchForm: FormGroup = new FormGroup({})
  editUserForm!: FormGroup<IEditCompanyUserFormGroup>;
  isdCodes?: ICountry[] = [];
  assignRole = {
    showPopup: false,
    userId: 0,
    userName: ''
  }
  showDateError = false;
  selectedDateRange: Date[] = [];
  fromDate: Date | null = null;
  toDate: Date | null = null;
  searchFileName: string | null = null;
  statustype: { label: string; value: string } = { label: 'All', value: 'ALL' };
  selectedSourceType: { label: string; value: string } = { label: 'All', value: 'ALL' };
  sourcetype = [
    { label: 'All', value: 'ALL' },
    { label: 'API', value: 'API' },
    { label: 'BulkJobPost', value: 'BulkJobPost' },
  ]

  statustypes = [
    { label: 'All', value: 'ALL' },
    { label: 'Successful', value: 'Successful' },
    { label: 'Failed', value: 'Failed' }
  ];

  uploadTypes = [
    { label: 'Select Upload Type', value: null },
    { label: 'Bulk Job Order', value: 'bulkJobOrder' },
    { label: 'Bulk Users', value: 'bulkUsers' }
  ];

  ngOnInit() {

    this.gridColumns = [
      { title: 'uploadedAt', field: 'uploadedAt', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'fileName', field: 'fileName', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'status', field: 'status', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
      { title: 'errorreport', field: 'errorreport', sortable: true, filter: { type: 'text', display: null, matchMode: null } },
    ];

    this.searchForm = this.fb.group({
      searchStr: [null],
      fileName: [null],
      action: [null],
      companyID: [this.loginData?.companyID],
    });

    this.searchForm.get('searchStr')?.valueChanges
      .pipe(debounceTime(300))
      .subscribe(() => {
        this.currentPage = 1;
        this.getFileMasters();
      });

    this.getFileMasters();
  }

  initFileUpload() {
    if (!this.selectedOption) return;
    this.showFileUpload = true;
    this.fileSelected = false;
  }

  clearRange() {
    this.selectedDateRange = [];
    this.onDateRangeChange();
  }

  setQuickRange(days: number) {
    const today = new Date();
    const startDate = new Date();
    startDate.setDate(today.getDate() - (days - 1));
    this.selectedDateRange = [startDate, today];
    if (this.calendarRef) {
      this.calendarRef.hideOverlay();
    }
    this.onDateRangeChange();
  }

  onDateRangeChange() {
    if (this.selectedDateRange?.length === 2) {
      const localStart = new Date(this.selectedDateRange[0]);
      localStart.setHours(0, 0, 0, 0);
      this.fromDate = new Date(localStart);

      const localEnd = new Date(this.selectedDateRange[1]);
      localEnd.setHours(23, 59, 59, 999);
      this.toDate = new Date(localEnd);

      this.showDateError = this.toDate < this.fromDate;
    } else {
      this.fromDate = null;
      this.toDate = null;
      this.showDateError = false;
    }

    this.getFileMasters();
  }


  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;

    if (input.files && input.files.length > 0) {
      this.fileSelected = true;
      const file = input.files[0];
      this.selectedFile = file;
    } else {
      this.fileSelected = false;
    }
  }

  uploadBulkJobs() {
    this.loadingService.showLoading();
    const companyCode = this.loginData?.companyCode;
    const createdBy = this.loginData?.email;

    if (!this.selectedFile || !companyCode || !createdBy) {
      this.loadingService.hideLoading();
      this.showFileUpload = false;
      this.toastService.add({
        severity: 'error',
        summary: 'Missing Information',
        detail: 'Please ensure file, company code, and creator are provided.'
      });
      return;
    }

    this.companyService.uploadBulkJobsFile(companyCode, createdBy, this.selectedFile).subscribe({
      next: (response) => {
        this.showFileUpload = false;
        this.toastService.add({
          summary: 'Bulk Upload',
          severity: 'success',
          detail: response.message
        });
        this.loadingService.hideLoading();
        this.ngOnInit();
      },
      error: (error) => {
        this.showFileUpload = false;
        this.toastService.add({
          summary: 'Bulk Upload Error',
          severity: 'error',
          detail: 'There was an error uploading the bulk jobs.'
        });
        this.loadingService.hideLoading();
      }
    });
  }

  downloadLogReport(fileID: number): void {
    this.companyService.downloadFileDetails(fileID).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `log-report-${fileID}.xlsx`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => {
        this.toastService.add({
          severity: 'error',
          summary: 'Download Failed',
          detail: 'Unable to download the log report.',
          life: 3000
        });
      }
    });
  }

  onSearchChange(): void {
    this.currentPage = 1;
    this.getFileMasters();
  }

  formatDateToLocalISOString(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');

    return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`;
  }

  getFileMasters(): void {
    this.loadingService.showLoading();

    const companyID = this.loginData?.companyID || 0;
    const fromDate = this.fromDate ? this.formatDateToLocalISOString(this.fromDate) : undefined;
    const toDate = this.toDate ? this.formatDateToLocalISOString(this.toDate) : undefined;
    const fileNameSearch = this.searchForm.get('searchStr')?.value || undefined;
    const status = this.statustype?.value && this.statustype.value !== 'ALL' ? this.statustype.value : "";
    const source = this.selectedSourceType?.value !== 'ALL' ? this.selectedSourceType?.value : "";
    const largePageSize = 10000;

    this.companyService.getAllFileMasters(
      1,
      largePageSize,
      true,
      companyID,
      fromDate,
      toDate,
      fileNameSearch,
      status,
      source
    ).subscribe({
      next: (response: any) => {
        const items = response?.data?.items || [];

        this.allUsers = Array.isArray(items)
          ? items.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())
          : [];

        this.totalRecord = this.allUsers.length;
        this.setPageData(this.currentPage);
        this.loadingService.hideLoading();
      },
      error: () => {
        const errorMessage = sessionStorage.getItem('errorMassage') || 'Unable to load file masters.';
        this.toastService.add({
          severity: 'error',
          summary: 'File Masters',
          detail: errorMessage,
          life: 3000
        });
        this.loadingService.hideLoading();
      }
    });
  }

  setPageData(page: number) {
    this.currentPage = page;
    const start = (page - 1) * this.rowPerpage;
    const end = start + this.rowPerpage;
    this.users = this.allUsers.slice(start, end);
  }

  onPageChange(event: any) {
    const newPage = Math.floor(event.first / event.rows) + 1;
    this.rowPerpage = event.rows;
    this.setPageData(newPage);
  }

  downloadCSVTemplate() {
    this.companyService.bulkuploadjobposttemplate().subscribe((data: any) => {
      if (data) {
        saveAs(data, 'bulk_upload_template.xlsx')
      }
    })
  }

}