import { Component, Inject, Input, OnInit, OnDestroy, PLATFORM_ID, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Panel } from 'primeng/panel';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { CandidateService } from '../services/candidate.service';
import { PostJobService } from '../job-post/post-job.service';
import { FormBuilder, FormGroup } from '@angular/forms';
import { IMasterData } from '../../../shared/models/master-data.model';
import { IAppState } from '../../../core/store/core.state';
import { Store } from '@ngrx/store';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { getDefaultMasterData } from '../../../core/store/master-data/master-data.state';
import { selectCurrentCompany } from '../../../core/store/company/company.selectors';
import { selectLoggedInUser } from '../../../core/store/core.selectors';
import { NavigationStart, Router } from '@angular/router';
import { CommonService } from '../../../shared/services/common.service';
import { isPlatformBrowser } from '@angular/common';
import { Subscription, debounceTime, distinctUntilChanged, Subject } from 'rxjs';
import { CompanyService } from '../services/company.service';
import { MessageService } from 'primeng/api';
@Component({
  selector: 'hb-job-seeker-list',
  templateUrl: './job-seeker-list.component.html',
  styleUrl: './job-seeker-list.component.scss'
})
export class JobSeekerListComponent implements OnInit, OnDestroy {
  candidateList: any = []
  paginationArray: any[] = []
  totalPages: number = 1
  pageSize: any = 10
  isLoading: boolean = false;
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
    { name: 'Total experience desc', value: 'Experience_Dsc' },
    { name: 'Registration date asc', value: 'Registration_Asc' },
    { name: 'Registration date desc', value: 'Registration_Dsc' }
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
  filterForm: FormGroup = new FormGroup({})
  masterData: IMasterData = getDefaultMasterData();
  images = {
    dummy: `/assets/app-images/dummy-user.png`
  };
  totalRecords: number = 0;
  public routerSubscription: Subscription | undefined;
  private searchSubscription: Subscription | undefined;
  private filterSubscriptions: Subscription[] = [];
  private baseCandidateList: any[] = [];
  private filteredCandidateList: any[] = [];
  private companyID: number | null = null;
  private skillSearchSubject = new Subject<string>();
  private skillSearchSubscription: Subscription | undefined;
  constructor(private loader: LoadingSpinnerService,
    private service: PostJobService,
    private fb: FormBuilder,
    private router: Router,
    private commonService: CommonService,
    private store: Store<IAppState>,
    @Inject(PLATFORM_ID) private platformId: Object,
    private companyService: CompanyService,
    private toastService: MessageService) {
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
      this.locationFilterList = []
      this.locationFilterListMaster = JSON.parse(JSON.stringify(this.masterData.cities))
      this.locationFilterListMaster = this.locationFilterListMaster.map((city: any) => {
        let temp = { ...city }
        temp.count = 0
        temp.display = false
        return temp
      })
      this.skillsFilterList = []
    })
    // Load skills from API
    this.loadSkillsFromAPI()
    // Get CompanyID from store
    this.store.select(selectCurrentCompany).subscribe(company => {
      if (company?.companyID) {
        this.companyID = company.companyID;
      }
    });
    this.store.select(selectLoggedInUser).subscribe(user => {
      if (user?.companyID && !this.companyID) {
        this.companyID = user.companyID;
      }
    });
    this.buildForm()
    if (isPlatformBrowser(this.platformId)) {
      const filterForm = localStorage.getItem("job-seeker-filter");
      if (filterForm) {
        this.filterForm.setValue(JSON.parse(filterForm))
      }
    }
    this.fetchAllCandidate()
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
        this.fetchAllCandidate();
      });
    const filterFields = [ 'minExp', 'maxExp', 'minSal', 'maxSal' ];
    filterFields.forEach(fieldName => {
      const subscription = this.filterForm.get(fieldName)?.valueChanges
        .pipe(
          debounceTime(500),
          distinctUntilChanged()
        )
        .subscribe(() => {
          this.filterForm.get('pageOffSet')?.setValue(1, { emitEvent: false });
          this.fetchAllCandidate();
        });
      if (subscription) {
        this.filterSubscriptions.push(subscription);
      }
    });
    this.setupInlineFilterListeners();
    this.setupPaginationListeners();
    this.setupSkillSearchListener();
  }
  setupSkillSearchListener() {
    this.skillSearchSubscription = this.skillSearchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe((searchText: string) => {
      if (searchText && searchText.trim().length > 0) {
        this.commonService.getSkills(searchText.trim(), 20).subscribe({
          next: (response: any) => {
            let skills: any[] = [];
            if (response?.data && Array.isArray(response.data)) {
              skills = response.data;
            } else if (response?.success && response?.data) {
              skills = Array.isArray(response.data) ? response.data : [];
            }
            this.skillsFilterList = skills.map((skill: any) => ({
              ...skill,
              count: 0,
              display: true
            }));
          },
          error: (error: any) => {
            console.error('Error searching skills:', error);
            this.skillsFilterList = [];
          }
        });
      } else {
        this.skillsFilterList = [];
      }
    });
  }
  loadSkillsFromAPI() {
    this.commonService.getSkills(undefined, 20).subscribe({
      next: (response: any) => {
        let skills: any[] = [];
        if (response?.data && Array.isArray(response.data)) {
          skills = response.data;
        } else if (response?.success && response?.data) {
          skills = Array.isArray(response.data) ? response.data : [];
        }
        this.skillsFilterListMaster = skills.map((skill: any) => {
          let temp = { ...skill }
          temp.count = 0
          temp.display = true
          return temp
        })
        this.skillsFilterList = []
      },
      error: (error: any) => {
        console.error('Error loading skills from API:', error);
        this.skillsFilterListMaster = []
        this.skillsFilterList = []
      }
    })
  }
  buildForm() {
    this.filterForm = this.fb.group({
      searchParameter: [ '' ],
      location: [ [] ],
      skills: [ [] ],
      minExp: [ null ],
      maxExp: [ null ],
      minSal: [ null ],
      maxSal: [ null ],
      currentCompany: [ null ],
      currentDesignation: [ null ],
      departmentAndRole: [ [] ],
      industry: [ [] ],
      pageOffSet: [ 1 ],
      pageSize: [ 10 ],
      sortBy: [ { name: 'Registration date desc', value: 'Registration_Dsc' } ]
    })
  }
  onSortByChange(selectedOption: any) {
    this.fetchAllCandidate();
  }
  onApplyFilterClick() {
    this.filterForm.get('pageOffSet')?.setValue(1);
    this.filterForm.get('searchParameter')?.setValue(this.filterForm.get('searchParameter')?.value.trim());
    this.fetchAllCandidate()
  }
  paginateList(page: number) {
    if (page < 1 || page > this.totalPages) {
      return;
    }
    this.filterForm.get('pageOffSet')?.setValue(page, { emitEvent: false });
    this.fetchAllCandidate();
  }
  locationTemp: any
  skillsTemp: any
  departmentTemp: any
  industryTemp: any
  onClearFilterClick() {
    this.buildForm()
    this.filterForm.get('pageOffSet')?.setValue(1)
    this.locationTemp = ''
    this.skillsTemp = ''
    this.departmentTemp = ''
    this.industryTemp = ''
    this.locationFilterList = []
    this.skillsFilterList = []
    this.departmentFilterList = JSON.parse(JSON.stringify(this.departmentFilterListMaster))
    this.IndustryFilterList = JSON.parse(JSON.stringify(this.IndustryFilterListMaster))
    this.showExtraIndustry = false
    this.fetchAllCandidate()
  }
  fetchAllCandidate() {
    this.isLoading = true;
    this.loader.showLoading()
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem("job-seeker-filter", JSON.stringify(this.filterForm.value));
    }
    const rawPayload = { ...this.filterForm.value };
    const currentPageSize = this.filterForm.get('pageSize')?.value || 10;
    const requestPayload = this.buildJobSeekerPayload(rawPayload, {
      pageOffSet: this.filterForm.get('pageOffSet')?.value || 1,
      pageSize: currentPageSize
    });
    console.log('Job seeker request payload:', requestPayload);
    this.service.getJobSeeker(requestPayload).subscribe({
      next: (data: any) => {
        Object.keys(data.data).forEach((key: any) => {
          if (Array.isArray(data.data[ key ])) {
            this.setValueCount(data.data[ key ])
          }
        })
        let allCandidates = data.data.searchCandidatesDTO
        const totalRecords = data.data.totalRecords || 0;
        const totalPages = data.data.totalPages || 1;
        const mappedCandidates = this.mapCandidates(allCandidates);
        this.setCandidateList(mappedCandidates, false, totalRecords, totalPages);
        this.isLoading = false;
        this.loader.hideLoading()
      },
      error: (err: any) => {
        console.error('API Error with alternative payload:', err);
        console.error('Error Status:', err.status);
        console.error('Error Message:', err.message);
        console.error('Error Response:', err.error);
        console.error('Full Error Object:', JSON.stringify(err, null, 2));
        if (err.error) {
          console.error('Error Response Details:');
          console.error('Error Message:', err.error.message);
          console.error('Error Details:', err.error.details);
          console.error('Error Validation Errors:', err.error.validationErrors);
          console.error('Error Type:', err.error.type);
        }
        if (err.status === 400) {
          console.log('Trying with original payload format...');
          const fallbackPayload = this.buildJobSeekerPayload(rawPayload, {
            pageOffSet: this.filterForm.get('pageOffSet')?.value || 1,
            pageSize: currentPageSize
          });
          this.service.getJobSeeker(fallbackPayload).subscribe({
            next: (data: any) => {
              Object.keys(data.data).forEach((key: any) => {
                if (Array.isArray(data.data[ key ])) {
                  this.setValueCount(data.data[ key ])
                }
              })
              let allCandidates = data.data.searchCandidatesDTO
              const totalRecords = data.data.totalRecords || 0;
              const totalPages = data.data.totalPages || 1;
              const mappedCandidates = this.mapCandidates(allCandidates);
              this.setCandidateList(mappedCandidates, false, totalRecords, totalPages);
              this.isLoading = false;
              this.loader.hideLoading()
            },
            error: (fallbackErr: any) => {
              console.error('Fallback API Error:', fallbackErr);
              console.error('Fallback Error Status:', fallbackErr.status);
              console.error('Fallback Error Response:', fallbackErr.error);
              this.toastService.add({
                severity: 'error',
                summary: 'Filter Error',
                detail: 'There was an issue with the filter parameters. Please check your selections and try again.',
                life: 5000
              });
              this.isLoading = false;
              this.loader.hideLoading()
            }
          });
        } else {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to load candidates. Please try again.',
            life: 5000
          });
          this.isLoading = false;
          this.loader.hideLoading()
        }
      }
    })
  }
  setValueCount(data: any) {
    if (data.length == 0) return
    let temp = Object.keys(data[ 0 ])[ 0 ]
    if (temp.startsWith('department')) {
      data.forEach((element: any) => {
        let indexTemp = this.departmentFilterList.findIndex((department: any) => element.departmentID === department.departmentID)
        if (indexTemp != -1) {
          let formObject: any = JSON.parse(JSON.stringify(this.departmentFilterList))
          formObject[ indexTemp ].count = element.count
          formObject[ indexTemp ].display = true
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
    this.departmentFilterList.sort((a: any, b: any) => b?.count - a?.count);
    this.locationFilterList.sort((a: any, b: any) => b?.count - a?.count);
    this.IndustryFilterList.sort((a: any, b: any) => b?.count - a?.count);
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
    let temp = this.filterForm.value.location || []
    let ind = 0
    ind = temp.findIndex((element: any) => element === id)
    if (ind != -1) {
      return true
    }
    return false
  }
  locationClicked(data: any) {
    console.log('Location clicked:', data);
    let temp: any = this.filterForm.value.location || []
    const isSelected = this.getCheckedLocation(data.cityID)
    console.log('Current location filter value:', temp);
    console.log('Is location selected:', isSelected);
    if (!isSelected) {
      temp.push(data.cityID)
      this.filterForm.get('location')?.setValue(temp)
    } else {
      let ind = temp.findIndex((element: any) => element === data.cityID)
      if (ind !== -1) {
        temp.splice(ind, 1)
        this.filterForm.get('location')?.setValue(temp)
      }
    }
    console.log('Updated location filter value:', this.filterForm.value.location);
    this.filterForm.get('pageOffSet')?.setValue(1);
    this.fetchAllCandidate();
  }
  searchLocation(e: any) {
    const searchValue = e?.target?.value?.toLowerCase() || '';
    if (searchValue.length >= 1) {
      const filtered = this.locationFilterListMaster.filter((item: any) =>
        item.cityName.toLowerCase().includes(searchValue)
      );
      this.locationFilterList = filtered.map((item: any) => ({
        ...item,
        display: true
      }));
    } else {
      this.locationFilterList = [];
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
    let temp = this.filterForm.value.departmentAndRole || []
    let ind = 0
    ind = temp.findIndex((element: any) => element === id)
    if (ind != -1) {
      return true
    }
    return false
  }
  DepartmentClicked(data: any) {
    console.log('Department clicked:', data);
    let temp: any = this.filterForm.value.departmentAndRole || []
    const isSelected = this.getCheckedDepartment(data.departmentID)
    console.log('Current department filter value:', temp);
    console.log('Is department selected:', isSelected);
    if (!isSelected) {
      temp.push(data.departmentName)
      this.filterForm.get('departmentAndRole')?.setValue(temp)
    } else {
      let ind = temp.findIndex((element: any) => element === data.departmentName)
      if (ind !== -1) {
        temp.splice(ind, 1)
        this.filterForm.get('departmentAndRole')?.setValue(temp)
      }
    }
    console.log('Updated department filter value:', this.filterForm.value.departmentAndRole);
    this.filterForm.get('pageOffSet')?.setValue(1);
    this.fetchAllCandidate();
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
  IndustryClicked(data: any) {
    console.log('Industry clicked:', data);
    let temp: any = this.filterForm.value.industry || []
    const isSelected = this.getCheckedIndustry(data.industryID)
    console.log('Current industry filter value:', temp);
    console.log('Is industry selected:', isSelected);
    if (!isSelected) {
      temp.push(data.industryID)
      this.filterForm.get('industry')?.setValue(temp)
    } else {
      let ind = temp.findIndex((element: any) => element === data.industryID)
      if (ind !== -1) {
        temp.splice(ind, 1)
        this.filterForm.get('industry')?.setValue(temp)
      }
    }
    console.log('Updated industry filter value:', this.filterForm.value.industry);
    this.filterForm.get('pageOffSet')?.setValue(1);
    this.fetchAllCandidate();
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
  SkillsClicked(data: any) {
    console.log('Skill clicked:', data);
    let temp: any = this.filterForm.value.skills || []
    const isSelected = this.getCheckedSkills(data.skillID)
    console.log('Current skills filter value:', temp);
    console.log('Is skill selected:', isSelected);
    if (!isSelected) {
      temp.push(data.skillID)
      this.filterForm.get('skills')?.setValue(temp)
    } else {
      let ind = temp.findIndex((element: any) => element === data.skillID)
      if (ind !== -1) {
        temp.splice(ind, 1)
        this.filterForm.get('skills')?.setValue(temp)
      }
    }
    console.log('Updated skills filter value:', this.filterForm.value.skills);
    this.filterForm.get('pageOffSet')?.setValue(1);
    this.fetchAllCandidate();
  }
  searchSkills(e: any) {
    const searchValue = e?.target?.value || '';
    this.skillSearchSubject.next(searchValue);
  }
  getCheckedSkills(id: any) {
    let temp = this.filterForm.value.skills || []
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
  redirectTo(data: any) {
    this.router.navigateByUrl(`company/job-seeker-profile-tab/${data.userID}?activeTab=0`)
  }
  showExtraLocation = false
  showExtraSkills = false
  showExtraDepartment = false
  showExtraInductry = false
  expandedSkillsCandidates: Set<any> = new Set();
  showExtraIndustry = false;
  first: number = 1;
  rows: number = 10;
  onPageChange(event: any) {
    const nextPage = (event?.page ?? 0) + 1;
    const nextPageSize = event?.rows ?? (this.filterForm.get('pageSize')?.value || 10);
    let shouldFetch = false;
    const pageControl = this.filterForm.get('pageOffSet');
    if (pageControl && pageControl.value !== nextPage) {
      pageControl.setValue(nextPage, { emitEvent: false });
      shouldFetch = true;
    }
    const pageSizeControl = this.filterForm.get('pageSize');
    if (pageSizeControl && pageSizeControl.value !== nextPageSize) {
      pageSizeControl.setValue(nextPageSize, { emitEvent: false });
      shouldFetch = true;
    }
    if (shouldFetch) {
      this.fetchAllCandidate();
    }
  }
  onCall(number: any) {
    if (number) {
      window.location.href = `tel:${number}`;
    }
  }
  whatsApp(number: any) {
    if (number) {
      let formattedNumber = number.replace(/[+,-]/g, '');
      window.open(`https://wa.me/${formattedNumber}`, '_blank');
    }
  }
  mailTo(email: string) {
    if (email) {
      window.location.href = `mailto:${email}`;
    }
  }
  handleNavigation(targetUrl: string): void {
    const allowedRoutes = [
      '/company/job-seeker',
      '/company/job-seeker-profile',
    ];
    const isAllowed = allowedRoutes.some((route) =>
      targetUrl.startsWith(route)
    );
    if (!isAllowed) {
      localStorage.removeItem('job-seeker-filter');
    }
  }
  ngOnDestroy(): void {
    if (this.routerSubscription) {
      this.routerSubscription.unsubscribe();
    }
    if (this.searchSubscription) {
      this.searchSubscription.unsubscribe();
    }
    if (this.skillSearchSubscription) {
      this.skillSearchSubscription.unsubscribe();
    }
    this.skillSearchSubject.complete();
    this.filterSubscriptions.forEach(subscription => {
      subscription.unsubscribe();
    });
  }
  exportExcel() {
    this.loader.showLoading();
    const exportPayload = this.buildJobSeekerPayload(
      { ...this.filterForm.value },
      {
        pageOffSet: 1,
        pageSize: 10000
      }
    );
    this.service.getJobSeeker(exportPayload).subscribe(
      (data: any) => {
        if (data?.data?.searchCandidatesDTO) {
          const candidates = this.filterCandidatesByInlineCriteria(data.data.searchCandidatesDTO);
          const excelData = candidates.map((candidate: any) => ({
            'Name': candidate.name || 'N/A',
            'Email': candidate.email || 'N/A',
            'Phone': candidate.number || 'N/A',
            'Experience': candidate.experience ? `${candidate.experience} year${candidate.experience > 1 ? 's' : ''}` : 'N/A',
            'Current Company': candidate.employments?.[ 0 ]?.companyName || 'N/A',
            'Current Designation': candidate.employments?.[ 0 ]?.jobTitle || 'N/A',
            'Current Location': this.getCityName(candidate.currentLocationCityID),
            'Preferred Location': this.getCityName(candidate.preferedLocationCityID),
            'Current CTC': candidate.expectedSalary ? this.formatSalary(candidate.expectedSalary) : 'N/A',
            'Education': candidate.educations?.[ 0 ] ? `${this.getDegreeName(candidate.educations[ 0 ].degreeID)} - ${candidate.educations[ 0 ].school || 'N/A'}` : 'N/A',
            'Skills': candidate.skills?.map((s: any) => s.skillName).join(', ') || 'N/A'
          }));
          this.downloadCSV(excelData, 'job_seekers_list.csv');
        } else {
          this.toastService.add({
            severity: 'warn',
            detail: "No data available for export",
            summary: 'Export Excel',
            life: 3000
          });
        }
        this.loader.hideLoading();
      },
      (error) => {
        console.error('Error exporting Excel:', error);
        this.loader.hideLoading();
        this.toastService.add({
          severity: 'error',
          detail: "Error processing export for Job Seekers!",
          summary: 'Export Excel',
          life: 3000
        });
      }
    );
  }
  private buildJobSeekerPayload(formValue: any, overrides: Partial<any> = {}) {
    const payload = { ...formValue, ...overrides };
    const toArray = (value: any) => (Array.isArray(value) ? value : []);
    const normalizeText = (value: any) =>
      typeof value === 'string' ? value.trim() : (value || '');
    const normalizeNumber = (value: any) =>
      value === 0 || value ? value : null;
    const filterCriteria = {
      searchParameter: normalizeText(payload.searchParameter),
      location: toArray(payload.location),
      skills: toArray(payload.skills),
      minExp: normalizeNumber(payload.minExp),
      maxExp: normalizeNumber(payload.maxExp),
      minSal: normalizeNumber(payload.minSal),
      maxSal: normalizeNumber(payload.maxSal),
      currentCompany: normalizeText(payload.currentCompany),
      currentDesignation: normalizeText(payload.currentDesignation),
      departmentAndRole: toArray(payload.departmentAndRole),
      industry: toArray(payload.industry),
    };
    const pageOffSet = payload.pageOffSet && payload.pageOffSet > 0 ? payload.pageOffSet : 1;
    const pageSize = payload.pageSize && payload.pageSize > 0 ? payload.pageSize : 10;
    const sortBy = this.getSortByValue(payload.sortBy);
    return {
      ...filterCriteria,
      pageOffSet,
      pageSize,
      sortBy,
      companyID: this.companyID || null,
      companyUserFilter: {
        ...filterCriteria
      }
    };
  }
  private getSortByValue(sortBy: any): string {
    if (typeof sortBy === 'string' && sortBy.trim()) {
      return sortBy.trim();
    }
    if (sortBy && typeof sortBy === 'object' && sortBy.value) {
      return sortBy.value;
    }
    return 'Experience_Asc';
  }
  private setupInlineFilterListeners(): void {
    const inlineFields = [ 'currentCompany', 'currentDesignation' ];
    inlineFields.forEach(fieldName => {
      const control = this.filterForm.get(fieldName);
      if (control) {
        const subscription = control.valueChanges
          ?.pipe(debounceTime(300), distinctUntilChanged())
          .subscribe(() => {
            this.filterForm.get('pageOffSet')?.setValue(1, { emitEvent: false });
            this.fetchAllCandidate();
          });
        if (subscription) {
          this.filterSubscriptions.push(subscription);
        }
      }
    });
  }
  private setupPaginationListeners(): void {
    const pageSizeControl = this.filterForm.get('pageSize');
    if (pageSizeControl) {
      const subscription = pageSizeControl.valueChanges
        ?.pipe(distinctUntilChanged())
        .subscribe(() => {
          this.filterForm.get('pageOffSet')?.setValue(1, { emitEvent: false });
          this.fetchAllCandidate();
        });
      if (subscription) {
        this.filterSubscriptions.push(subscription);
      }
    }
  }
  private mapCandidates(allCandidates: any[]): any[] {
    return allCandidates.map((candidate: any) => {
      const formObject = { ...candidate };
      if (this.isValidImagePath(formObject?.profilePhoto)) {
        this.commonService.getFiles(formObject.profilePhoto).subscribe({
          next: (res: Blob) => {
            const url = URL.createObjectURL(res);
            const img = new Image();
            img.src = url;
            img.onload = () => {
              formObject[ 'profilePhoto' ] = url;
              formObject[ 'imageError' ] = false;
            };
            img.onerror = () => {
              URL.revokeObjectURL(url);
              formObject[ 'profilePhoto' ] = this.images.dummy;
              formObject[ 'imageError' ] = true;
            };
          },
          error: () => {
            formObject[ 'profilePhoto' ] = this.images.dummy;
            formObject[ 'imageError' ] = true;
          }
        });
      } else {
        formObject[ 'profilePhoto' ] = this.images.dummy;
        formObject[ 'imageError' ] = true;
      }
      return formObject;
    });
  }
  private setCandidateList(candidates: any[], resetPage: boolean = false, totalRecords?: number, totalPages?: number): void {
    this.baseCandidateList = candidates;
    if (resetPage) {
      this.filterForm.get('pageOffSet')?.setValue(1, { emitEvent: false });
    }
    this.applyInlineFilters(totalRecords, totalPages);
  }
  private applyInlineFilters(totalRecords?: number, totalPages?: number): void {
    if (!this.baseCandidateList) {
      return;
    }
    this.filteredCandidateList = this.filterCandidatesByInlineCriteria(this.baseCandidateList);
    this.candidateList = this.filteredCandidateList;
    if (totalRecords !== undefined && totalPages !== undefined) {
      this.totalRecords = totalRecords;
      this.totalPages = totalPages;
    } else {
      const pageSize = this.filterForm.get('pageSize')?.value || 10;
      const calculatedTotalRecords = this.filteredCandidateList.length;
      const calculatedTotalPages = calculatedTotalRecords > 0 ? Math.ceil(calculatedTotalRecords / pageSize) : 1;
      this.totalRecords = calculatedTotalRecords;
      this.totalPages = calculatedTotalPages;
    }
  }
  private filterCandidatesByInlineCriteria(candidates: any[]): any[] {
    if (!Array.isArray(candidates)) {
      return [];
    }
    const designationFilter = (this.filterForm.get('currentDesignation')?.value || '').toLowerCase().trim();
    const companyFilter = (this.filterForm.get('currentCompany')?.value || '').toLowerCase().trim();
    const minExpFilter = this.getNumericControlValue('minExp');
    const maxExpFilter = this.getNumericControlValue('maxExp');
    const minSalFilter = this.getNumericControlValue('minSal');
    const maxSalFilter = this.getNumericControlValue('maxSal');
    const hasDesignationFilter = !!designationFilter;
    const hasCompanyFilter = !!companyFilter;
    const hasExperienceFilter = minExpFilter !== null || maxExpFilter !== null;
    const hasSalaryFilter = minSalFilter !== null || maxSalFilter !== null;
    if (!hasDesignationFilter && !hasCompanyFilter && !hasExperienceFilter && !hasSalaryFilter) {
      return [ ...candidates ];
    }
    return candidates.filter((candidate: any) => {
      const employments = Array.isArray(candidate?.employments) ? candidate.employments : [];
      const matchesDesignation = !hasDesignationFilter || employments.some((employment: any) => {
        const jobTitle = (employment?.jobTitle || '').toLowerCase().trim();
        return jobTitle.includes(designationFilter);
      });
      const matchesCompany = !hasCompanyFilter || employments.some((employment: any) => {
        const companyName = (employment?.companyName || '').toLowerCase().trim();
        return companyName.includes(companyFilter);
      });
      const candidateExperience = this.toNumber(candidate?.experience ?? candidate?.totalExperience ?? candidate?.totalExperienceYears);
      const candidateSalary = this.toNumber(
        candidate?.expectedSalary ??
        candidate?.currentSalary ??
        candidate?.currentCTC ??
        candidate?.salary
      );
      const matchesExperience = !hasExperienceFilter ||
        (
          candidateExperience !== null &&
          (minExpFilter === null || candidateExperience >= minExpFilter) &&
          (maxExpFilter === null || candidateExperience <= maxExpFilter)
        );
      const matchesSalary = !hasSalaryFilter ||
        (
          candidateSalary !== null &&
          (minSalFilter === null || candidateSalary >= minSalFilter) &&
          (maxSalFilter === null || candidateSalary <= maxSalFilter)
        );
      return matchesDesignation && matchesCompany && matchesExperience && matchesSalary;
    });
  }
  private getNumericControlValue(controlName: string): number | null {
    const control = this.filterForm.get(controlName);
    if (!control) {
      return null;
    }
    const value = control.value;
    if (value === null || value === undefined || value === '') {
      return null;
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  private toNumber(value: any): number | null {
    if (value === null || value === undefined) {
      return null;
    }
    if (typeof value === 'number') {
      return Number.isFinite(value) ? value : null;
    }
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (!trimmed) {
        return null;
      }
      const parsed = Number(trimmed);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  private getCityName(cityID: number): string {
    if (!cityID) return 'N/A';
    const city = this.masterData.cities?.find((c: any) => c.cityID === cityID);
    return city?.cityName || 'N/A';
  }
  private getDegreeName(degreeID: number): string {
    if (!degreeID) return 'N/A';
    const degree = this.masterData.qualifications?.find((q: any) => q.qualificationID === degreeID);
    return degree?.qualificationName || 'N/A';
  }
  private formatSalary(salary: number): string {
    if (!salary) return 'N/A';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(salary);
  }
  private downloadCSV(data: any[], filename: string): void {
    if (!data || data.length === 0) {
      this.toastService.add({
        severity: 'warn',
        detail: "No data to export",
        summary: 'Export Excel',
        life: 3000
      });
      return;
    }
    const headers = Object.keys(data[ 0 ]);
    const csvContent = [
      headers.join(','),
      ...data.map(row =>
        headers.map(header => {
          const value = row[ header ] || '';
          return `"${String(value).replace(/"/g, '""')}"`;
        }).join(',')
      )
    ].join('\n');
    const blob = new Blob([ csvContent ], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
  isDummyPhoto(photoUrl: string): boolean {
    return photoUrl === this.images.dummy || !photoUrl || photoUrl === 'null' || photoUrl === 'undefined';
  }
  onImageError(appliedListData: any): void {
    appliedListData.imageError = true;
    appliedListData.profilePhoto = this.images.dummy;
  }
  private isValidImagePath(imagePath: string): boolean {
    if (!imagePath || typeof imagePath !== 'string') {
      return false;
    }
    const trimmedPath = imagePath.trim();
    if (trimmedPath === '' ||
      trimmedPath === 'null' ||
      trimmedPath === 'undefined' ||
      trimmedPath === 'null' ||
      trimmedPath === 'undefined') {
      return false;
    }
    if (trimmedPath.includes('//') ||
      trimmedPath.startsWith('http') ||
      trimmedPath.startsWith('data:') ||
      trimmedPath.includes('User-images//') ||
      trimmedPath.includes('\\')) {
      return false;
    }
    return true;
  }
  getInitials(name: string): string {
    if (!name) return '';
    const names = name.split(' ');
    if (names.length >= 2) {
      return (names[ 0 ].charAt(0) + names[ 1 ].charAt(0)).toUpperCase();
    }
    return name.charAt(0).toUpperCase();
  }
  isArabicName(name: string): boolean {
    if (!name) return false;
    const arabicRange = /[\u0600-\u06FF]/;
    return arabicRange.test(name);
  }
  getAvatarColor(data: any): string {
    const colors = [ '#22BD52', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8' ];
    const index = data?.userID ? data.userID % colors.length : 0;
    return colors[ index ];
  }
  getFirstSkills(appliedListData: any): string {
    if (!appliedListData?.skills || appliedListData.skills.length === 0) return '';
    const firstSkills = appliedListData.skills.slice(0, 7);
    return firstSkills.map((skill: any) => skill.skillName).join(', ');
  }
  getExtraSkills(appliedListData: any): string {
    if (!appliedListData?.skills || appliedListData.skills.length <= 7) return '';
    const extraSkills = appliedListData.skills.slice(7);
    return extraSkills.map((skill: any) => skill.skillName).join(', ');
  }
  isSkillsExpanded(appliedListData: any): boolean {
    return this.expandedSkillsCandidates.has(appliedListData.userID);
  }
  toggleSkillsExpand(appliedListData: any): void {
    if (this.expandedSkillsCandidates.has(appliedListData.userID)) {
      this.expandedSkillsCandidates.delete(appliedListData.userID);
    } else {
      this.expandedSkillsCandidates.add(appliedListData.userID);
    }
  }
  toggleIndustryExpand(): void {
    this.showExtraIndustry = !this.showExtraIndustry;
  }
}
