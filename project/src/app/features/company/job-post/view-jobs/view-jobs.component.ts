import { Component, OnInit } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { IAppState } from 'src/app/core/store/core.state';
import { ActivatedRoute, Router } from '@angular/router';
import { JobPostService } from '../job-post.service';
import { ICompanyBenefit, IJobPost, IJobPostFormGroup, IJobPostLocationControls, IJobPostQualificationControls, IJoiningPeriod, IPayscalePeriod, ISkill, IUpdateJobPostParams } from '../models/job-post.model';
import { forkJoin, map, take, switchMap } from 'rxjs';
import { selectMasterData } from 'src/app/core/store/master-data/master-data.selectors';
import { IMasterData } from 'src/app/shared/models/master-data.model';
import { FormGroup } from '@angular/forms';
import { EditJobModalTypes } from '../constants/job-post-constants';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'hb-view-jobs',
  templateUrl: './view-jobs.component.html',
  styleUrls: ['./view-jobs.component.scss']
})
export class ViewJobsComponent implements OnInit {
  jobPostFormGroup!: FormGroup<IJobPostFormGroup>;
  jobPostData!: IJobPost;
  masterMapData: any = {};
  masterData!: IMasterData;
  payScalePeriods!: IPayscalePeriod[];
  joiningPeriods!: IJoiningPeriod[];
  editSections = EditJobModalTypes;
  statusList = [
    {
      name: 'Active',
      code: 'Active'
    },
    {
      name: 'InActive',
      code: 'InActive'
    }
  ];
  locationControls!: IJobPostLocationControls;
  qualificationControls!: IJobPostQualificationControls;
  skillOptions: ISkill[] = [];
  jobPostID = 0;
  showBasicDetailsModal: boolean = false;
  showHeaderModal: boolean = false;
  showQualificationModal: boolean = false;
  showLocationsModal = false;
  showReqSkillsModal = false;
  showDesSkillsModal = false;
  showBenefitsModal = false;
  companyBenefits: ICompanyBenefit[] = [];

  constructor(private store: Store<IAppState>, private activatedRoute: ActivatedRoute, private jobPostService: JobPostService, private toastService: MessageService, private router: Router) { }

  ngOnInit() {
    this.activatedRoute.params.pipe(switchMap(params => {
      this.jobPostID = params['jobpost_id'];
      return forkJoin(
        {
          'jobPosts': this.jobPostService.getJobPostByJobPostId(this.jobPostID),
          'masterData': this.store.pipe(select(selectMasterData), take(1)),
          'companyBenefits': this.jobPostService.getCompanyBenefits()
        }).pipe(map(data => {
          this.jobPostData = data.jobPosts;
          this.masterData = data.masterData;
          this.jobPostFormGroup = this.jobPostService.getJobPostFormGroup(data.jobPosts);

          this.bindMasterDataToMap(data.masterData.countries, 'countries', 'countryID', 'countryName');
          this.bindMasterDataToMap(data.masterData.cities, 'cities', 'cityID', 'cityName');
          this.bindMasterDataToMap(data.masterData.states, 'states', 'stateID', 'stateName');
          this.bindMasterDataToMap(data.masterData.industries, 'industries', 'industryID', 'industryName');
          this.bindMasterDataToMap(data.masterData.jobTypes, 'jobTypes', 'jobTypeID', 'jobTypeName');
          this.bindMasterDataToMap(data.masterData.qualifications, 'qualifications', 'qualificationID', 'qualificationName');
          this.bindMasterDataToMap(data.masterData.specializations, 'specializations', 'specializationID', 'specializationName');
          this.payScalePeriods = this.jobPostService.getPayScalePeriodMasterData();
          this.bindMasterDataToMap(this.payScalePeriods, 'payScaleperiods', 'payscaleCode', 'payscaleType');
          this.joiningPeriods = this.jobPostService.getJoiningPeriodMasterData();
          this.bindMasterDataToMap(this.joiningPeriods, 'joiningPeriods', 'joiningCode', 'joiningType');
          this.skillOptions = this.jobPostService.getSkillOptionsMasterData();
          this.bindMasterDataToMap(this.skillOptions, 'skills', 'skillID', 'skillName');
          this.companyBenefits = data.companyBenefits;
          this.bindMasterDataToMap(data.companyBenefits, 'benefits', 'benefitID', 'benefitName');
          this.locationControls = this.jobPostService.getLocationControls(this.masterData.countries);
          this.qualificationControls = this.jobPostService.getQualificationControls(this.masterData.qualifications);
        }));
    })).subscribe();
  }

  bindMasterDataToMap(mData: any[], type: string, keyProp: string, valueProp: string) {
    this.masterMapData[type] = mData.reduce((map: { [x: string]: any; }, obj: any) => {
      map[obj[keyProp]] = obj[valueProp];
      return map;
    }, {});
  }

  onSave(editedSection: string, closeModal = false, isRequiredSkill = false) {
    const params = {
      formGroup: this.jobPostFormGroup,
      jobPostData : this.jobPostData,
      editedSection,
      locationControls:this.locationControls,
      qualificationControls : this.qualificationControls,
      isRequiredSkill
    } as IUpdateJobPostParams;
    this.jobPostService.getUpdateJobPostPayload(params).pipe(switchMap(data => {
        return this.jobPostService.updateJobPost(data, editedSection);
      })).pipe(switchMap((resp) => {
        return this.jobPostService.getJobPostByJobPostId(this.jobPostID).pipe(map((data: IJobPost) => {
          this.jobPostData = data;
          this.jobPostFormGroup = this.jobPostService.getJobPostFormGroup(this.jobPostData);
          return resp;
        }))
      })).subscribe({
        next: (response: any) => {
          if (response?.statusCode === 200) {
            switch (editedSection) {
              case EditJobModalTypes.JobPostBasicDetails: {
                this.showBasicDetailsModal = false;
                break;
              }
              case EditJobModalTypes.JobPostHeader: {
                this.showHeaderModal = false;
                break;
              }
              case EditJobModalTypes.JobPostLocation: {
                this.showLocationsModal = !closeModal;
                this.locationControls.city.setValue(0);
                this.locationControls.country.setValue(0);
                this.locationControls.state.setValue(0);
                this.locationControls.cityOptions = [];
                this.locationControls.stateOptions = [];
                break;
              }
              case EditJobModalTypes.JobPostQualification: {
                this.showQualificationModal = !closeModal;
                this.qualificationControls.qualification.setValue(0);
                this.qualificationControls.specialization.setValue(0);
                this.qualificationControls.specializationOptions = [];
                break;
              }
              case EditJobModalTypes.JobPostSkill: {
                if (isRequiredSkill) {
                  this.showReqSkillsModal = !closeModal;
                  this.jobPostFormGroup.controls.requiredExperience.setValue(0);
                  this.jobPostFormGroup.controls.requiredSkills.setValue(0);
                } else {
                  this.showDesSkillsModal = !closeModal;
                  this.jobPostFormGroup.controls.requiredExperience.setValue(0);
                  this.jobPostFormGroup.controls.requiredSkills.setValue(0);
                }
                break;
              }
              case EditJobModalTypes.JobPostBenefits: {
                this.showBenefitsModal = !closeModal;
                this.jobPostFormGroup.controls.jobBenefits.setValue([]);
                break;
              }
            }

            this.toastService.add({
              summary: 'Update JobPost',
              severity: 'success',
              detail: 'Jobpost updated successfully..'
            });
          } else {
            this.toastService.add({
              summary: 'Update JobPost',
              severity: 'error',
              detail: 'Jobpost update failed..'
            });
          }
        }
      });
  }

  setStates(): void {
    const countryId = this.locationControls.country.value;
    this.locationControls.stateOptions = (!countryId || countryId === 0) ? [] : this.masterData?.states
      ?.filter(s => s.countryID === countryId)
      .sort((a, b) => a.stateName.localeCompare(b.stateName));
    this.locationControls.cityOptions = [];
  }

  setCities(): void {
    const stateId = Number(this.locationControls.state.value);
    this.locationControls.cityOptions = (!stateId || stateId === 0) ? [] : this.masterData?.cities
      ?.filter(s => s.stateID === stateId)
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName));
  }

  setSpecializations(): void {
    this.qualificationControls.specializationOptions = this.masterData.specializations.filter(f => f.qualificationID === Number(this.qualificationControls.qualification.value));
  }

  onBack(): void {
    this.router.navigate(['/company/jobs']);
  }
}
