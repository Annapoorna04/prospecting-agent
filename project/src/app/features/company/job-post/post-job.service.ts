import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { FormArray, FormControl, FormGroup, Validators } from '@angular/forms';
import { select, Store } from '@ngrx/store';
import { filter, take, Observable, map, of } from 'rxjs';
import { ICurrentUser } from '../../../core/interfaces/current-user';
import { interviewType, interviewingRole, interviewingType, joiningPeriod, payScalePeriod, skills, workPlace } from './enums/job-masters-enum';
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

    return new FormGroup<IJobPostFormGroup>({
      jobTitle: new FormControl({ value: jobPostData ? jobPostData.title : '', disabled: false }, { nonNullable: true, validators: [Validators.required] }),
      jobType: new FormControl({ value: jobPostData ? jobPostData.jobTypeID : 0, disabled: false }, { nonNullable: false, validators: [Validators.required] }),
      currency: new FormControl({ value: jobPostData ? jobPostData.currency || '1' : "1", disabled: false }, { nonNullable: true, validators: [Validators.required] }),
      compensation: new FormControl({ value: jobPostData ? jobPostData.maxPay : 0, disabled: false }, { nonNullable: false, validators: [Validators.required, Validators.min(1)] }),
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
      isCodeTest: new FormControl({ value: jobPostIntData?.isCodeTest ?? false, disabled: false }, { nonNullable: false })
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
          minPay: 0,
          maxPay: Number(params.formGroup.controls.compensation.value),
          modeOfWork: Number(params.formGroup.controls.workPlace.value) ?? 0,
          poc: Number(params.formGroup.controls.pointOfContact.value) || user?.userID,
          POCIDs: params.formGroup.controls.POCIDs.value || [],
          watcherIDs: params.formGroup.controls.watcherIDs.value || [],
          rounds: Number(params.formGroup.controls.interviewRound.value) || null,

          departmentID: Number(params.formGroup.controls.departmentID?.value) || null,
          compensation: Number(params.formGroup.controls.compensation.value) || 0,
          currency: params.formGroup.controls.currency?.value || '1',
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
                  maxPay: params.formGroup.controls.compensation.value,
                  minPay: params.jobPostData.minPay,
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
      return {
        jobPostInterviewDetailID: 0,
        jobPostID: 0,
        round: Number(j.round),
        interviewType: Number(j.interviewType) ?? 0,
        // interviewingRole: Number(j.interviewingRole) || null,
        // interviewerCount: Number(j.interviewerCount) || 1,
        interviewingType: String(j.interviewingType) ?? "",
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

  getSkillsPayload(reqSkillSelectionList: ISkill[], isRequired: boolean): IJobPostSkill[] {
    return reqSkillSelectionList.map(skill => {
      return {
        jobSkillID: 0,
        jobPostID: 0,
        skillID: skill.skillID,
        yearsOfExperience: skill.experience,
        isRequired
      } as IJobPostSkill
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

  getinterviewsforcompany(requestPayload: any) {
    const url = `${environment.aggBaseUrl}/ScheduleInterview/getinterviewsforcompany`;
    return this.http.post<any>(url, requestPayload);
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

}