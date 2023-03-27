import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { select, Store } from '@ngrx/store';
import { IAppState } from 'src/app/core/store/core.state';
import { selectMasterData } from 'src/app/core/store/master-data/master-data.selectors';
import { JobPostService } from '../job-post.service';
import { ICreateJobPostRequest, IJobPostFormGroup, IJobPostLocationControls, IJobPostQualificationControls, IJoiningPeriod, IPayscalePeriod, ISkill, IWorkplace } from '../models/job-post.model';
import { take, switchMap } from 'rxjs';
import { CommonService } from 'src/app/shared/services/common.service';
import { IMasterData } from 'src/app/shared/models/master-data.model';
import { joiningPeriod, payScalePeriod, skills, workPlace } from '../enum/job-masters-enum';
import { MessageService } from 'primeng/api';
import { MessageConstants } from 'src/app/shared/constants/shared.constants';

@Component({
  selector: 'hb-post-job',
  templateUrl: './post-job.component.html',
  styleUrls: ['./post-job.component.scss']
})

export class PostJobComponent implements OnInit {
  values2: string[] | undefined;
  jobPostFormGroup!: FormGroup<IJobPostFormGroup>;
  payScalePeriods: IPayscalePeriod[] = [];
  joiningPeriods: IJoiningPeriod[] = [];
  workPlaceTypes: IWorkplace[] = [];
  masterData!: IMasterData;
  locations: IJobPostLocationControls[] = [];
  qualifications: IJobPostQualificationControls[] = [];
  skillOptions: ISkill[] = [];
  reqSkillSelectionList: ISkill[] = [];
  desSkillSelectionList: ISkill[] = [];

  constructor(private jobPostService: JobPostService, private store: Store<IAppState>, private toastService: MessageService) { }

  ngOnInit() {
    this.jobPostFormGroup = this.jobPostService.createJobPostFormGroup();
    this.bindMasterData();
  }

  setStates(index: number): void {
    const countryId = Number(this.locations[index].country.value);
    this.locations[index].stateOptions = (!countryId || countryId === 0) ? [] : this.masterData?.states
      ?.filter(s => s.countryID === countryId)
      .sort((a, b) => a.stateName.localeCompare(b.stateName));
    this.locations[index].cityOptions = [];
  }

  setCities(index: number): void {
    const stateId = Number(this.locations[index].state.value);
    this.locations[index].cityOptions = (!stateId || stateId === 0) ? [] : this.masterData?.cities
      ?.filter(s => s.stateID === stateId)
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName));
  }

  bindMasterData() {
    this.store.pipe(select(selectMasterData), take(1)).subscribe((masterData: any) => {
      this.masterData = masterData;
      this.addLocation();
      this.addQualification();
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

    this.skillOptions = Object.keys(skills).filter(f => Number(f) || f === '0')
      .map((index: any) => {
        return {
          skillName: skills[index],
          skillID: index
        } as ISkill
      });
  }

  addLocation() {
    const loc_ctl: IJobPostLocationControls = {
      country: new FormControl({ value: 0, disabled: false }, { nonNullable: true }),
      city: new FormControl({ value: 0, disabled: false }, { nonNullable: true }),
      state: new FormControl({ value: 0, disabled: false }, { nonNullable: true }),
      countryOptions: [...this.masterData.countries.filter(c => c.isActive)?.sort() ?? []],
      stateOptions: [],
      cityOptions: []
    }
    this.locations.push(loc_ctl ?? null);
  }

  addQualification() {
    const quali_ctrl: IJobPostQualificationControls = {
      qualification: new FormControl({ value: 0, disabled: false }, { nonNullable: true }),
      specialization: new FormControl({ value: 0, disabled: false }, { nonNullable: true }),
      qualificationOptions: this.masterData.qualifications,
      specializationOptions: []
    }
    this.qualifications.push(quali_ctrl);
  }

  setSpecializations(index: number) {
    this.qualifications[index].specializationOptions = this.masterData.specializations.filter(f => f.qualificationID === Number(this.qualifications[index].qualification.value));
  }

  addSkill(skillType: string) {
    var skillID = '';
    var experience = '';

    const isRequiredSkillType = skillType === 'required';

    if (isRequiredSkillType) {
      skillID = this.jobPostFormGroup.controls.requiredSkills.value;
      experience = this.jobPostFormGroup.controls.requiredExperience.value;
    } else {
      skillID = this.jobPostFormGroup.controls.desiredSkills.value;
      experience = this.jobPostFormGroup.controls.desiredExperience.value;
    }

    if (skillID === '' || !experience || experience === '0' || Number(experience) < 0) return;

    const existingData = isRequiredSkillType ? this.reqSkillSelectionList.find(s => s.skillID === skillID)
      : this.desSkillSelectionList.find(f => f.skillID === skillID);

    if (existingData) {
      existingData.experience = Number(experience) ?? 0;
    } else {
      const newSkill = {
        skillID,
        skillName: this.skillOptions.find((f: any) => f.skillID === skillID)?.skillName,
        experience
      } as unknown as ISkill;

      if (isRequiredSkillType) {
        this.reqSkillSelectionList.push(newSkill);
        this.jobPostFormGroup.controls.requiredSkills.setValue('');
        this.jobPostFormGroup.controls.requiredExperience.setValue('0');
      } else {
        this.desSkillSelectionList.push(newSkill);
        this.jobPostFormGroup.controls.desiredSkills.setValue('');
        this.jobPostFormGroup.controls.desiredExperience.setValue('0');
      }
    }
  }

  removeSkill(skill: ISkill, type: string) {
    if (type === 'required') {
      this.reqSkillSelectionList = this.reqSkillSelectionList.filter(f => f.skillID !== skill.skillID);
    } else {
      this.desSkillSelectionList = this.desSkillSelectionList.filter(f => f.skillID !== skill.skillID);
    }
  }
  
  save() {
    //Todo : Validators implementation
    this.jobPostService.createJobPostPayload(this.jobPostFormGroup, this.locations, this.qualifications, this.reqSkillSelectionList, this.desSkillSelectionList)
      .pipe(switchMap((payload: ICreateJobPostRequest) => {
        return this.jobPostService.createJobPost(payload);
      }
      )).subscribe({
        next: (response: { status: any; }) => {
          if (response?.status === MessageConstants.success) {
            this.toastService.add({
              summary: 'Create JobPost',
              severity: 'success',
              detail: 'Jobpost created successfully..'
            });
          } else {
            this.toastService.add({
              summary: 'Create JobPost',
              severity: 'error',
              detail: 'Jobpost creation failed..'
            });
          }
        }
      });
  }
}
