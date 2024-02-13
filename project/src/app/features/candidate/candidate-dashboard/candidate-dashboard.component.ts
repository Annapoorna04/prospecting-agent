import { Component, OnInit } from '@angular/core';
import { CandidateService } from '../candidate.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { JobSearcher, SearchJobResponse } from '../candidate';
import { ICity } from '../../../shared/models/master-data.model';
// import { IMasterData } from '../../../shared/models/master-data.model';
// import { IMasterDataState, getDefaultMasterData } from '../../../core/store/master-data/master-data.state';

@Component({
  selector: 'hb-candidate-dashboard',
  templateUrl: './candidate-dashboard.component.html',
  styleUrl: './candidate-dashboard.component.scss'
})
export class CandidateDashboardComponent implements OnInit {
  userCountryID: any;
  jobs: any;
  userState!: number;
  cities!: ICity[];
  displayMinSalary: any;
  displayMaxSalary: any;
  displayMinExperience: any;
  displayMaxExperience: any;
  jobSearcherPayload: JobSearcher = {
    jobTitle: "java",
    cityID: [],
    countryID: 101,
    minSalary: 0,
    maxSalary: null,
    maxExp: null,
    minExp: 1,
    modeOfWork: [],
    jobTypeID: [],
    pageOffSet: 1,
    sortByNew: true,
    userID: 411
  };
  selectedStatus: any;
  salaryRange: [number, number] = [0, 100];
  experienceRange: [number, number] = [0, 100];
  selectedCity: Array<number> = [1];
  selectedJob = 'Java';
  searchJobResponse!: SearchJobResponse;
  // masterData: IMasterData | IMasterDataState | null=null;
  constructor(private candidateService: CandidateService, private loaderService: LoadingSpinnerService) {
  }

  ngOnInit(): void {
    this.userCountryID = this.candidateService.getCountryID();
    this.jobs = this.candidateService.getSkills();
    this.userState = this.candidateService.getUserState();
    this.cities = this.candidateService.getCities();
    this.cities = this.cities
      .filter(s => s.stateID === this.userState)
      .sort((a, b) => a.cityName.localeCompare(b.cityName));
    console.log('cities', this.cities)
    this.configureSalaryRange();
    this.configureExperienceRange();
    this.onSearch();

    console.log('this.userCountryID', this.userCountryID)
    console.log('skills', this.jobs)


    // this.masterData = getDefaultMasterData();
    // console.log('masterData',this.masterData)

  }
  configureSalaryRange() {
    const maxSalary = 1000000;
    this.displayMinSalary = this.salaryRange[0] / 100 * maxSalary;
    this.displayMaxSalary = this.salaryRange[1] / 100 * maxSalary;
    if (this.salaryRange[1] === 100) {
      this.jobSearcherPayload.maxSalary = null;
    } else {
      this.jobSearcherPayload.maxSalary = this.displayMaxSalary[1];
    }
    this.jobSearcherPayload.minSalary = this.displayMinSalary;
    console.log('this.salaryRange', this.salaryRange);
  }
  configureExperienceRange() {
    const maxExperience = 15;
    this.displayMinExperience = this.experienceRange[0] / 100 * maxExperience;
    this.displayMaxExperience = this.experienceRange[1] / 100 * maxExperience;
    if (this.experienceRange[1] === 100) {
      this.jobSearcherPayload.maxExp = null;
    } else {
      this.jobSearcherPayload.maxExp = this.displayMaxExperience[1];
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

  onSearch() {
    this.loaderService.showLoading()
    this.jobSearcherPayload = {
      ...this.jobSearcherPayload,
      jobTitle: String(this.selectedJob),
      cityID: this.convertToArr(this.selectedCity),
      countryID: this.userCountryID,
      userID: this.candidateService.getUserID()
    };
    console.log('final payload', this.jobSearcherPayload);
    this.candidateService.searchJobs(this.jobSearcherPayload).subscribe({
      next: (res: SearchJobResponse) => {
        this.searchJobResponse = res;
        this.loaderService.hideLoading();
        console.log('the response', this.searchJobResponse);
      },
      error: (err) => {
        this.loaderService.hideLoading()
      }
    });
  }
}