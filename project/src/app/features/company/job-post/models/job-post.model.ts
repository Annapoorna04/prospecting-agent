import { FormControl, FormGroup } from '@angular/forms';
import {
  IState,
  ICity,
  ICountry,
  IQualification,
  ISpecialization,
} from '../../../../shared/models/master-data.model';

export interface IJobPostFormGroup {
  industry: FormControl<number | null>;
  jobTitle: FormControl<string>;
  jobType: FormControl<number | null>;
  currency: FormControl<string>;
  compensation: FormControl<number | null>;
  interviewRound: FormControl<number>;
  payScalePeriod: FormControl<number | null>;
  joiningPeriod: FormControl<number | null>;
  jobDescription: FormControl<string>;
  workPlace: FormControl<number | null>;
  pointOfContact: FormControl<string | number>;
  requiredSkills: FormControl<number | null>;
  requiredExperience: FormControl<number>;
  desiredExperience: FormControl<number>;
  desiredSkills: FormControl<number | null>;
  jobBenefits: FormControl<number[] | null>;
  aboutCompany: FormControl<string>;
  status: FormControl<string>;
}

export interface IJobPostLocationControls {
  country: FormControl<number | null>;
  state: FormControl<number | null>;
  city: FormControl<number | null>;
  countryOptions: ICountry[];
  stateOptions: IState[];
  cityOptions: ICity[];
}

export interface IJobPostQualificationControls {
  qualification: FormControl<number | null>;
  specialization: FormControl<number | null>;
  qualificationOptions: IQualification[];
  specializationOptions: ISpecialization[];
}

export interface IPayscalePeriod {
  payscaleType: string;
  payscaleCode: number;
}

export interface IJoiningPeriod {
  joiningType: string;
  joiningCode: number;
}

export interface IWorkplace {
  workplaceType: string;
  workplaceCode: number;
}

export interface ISkill {
  skillID: number;
  skillName: string;
  experience: number;
}

export interface IJobPost {
  aboutCompany: string;
  companyID: number;
  companyJobPosts: ICompanyJobPost[];
  createdBy: string;
  createdDate: Date;
  description: string;
  industryID: number;
  isActive: boolean;
  isDeleted: boolean;
  jobPostBenefits: IJobPostBenefit[];
  jobPostID: number;
  jobPostLocations: IJobPostLocation[];
  jobPostQualifications: IJobPostQualification[];
  jobPostSkills: IJobPostSkill[];
  jobTypeID: number;
  joiningPeriod: number;
  maxPay: number;
  minPay: number;
  currency?: string;
  modeOfWork: number;
  modifiedBy: string;
  modifiedDate: Date;
  payScalePeriod: number;
  poc: string;
  rounds: number;
  status: string;
  title: string;
  userID: number;
}

export interface IJobPostQualification {
  jobPostQualificationID: number;
  qualificationID: number;
  jobPostID: number;
  specializationID: number;
  status: string;
}
export interface IJobPostInterviewDetails {
  jobPostInterviewDetailID: number;
  jobPostID: number;
  round: number;
  interviewType: number;
  interviewingType: null;
  interviewingRole: number;
  interviewerCount: number;
  interviewerExperence: number;
  maxCandidatesAccept:number;
  includeExternalInterviewer: boolean;
  isAutomatic: boolean;
  byPassSkillSet: boolean;
  isFacialTracking: boolean;
  botInterviewTopic: null;
  botInterviewLevel: null;
  botInterviewOptions: null;
  botInterviewTotalQuestion: null;
  botInterviewQualifyingMarks: null;
  botInterviewTotalMarks: null;
  communication: number;
  technicalAbilty: number;
  attitude: number;
  appearance: number;
  presentation: number;
  isDeleted?: boolean;
  jobPostBotInterviewRoundSkillDetails?: any[];
  IsVerifiedExternalInterviewer: boolean;
  internalInterviewerIds?: number[] | [];
  hourlyRate:number;
  difficultyLevel?: string | null;
  isCodeTest?:boolean;
  codingInterviewTime?: number | null;
  codingTestPassPercentage?: number | null;
  codingTestAttempts?: number | null;
}

export interface IJobPostDetailView {
    companyID: number
    jobPostID: number
    jobPostCode?: number
    description: string
    payScalePeriod: number
    joiningPeriod: number
    industryID: number
    jobTypeID: number
    status: string
    aboutCompany: string
    title: string
    userID: number
    minPay: number
    maxPay: number
    modeOfWork: number
    poc: number
    rounds: number
    departmentID: number
    compensation: number
    currency: string
    expiryDate: Date | null
    isDraftJob: boolean
    isAutomatic: boolean
    requirement: number
    jobPostQualifications: IJobPostQualification[]
    jobPostBenefits: IJobPostBenefit[]
    jobPostLocations: IJobPostLocation[]
    jobPostSkills: IJobPostSkill[]
    jobPostInterviewDetails: IJobPostInterviewDetails[]
}
export interface IJobPostNewResponse {
  jobCode?: number;
  companyID: number;
  jobPostID: number;
  title: string;
  hiringManagerID: number;
  hiringManagerFullName: string;
  candidateInPipeline: number;
  daysOpened: number;
  candidatesInterviewed: number;
  jobPostLocations: string;
  status: string;
}
export interface ICompanyJobPost {
  companyID: number;
  companyJobPostID: number;
  jobPostID: number;
}

// export interface IJobPostBenefit {
//     companyBenefitID: number
//     createdBy: string
//     createdDate: Date
//     isActive: boolean
//     isDeleted: boolean
//     jobPostBenefitID: number
//     jobPostID: number
//     modifiedBy: string
//     modifiedDate: Date
// }
export interface IJobPostBenefit {
  jobPostBenefitID: number;
  jobPostID: number;
  companyBenefitID: number;
}

export interface IJobPostLocation {
  jobPostID: number;
  jobPostLocationID: number;
  locationID: number;
  countryID: number;
  stateID: number;
  cityID: number;
  zipCode: string;
}

// export interface IJobPostLocation {
//     jobPostID: number
//     jobPostLocationID: number;
//     locationID: number;
//     countryID: number
//     stateID: number
//     cityID: number
// }

// export interface IJobPostQualification {
//     createdBy: string
//     createdDate: Date
//     isActive: boolean
//     isDeleted: boolean
//     jobPostID: number
//     jobPostQualificationID: number
//     modifiedBy: string
//     modifiedDate: Date
//     qualificationID: number
//     specializationID: number
//     status: string
// }

export interface ICompanyBenefit {
  benefitID: number;
  benefitName: string;
  companyID: number;
  description: string;
  createdBy: string | null;
  createdDate: Date | null;
  modifiedBy: string | null;
  modifiedDate: Date | null;
  isActive: boolean;
  isDeleted: boolean;
}

export interface IJobPostSkill {
  jobSkillID?: number;
  jobPostID: number;
  skillID: number;
  yearsOfExperience: number | null;
  isRequired: boolean;
}

export interface IEditJobPost {
  jobPostID: number;
  companyID: number;
  userID: number;
  jobPostBasicDetails: IEditJobPostBasicDetails | null;
  jobPostHeader: IEditJobPostHeader | null;
  jobPostLocations: IEditJobPostLocation[];
  jobPostQualifications: IEditJobPostQualification[];
  jobPostSkills: IJobPostSkill[];
  jobPostBenefits: IJobPostBenefit[];
  modifiedObjectNames: string[];
}

export interface IEditJobPostBasicDetails {
  jobPostID: number;
  industryID: number;
  jobTypeID: number;
  maxPay: number;
  minPay: number;
  rounds: number;
  payScalePeriod: number;
  joiningPeriod: number;
  aboutCompany: string;
  modeOfWork: number;
  poc: string;
  modifiedBy: string;
  modifiedDate: Date;
}

export interface IEditJobPostHeader {
  jobPostID: number;
  title: string;
  status: string;
  description: string;
  modifiedBy: string;
  modifiedDate: Date;
}

export interface IEditJobPostLocation {
  locationID: number;
  countryID: number;
  stateID: number;
  cityID: number;
  zipCode: string;
  jobPostID: number;
  jobPostLocationID: number;
}

export interface IEditJobPostQualification {
  createdBy: string;
  createdDate: Date;
  modifiedBy: string;
  modifiedDate: Date;
  isActive: boolean;
  isDeleted: boolean;
  jobPostQualificationID: number;
  qualificationID: number;
  jobPostID: number;
  specializationID: number;
  status: string;
}

export interface ICreateJobPostParams {
  formGroup: FormGroup<IJobPostFormGroup>;
  locations: IJobPostLocationControls[];
  qualifications: IJobPostQualificationControls[];
  reqSkillSelectionList: ISkill[];
  desSkillSelectionList: ISkill[];
}

export interface IUpdateJobPostParams {
  formGroup: FormGroup<IJobPostFormGroup>;
  jobPostData: IJobPostDetailView;
  editedSection: string;
  locationControls: IJobPostLocationControls;
  qualificationControls: IJobPostQualificationControls;
  isRequiredSkill: boolean;
  currentUpdateData: any;
}

export interface IUpdateJobStatus {
  jobPostID: number;
  status: string;
  modifiedBy: string;
  modifiedDate: string;
}
