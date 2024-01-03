import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { IAppState } from '../../../../core/store/core.state';
import { ActivatedRoute, Router } from '@angular/router';
import { JobPostService } from '../job-post.service';
import {
  ICompanyBenefit,
  IJobPost,
  IJobPostBenefit,
  IJobPostDetailView,
  IJobPostFormGroup,
  IJobPostLocation,
  IJobPostLocationControls,
  IJobPostNewResponse,
  IJobPostQualification,
  IJobPostQualificationControls,
  IJobPostSkill,
  IJoiningPeriod,
  IPayscalePeriod,
  ISkill,
  IUpdateJobPostParams,
} from '../models/job-post.model';
import { forkJoin, map, take, switchMap } from 'rxjs';
import { IMasterData } from '../../../../shared/models/master-data.model';
import { FormGroup, Validators } from '@angular/forms';
import { EditJobModalTypes } from '../constants/job-post-constants';
import { MessageService } from 'primeng/api';
import { selectCurrentCompany } from '../../../../core/store/company/company.selectors';
import { selectMasterData } from '../../../../core/store/master-data/master-data.selectors';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';

@Component({
  selector: 'hb-view-jobs',
  templateUrl: './view-jobs.component.html',
  styleUrls: ['./view-jobs.component.scss'],
})
export class ViewJobsComponent implements OnInit {
  qualifications: string[] = ['angular', 'react', 'dotnet', 'php'];
  jobPostFormGroup!: FormGroup<IJobPostFormGroup>;
  jobPostData!: IJobPostDetailView;
  masterMapData: any = {};
  masterData!: IMasterData;
  payScalePeriods!: IPayscalePeriod[];
  joiningPeriods!: IJoiningPeriod[];
  editSections = EditJobModalTypes;
  statusList = [
    {
      name: 'Active',
      code: 'Active',
    },
    {
      name: 'InActive',
      code: 'InActive',
    },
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
  currentUpdateData!: any;

  constructor(
    private store: Store<IAppState>,
    private activatedRoute: ActivatedRoute,
    private jobPostService: JobPostService,
    private toastService: MessageService,
    private router: Router,
    private loadingService: LoadingSpinnerService
  ) {}

  ngOnInit() {
    this.activatedRoute.params
      .pipe(
        switchMap((params) => {
          this.jobPostID = params['jobpost_id'];
          return forkJoin({
            jobPosts: this.jobPostService.getJobPostByJobPostId(this.jobPostID),
            masterData: this.store.pipe(select(selectMasterData), take(1)),
            companyData: this.store.pipe(select(selectCurrentCompany), take(1)),
          }).pipe(
            map((resp) => {
              this.jobPostData = resp.jobPosts.data;
              console.log(this.jobPostData.title);
              this.masterData = resp.masterData;
              this.jobPostFormGroup = this.jobPostService.getJobPostFormGroup(
                resp.jobPosts.data
              );
              this.bindMasterDataToMap(
                resp.masterData.countries,
                'countries',
                'countryID',
                'countryName'
              );
              this.bindMasterDataToMap(
                resp.masterData.cities,
                'cities',
                'cityID',
                'cityName'
              );
              this.bindMasterDataToMap(
                resp.masterData.states,
                'states',
                'stateID',
                'stateName'
              );
              this.bindMasterDataToMap(
                resp.masterData.industries,
                'industries',
                'industryID',
                'industryName'
              );
              this.bindMasterDataToMap(
                resp.masterData.jobTypes,
                'jobTypes',
                'jobTypeID',
                'jobTypeName'
              );
              this.bindMasterDataToMap(
                resp.masterData.qualifications,
                'qualifications',
                'qualificationID',
                'qualificationName'
              );
              this.bindMasterDataToMap(
                resp.masterData.specializations,
                'specializations',
                'specializationID',
                'specializationName'
              );
              this.payScalePeriods =
                this.jobPostService.getPayScalePeriodMasterData();
              this.bindMasterDataToMap(
                this.payScalePeriods,
                'payScaleperiods',
                'payscaleCode',
                'payscaleType'
              );
              this.joiningPeriods =
                this.jobPostService.getJoiningPeriodMasterData();
              this.bindMasterDataToMap(
                this.joiningPeriods,
                'joiningPeriods',
                'joiningCode',
                'joiningType'
              );
              this.skillOptions =
                this.jobPostService.getSkillOptionsMasterData();
              this.bindMasterDataToMap(
                this.skillOptions,
                'skills',
                'skillID',
                'skillName'
              );
              this.companyBenefits =
                resp.companyData?.benefits ??
                [].filter(
                  (f: { companyID: any }) =>
                    f.companyID === resp.companyData?.companyID ?? 0
                );
              this.bindMasterDataToMap(
                resp.companyData?.benefits ?? [],
                'benefits',
                'benefitID',
                'benefitName'
              );
              this.locationControls = this.jobPostService.getLocationControls(
                this.masterData.countries
              );
              this.qualificationControls =
                this.jobPostService.getQualificationControls(
                  this.masterData.qualifications
                );
              this.updateValidators();
            })
          );
        })
      )
      .subscribe();
  }
  
  bindMasterDataToMap(
    mData: any[],
    type: string,
    keyProp: string,
    valueProp: string
  ) {
    this.masterMapData[type] = mData.reduce(
      (map: { [x: string]: any }, obj: any) => {
        map[obj[keyProp]] = obj[valueProp];
        return map;
      },
      {}
    );
  }

  updateFormData() {
    // return this.jobPostService.getJobPostByJobPostId(this.jobPostID).pipe(
    //   map((data: IJobPostNewResponse) => {
    //     this.jobPostData = data;
    //     this.jobPostFormGroup = this.jobPostService.getJobPostFormGroup(
    //       this.jobPostData
    //     );
    //     return data;
    //   })
    // );
  }

  updateValidators() {
    this.jobPostFormGroup.controls.jobTitle.setValidators(Validators.required);
    this.jobPostFormGroup.controls.status.setValidators(Validators.required);
    this.jobPostFormGroup.controls.jobDescription.setValidators(
      Validators.required
    );

    this.jobPostFormGroup.controls.industry.setValidators(Validators.required);
    this.jobPostFormGroup.controls.jobType.setValidators(Validators.required);
    this.jobPostFormGroup.controls.compensation.setValidators(
      Validators.required
    );
    this.jobPostFormGroup.controls.interviewRound.setValidators(
      Validators.required
    );
    this.jobPostFormGroup.controls.payScalePeriod.setValidators(
      Validators.required
    );
    this.jobPostFormGroup.controls.aboutCompany.setValidators(
      Validators.required
    );
    this.jobPostFormGroup.controls.desiredExperience.setValidators(
      Validators.required
    );
    this.jobPostFormGroup.controls.requiredExperience.setValidators(
      Validators.required
    );
    this.jobPostFormGroup.controls.desiredSkills.setValidators(
      Validators.required
    );
    this.jobPostFormGroup.controls.requiredSkills.setValidators(
      Validators.required
    );
  }

  validateControls(editedSection: string, isRequiredSkill: boolean) {
    var isValidData = true;
    this.jobPostFormGroup.markAllAsTouched();

    switch (editedSection) {
      case EditJobModalTypes.JobPostBasicDetails: {
        if (
          this.jobPostFormGroup.controls.industry.invalid ||
          this.jobPostFormGroup.controls.jobType.invalid ||
          this.jobPostFormGroup.controls.compensation.invalid ||
          this.jobPostFormGroup.controls.interviewRound.invalid ||
          this.jobPostFormGroup.controls.payScalePeriod.invalid ||
          this.jobPostFormGroup.controls.joiningPeriod.invalid ||
          this.jobPostFormGroup.controls.aboutCompany.invalid
        ) {
          isValidData = false;
        } else if (this.jobPostFormGroup.controls.aboutCompany.value == '') {
          this.jobPostFormGroup.controls.aboutCompany.setErrors({
            required: true,
          });
          isValidData = false;
        } else if (
          this.jobPostFormGroup.controls.interviewRound.value == null
        ) {
          this.jobPostFormGroup.controls.interviewRound.setErrors({
            required: true,
          });
        } else if (this.jobPostFormGroup.controls.compensation.value == null) {
          this.jobPostFormGroup.controls.compensation.setErrors({
            required: true,
          });
        }
        break;
      }
      case EditJobModalTypes.JobPostHeader: {
        if (
          this.jobPostFormGroup.controls.jobTitle.invalid ||
          this.jobPostFormGroup.controls.status.invalid ||
          this.jobPostFormGroup.controls.jobDescription.invalid
        ) {
          isValidData = false;
        }
        break;
      }
      case EditJobModalTypes.JobPostLocation: {
        this.locationControls.country.markAsTouched();
        this.locationControls.state.markAsTouched();
        this.locationControls.city.markAsTouched();
        if (
          this.locationControls.city.invalid ||
          this.locationControls.state.invalid ||
          this.locationControls.country.invalid
        ) {
          isValidData = false;
        }
        break;
      }
      case EditJobModalTypes.JobPostQualification: {
        this.qualificationControls.qualification.markAsTouched();
        this.qualificationControls.specialization.markAsTouched();
        if (
          this.qualificationControls.specialization.invalid ||
          this.qualificationControls.qualification.invalid
        ) {
          isValidData = false;
        }
        break;
      }
      case EditJobModalTypes.JobPostSkill: {
        if (
          isRequiredSkill &&
          (this.jobPostFormGroup.controls.requiredExperience.invalid ||
            this.jobPostFormGroup.controls.requiredSkills.invalid ||
            this.jobPostFormGroup.controls.requiredSkills.value === null)
        ) {
          this.jobPostFormGroup.controls.requiredSkills.setErrors({
            required: true,
          });
          isValidData = false;
        } else if (
          !isRequiredSkill &&
          (this.jobPostFormGroup.controls.desiredExperience.invalid ||
            this.jobPostFormGroup.controls.desiredSkills.invalid ||
            this.jobPostFormGroup.controls.desiredSkills.value === null)
        ) {
          this.jobPostFormGroup.controls.desiredSkills.setErrors({
            required: true,
          });
          isValidData = false;
        }
        break;
      }
      case EditJobModalTypes.JobPostBenefits: {
        if (this.jobPostFormGroup.controls.jobBenefits.invalid) {
          isValidData = false;
        }
        break;
      }
    }
    return isValidData;
  }

  // onSave(editedSection: string, closeModal = false, isRequiredSkill = false) {
  //   if (!this.validateControls(editedSection, isRequiredSkill)) return;
  //   const params = {
  //     formGroup: this.jobPostFormGroup,
  //     jobPostData: this.jobPostData,
  //     editedSection,
  //     locationControls: this.locationControls,
  //     qualificationControls: this.qualificationControls,
  //     isRequiredSkill,
  //     currentUpdateData: this.currentUpdateData,
  //   } as IUpdateJobPostParams;
  //   this.jobPostService
  //     .getUpdateJobPostPayload(params)
  //     .pipe(
  //       switchMap((data: any) => {
  //         return this.jobPostService.updateJobPost(data, editedSection);
  //       })
  //     )
  //     .pipe(
  //       switchMap((resp: any) => {
  //         return this.updateFormData().pipe(
  //           map(() => {
  //             return resp;
  //           })
  //         );
  //       })
  //     )
  //     .subscribe({
  //       next: (response: any) => {
  //         if (response?.statusCode === 200) {
  //           switch (editedSection) {
  //             case EditJobModalTypes.JobPostBasicDetails: {
  //               this.showBasicDetailsModal = false;
  //               break;
  //             }
  //             case EditJobModalTypes.JobPostHeader: {
  //               this.showHeaderModal = false;
  //               break;
  //             }
  //             case EditJobModalTypes.JobPostLocation: {
  //               this.showLocationsModal = !closeModal;
  //               this.locationControls.city.setValue(0);
  //               this.locationControls.country.setValue(0);
  //               this.locationControls.state.setValue(0);
  //               this.locationControls.cityOptions = [];
  //               this.locationControls.stateOptions = [];
  //               break;
  //             }
  //             case EditJobModalTypes.JobPostQualification: {
  //               this.showQualificationModal = !closeModal;
  //               this.qualificationControls.qualification.setValue(0);
  //               this.qualificationControls.specialization.setValue(0);
  //               this.qualificationControls.specializationOptions = [];
  //               break;
  //             }
  //             case EditJobModalTypes.JobPostSkill: {
  //               if (isRequiredSkill) {
  //                 this.showReqSkillsModal = !closeModal;
  //                 this.jobPostFormGroup.controls.requiredExperience.setValue(1);
  //                 this.jobPostFormGroup.controls.requiredSkills.setValue(null);
  //               } else {
  //                 this.showDesSkillsModal = !closeModal;
  //                 this.jobPostFormGroup.controls.desiredExperience.setValue(1);
  //                 this.jobPostFormGroup.controls.desiredSkills.setValue(null);
  //               }
  //               break;
  //             }
  //             case EditJobModalTypes.JobPostBenefits: {
  //               this.showBenefitsModal = !closeModal;
  //               this.jobPostFormGroup.controls.jobBenefits.setValue([]);
  //               break;
  //             }
  //           }

  //           this.toastService.add({
  //             summary: 'Update JobPost',
  //             severity: 'success',
  //             detail: 'Jobpost updated successfully..',
  //           });
  //         } else {
  //           this.toastService.add({
  //             summary: 'Update JobPost',
  //             severity: 'error',
  //             detail: 'Jobpost update failed..',
  //           });
  //         }
  //         this.resetControls();
  //       },
  //     });
  // }

  setStates(): void {
    const countryId = this.locationControls.country.value;
    this.locationControls.stateOptions =
      !countryId || countryId === 0
        ? []
        : this.masterData?.states
            ?.filter((s) => s.countryID === countryId)
            .sort((a, b) => a.stateName.localeCompare(b.stateName));
    this.locationControls.cityOptions = [];
  }

  setCities(): void {
    const stateId = Number(this.locationControls.state.value);
    this.locationControls.cityOptions =
      !stateId || stateId === 0
        ? []
        : this.masterData?.cities
            ?.filter((s) => s.stateID === stateId)
            ?.sort((a, b) => a.cityName.localeCompare(b.cityName));
  }

  setSpecializations(): void {
    this.qualificationControls.specializationOptions =
      this.masterData.specializations.filter(
        (f) =>
          f.qualificationID ===
          Number(this.qualificationControls.qualification.value)
      );
  }

  onBack(): void {
    // this.loadingService.showLoading();
    this.router.navigate(['/company/jobs']);
  }

  deleteLocation(location: IJobPostLocation): void {
    // this.jobPostService
    //   .deleteLocation(location.jobPostLocationID)
    //   .pipe(
    //     switchMap((resp: any) => {
    //       return this.updateFormData().pipe(
    //         map(() => {
    //           return resp;
    //         })
    //       );
    //     })
    //   )
    //   .subscribe({
    //     next: (response: any) => {
    //       if (response?.statusCode === 200) {
    //         this.toastService.add({
    //           summary: 'JobPost Location Deleted',
    //           severity: 'success',
    //           detail: 'Location deleted successfully..',
    //         });
    //       } else {
    //         this.toastService.add({
    //           summary: 'Delete JobPost Location',
    //           severity: 'error',
    //           detail: 'Location deleted successfully..',
    //         });
    //       }
    //     },
    //   });
  }

  deleteQualification(qualification: any): void {
    // // deleteQualification(qualification: IJobPostQualification): void {
    // this.jobPostService
    //   .deleteQualification(qualification.jobPostQualificationID)
    //   .pipe(
    //     switchMap((resp: any) => {
    //       return this.updateFormData().pipe(
    //         map(() => {
    //           return resp;
    //         })
    //       );
    //     })
    //   )
    //   .subscribe({
    //     next: (response: any) => {
    //       if (response?.statusCode === 200) {
    //         this.toastService.add({
    //           summary: 'JobPost Qualification Deleted',
    //           severity: 'success',
    //           detail: 'Qualification deleted successfully..',
    //         });
    //       } else {
    //         this.toastService.add({
    //           summary: 'Delete Qualification Location',
    //           severity: 'error',
    //           detail: 'Qualification deleted successfully..',
    //         });
    //       }
    //     },
    //   });
  }

  deleteBenefit(benefit: IJobPostBenefit): void {
    // this.jobPostService
    //   .deleteBenefit(benefit.jobPostBenefitID)
    //   .pipe(
    //     switchMap((resp: any) => {
    //       return this.updateFormData().pipe(
    //         map(() => {
    //           return resp;
    //         })
    //       );
    //     })
    //   )
    //   .subscribe({
    //     next: (response: any) => {
    //       if (response?.statusCode === 200) {
    //         this.toastService.add({
    //           summary: 'JobPost Benefit Deleted',
    //           severity: 'success',
    //           detail: 'Benefit deleted successfully..',
    //         });
    //       } else {
    //         this.toastService.add({
    //           summary: 'Delete JobPost Benefit',
    //           severity: 'error',
    //           detail: 'Benefit deleted successfully..',
    //         });
    //       }
    //     },
    //   });
  }

  deleteSkill(skill: IJobPostSkill): void {
    // this.jobPostService
    //   .deleteSkill(skill.jobSkillID)
    //   .pipe(
    //     switchMap((resp: any) => {
    //       return this.updateFormData().pipe(
    //         map(() => {
    //           return resp;
    //         })
    //       );
    //     })
    //   )
    //   .subscribe({
    //     next: (response: any) => {
    //       if (response?.statusCode === 200) {
    //         this.toastService.add({
    //           summary: 'JobPost Skill Deleted',
    //           severity: 'success',
    //           detail: 'Skill deleted successfully..',
    //         });
    //       } else {
    //         this.toastService.add({
    //           summary: 'Delete JobPost Skill',
    //           severity: 'error',
    //           detail: 'Skill deleted successfully..',
    //         });
    //       }
    //     },
    //   });
  }

  updateQualification(qualification: any) {
    // updateQualification(qualification: IJobPostQualification) {
    this.currentUpdateData = qualification;
    this.qualificationControls.qualification.setValue(
      qualification.qualificationID
    );
    this.qualificationControls.specialization.setValue(
      qualification.specializationID
    );
    this.setSpecializations();
    this.showQualificationModal = true;
  }

  updateSkill(skill: IJobPostSkill, isRequired: boolean): void {
    this.currentUpdateData = skill;
    if (isRequired) {
      this.jobPostFormGroup.controls.requiredSkills.setValue(skill.skillID);
      this.jobPostFormGroup.controls.requiredExperience.setValue(
        skill.yearsOfExperience
      );
      this.showReqSkillsModal = true;
    } else {
      this.jobPostFormGroup.controls.desiredSkills.setValue(skill.skillID);
      this.jobPostFormGroup.controls.desiredExperience.setValue(
        skill.yearsOfExperience
      );
      this.showDesSkillsModal = true;
    }
  }

  updateBenefit(benefit: IJobPostBenefit) {
    this.currentUpdateData = benefit;
    this.jobPostFormGroup.controls.jobBenefits.setValue([
      benefit.companyBenefitID,
    ]);
    this.showBenefitsModal = true;
  }

  updateLocation(location: IJobPostLocation) {
    this.currentUpdateData = location;
    this.locationControls.country.setValue(location.countryID);
    this.locationControls.state.setValue(location.stateID);
    this.locationControls.city.setValue(location.cityID);
    this.setStates();
    this.setCities();
    this.showLocationsModal = true;
  }

  onModalHide() {
    this.resetControls();
  }

  resetControls() {
    this.locationControls = this.jobPostService.getLocationControls(
      this.masterData.countries
    );
    this.qualificationControls = this.jobPostService.getQualificationControls(
      this.masterData.qualifications
    );

    this.jobPostFormGroup.controls.requiredSkills.setValue(null);
    this.jobPostFormGroup.controls.requiredExperience.setValue(1);
    this.jobPostFormGroup.controls.desiredSkills.setValue(null);
    this.jobPostFormGroup.controls.desiredExperience.setValue(1);
    this.qualificationControls.qualification.setValue(null);
    this.qualificationControls.specialization.setValue(null);
    this.jobPostFormGroup.controls.jobBenefits.setValue(null);
    this.jobPostFormGroup.markAsUntouched();
    this.currentUpdateData = null;
  }

  openBasicDetailsModal() {
    this.showBasicDetailsModal = true;
    // this.jobPostFormGroup.controls.industry.setValue(
    //   this.jobPostData.candidatesInterviewed
    // );
    // this.jobPostFormGroup.controls.jobType.setValue(
    //   this.jobPostData.candidatesInterviewed
    // );
    // this.jobPostFormGroup.controls.compensation.setValue(
    //   this.jobPostData.candidatesInterviewed
    // );
    // this.jobPostFormGroup.controls.interviewRound.setValue(
    //   this.jobPostData.candidatesInterviewed
    // );
    // this.jobPostFormGroup.controls.payScalePeriod.setValue(
    //   this.jobPostData.candidatesInterviewed
    // );
    // this.jobPostFormGroup.controls.joiningPeriod.setValue(
    //   this.jobPostData.candidatesInterviewed
    // );
    // this.jobPostFormGroup.controls.aboutCompany.setValue(
    //   this.jobPostData.hiringManagerFullName
    // );
  }

  openHeaderModal() {
    this.showHeaderModal = true;
    this.jobPostFormGroup.controls.jobTitle.setValue(this.jobPostData.title);
    this.jobPostFormGroup.controls.status.setValue(this.jobPostData.status);
    this.jobPostFormGroup.controls.jobDescription.setValue(
      this.jobPostData.title
    );
  }
}
