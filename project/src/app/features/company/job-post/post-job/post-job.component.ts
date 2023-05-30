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
import { LoadingSpinnerService } from 'src/app/shared/services/loading-spinner.service';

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
  filter:boolean=false;
  pointOfContacts:any=[
    {
      "pointOfContactName": "HR",
      "pointOfContactCode": 1
    },
    {
      "pointOfContactName": "HR Manager",
      "pointOfContactCode": 2
    },
    {
      "pointOfContactName": "Hiring Manager",
      "pointOfContactCode": 3
    }
]

  constructor(private jobPostService: JobPostService, private store: Store<IAppState>, private toastService: MessageService,
     private router: Router,
     private loadingService: LoadingSpinnerService) { }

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
      return this.store.pipe(select(selectMasterData), take(1))
        .pipe(map(masterData => {
          
          this.jobPostFormGroup.controls.status.setValue('Active');
          this.masterData = masterData;
          this.benefits = companyData?.benefits ?? [];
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
    this.filter = true;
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

    if (skillID === null || Number.isNaN(experience)) return;

    const existingData = isRequiredSkillType ? this.reqSkillSelectionList.find(s => s.skillID === skillID)
      : this.desSkillSelectionList.find(f => f.skillID === skillID);

    if (existingData) {
      existingData.experience = Number(experience) ?? 0;
    } else {
      const newSkill = {
        skillID,
        skillName: this.skillOptions.find((f: any) => f.skillID === skillID)?.skillName,
        experience
      } as ISkill;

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

  applyYrOrYrs(year: number): string {
     return (year > 1) ? "(Yrs)" : "(Yr)";
  }

  setValidators(): void {
    const dynamicAndOptionalControls = ['jobBenefits','joiningPeriod','requiredSkills', 'requiredExperience', 'desiredSkills', 'desiredExperience'];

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

    if (!this.jobPostFormGroup.valid) return false;

    if (!this.reqSkillSelectionList.length || !this.desSkillSelectionList.length) {
      return false;
    }

    return isValid;
  }

  save(): void {
    console.log('Save Post Job:', this.jobPostFormGroup);
    if (this.isValidFormData()) {
      const params = {
        formGroup: this.jobPostFormGroup,
        locations: this.locations,
        qualifications: this.qualifications,
        reqSkillSelectionList: this.reqSkillSelectionList,
        desSkillSelectionList: this.desSkillSelectionList
      } as ICreateJobPostParams;
      this.loadingService.showLoading();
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
              this.loadingService.hideLoading();
            } else {
              this.toastService.add({
                summary: 'Create JobPost',
                severity: 'error',
                detail: 'Jobpost creation failed..'
              });
              this.loadingService.hideLoading();
            }
            return response.statusCode === 200;
          }),
          delay(3000)
        ).subscribe({
          next: (response: boolean) => {
            if (response) this.router.navigate(['/company/jobs']);
          }
        });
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
