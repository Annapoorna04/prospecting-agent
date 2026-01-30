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
import { SkillCacheService } from '../../../shared/services/skill-cache.service';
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
  isLoading: boolean = false;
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
    { name: 'Date asc', value: 'Date_Asc' },
    { name: 'Date desc', value: 'Date_Dsc' }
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
  currentDate: Date = new Date();
  interviewerType: any = []
  interviewerTypeMaster: any = []
  experienceRange: any
  currentPage: number = 1;
  public routerSubscription: Subscription | undefined;
  private searchSubscription: Subscription | undefined;
  showExtraType: boolean = false;
  private experienceSlideTimeout: any = null;
  constructor(private loader: LoadingSpinnerService,
    private userService: UserService,
    private service: PostJobService,
    private commonService: CommonService,
    private fb: FormBuilder,
    private router: Router,
    private store: Store<IAppState>,
    @Inject(PLATFORM_ID) private platformId: Object,
    private renderer: Renderer2, private el: ElementRef,
    private skillCacheService: SkillCacheService) {
  }
  ngOnInit(): void {
    this.loginData = this.userService.getLoginData()
    this.experienceRange = [0, 100];
    this.loadSkillsFromService()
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
        const savedForm = JSON.parse(filterForm);
        const { minDate, maxDate, ...formWithoutDates } = savedForm;
        this.filterForm.setValue(formWithoutDates);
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
  loadSkillsFromService(): void {
    this.skillCacheService.getSkills().subscribe({
      next: (skills: any[]) => {
        this.skillsFilterList = skills.map((skill: any) => {
          let temp = { ...skill }
          temp.count = 0
          temp.display = true
          return temp
        })
        this.skillsFilterListMaster = JSON.parse(JSON.stringify(this.skillsFilterList))
      },
      error: (error) => {
        this.skillsFilterList = []
        this.skillsFilterListMaster = []
      }
    })
  }
  buildForm() {
    this.filterForm = this.fb.group({
      searchParameter: [''],
      minExp: [0],
      maxExp: [30],
      pageOffSet: [1],
      pageSize: [10],
      interviewerStatus: ['all'],
      sortBy: ['Date_Dsc'],
      companyID: [this.loginData.companyID],
      companyUserID: [this.loginData.userID],
      skillNames: [[]]
    })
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
    this.fetchAllInterviewers()
    this.experienceRange = [0, 100];
  }
  fetchAllInterviewers() {
    this.isLoading = true;
    this.loader.showLoading()
    const payload = { ...this.filterForm.value };

    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem("interviewers-filter", JSON.stringify(this.filterForm.value));
    }
    this.service.getAllInterviewers(payload).subscribe({
      next: (data: any) => {
        Object.keys(data.data).forEach((key: any) => {
          if (Array.isArray(data.data[key])) {
            this.setValueCount(data.data[key])
          }
        })
        this.paginationArray = []
        this.candidateList = data.data.searchInterviewersDTO || []
        this.totalRecords = data.data?.totalRecords
        for (let i = 1; i <= data.data.totalPages; i++) {
          this.paginationArray.push(i)
        }
        this.loadProfilePhotos()
        this.isLoading = false;
        this.loader.hideLoading()
      },
      error: (err: any) => {
        this.isLoading = false;
        this.loader.hideLoading()
      }
    })
  }
  setValueCount(data: any) {
    if (data.length == 0) return
    let temp = Object.keys(data[0])[0]
    if (temp.startsWith('interviewerType')) {
      data.forEach((element: any) => {
        let indexTemp = this.interviewerType.findIndex((interviewer: any) => element.interviewerType === interviewer.value)
        if (indexTemp != -1) {
          let formObject: any = JSON.parse(JSON.stringify(this.interviewerType))
          formObject[indexTemp].count = element.count
          formObject[indexTemp].display = true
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
    if (temp.startsWith('interviewerStatus')) {
      data.forEach((element: any) => {
        let indexTemp = this.interviewerType.findIndex((statusData: any) => element.interviewerStatus.toLowerCase() === statusData.name.toLowerCase())
        if (indexTemp != -1) {
          let formObject: any = JSON.parse(JSON.stringify(this.interviewerType))
          formObject[indexTemp].count = element.count
          formObject[indexTemp].display = true
          this.interviewerType = formObject
          this.interviewerTypeMaster = JSON.parse(JSON.stringify(this.interviewerType))
        }
      });
    }
    if (temp.startsWith('skill')) {
      data.forEach((element: any) => {
        let indexTemp = this.skillsFilterListMaster.findIndex((skill: any) => element.skillName === skill.skillName)
        if (indexTemp != -1) {
          let formObject: any = JSON.parse(JSON.stringify(this.skillsFilterListMaster))
          formObject[indexTemp].count = element.count
          formObject[indexTemp].display = true
          this.skillsFilterListMaster = formObject
          let currentIndex = this.skillsFilterList.findIndex((skill: any) => element.skillName === skill.skillName)
          if (currentIndex != -1) {
            this.skillsFilterList[currentIndex].count = element.count
            this.skillsFilterList[currentIndex].display = true
          }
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
  getSelectedSkillIds(): string[] {
    const skillNames = this.filterForm.value.skillNames || [];
    return skillNames.map((skillName: string) => {
      const skill = this.skillsFilterList.find((s: any) => s.skillName === skillName);
      return skill ? skill.skillName : skillName;
    });
  }
  onSkillsSelectionChange(selected: any): void {
    if (Array.isArray(selected)) {
      const skillNames = selected.map((skillNameOrId: any) => {
        const skill = this.skillsFilterList.find((s: any) => s.skillID === skillNameOrId || s.skillName === skillNameOrId);
        return skill ? skill.skillName : skillNameOrId;
      });
      this.filterForm.patchValue({ skillNames: skillNames });
      this.onApplyFilterClick();
    }
  }
  onSkillSearchChange(searchText: string): void {
    if (!searchText || searchText.trim() === '') {
      this.skillCacheService.getSkills().subscribe({
        next: (skills: any[]) => {
          this.skillsFilterList = skills.map((skill: any) => {
            let temp = { ...skill }
            const existingSkill = this.skillsFilterListMaster.find((s: any) => s.skillID === skill.skillID)
            temp.count = existingSkill ? existingSkill.count : 0
            temp.display = existingSkill ? existingSkill.display : true
            return temp
          })
        }
      })
      return
    }
    this.skillCacheService.searchSkills(searchText.trim()).subscribe({
      next: (skills: any[]) => {
        this.skillsFilterList = skills.map((skill: any) => {
          let temp = { ...skill }
          const existingSkill = this.skillsFilterListMaster.find((s: any) => s.skillID === skill.skillID)
          temp.count = existingSkill ? existingSkill.count : 0
          temp.display = existingSkill ? existingSkill.display : true
          return temp
        })
      }
    })
  }
  getSkillsPlaceholder(): string {
    const selectedCount = this.filterForm.value.skillNames?.length || 0;
    if (selectedCount > 0) {
      return `${selectedCount} item${selectedCount > 1 ? 's' : ''} selected`;
    }
    return 'Select Skills';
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
  updateExperienceDisplay() {
    const maxExperience = 30;
    this.displayMinExperience = Math.round(this.experienceRange[0] / 100 * maxExperience);
    this.displayMaxExperience = Math.round(this.experienceRange[1] / 100 * maxExperience);
  }
  onExperienceSlideEnd() {
    // Clear any existing timeout
    if (this.experienceSlideTimeout) {
      clearTimeout(this.experienceSlideTimeout);
    }
    // Wait 1 second after sliding stops before making API call
    this.experienceSlideTimeout = setTimeout(() => {
      this.configureExperienceRange();
    }, 1000);
  }
  configureExperienceRange() {
    const maxExperience = 30;
    this.displayMinExperience = Math.round(this.experienceRange[0] / 100 * maxExperience);
    this.displayMaxExperience = Math.round(this.experienceRange[1] / 100 * maxExperience);
    if (this.experienceRange[1] === 100) {
      this.filterForm.get('maxExp')?.setValue(null)
    } else {
      this.filterForm.get('maxExp')?.setValue(this.displayMaxExperience)
    }
    this.filterForm.get('minExp')?.setValue(this.displayMinExperience)
    this.onApplyFilterClick();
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
      return nameParts[0].charAt(0).toUpperCase();
    } else {
      return (nameParts[0].charAt(0) + nameParts[nameParts.length - 1].charAt(0)).toUpperCase();
    }
  }
  getInitialsColor(data: any): string {
    const colors = ['#F2D4D4', '#F6EFC6', '#C5EFE9', '#D4D9F2'];
    if (data?.name) {
      let hash = 0;
      for (let i = 0; i < data.name.length; i++) {
        hash = data.name.charCodeAt(i) + ((hash << 5) - hash);
      }
      const index = Math.abs(hash) % colors.length;
      return colors[index];
    }
    const index = data?.userID ? data.userID % colors.length : 0;
    return colors[index];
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
    if (this.experienceSlideTimeout) {
      clearTimeout(this.experienceSlideTimeout);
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
    if (this.loginData && interviewer && (interviewer.id === this.loginData.userID || interviewer.userID === this.loginData.userID)) {
      return false;
    }
    return !interviewer?.isRatingFeedbackActive;
  }
  shouldShowRating(interviewer: any): boolean {
    return interviewer?.isRatingFeedbackActive === true;
  }
  loadProfilePhotos() {
    if (!this.candidateList || this.candidateList.length === 0) {
      return;
    }
    this.candidateList.forEach((interviewer: any) => {
      if (interviewer?.profilePhoto && typeof interviewer.profilePhoto === 'string' && interviewer.profilePhoto.trim() !== '') {
        interviewer.imageError = false;
        interviewer.profilePhotoUrl = null;
        this.commonService.getFiles(interviewer.profilePhoto).subscribe({
          next: (res: Blob) => {
            if (res && res.size > 0) {
              const url = URL.createObjectURL(res);
              const img = new Image();
              img.src = url;
              img.onload = () => {
                interviewer.profilePhotoUrl = url;
                interviewer.imageError = false;
              };
              img.onerror = () => {
                interviewer.imageError = true;
                interviewer.profilePhotoUrl = null;
                URL.revokeObjectURL(url);
              };
            } else {
              interviewer.imageError = true;
              interviewer.profilePhotoUrl = null;
            }
          },
          error: () => {
            interviewer.imageError = true;
            interviewer.profilePhotoUrl = null;
          }
        });
      } else {
        interviewer.imageError = true;
        interviewer.profilePhotoUrl = null;
      }
    });
  }
  onImageError(interviewer: any) {
    if (interviewer?.profilePhotoUrl) {
      URL.revokeObjectURL(interviewer.profilePhotoUrl);
    }
    interviewer.imageError = true;
    interviewer.profilePhotoUrl = null;
  }
  isDummyPhoto(photoUrl: string): boolean {
    return photoUrl === this.images.dummy;
  }
}