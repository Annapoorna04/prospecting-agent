import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { select, Store } from '@ngrx/store';
import { IAppState } from 'src/app/core/store/core.state';
import { selectMasterData } from 'src/app/core/store/master-data/master-data.selectors';
import { JobPostService } from '../job-post.service';
import { ICompanyBenefit, ICreateJobPostParams, IJobPost, IJobPostFormGroup, IJobPostLocationControls, IJobPostQualificationControls, IJoiningPeriod, IPayscalePeriod, ISkill, IWorkplace } from '../models/job-post.model';
import { take, switchMap, forkJoin, map, delay } from 'rxjs';
import { IMasterData } from 'src/app/shared/models/master-data.model';
import { MessageService } from 'primeng/api';
import { Router } from '@angular/router';
import { selectCurrentCompany } from 'src/app/core/store/company/company.selectors';
import { ICompany } from 'src/app/core/interfaces/company';
import { RemoteLocationId } from '../constants/job-post-constants';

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
  remoteLocationId = RemoteLocationId;

  constructor(private jobPostService: JobPostService, private store: Store<IAppState>, private toastService: MessageService, private router: Router) { }

  ngOnInit() {
    this.jobPostFormGroup = this.jobPostService.getJobPostFormGroup();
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
        console.log('Fork:', response);
        console.log('companyData:', companyData);
        this.jobPostFormGroup.controls.status.setValue('Active');
        this.masterData = response.masterData;
        this.benefits = response.companyBenefits.filter(f => f.companyID === companyData?.companyID ?? 0);
        console.log('Job Benefits:', this.benefits);
        this.addLocation();
        this.addQualification();
        this.jobPostFormGroup.controls.aboutCompany.setValue(companyData?.aboutCompany ?? '');
      }));
    })).subscribe();

    this.payScalePeriods = this.jobPostService.getPayScalePeriodMasterData();
    this.joiningPeriods = this.jobPostService.getJoiningPeriodMasterData();
    this.workPlaceTypes = this.jobPostService.getWorkPlaceMasterData();
    this.skillOptions = this.jobPostService.getSkillOptionsMasterData();
  }

  addLocation(): void {
    this.locations.push(this.jobPostService.getLocationControls(this.masterData.countries));
  }

  addQualification(): void {
    this.qualifications.push(this.jobPostService.getQualificationControls(this.masterData.qualifications));
  }

  setSpecializations(index: number): void {
    this.qualifications[index].specializationOptions = this.masterData.specializations.filter(f => f.qualificationID === Number(this.qualifications[index].qualification.value));
  }

  addSkill(skillType: string): void {
    var skillID: number | null = 0;
    var experience = 0;

    const isRequiredSkillType = skillType === 'required';

    if (isRequiredSkillType) {
      skillID = this.jobPostFormGroup.controls.requiredSkills.value;
      experience = Number(this.jobPostFormGroup.controls.requiredExperience.value);
    } else {
      skillID = this.jobPostFormGroup.controls.desiredSkills.value;
      experience = this.jobPostFormGroup.controls.desiredExperience.value;
    }

    if (skillID === null || !experience || experience === 0 || Number(experience) < 0) return;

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
        this.jobPostFormGroup.controls.requiredSkills.setValue(null);
        this.jobPostFormGroup.controls.requiredExperience.setValue(0);

      } else {
        this.desSkillSelectionList.push(newSkill);
        this.jobPostFormGroup.controls.desiredSkills.setValue(null);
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
    const dynamicAndOptionalControls = ['requiredSkills', 'requiredExperience', 'desiredSkills', 'desiredExperience'];

    Object.keys(this.jobPostFormGroup.controls).forEach(key => {
      if (!dynamicAndOptionalControls.some(controlname => controlname === key)) {
        const value = this.jobPostFormGroup.controls[key as keyof IJobPostFormGroup].value;
        const num_validators = [Validators.required];
        this.jobPostFormGroup.controls[key as keyof IJobPostFormGroup].setValidators(value === 0 ? num_validators : [Validators.required]);
      }
    });
  }

  isValidFormData(): boolean {
    var isValid = true;
    this.jobPostFormGroup.markAllAsTouched();

    if (this.jobPostFormGroup.controls.workPlace.value !== RemoteLocationId) {
      this.locations.forEach(locationControl => {
        locationControl.country.markAsTouched();
        locationControl.state.markAsTouched();
        locationControl.city.markAsTouched();
        isValid = !(locationControl.country.invalid || locationControl.state.invalid || locationControl.city.invalid);
      });
    }

    this.qualifications.forEach(qualificationControl => {
      qualificationControl.qualification.markAsTouched();
      qualificationControl.specialization.markAsTouched();
      isValid = !(qualificationControl.qualification.invalid || qualificationControl.specialization.invalid);
    });

    if (!this.jobPostFormGroup.valid) return false;

    if (!this.reqSkillSelectionList.length || !this.desSkillSelectionList.length) {
      return false;
    }

    return isValid;
  }

  save(): void {
    this.jobPostFormGroup.patchValue({
      jobBenefits: [1]
    });
    if (this.isValidFormData()) {
      const params = {
        formGroup: this.jobPostFormGroup,
        locations: this.locations,
        qualifications: this.qualifications,
        reqSkillSelectionList: this.reqSkillSelectionList,
        desSkillSelectionList: this.desSkillSelectionList
      } as ICreateJobPostParams;
      this.jobPostService.getCreateJobPostPayload(params)
        .pipe(switchMap((payload: IJobPost) => {
          return this.jobPostService.createJobPost(payload);
        }),
          map(response => {
            if (response.statusCode === 200) {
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
            return response.statusCode === 200;
          }),
          delay(3000)
        ).subscribe({
          next: (response: boolean) => {
            if (response) this.router.navigate(['/company/jobs']);
          }
        });
    } else {
      this.jobPostFormGroup.controls.jobBenefits.setValue(null); //This should be removed once proper company job benefits are loded, Added this to show validation if save fails.
    }
  }

  onCancel() {
    this.router.navigate(['company', 'jobs']);
  }

  deleteLocation(index: number): void {
    this.locations.splice(index, 1);
  }

  deleteQualification(index: number): void {
    this.qualifications.splice(index, 1);
  }
}
