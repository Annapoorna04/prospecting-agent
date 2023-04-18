import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { select, Store } from '@ngrx/store';
import { filter, take, Observable, map } from 'rxjs';
import { selectLoggedInUser } from 'src/app/core/store/core.selectors';
import { IAppState } from 'src/app/core/store/core.state';
import { environment } from 'src/environments/environment';
import { joiningPeriod, payScalePeriod, skills, workPlace } from './enum/job-masters-enum';
import { ICompanyBenefit, IJobPost, IJobPostBenefit, IJobPostFormGroup, IJobPostLocation, IJobPostLocationControls, IJobPostQualification, IJobPostQualificationControls, IJobPostSkill, IJoiningPeriod, IPayscalePeriod, ISkill, IWorkplace } from './models/job-post.model';

@Injectable({
  providedIn: 'root'
})
export class JobPostService {

  constructor(private store: Store<IAppState>, private http: HttpClient) { }

  createJobPostFormGroup(): FormGroup<IJobPostFormGroup> {
    return new FormGroup<IJobPostFormGroup>({
      jobTitle: new FormControl({ value: '', disabled: false }, { nonNullable: true }),
      jobType: new FormControl({ value: '', disabled: false }, { nonNullable: true }),

      compensation: new FormControl({ value: null, disabled: false }, { nonNullable: true }),
      interviewRound: new FormControl({ value: 1, disabled: false }, { nonNullable: true }),
      payScalePeriod: new FormControl({ value: '', disabled: false }, { nonNullable: true }),
      joiningPeriod: new FormControl({ value: '', disabled: false }, { nonNullable: true }),
      jobDescription: new FormControl({ value: '', disabled: false }, { nonNullable: true }),

      workPlace: new FormControl({ value: '', disabled: false }, { nonNullable: true }),
      pointOfContact: new FormControl({ value: '', disabled: false }, { nonNullable: true }),

      requiredSkills: new FormControl({ value: 0, disabled: false }, { nonNullable: true }),
      requiredExperience: new FormControl({ value: 0, disabled: false }, { nonNullable: true }),
      desiredSkills: new FormControl({ value: 0, disabled: false }, { nonNullable: true }),
      desiredExperience: new FormControl({ value: 0, disabled: false }, { nonNullable: true }),

      jobBenefits: new FormControl({ value: [], disabled: false }, { nonNullable: true }),
      aboutCompany: new FormControl({ value: '', disabled: false }, { nonNullable: true }),

    });
  }

  createJobPostPayload(formGroup: FormGroup<IJobPostFormGroup>, locations: IJobPostLocationControls[], qualifications: IJobPostQualificationControls[], reqSkillSelectionList: ISkill[], desSkillSelectionList: ISkill[], industryID: number | undefined): Observable<IJobPost> {

    return this.store.pipe(
      select(selectLoggedInUser),
      filter((user: any) => !!user),
      take(1),
      map((user: any) => {
        const createdBy = 'SYSTEM';
        const createdDate = new Date();
        const isActive = true;
        const isDeleted = false;

        const req_skills: IJobPostSkill[] = reqSkillSelectionList.map(skill => {
          return {
            jobSkillID: 0,
            jobPostID: 0,
            skillID: skill.skillID,
            yearsOfExperience: skill.experience,
            isRequired: true
          }
        });

        const des_skills: IJobPostSkill[] = desSkillSelectionList.map(skill => {
          return {
            jobSkillID: 0,
            jobPostID: 0,
            skillID: skill.skillID,
            yearsOfExperience: skill.experience,
            isRequired: false
          }
        });

        const jobPostBenefits: IJobPostBenefit[] = formGroup.controls.jobBenefits.value?.map(benefitID => {
          return {
            companyBenefitID: Number(benefitID),
            createdBy,
            createdDate,
            isActive,
            isDeleted,
            jobPostBenefitID: 0,
            jobPostID: 0,
            modifiedBy: createdBy,
            modifiedDate: createdDate
          }
        });

        const jobPostLocations: IJobPostLocation[] = locations.map(l => {
          return {
            jobPostID: 0,
            countryID: l.country.value,
            stateID: l.state.value,
            cityID: l.city.value
          } as IJobPostLocation;
        });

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
          industryID: industryID ?? 0,
          isActive,
          isDeleted,
          jobPostBenefits,
          jobPostID: 0,
          jobPostLocations,
          jobPostQualifications,
          jobPostSkills: req_skills.concat(des_skills),
          jobTypeID: Number(formGroup.controls.jobType.value),
          joiningPeriod: Number(formGroup.controls.joiningPeriod.value),
          maxPay: Number(formGroup.controls.compensation.value),
          minPay: 0,
          modeOfWork: Number(formGroup.controls.workPlace.value),
          modifiedBy: createdBy,
          modifiedDate: createdDate,
          payScalePeriod: Number(formGroup.controls.payScalePeriod.value),
          poc: formGroup.controls.pointOfContact.value,
          rounds: formGroup.controls.interviewRound.value,
          status: 'Active',
          title: formGroup.controls.jobTitle.value,
          userID: user?.userID ?? 0
        } as IJobPost;

        return data;
      })
    )
  }

  getPayScalePeriodMasterData(): IPayscalePeriod[] {
    return Object.values(payScalePeriod).filter(f => Number(f) || f === '0')
      .map((index: any) => {
        return {
          payscaleType: payScalePeriod[index],
          payscaleCode: index
        } as IPayscalePeriod;
      });
  }

  getJoiningPeriodMasterData(): IJoiningPeriod[] {
    return Object.values(joiningPeriod).filter(f => Number(f) || f === '0')
      .map((index: any) => {
        return {
          joiningType: joiningPeriod[index],
          joiningCode: index
        } as IJoiningPeriod;
      });
  }

  getWorkPlaceMasterData(): IWorkplace[] {
    return Object.values(workPlace).filter(f => Number(f) || f === '0')
      .map((index: any) => {
        return {
          workplaceType: workPlace[index],
          workplaceCode: index
        } as IWorkplace;
      });
  }

  getSkillOptionsMasterData(): ISkill[] {
    return Object.keys(skills).filter(f => Number(f) || f === '0')
      .map((index: any) => {
        return {
          skillName: skills[index],
          skillID: index
        } as ISkill
      });
  }

  createJobPost(requestPayload: IJobPost) {
    const url = `${environment.aggBaseUrl}/JobPosting/create`;
    return this.http.post<any>(url, requestPayload);
  }

  getJobPostByCompanyId(companyId: number): Observable<IJobPost[]> {
    const url = `${environment.aggBaseUrl}/JobPosting/getbycompanyid`;
    return this.http.get<IJobPost[]>(url, { params: { companyId } });
  }

  getJobPostByJobPostId(jobPostID: number) {
    const url = `${environment.aggBaseUrl}/JobPosting/getbypostingid`;
    return this.http.get<IJobPost>(url, { params: { jobPostID } });
  }

  getCompanyBenefits(): Observable<ICompanyBenefit[]> {
    const url = `${environment.aggBaseUrl}/Generic/companybenefits/getall`;
    return this.http.get<ICompanyBenefit[]>(url);
  }
}