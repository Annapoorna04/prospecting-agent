import { Component, Inject, Input, OnDestroy, OnInit, PLATFORM_ID, SimpleChange, ViewChild } from '@angular/core';
import { FormGroup, FormBuilder } from '@angular/forms';
import { Store } from '@ngrx/store';
import { Panel } from 'primeng/panel';
import { environment } from '../../../../../environments/environment';
import { IAppState } from '../../../../core/store/core.state';
import { selectMasterData } from '../../../../core/store/master-data/master-data.selectors';
import { getDefaultMasterData } from '../../../../core/store/master-data/master-data.state';
import { IMasterData } from '../../../../shared/models/master-data.model';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';
import { PostJobService } from '../post-job.service';
import { isPlatformBrowser } from '@angular/common';
import { NavigationStart, Router } from '@angular/router';
import { CompanyService } from '../../services/company.service';
import { MessageService } from 'primeng/api';
import { CommonService } from '../../../../shared/services/common.service';
import { Subscription } from 'rxjs';


@Component({
  selector: 'hb-view-applied-candidate',
  templateUrl: './view-applied-candidate.component.html',
  styleUrl: './view-applied-candidate.component.scss'
})
export class ViewAppliedCandidateComponent implements OnInit, OnDestroy {

  @Input() jobId!: any;
  @Input() jobData!: any;

  @ViewChild('toggleablePanel') toggleablePanel: Panel | any;
  @ViewChild('toggleablePanel1') toggleablePanel1: Panel | any;
  @ViewChild('toggleablePane2') toggleablePane2: Panel | any;
  @ViewChild('toggleablePanel3') toggleablePanel3: Panel | any;
  @ViewChild('toggleablePanel4') toggleablePanel4: Panel | any;
  @ViewChild('toggleablePanel5') toggleablePanel5: Panel | any;
  @ViewChild('toggleablePanel6') toggleablePanel6: Panel | any;
  @ViewChild('toggleablePanel7') toggleablePanel7: Panel | any;

  candidateList: any = []
  paginationArray: any[] = []

  pageSize: any = 10
  pageSizeList = [
    { value: 10 },
    { value: 20 },
    { value: 30 },
    { value: 40 }
  ]

  dummyDropdown = [
    { name: "some Filter name", value: 1, count: 1 },
    { name: "Some filter name 2", value: 1, count: 2 },
  ]

  sortBy: any = 10
  sortByList = [
    { name: 'Applied date asc', value: 'AppliedDate_Asc' },
    { name: 'Applied date desc', value: 'AppliedDate_Dsc' },
    { name: 'Total experience asc', value: 'Experience_Asc' },
    { name: 'Total experience desc', value: 'Experience_Dsc' },
  ]

  jobStatus = [
    { name: 'Applied', value: 'Applied' },
    { name: 'Scheduled', value: 'InterviewScheduled' },
    { name: 'Onhold', value: 'ONHOLD' },
    { name: 'Reject', value: 'Rejected' },
    { name: 'Shortlisted', value: 'Shortlisted' },
    { name: 'Email Sent', value: 'EmailSent' },
    { name: 'Not Shortlisted', value: 'NotShortlisted' },
    { name: 'Interview Round Is Complete', value: 'Selected' },
    { name: 'Interview Completed', value: 'InterviewCompleted' },
    { name: 'Rescheduled', value: 'Rescheduled' },
  ]

  interviewStatus = [
    { name: 'Shortlisted', value: 'AppShortlisted' },
    { name: 'NotShortlisted', value: 'NotShortlisted' },
    { name: 'CancelledByCandidate', value: 'CancelledByCandidate' },
    { name: 'CancelledByInterviewer', value: 'CancelledByInterviewer' },
    { name: 'CancelledByCompany', value: 'CancelledByCompany' },
    { name: 'InterviewScheduled', value: 'InterviewScheduled' },
    { name: 'InterviewCompleted', value: 'InterviewCompleted' },
    { name: 'FeedbackRemaining', value: 'FeedbackRemaining' },
    { name: 'Pending', value: 'Pending' },
    { name: 'EmailSent', value: 'EmailSent' },
    { name: 'Selected', value: 'Selected' },
    { name: 'Rejected', value: 'Rejected' },
    { name: 'OnHold', value: 'OnHold' },
  ]

  selectedStatus: any
  checkboxValue: any

  items = [
    {
      label: 'Send a job',
      command: (data: any) => { },
    },
    {
      label: 'Send email',
      command: (data: any) => { },
    },

  ];

  rescheduleBotPopup: boolean = false;
  departmentFilterListMaster: any = []
  departmentFilterList: any = []
  locationFilterList: any = []
  locationFilterListMaster: any = []
  IndustryFilterList: any = []
  IndustryFilterListMaster: any = []
  skillsFilterList: any = []
  skillsFilterListMaster: any = []

  filterForm: FormGroup = new FormGroup({})
  masterData: IMasterData = getDefaultMasterData();

  images = {
    dummy: `${environment.imageSrc}/dummy-user.png`
  };
  loginData: any
  public routerSubscription: Subscription | undefined;
  constructor(private loader: LoadingSpinnerService,
    private service: PostJobService,
    private fb: FormBuilder,
    private router: Router,
    public companySerice: CompanyService,
    private toastService: MessageService,
    private commonService: CommonService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private store: Store<IAppState>) {
  }

  ngOnInit(): void {

    if (isPlatformBrowser(this.platformId)) {
      let data = localStorage.getItem('loginData');
      if (data) {
        this.loginData = JSON.parse(data);
      }
    }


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

      //console.log(this.IndustryFilterList);


      this.locationFilterList = JSON.parse(JSON.stringify(this.masterData.cities))
      this.locationFilterList = this.locationFilterList.map((city: any) => {
        let temp = { ...city }
        temp.count = 0
        temp.display = false
        return temp
      })

      //console.log(this.locationFilterList);


      this.skillsFilterList = JSON.parse(JSON.stringify(this.masterData.skills))
      this.skillsFilterList = this.skillsFilterList.map((city: any) => {
        let temp = { ...city }
        temp.count = 0
        temp.display = true
        return temp
      })
      this.skillsFilterListMaster = JSON.parse(JSON.stringify(this.skillsFilterList))

    })

    this.buildForm()
    this.filterForm.patchValue(JSON.parse(localStorage.getItem('filterData') || '{}'));
    this.fetchAllCandidate()

    this.routerSubscription = this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.handleNavigation(event.url);
      }
    });
  }

  buildForm() {
    this.filterForm = this.fb.group({
      searchParameter: [''],
      location: [[]],
      skills: [[]],
      minExp: [0],
      maxExp: [null],
      minSal: [0],
      maxSal: [null],
      currentCompany: [null],
      currentDesignation: [null],
      departmentAndRole: [[]],
      industry: [[]],
      pageOffSet: [1],
      pageSize: [10],
      jobPostID: [this.jobId],
      sortBy: ['AppliedDate_Asc']
    })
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

  onApplyFilterClick() {
    this.filterForm.get('pageOffSet')?.setValue(1)
    this.fetchAllCandidate()
  }

  paginateList(i: any) {
    this.filterForm.get('pageOffSet')?.setValue(i)
    this.fetchAllCandidate()
  }

  onClearFilterClick() {
    this.buildForm()
    this.filterForm.get('pageOffSet')?.setValue(1)
    this.fetchAllCandidate()
  }

  fetchAllCandidate() {
    this.loader.showLoading()
    this.service.getAppliedJobSeeker(this.filterForm.value).subscribe({
      next: (data: any) => {
        Object.keys(data.data).forEach((key: any) => {
          if (Array.isArray(data.data[key])) {
            this.setValueCount(data.data[key])
          }
        })
        this.paginationArray = []
        this.candidateList = []
        this.candidateList = data.data.appliedCandidates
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
          formObject['status'] = formObject['status'] == '' ? 'Applied' : formObject['status']
          return formObject
        })



        for (let i = 1; i <= data.data.totalPages; i++) {
          this.paginationArray.push(i)
        }
        this.loader.hideLoading()
      },
      error: (err: any) => {
        let errorMessage: any = sessionStorage.getItem('errorMassage')
        this.toastService.add({
          severity: 'error',
          detail: errorMessage,
          summary: 'User list',
          life: 3000
        });
        this.loader.hideLoading()
      }
    })
  }

  setValueCount(data: any) {
    if (data.length == 0) return
    let temp = Object.keys(data[0])[0]
    if (temp.startsWith('department')) {
      data.forEach((element: any) => {
        let indexTemp = this.departmentFilterList.findIndex((department: any) => element.departmentID === department.departmentID)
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
        let indexTemp = this.IndustryFilterList.findIndex((industry: any) => element.industryID === industry.industryID)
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
        let indexTemp = this.locationFilterList.findIndex((cities: any) => element.locationID === cities.cityID)
        if (indexTemp != -1) {
          let formObject: any = JSON.parse(JSON.stringify(this.locationFilterList))
          formObject[indexTemp].count = element.count
          formObject[indexTemp].display = true
          this.locationFilterList = formObject
          this.locationFilterListMaster = JSON.parse(JSON.stringify(this.locationFilterList))
        }
      });
    }

  }

  getLocationCount() {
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

  getCheckedLocation(id: any) {
    let temp = this.filterForm.value.location
    let ind = 0
    ind = temp.findIndex((element: any) => element === id)
    if (ind != -1) {
      return true
    }
    return false
  }

  locationClicked(e: any, data: any) {
    let temp: any = this.filterForm.value.location
    if (e.target.checked) {
      temp.push(data.cityID)
      this.filterForm.get('location')?.setValue(temp)
    }
    else {
      let ind = 0
      ind = temp.findIndex((element: any) => element === data.cityID)
      temp.splice(ind, 1)
      this.filterForm.get('location')?.setValue(temp)
    }
  }

  searchLocation(e: any) {
    let temp = JSON.parse(JSON.stringify(this.locationFilterListMaster))
    if (e.target.value.length >= 1) {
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

  getDepartmentCount() {
    let count = 0
    if (this.departmentFilterList.length > 0) {
      this.departmentFilterList.forEach((item: any) => {
        if (item.display) {
          count++
        }
      })
    }
    return count
  }

  getCheckedDepartment(id: any) {
    let temp = this.filterForm.value.departmentAndRole
    let ind = 0
    ind = temp.findIndex((element: any) => element === id)
    if (ind != -1) {
      return true
    }
    return false
  }

  DepartmentClicked(e: any, data: any) {
    let temp: any = this.filterForm.value.departmentAndRole
    if (e.target.checked) {
      temp.push(data.departmentName)
      this.filterForm.get('departmentAndRole')?.setValue(temp)
    }
    else {
      let ind = 0
      ind = temp.findIndex((element: any) => element === data.departmentName)
      temp.splice(ind, 1)
      this.filterForm.get('departmentAndRole')?.setValue(temp)
    }
  }

  searchDepartment(e: any) {
    let temp = JSON.parse(JSON.stringify(this.departmentFilterListMaster))
    if (e.target.value.length >= 1) {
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

  getIndustryCount() {
    let count = 0
    if (this.IndustryFilterList.length > 0) {
      this.IndustryFilterList.forEach((item: any) => {
        if (item.display) {
          count++
        }
      })
    }
    return count
  }

  getCheckedIndustry(id: any) {
    let temp = this.filterForm.value.industry
    let ind = 0
    ind = temp.findIndex((element: any) => element === id)
    if (ind != -1) {
      return true
    }
    return false
  }

  IndustryClicked(e: any, data: any) {
    let temp: any = this.filterForm.value.industry
    if (e.target.checked) {
      temp.push(data.industryID)
      this.filterForm.get('industry')?.setValue(temp)
    }
    else {
      let ind = 0
      ind = temp.findIndex((element: any) => element === data.industryID)
      temp.splice(ind, 1)
      this.filterForm.get('industry')?.setValue(temp)
    }
  }

  searchIndustry(e: any) {
    let temp = JSON.parse(JSON.stringify(this.IndustryFilterListMaster))
    if (e.target.value.length >= 1) {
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



  SkillsClicked(e: any, data: any) {
    let temp: any = this.filterForm.value.skills
    if (e.target.checked) {
      temp.push(data.skillID)
      this.filterForm.get('skills')?.setValue(temp)
    }
    else {
      let ind = 0
      ind = temp.findIndex((element: any) => element === data.skillID)
      temp.splice(ind, 1)
      this.filterForm.get('skills')?.setValue(temp)
    }
  }

  searchSkills(e: any) {
    let temp = JSON.parse(JSON.stringify(this.skillsFilterListMaster))
    if (e.target.value.length >= 1) {
      temp = temp.filter((item: any) => item.skillName.toLowerCase().includes(e.target.value.toLowerCase()))
      temp = temp.map((item: any) => {
        let formObject = { ...item }
        formObject.display = true
        return formObject
      })
      this.skillsFilterList = temp
    }
    else {
      this.skillsFilterList = this.skillsFilterListMaster
    }
  }

  getCheckedSkills(id: any) {
    let temp = this.filterForm.value.skills
    let ind = 0
    ind = temp.findIndex((element: any) => element === id)
    if (ind != -1) {
      return true
    }
    return false
  }

  isImageValid(imageUrl: string): Promise<boolean> {
    return new Promise<boolean>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        resolve(true);
      };
      img.onerror = () => {
        resolve(false);
      };
      img.src = imageUrl;
    });
  }

  candiateAppliedStatusChanged(event: any, data: any) {
    //console.log(event);
    //console.log(data);

    let formObject = <any>{}
    formObject.jobPostID = this.jobId
    formObject.userID = data.userID
    formObject.currentRound = data.currentRound
    formObject.status = event.value
    formObject.modifiedBy = this.loginData.email
    formObject.modifiedDate = new Date()
    // this.loader.showLoading()
    // this.service.appliedJobseekerChangeStatus(formObject).subscribe({
    //   next: (data: any) => {
    //     //console.log(data);
    //     this.loader.hideLoading()
    //     this.fetchAllCandidate()
    //   },
    //   error: (err: any) => {
    //     //console.log(err);
    //     this.loader.hideLoading()
    //   }
    // })
  }

  redirectTo(data: any) {
    localStorage.setItem('filterData', JSON.stringify(this.filterForm.value));
    this.router.navigateByUrl(`company/job-seeker-profile/${data.userID}`)
  }

  redirectToScheduler(data: any) {
    console.log(data);
    this.router.navigate([`/company/jobs/schedule-interview`], {
      queryParams: {
        userID: data.userID,
        jobId: this.jobId
      },
    })
  }

  getStatus(statusName: string) {
    return this.jobStatus.find((status: any) => status?.value == statusName)?.name;
  }

  handleNavigation(targetUrl: string): void {
    const allowedRoutes = [
      '/company/job-seeker-profile',
      '/company/jobs/view-jobs',
    ];

    const isAllowed = allowedRoutes.some((route) =>
      targetUrl.startsWith(route)
    );

    if (!isAllowed) {
      localStorage.removeItem('filterData');
    }
  }

  ngOnDestroy(): void {
    if (this.routerSubscription) {
      this.routerSubscription.unsubscribe();
    }
  }

  showExtraLocation = false
  showExtraSkills = false
  showExtraDepartment = false
  showExtraInductry = false

  reinitiateBot(interviewID: number){
    this.loader.showLoading()
    this.companySerice.reschedulebot(interviewID).subscribe({
      next: (res: any) => {
        this.loader.hideLoading();
        this.rescheduleBotPopup = true;
      }, error: (err: Error) => {
        let error: any = sessionStorage.getItem('errorMassage')
        this.toastService.add({
          severity: 'error',
          detail: error,
          summary: 'Reinitiate Bot Interview',
        });
      }
    })
  }
}