import { Component, ElementRef, Inject, PLATFORM_ID, ViewChild } from '@angular/core';
import { CandidateService } from '../candidate.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { JobSearcher, SearchJobResponse } from '../candidate';
import { ICity, ICountry } from '../../../shared/models/master-data.model';
import { MessageService } from 'primeng/api';
import { ActivatedRoute, NavigationStart, Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { Store } from '@ngrx/store';
import { IAppState } from '../../../core/store/core.state';
import { loadMasterDataAction } from '../../../core/store/master-data/master-data.actions';
import { CommonService } from '../../../shared/services/common.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'hb-candidate-jobs',
  templateUrl: './candidate-jobs.component.html',
  styleUrl: './candidate-jobs.component.scss'
})
export class CandidateJobsComponent {
  cities!: ICity[];
  jobs: any;
  countries!: ICountry[];
  displayMinSalary: any;
  displayMaxSalary: any;
  displayMinExperience: any;
  displayMaxExperience: any;
  jobSearcherPayload!: JobSearcher;
  salaryRange!: [number, number];
  clonedSalaryRange!: [number, number];
  experienceRange!: [number, number];
  selectedCity!: Array<number>;
  selectedCountry!: number;
  selectedJob!: string | null;
  searchJobResponse!: SearchJobResponse;
  pageOffSet!: number;
  isSortByNew!: boolean;
  toggleNewest = {
    items: [
      {
        label: "Newest",
        command: () => {
          this.sortJobs('Newest');
        }
      },
      {
        label: "Oldest",
        command: () => {
          this.sortJobs('Oldest');
        }
      },
    ],
    default: "Newest"
  }
  loggedInCandidate: any
  currentUrl: any
  clientPage = false
  companyPage: any = false
  params: any
  searchValue: any = ''
  suggestions: any[] = []
  public routerSubscription: Subscription | undefined;
  constructor(private toastService: MessageService,
    private candidateService: CandidateService,
    private loaderService: LoadingSpinnerService,
    private element: ElementRef,
    private commonService: CommonService,
    private store: Store<IAppState>,
    private router: Router,
    private loadingService: LoadingSpinnerService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private Route: ActivatedRoute) {
    this.Route.params.subscribe((e: any) => {
      this.params = e
    })
  }
  ngOnInit(): void {

    if (isPlatformBrowser(this.platformId)) {
      let data: any = localStorage.getItem('hiperbrains-state');
      if (data) {
        data = JSON.parse(data)
      }
      if (!data?.core?.masterData) {
        this.loadingService.showLoading()
        this.commonService.getMasterData().subscribe(masterData => {
          this.loadingService.hideLoading()
          this.store.dispatch(loadMasterDataAction({ masterData }));
        })
      }
    }

    this.currentUrl = this.router.url
    this.clientPage = this.router.url.startsWith('/jobseeker') ? false : this.router.url.startsWith('/jobs') ? true : false
    this.companyPage = this.router.url.startsWith('/jobs/career') ? true : false
    this.pageOffSet = 1;
    this.isSortByNew = false;
    this.selectedCity = [];
    this.selectedJob = null;
    this.salaryRange = [0, 100];
    this.clonedSalaryRange = this.salaryRange,
    this.experienceRange = [0, 100];
    this.countries = this.candidateService.getCountries();

    this.jobSearcherPayload = {
      jobTitle: null,
      cityID: [],
      countryID: this.selectedCountry,
      minSalary: 0,
      maxSalary: null,
      maxExp: null,
      minExp: 1,
      modeOfWork: [],
      jobTypeID: [],
      pageOffSet: 1,
      sortByNew: this.isSortByNew,
      companyCode: this.companyPage ? this.params?.companyId : null,
      userID: this.clientPage ? null : this.candidateService.getUserID(),
      searchParam: ''
    };

    this.jobs = this.candidateService.getSkills();

    this.cities = this.candidateService.getCities();

    this.configureExperienceRange();
    if (isPlatformBrowser(this.platformId)) {
      const filterForm = localStorage.getItem("candidate-jobs-filter");
      const salaryRange = localStorage.getItem("candidate-jobs-salaryRange-filter");
      if(filterForm){
        this.jobSearcherPayload = JSON.parse(filterForm);
        this.displayMaxExperience = this.jobSearcherPayload.maxExp;
        this.displayMinExperience = this.jobSearcherPayload.minExp;
        this.searchValue = this.jobSearcherPayload.searchParam;
        this.selectedCountry = this.jobSearcherPayload.countryID;
      }
      if(salaryRange){
        this.salaryRange = JSON.parse(salaryRange);
      }
    }
    this.onSearch(false);

    this.routerSubscription = this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
      this.handleNavigation(event.url);
      }
    });
  }
  increaseAppliedJobCount(count: number) {
    this.searchJobResponse.data.totalApplied = count;
  }
  increaseSavedJobCount(count: number) {
    this.searchJobResponse.data.totalSaved = count;
  }
  configureSalaryRange() {
    // if(this.salaryRange[0] > this.salaryRange[1]){
    //   this.salaryRange[0] = this.salaryRange[1]-1
    // }
    // this.salaryRange = this.clonedSalaryRange 
    const maxSalary = this.searchJobResponse.data.maxSalary;
    this.displayMinSalary = Math.ceil(this.salaryRange[0] / 100 * maxSalary);
    if(this.salaryRange[1] == this.searchJobResponse.data.maxSalary){
      this.displayMaxSalary = Math.ceil(maxSalary)
    } else {
      this.displayMaxSalary = Math.ceil(this.salaryRange[1] / 100 * maxSalary);
    }
    // if (this.salaryRange[1] === 100) {
    //   this.jobSearcherPayload.maxSalary = null;
    // } else {
      // }
    this.jobSearcherPayload.maxSalary = this.displayMaxSalary;
    this.jobSearcherPayload.minSalary = this.displayMinSalary;
    console.log(this.salaryRange)
  }
  configureExperienceRange() {
    const maxExperience = 15;
    this.displayMinExperience = Math.round(this.experienceRange[0] / 100 * maxExperience);
    this.displayMaxExperience = Math.round(this.experienceRange[1] / 100 * maxExperience);
    if (this.experienceRange[1] === 100) {
      this.jobSearcherPayload.maxExp = null;
    } else {
      this.jobSearcherPayload.maxExp = this.displayMaxExperience;
    }
    this.jobSearcherPayload.minExp = this.displayMinExperience;
  }
  workPlaceChanged(value: any, ev: any) {
    const isChecked = ev.target.checked;
    if (!isChecked) {
      const index = this.jobSearcherPayload.modeOfWork.indexOf(value);
      if (index !== -1) {
        this.jobSearcherPayload.modeOfWork.splice(index, 1);
      }
    } else {
      this.jobSearcherPayload.modeOfWork.push(value);
    }
  }

  jobTypeChanged(value: any, ev: any) {
    const isChecked = ev.target.checked;
    if (!isChecked) {
      const index = this.jobSearcherPayload.jobTypeID.indexOf(value);
      if (index !== -1) {
        this.jobSearcherPayload.jobTypeID.splice(index, 1);
      }
    } else {
      this.jobSearcherPayload.jobTypeID.push(value);
    }
  }
  convertToArr(value: any): Array<string> {
    if (Array.isArray(value)) {
      return value;
    } else {
      value = [value];
    }
    return value
  }

  onSearch(isManual: boolean) {
    this.loaderService.showLoading()
    this.jobSearcherPayload = {
      ...this.jobSearcherPayload,
      jobTitle: this.selectedJob,
      cityID: this.selectedCity ? this.convertToArr(this.selectedCity) : [],
      countryID: this.selectedCountry,
      pageOffSet: this.pageOffSet,
      sortByNew: this.isSortByNew,
      searchParam: this.searchValue ? this.searchValue : ''
    };
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem("candidate-jobs-filter",JSON.stringify(this.jobSearcherPayload));
      localStorage.setItem("candidate-jobs-salaryRange-filter",JSON.stringify(this.salaryRange));
    }
    this.clonedSalaryRange = JSON.parse(JSON.stringify(this.salaryRange));
    if (this.clientPage) {
      this.candidateService.searchJobsClient(this.jobSearcherPayload).subscribe({
        next: (res: SearchJobResponse) => {
          this.searchJobResponse = res;
          // this.salaryRange = [0 , this.searchJobResponse.data.maxSalary]
          this.salaryRange = this.clonedSalaryRange;
          this.configureSalaryRange();
          this.loaderService.hideLoading();
        },
        error: (err) => {
          this.onerror(err);
        }
      });
    } else {
      this.candidateService.searchjobswithparam(this.jobSearcherPayload).subscribe({
        next: (res: SearchJobResponse) => {
          this.searchJobResponse = res;
          // this.salaryRange = [0 , this.searchJobResponse.data.maxSalary]
          this.salaryRange = this.clonedSalaryRange;
          this.configureSalaryRange();
          this.loaderService.hideLoading();
        },
        error: (err) => {
          this.onerror(err);
        }
      });
    }


  }
  onerror(err: any): void {
    if(isPlatformBrowser(this.platformId)){
    this.loaderService.hideLoading();
    let errorSummary = 'Error Occurred';
    let errorDetail = 'An unexpected error occurred. Please try again later.';
    if (err?.error?.message) {
      errorSummary = 'Error';
      errorDetail = err.error.message;
    }
    this.toastService.add({
      severity: 'error',
      summary: errorSummary,
      detail: errorDetail,
      life: 2500
    });
  }
  }
  validateParams(): string {
    if (!this.selectedCountry) {
      this.toastService.add({
        severity: 'error',
        summary: 'Select Country',
        detail: 'Please choose one country',
        life: 2500
      });
      return 'invalid';
    }
    return 'valid';
  }

  filterAppliedJobs() {
    this.loaderService.showLoading();
    this.router.navigateByUrl('/jobseeker/applied-jobs');
  }
  filterSavedJobs() {
    this.loaderService.showLoading();
    this.router.navigateByUrl('/jobseeker/saved-jobs');
  }
  sortJobs(option: string) {
    if (option !== this.toggleNewest.default) {
      this.toggleNewest.default = option;
      this.isSortByNew = option === 'Oldest';
      this.onSearch(true);
    }
  }

  clearFilter() {
    const checkboxes = this.element.nativeElement.querySelectorAll('input[type="checkbox"]');
    checkboxes.forEach((checkbox: HTMLInputElement) => {
      checkbox.checked = false;
    });
    this.searchValue = ''
    this.jobSearcherPayload.modeOfWork = [];
    this.jobSearcherPayload.jobTypeID = [];
    this.selectedCountry = this.clientPage ? null : this.candidateService.getCountryID();
    this.salaryRange = [0, 100];
    localStorage.removeItem('candidate-jobs-filter');
    localStorage.removeItem('candidate-jobs-salaryRange-filter');
    this.ngOnInit();
    this.toastService.add({
      severity: 'success',
      summary: 'Clear Filter',
      detail: 'Filters are cleared.',
      life: 2000
    });
    this.toggleNewest.default = 'Newest';
  }

  newPage(pageNumber: number) {
    this.pageOffSet = pageNumber;
    this.onSearch(true);
  }

  search(event: any){
    this.candidateService.jobsuggestions(event.query).subscribe({
      next: (res: any) => {
        this.suggestions = res.data;
      }, error: (err: Error) => {

      }
    })
  }

  getCheckedStatus(checkboxId: string) {
    this.jobSearcherPayload.modeOfWork = this.jobSearcherPayload.modeOfWork.map(item => item.toString());
    this.jobSearcherPayload.jobTypeID = this.jobSearcherPayload.jobTypeID.map(item => item.toString());
    switch (checkboxId) {
      case 'defaultCheck1':
        if (this.jobSearcherPayload.modeOfWork.includes('1')) {
          return true;
        }
        break;
      case 'defaultCheck2':
        if (this.jobSearcherPayload.modeOfWork.includes('2')) {
          return true;
        }
        break;
      case 'defaultCheck3':
        if (this.jobSearcherPayload.modeOfWork.includes('3')) {
          return true;
        }
        break;
      case 'defaultCheck4':
        if (this.jobSearcherPayload.modeOfWork.includes('4')) {
          return true;
        }
        break;
      case 'defaultCheck5':
        if (this.jobSearcherPayload.jobTypeID.includes('1')) {
          return true;
        }
        break;
      case 'defaultCheck6':
        if (this.jobSearcherPayload.jobTypeID.includes('2')) {
          return true;
        }
        break;
      case 'defaultCheck7':
        if (this.jobSearcherPayload.jobTypeID.includes('3')) {
          return true;
        }
        break;
      case 'defaultCheck8':
        if (this.jobSearcherPayload.jobTypeID.includes('4')) {
          return true;
        }
        break;
      case 'defaultCheck9':
        if (this.jobSearcherPayload.jobTypeID.includes('5')) {
          return true;
        }
        break;
      default:
        return false;
        break;
    }
    return false;
  }

  handleNavigation(targetUrl: string): void {
    const allowedRoutes = [
      '/jobseeker/candidate-jobs',
      '/jobseeker/view-job-details',
      '/jobseeker/applied-jobs',
      '/jobseeker/saved-jobs',
    ];

    const isAllowed = allowedRoutes.some((route) =>
      targetUrl.startsWith(route)
    );

    if (!isAllowed) {
      localStorage.removeItem('candidate-jobs-filter');
      localStorage.removeItem('candidate-jobs-salaryRange-filter');
    }
}

  ngOnDestroy(): void {
    if(isPlatformBrowser(this.platformId)){
      localStorage.removeItem('candidate-jobs-filter');
      localStorage.removeItem('candidate-jobs-salaryRange-filter');
    }
  }

}

