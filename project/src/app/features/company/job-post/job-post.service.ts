import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { select, Store } from '@ngrx/store';
import { filter, take, Observable, map, of } from 'rxjs';
import { ICurrentUser } from '../../../core/interfaces/current-user';
import { selectLoggedInUser } from '../../../core/store/core.selectors';
import { IAppState } from '../../../core/store/core.state';
import {
  ICountry,
  IQualification,
} from '../../../shared/models/master-data.model';
import { environment } from '../../../..//environments/environment';
import {
  EditJobModalTypes,
  RemoteLocationId,
} from './constants/job-post-constants';
import {
  joiningPeriod,
  payScalePeriod,
  skills,
  workPlace,
} from './enum/job-masters-enum';
import {
  ICompanyBenefit,
  IEditJobPost,
  IJobPost,
  IJobPostBenefit,
  IJobPostFormGroup,
  IJobPostLocation,
  IJobPostLocationControls,
  IJobPostQualification,
  IJobPostQualificationControls,
  IJobPostSkill,
  IJoiningPeriod,
  IPayscalePeriod,
  ISkill,
  IWorkplace,
  IEditJobPostBasicDetails,
  IEditJobPostHeader,
  IEditJobPostLocation as IEditJobPostLocation,
  IEditJobPostQualification,
  ICreateJobPostParams,
  IUpdateJobPostParams,
  IJobPostNewResponse,
  IJobPostDetailView,
  IUpdateJobStatus,
} from './models/job-post.model';
import { CandidatePayload } from '../../candidate/candidate';

@Injectable({
  providedIn: 'root',
})
export class JobPostService {
  constructor(private store: Store<IAppState>, private http: HttpClient) { }

  getJobPostFormGroup(
    jobPostData: IJobPostDetailView | null = null
  ): FormGroup<IJobPostFormGroup> {
    return new FormGroup<IJobPostFormGroup>({
      industry: new FormControl(
        { value: jobPostData ? jobPostData.industryID : null, disabled: false },
        { nonNullable: true }
      ),

      jobTitle: new FormControl(
        { value: jobPostData ? jobPostData.title : '', disabled: false },
        { nonNullable: true }
      ),
      jobType: new FormControl(
        { value: jobPostData ? jobPostData.jobTypeID : null, disabled: false },
        { nonNullable: true }
      ),

      compensation: new FormControl(
        { value: jobPostData ? jobPostData.maxPay : null, disabled: false },
        { nonNullable: true }
      ),
      interviewRound: new FormControl(
        { value: jobPostData ? jobPostData?.rounds : 1, disabled: false },
        { nonNullable: true }
      ),
      payScalePeriod: new FormControl(
        {
          value: jobPostData ? jobPostData.payScalePeriod : null,
          disabled: false,
        },
        { nonNullable: true }
      ),
      joiningPeriod: new FormControl(
        {
          value: jobPostData ? jobPostData.joiningPeriod : null,
          disabled: false,
        },
        { nonNullable: true }
      ),
      jobDescription: new FormControl(
        { value: jobPostData ? jobPostData.description : '', disabled: false },
        { nonNullable: true }
      ),

      workPlace: new FormControl(
        { value: jobPostData ? jobPostData.modeOfWork : null, disabled: false },
        { nonNullable: true }
      ),
      pointOfContact: new FormControl(
        { value: jobPostData ? jobPostData.poc : '', disabled: false },
        { nonNullable: true }
      ),

      requiredSkills: new FormControl(
        { value: null, disabled: false },
        { nonNullable: true }
      ),
      requiredExperience: new FormControl(
        { value: 1, disabled: false },
        { nonNullable: true }
      ),
      desiredSkills: new FormControl(
        { value: null, disabled: false },
        { nonNullable: true }
      ),
      desiredExperience: new FormControl(
        { value: 1, disabled: false },
        { nonNullable: true }
      ),

      jobBenefits: new FormControl(
        { value: null, disabled: false },
        { nonNullable: true }
      ),
      aboutCompany: new FormControl(
        { value: jobPostData ? jobPostData.aboutCompany : '', disabled: false },
        { nonNullable: true }
      ),
      status: new FormControl(
        { value: jobPostData ? jobPostData.status : '', disabled: false },
        { nonNullable: true }
      ),
    });
  }

  getCreateJobPostPayload(params: ICreateJobPostParams): Observable<IJobPost> {
    return this.store.pipe(
      select(selectLoggedInUser),
      filter((user: any) => !!user),
      take(1),
      map((user: ICurrentUser) => {
        const createdBy = 'SYSTEM';
        const createdDate = new Date();
        const isActive = true;
        const isDeleted = false;

        const req_skills = this.getSkillsPayload(
          params.reqSkillSelectionList,
          true
        );

        const des_skills = this.getSkillsPayload(
          params.desSkillSelectionList,
          false
        );

        const jobPostBenefits: IJobPostBenefit[] = this.getBenefitsPayload(
          params.formGroup
        );

        const jobPostLocations: IJobPostLocation[] =
          params.formGroup.controls.workPlace.value === RemoteLocationId
            ? []
            : params.locations.map((l) => {
              return {
                jobPostID: 0,
                countryID: l.country.value,
                stateID: l.state.value,
                cityID: l.city.value,
              } as IJobPostLocation;
            });

        const jobPostQualifications: IJobPostQualification[] =
          this.getQulaificationsPayload(params.qualifications);

        const data = {
          aboutCompany: params.formGroup.controls.aboutCompany.value,
          companyID: user?.companyID ?? 0,
          companyJobPosts: [],
          createdBy,
          createdDate,
          description: params.formGroup.controls.jobDescription.value,
          industryID: params.formGroup.controls.industry.value ?? 0,
          isActive,
          isDeleted,
          jobPostBenefits,
          jobPostID: 0,
          jobPostLocations,
          jobPostQualifications,
          jobPostSkills: req_skills.concat(des_skills),
          jobTypeID: Number(params.formGroup.controls.jobType.value),
          joiningPeriod: Number(
            params.formGroup.controls.joiningPeriod.value ?? 0
          ),
          maxPay: Number(params.formGroup.controls.compensation.value),
          minPay: 0,
          modeOfWork: Number(params.formGroup.controls.workPlace.value),
          modifiedBy: createdBy,
          modifiedDate: createdDate,
          payScalePeriod: Number(
            params.formGroup.controls.payScalePeriod.value
          ),
          poc: params.formGroup.controls.pointOfContact.value,
          rounds: params.formGroup.controls.interviewRound.value,
          status: params.formGroup.controls.status.value,
          title: params.formGroup.controls.jobTitle.value,
          userID: user?.userID ?? 0,
        } as IJobPost;

        return data;
      })
    );
  }

  getUpdateJobPostPayload(params: IUpdateJobPostParams) {
    return this.store.pipe(
      select(selectLoggedInUser),
      filter((user: any) => !!user),
      take(1),
      map((user: ICurrentUser) => {
        const modifiedBy = 'SYSTEM';
        const modifiedDate = new Date();

        let payload = {
          jobPostID: params.jobPostData.jobPostID,
          companyID: params.jobPostData.companyID,
          userID: user.userID,
          jobPostHeader: null,
          jobPostBasicDetails: null,
          jobPostLocations: [],
          jobPostQualifications: [],
          jobPostSkills: [],
          jobPostBenefits: [],
          modifiedObjectNames: [params.editedSection],
        } as IEditJobPost;

        switch (params.editedSection) {
          case EditJobModalTypes.JobPostBasicDetails: {
            payload = {
              ...payload,
              jobPostBasicDetails: {
                jobPostID: params.jobPostData.jobPostID,
                industryID: params.formGroup.controls.industry.value,
                jobTypeID: params.formGroup.controls.jobType.value,
                maxPay: params.formGroup.controls.compensation.value,
                // minPay: params.jobPostData.minPay,
                rounds: params.formGroup.controls.interviewRound.value,
                payScalePeriod: params.formGroup.controls.payScalePeriod.value,
                joiningPeriod: params.formGroup.controls.joiningPeriod.value,
                aboutCompany: params.formGroup.controls.aboutCompany.value,
                modeOfWork: params.formGroup.controls.workPlace.value,
                poc: params.formGroup.controls.pointOfContact.value,
                modifiedBy,
                modifiedDate,
              } as IEditJobPostBasicDetails,
            };
            break;
          }
          case EditJobModalTypes.JobPostHeader: {
            payload = {
              ...payload,
              jobPostHeader: {
                jobPostID: params.jobPostData.jobPostID,
                title: params.formGroup.controls.jobTitle.value,
                status: params.formGroup.controls.status.value,
                description: params.formGroup.controls.jobDescription.value,
                modifiedBy,
                modifiedDate,
              } as IEditJobPostHeader,
            };
            break;
          }
          case EditJobModalTypes.JobPostLocation: {
            const jobPostLocation = params.jobPostData.jobPostLocations.find(
              (f) =>
                f.countryID === params.locationControls.country.value &&
                f.stateID === params.locationControls.state.value &&
                f.cityID === params.locationControls.city.value
            );

            let jobPostLocationID = jobPostLocation?.jobPostLocationID ?? 0;
            let locationID = jobPostLocation?.locationID ?? 0;

            if (
              (jobPostLocationID === 0 || locationID == 0) &&
              params.currentUpdateData
            ) {
              jobPostLocationID = params.currentUpdateData.jobPostLocationID;
              locationID = params.currentUpdateData.locationID;
            }

            const loc = {
              jobPostID: params.jobPostData.jobPostID,
              jobPostLocationID,
              locationID: params.currentUpdateData?.locationID ?? 0,
              countryID: params.locationControls.country.value,
              stateID: params.locationControls.state.value,
              cityID: params.locationControls.city.value,
            } as IEditJobPostLocation;

            payload = {
              ...payload,
              jobPostLocations: [loc],
            };
            break;
          }
          case EditJobModalTypes.JobPostQualification: {
            let jobPostQualificationID =
              params.jobPostData.jobPostQualifications.find(
                (f) =>
                  f.qualificationID ===
                  params.qualificationControls.qualification.value &&
                  f.specializationID ===
                  params.qualificationControls.specialization.value
              )?.jobPostQualificationID ?? 0;

            if (jobPostQualificationID === 0 && params.currentUpdateData) {
              jobPostQualificationID =
                params.currentUpdateData.jobPostQualificationID;
            }

            const qualification = {
              modifiedBy: 'system',
              modifiedDate: new Date(),
              isActive: true,
              isDeleted: false,
              jobPostQualificationID,
              qualificationID: params.qualificationControls.qualification.value,
              jobPostID: params.jobPostData.jobPostID,
              specializationID:
                params.qualificationControls.specialization.value,
              status: 'Active',
            } as IEditJobPostQualification;
            payload = {
              ...payload,
              jobPostQualifications: [qualification],
            };
            break;
          }
          case EditJobModalTypes.JobPostSkill: {
            const skillvalue = params.isRequiredSkill
              ? params.formGroup.controls.requiredSkills.value
              : params.formGroup.controls.desiredSkills.value;
            let jobSkillID =
              params.jobPostData.jobPostSkills.find(
                (f) =>
                  f.skillID === skillvalue &&
                  f.isRequired === params.isRequiredSkill
              )?.jobSkillID ?? 0;
            if (jobSkillID === 0 && params.currentUpdateData) {
              jobSkillID = params.currentUpdateData.jobSkillID;
            }
            const skill = {
              jobSkillID,
              jobPostID: params.jobPostData.jobPostID,
              skillID: params.isRequiredSkill
                ? params.formGroup.controls.requiredSkills.value
                : params.formGroup.controls.desiredSkills.value,
              yearsOfExperience: params.isRequiredSkill
                ? params.formGroup.controls.requiredExperience.value
                : params.formGroup.controls.desiredExperience.value,
              isRequired: params.isRequiredSkill,
            } as IJobPostSkill;
            payload = {
              ...payload,
              jobPostSkills: [skill],
            };
            break;
          }
          case EditJobModalTypes.JobPostBenefits: {
            const jobPostBenefits: IJobPostBenefit[] = [];
            params.formGroup.controls.jobBenefits.value?.map(
              (companyBenefitID) => {
                const jobPostBenefitID =
                  params.jobPostData.jobPostBenefits.find(
                    (f) => f.companyBenefitID === companyBenefitID
                  )?.jobPostBenefitID ?? 0;
                const benefit = {
                  createdBy: 'system',
                  createdDate: new Date(),
                  modifiedDate: new Date(),
                  modifiedBy: 'system',
                  isActive: true,
                  isDeleted: false,
                  jobPostBenefitID,
                  jobPostID: params.jobPostData.jobPostID,
                  companyBenefitID,
                } as unknown as IJobPostBenefit;
                jobPostBenefits.push(benefit);
              }
            );
            payload = {
              ...payload,
              jobPostBenefits,
            };
            break;
          }
        }
        return payload;
      })
    );
  }

  getLocationControls(countries: ICountry[]): IJobPostLocationControls {
    const loc_ctl: IJobPostLocationControls = {
      country: new FormControl(
        { value: null, disabled: false },
        { nonNullable: true }
      ),
      city: new FormControl(
        { value: null, disabled: false },
        { nonNullable: true }
      ),
      state: new FormControl(
        { value: null, disabled: false },
        { nonNullable: true }
      ),
      countryOptions: [...(countries.filter((c) => c.isActive)?.sort() ?? [])],
      stateOptions: [],
      cityOptions: [],
    };
    loc_ctl.country.setValidators([Validators.required]);
    loc_ctl.city.setValidators([Validators.required]);
    loc_ctl.state.setValidators([Validators.required]);
    return loc_ctl;
  }

  getQualificationControls(
    qualificationOptions: IQualification[]
  ): IJobPostQualificationControls {
    const quali_ctrl: IJobPostQualificationControls = {
      qualification: new FormControl(
        { value: null, disabled: false },
        { nonNullable: true }
      ),
      specialization: new FormControl(
        { value: null, disabled: false },
        { nonNullable: true }
      ),
      qualificationOptions,
      specializationOptions: [],
    };
    return quali_ctrl;
  }

  getQulaificationsPayload(qualifications: IJobPostQualificationControls[]) {
    return qualifications
      .filter(
        (f) =>
          f.qualification.value &&
          f.qualification.value !== 0 &&
          f.specialization.value &&
          f.specialization.value !== 0
      )
      .map((q) => {
        return {
          createdBy: 'SYSTEM',
          createdDate: new Date(),
          isActive: true,
          isDeleted: false,
          jobPostID: 0,
          jobPostQualificationID: 0,
          modifiedBy: 'SYSTEM',
          modifiedDate: new Date(),
          qualificationID: Number(q.qualification.value),
          specializationID: Number(q.specialization.value),
          status: 'Active',
        } as IJobPostQualification;
      });
  }

  getBenefitsPayload(
    formGroup: FormGroup<IJobPostFormGroup>
  ): IJobPostBenefit[] {
    return (
      formGroup.controls.jobBenefits.value?.map((benefitID) => {
        return {
          companyBenefitID: Number(benefitID),
          createdBy: 'SYSTEM',
          createdDate: new Date(),
          isActive: true,
          isDeleted: false,
          jobPostBenefitID: 0,
          jobPostID: 0,
          modifiedBy: 'SYSTEM',
          modifiedDate: new Date(),
        } as IJobPostBenefit;
      }) ?? []
    );
  }

  getSkillsPayload(
    reqSkillSelectionList: ISkill[],
    isRequired: boolean
  ): IJobPostSkill[] {
    return reqSkillSelectionList.map((skill) => {
      return {
        jobSkillID: 0,
        jobPostID: 0,
        skillID: skill.skillID,
        yearsOfExperience: skill.experience,
        isRequired,
      } as IJobPostSkill;
    });
  }

  getPayScalePeriodMasterData(): IPayscalePeriod[] {
    return Object.values(payScalePeriod)
      .filter((f) => Number(f) || f === '0')
      .map((index: any) => {
        return {
          payscaleType: payScalePeriod[index],
          payscaleCode: index,
        } as IPayscalePeriod;
      });
  }

  getJoiningPeriodMasterData(): IJoiningPeriod[] {
    return Object.values(joiningPeriod)
      .filter((f) => Number(f) || f === '0')
      .map((index: any) => {
        return {
          joiningType: joiningPeriod[index],
          joiningCode: index,
        } as IJoiningPeriod;
      });
  }

  getWorkPlaceMasterData(): IWorkplace[] {
    return Object.values(workPlace)
      .filter((f) => Number(f) || f === '0')
      .map((index: any) => {
        return {
          workplaceType: workPlace[index],
          workplaceCode: index,
        } as IWorkplace;
      });
  }

  getSkillOptionsMasterData(): ISkill[] {
    return Object.keys(skills)
      .filter((f) => Number(f) || f === '0')
      .map((index: any) => {
        return {
          skillName: skills[index],
          skillID: Number(index),
        } as ISkill;
      });
  }

  createJobPost(requestPayload: IJobPost) {
    const url = `${environment.aggBaseUrl}/JobPosting/create`;
    return this.http.post<any>(url, requestPayload);
  }

  // updateJobPost(requestPayload: any, editedSection: string) {
  updateJobPost(requestPayload: any) {
    const url = `${environment.aggBaseUrl}/JobPosting/updatejob?jobPostID=${requestPayload?.jobPostID}`;
    // const payload = {
    //   ...requestPayload,
    //   modifiedObjectNames: [editedSection],
    // };
    return this.http.put<any>(url, requestPayload);
  }

  changeJobStatus(newStatus: IUpdateJobStatus) {
    const url = `${environment.aggBaseUrl}/JobPosting/changejobpoststatus`;
    return this.http.post<any>(url, newStatus);
  }

  getCompanyId() {
    let loginData: any = localStorage.getItem('loginData');
    if (loginData)
      loginData = JSON.parse(loginData);
    return loginData?.companyID || null;
  }

  getJobPostByCompanyId(CompanyId: number): Observable<TJobPostNewResponse[]> {
    const url = `${environment.aggBaseUrl}/JobPosting/getjobsdashboard?CompanyId=${CompanyId}`;
    return this.http.get<TJobPostNewResponse[]>(url);
    // let data: IJobPostNewResponse[] = [
    //   {
    //     companyID: 173,
    //     jobPostID: 184,
    //     title: 'test title',
    //     hiringManagerID: 329,
    //     hiringManagerFullName: 'test test',
    //     candidateInPipeline: 0,
    //     daysOpened: 5,
    //     candidatesInterviewed: 0,
    //     jobPostLocations: 'hyd',
    //     status: 'Drafted',
    //   },
    //   {
    //     companyID: 173,
    //     jobPostID: 186,
    //     title: 'test@12',
    //     hiringManagerID: 329,
    //     hiringManagerFullName: 'test test',
    //     candidateInPipeline: 0,
    //     daysOpened: 4,
    //     candidatesInterviewed: 0,
    //     jobPostLocations: 'hyd',
    //     status: 'Drafted',
    //   },
    //   {
    //     companyID: 173,
    //     jobPostID: 192,
    //     title: 'Mendix dev 1',
    //     hiringManagerID: 329,
    //     hiringManagerFullName: 'test test',
    //     candidateInPipeline: 0,
    //     daysOpened: 0,
    //     candidatesInterviewed: 0,
    //     jobPostLocations: 'hyd',
    //     status: 'Active',
    //   },
    //   {
    //     companyID: 173,
    //     jobPostID: 193,
    //     title: 'Html dev 124',
    //     hiringManagerID: 329,
    //     hiringManagerFullName: 'test test',
    //     candidateInPipeline: 0,
    //     daysOpened: 0,
    //     candidatesInterviewed: 0,
    //     jobPostLocations: 'hyd',
    //     status: 'Active',
    //   },
    // ];
    // return of(data);
  }

  // getJobPostByJobPostId(jobPostID: number): Observable<IJobPostNewResponse> {
  getJobPostByJobPostId(jobPostID: number): Observable<TJobPostDetailView> {
    const url = `${environment.aggBaseUrl}/JobPosting/getbypostingid`;
    return this.http.get<TJobPostDetailView>(url, { params: { jobPostID } });
    // const jobPostDataResponse: IJobPostDetailView = {
    //   companyID: 158,
    //   jobPostID: 1,
    //   jobPostCode: 1,
    //   description: 'TEST JOB 1',
    //   payScalePeriod: 10,
    //   joiningPeriod: 100,
    //   industryID: 1,
    //   jobTypeID: 1,
    //   status: 'ACTIVE',
    //   aboutCompany: 'GOOD COMPANY',
    //   title: 'Web Developer',
    //   userID: 271,
    //   minPay: 25000,
    //   maxPay: 45000,
    //   modeOfWork: 1,
    //   poc: 271,
    //   rounds: 1,
    //   departmentID: 1,
    //   compensation: 45000,
    //   expiryDate: new Date('2023-12-30T08:44:05.061644Z'),
    //   isDraftJob: false,
    //   isAutomatic: false,
    //   requirement: 0,
    //   jobPostQualifications: [
    //     {
    //       jobPostQualificationID: 1,
    //       qualificationID: 1,
    //       jobPostID: 1,
    //       specializationID: 1,
    //       status: 'Active',
    //     },
    //   ],
    //   jobPostBenefits: [
    //     {
    //       jobPostBenefitID: 1,
    //       jobPostID: 1,
    //       companyBenefitID: 119,
    //     },
    //   ],
    //   jobPostLocations: [
    //     {
    //       jobPostID: 1,
    //       jobPostLocationID: 1,
    //       locationID: 220,
    //       countryID: 101,
    //       stateID: 1,
    //       cityID: 3,
    //       zipCode: '201301',
    //     },
    //   ],
    //   jobPostSkills: [
    //     {
    //       jobSkillID: 1,
    //       jobPostID: 1,
    //       skillID: 2,
    //       yearsOfExperience: 8,
    //       isRequired: true,
    //     },
    //     {
    //       jobSkillID: 2,
    //       jobPostID: 1,
    //       skillID: 3,
    //       yearsOfExperience: 18,
    //       isRequired: true,
    //     },
    //   ],
    //   jobPostInterviewDetails: [
    //     {
    //       jobPostInterviewDetailID: 1,
    //       jobPostID: 1,
    //       round: 1,
    //       interviewType: 1,
    //       interviewingType: null,
    //       interviewingRole: 1,
    //       interviewerCount: 1,
    //       interviewerExperence: 5,
    //       includeExternalInterviewer: false,
    //       botInterviewTopic: null,
    //       botInterviewLevel: null,
    //       botInterviewOptions: null,
    //       botInterviewTotalQuestion: null,
    //       botInterviewQualifyingMarks: null,
    //       communication: 5,
    //       technicalAbilty: 5,
    //       attitude: 5,
    //       appearance: 5,
    //       presentation: 5,
    //     },
    //   ],
    // };
    // return of(jobPostDataResponse);
  }

  getJobPostByJobPostIdClient(jobPostID: number): Observable<TJobPostDetailView> {
    const url = `${environment.aggBaseUrl}/JobPosting/getByPublicPostingId`;
    return this.http.get<TJobPostDetailView>(url, { params: { jobPostID } });

  }

  getCurrentCompany() {
    let localData: any = localStorage.getItem('hiperbrains-state');
    localData = JSON.parse(localData)
    return localData?.core?.companies.currentCompany;
  }

  getCandidateDataById(candidateId: number): Observable<CandidatePayload> {
    const url = `${environment.aggBaseUrl}/Candidate/getprofile?userID=${candidateId}`;
    return this.http.get<CandidatePayload>(url);
  }


  scheduleInterview(payload: any) {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/createV2`;
    return this.http.post<CandidatePayload>(url, payload);
  }


  deleteLocation(jobPostLocationID: number) {
    const url = `${environment.aggBaseUrl}/JobPosting/deletelocation?jobPostLocationID=${jobPostLocationID}`;
    return this.http.delete<boolean>(url);
  }

  deleteQualification(jobPostQualificationID: number) {
    const url = `${environment.aggBaseUrl}/JobPosting/deletequalification?jobPostQualificationID=${jobPostQualificationID}`;
    return this.http.delete<boolean>(url);
  }

  deleteBenefit(jobPostBenefitID: number) {
    const url = `${environment.aggBaseUrl}/JobPosting/deletebenefit?jobPostBenefitID=${jobPostBenefitID}`;
    return this.http.delete<boolean>(url);
  }

  deleteSkill(jopPostSkillID: number) {
    const url = `${environment.aggBaseUrl}/JobPosting/deleteskill?jopPostSkillID=${jopPostSkillID}`;
    return this.http.delete<boolean>(url);
  }

  deleteJobPost(jobPostID: number) {
    const url = `${environment.aggBaseUrl}/JobPosting/delete?jobPostID=${jobPostID}`;
    return this.http.delete<any>(url);
  }

  checkCreditSufficient(companyCode: string, featureCode: string = 'CREATEJOB') {
    const url = `${environment.aggBaseUrl}/Payment/checksufficientcreditpoints?featureCode=${featureCode}&companyCode=${companyCode}`;
    return this.http.get<any>(url);
  }

  getjobsdashboard(filterParams: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/JobPosting/getjobsdashboard`, filterParams);
  }

  getjobsummary(filterParams: any) {
    return this.http.post<any>(`${environment.aggBaseUrl}/JobPosting/getjobsummary`, filterParams);
  }

  getinterviewsforjobpost(jobPostID: number){
    return this.http.get<any>(`${environment.aggBaseUrl}/JobPosting/getinterviewsforjobpost?jobPostID=${jobPostID}`);
  }

}

export type TJobPosts = Prettier<DataResponseType<IJobPostNewResponse[]>>;
export type TJobPostDetailView = Prettier<DataResponseType<IJobPostDetailView>>;
export type TJobPostNewResponse = Prettier<DataResponseType<IJobPostNewResponse>>;


