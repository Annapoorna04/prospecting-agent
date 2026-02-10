import { Component, Inject, Input, input, PLATFORM_ID, ViewChild } from '@angular/core';
import { CoreModule } from "../../../core/core.module";
import { SharedModule } from "../../../shared/shared.module";
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Panel } from 'primeng/panel';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { jobSeekersData, SuperAdminServiceService } from '../super-admin-service.service';
import { ActivatedRoute, NavigationStart, Router } from '@angular/router';
import { subscribe } from 'diagnostics_channel';
import { CommonService } from '../../../shared/services/common.service';
import { number } from 'card-validator';
import { getDefaultMasterData } from '../../../core/store/master-data/master-data.state';
import { IMasterData } from '../../../shared/models/master-data.model';
import { IAppState } from '../../../core/store/core.state';
import { Store } from '@ngrx/store';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { isPlatformBrowser } from '@angular/common';
import { MessageService } from 'primeng/api';
export interface activateDeactivatePayload {
  status: string,
  userID: number,
  usersType: string,
  deactivationReason?: string | null
}
@Component({
  selector: 'hb-super-admin-jobseekers',
  templateUrl: './super-admin-jobseekers.component.html',
  styleUrl: './super-admin-jobseekers.component.scss'
})
export class SuperAdminJobseekersComponent {
  @Input() userId!: string;
  @ViewChild('toggleablePanel') toggleablePanel: Panel | any;
  @ViewChild('toggleablePanel1') toggleablePanel1: Panel | any;
  @ViewChild('toggleablePane2') toggleablePane2: Panel | any;
  @ViewChild('toggleablePanel3') toggleablePanel3: Panel | any;
  @ViewChild('toggleablePanel4') toggleablePanel4: Panel | any;
  @ViewChild('toggleablePanel5') toggleablePanel5: Panel | any;
  @ViewChild('toggleablePanel6') toggleablePanel6: Panel | any;

  candidateList: any = []
  viewJobseeker!: jobSeekersData
  pageSizeList = [
    { value: 10 },
    { value: 20 },
    { value: 30 },
    { value: 40 }
  ]
  sortByList = [{ name: 'Experience Asc', value: 'Experience_Asc' }, { name: 'Experience Desc', value: 'Experience_Dsc' }];
  selectAllChecked = false;
  numberModal = false
  showExtraLocation: boolean = false;
  locationTemp: any
  totalRecords: number = 0;
  seletedNumber: any
  isBlocked: { [key: number]: boolean } = {};
  paginationArray: any[] = []
  departmentTemp: any // Search term for filtering departments
  showExtraDepartment: boolean = false;
  industryTemp: string = ''; // Search term for filtering industries
  showExtraInductry: boolean = false;
  selectAllState: boolean = false;
  first: number = 0;
  rows: number = 10;
  skillsTemp: any

  departmentFilterListMaster: any = []
  departmentFilterList: any = []
  locationFilterList: any = []
  locationFilterListMaster: any = []
  IndustryFilterList: any = []
  IndustryFilterListMaster: any = []
  skillsFilterList: any = []
  skillsFilterListMaster: any = []
  dialogVisible: boolean = false;
  selectedId: any = null;
  selectedCandidate: any;
  totalPagesJob: number = 0
  dialogMessage = '';
  activateDeactivate!: activateDeactivatePayload
  viewJobseekerForm: FormGroup = new FormGroup({})
  masterData: IMasterData = getDefaultMasterData();
  images = {
    dummy: `/assets/app-images/dummy-user.png`
  };
  jobPostInterviewFormGroup: any;
  deactivationReason: string | null = null
  deactivationConfirmed: boolean = false;

  constructor(
    private fb: FormBuilder,
    private loadingService: LoadingSpinnerService,
    private superAdminServiceService: SuperAdminServiceService,
    private commonService: CommonService,
    private store: Store<IAppState>,
    private router: Router,
    private toastService: MessageService,
    private activatedRoute: ActivatedRoute,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.jobPostInterviewFormGroup = this.fb.group({
      jobPostCode: [''],
      startTime: [''],
      round: [''],
      candidateEmail: [''],
      interviewerEmail: [''],
      duration: ['']
    });
  }

  ngOnInit(): void {
    this.store.select(selectMasterData).subscribe(masterData => {
      this.masterData = masterData
      this.departmentFilterList = JSON.parse(JSON.stringify(this.masterData.departments))
      this.departmentFilterList = this.departmentFilterList.map((department: any) => {
        let temp = { ...department }
        temp.count = 0
        temp.display = false
        return temp
      })

      this.IndustryFilterList = JSON.parse(JSON.stringify(this.masterData.industries))
      this.IndustryFilterList = this.IndustryFilterList.map((industry: any) => {
        let temp = { ...industry }
        temp.count = 0
        temp.display = false
        return temp
      })

      this.locationFilterList = JSON.parse(JSON.stringify(this.masterData.cities))
      this.locationFilterList = this.locationFilterList.map((city: any) => {
        let temp = { ...city }
        temp.count = 0
        temp.display = false
        return temp
      })

      this.skillsFilterList = JSON.parse(JSON.stringify(this.masterData.skills))
      this.skillsFilterList = this.skillsFilterList.map((city: any) => {
        let temp = { ...city }
        temp.count = 0
        temp.display = true
        return temp
      })
      this.skillsFilterListMaster = JSON.parse(JSON.stringify(this.skillsFilterList))

    })
    this.buildForm();
    this.activatedRoute.queryParams.subscribe((params) => {
      if (Object.keys(params).length) {
        const location = params['location'] ? params['location'].split(',').map(Number) : [];
        const industry = params['industry'] ? params['industry'].split(',').map(Number) : []; 
        
        // Parse experience values as numbers
        const minExp = params['minExp'] && params['minExp'] !== '' ? Number(params['minExp']) : 0;
        const maxExp = params['maxExp'] && params['maxExp'] !== '' ? Number(params['maxExp']) : null;
        
        const isIDVerified = params['isIDVerified'] === 'true' ? true : (params['isIDVerified'] === 'false' ? false : null);
        
        const pageOffSet = params['pageOffSet'] || 1;
        const pageSize = params['pageSize'] || 10;
        this.viewJobseekerForm.patchValue({
          searchParameter: params['searchParameter'] || '',
          minExp: minExp,
          maxExp: maxExp,
          pageOffSet: pageOffSet,
          pageSize: pageSize,
          minSal: params['minSal'] || null,
          maxSal: params['maxSal'] || null,
          sortByAsc: params['sortByAsc'] === 'true',
          currentCompany: params['currentCompany'] || null,
          currentDesignation: params['currentDesignation'] || null,
          departmentAndRole: params['departmentAndRole'] || null,
          industry: industry,
          location: location,
          isIDVerified: isIDVerified,
        });
        // Sync first with pageOffSet (pageOffSet is 1-indexed, first is 0-indexed)
        this.first = (pageOffSet - 1) * pageSize;
        this.rows = pageSize;
      }
      else {
        this.viewJobseekerForm.reset({
          searchParameter: '',
          minExp: 0,
          maxExp: null,
          pageOffSet: 1,
          pageSize: 10,
          minSal: null,
          maxSal: null,
          sortByAsc: false,
          currentCompany: null,
          currentDesignation: null,
          departmentAndRole: null,
          industry: null,
          isIDVerified: null,
        });
        // Sync first with pageOffSet (pageOffSet is 1-indexed, first is 0-indexed)
        this.first = 0;
        this.rows = 10;
      }
    })
    this.fetchCandidate();

  }

  ngOnDestory(): void {
    this.viewJobseekerForm.reset({
      searchParameter: '',
      minExp: 0,
      maxExp: null,
      pageOffSet: 1,
      pageSize: 10,
      minSal: null,
      maxSal: null,
      sortByAsc: false,
      currentCompany: null,
      currentDesignation: null,
      departmentAndRole: null,
      industry: null,
    });
  }

  ngAfterViewInit(): void {
    this.toggleablePanel.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel1.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel1.expandIcon = 'pi pi-chevron-up';
    this.toggleablePane2.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePane2.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel3.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel3.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel4.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel4.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel5.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel5.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel6.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel6.expandIcon = 'pi pi-chevron-up';
  }

  fetchCandidate() {
    this.loadingService.showLoading();
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem("job-seeker-filter", JSON.stringify(this.viewJobseekerForm.value));
    }
    const viewJobseekerForm = { ...this.viewJobseekerForm.value };
    
    // Ensure search parameter is trimmed
    if (viewJobseekerForm.searchParameter) {
      viewJobseekerForm.searchParameter = viewJobseekerForm.searchParameter.trim();
    }
    
    // Ensure experience values are valid numbers
    if (viewJobseekerForm.minExp !== null && viewJobseekerForm.minExp !== undefined) {
      viewJobseekerForm.minExp = Number(viewJobseekerForm.minExp);
    }
    if (viewJobseekerForm.maxExp !== null && viewJobseekerForm.maxExp !== undefined) {
      viewJobseekerForm.maxExp = Number(viewJobseekerForm.maxExp);
    }
    
    // Add companyID to payload (null for super admin as they view all companies)
    viewJobseekerForm.companyID = null;
    
    this.superAdminServiceService.getJobseekersData(viewJobseekerForm).subscribe({
      next: (data: any) => {
        this.loadingService.hideLoading()
        Object.keys(data.data).forEach((key: any) => {
          if (Array.isArray(data.data[key])) {
            this.setValueCount(data.data[key])
          }
        })
        this.paginationArray = []
        this.candidateList = data.data.searchCandidatesDTO;
        this.totalRecords = data.data.totalRecords;
        this.totalPagesJob = data.data.totalPages;
        // Sync first with current pageOffSet (pageOffSet is 1-indexed, first is 0-indexed)
        const currentPageOffSet = this.viewJobseekerForm.value.pageOffSet || 1;
        const currentPageSize = this.viewJobseekerForm.value.pageSize || 10;
        this.first = (currentPageOffSet - 1) * currentPageSize;
        this.rows = currentPageSize;
        this.candidateList = this.candidateList.map((e: any) => {
          let formObject = { ...e }
          
          // Cap experience at 50 years for display
          if (formObject.experience && formObject.experience > 50) {
            formObject.experience = 50;
          }
          
          if (formObject?.profilePhoto) {
            this.commonService.getFiles(formObject.profilePhoto).subscribe({
              next: (res: Blob) => {
                const url = URL.createObjectURL(res);
                const img = new Image();
                img.src = url;
                img.onload = () => {
                  formObject['profilePhoto'] = url
                }

                img.onerror = () => {
                  URL.revokeObjectURL(url);
                  formObject['profilePhoto'] = this.images.dummy;
                }
              },
              error: (err) => {
                formObject['profilePhoto'] = this.images.dummy;
              }
            })
          } else {
            formObject['profilePhoto'] = this.images.dummy;
          }
          return formObject
        })

        for (let i = 1; i <= data.data.totalPages; i++) {
          this.paginationArray.push(i)
        }
        this.loadingService.hideLoading()
      },
      error: (err: any) => {
        this.loadingService.hideLoading()
      }
    })
  }

  setValueCount(data: any) {
    if (data.length == 0) return
    let temp = Object.keys(data[0])[0]
    if (temp.startsWith('department')) {
      data.forEach((element: any) => {
        let indexTemp = this.departmentFilterList?.findIndex((department: any) => element.departmentID === department.departmentID)
        if (indexTemp != -1) {
          let formObject: any = JSON.parse(JSON.stringify(this.departmentFilterList))
          formObject[indexTemp].count = element.count
          formObject[indexTemp].display = true
          this.departmentFilterList = formObject
          this.departmentFilterListMaster = JSON.parse(JSON.stringify(this.departmentFilterList))
        }
      });
    }

    if (temp.startsWith('industry')) {
      data.forEach((element: any) => {
        let indexTemp = this.IndustryFilterList?.findIndex((industry: any) => element.industryID === industry.industryID)
        if (indexTemp != -1) {
          let formObject: any = JSON.parse(JSON.stringify(this.IndustryFilterList))
          formObject[indexTemp].count = element.count
          formObject[indexTemp].display = true
          this.IndustryFilterList = formObject
          this.IndustryFilterListMaster = JSON.parse(JSON.stringify(this.IndustryFilterList))
        }
      });
    }

    if (temp.startsWith('location')) {
      data.forEach((element: any) => {

        let indexTemp = this.locationFilterList?.findIndex((cities: any) => element.locationID === cities.cityID)
        if (indexTemp != -1) {
          let formObject: any = JSON.parse(JSON.stringify(this.locationFilterList))
          formObject[indexTemp].count = element.count
          formObject[indexTemp].display = element.count > 0;
          formObject[indexTemp].display = true

          this.locationFilterList = formObject
          this.locationFilterListMaster = JSON.parse(JSON.stringify(this.locationFilterList))
        }
      });
    }

    this.departmentFilterList.sort((a: any, b: any) => b?.count - a?.count);
    this.locationFilterList.sort((a: any, b: any) => b?.count - a?.count);
    this.IndustryFilterList.sort((a: any, b: any) => b?.count - a?.count);
  }

  searchLocation(e: any) {
    let temp = JSON.parse(JSON.stringify(this.locationFilterListMaster))
    if (e?.target?.value.length >= 1) {
      temp = temp.filter((item: any) => item.cityName.toLowerCase().includes(e.target.value.toLowerCase()))
      temp = temp.map((item: any) => {
        let formObject = { ...item }
        formObject.display = formObject.count > 0;
        return formObject
      })
      this.locationFilterList = temp.filter((item: any) => item.display);
    }
    else {
      this.locationFilterList = this.locationFilterListMaster.filter(
        (item: any) => item.count > 0);
    }
  }

  searchDepartment(e: any) {
    let temp = JSON.parse(JSON.stringify(this.departmentFilterListMaster))
    if (e?.target?.value.length >= 1) {
      temp = temp.filter((item: any) => item.departmentName.toLowerCase().includes(e.target.value.toLowerCase()))
      temp = temp.map((item: any) => {
        let formObject = { ...item }
        formObject.display = true
        return formObject
      })
      this.departmentFilterList = temp
    }
    else {
      this.departmentFilterList = this.departmentFilterListMaster
    }
  }

  DepartmentClicked(e: any, data: any) {
    let temp: any = this.viewJobseekerForm.value.departmentAndRole
    if (e.target.checked) {
      temp.push(data.departmentName)
      this.viewJobseekerForm.get('departmentAndRole')?.setValue(temp)
    }
    else {
      let ind = 0
      ind = temp?.findIndex((element: any) => element === data.departmentName)
      temp.splice(ind, 1)
      this.viewJobseekerForm.get('departmentAndRole')?.setValue(temp)
    }
  }

  getCheckedDepartment(id: any) {
    let temp = this.viewJobseekerForm.value.departmentAndRole
    let ind = 0
    ind = temp?.findIndex((element: any) => element === id)
    if (ind != -1) {
      return true
    }
    return false
  }

  getDepartmentCount(): number {
    return this.departmentFilterList.length;
  }

  buildForm() {
    this.viewJobseekerForm = this.fb.group({
      searchParameter: '',
      location: [[]],
      skills: [[]],
      minExp: [0, [Validators.required, Validators.min(0)]],
      maxExp: [null, [Validators.required, Validators.min(0)]],
      minSal: [0, [Validators.required, Validators.min(0)]],
      maxSal: [null, [Validators.required, Validators.min(0)]],
      currentCompany: [null],
      currentDesignation: [null],
      departmentAndRole: [[]],
      industry: [[]],
      pageOffSet: 1,
      pageSize: 10,
      sortBy: 'Experience_Asc',
      isIDVerified: [null]
    },
      {
        validators: [
          this.validateSalaryRange,
          this.validateExperienceRange
        ]
      },

    );
  }

  validateExperienceRange(formGroup: FormGroup) {
    const minExp = formGroup.get('minExp')?.value;
    const maxExp = formGroup.get('maxExp')?.value;
    if (minExp !== null && maxExp !== null && minExp > maxExp) {
      return { experienceMismatch: true }; // Return custom error
    }
    return null; // No error
  }

  get experienceMismatch(): boolean {
    return this.viewJobseekerForm?.errors?.['experienceMismatch'] || false;
  }

  get salaryMismatchError(): boolean {
    return this.viewJobseekerForm?.errors?.['salaryMismatch'] || false;
  }

  validateSalaryRange(formGroup: FormGroup) {
    const minSal = formGroup.get('minSal')?.value;
    const maxSal = formGroup.get('maxSal')?.value;

    if (minSal !== null && maxSal !== null && minSal > maxSal) {
      return { salaryMismatch: true };
    }
    return null;
  }
  getCheckedLocation(id: any) {
    let temp = this.viewJobseekerForm.value.location || []
    let ind = 0
    ind = temp.findIndex((element: any) => element === id)
    if (ind != -1) {
      return true
    }
    return false
  }

  locationClicked(e: any, data: any) {
    let selectedLocations = this.viewJobseekerForm.value.location || [];

    if (e.target.checked) {
      if (!selectedLocations.includes(data.cityID)) {
        selectedLocations.push(data.cityID);
      }
      let index = this.locationFilterList.findIndex((element: any) => element.cityID === data.cityID);
      if (index !== -1) {
        this.locationFilterList[index].selected = true;
      }
    } else {
      selectedLocations = selectedLocations.filter((id: any) => id !== data.cityID);
      let index = this.locationFilterList.findIndex((element: any) => element.cityID === data.cityID);
      if (index !== -1) {
        this.locationFilterList[index].selected = false;
      }
    }
    this.viewJobseekerForm.patchValue({
      location: selectedLocations
    });
  }

  getLocationCount(): number {
    let count = 0
    if (this.locationFilterList.length > 0) {
      this.locationFilterList.forEach((item: any) => {
        if (item.display) {
          count++;
        }
      })
    }
    return count
  }

  searchIndustry(e: any) {
    let temp = JSON.parse(JSON.stringify(this.IndustryFilterListMaster))
    if (e?.target?.value.length >= 1) {
      temp = temp.filter((item: any) => item.industryName.toLowerCase().includes(e.target.value.toLowerCase()))
      temp = temp.map((item: any) => {
        let formObject = { ...item }
        formObject.display = true
        return formObject
      })
      this.IndustryFilterList = temp
    }
    else {
      this.IndustryFilterList = this.IndustryFilterListMaster
    }
  }

  getCheckedIndustry(id: any) {
    let temp = this.viewJobseekerForm.value.industry || []
    let ind = 0
    ind = temp.findIndex((element: any) => element === id)
    if (ind != -1) {
      return true
    }
    return false

  }

  IndustryClicked(e: any, data: any) {
    let temp: any = this.viewJobseekerForm.value.industry || [];

    if (e.target.checked) {
      if (!temp.includes(data.industryID)) {
        temp = [...temp, data.industryID]; 
      }
    } else {
      temp = temp.filter((id: any) => id !== data.industryID);
    }
    this.viewJobseekerForm.get('industry')?.setValue(temp);
    let index = this.IndustryFilterList.findIndex((element: any) => element.industryID === data.industryID);
    if (index !== -1) {
      this.IndustryFilterList[index].selected = e.target.checked;
    }
  }

  getIndustryCount(): number {
    return this.IndustryFilterList.length;
  }

  onApplyFilterClick() {
    const formValues = JSON.parse(JSON.stringify(this.viewJobseekerForm.value));
    
    // Trim search parameter
    const searchParam = formValues.searchParameter ? formValues.searchParameter.trim() : '';
    
    // Ensure experience values are numbers, not strings
    const minExp = formValues.minExp !== null && formValues.minExp !== undefined ? Number(formValues.minExp) : '';
    const maxExp = formValues.maxExp !== null && formValues.maxExp !== undefined ? Number(formValues.maxExp) : '';
    
    const queryParams: any = {
      searchParameter: searchParam,
      location: formValues.location?.join(',') || '',
      skills: formValues.skills || '',
      minExp: minExp,
      maxExp: maxExp,
      minSal: formValues.minSal || '',
      maxSal: formValues.maxSal || '',
      currentCompany: formValues.currentCompany || '',
      currentDesignation: formValues.currentDesignation || '',
      departmentAndRole: formValues.departmentAndRole || '',
      industry: formValues.industry?.join(',') || '',
    };
    
    // Include isIDVerified if it's set
    if (formValues.isIDVerified !== null && formValues.isIDVerified !== undefined) {
      queryParams.isIDVerified = formValues.isIDVerified;
    }
    
    // Update form with trimmed search parameter
    this.viewJobseekerForm.get('searchParameter')?.setValue(searchParam);
    this.viewJobseekerForm.get('pageOffSet')?.setValue(1);
    
    this.router.navigate([], {
      relativeTo: this.activatedRoute,
      queryParams: queryParams,
    }).then(() => {
      this.fetchCandidate();
    });
  }

  onClearFilterClick() {
    this.router.navigate([], {
      relativeTo: this.activatedRoute,
      queryParams: {},
    });
    this.buildForm()
    this.viewJobseekerForm.get('pageOffSet')?.setValue(1)
    this.locationTemp = ''
    this.skillsTemp = ''
    this.departmentTemp = ''
    this.industryTemp = ''
    this.searchLocation('')
    this.searchDepartment('')
    this.searchIndustry('')
    this.fetchCandidate()
  }

  onSelectAll(e: any): void {
    this.candidateList.forEach((data: { selected: boolean; }) => {
      data.selected = this.selectAllState;
    });

  }
  onCheckboxChange(data: any) {

  }

  toggleBlockStatus(event: Event, appliedListData: any): void {
    event.preventDefault();
    this.dialogVisible = true;
    this.selectedId = appliedListData;
    this.dialogMessage = appliedListData.isActive
      ? 'Are you sure you want to block the user ?'
      : 'Are you sure you want to unblock the user?';
    this.selectedId = appliedListData;
  }

  deactivePopup(){
    if(this.selectedId && this.selectedId.isActive){
      this.deactivationConfirmed = true;
    } else {
      this.onConfirm();
    }
  }

  redirectTo(data: any) {
    this.router.navigateByUrl(`superAdmin/job-seeker-profile/${data.userID}`)
  }

  viewContactDetails(candidate: any) {
    console.log('Contact Details:', candidate?.number || 'N/A', candidate?.email || 'N/A');
  }

  getCurrentPage(): number {
    // first is 0-indexed (0, 10, 20, etc.), so calculate page as: first / rows + 1
    return Math.floor(this.first / this.rows) + 1;
  }

  getTotalPages(): number {
    return Math.ceil(this.totalRecords / this.rows);
  }

  onCustomPageChange(page: number) {
    const pageSize = this.viewJobseekerForm.value.pageSize || this.rows;
    this.first = (page - 1) * pageSize;
    this.rows = pageSize;
    this.viewJobseekerForm.get('pageOffSet')?.setValue(page);
    this.fetchCandidate();
  }

  onPageChange(event: any) {
    console.log("checking the event", event)
    if (event.page + 1 !== this.viewJobseekerForm.value.pageOffSet || event.rows != this.viewJobseekerForm.value.pageSize) {
      const pageOffSet = event.page + 1;
      const pageSize = event.rows;
      this.first = event.page * pageSize; // event.page is 0-indexed
      this.rows = pageSize;
      this.viewJobseekerForm.get('pageOffSet')?.setValue(pageOffSet);
      this.viewJobseekerForm.get('pageSize')?.setValue(pageSize);
      this.fetchCandidate()
    }
  }

  changePageSize() {
    this.rows = this.viewJobseekerForm.value.pageSize;
    this.fetchCandidate();
  }

  onConfirm() {
    if (this.selectedId != null) {
      this.selectedId.isActive = !this.selectedId.isActive;
      this.fetchBlockCandidate(this.selectedId, event);
    }
    this.deactivationConfirmed = false;
    this.dialogVisible = false;
    this.deactivationReason = null;
    this.selectedId = null;
  }
  
  onCancel() {
    this.dialogVisible = false;
    this.deactivationConfirmed = false;
    this.deactivationReason = null;
    this.selectedId = null;
  }


  fetchBlockCandidate(appliedListData: {
    isActive: boolean; userID: number
  }, event: any): void {
    const payload: activateDeactivatePayload = {
      status: appliedListData.isActive ? 'Activate' : 'Deactivate',
      userID: appliedListData.userID,
      usersType: "CANDIDATE",
      deactivationReason: this.deactivationReason
    };

    this.loadingService.showLoading()
    this.superAdminServiceService.activateDeactivateUser(payload).subscribe({
      next: (response: any) => {
        this.toastService.add({
          summary: 'Success',
          severity: 'success',
          detail: appliedListData.isActive ? 'Candidate Unblocked Successfully' : 'Candidate Blocked Successfully',
          life: 5000
        });
        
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
  fetchUnblockCandidate(companyId: string): void {
    this.loadingService.showLoading()
    this.superAdminServiceService.getActivateData(companyId).subscribe({
      next: (response: any) => {

        this.toastService.add({
          summary: 'Success',
          severity: 'success',
          detail: 'Unblocked Candidate Successfully',
          life: 5000
        });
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

  onBack() {
    this.router.navigate(['/superAdmin/dashboard']);
  }

}


