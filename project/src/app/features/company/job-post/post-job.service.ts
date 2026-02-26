import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { FormArray, FormControl, FormGroup, Validators } from '@angular/forms';
import { select, Store } from '@ngrx/store';
import { filter, take, Observable, map, of, catchError } from 'rxjs';
import { ICurrentUser } from '../../../core/interfaces/current-user';
import { CurrencyCode, interviewType, interviewingRole, interviewingType, joiningPeriod, payScalePeriod, skills, workPlace } from './enums/job-masters-enum';
import { selectLoggedInUser } from '../../../core/store/core.selectors';
import { IAppState } from '../../../core/store/core.state';
import { ICountry, IQualification } from '../../../shared/models/master-data.model';
import { EditJobModalTypes, RemoteLocationId } from './job-post-constants';
import {
  IEditJobPost, IJobPost, IJobPostBenefit, IJobPostFormGroup, IJobPostLocation, IJobPostLocationControls,
  IJobPostQualification, IJobPostQualificationControls, IJobPostSkill, IJoiningPeriod, IPayscalePeriod, ISkill,
  IWorkplace, IEditJobPostBasicDetails, IEditJobPostHeader, IEditJobPostLocation as IEditJobPostLocation, IEditJobPostQualification, ICreateJobPostParams, IUpdateJobPostParams, IJobPostInterviewDetails, IJobPostInterviewDetailsControls, IInterviewingType, IInterviewingRole, ICatagories, IInterviewTypes
} from './models/post-job.model';
import { environment } from '../../../../environments/environment';
import { catagories } from './enum/job-masters-enum';

@Injectable({
  providedIn: 'root'
})
export class PostJobService {

  constructor(private store: Store<IAppState>, private http: HttpClient) { }

  getJobPostFormGroup(jobPostData: IJobPost | null = null): FormGroup<IJobPostFormGroup> {
    // Calculate default expiry date (today + 30 days)
    const getDefaultExpiryDate = () => {
      const defaultDate = new Date();
      defaultDate.setDate(defaultDate.getDate() + 30);
      return defaultDate;
    };

    const defaultCurrency = this.normalizeCurrencyValue(jobPostData?.currency) ?? CurrencyCode.USD;
    return new FormGroup<IJobPostFormGroup>({
      jobTitle: new FormControl({ value: jobPostData ? jobPostData.title : '', disabled: false }, { nonNullable: true, validators: [Validators.required] }),
      jobType: new FormControl({ value: jobPostData ? jobPostData.jobTypeID : 0, disabled: false }, { nonNullable: false, validators: [Validators.required] }),
      currency: new FormControl({ value: defaultCurrency, disabled: false }, { nonNullable: true, validators: [Validators.required] }),
      compensationMin: new FormControl({ value: jobPostData ? jobPostData.minPay || 0 : 0, disabled: false }, { nonNullable: false, validators: [Validators.required, Validators.min(0)] }),
      compensationMax: new FormControl({ value: jobPostData ? jobPostData.maxPay || 0 : 0, disabled: false }, { nonNullable: false, validators: [Validators.required, Validators.min(0)] }),
      payScalePeriod: new FormControl({ value: jobPostData ? jobPostData.payScalePeriod : 0, disabled: false }, { nonNullable: true, validators: [Validators.required] }),
      joiningPeriod: new FormControl({ value: jobPostData ? jobPostData.joiningPeriod : null, disabled: false }, { nonNullable: false }),
      // isAutomatic: new FormControl({ value: jobPostData ? jobPostData.isAutomatic : false, disabled: false }, { nonNullable: true }),
      industry: new FormControl({ value: jobPostData ? jobPostData.industryID : 0, disabled: false }, { nonNullable: false, validators: [Validators.required] }),
      workPlace: new FormControl({ value: jobPostData ? jobPostData.modeOfWork : 1, disabled: false }, { nonNullable: false, validators: [Validators.required] }),
      pointOfContact: new FormControl({ value: jobPostData ? jobPostData?.poc : 0, disabled: false }, { nonNullable: true, validators: [] }),
      POCIDs: new FormControl({ value: jobPostData ? jobPostData?.POCIDs : [], disabled: false }, { nonNullable: true, validators: [] }),
      watcherIDs: new FormControl({ value: jobPostData ? jobPostData?.watcherIDs : [], disabled: false }, { nonNullable: true, validators: [] }),
      departmentID: new FormControl({ value: jobPostData ? jobPostData.departmentID : 0, disabled: false }, { nonNullable: true, validators: [Validators.required] }),
      expiryDate: new FormControl({ value: getDefaultExpiryDate(), disabled: false }, { nonNullable: false }),
      requirement: new FormControl({ value: jobPostData ? jobPostData.requirement : 1, disabled: false }, { nonNullable: true, validators: [Validators.required] }),
      jobDescription: new FormControl({ value: jobPostData ? jobPostData.description : '', disabled: false }, { nonNullable: true, validators: [Validators.required] }),
      status: new FormControl({ value: jobPostData ? jobPostData.status : '', disabled: false }, { nonNullable: true }),
      aboutCompany: new FormControl({ value: jobPostData ? jobPostData.aboutCompany : null, disabled: false }, { nonNullable: false }),
      companyCode: new FormControl({ value: jobPostData ? jobPostData.aboutCompany : null, disabled: false }, { nonNullable: false }),
      modeOfWork: new FormControl({ value: jobPostData ? jobPostData.modeOfWork : 0, disabled: false }, { nonNullable: true }),
      interviewRound: new FormControl({ value: jobPostData ? jobPostData?.rounds : 0, disabled: false }, { nonNullable: true }),
      isDraftJob: new FormControl({ value: jobPostData ? jobPostData.isDraftJob : false, disabled: false }, { nonNullable: true }),
      requiredSkills: new FormControl({ value: null, disabled: false }, { nonNullable: false }),
      requiredExperience: new FormControl({ value: 1, disabled: false }, { nonNullable: false }),
      requiredExperienceMonths: new FormControl({ value: 1, disabled: false }, { nonNullable: false }),
      desiredSkills: new FormControl({ value: null, disabled: false }, { nonNullable: false }),
      desiredExperience: new FormControl({ value: 1, disabled: false }, { nonNullable: false }),
      desiredExperienceMonths: new FormControl({ value: 1, disabled: false }, { nonNullable: false }),
      jobBenefits: new FormControl({ value: [], disabled: false }, { nonNullable: false }),
      IsVerifiedCandidate: new FormControl({ value: jobPostData ? jobPostData.IsVerifiedCandidate : false, disabled: false }, { nonNullable: false }),
      IsVerifiedExternalInterviewer: new FormControl({ value: jobPostData ? jobPostData.IsVerifiedExternalInterviewer : false, disabled: false }, { nonNullable: false }),
    });
  }

  getJobPostInterviewDetailsFormGroup(jobPostIntData: IJobPostInterviewDetails | null = null): FormGroup<IJobPostInterviewDetailsControls> {
    return new FormGroup<IJobPostInterviewDetailsControls>({
      round: new FormControl({ value: jobPostIntData ? jobPostIntData.round : 1, disabled: false }, { nonNullable: true }),
      interviewType: new FormControl({ value: jobPostIntData ? jobPostIntData.interviewType : 0, disabled: false }, { nonNullable: true, validators: [Validators.required] }),
      interviewingType: new FormControl({ value: jobPostIntData ? jobPostIntData.interviewingType : null, disabled: false }, { nonNullable: false, validators: [Validators.required] }),
      interviewingRole: new FormControl({ value: jobPostIntData ? jobPostIntData.interviewingRole : null, disabled: false }, { nonNullable: false }),
      jobPostInterviewDetailID: new FormControl({ value: jobPostIntData ? jobPostIntData.jobPostInterviewDetailID : 0, disabled: false }, { nonNullable: false }),
      // interviewerCount: new FormControl({value: jobPostIntData ? jobPostIntData.interviewerCount : null, disabled: false}, {nonNullable: false}),
      interviewerExperence: new FormControl({ value: jobPostIntData ? jobPostIntData.interviewerExperence : null, disabled: false }, { nonNullable: false, validators: [] }),
      maxCandidatesAccept: new FormControl({ value: jobPostIntData ? jobPostIntData?.maxCandidatesAccept : null, disabled: false }, { nonNullable: false, validators: [] }),
      includeExternalInterviewer: new FormControl({ value: jobPostIntData ? jobPostIntData.includeExternalInterviewer : null, disabled: false }, { nonNullable: false }),
      isAutomatic: new FormControl({ value: jobPostIntData ? jobPostIntData.isAutomatic : false, disabled: false }, { nonNullable: false }),
      byPassSkillSet: new FormControl({ value: jobPostIntData ? jobPostIntData.byPassSkillSet : false, disabled: false }, { nonNullable: false }),
      isFacialTracking: new FormControl({ value: jobPostIntData ? jobPostIntData.isFacialTracking : false, disabled: false }, { nonNullable: false }),
      botInterviewTopic: new FormControl({value: jobPostIntData ? jobPostIntData.botInterviewTopic : null, disabled: false}, {nonNullable: false}),
      botInterviewLevel: new FormControl({value: jobPostIntData ? jobPostIntData.botInterviewLevel : null, disabled: false}, {nonNullable: false}),
      botInterviewOptions: new FormControl({value: jobPostIntData ? jobPostIntData.botInterviewOptions : null, disabled: false}, {nonNullable: false}),
      botInterviewTotalQuestion: new FormControl({value: jobPostIntData ? jobPostIntData.botInterviewTotalQuestion : null, disabled: false}, {nonNullable: false}),
      botInterviewQualifyingMarks: new FormControl({value: jobPostIntData ? jobPostIntData.botInterviewQualifyingMarks : null, disabled: false}, {nonNullable: false}),
      botInterviewTotalMarks: new FormControl({value: jobPostIntData ? jobPostIntData.botInterviewTotalMarks : null, disabled: false}, {nonNullable: false}),
      communication: new FormControl({ value: jobPostIntData ? jobPostIntData.communication : null, disabled: false }, { nonNullable: false }),
      technicalAbilty: new FormControl({ value: jobPostIntData ? jobPostIntData.technicalAbilty : null, disabled: false }, { nonNullable: false }),
      attitude: new FormControl({ value: jobPostIntData ? jobPostIntData.attitude : null, disabled: false }, { nonNullable: false }),
      appearance: new FormControl({ value: jobPostIntData ? jobPostIntData.appearance : null, disabled: false }, { nonNullable: false }),
      presentation: new FormControl({ value: jobPostIntData ? jobPostIntData.presentation : null, disabled: false }, { nonNullable: false }),
      interviewRoundSkills: new FormArray([]),
      jobPostBotInterviewRoundSkillDetails: new FormArray([]),
      IsVerifiedExternalInterviewer: new FormControl({ value: jobPostIntData ? jobPostIntData.IsVerifiedExternalInterviewer : null, disabled: false }, { nonNullable: false }),
      internalInterviewerIds: new FormControl({ value: jobPostIntData ? jobPostIntData?.internalInterviewerIds : [], disabled: false }, { nonNullable: true, validators: [] }),
      hourlyRate: new FormControl({ value: jobPostIntData ? jobPostIntData.hourlyRate : null, disabled: false }, { nonNullable: false }),
      difficultyLevels: new FormControl(
        {
          value: jobPostIntData?.difficultyLevels ?? null,
          disabled: false
        },
        { nonNullable: false }
      ),
      isCodeTest: new FormControl({ value: jobPostIntData?.isCodeTest ?? false, disabled: false }, { nonNullable: false }),
      codingInterviewTime: new FormControl({ value: jobPostIntData?.codingInterviewTime ?? null, disabled: false }, { nonNullable: false }),
      codingTestPassPercentage: new FormControl({ value: jobPostIntData?.codingTestPassPercentage ?? null, disabled: false }, { nonNullable: false }),
      codingTestAttempts: new FormControl({ value: jobPostIntData?.codingTestAttempts ?? null, disabled: false }, { nonNullable: false }),
      telephonicInterviewQuestions: new FormControl({ value: jobPostIntData?.telephonicInterviewQuestions ?? null, disabled: false }, { nonNullable: false }),
      welcomeInterviewMessage: new FormControl({ value: jobPostIntData?.welcomeInterviewMessage ?? null, disabled: false }, { nonNullable: false })
    });
  }

  getCreateJobPostPayload(params: ICreateJobPostParams, CompanyID: number | null): Observable<IJobPost> {
    return this.store.pipe(
      select(selectLoggedInUser),
      filter((user: any) => !!user),
      take(1),
      map((user: ICurrentUser) => {
        const createdBy = user.email || 'SYSTEM';
        const createdDate = new Date();
        const isActive = true;
        const isDeleted = false;

        const req_skills = this.getSkillsPayload(params.reqSkillSelectionList, true);

        const des_skills = this.getSkillsPayload(params.desSkillSelectionList, false);

        const jobPostBenefits: IJobPostBenefit[] = this.getBenefitsPayload(params.formGroup);

        const jobPostLocations: any[] = params.formGroup.controls.workPlace.value === RemoteLocationId
          ? []
          : (params.locations || []).map((l: any) => ({
            jobPostID: l?.jobPostID || 0,
            countryID: l?.countryID || null,
            stateID: l?.stateID || null,
            cityID: l?.cityID || null,
            streetAddress: l?.streetAddress || null,
            zipCode: l?.zipCode || ""
          }));

        const jobPostQualifications: IJobPostQualification[] = this.getQulaificationsPayload(params.qualifications);
        const jobPostInterviewDetails: any[] = this.getJobPostInterviewDetailsPayload(params.jobPostInterviewDetails);
        jobPostInterviewDetails.forEach(val => {
          val.jobPostInterviewRoundSkillDetails = val.interviewingType == 'Technical' ? val.interviewRoundSkills : []
          if (val.jobPostInterviewRoundSkillDetails.length > 0) {
            val.jobPostInterviewRoundSkillDetails.forEach((skill: any) => {
              skill.candidateRelativeExperience = skill.candRelExperience;
              skill.interviewerRelativeExperience = skill.intRelExp;
              skill.isActive = true;
              skill.isDeleted = false;
              // skill.isRequired = skill.isRequired;
              skill.jobPostInterviewRoundSkillDetailsID = 0;
              skill.jobPostInterviewDetailID = 0;
              delete skill.jobPostInterviewerSkillID;
              delete skill.candRelExperience;
              delete skill.intRelExp;
            })
          }
          delete val.interviewRoundSkills;
        })
        const companyJobPosts = [{
          companyJobPostID: 0,
          companyID: CompanyID,
          jobPostID: 0
        }];

        const data = {
          //   companyID: user?.companyID ?? 0,
          companyID: CompanyID ?? 0,
          jobPostID: 0,
          description: params.formGroup.controls.jobDescription.value || null,
          payScalePeriod: Number(params.formGroup.controls.payScalePeriod.value),
          joiningPeriod: Number(params.formGroup.controls.joiningPeriod.value ?? 0),
          industryID: Number(params.formGroup.controls.industry?.value) || null,
          jobTypeID: Number(params.formGroup.controls.jobType.value) || null,
          status: params.formGroup.controls.status.value,
          aboutCompany: params.formGroup.controls.aboutCompany.value || null,
          title: params.formGroup.controls.jobTitle.value,
          userID: user?.userID ?? 0,
          minPay: Number(params.formGroup.controls.compensationMin.value) || 0,
          maxPay: Number(params.formGroup.controls.compensationMax.value) || 0,
          modeOfWork: Number(params.formGroup.controls.workPlace.value) ?? 0,
          poc: Number(params.formGroup.controls.pointOfContact.value) || user?.userID,
          POCIDs: params.formGroup.controls.POCIDs.value || [],
          watcherIDs: params.formGroup.controls.watcherIDs.value || [],
          rounds: Number(params.formGroup.controls.interviewRound.value) || null,

          departmentID: Number(params.formGroup.controls.departmentID?.value) || null,
          currency: this.normalizeCurrencyValue(params.formGroup.controls.currency?.value) ?? CurrencyCode.USD,
          expiryDate: params.formGroup.controls.expiryDate.value,
          isDraftJob: Boolean(params.formGroup.controls.isDraftJob.value),
          // isAutomatic: Boolean(params.formGroup.controls.isAutomatic.value),
          requirement: Number(params.formGroup.controls.requirement.value) || 1,
          companyCode: params.formGroup.controls.companyCode.value ?? '',  //Need to handle in login
          // companyCode: "admin12543",
          IsVerifiedCandidate: params.formGroup.controls.IsVerifiedCandidate.value || false,

          jobPostQualifications,
          jobPostBenefits,
          jobPostLocations,
          companyJobPosts,
          jobPostSkills: req_skills.concat(des_skills),
          jobPostInterviewDetails,

          createdBy,
          createdDate,
          modifiedBy: createdBy,
          modifiedDate: createdDate,
          isActive,
          isDeleted,
        } as IJobPost;


        return data;
      })
    )
  }

  private normalizeCurrencyValue(currency: string | null | undefined): CurrencyCode | null {
    if (!currency) {
      return null;
    }
    const normalized = currency.toString().toUpperCase();
    switch (normalized) {
      case '1':
      case CurrencyCode.USD:
        return CurrencyCode.USD;
      case '2':
      case CurrencyCode.INR:
        return CurrencyCode.INR;
      case '3':
      case CurrencyCode.AED:
        return CurrencyCode.AED;
      default:
        return null;
    }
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
          modifiedObjectNames: [params.editedSection]
        } as IEditJobPost;

        switch (params.editedSection) {
          case EditJobModalTypes.JobPostBasicDetails:
            {
              payload = {
                ...payload,
                jobPostBasicDetails: {
                  jobPostID: params.jobPostData.jobPostID,
                  industryID: params.formGroup.controls.industry.value,
                  jobTypeID: params.formGroup.controls.jobType.value,
                  maxPay: params.formGroup.controls.compensationMax.value,
                  minPay: params.formGroup.controls.compensationMin.value,
                  rounds: params.formGroup.controls.interviewRound.value,
                  payScalePeriod: params.formGroup.controls.payScalePeriod.value,
                  joiningPeriod: params.formGroup.controls.joiningPeriod.value,
                  aboutCompany: params.formGroup.controls.aboutCompany.value,
                  modeOfWork: params.formGroup.controls.workPlace.value,
                  poc: Number(params.formGroup.controls.pointOfContact.value),
                  modifiedBy,
                  modifiedDate
                } as IEditJobPostBasicDetails
              }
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
                modifiedDate
              } as IEditJobPostHeader
            }
            break;
          }
          case EditJobModalTypes.JobPostLocation: {
            const jobPostLocation = params.jobPostData.jobPostLocations.find(f =>
              f.countryID === params.locationControls.country.value &&
              f.stateID === params.locationControls.state.value &&
              f.cityID === params.locationControls.city.value
            );

            let jobPostLocationID = jobPostLocation?.jobPostLocationID ?? 0;
            let locationID = jobPostLocation?.locationID ?? 0;

            if ((jobPostLocationID === 0 || locationID == 0) && params.currentUpdateData) {
              jobPostLocationID = params.currentUpdateData.jobPostLocationID;
              locationID = params.currentUpdateData.locationID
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
              jobPostLocations: [loc]
            }
            break;
          }
          case EditJobModalTypes.JobPostQualification: {
            let jobPostQualificationID = params.jobPostData.jobPostQualifications.find(f =>
              f.qualificationID === params.qualificationControls.qualification.value &&
              f.specializationID === params.qualificationControls.specialization.value
            )?.jobPostQualificationID ?? 0;

            if (jobPostQualificationID === 0 && params.currentUpdateData) {
              jobPostQualificationID = params.currentUpdateData.jobPostQualificationID;
            }

            const qualification = {
              createdBy: params.jobPostData.createdBy,
              createdDate: params.jobPostData.createdDate,
              modifiedBy: 'system',
              modifiedDate: new Date(),
              isActive: true,
              isDeleted: false,
              jobPostQualificationID,
              qualificationID: params.qualificationControls.qualification.value,
              jobPostID: params.jobPostData.jobPostID,
              specializationID: params.qualificationControls.specialization.value,
              status: 'Active'
            } as IEditJobPostQualification;
            payload = {
              ...payload,
              jobPostQualifications: [qualification]
            }
            break;
          }
          case EditJobModalTypes.JobPostSkill: {
            const skillvalue = params.isRequiredSkill ? params.formGroup.controls.requiredSkills.value : params.formGroup.controls.desiredSkills.value;
            let jobSkillID = params.jobPostData.jobPostSkills.find(f => f.skillID === skillvalue && f.isRequired === params.isRequiredSkill)?.jobSkillID ?? 0;
            if (jobSkillID === 0 && params.currentUpdateData) {
              jobSkillID = params.currentUpdateData.jobSkillID;
            }
            const skill = {
              jobSkillID,
              jobPostID: params.jobPostData.jobPostID,
              skillID: params.isRequiredSkill ? params.formGroup.controls.requiredSkills.value : params.formGroup.controls.desiredSkills.value,
              yearsOfExperience: params.isRequiredSkill ? params.formGroup.controls.requiredExperience.value : params.formGroup.controls.desiredExperience.value,
              isRequired: params.isRequiredSkill
            } as IJobPostSkill;
            payload = {
              ...payload,
              jobPostSkills: [skill]
            }
            break;
          }
          case EditJobModalTypes.JobPostBenefits: {
            const jobPostBenefits: IJobPostBenefit[] = [];
            params.formGroup.controls.jobBenefits.value?.map(companyBenefitID => {
              const jobPostBenefitID = params.jobPostData.jobPostBenefits.find(f => f.companyBenefitID === companyBenefitID)?.jobPostBenefitID ?? 0;
              const benefit = {
                createdBy: 'system',
                createdDate: new Date(),
                modifiedDate: new Date(),
                modifiedBy: 'system',
                isActive: true,
                isDeleted: false,
                jobPostBenefitID,
                jobPostID: params.jobPostData.jobPostID,
                companyBenefitID
              } as unknown as IJobPostBenefit;
              jobPostBenefits.push(benefit);
            });
            payload = {
              ...payload,
              jobPostBenefits
            }
            break;
          }
        }
        return payload;
      })
    )
  }

  getLocationControls(countries: ICountry[]): IJobPostLocationControls {
    const loc_ctl: IJobPostLocationControls = {
      country: new FormControl({ value: null, disabled: false }, { nonNullable: true }),
      city: new FormControl({ value: null, disabled: false }, { nonNullable: true }),
      state: new FormControl({ value: null, disabled: false }, { nonNullable: true }),
      streetAddress: new FormControl({ value: null, disabled: false }, { nonNullable: true }),
      zipCode: new FormControl({ value: null, disabled: false }, { nonNullable: true, updateOn: 'change' }),
      countryOptions: [...countries ?? []],
      stateOptions: [],
      cityOptions: []
    }
    loc_ctl.country.setValidators([Validators.required]);
    loc_ctl.city.setValidators([Validators.required]);
    loc_ctl.state.setValidators([Validators.required]);
    loc_ctl.streetAddress.setValidators([Validators.required]);
    loc_ctl.zipCode.setValidators(Validators.compose([Validators.minLength(5), Validators.maxLength(10), Validators.required]));
    return loc_ctl;
  }

  getQualificationControls(qualificationOptions: IQualification[]): IJobPostQualificationControls {
    const quali_ctrl: IJobPostQualificationControls = {
      qualification: new FormControl({ value: null, disabled: false }, { nonNullable: true }),
      specialization: new FormControl({ value: null, disabled: false }, { nonNullable: true }),
      qualificationOptions,
      specializationOptions: []
    };
    return quali_ctrl;
  }

  getQulaificationsPayload(qualifications: any[]) {
    return qualifications.filter(f => f.qualificationID && f.qualificationID !== 0)
      .map(q => {
        return {
          createdBy: 'SYSTEM',
          createdDate: new Date(),
          isActive: true,
          isDeleted: false,
          jobPostID: 0,
          jobPostQualificationID: 0,
          modifiedBy: 'SYSTEM',
          modifiedDate: new Date(),
          qualificationID: Number(q.qualificationID),
          specializationID: Number(q.specializationID) || null,
          status: 'Active'
        } as IJobPostQualification;
      });
  }

  getJobPostInterviewDetailsPayload(formGroup: IJobPostInterviewDetails[]) {
    return formGroup.map(j => {
      const interviewType = Number(j.interviewType) ?? 0;
      const isTelephonicInterview = interviewType === 5;
      return {
        jobPostInterviewDetailID: 0,
        jobPostID: 0,
        round: Number(j.round),
        interviewType: interviewType,
        interviewingType: isTelephonicInterview
          ? (j.interviewingType && j.interviewingType !== 'undefined' ? String(j.interviewingType) : 'HR')
          : (j.interviewingType && j.interviewingType !== 'undefined' ? String(j.interviewingType) : ''),
        interviewerExperence: Number(j.interviewerExperence) || 5,
        maxCandidatesAccept: Number(j.maxCandidatesAccept) || 0,
        includeExternalInterviewer: Boolean(j.includeExternalInterviewer),
        IsVerifiedExternalInterviewer: Boolean(j.IsVerifiedExternalInterviewer),
        isAutomatic: Boolean(j.isAutomatic) || false,
        byPassSkillSet: Boolean(j.byPassSkillSet) || false,
        isFacialTracking: Boolean(j.isFacialTracking) || false,

        botInterviewLevel: Number(j.botInterviewLevel) || null,
        botInterviewTopic: Number(j.botInterviewTopic) || null,
        botInterviewOptions: Number(j.botInterviewOptions) || null,
        botInterviewTotalQuestion: Math.ceil(Number(j.botInterviewTotalQuestion)) || null,
        botInterviewQualifyingMarks: Math.ceil(Number(j.botInterviewQualifyingMarks)) || null,
        botInterviewTotalMarks: Math.ceil(Number(j.botInterviewTotalMarks)) || null,
        jobPostBotInterviewRoundSkillDetails: j.jobPostBotInterviewRoundSkillDetails || [],
        communication: Number(j.communication) ?? 0,
        technicalAbilty: Number(j.technicalAbilty) ?? 0,
        attitude: Number(j.attitude) ?? 0,
        appearance: Number(j.appearance) ?? 0,
        presentation: Number(j.presentation) ?? 0,
        internalInterviewerIds: j.internalInterviewerIds || [],
        hourlyRate: j.includeExternalInterviewer ? (j.hourlyRate ?? 30) : 0,
        isCodeTest: Boolean(j.isCodeTest) || false,
        difficultyLevels: this.mapDifficultyLevels(j.difficultyLevels, j.interviewType),
        codingInterviewTime: j.codingInterviewTime ?? null,
        codingTestPassPercentage: j.codingTestPassPercentage ?? null,
        codingTestAttempts: j.codingTestAttempts ?? null,
        telephonicQuestions: isTelephonicInterview && j.telephonicInterviewQuestions && Array.isArray(j.telephonicInterviewQuestions)
          ? (() => {
              const welcomeMsg = j.welcomeInterviewMessage ?? null;
              return (j.telephonicInterviewQuestions as any[]).map((q: any) => {
                if (typeof q === 'string') {
                  try {
                    const parsed = JSON.parse(q);
                    return JSON.stringify({
                      questionID: parsed.questionID ?? null,
                      question: parsed.question ?? '',
                      answer: parsed.answer ?? '',
                      isDefault: parsed.isDefault ?? false,
                      timePerQuestion: parsed.timePerQuestion != null ? Number(parsed.timePerQuestion) : null,
                      welcomeInterviewMessage: welcomeMsg
                    });
                  } catch {
                    return JSON.stringify({ questionID: null, question: q, answer: '', isDefault: false, timePerQuestion: null, welcomeInterviewMessage: welcomeMsg });
                  }
                }
                const obj = {
                  questionID: q?.questionID ?? null,
                  question: (q?.question ?? '').trim(),
                  answer: (q?.answer ?? '').trim(),
                  isDefault: q?.isDefault ?? false,
                  timePerQuestion: q?.timePerQuestion != null ? Number(q.timePerQuestion) : null,
                  welcomeInterviewMessage: welcomeMsg
                };
                return obj.question ? JSON.stringify(obj) : null;
              }).filter((s: string | null): s is string => s != null && s !== '');
            })()
          : null,
        welcomeInterviewMessage: isTelephonicInterview ? (j.welcomeInterviewMessage ?? null) : undefined,
        relevantSkillsForRound: j.relevantSkillsForRound || [],
        interviewRoundSkills: (j.interviewRoundSkills || []).map(x => {
          return {
            jobPostInterviewerSkillID: 0,
            jobPostInterviewDetailID: 0,
            skillID: x.skillID,
            candRelExperience: x.candRelExperience || 0,
            intRelExp: x.intRelExp || 0,
            isMandatory: x.isMandatory || false,
            isRequired: x.isRequired || false
          }
        })
      } as IJobPostInterviewDetails;
    });
  }

  getBenefitsPayload(formGroup: FormGroup<IJobPostFormGroup>): IJobPostBenefit[] {
    const selectedBenefits = formGroup.controls.jobBenefits.value;
    //console.log('Selected Benefits payload', selectedBenefits);
    
    // Ensure selectedBenefits is an array before calling map
    if (!selectedBenefits || !Array.isArray(selectedBenefits)) {
      return [];
    }
    
    return selectedBenefits.map(benefitID => {
      return {
        companyBenefitID: Number(benefitID),
        createdBy: 'SYSTEM',
        createdDate: new Date(),
        isActive: true,
        isDeleted: false,
        jobPostBenefitID: 0,
        jobPostID: 0,
        modifiedBy: 'SYSTEM',
        modifiedDate: new Date()
      } as IJobPostBenefit
    });
  }

  getSkillsPayload(reqSkillSelectionList: ISkill[], isRequired: boolean): any[] {
    return reqSkillSelectionList.map(skill => {
      const skillID = skill.skillID || 0;
      const skillName = skill.skillName || '';
      const payload: any = {
        jobSkillID: 0,
        jobPostID: 0,
        skillID: skillID > 0 ? skillID : 0,
        yearsOfExperience: skill.experience,
        isRequired
      };
      if (!skillID || skillID === 0) {
        payload.skillName = skillName;
      } else if (skillName) {
        payload.skillName = skillName;
      }
      
      return payload;
    });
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
          skillID: Number(index)
        } as ISkill
      });
  }

  getCatagoriesMasterData(): ICatagories[] {
    return Object.keys(catagories).filter(f => Number(f) || f === '0')
      .map((index: any) => {
        return {
          catagoriesType: catagories[index],
          catagoriesCode: index
        } as ICatagories
      });
  }

  getInterviewTypesMasterData(): IInterviewTypes[] {
    return Object.keys(interviewType).filter(f => Number(f) || f === '0')
      .map((index: any) => {
        return {
          interviewType: interviewType[index],
          interviewTypeCode: index
        } as IInterviewTypes
      });
  }

  getInterviewingTypesMasterData(): IInterviewingType[] {
    return Object.keys(interviewingType).filter(f => Number(f) || f === '0')
      .map((index: any) => {
        return {
          interviewingType: interviewingType[index],
          interviewingTypeCode: index
        } as IInterviewingType
      });
  }

  getInterviewingRolesMasterData(): IInterviewingRole[] {
    return Object.keys(interviewingRole).filter(f => Number(f) || f === '0')
      .map((index: any) => {
        return {
          interviewingRoleType: interviewingRole[index],
          interviewingRoleTypeCode: index
        } as IInterviewingRole
      });
  }

  createJobPost(requestPayload: any) {
    const url = `${environment.aggBaseUrl}/JobPosting/create`;
    return this.http.post<any>(url, requestPayload);
  }

  updateJobPost(requestPayload: IEditJobPost, editedSection: string) {
    const url = `${environment.aggBaseUrl}/JobPosting/update`;
    const payload = {
      ...requestPayload,
      modifiedObjectNames: [editedSection]
    }
    return this.http.put<any>(url, payload);
  }

  getJobPostByCompanyId(companyId: number): Observable<IJobPost[]> {
    const url = `${environment.aggBaseUrl}/JobPosting/getbycompanyid`;
    return this.http.get<IJobPost[]>(url, { params: { companyId } });
  }

  getJobPostByJobPostId(jobPostID: number): Observable<IJobPost> {
    const url = `${environment.aggBaseUrl}/JobPosting/getbypostingid`;
    return this.http.get<IJobPost>(url, { params: { jobPostID } });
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
    return this.http.delete<boolean>(url);
  }


  getJobSeeker(requestPayload: any) {
    const url = `${environment.aggBaseUrl}/Company/getcandidatesbyfilter`;
    return this.http.post<any>(url, requestPayload);
  }

  getAllInterviewers(requestPayload: any) {
    const url = `${environment.aggBaseUrl}/Company/getinterviewersbyfilter`;
    return this.http.post<any>(url, requestPayload);
  }


  getAppliedJobSeeker(requestPayload: any) {
    const url = `${environment.aggBaseUrl}/Company/getappliedcandidatesbyfilter?jobPostID=${requestPayload?.jobPostID}`;
    return this.http.post<any>(url, requestPayload);
  }

  getInterviews(requestPayload: any) {
    const url = requestPayload?.jobPostID ? `${environment.aggBaseUrl}/ScheduleInterview/getinterviews?jobPostID=${requestPayload?.jobPostID ? requestPayload?.jobPostID : 0}` : `${environment.aggBaseUrl}/ScheduleInterview/getinterviewsforinterviewsection`;
    return this.http.post<any>(url, requestPayload);
  }

  private static interviewsCache: Map<string, any> = new Map();
  private static interviewsLoading: Map<string, boolean> = new Map();
  private static pendingRequests: Map<string, Observable<any>> = new Map();
  private static readonly CACHE_TTL = 30000; // 30 seconds
  private static cacheTimestamps: Map<string, number> = new Map();

  getinterviewsforcompany(requestPayload: any) {
    const cacheKey = this.generateCacheKey(requestPayload);
    const now = Date.now();

    if (PostJobService.pendingRequests.has(cacheKey)) {
      return PostJobService.pendingRequests.get(cacheKey)!;
    }

    if (PostJobService.interviewsCache.has(cacheKey)) {
      const cacheTime = PostJobService.cacheTimestamps.get(cacheKey) || 0;
      if (now - cacheTime < PostJobService.CACHE_TTL) {
        return new Observable(observer => {
          observer.next(PostJobService.interviewsCache.get(cacheKey)!);
          observer.complete();
        });
      } else {
        PostJobService.interviewsCache.delete(cacheKey);
        PostJobService.cacheTimestamps.delete(cacheKey);
      }
    }

    const url = `${environment.aggBaseUrl}/ScheduleInterview/getinterviewsforcompany`;
    const request$ = this.http.post<any>(url, requestPayload).pipe(
      map((response: any) => {
        PostJobService.interviewsCache.set(cacheKey, response);
        PostJobService.cacheTimestamps.set(cacheKey, now);
        PostJobService.pendingRequests.delete(cacheKey);
        return response;
      }),
      catchError(error => {
        PostJobService.pendingRequests.delete(cacheKey);
        throw error;
      })
    );

    PostJobService.pendingRequests.set(cacheKey, request$);
    
    return request$;
  }

  private generateCacheKey(payload: any): string {
    // Normalize payload by sorting keys and removing undefined/null values
    const normalized: any = {};
    const keys = Object.keys(payload).sort();
    
    keys.forEach(key => {
      const value = payload[key];
      if (value !== null && value !== undefined) {
        if (Array.isArray(value)) {
          normalized[key] = value.length > 0 ? [...value].sort() : [];
        } else if (value instanceof Date) {
          normalized[key] = value.toISOString();
        } else {
          normalized[key] = value;
        }
      }
    });
    
    // Create a hash-like key from normalized payload
    const keyString = JSON.stringify(normalized);
    // Use a simple hash function for shorter keys
    let hash = 0;
    for (let i = 0; i < keyString.length; i++) {
      const char = keyString.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return `interviews_${Math.abs(hash)}`;
  }

  getInterviewsWOJobId(requestPayload: any) {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/getinterviews`;
    return this.http.post<any>(url, requestPayload);
  }

  appliedJobseekerChangeStatus(requestPayload: any) {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/changeapplicationstatus`;
    return this.http.post<any>(url, requestPayload);
  }

  checkCreditSufficient(companyCode: string, featureCode: string) {
    const url = `${environment.aggBaseUrl}/Payment/checksufficientcreditpoints?featureCode=${featureCode}&companyCode=${companyCode}`;
    return this.http.get<any>(url);
  }
  getAddSkill(payload: any) {
    const url = `${environment.aggBaseUrl}/Admin/addskills`;
    return this.http.post<any>(url, payload);
  }

  checkUserAvailability(userIDs: number[], utcTime: string) {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/checkuseravailability`;
    const payload = {
      userIDs: userIDs,
      utcTime: utcTime
    };
    return this.http.post<any>(url, payload);
  }
  
  private mapDifficultyLevels(difficultyLevels: any, interviewType: number): any {
    if (interviewType !== 2 && interviewType !== 4) {
      return difficultyLevels;
    }

    if (!difficultyLevels) {
      return difficultyLevels;
    }

    const difficultyMapping: { [key: string]: string } = {
      'Beginner': 'Easy',
      'Intermediate': 'Medium', 
      'Expert': 'Hard'
    };

    if (typeof difficultyLevels === 'string') {
      return difficultyMapping[difficultyLevels] || difficultyLevels;
    }

    if (Array.isArray(difficultyLevels)) {
      return difficultyLevels.map(level => difficultyMapping[level] || level);
    }

    if (typeof difficultyLevels === 'object') {
      const mappedLevels: any = {};
      for (const [key, value] of Object.entries(difficultyLevels)) {
        if (typeof value === 'string') {
          mappedLevels[key] = difficultyMapping[value] || value;
        } else {
          mappedLevels[key] = value;
        }
      }
      return mappedLevels;
    }

    return difficultyLevels;
  }

  getCopilotJobPost(payload: any): Observable<any> {
    return this.http.post(`${environment.apiUrl}/Common/getcopilotjobpost`, payload);
  }

  /**
   * Maps copilot API response to job post form data
   * @param copilotResponse - Response from getCopilotJobPost API
   * @param masterData - Master data from store
   * @returns Mapped job post data for form population
   */
  mapCopilotResponseToJobPostForm(copilotResponse: any, masterData: any): any {
    const mappedData: any = {};

    // Map basic job details
    mappedData.jobTitle = copilotResponse.title || '';
    mappedData.jobDescription = copilotResponse.description || '';
    mappedData.compensationMin = copilotResponse.minPay || 0;
    mappedData.compensationMax = copilotResponse.maxPay || copilotResponse.minPay || 0;
    mappedData.currency = this.normalizeCurrencyValue(copilotResponse.currency) || CurrencyCode.USD;
    mappedData.payScalePeriod = copilotResponse.payScalePeriod || 1;
    mappedData.joiningPeriod = copilotResponse.joiningPeriod || null;
    mappedData.interviewRound = copilotResponse.rounds || 0;
    mappedData.requirement = copilotResponse.requirement || 1;

    // Map industry
    mappedData.industry = this.findIndustryByIdOrName(
      copilotResponse.industryID,
      copilotResponse.industry,
      masterData
    );

    // Map department
    mappedData.departmentID = this.findDepartmentByIdOrName(copilotResponse.departmentID, masterData);

    // Map job type
    mappedData.jobType = this.findJobTypeByName(copilotResponse.jobType, masterData);

    // Map work mode
    mappedData.workPlace = this.mapWorkModeFromResponse(copilotResponse.modeOfWork, masterData);

    // Map skills with experience from API response
    console.log('Original required skills:', copilotResponse.requiredSkills);
    console.log('Original desired skills:', copilotResponse.desiredSkills);
    
    // Get experience from API response (assuming it's in months)
    const experienceInMonths = this.getExperienceFromResponse(copilotResponse);
    
    mappedData.requiredSkills = this.mapSkillsToFormData(copilotResponse.requiredSkills, masterData, experienceInMonths, true);
    mappedData.desiredSkills = this.mapSkillsToFormData(copilotResponse.desiredSkills, masterData, experienceInMonths, true);
    
    console.log('Mapped required skills:', mappedData.requiredSkills);
    console.log('Mapped desired skills:', mappedData.desiredSkills);

    // Map qualification and specialization
    mappedData.qualification = this.findQualificationByName(copilotResponse.qualification, masterData);
    mappedData.specialization = this.findSpecializationByName(copilotResponse.specialization, masterData);

    // Map expiry date
    console.log('Original expiry date:', copilotResponse.expiryDate);
    if (copilotResponse.expiryDate) {
      try {
        const expiryDate = new Date(copilotResponse.expiryDate);
        console.log('Parsed expiry date:', expiryDate);
        console.log('Is valid date:', !isNaN(expiryDate.getTime()));
        
        if (!isNaN(expiryDate.getTime())) {
          // Ensure the date is not in the past
          const today = new Date();
          today.setHours(0, 0, 0, 0); // Reset time to start of day
          
          if (expiryDate < today) {
            console.log('Expiry date is in the past, using default');
            const defaultDate = new Date();
            defaultDate.setDate(defaultDate.getDate() + 30);
            mappedData.expiryDate = defaultDate;
          } else {
            mappedData.expiryDate = expiryDate;
          }
        } else {
          console.log('Invalid date format, using default');
          // Set default expiry date (30 days from now)
          const defaultDate = new Date();
          defaultDate.setDate(defaultDate.getDate() + 30);
          mappedData.expiryDate = defaultDate;
        }
      } catch (error) {
        console.log('Error parsing expiry date:', error);
        // Set default expiry date (30 days from now)
        const defaultDate = new Date();
        defaultDate.setDate(defaultDate.getDate() + 30);
        mappedData.expiryDate = defaultDate;
      }
    } else {
      console.log('No expiry date provided in API response, using default');
      // Set default expiry date (30 days from now)
      const defaultDate = new Date();
      defaultDate.setDate(defaultDate.getDate() + 30);
      mappedData.expiryDate = defaultDate;
    }

    // Map locations
    console.log('Original job post locations:', copilotResponse.jobPostLocations);
    mappedData.jobPostLocations = this.mapLocationsFromResponse(copilotResponse.jobPostLocations, masterData);
    console.log('Mapped job post locations:', mappedData.jobPostLocations);

    return mappedData;
  }

  /**
   * Finds industry by ID or name from master data
   */
  private findIndustryByIdOrName(
    industryId: number | string | null | undefined,
    industryName: string | null | undefined,
    masterData: any
  ): number {
    const industries = masterData?.industries;
    if (!Array.isArray(industries) || industries.length === 0) {
      return 0;
    }

    const numericIndustryId = Number(industryId);
    if (!Number.isNaN(numericIndustryId) && numericIndustryId > 0) {
      const industryById = industries.find((ind: any) => ind.industryID === numericIndustryId);
      if (industryById) {
        return industryById.industryID;
      }
    }

    const normalizedName = industryName?.trim().toLowerCase() ?? '';
    if (normalizedName) {
      const exactMatch = industries.find(
        (ind: any) => ind.industryName?.trim().toLowerCase() === normalizedName
      );
      if (exactMatch) {
        return exactMatch.industryID;
      }

      const partialMatch = industries.find(
        (ind: any) => ind.industryName?.toLowerCase().includes(normalizedName)
      );
      if (partialMatch) {
        return partialMatch.industryID;
      }

      let bestSimilarity = 0;
      let bestMatchId = 0;
      industries.forEach((ind: any) => {
        if (ind.industryName) {
          const similarity = this.calculateSimilarity(
            normalizedName,
            ind.industryName.toLowerCase()
          );
          if (similarity >= 0.5 && similarity > bestSimilarity) {
            bestSimilarity = similarity;
            bestMatchId = ind.industryID;
          }
        }
      });
      if (bestMatchId) {
        return bestMatchId;
      }
    }

    return 0;
  }

  /**
   * Finds department by ID or name from master data
   */
  private findDepartmentByIdOrName(departmentId: number, masterData: any): number {
    if (!masterData?.departments) return 0;
    
    const department = masterData.departments.find((dept: any) => 
      dept.departmentID === departmentId
    );
    
    return department ? department.departmentID : 0;
  }

  /**
   * Finds job type by name from master data
   */
  private findJobTypeByName(jobTypeName: string, masterData: any): number {
    if (!jobTypeName) return 0;
    
    // If jobTypes are available in master data, use them
    if (masterData?.jobTypes) {
      const jobType = masterData.jobTypes.find((type: any) => 
        type.jobTypeName?.toLowerCase() === jobTypeName.toLowerCase()
      );
      
      if (jobType) {
        return jobType.jobTypeID;
      }
    }
    
    // Fallback: Map common job type names to default values
    const jobTypeLower = jobTypeName.toLowerCase();
    if (jobTypeLower.includes('full time') || jobTypeLower.includes('fulltime')) {
      return 1; // Assuming 1 is Full Time
    } else if (jobTypeLower.includes('part time') || jobTypeLower.includes('parttime')) {
      return 2; // Assuming 2 is Part Time
    } else if (jobTypeLower.includes('contract')) {
      return 3; // Assuming 3 is Contract
    }
    
    return 1; // Default to Full Time
  }

  /**
   * Maps work mode from API response to form value
   */
  private mapWorkModeFromResponse(modeOfWork: number, masterData: any): number {
    // modeOfWork mapping: 1=Onsite, 2=Remote, 3=Hybrid, 4=Others
    // Map directly to enum values
    if (modeOfWork === 1 || modeOfWork === 2 || modeOfWork === 3 || modeOfWork === 4) {
      return modeOfWork;
    }
    
    return 1; // Default to Onsite if invalid value
  }

  /**
   * Maps skills array to form data format
   * Handles both string arrays and object arrays with experience
   */
  private mapSkillsToFormData(skills: string[] | any[], masterData: any, experienceInMonths: number = 0, isAIMode: boolean = false): any[] {
    if (!skills || !Array.isArray(skills)) return [];
    
    return skills.map(skill => {
      // Handle both string and object formats
      let skillName: string;
      let skillExperience: number = experienceInMonths;
      
      if (typeof skill === 'string') {
        skillName = skill;
      } else if (skill && typeof skill === 'object') {
        skillName = skill.skillName || skill.skill || '';
        // If skill has individual experience, use it; otherwise use default
        skillExperience = skill.yearsOfExperience || skill.experience || skillExperience;
        // Convert years to months if needed
        if (skillExperience > 0 && skillExperience < 50) {
          skillExperience = skillExperience * 12;
        }
      } else {
        return null;
      }
      
      if (!skillName) return null;
      
      if (isAIMode) {
        return {
          skillID: 0,
          skillName: skillName,
          yearsOfExperience: skillExperience,
          isRequired: true
        };
      }
      const matchedSkill = this.findMatchingSkill(skillName, masterData?.skills);
      
      return {
        skillID: matchedSkill ? matchedSkill.skillID : null,
        skillName: skillName,
        yearsOfExperience: skillExperience, // Use experience from skill or default
        isRequired: true
      };
    }).filter(skill => skill !== null); // Include all skills, even if they don't have a match (new skills)
  }

  /**
   * Gets experience from API response and converts to months
   */
  private getExperienceFromResponse(copilotResponse: any): number {
    // Look for experience in various possible fields
    let experience = copilotResponse.experience || 
                    copilotResponse.yearsOfExperience || 
                    copilotResponse.requiredExperience ||
                    copilotResponse.desiredExperience ||
                    0;
    
    // If experience is in years, convert to months
    if (experience > 0 && experience < 50) { // Assuming if it's less than 50, it's in years
      experience = experience * 12; // Convert years to months
    }
    
    console.log(`Experience from API: ${experience} months`);
    return experience;
  }

  /**
   * Finds matching skill in master data using 50% similarity
   */
  private findMatchingSkill(skillName: string, masterSkills: any[]): any {
    if (!masterSkills || !Array.isArray(masterSkills)) return null;
    
    const skillNameLower = skillName.toLowerCase();
    
    // First try exact match
    let exactMatch = masterSkills.find(skill => 
      skill.skillName?.toLowerCase() === skillNameLower
    );
    if (exactMatch) return exactMatch;
    
    // Then try 50% similarity match
    for (const skill of masterSkills) {
      if (skill.skillName) {
        const masterSkillLower = skill.skillName.toLowerCase();
        const similarity = this.calculateSimilarity(skillNameLower, masterSkillLower);
        
        if (similarity >= 0.5) {
          console.log(`Matched skill: "${skillName}" -> "${skill.skillName}" (${(similarity * 100).toFixed(1)}% similarity)`);
          return skill;
        }
      }
    }
    
    console.log(`No matching skill found for: "${skillName}"`);
    return null;
  }

  /**
   * Calculates similarity between two strings (0-1 scale)
   */
  private calculateSimilarity(str1: string, str2: string): number {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    if (longer.length === 0) return 1.0;
    
    // Check if one string contains the other
    if (longer.includes(shorter)) {
      return shorter.length / longer.length;
    }
    
    // Use Levenshtein distance for more complex matching
    const distance = this.levenshteinDistance(longer, shorter);
    return (longer.length - distance) / longer.length;
  }

  /**
   * Calculates Levenshtein distance between two strings
   */
  private levenshteinDistance(str1: string, str2: string): number {
    const matrix = [];
    
    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }
    
    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }
    
    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }
    
    return matrix[str2.length][str1.length];
  }

  /**
   * Finds qualification by name from master data
   */
  private findQualificationByName(qualificationName: string, masterData: any): number {
    if (!qualificationName) return 0;
    
    // If qualifications are available in master data, use them
    if (masterData?.qualifications) {
      const qualification = masterData.qualifications.find((qual: any) => 
        qual.qualificationName?.toLowerCase().includes(qualificationName.toLowerCase())
      );
      
      if (qualification) {
        return qualification.qualificationID;
      }
    }
    
    // Fallback: Map common qualification names to default values
    const qualLower = qualificationName.toLowerCase();
    if (qualLower.includes('bachelor') || qualLower.includes('undergraduate')) {
      return 1; // Assuming 1 is Bachelor's degree
    } else if (qualLower.includes('master') || qualLower.includes('graduate')) {
      return 2; // Assuming 2 is Master's degree
    } else if (qualLower.includes('diploma')) {
      return 3; // Assuming 3 is Diploma
    }
    
    return 1; // Default to Bachelor's degree
  }

  /**
   * Finds specialization by name from master data
   */
  private findSpecializationByName(specializationName: string, masterData: any): number {
    if (!specializationName) return 0;
    
    // If specializations are available in master data, use them
    if (masterData?.specializations) {
      const specialization = masterData.specializations.find((spec: any) => 
        spec.specializationName?.toLowerCase().includes(specializationName.toLowerCase())
      );
      
      if (specialization) {
        return specialization.specializationID;
      }
    }
    
    // Fallback: Map common specialization names to default values
    const specLower = specializationName.toLowerCase();
    if (specLower.includes('computer science') || specLower.includes('computer')) {
      return 1; // Assuming 1 is Computer Science
    } else if (specLower.includes('engineering')) {
      return 2; // Assuming 2 is Engineering
    } else if (specLower.includes('business')) {
      return 3; // Assuming 3 is Business
    }
    
    return 1; // Default to Computer Science
  }

  /**
   * Maps locations from API response to form data
   */
  private mapLocationsFromResponse(locations: string[], masterData: any): any[] {
    console.log('mapLocationsFromResponse called with:', { locations, masterDataCities: masterData?.cities });
    console.log('Master data states:', masterData?.states);
    
    if (!locations || !Array.isArray(locations)) {
      console.log('No locations array provided');
      return [];
    }
    
    if (!masterData?.cities) {
      console.log('No master data cities available');
      return [];
    }
    
    return locations.map(locationName => {
      // Handle "Remote" location specially
      if (locationName.toLowerCase() === 'remote') {
        return {
          countryID: 0,
          stateID: 0,
          cityID: 0,
          streetAddress: '',
          zipCode: '',
          isRemote: true
        };
      }
      
      // Find matching city in master data using 50% similarity
      const matchedCity = this.findMatchingCity(locationName, masterData.cities);
      
      if (matchedCity) {
        console.log(`Matched location: "${locationName}" -> "${matchedCity.cityName}" (City ID: ${matchedCity.cityID})`);
        
        // Get country ID from state data
        const stateID = matchedCity.stateID;
        console.log(`Looking for state with ID: ${stateID}`);
        const matchedState = masterData.states?.find((state: any) => state.stateID === stateID);
        console.log(`Found state:`, matchedState);
        const countryID = matchedState?.countryID || 0;
        
        console.log(`State ID: ${stateID}, Country ID: ${countryID}`);
        
        return {
          countryID: countryID,
          stateID: matchedCity.stateID || 0,
          cityID: matchedCity.cityID || 0,
          streetAddress: '',
          zipCode: '',
          isRemote: false
        };
      } else {
        console.log(`No matching city found for: "${locationName}"`);
        return null;
      }
    }).filter(location => location !== null); // Only include locations that were matched
  }

  /**
   * Finds matching city in master data using 50% similarity
   */
  private findMatchingCity(cityName: string, masterCities: any[]): any {
    if (!masterCities || !Array.isArray(masterCities)) return null;
    
    const cityNameLower = cityName.toLowerCase();
    
    // First try exact match
    let exactMatch = masterCities.find(city => 
      city.cityName?.toLowerCase() === cityNameLower
    );
    if (exactMatch) return exactMatch;
    
    // Then try 50% similarity match
    for (const city of masterCities) {
      if (city.cityName) {
        const masterCityLower = city.cityName.toLowerCase();
        const similarity = this.calculateSimilarity(cityNameLower, masterCityLower);
        
        if (similarity >= 0.5) {
          console.log(`Matched city: "${cityName}" -> "${city.cityName}" (${(similarity * 100).toFixed(1)}% similarity)`);
          return city;
        }
      }
    }
    
    console.log(`No matching city found for: "${cityName}"`);
    return null;
  }

}