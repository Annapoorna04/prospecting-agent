import { Component, Inject, PLATFORM_ID, ViewChild, HostListener, OnInit, OnDestroy } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ICompanyUser, IEditCompanyUserFormGroup } from '../models/company.model';
import { CompanyService } from '../services/company.service';
import { getDefaultCompany, ICompany } from '../../../core/interfaces/company';
import { ICountry } from '../../../shared/models/master-data.model';
import { MessageService } from 'primeng/api';
import { Subscription, debounceTime, distinctUntilChanged } from 'rxjs';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { Calendar } from 'primeng/calendar';

@Component({
  selector: 'hb-bulk-upload',
  templateUrl: './bulk-upload.component.html',
  styleUrl: './bulk-upload.component.scss'
})
export class BulkUploadComponent implements OnInit, OnDestroy {

  public routerSubscription: Subscription | undefined;
  private searchSubscription: Subscription = new Subscription();

  @ViewChild('calendarRef') calendarRef!: Calendar;
  @ViewChild('fileInput') fileInput!: any;
  company: ICompany = getDefaultCompany();
  loginData: any = null;

  constructor(
    public companyService: CompanyService,
    private toastService: MessageService,
    private fb: FormBuilder,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    // Parse login data from localStorage
    const loginDataString = localStorage.getItem('loginData');
    if (loginDataString) {
      try {
        this.loginData = JSON.parse(loginDataString);
      } catch (e) {
        this.loginData = null;
      }
    }
  }
  selectedOption: any = null;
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
  currentPage: number = 1
  rowPerpage: number = 10
  totalPages: number = 1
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
  isDragOver: boolean = false;
  isUploading: boolean = false;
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
  statustype: any = null;
  selectedSourceType: any = null;

  // Add watchers for dropdown changes
  private previousStatusType: string = '';
  private previousSourceType: string = '';
  sourcetype = [
    { label: 'All', value: 'All' },
    { label: 'API', value: 'API' },
    { label: 'BulkJobPost', value: 'BulkJobPost' },
  ]

  statustypes = [
    { label: 'All', value: 'All' },
    { label: 'Successful', value: 'Successful' },
    { label: 'Failed', value: 'Failed' },
    { label: 'Completed', value: 'Completed' },
    { label: 'Processing', value: 'Processing' }
  ];

  uploadTypes = [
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

    // Setup search with debouncing
    const searchControl = this.searchForm.get('searchStr');
    if (searchControl) {
      this.searchSubscription = searchControl.valueChanges
        .pipe(
          debounceTime(500),
          distinctUntilChanged()
        )
        .subscribe(() => {
          this.currentPage = 1;
          this.getFileMasters();
        });
    }

    // Load data on component initialization
    this.getFileMasters();
  }

  ngOnDestroy() {
    if (this.searchSubscription) {
      this.searchSubscription.unsubscribe();
    }
  }

  openFileManager() {
    if (!this.selectedOption) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Upload Type Required',
        detail: 'Please select an upload type first.',
        life: 3000
      });
      return;
    }
    this.fileInput.nativeElement.click();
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

    this.currentPage = 1;
    this.getFileMasters();
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;

    if (input.files && input.files.length > 0) {
      const file = input.files[0];

      // Validate file type
      if (!file.name.toLowerCase().endsWith('.xlsx')) {
        this.toastService.add({
          severity: 'error',
          summary: 'Invalid File Type',
          detail: 'Please select only .xlsx files.',
          life: 3000
        });
        this.resetFileInput();
        return;
      }

      // Validate file size (max 10MB)
      const maxSize = 10 * 1024 * 1024; // 10MB in bytes
      if (file.size > maxSize) {
        this.toastService.add({
          severity: 'error',
          summary: 'File Too Large',
          detail: 'File size must be less than 10MB.',
          life: 3000
        });
        this.resetFileInput();
        return;
      }

      this.selectedFile = file;
      this.uploadBulkJobs(); // Automatically upload the file
    }
  }

  private resetFileInput() {
    if (this.fileInput && this.fileInput.nativeElement) {
      this.fileInput.nativeElement.value = '';
    }
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (this.selectedOption) {
      this.isDragOver = true;
    }
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = false;
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = false;

    if (!this.selectedOption) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Upload Type Required',
        detail: 'Please select an upload type first.',
        life: 3000
      });
      return;
    }

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      const file = files[0];

      // Check file type
      if (!file.name.toLowerCase().endsWith('.xlsx')) {
        this.toastService.add({
          severity: 'error',
          summary: 'Invalid File Type',
          detail: 'Please upload only .xlsx files.',
          life: 3000
        });
        return;
      }

      // Check file size (max 10MB)
      const maxSize = 10 * 1024 * 1024; // 10MB in bytes
      if (file.size > maxSize) {
        this.toastService.add({
          severity: 'error',
          summary: 'File Too Large',
          detail: 'File size must be less than 10MB.',
          life: 3000
        });
        return;
      }

      this.selectedFile = file;
      this.uploadBulkJobs(); // Automatically upload the file
    }
  }

  uploadBulkJobs() {
    this.isUploading = true;
    const companyCode = this.loginData?.companyCode;
    const createdBy = this.loginData?.email;

    if (!this.selectedFile || !companyCode || !createdBy) {
      this.isUploading = false;
      this.toastService.add({
        severity: 'error',
        summary: 'Missing Information',
        detail: 'Please ensure file, company code, and creator are provided.'
      });
      return;
    }

    this.companyService.uploadBulkJobsFile(companyCode, createdBy, this.selectedFile).subscribe({
      next: (response) => {
        this.isUploading = false;
        this.selectedFile = null;
        this.resetFileInput();
        this.toastService.add({
          summary: 'Bulk Upload',
          severity: 'success',
          detail: response.message
        });
        this.getFileMasters(); // Refresh the data after upload
      },
      error: (error) => {
        this.isUploading = false;
        this.selectedFile = null;
        this.resetFileInput();
        this.toastService.add({
          summary: 'Bulk Upload Error',
          severity: 'error',
          detail: 'There was an error uploading the bulk jobs.'
        });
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

    const companyID = this.loginData?.companyID || 0;
    const fromDate = this.fromDate ? this.formatDateToLocalISOString(this.fromDate) : undefined;
    const toDate = this.toDate ? this.formatDateToLocalISOString(this.toDate) : undefined;
    const fileNameSearch = this.searchForm.get('searchStr')?.value || undefined;
    const status = this.statustype?.value && this.statustype.value !== 'All' ? this.statustype.value : "";
    const source = this.selectedSourceType?.value && this.selectedSourceType.value !== 'All' ? this.selectedSourceType.value : "";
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
        this.totalPages = Math.ceil(this.totalRecord / this.rowPerpage);
        this.setPageData(this.currentPage);
      },
      error: (error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'File Masters',
          detail: 'Unable to load file masters. Please try again.',
          life: 3000
        });
      }
    });
  }

  setPageData(page: number) {
    this.currentPage = page;
    const start = (page - 1) * this.rowPerpage;
    const end = start + this.rowPerpage;
    this.users = this.allUsers.slice(start, end);
  }

  onPageChange(page: number) {
    this.currentPage = page;
    this.setPageData(page);
  }

  downloadCSVTemplate() {
    if (!this.selectedOption) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Selection Required',
        detail: 'Please select an upload type first.',
        life: 3000
      });
      return;
    }

    const selectedValue = typeof this.selectedOption === 'object' ? this.selectedOption?.value : this.selectedOption;
    if (!selectedValue) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Selection Required',
        detail: 'Please select an upload type first.',
        life: 3000
      });
      return;
    }

    // Download different templates based on selection
    if (selectedValue === 'bulkJobOrder') {
      this.companyService.bulkuploadjobposttemplate().subscribe({
        next: (data: any) => {

          if (data && data instanceof Blob) {
            try {
              saveAs(data, 'bulk_job_order_template.xlsx');
              this.toastService.add({
                severity: 'success',
                summary: 'Download Successful',
                detail: 'Bulk job order template downloaded successfully.',
                life: 3000
              });
            } catch (saveError) {
              this.toastService.add({
                severity: 'error',
                summary: 'Save Failed',
                detail: 'Failed to save the downloaded file.',
                life: 3000
              });
            }
          } else {
            this.toastService.add({
              severity: 'error',
              summary: 'Download Failed',
              detail: 'Invalid response from server. Please try again.',
              life: 3000
            });
          }
        },
        error: (error) => {
          this.toastService.add({
            severity: 'error',
            summary: 'Download Failed',
            detail: 'Failed to download bulk job order template. Please try again.',
            life: 3000
          });
        }
      });
    } else if (selectedValue === 'bulkUsers') {
      if (!this.loginData?.companyID) {
        this.toastService.add({
          severity: 'error',
          summary: 'Download Failed',
          detail: 'Company ID not found. Please log in again.',
          life: 3000
        });
        return;
      }

      this.companyService.bulkuploadusertemplate(this.loginData.companyID).subscribe({
        next: (data: any) => {

          if (data && data instanceof Blob) {
            try {
              saveAs(data, 'bulk_users_template.xlsx');
              this.toastService.add({
                severity: 'success',
                summary: 'Download Successful',
                detail: 'Bulk users template downloaded successfully.',
                life: 3000
              });
            } catch (saveError) {
              this.toastService.add({
                severity: 'error',
                summary: 'Save Failed',
                detail: 'Failed to save the downloaded file.',
                life: 3000
              });
            }
          } else {
            this.toastService.add({
              severity: 'error',
              summary: 'Download Failed',
              detail: 'Invalid response from server. Please try again.',
              life: 3000
            });
          }
        },
        error: (error) => {
          this.toastService.add({
            severity: 'error',
            summary: 'Download Failed',
            detail: 'Failed to download bulk users template. Please try again.',
            life: 3000
          });
        }
      });
    }
  }

  // Filter bar methods
  onStatusChange(event: any) {
    // Handle null/empty selection
    if (!event || event === '') {
      this.statustype = null;
    } else if (typeof event === 'string') {
      const selectedOption = this.statustypes.find(option => option.value === event);
      if (selectedOption) {
        this.statustype = selectedOption;
      }
    }
    this.currentPage = 1;
    this.getFileMasters();
  }

  onUploadTypeFilterChange(event: any) {
    // Handle null/empty selection
    if (!event || event === '') {
      this.selectedSourceType = null;
    } else if (typeof event === 'string') {
      const selectedOption = this.sourcetype.find(option => option.value === event);
      if (selectedOption) {
        this.selectedSourceType = selectedOption;
      }
    }
    this.currentPage = 1;
    this.getFileMasters();
  }

  // Getter for search form control
  get searchControl(): FormControl {
    return this.searchForm.get('searchStr') as FormControl;
  }

}