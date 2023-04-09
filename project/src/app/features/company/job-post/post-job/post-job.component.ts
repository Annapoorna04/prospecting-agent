import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { select, Store } from '@ngrx/store';
import { IAppState } from 'src/app/core/store/core.state';
import { selectMasterData } from 'src/app/core/store/master-data/master-data.selectors';
import { JobPostService } from '../job-post.service';
import { ICompanyBenefit, IJobPost, IJobPostFormGroup, IJobPostLocationControls, IJobPostQualificationControls, IJoiningPeriod, IPayscalePeriod, ISkill, IWorkplace } from '../models/job-post.model';
import { take, switchMap, forkJoin, map } from 'rxjs';
import { IMasterData } from 'src/app/shared/models/master-data.model';
import { joiningPeriod, payScalePeriod, skills, workPlace } from '../enum/job-masters-enum';
import { MessageService } from 'primeng/api';
import { MessageConstants } from 'src/app/shared/constants/shared.constants';
import { Router } from '@angular/router';
import { selectCurrentCompany } from 'src/app/core/store/company/company.selectors';
import { ICompany } from 'src/app/core/interfaces/company';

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
  benefits!: ICompanyBenefit[];

  constructor(private jobPostService: JobPostService, private store: Store<IAppState>, private toastService: MessageService, private router: Router) { }

  ngOnInit() {
    this.jobPostFormGroup = this.jobPostService.createJobPostFormGroup();
    this.bindMasterData();
    this.setValidators();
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

  bindMasterData(): void {
    this.store.pipe(select(selectCurrentCompany), take(1), switchMap((companyData: ICompany | null) => {
      return forkJoin({
        masterData: this.store.pipe(select(selectMasterData), take(1)),
        companyBenefits: this.jobPostService.getCompanyBenefits()
      }).pipe(map(response => {
        this.masterData = response.masterData;
        this.benefits = response.companyBenefits.filter(f => f.companyID === companyData?.companyID ?? 0);
        this.addLocation();
        this.addQualification();
        this.jobPostFormGroup.controls.aboutCompany.setValue(companyData?.aboutCompany ?? '');
      }));
    })).subscribe();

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

  addLocation(): void {
    const loc_ctl: IJobPostLocationControls = {
      country: new FormControl({ value: null, disabled: false }, { nonNullable: true }),
      city: new FormControl({ value: null, disabled: false }, { nonNullable: true }),
      state: new FormControl({ value: null, disabled: false }, { nonNullable: true }),
      countryOptions: [...this.masterData.countries.filter(c => c.isActive)?.sort() ?? []],
      stateOptions: [],
      cityOptions: []
    }
    loc_ctl.country.setValidators([Validators.required]);
    loc_ctl.city.setValidators([Validators.required]);
    loc_ctl.state.setValidators([Validators.required]);
    this.locations.push(loc_ctl ?? null);
  }

  addQualification(): void {
    const quali_ctrl: IJobPostQualificationControls = {
      qualification: new FormControl({ value: null, disabled: false }, { nonNullable: true }),
      specialization: new FormControl({ value: null, disabled: false }, { nonNullable: true }),
      qualificationOptions: this.masterData.qualifications,
      specializationOptions: []
    }
    quali_ctrl.qualification.setValidators([Validators.required]);
    quali_ctrl.specialization.setValidators([Validators.required]);
    this.qualifications.push(quali_ctrl);
  }

  setSpecializations(index: number): void {
    this.qualifications[index].specializationOptions = this.masterData.specializations.filter(f => f.qualificationID === Number(this.qualifications[index].qualification.value));
  }

  addSkill(skillType: string): void {
    var skillID = 0;
    var experience = 0;

    const isRequiredSkillType = skillType === 'required';

    if (isRequiredSkillType) {
      skillID = this.jobPostFormGroup.controls.requiredSkills.value;
      experience = Number(this.jobPostFormGroup.controls.requiredExperience.value);
    } else {
      skillID = this.jobPostFormGroup.controls.desiredSkills.value;
      experience = this.jobPostFormGroup.controls.desiredExperience.value;
    }

    if (skillID === 0 || !experience || experience === 0 || Number(experience) < 0) return;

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
        this.jobPostFormGroup.controls.requiredSkills.setValue(0);
        this.jobPostFormGroup.controls.requiredExperience.setValue(0);

      } else {
        this.desSkillSelectionList.push(newSkill);
        this.jobPostFormGroup.controls.desiredSkills.setValue(0);
        this.jobPostFormGroup.controls.desiredExperience.setValue(0);
      }
    }
  }

  removeSkill(skill: ISkill, type: string): void {
    if (type === 'required') {
      this.reqSkillSelectionList = this.reqSkillSelectionList.filter(f => f.skillID !== skill.skillID);
    } else {
      this.desSkillSelectionList = this.desSkillSelectionList.filter(f => f.skillID !== skill.skillID);
    }
  }

  setValidators(): void {
    const dynamicControls = ['requiredSkills', 'requiredExperience', 'desiredSkills', 'desiredExperience'];

    Object.keys(this.jobPostFormGroup.controls).forEach(key => {
      if (!dynamicControls.some(controlname => controlname === key)) {
        const value = this.jobPostFormGroup.controls[key as keyof IJobPostFormGroup].value;
        const num_validators = [Validators.required];
        this.jobPostFormGroup.controls[key as keyof IJobPostFormGroup].setValidators(value === 0 ? num_validators : [Validators.required]);
      }
    });
  }

  isValidFormData(): boolean {
    var isValid = true;
    this.jobPostFormGroup.markAllAsTouched();
    this.locations.forEach(locationControl => {
      locationControl.country.markAsTouched();
      locationControl.state.markAsTouched();
      locationControl.city.markAsTouched();
    });

    this.qualifications.forEach(qualificationControl => {
      qualificationControl.qualification.markAsTouched();
      qualificationControl.specialization.markAsTouched();
    });

    if (!this.jobPostFormGroup.valid) return false;

    if (!this.reqSkillSelectionList.length || !this.desSkillSelectionList.length) {
      return false;
    }

    return isValid;
  }

  save(): void {
    if (this.isValidFormData()) {
      this.jobPostService.createJobPostPayload(this.jobPostFormGroup, this.locations, this.qualifications, this.reqSkillSelectionList, this.desSkillSelectionList)
        .pipe(switchMap((payload: IJobPost) => {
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
              this.router.navigate(['/company/jobs']);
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
}
