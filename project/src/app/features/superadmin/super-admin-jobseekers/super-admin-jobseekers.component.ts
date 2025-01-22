import { Component, Inject, Input, input, PLATFORM_ID, ViewChild } from '@angular/core';
import { CoreModule } from "../../../core/core.module";
import { SharedModule } from "../../../shared/shared.module";
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Panel } from 'primeng/panel';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { jobSeekersData, SuperAdminServiceService } from '../super-admin-service.service';
import { NavigationStart, Router } from '@angular/router';
import { subscribe } from 'diagnostics_channel';
import { CommonService } from '../../../shared/services/common.service';
import { environment } from '../../../../environments/environment';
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
  @ViewChild('toggleablePanel7') toggleablePanel7: Panel | any;
  // isScreenSizeGreaterThan500: boolean = window.innerWidth > 500;

  candidateList: any = []
  viewJobseeker!: jobSeekersData
  pageSizeList = [
    { value: 10 },
    { value: 20 },
    { value: 30 },
    { value: 40 }
  ]
  sortByList = [{ name: 'Name', value: 'name' }, { name: 'Experience', value: 'experience' }];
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
  first: number = 1;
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
  totalPages:number =0
  dialogMessage = '';
  activateDeactivate!: activateDeactivatePayload
  viewJobseekerForm: FormGroup = new FormGroup({})
  masterData: IMasterData = getDefaultMasterData();
  images = {
    dummy: `${environment.imageSrc}/dummy-user.png`
  };
  jobPostInterviewFormGroup: any;


  constructor(
    private fb: FormBuilder,
    private loadingService: LoadingSpinnerService,
    private superAdminServiceService: SuperAdminServiceService,
    private commonService: CommonService,
    private store: Store<IAppState>,
     private router: Router,
    private toastService: MessageService,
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
    this.fetchCandidate()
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
    this.toggleablePanel7.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel7.expandIcon = 'pi pi-chevron-up';
  }
  fetchCandidate() {
    this.loadingService.showLoading();
   
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem("job-seeker-filter", JSON.stringify(this.viewJobseekerForm.value));
    }
    this.superAdminServiceService.getJobseekersData(this.viewJobseekerForm.value).subscribe({
      next: (data: any) => {
        this.loadingService.hideLoading()
        Object.keys(data.data).forEach((key: any) => {
          if (Array.isArray(data.data[key])) {
            this.setValueCount(data.data[key])
          }
        })
        this.paginationArray = []
        // this.candidateList = []
        this.candidateList = data.data.searchCandidatesDTO
        this.totalRecords = data.data.totalRecords
        this.totalPages = data.data.totalPages
        this.candidateList = this.candidateList.map((e: any) => {
          let formObject = { ...e }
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
        //console.log(err);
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
        formObject.display = true
        return formObject
      })
      this.locationFilterList = temp
    }
    else {
      this.locationFilterList = this.locationFilterListMaster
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
    // getSelectedDepartments() {
    //   return this.departmentFilterList.filter((dept) => dept.checked);
    // }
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
      minExp: [0,[Validators.required, Validators.min(0)]],
      maxExp: [null, [Validators.required, Validators.min(0)]],
      minSal: [0, [Validators.required, Validators.min(0)]],
      maxSal: [null,[Validators.required, Validators.min(0)]],
      currentCompany: [null],
      currentDesignation: [null],
      departmentAndRole: [[]],
      industry: [[]],
      pageOffSet: 1,
      pageSize: 10,
      sortBy: 'Experience_Asc'
    },
    {
      validators: [
        this.validateSalaryRange,
        this.validateExperienceRange // Add another custom validator here
      ]
    },
   
  );

  }
  validateExperienceRange(formGroup: FormGroup){
    const minExp = formGroup.get('minExp')?.value;
    const maxExp = formGroup.get('maxExp')?.value;
  
    // Check if minExp is greater than maxExp
    if (minExp !== null && maxExp !== null && minExp > maxExp) {
      return { experienceMismatch: true }; // Return custom error
    }
    return null; // No error
  }

  get experienceMismatch():boolean{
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
    let temp = this.viewJobseekerForm.value.location
    let ind = 0
    ind = temp.findIndex((element: any) => element === id)
    if (ind != -1) {
      return true
    }
    return false
  }
  locationClicked(e: any, data: any) {
    let temp: any = this.viewJobseekerForm.value.location || [];
    if (e.target.checked) {
      temp.push(data.cityID)
      this.viewJobseekerForm.get('location')?.setValue(temp)
    }
    else {
      let ind = 0
      ind = temp?.findIndex((element: any) => element === data.cityID)
      temp.splice(ind, 1)
      this.viewJobseekerForm.get('location')?.setValue(temp)
    }
  }
  getLocationCount(): number {
    let count = 0
    if (this.locationFilterList.length > 0) {
      this.locationFilterList.forEach((item: any) => {
        if (item.display) {
          count++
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
    let temp = this.viewJobseekerForm.value.industry
    let ind = 0
    ind = temp?.findIndex((element: any) => element === id)
    if (ind != -1) {
      return true
    }
    return false
  }

  IndustryClicked(e: any, data: any) {
    let temp: any = this.viewJobseekerForm.value.industry
    if (e.target.checked) {
      temp.push(data.industryID)
      this.viewJobseekerForm.get('industry')?.setValue(temp)
    }
    else {
      let ind = 0
      ind = temp?.findIndex((element: any) => element === data.industryID)
      temp.splice(ind, 1)
      this.viewJobseekerForm.get('industry')?.setValue(temp)
    }
  }
  // getSelectedIndustries() {
  //   return this.IndustryFilterList.filter((industry) => industry.checked);
  // }

  getIndustryCount(): number {
    return this.IndustryFilterList.length;
  }
  onApplyFilterClick() {
    this.viewJobseekerForm.get('pageOffSet')?.setValue(1);
    this.viewJobseekerForm.get('searchParameter')?.setValue(this.viewJobseekerForm.get('searchParameter')?.value.trim());
    this.fetchCandidate()
  }
  onClearFilterClick() {
    this.buildForm()
    this.viewJobseekerForm.get('pageOffSet')?.setValue(1)
    this.locationTemp = ''
    this.departmentTemp = ''
    this.industryTemp = ''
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
    console.log(`${data.name} selection state:`, data.selected);

    // Check if "Select All" should be updated
    // const allSelected = this.candidateList.every(item => item.selected);
    // const noneSelected = this.candidateList.every(item => !item.selected);

    // if (allSelected) {
    //   this.selectAllState = true; // All checkboxes are selected
    // } else if (noneSelected) {
    //   this.selectAllState = false; // None of the checkboxes are selected
    // } else {
    //   this.selectAllState = false; // Partial selection
    // }
  }



  toggleBlockStatus(event: Event, appliedListData: any): void {

    event.preventDefault();
    this.dialogVisible = true;
    this.selectedId = appliedListData;
    // this.isBlocked[id] = !this.isBlocked[id];
    this.dialogMessage = appliedListData.isActive
      ? 'Are you sure you want to unblock the user ?'
      : 'Are you sure you want to block the user?';
    this.selectedId = appliedListData;
    // this.selectedCandidate = data ;

  }

  onPageSizeChange() {
    // Handle page size change
    console.log('Page size changed');
  }

  // toggleSelectAll() {
  //   this.candidateList.forEach(candidate => candidate.checked = this.selectAllChecked);
  // }

  redirectTo(data: any) {
    this.router.navigateByUrl(`superAdmin/job-seeker-profile/${data.userID}`)
  }

  viewContactDetails(candidate: any) {
    console.log('Contact Details:', candidate?.number || 'N/A', candidate?.email || 'N/A');
  }
  onPageChange(event: any) {
    console.log(event)
    this.first = event.first;
    this.rows = event.rows;
    if (event.page + 1 !== this.viewJobseekerForm.value.pageOffSet || event.rows != this.viewJobseekerForm.value.pageSize) {
      this.viewJobseekerForm.value.pageOffSet = event.page + 1;
      this.viewJobseekerForm.value.pageSize = event.rows;
      this.fetchCandidate()
    }
  }

  onConfirm() {
    // this.isBlocked[id] = !this.isBlocked[id];
    if (this.selectedId != null) {
      this.selectedId.isActive = !this.selectedId.isActive;
      // if (this.selectedId.isActive === 'true') {
      //   this.fetchBlockCandidate(this.selectedId, event);
      // } else (this.selectedId.isActive === 'false')
      // {
      //   this.fetchBlockCandidate(this.selectedId,event);
      // }
      this.fetchBlockCandidate(this.selectedId,event);
    }
    // if(this.selectedId.isBlocked?.toLowerCase() === 'block'){
    //   this.fetchBlockCandidate(this.selectedId.isBlocked)
    // }else if ( this.selectedId.isBlocked?.toLowerCase() === 'unblocked'){
    //   this.fetchUnblockCandidate(this.selectedId.isBlocked)
    // }
    this.dialogVisible = false;
    this.selectedId = null;
  }
  onCancel() {
    this.dialogVisible = false;
  }


  fetchBlockCandidate(appliedListData: {
    isActive: boolean; userID: number
  }, event: any): void {
  //   const isToggled = (event.target as HTMLInputElement).checked;
  // appliedListData.isActive = isToggled;
    const payload: activateDeactivatePayload = {
      status: appliedListData.isActive ? 'Activate' : 'Deactivate',
      userID: appliedListData.userID,
      usersType: "CANDIDATE",
    };
   
    this.loadingService.showLoading()
    this.superAdminServiceService.activateDeactivateUser(payload).subscribe({
      next: (response: any) => {
        // appliedListData.isActive = !isToggled;
        this.toastService.add({
          summary: 'Success',
          severity: 'success',
          detail: appliedListData.isActive ? 'Candidate Blocked Successfully' : 'Candidate Unblocked Successfully'
        });
        this.ngOnInit();
        this.loadingService.hideLoading()

      },
      error: (error) => {
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: 'Failed to fetch Deactivate Data',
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
        });
        this.ngOnInit()
        this.loadingService.hideLoading()

      },
      error: (error) => {
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: 'Failed to fetch Activate Data ',
        });
        this.loadingService.hideLoading()
      },

    })
  }

}


