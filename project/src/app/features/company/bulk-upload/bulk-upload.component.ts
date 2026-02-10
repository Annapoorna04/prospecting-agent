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
import { UserService } from '../../../shared/services/user.service';
import { validateEmailWithTwoDotsMax } from '../../../shared/validators/email-validators';
import { isPlatformBrowser } from '@angular/common';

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
    private userService: UserService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    // Parse login data from localStorage
    if (isPlatformBrowser(this.platformId)) {
      const loginDataString = localStorage.getItem('loginData');
      if (loginDataString) {
        try {
          this.loginData = JSON.parse(loginDataString);
        } catch (e) {
          this.loginData = null;
        }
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
    { label: 'BulkUsers', value: 'BulkUsers' },
    { label: 'BulkJobseekers', value: 'BulkJobseekers' },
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
    { label: 'Bulk Users', value: 'bulkUsers' },
    { label: 'Bulk Jobseekers', value: 'bulkJobseekers' }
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

    // Initialize userListForm for bulk user upload error handling
    this.userListForm = this.fb.group({
      data: this.fb.array([])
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

    // Load roles and privileges for bulk user upload
    this.loadRolesAndPrivileges();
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
      this.uploadFile(); // Automatically upload the file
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
      this.uploadFile(); // Automatically upload the file
    }
  }

  uploadFile() {
    const selectedValue = typeof this.selectedOption === 'object' ? this.selectedOption?.value : this.selectedOption;

    if (selectedValue === 'bulkJobOrder') {
      this.uploadBulkJobs();
    } else if (selectedValue === 'bulkUsers') {
      this.uploadBulkUsers();
    } else if (selectedValue === 'bulkJobseekers') {
      this.uploadBulkJobseekers();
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

  uploadBulkJobseekers() {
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

    this.companyService.uploadBulkCandidatesFile(createdBy, this.selectedFile, this.loginData?.companyID).subscribe({
      next: (response: any) => {
        this.isUploading = false;
        this.selectedFile = null;
        this.resetFileInput();
        this.toastService.add({
          summary: 'Bulk Upload',
          severity: 'success',
          detail: response.message
        });
        this.getFileMasters();
      },
      error: (error: any) => {
        this.isUploading = false;
        this.selectedFile = null;
        this.resetFileInput();
        this.toastService.add({
          summary: 'Bulk Upload Error',
          severity: 'error',
          detail: 'There was an error uploading the bulk jobseekers.'
        });
      }
    });
  }

  async uploadBulkUsers() {
    this.isUploading = true;

    try {
      // Read the file
      const temp = await this.readFile(this.selectedFile);
      this.finalResult = this.processExcelRetrievedData(temp);

      if (this.finalResult.error) {
        this.toastService.add({
          severity: 'error',
          summary: 'Bulk upload error',
          detail: this.finalResult?.message
        });
        this.isUploading = false;
        return;
      }

      if (this.finalResult.successData.length > 0) {
        let temp1 = JSON.parse(JSON.stringify(this.finalResult.successData));
        temp1 = temp1.map((e: any) => {
          let fo = { ...e };
          // Ensure CompanyRoleIDs is a valid number, not null or undefined
          if (fo.CompanyRoleIDs && fo.CompanyRoleIDs !== null && fo.CompanyRoleIDs !== undefined) {
            fo.CompanyRoleIDs = [parseInt(fo.CompanyRoleIDs)];
          } else {
            // If CompanyRoleIDs is null/undefined, try to get it from UserType/AccessLevel
            const roleId = this.getRoleId(fo.UserType || fo.AccessLevel, 'id');
            if (roleId && roleId !== null && roleId !== undefined) {
              fo.CompanyRoleIDs = [parseInt(roleId)];
            } else {
              // If still no valid role ID, mark as failure
              fo.remarks = "Invalid or missing role ID.";
              this.finalResult.failureData.push(fo);
              return null; // This will be filtered out
            }
          }
          return fo;
        }).filter((item: any) => item !== null); // Remove null items

        if (temp1.length === 0) {
          this.isUploading = false;
          this.selectedFile = null;
          this.resetFileInput();
          this.userListArray.clear();
          this.failureData = this.finalResult.failureData;
          this.failureData.forEach((e: any) => {
            this.addKeyUserList(e);
          });
          setTimeout(() => {
            this.showBulkErrorReportTrue = true;
          });
          return;
        }

        this.companyService.checkForDuplicateUser(temp1).subscribe({
          next: (data: any) => {
            let temp = JSON.parse(JSON.stringify(this.finalResult.successData));
            this.finalResult.successData = [];

            data.data.forEach((entry: any) => {
              const matchedEntry = temp.find((e: any) => e.Email === entry.email);
              if (entry.userExists) {
                let fo = { ...matchedEntry };
                fo.remarks = "User exist";
                this.finalResult.failureData.push(fo);
              } else {
                this.finalResult.successData.push(matchedEntry);
              }
            });

            if (this.finalResult.successData.length > 0) {
              let temp1 = JSON.parse(JSON.stringify(this.finalResult.successData));
              temp1 = temp1.map((e: any) => {
                let fo = { ...e };
                // Ensure CompanyRoleIDs is a valid number array
                if (fo.CompanyRoleIDs && fo.CompanyRoleIDs !== null && fo.CompanyRoleIDs !== undefined) {
                  fo.CompanyRoleIDs = [parseInt(fo.CompanyRoleIDs)];
                } else {
                  const roleId = this.getRoleId(fo.UserType || fo.AccessLevel, 'id');
                  if (roleId && roleId !== null && roleId !== undefined) {
                    fo.CompanyRoleIDs = [parseInt(roleId)];
                  } else {
                    fo.remarks = "Invalid or missing role ID.";
                    this.finalResult.failureData.push(fo);
                    return null;
                  }
                }
                return fo;
              }).filter((item: any) => item !== null);

              if (temp1.length === 0) {
                this.isUploading = false;
                this.selectedFile = null;
                this.resetFileInput();
                this.userListArray.clear();
                this.failureData = this.finalResult.failureData;
                this.failureData.forEach((e: any) => {
                  this.addKeyUserList(e);
                });
                setTimeout(() => {
                  this.showBulkErrorReportTrue = true;
                });
                return;
              }

              // Send the array directly instead of wrapping in an object
              this.companyService.bulkUploadNew(temp1).subscribe({
                next: (data: any) => {
                  this.isUploading = false;
                  this.selectedFile = null;
                  this.resetFileInput();

                  if (this.finalResult.failureData.length > 0) {
                    this.userListArray.clear();
                    this.failureData = this.finalResult.failureData;
                    this.failureData.forEach((e: any) => {
                      this.addKeyUserList(e);
                    });
                    this.showBulkErrorReportTrue = true;
                  }

                  this.toastService.add({
                    summary: 'Bulk Upload',
                    severity: 'success',
                    detail: data.message,
                  });
                  this.getFileMasters(); // Refresh the data after upload
                },
                error: (err: any) => {
                  this.isUploading = false;
                  this.selectedFile = null;
                  this.resetFileInput();
                  this.toastService.add({
                    severity: 'error',
                    summary: 'Bulk upload error',
                    detail: 'Error uploading data'
                  });
                }
              });
            } else {
              this.isUploading = false;
              this.selectedFile = null;
              this.resetFileInput();
              this.userListArray.clear();
              this.failureData = this.finalResult.failureData;
              this.failureData.forEach((e: any) => {
                this.addKeyUserList(e);
              });
              setTimeout(() => {
                this.showBulkErrorReportTrue = true;
              }, 200);
            }
          },
          error: (err: any) => {
            this.isUploading = false;
            this.selectedFile = null;
            this.resetFileInput();
            this.toastService.add({
              severity: 'error',
              summary: 'Bulk upload error',
              detail: 'Error uploading data'
            });
          }
        });
      } else {
        // If no successful data, show error dialog immediately
        this.isUploading = false;
        this.selectedFile = null;
        this.resetFileInput();
        this.userListArray.clear();
        this.failureData = this.finalResult.failureData;
        this.failureData.forEach((e: any) => {
          this.addKeyUserList(e);
        });
        setTimeout(() => {
          this.showBulkErrorReportTrue = true;
        }, 200);
      }
    } catch (error) {
      this.isUploading = false;
      this.selectedFile = null;
      this.resetFileInput();
      this.toastService.add({
        severity: 'error',
        summary: 'File Processing Error',
        detail: 'Error processing the uploaded file.'
      });
    }
  }

  readFile(file: File): Promise<any[]> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const data = reader.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { raw: true });
        resolve(jsonData);
      };
      reader.onerror = (error) => {
        reject(error);
      };
      reader.readAsBinaryString(file);
    });
  }

  processExcelRetrievedData(data: any): any {
    const result: any = { error: false, successData: [], failureData: [], message: '', total: 0 };
    const loginData: any = this.userService.getLoginData();
    const emailData = loginData.email.split('@');
    const mailFormat = emailData[emailData.length - 1];
    const emailRegex = /^[a-zA-Z0-9._%+-]*[a-zA-Z0-9]+[._%+-]*@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    if (data.length > 100) {
      result.error = true;
      result.message = "Can only process 100 data at a time.";
    } else if (data.length == 0) {
      result.error = true;
      result.message = "Cannot upload empty file";
    } else {
      data = data.map((entry: any) => {
        const formattedEntry: any = { ...entry };
        formattedEntry.InvitationFrom = loginData.userID;
        if (formattedEntry?.AccessLevel) {
          formattedEntry.UserType = formattedEntry?.AccessLevel;
          // Try to get CompanyRoleIDs from the entry, or derive it from AccessLevel
          if (formattedEntry?.CompanyRoleIDs) {
            // Keep the existing CompanyRoleIDs
          } else {
            const roleId = this.getRoleId(formattedEntry?.AccessLevel, 'id');
            if (roleId) {
              formattedEntry.CompanyRoleIDs = roleId;
            }
          }
        }
        return formattedEntry;
      });

      result.total = data.length;
      const uniqueEmails = new Set();
      data.forEach((entry: any) => {
        const formattedEntry: any = { ...entry };
        if (!formattedEntry.UserType || !formattedEntry.FirstName || !formattedEntry.LastName || !formattedEntry.Email) {
          formattedEntry.remarks = "Required fields are missing.";
          result.failureData.push(formattedEntry);
        } else if (formattedEntry.FirstName.length < 3 || formattedEntry.LastName.length < 3) {
          formattedEntry.remarks = "First name and last name must be at least 3 characters long.";
          result.failureData.push(formattedEntry);
        } else if (!emailRegex.test(formattedEntry.Email)) {
          formattedEntry.remarks = "Invalid email address format.";
          result.failureData.push(formattedEntry);
        } else if (!formattedEntry.Email.endsWith(`@${mailFormat}`)) {
          formattedEntry.remarks = "Email must belong to the company domain.";
          result.failureData.push(formattedEntry);
        } else if (uniqueEmails.has(formattedEntry.Email)) {
          formattedEntry.remarks = "Duplicate email address.";
          result.failureData.push(formattedEntry);
        } else if (!formattedEntry.CompanyRoleIDs) {
          formattedEntry.remarks = "Company role ID is required.";
          result.failureData.push(formattedEntry);
        } else {
          uniqueEmails.add(formattedEntry.Email);
          result.successData.push(formattedEntry);
        }
      });
    }
    return result;
  }

  getRoleId(data: any, type: any) {
    if (!this.allRoles || !Array.isArray(this.allRoles) || this.allRoles.length === 0) {
      return null;
    }

    let temp = JSON.parse(JSON.stringify(this.allRoles));
    temp = temp.filter((e: any) => {
      return type == 'id' ? e.companyRoleName == data : e?.companyRoleID == data;
    });
    return type == 'id' ? temp[0]?.companyRoleID : temp[0]?.companyRoleName;
  }

  get userListArray() {
    return this.userListForm.get('data') as FormArray;
  }

  createUserListDaata(data?: any) {
    return this.fb.group({
      FirstName: [data?.FirstName || '', Validators.required],
      LastName: [data?.LastName || '', Validators.required],
      Email: [data?.Email || '', [Validators.required, validateEmailWithTwoDotsMax]],
      UserType: [data?.UserType || '', Validators.required],
      CompanyRoleIDs: [data?.CompanyRoleIDs || '', Validators.required],
      remarks: [data?.remarks || '']
    });
  }

  addKeyUserList(data?: any) {
    this.userListArray.push(this.createUserListDaata(data));
  }

  closeBulkErrorReport() {
    this.showBulkErrorReportTrue = false;
    this.userListArray.clear();
  }

  reUploadData() {
    this.userListForm.markAllAsTouched();
    if (this.userListForm.invalid) {
      this.toastService.add({
        severity: 'error',
        summary: 'Invalid data',
        detail: 'Please enter valid data.'
      });
      return;
    }

    this.isUploading = true;
    this.finalResult = this.processExcelRetrievedData(this.userListForm.value.data);
    this.userListArray.clear();
    this.showBulkErrorReportTrue = false;

    // Process the corrected data
    if (this.finalResult.error) {
      this.toastService.add({
        severity: 'error',
        summary: 'Bulk upload error',
        detail: this.finalResult?.message
      });
      this.isUploading = false;
      return;
    }

    if (this.finalResult.successData.length > 0) {
      let temp1 = JSON.parse(JSON.stringify(this.finalResult.successData));
      temp1 = temp1.map((e: any) => {
        let fo = { ...e };
        // Ensure CompanyRoleIDs is a valid number array
        if (fo.CompanyRoleIDs && fo.CompanyRoleIDs !== null && fo.CompanyRoleIDs !== undefined) {
          fo.CompanyRoleIDs = [parseInt(fo.CompanyRoleIDs)];
        } else {
          const roleId = this.getRoleId(fo.UserType || fo.AccessLevel, 'id');
          if (roleId && roleId !== null && roleId !== undefined) {
            fo.CompanyRoleIDs = [parseInt(roleId)];
          } else {
            fo.remarks = "Invalid or missing role ID.";
            this.finalResult.failureData.push(fo);
            return null;
          }
        }
        return fo;
      }).filter((item: any) => item !== null);

      if (temp1.length === 0) {
        this.isUploading = false;
        this.selectedFile = null;
        this.resetFileInput();
        this.userListArray.clear();
        this.failureData = this.finalResult.failureData;
        this.failureData.forEach((e: any) => {
          this.addKeyUserList(e);
        });
        setTimeout(() => {
          this.showBulkErrorReportTrue = true;
        });
        return;
      }

      this.companyService.checkForDuplicateUser(temp1).subscribe({
        next: (data: any) => {
          let temp = JSON.parse(JSON.stringify(this.finalResult.successData));
          this.finalResult.successData = [];

          data.data.forEach((entry: any) => {
            const matchedEntry = temp.find((e: any) => e.Email === entry.email);
            if (entry.userExists) {
              let fo = { ...matchedEntry };
              fo.remarks = "User exist";
              this.finalResult.failureData.push(fo);
            } else {
              this.finalResult.successData.push(matchedEntry);
            }
          });

          if (this.finalResult.successData.length > 0) {
            let temp1 = JSON.parse(JSON.stringify(this.finalResult.successData));
            temp1 = temp1.map((e: any) => {
              let fo = { ...e };
              // Ensure CompanyRoleIDs is a valid number array
              if (fo.CompanyRoleIDs && fo.CompanyRoleIDs !== null && fo.CompanyRoleIDs !== undefined) {
                fo.CompanyRoleIDs = [parseInt(fo.CompanyRoleIDs)];
              } else {
                const roleId = this.getRoleId(fo.UserType || fo.AccessLevel, 'id');
                if (roleId && roleId !== null && roleId !== undefined) {
                  fo.CompanyRoleIDs = [parseInt(roleId)];
                } else {
                  fo.remarks = "Invalid or missing role ID.";
                  this.finalResult.failureData.push(fo);
                  return null;
                }
              }
              return fo;
            }).filter((item: any) => item !== null);

            if (temp1.length === 0) {
              this.isUploading = false;
              this.selectedFile = null;
              this.resetFileInput();
              this.userListArray.clear();
              this.failureData = this.finalResult.failureData;
              this.failureData.forEach((e: any) => {
                this.addKeyUserList(e);
              });
              setTimeout(() => {
                this.showBulkErrorReportTrue = true;
              });
              return;
            }

            // Send the array directly instead of wrapping in an object
            this.companyService.bulkUploadNew(temp1).subscribe({
              next: (data: any) => {
                this.isUploading = false;
                this.selectedFile = null;
                this.resetFileInput();

                if (this.finalResult.failureData.length > 0) {
                  this.userListArray.clear();
                  this.failureData = this.finalResult.failureData;
                  this.failureData.forEach((e: any) => {
                    this.addKeyUserList(e);
                  });
                  this.showBulkErrorReportTrue = true;
                }

                this.toastService.add({
                  summary: 'Bulk Upload',
                  severity: 'success',
                  detail: data.message,
                });
                this.getFileMasters(); // Refresh the data after upload
              },
              error: (err: any) => {
                this.isUploading = false;
                this.selectedFile = null;
                this.resetFileInput();
                this.toastService.add({
                  severity: 'error',
                  summary: 'Bulk upload error',
                  detail: 'Error uploading data'
                });
              }
            });
          } else {
            this.isUploading = false;
            this.selectedFile = null;
            this.resetFileInput();
            this.userListArray.clear();
            this.failureData = this.finalResult.failureData;
            this.failureData.forEach((e: any) => {
              this.addKeyUserList(e);
            });
            setTimeout(() => {
              this.showBulkErrorReportTrue = true;
            }, 200);
          }
        },
        error: (err: any) => {
          this.isUploading = false;
          this.selectedFile = null;
          this.resetFileInput();
          this.toastService.add({
            severity: 'error',
            summary: 'Bulk upload error',
            detail: 'Error uploading data'
          });
        }
      });
    } else {
      this.isUploading = false;
      this.selectedFile = null;
      this.resetFileInput();
      this.userListArray.clear();
      this.failureData = this.finalResult.failureData;
      this.failureData.forEach((e: any) => {
        this.addKeyUserList(e);
      });
      setTimeout(() => {
        this.showBulkErrorReportTrue = true;
      });
    }
  }

  downloadLogReport(fileID: number, source?: string): void {
    // Determine which service method to call based on the source
    const isJobseeker = source?.toLowerCase().includes('jobseeker') || source?.toLowerCase().includes('candidate');
    const isJobOrder = source?.toLowerCase().includes('job') || source?.toLowerCase().includes('order');

    const downloadObservable = isJobseeker
      ? this.companyService.downloadBulkJobseekerErrorDetails(fileID)
      : this.companyService.downloadBulkJobOrderErrorDetails(fileID);

    downloadObservable.subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;

        if (isJobseeker) {
          a.download = `jobseeker-error-report-${fileID}.xlsx`;
        } else if (isJobOrder) {
          a.download = `job-order-error-report-${fileID}.xlsx`;
        } else {
          a.download = `log-report-${fileID}.xlsx`;
        }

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
    } else if (selectedValue === 'bulkJobseekers') {
      this.companyService.bulkuploadjobseekerstemplate().subscribe({
        next: (data: any) => {

          if (data && data instanceof Blob) {
            try {
              saveAs(data, 'bulk_jobseekers_template.xlsx');
              this.toastService.add({
                severity: 'success',
                summary: 'Download Successful',
                detail: 'Bulk jobseekers template downloaded successfully.',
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
        error: (error: any) => {
          this.toastService.add({
            severity: 'error',
            summary: 'Download Failed',
            detail: 'Failed to download bulk jobseekers template. Please try again.',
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

  // Helper methods for safely getting form controls from the FormArray
  getFirstNameControl(index: number): FormControl {
    return this.userListArray.at(index).get('FirstName') as FormControl;
  }

  getLastNameControl(index: number): FormControl {
    return this.userListArray.at(index).get('LastName') as FormControl;
  }

  getEmailControl(index: number): FormControl {
    return this.userListArray.at(index).get('Email') as FormControl;
  }

  getUserTypeControl(index: number): FormControl {
    return this.userListArray.at(index).get('UserType') as FormControl;
  }

  getCompanyRoleIDsControl(index: number): FormControl {
    return this.userListArray.at(index).get('CompanyRoleIDs') as FormControl;
  }

  private loadRolesAndPrivileges(): void {
    if (!this.loginData?.companyID) {
      return;
    }

    this.companyService.getallrolesandprivilege(this.loginData.companyID).subscribe({
      next: (response: any) => {
        this.allRoles = response.data;
      },
      error: (error: any) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Roles and Privileges',
          detail: 'Unable to load roles and privileges. Please try again.',
          life: 3000
        });
      }
    });
  }
}