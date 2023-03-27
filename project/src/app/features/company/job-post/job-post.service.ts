import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { select, Store } from '@ngrx/store';
import { filter,take,Observable,map } from 'rxjs';
import { selectLoggedInUser } from 'src/app/core/store/core.selectors';
import { IAppState } from 'src/app/core/store/core.state';
import { environment } from 'src/environments/environment';
import { ICreateJobPostRequest, IJobPostBenefit, IJobPostFormGroup, IJobPostLocation, IJobPostLocationControls, IJobPostQualification, IJobPostQualificationControls, ISkill } from './models/job-post.model';

@Injectable({
  providedIn: 'root'
})
export class JobPostService {

  constructor(private store: Store<IAppState>,private http:HttpClient) { }

  createJobPostFormGroup(): FormGroup<IJobPostFormGroup> {
    return new FormGroup<IJobPostFormGroup>({
      jobTitle: new FormControl({ value: '', disabled: false }, {nonNullable:true}),
      jobType: new FormControl({ value: '', disabled: false }, { nonNullable: true }),

      compensation: new FormControl({ value: '', disabled: false }, { nonNullable: true }),
      interviewRound: new FormControl({ value: 0, disabled: false }, { nonNullable: true }),
      payScalePeriod: new FormControl({ value: '', disabled: false }, { nonNullable: true }),
      joiningPeriod: new FormControl({ value: '', disabled: false }, { nonNullable: true }),
      jobDescription: new FormControl({ value: '', disabled: false }, { nonNullable: true }),

      workPlace: new FormControl({ value: '', disabled: false }, { nonNullable: true }),
      pointOfContact: new FormControl({ value: '', disabled: false }, { nonNullable: true }),

      requiredSkills: new FormControl({ value: '', disabled: false }, { nonNullable: true }),
      requiredExperience: new FormControl({ value: '', disabled: false }, { nonNullable: true }),
      desiredSkills: new FormControl({ value: '', disabled: false }, { nonNullable: true }),
      desiredExperience: new FormControl({ value: '', disabled: false }, { nonNullable: true }),

      jobBenefits: new FormControl({ value: '', disabled: false }, { nonNullable: true }),
      aboutCompany: new FormControl({ value: '', disabled: false }, { nonNullable: true }),

    });
  }

  createJobPostPayload(formGroup: FormGroup<IJobPostFormGroup>, locations: IJobPostLocationControls[], qualifications: IJobPostQualificationControls[], reqSkillSelectionList: ISkill[], desSkillSelectionList: ISkill[]): Observable<ICreateJobPostRequest> {

    return this.store.pipe(
      select(selectLoggedInUser),
      filter((user: any) => !!user),
      take(1),
      map((user:any)=>{
        const createdBy = 'SYSTEM';
        const createdDate = new Date();
        const isActive = true;
        const isDeleted = false;
  
        //Todo: Required and Desired skillset db table / parameter required

        const jobPostBenefits: IJobPostBenefit[] = [{
          companyBenefitID: 0,
          createdBy,
          createdDate,
          isActive,
          isDeleted,
          jobPostBenefitID: 0,
          jobPostID: 0,
          modifiedBy: createdBy,
          modifiedDate: createdDate
        }]; // Todo : In ui , job benefits control is text, but table is expecting benefit id
  
        const jobPostLocations: IJobPostLocation[] = locations.map(l => {
          return {
            jobPostID: 0,
            jobPostLocationID: 0,
            locationID: l.city.value,
          } as IJobPostLocation;
        }); // Todo : Jobpostlocations table dont have property for country,state and city id
  
        const jobPostQualifications: IJobPostQualification[] = qualifications.map(q => {
          return {
            createdBy,
            createdDate,
            isActive,
            isDeleted,
            jobPostID: 0,
            jobPostQualificationID: 0,
            modifiedBy: createdBy,
            modifiedDate: createdDate,
            qualificationID: Number(q.qualification.value),
            specializationID: Number(q.specialization.value),
            status: 'Active'
          } as IJobPostQualification;
        });
  
        const data = {
          aboutCompany: formGroup.controls.aboutCompany.value,
          companyID: user?.companyID ?? 0,
          companyJobPosts: [],
          createdBy,
          createdDate,
          description: formGroup.controls.jobDescription.value,
          industryID: 0,
          isActive,
          isDeleted,
          jobPostBenefits,
          jobPostID: 0,
          jobPostLocations,
          jobPostQualifications,
          jobTypeID: Number(formGroup.controls.jobType.value),
          joiningPeriod: Number(formGroup.controls.joiningPeriod.value),
          maxPay: Number(formGroup.controls.compensation.value),
          minPay: Number(formGroup.controls.compensation.value),
          modeOfWork: Number(formGroup.controls.workPlace.value),
          modifiedBy: createdBy,
          modifiedDate: createdDate,
          payScalePeriod: Number(formGroup.controls.payScalePeriod.value),
          poc: formGroup.controls.pointOfContact.value,
          rounds: formGroup.controls.interviewRound.value,
          status: 'Active',
          title: formGroup.controls.jobTitle.value,
          userID: user?.userID ?? 0
        } as ICreateJobPostRequest;
  
        return data;
      })
    )
  }

  
  createJobPost(requestPayload: ICreateJobPostRequest) {
    const url = `${environment.aggBaseUrl}/JobPosting/create`;
    return this.http.post<any>(url, requestPayload);
  }
}