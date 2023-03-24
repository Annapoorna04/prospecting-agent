import { Component, OnInit } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { select, Store } from '@ngrx/store';
import { IAppState } from 'src/app/core/store/core.state';
import { selectMasterData } from 'src/app/core/store/master-data/master-data.selectors';
import { JobPostService } from '../job-post.service';
import { IJobPostFormGroup, IJoiningPeriod, IPayscalePeriod, IWorkplace } from '../models/job-post.model';
import { take } from 'rxjs';
import { CommonService } from 'src/app/shared/services/common.service';
import { loadMasterDataAction } from 'src/app/core/store/master-data/master-data.actions';
import { ICity, ICountry, IJobType, IMasterData, IState } from 'src/app/shared/models/master-data.model';
import { joiningPeriod, payScalePeriod, workPlace } from '../enum/job-masters-enum';

@Component({
  selector: 'hb-post-job',
  templateUrl: './post-job.component.html',
  styleUrls: ['./post-job.component.scss']
})

export class PostJobComponent implements OnInit {
  values2: string[] | undefined;
  jobPostFormGroup!: FormGroup<IJobPostFormGroup>;
  countries: ICountry[] = [];
  states: IState[] = [];
  cities: ICity[] = [];
  payScalePeriods: IPayscalePeriod[] = [];
  joiningPeriods: IJoiningPeriod[] = [];
  workPlaceTypes: IWorkplace[] = [];
  masterData!: IMasterData;

  constructor(private jobPostService: JobPostService, private store: Store<IAppState>, private commonService: CommonService,) { }

  ngOnInit() {
    this.jobPostFormGroup = this.jobPostService.createJobPostFormGroup();
    this.bindMasterData();
  }

  setStates(): void {
    const countryId = Number(this.jobPostFormGroup.controls.countries.value);
    this.states = (!countryId || countryId === 0) ? [] : this.masterData?.states
      ?.filter(s => s.countryID === countryId)
      .sort((a, b) => a.stateName.localeCompare(b.stateName));
    this.cities = [];
  }

  setCities(): void {
    const stateId = Number(this.jobPostFormGroup.controls.states.value);
    this.cities = (!stateId || stateId === 0) ? [] : this.masterData?.cities
      ?.filter(s => s.stateID === stateId)
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName));
  }

  bindMasterData() {
    this.store.pipe(select(selectMasterData), take(1)).subscribe((masterData: any) => {
      this.masterData = masterData;
      this.countries = this.masterData?.countries?.filter(c => c.isActive)?.sort() ?? [];
    });

    this.payScalePeriods = Object.values(payScalePeriod).filter(f => Number(f) || f === '0')
      .map((index: any) => {
        return {
          payscaleType: payScalePeriod[index],
          payscaleCode: index
        } as IPayscalePeriod;
      });
    this.joiningPeriods = Object.values(joiningPeriod).filter(f => Number(f) || f === '0')
      .map((index: any) => {
        return {
          joiningType: joiningPeriod[index],
          joiningCode: index
        } as IJoiningPeriod;
      });

    this.workPlaceTypes = Object.values(workPlace).filter(f => Number(f) || f === '0')
      .map((index: any) => {
        return {
          workplaceType: workPlace[index],
          workplaceCode: index
        } as IWorkplace;
      });
  }
}
