import { Component, ElementRef, OnInit } from '@angular/core';
import { CandidateService } from '../candidate.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { JobSearcher, SearchJobResponse } from '../candidate';
import { ICity, ICountry } from '../../../shared/models/master-data.model';
import { MessageService } from 'primeng/api';
import { ActivatedRoute, Router } from '@angular/router';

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
  constructor(private toastService: MessageService,
    private candidateService: CandidateService,
    private loaderService: LoadingSpinnerService,
    private router: Router,
    private element: ElementRef,
    private Route: ActivatedRoute) {
  }
  ngOnInit(): void {

    this.currentUrl = this.router.url
    this.clientPage = this.router.url == '/jobs' ? true : false
    this.pageOffSet = 1;
    this.isSortByNew = true;
    this.selectedCity = [];
    this.selectedJob = null;
    this.salaryRange = [0, 100];
    this.experienceRange = [0, 100];
    this.countries = this.candidateService.getCountries();

    this.selectedCountry = this.clientPage ? null : this.candidateService.getCountryID();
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
      userID: this.clientPage ? null : this.candidateService.getUserID()
    };
    this.jobs = this.candidateService.getSkills();

    this.cities = this.candidateService.getCities();

    this.configureSalaryRange();
    this.configureExperienceRange();
    this.onSearch(false);
  }
  increaseAppliedJobCount(count: number) {
    this.searchJobResponse.data.totalApplied = count;
  }
  increaseSavedJobCount(count: number) {
    this.searchJobResponse.data.totalSaved = count;
  }
  configureSalaryRange() {
    const maxSalary = 1000000;
    this.displayMinSalary = this.salaryRange[0] / 100 * maxSalary;
    this.displayMaxSalary = this.salaryRange[1] / 100 * maxSalary;
    if (this.salaryRange[1] === 100) {
      this.jobSearcherPayload.maxSalary = null;
    } else {
      this.jobSearcherPayload.maxSalary = this.displayMaxSalary;
    }
    this.jobSearcherPayload.minSalary = this.displayMinSalary;
    //console.log('this.salaryRange', this.salaryRange);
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
    //console.log('this.experienceRange', this.experienceRange);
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
    //console.log('workPlaces', this.jobSearcherPayload.modeOfWork);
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
    //console.log('this.jobSearcherPayload.jobTypeID', this.jobSearcherPayload.jobTypeID)
  }
  convertToArr(value: any): Array<string> {
    if (Array.isArray(value)) {
      value = value;
    } else {
      value = [value];
    }
    return value
  }

  onSearch(isManual: boolean) {
    //console.log(this.jobSearcherPayload)
    if (isManual) {
      if (this.validateParams() === 'invalid') {
        return;
      }
    }
    this.loaderService.showLoading()
    this.jobSearcherPayload = {
      ...this.jobSearcherPayload,
      jobTitle: this.selectedJob,
      cityID: this.selectedCity ? this.convertToArr(this.selectedCity) : [],
      countryID: this.selectedCountry,
      pageOffSet: this.pageOffSet,
      sortByNew: this.isSortByNew,
    };
    //console.log('final payload', this.jobSearcherPayload);
    if (this.clientPage) {
      this.candidateService.searchJobsClient(this.jobSearcherPayload).subscribe({
        next: (res: SearchJobResponse) => {
          this.searchJobResponse = res;
          this.loaderService.hideLoading();
          //console.log('the response', this.searchJobResponse);
        },
        error: (err) => {
          this.onerror(err);
        }
      });
    } else {
      this.candidateService.searchJobs(this.jobSearcherPayload).subscribe({
        next: (res: SearchJobResponse) => {
          this.searchJobResponse = res;
          this.loaderService.hideLoading();
          //console.log('the response', this.searchJobResponse);
        },
        error: (err) => {
          this.onerror(err);
        }
      });
    }


  }
  onerror(err: any): void {
    this.loaderService.hideLoading();
    //console.log('on error', err)
    let errorSummary = 'Error Occurred';
    let errorDetail = 'An unexpected error occurred. Please try again later.';
    if (err && err.error && err.error.message) {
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
  validateParams(): string {
    //console.log('countryID', this.selectedCountry)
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
      this.isSortByNew = option === 'Newest';
      this.onSearch(true);
    }
  }

  clearFilter() {
    const checkboxes = this.element.nativeElement.querySelectorAll('input[type="checkbox"]');
    checkboxes.forEach((checkbox: HTMLInputElement) => {
      checkbox.checked = false;
    });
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
}

