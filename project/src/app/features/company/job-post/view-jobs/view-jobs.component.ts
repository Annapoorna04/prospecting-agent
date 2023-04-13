import { Component, OnInit } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { IAppState } from 'src/app/core/store/core.state';
import { ActivatedRoute } from '@angular/router';
import { JobPostService } from '../job-post.service';
import { IJobPost } from '../models/job-post.model';
import { forkJoin, map, take, switchMap } from 'rxjs';
import { selectMasterData } from 'src/app/core/store/master-data/master-data.selectors';
@Component({
  selector: 'hb-view-jobs',
  templateUrl: './view-jobs.component.html',
  styleUrls: ['./view-jobs.component.scss']
})
export class ViewJobsComponent implements OnInit {
  display: boolean = false;
  mainModal: boolean = false;
  jobPostData!: IJobPost;
  masterMapData: any = {};

  constructor(private store: Store<IAppState>, private activatedRoute: ActivatedRoute, private jobPostService: JobPostService) { }

  ngOnInit() {
    this.activatedRoute.params.pipe(switchMap(params => {
      const jobPostId = params['jobpost_id'];
      return forkJoin(
        {
          'jobPosts': this.jobPostService.getJobPostByJobPostId(jobPostId),
          'masterData': this.store.pipe(select(selectMasterData), take(1)),
          'companyBenefits': this.jobPostService.getCompanyBenefits()
        }).pipe(map(data => {
          this.jobPostData = data.jobPosts;
          this.bindMasterDataToMap(data.masterData.countries, 'countries', 'countryID', 'countryName');
          this.bindMasterDataToMap(data.masterData.cities, 'cities', 'cityID', 'cityName');
          this.bindMasterDataToMap(data.masterData.states, 'states', 'stateID', 'stateName');
          this.bindMasterDataToMap(data.masterData.industries, 'industries', 'industryID', 'industryName');
          this.bindMasterDataToMap(data.masterData.jobTypes, 'jobTypes', 'jobTypeID', 'jobTypeName');
          this.bindMasterDataToMap(data.masterData.qualifications, 'qualifications', 'qualificationID', 'qualificationName');
          this.bindMasterDataToMap(data.masterData.specializations, 'specializations', 'specializationID', 'specializationName');
          const payscale = this.jobPostService.getPayScalePeriodMasterData();
          this.bindMasterDataToMap(payscale, 'payScaleperiods', 'payscaleCode', 'payscaleType');
          const joiningPeriod = this.jobPostService.getJoiningPeriodMasterData();
          this.bindMasterDataToMap(joiningPeriod, 'joiningPeriods', 'joiningCode', 'joiningType');
          const skills = this.jobPostService.getSkillOptionsMasterData();
          this.bindMasterDataToMap(skills, 'skills', 'skillID', 'skillName');
          this.bindMasterDataToMap(data.companyBenefits, 'benefits', 'benefitID', 'benefitName');
        }));
    })).subscribe();
  }

  bindMasterDataToMap(mData: any[], type: string, keyProp: string, valueProp: string) {
    this.masterMapData[type] = mData.reduce((map: { [x: string]: any; }, obj: any) => {
      map[obj[keyProp]] = obj[valueProp];
      return map;
    }, {});
  }


  showmainModal() {
    this.mainModal = true;
  }
  showDialog() {
    this.display = true;
  }
}
