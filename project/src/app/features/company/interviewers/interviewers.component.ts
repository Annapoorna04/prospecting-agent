import { Component, ElementRef, Inject, OnInit, PLATFORM_ID, Renderer2, ViewChild, OnDestroy } from '@angular/core';
import { Panel } from 'primeng/panel';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { PostJobService } from '../job-post/post-job.service';
import { CommonService } from '../../../shared/services/common.service';
import { FormBuilder, FormGroup, FormControl } from '@angular/forms';
import { IMasterData } from '../../../shared/models/master-data.model';
import { IAppState } from '../../../core/store/core.state';
import { Store } from '@ngrx/store';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { getDefaultMasterData } from '../../../core/store/master-data/master-data.state';
import { NavigationStart, Router } from '@angular/router';
import { UserService } from '../../../shared/services/user.service';
import { isPlatformBrowser } from "@angular/common";
import { Subscription, debounceTime, distinctUntilChanged } from 'rxjs';
@Component({
  selector: 'hb-interviewers',
  templateUrl: './interviewers.component.html',
  styleUrl: './interviewers.component.scss',
})
export class InterviewersComponent implements OnInit, OnDestroy {
  @ViewChild('toggleablePanel5') toggleablePanel5: Panel | any;
  @ViewChild('toggleablePanel7') toggleablePanel7: Panel | any;
  candidateList: any = []
  paginationArray: any[] = []
  displayMinExperience: any;
  displayMaxExperience: any;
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
    { name: 'Total experience asc', value: 'Experience_Asc' },
    { name: 'Total experience desc', value: 'Experience_Dsc' }
  ]
  jobStatus = [
    { name: 'Applied', value: 'Applied' },
    { name: 'Shortlisted', value: 'AppShortlisted' },
    { name: 'Not Shortlisted', value: 'Not_Shortlisted' },
    { name: 'Interview Scheduled', value: 'Interview_Scheduled' },
    { name: 'Selected', value: 'Selected' },
    { name: 'On Hold', value: 'On_Hold' },
    { name: 'Rejected', value: 'Rejected' },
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
  departmentFilterListMaster: any = []
  departmentFilterList: any = []
  locationFilterList: any = []
  locationFilterListMaster: any = []
  IndustryFilterList: any = []
  IndustryFilterListMaster: any = []
  skillsFilterList: any = []
  skillsFilterListMaster: any = []
  numberModal = false
  seletedNumber: any
  showFeedbackModal = false
  feedbackRating = 0
  hoverRating = 0
  feedbackDescription = ''
  selectedInterviewer: any = null
  filterForm: FormGroup = new FormGroup({})
  masterData: IMasterData = getDefaultMasterData();
  images = {
    dummy: `/assets/app-images/dummy-user.png`
  };
  selectedDate: any = [
    { label: 'Last 7 days' },
    { label: 'Last 30 days' },
    { label: 'Last 3 months' },
    { label: 'Last 6 months' },
    { label: 'Last 12 months' },
    { label: 'Next 6 months' },
    { label: 'Next 12 months' },
  ];
  interviewerStatus = [
    { name: 'AppShortlisted', value: 'AppShortlisted' },
    { name: 'AppNotShortlisted', value: 'AppNotShortlisted' },
    { name: 'Canceled', value: 'Canceled' },
    { name: 'InterviewScheduled', value: 'InterviewScheduled' },
    { name: 'InterviewCompleted', value: 'InterviewCompleted' },
    { name: 'FeedbackRemaining', value: 'FeedbackRemaining' },
  ]
  interviewerTypeList = [
    { name: 'All', value: 'all' },
    { name: 'Internal', value: 'internal' },
    { name: 'External', value: 'external' }
  ]
  totalRecords: number = 0;
  loginData: any
  selectDate: string = '';
  dateOption: string = 'range';
  currentDate: Date = new Date();
  interviewerType: any = []
  interviewerTypeMaster: any = []
  experienceRange: any
  currentPage: number = 1;
  public routerSubscription: Subscription | undefined;
  private searchSubscription: Subscription | undefined;
  showExtraType: boolean = false;
  constructor(private loader: LoadingSpinnerService,
    private userService: UserService,
    private service: PostJobService,
    private commonService: CommonService,
    private fb: FormBuilder,
    private router: Router,
    private store: Store<IAppState>,
    @Inject(PLATFORM_ID) private platformId: Object,
    private renderer: Renderer2, private el: ElementRef) {
  }
  ngOnInit(): void {
    this.loginData = this.userService.getLoginData()
    this.experienceRange = [ 0, 100 ];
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
      this.interviewerType = JSON.parse(JSON.stringify(this.interviewerTypeList))
      this.interviewerType = this.interviewerType.map((interviewerstatus: any) => {
        let temp = { ...interviewerstatus }
        temp.count = 0
        temp.display = true
        return temp
      })
    })
    this.buildForm()
    if (isPlatformBrowser(this.platformId)) {
      const filterForm = localStorage.getItem("interviewers-filter");
      if (filterForm) {
        this.filterForm.setValue(JSON.parse(filterForm))
        if (this.filterForm.value.minDate) {
          this.filterForm.patchValue({ minDate: new Date(this.filterForm.value.minDate) });
        }
        if (this.filterForm.value.maxDate) {
          this.filterForm.patchValue({ maxDate: new Date(this.filterForm.value.maxDate) });
        }
        if (new Date(this.filterForm.value.minDate).getTime() === new Date('1970-01-01T00:00:00Z').getTime()) {
          this.filterForm.patchValue({ minDate: null });
        }
        if (new Date(this.filterForm.value.maxDate).getTime() === new Date('1970-01-01T00:00:00Z').getTime()) {
          this.filterForm.patchValue({ maxDate: null });
        }
        this.experienceRange = [];
        this.experienceRange.push(this.filterForm.value.minExp)
        this.experienceRange.push(this.filterForm.value.maxExp)
        this.displayMinExperience = this.filterForm.value.minExp;
        this.displayMaxExperience = this.filterForm.value.maxExp;
      }
    }
    this.fetchAllInterviewers()
    this.routerSubscription = this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.handleNavigation(event.url);
      }
    });
    this.searchSubscription = this.filterForm.get('searchParameter')?.valueChanges
      .pipe(
        debounceTime(500),
        distinctUntilChanged()
      )
      .subscribe((searchValue: string) => {
        this.filterForm.get('pageOffSet')?.setValue(1, { emitEvent: false });
        this.fetchAllInterviewers();
      });
  }
  buildForm() {
    this.filterForm = this.fb.group({
      searchParameter: [ '' ],
      minExp: [ 0 ],
      maxExp: [ 30 ],
      pageOffSet: [ 1 ],
      pageSize: [ 10 ],
      interviewerStatus: [ 'all' ],
      minDate: [],
      maxDate: [],
      sortBy: [ 'Experience_Asc' ],
      companyID: [ this.loginData.companyID ],
      companyUserID: [ this.loginData.userID ],
      skillNames: [ [] ]
    })
    this.selectDate = '';
    this.dateOption = 'range';
  }
  vel = 1;
  ngAfterViewInit(): void {
    this.toggleablePanel5.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel5.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel7.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel7.expandIcon = 'pi pi-chevron-up';
  }
  onApplyFilterClick() {
    this.filterForm.get('pageOffSet')?.setValue(1);
    this.filterForm.get('searchParameter')?.setValue(this.filterForm.get('searchParameter')?.value.trim());
    this.fetchAllInterviewers()
  }
  paginateList(i: any) {
    this.filterForm.get('pageOffSet')?.setValue(i)
    this.fetchAllInterviewers()
  }
  statusTemp: any
  onClearFilterClick() {
    this.buildForm()
    this.filterForm.get('pageOffSet')?.setValue(1)
    this.statusTemp = ''
    this.searchStatus('')
    this.selectDate = '';
    this.dateOption = 'range';
    this.fetchAllInterviewers()
    this.experienceRange = [ 0, 100 ];
  }
  fetchAllInterviewers() {
    this.loader.showLoading()
    const payload = { ...this.filterForm.value };
    
    // Fix timezone issue: Convert dates to UTC while preserving the selected date
    if (payload.minDate) {
      const minDate = new Date(payload.minDate);
      payload.minDate = new Date(Date.UTC(minDate.getFullYear(), minDate.getMonth(), minDate.getDate(), 0, 0, 0, 0));
    }
    if (payload.maxDate) {
      const maxDate = new Date(payload.maxDate);
      payload.maxDate = new Date(Date.UTC(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate(), 23, 59, 59, 999));
    }
    
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem("interviewers-filter", JSON.stringify(this.filterForm.value));
    }
    this.service.getAllInterviewers(payload).subscribe({
      next: (data: any) => {
        Object.keys(data.data).forEach((key: any) => {
          if (Array.isArray(data.data[ key ])) {
            this.setValueCount(data.data[ key ])
          }
        })
        this.paginationArray = []
        this.candidateList = data.data.searchInterviewersDTO || []
        this.totalRecords = data.data?.totalRecords
        for (let i = 1; i <= data.data.totalPages; i++) {
          this.paginationArray.push(i)
        }
        this.loader.hideLoading()
      },
      error: (err: any) => {
        this.loader.hideLoading()
      }
    })
  }
  setValueCount(data: any) {
    if (data.length == 0) return
    let temp = Object.keys(data[ 0 ])[ 0 ]
    if (temp.startsWith('interviewerType')) {
      data.forEach((element: any) => {
        let indexTemp = this.interviewerType.findIndex((interviewer: any) => element.interviewerType === interviewer.value)
        if (indexTemp != -1) {
          let formObject: any = JSON.parse(JSON.stringify(this.interviewerType))
          formObject[ indexTemp ].count = element.count
          formObject[ indexTemp ].display = true
          this.interviewerType = formObject
          this.interviewerTypeMaster = JSON.parse(JSON.stringify(this.interviewerType))
        }
      });
    }
    if (temp.startsWith('industry')) {
      data.forEach((element: any) => {
        let indexTemp = this.IndustryFilterList.findIndex((industry: any) => element.industryID === industry.industryID)
        if (indexTemp != -1) {
          let formObject: any = JSON.parse(JSON.stringify(this.IndustryFilterList))
          formObject[ indexTemp ].count = element.count
          formObject[ indexTemp ].display = true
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
          formObject[ indexTemp ].count = element.count
          formObject[ indexTemp ].display = true
          this.locationFilterList = formObject
          this.locationFilterListMaster = JSON.parse(JSON.stringify(this.locationFilterList))
        }
      });
    }
    if (temp.startsWith('interviewerStatus')) {
      data.forEach((element: any) => {
        let indexTemp = this.interviewerType.findIndex((statusData: any) => element.interviewerStatus.toLowerCase() === statusData.name.toLowerCase())
        if (indexTemp != -1) {
          let formObject: any = JSON.parse(JSON.stringify(this.interviewerType))
          formObject[ indexTemp ].count = element.count
          formObject[ indexTemp ].display = true
          this.interviewerType = formObject
          this.interviewerTypeMaster = JSON.parse(JSON.stringify(this.interviewerType))
        }
      });
    }
    if (temp.startsWith('skill')) {
      data.forEach((element: any) => {
        let indexTemp = this.skillsFilterList.findIndex((skill: any) => element.skillName === skill.skillName)
        if (indexTemp != -1) {
          let formObject: any = JSON.parse(JSON.stringify(this.skillsFilterList))
          formObject[ indexTemp ].count = element.count
          formObject[ indexTemp ].display = true
          this.skillsFilterList = formObject
          this.skillsFilterListMaster = JSON.parse(JSON.stringify(this.skillsFilterList))
        }
      });
    }
    this.interviewerType.sort((a: any, b: any) => b?.count - a?.count);
    this.departmentFilterList.sort((a: any, b: any) => b?.count - a?.count);
    this.locationFilterList.sort((a: any, b: any) => b?.count - a?.count);
    this.IndustryFilterList.sort((a: any, b: any) => b?.count - a?.count);
    this.skillsFilterList.sort((a: any, b: any) => b?.count - a?.count);
  }
  getTypeCount() {
    return this.interviewerType.filter((item: any) => item.display).length;
  }
  getCheckedType(value: any) {
    return this.filterForm.value.interviewerStatus === value;
  }
  toggleType(data: any) {
    const currentValue = this.filterForm.value.interviewerStatus;
    if (currentValue === data.value) {
      this.filterForm.patchValue({ interviewerStatus: null });
    } else {
      this.filterForm.patchValue({ interviewerStatus: data.value });
    }
    this.onApplyFilterClick();
  }
  onSkillsChange(selected: any): void {
    this.onApplyFilterClick();
  }
  removeSkill(skillName: string): void {
    const currentSkills = this.filterForm.value.skillNames || [];
    const updatedSkills = currentSkills.filter((s: string) => s !== skillName);
    this.filterForm.patchValue({ skillNames: updatedSkills });
    this.onApplyFilterClick();
  }
  onSortByChange(selected: any): void {
    if (selected?.value !== undefined) {
      this.filterForm.patchValue({ sortBy: selected.value });
      this.onApplyFilterClick();
    }
  }
  get sortByControl(): FormControl {
    return this.filterForm.get('sortBy') as FormControl;
  }
  getCheckedStatus(id: any) {
    let temp = this.filterForm.value.interviewerStatus
    let ind = 0
    ind = temp.findIndex((element: any) => element?.name === id.toLowerCase())
    if (ind != -1) {
      return true
    }
    return false
  }
  statusChecked(e: any, data: any) {
    let temp: any = this.filterForm.value.interviewerStatus
    if (e.target.checked) {
      temp.push(data.name.toLowerCase())
      this.filterForm.get('interviewerStatus')?.setValue(temp)
    }
    else {
      let ind = 0
      ind = temp.findIndex((element: any) => element?.name === data.name.toLowerCase())
      temp.splice(ind, 1)
      this.filterForm.get('interviewerStatus')?.setValue(temp)
    }
  }
  searchStatus(e: any) {
    let temp = JSON.parse(JSON.stringify(this.interviewerTypeMaster))
    if (e?.target?.value.length >= 1) {
      temp = temp.filter((item: any) => item.name.toLowerCase().includes(e?.target?.value.toLowerCase()))
      temp = temp.map((item: any) => {
        let formObject = { ...item }
        formObject.display = true
        return formObject
      })
      this.interviewerType = temp
    }
    else {
      this.interviewerType = this.interviewerTypeMaster
    }
  }
  configureExperienceRange() {
    const maxExperience = 30;
    this.displayMinExperience = Math.round(this.experienceRange[ 0 ] / 100 * maxExperience);
    this.displayMaxExperience = Math.round(this.experienceRange[ 1 ] / 100 * maxExperience);
    if (this.experienceRange[ 1 ] === 100) {
      this.filterForm.get('maxExp')?.setValue(null)
    } else {
      this.filterForm.get('maxExp')?.setValue(this.displayMaxExperience)
    }
    this.filterForm.get('minExp')?.setValue(this.displayMinExperience)
    this.onApplyFilterClick();
  }
  onChangeDate() {
    this.selectDate = '';
    this.filterForm.patchValue({ minDate: null, maxDate: null });
  }
  onDateSelectionChange(selectedValue: any) {
    const labelValue = typeof selectedValue === 'object' ? selectedValue.label : selectedValue;
    this.selectDate = labelValue;
    if (!labelValue || labelValue === '' || labelValue === 'Select Date' || labelValue === undefined) {
      this.filterForm.patchValue({ minDate: null, maxDate: null });
    } else {
      this.onChangeSelectDate({ value: selectedValue });
    }
    setTimeout(() => {
      this.onApplyFilterClick();
    }, 100);
  }
  onChangeSelectDate(event: any) {
    const selectedValue = typeof event.value === 'object' ? event.value.label : event.value;
    if (selectedValue === 'Last 7 days') {
      const maxDate = new Date();
      const minDate = new Date();
      minDate.setDate(minDate.getDate() - 7);
      this.filterForm.patchValue({ minDate: minDate, maxDate: maxDate });
    } else if (selectedValue === 'Last 30 days') {
      const maxDate = new Date();
      const minDate = new Date();
      minDate.setDate(minDate.getDate() - 30);
      this.filterForm.patchValue({ minDate: minDate, maxDate: maxDate });
    } else if (selectedValue === 'Last 3 months') {
      const maxDate = new Date();
      const minDate = new Date();
      minDate.setMonth(minDate.getMonth() - 3);
      this.filterForm.patchValue({ minDate: minDate, maxDate: maxDate });
    } else if (selectedValue === 'Last 6 months') {
      const maxDate = new Date();
      const minDate = new Date();
      minDate.setMonth(minDate.getMonth() - 6);
      this.filterForm.patchValue({ minDate: minDate, maxDate: maxDate });
    } else if (selectedValue === 'Last 12 months') {
      const maxDate = new Date();
      const minDate = new Date();
      minDate.setFullYear(minDate.getFullYear() - 1);
      this.filterForm.patchValue({ minDate: minDate, maxDate: maxDate });
    } else if (selectedValue === 'Next 6 months') {
      const minDate = new Date();
      const maxDate = new Date();
      maxDate.setMonth(maxDate.getMonth() + 6);
      this.filterForm.patchValue({ minDate: minDate, maxDate: maxDate });
    } else if (selectedValue === 'Next 12 months') {
      const minDate = new Date();
      const maxDate = new Date();
      maxDate.setFullYear(maxDate.getFullYear() + 1);
      this.filterForm.patchValue({ minDate: minDate, maxDate: maxDate });
    }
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
  redirectTo(data: any) {
    this.router.navigateByUrl(`company/interviewer-profile/${data.id}`)
  }
  getInitials(name: string): string {
    if (!name) return '';
    const nameParts = name.trim().split(' ');
    if (nameParts.length === 1) {
      return nameParts[ 0 ].charAt(0).toUpperCase();
    } else {
      return (nameParts[ 0 ].charAt(0) + nameParts[ nameParts.length - 1 ].charAt(0)).toUpperCase();
    }
  }
  getInitialsColor(data: any): string {
    const colors = [ '#F2D4D4', '#F6EFC6', '#C5EFE9', '#D4D9F2' ];
    if (data?.name) {
      let hash = 0;
      for (let i = 0; i < data.name.length; i++) {
        hash = data.name.charCodeAt(i) + ((hash << 5) - hash);
      }
      const index = Math.abs(hash) % colors.length;
      return colors[ index ];
    }
    const index = data?.userID ? data.userID % colors.length : 0;
    return colors[ index ];
  }
  handleNavigation(targetUrl: string): void {
    const allowedRoutes = [
      '/company/interviewers',
      '/company/interviewer-profile',
      '/company/job-seeker-profile',
      '/company/jobs/view-jobs',
    ];
    const isAllowed = allowedRoutes.some((route) =>
      targetUrl.startsWith(route)
    );
    if (!isAllowed) {
      localStorage.removeItem('interviewers-filter');
    }
  }
  ngOnDestroy(): void {
    if (this.routerSubscription) {
      this.routerSubscription.unsubscribe();
    }
    if (this.searchSubscription) {
      this.searchSubscription.unsubscribe();
    }
  }
  openFeedbackModal(interviewer: any) {
    this.selectedInterviewer = interviewer;
    this.feedbackRating = 0;
    this.hoverRating = 0;
    this.feedbackDescription = '';
    this.showFeedbackModal = true;
  }
  closeFeedbackModal() {
    this.showFeedbackModal = false;
    this.selectedInterviewer = null;
    this.feedbackRating = 0;
    this.hoverRating = 0;
    this.feedbackDescription = '';
  }
  setRating(rating: number) {
    this.feedbackRating = rating;
  }
  submitFeedback() {
    if (this.feedbackRating === 0) {
      this.loader.showLoading();
      setTimeout(() => {
        this.loader.hideLoading();
      }, 100);
      return;
    }
    const payload = {
      interviewerRatingID: 0,
      interviewerID: this.selectedInterviewer.id,
      companyUserID: this.loginData.userID,
      feedbackDescription: this.feedbackDescription || '',
      rating: this.feedbackRating,
      createdDate: new Date().toISOString(),
      modifiedDate: new Date().toISOString()
    };
    this.loader.showLoading();
    this.commonService.setInterviewerRating(payload).subscribe({
      next: (response: any) => {
        this.loader.hideLoading();
        this.updateInterviewerAfterFeedback(response);
        this.closeFeedbackModal();
      },
      error: (err: any) => {
        this.loader.hideLoading();
      }
    });
  }
  updateInterviewerAfterFeedback(response: any) {
    if (!this.selectedInterviewer || !this.candidateList) {
      return;
    }
    const interviewerIndex = this.candidateList.findIndex(
      (interviewer: any) => interviewer.id === this.selectedInterviewer.id
    );
    if (interviewerIndex !== -1) {
      const updatedInterviewer = { ...this.candidateList[interviewerIndex] };
      updatedInterviewer.isRatingFeedbackActive = true;
      if (response?.data?.rating !== undefined) {
        updatedInterviewer.rating = response.data.rating;
      }
      if (response?.data?.totalRatingCount !== undefined) {
        updatedInterviewer.totalRatingCount = response.data.totalRatingCount;
      } else if (updatedInterviewer.totalRatingCount !== undefined) {
        updatedInterviewer.totalRatingCount = (updatedInterviewer.totalRatingCount || 0) + 1;
      } else {
        updatedInterviewer.totalRatingCount = 1;
      }
      this.candidateList[interviewerIndex] = updatedInterviewer;
      this.candidateList = [...this.candidateList];
      if (response?.data?.rating === undefined) {
        this.fetchAllInterviewers();
      }
    } else {
      this.fetchAllInterviewers();
    }
  }
  shouldShowFeedbackButton(interviewer: any): boolean {
    return !interviewer?.isRatingFeedbackActive;
  }
  shouldShowRating(interviewer: any): boolean {
    return interviewer?.isRatingFeedbackActive === true;
  }
}