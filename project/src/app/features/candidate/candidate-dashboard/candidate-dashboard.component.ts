import { Component, OnInit } from '@angular/core';
import { CandidateService } from '../candidate.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { JobSearcher, SearchJobResponse } from '../candidate';
import { ICity, ICountry } from '../../../shared/models/master-data.model';
import { IMasterData } from '../../../shared/models/master-data.model';
import { IMasterDataState } from '../../../core/store/master-data/master-data.state';
import { MessageService } from 'primeng/api';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';

@Component({
  selector: 'hb-candidate-dashboard',
  templateUrl: './candidate-dashboard.component.html',
  styleUrl: './candidate-dashboard.component.scss'
})
export class CandidateDashboardComponent implements OnInit {
  jobs: any;
  // userState!: number;
  cities!: ICity[];
  countries!: ICountry[];
  displayMinSalary: any;
  displayMaxSalary: any;
  displayMinExperience: any;
  displayMaxExperience: any;
  jobSearcherPayload!: JobSearcher
  selectedStatus: any;
  salaryRange: [number, number] = [0, 100];
  experienceRange: [number, number] = [0, 100];
  selectedCity: Array<number> = [];
  selectedCountry!: number;
  selectedJob: string | null = null;
  searchJobResponse!: SearchJobResponse;
  masterData: IMasterData | IMasterDataState | null = null;
  pageOffset: number = 1;
  constructor(private toastService: MessageService,
    private candidateService: CandidateService,
    private loaderService: LoadingSpinnerService,
    private router:Router) {
  }
  ngOnInit(): void {
    this.candidateService.initializeVariables();
    this.selectedCountry = this.candidateService.getCountryID();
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
      sortByNew: true,
      userID: this.candidateService.getUserID()
    };
    this.countries = this.candidateService.getCountries();
    this.jobs = this.candidateService.getSkills();
    // this.userState = this.candidateService.getUserState();
    this.cities = this.candidateService.getCities();
    // this.cities = this.cities
    //.filter(s => s.stateID === this.userState)
    //.sort((a, b) => a.cityName.localeCompare(b.cityName));
    console.log('cities', this.cities)
    this.configureSalaryRange();
    this.configureExperienceRange();
    this.onSearch(false);
    console.log('skills', this.jobs)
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
    console.log('this.salaryRange', this.salaryRange);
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
    console.log('this.experienceRange', this.experienceRange);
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
    console.log('workPlaces', this.jobSearcherPayload.modeOfWork);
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
    console.log('this.jobSearcherPayload.jobTypeID', this.jobSearcherPayload.jobTypeID)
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
    console.log(this.jobSearcherPayload)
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
    };
    console.log('final payload', this.jobSearcherPayload);
    this.candidateService.searchJobs(this.jobSearcherPayload).subscribe({
      next: (res: SearchJobResponse) => {
        this.searchJobResponse = res;
        this.loaderService.hideLoading();
        console.log('the response', this.searchJobResponse);
      },
      error: (err) => {
        this.onerror(err);
      }
    });

  }
  onerror(err:any):void {
    this.loaderService.hideLoading();
        console.log('on error', err)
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
    console.log('countryID', this.selectedCountry)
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
    this.candidateService.getAppliedJobs(this.candidateService.getUserID(),1).subscribe({
      next: (res: SearchJobResponse) => {
        this.searchJobResponse = res;
        this.router.navigateByUrl('/jobseeker/applied-jobs');
        this.loaderService.hideLoading();    
      },
      error:(err)=>{
        this.onerror(err);
      }
    })
  }
  filterSavedJobs() {
    this.loaderService.showLoading();
    this.candidateService.getSavedJobs(this.candidateService.getUserID(),1).subscribe({
      next: (res: SearchJobResponse) => {
        this.searchJobResponse = res;
        this.router.navigateByUrl('/jobseeker/saved-jobs');
        this.loaderService.hideLoading();    
      },
      error:(err)=>{
        this.onerror(err);
      }
    })
  }
}