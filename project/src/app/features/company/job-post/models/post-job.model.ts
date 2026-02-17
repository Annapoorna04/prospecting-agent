import { Form, FormControl, FormGroup } from "@angular/forms";
import { IState, ICity, ICountry, IQualification, ISpecialization } from "../../../../shared/models/master-data.model";

export interface IJobPostFormGroup {
    jobDescription: FormControl<string | null>;
    payScalePeriod: FormControl<number | null>;
    joiningPeriod: FormControl<number | null>;
    industry: FormControl<number | null>;
    jobType: FormControl<number | null>;
    currency: FormControl<string>;
    status: FormControl<string | null>;
    aboutCompany: FormControl<string | null>;
    jobTitle: FormControl<string | null>;
    modeOfWork: FormControl<number | null>;
    pointOfContact: FormControl<number | null>;
    POCIDs: FormControl<Array<number> | null | []>;
    watcherIDs: FormControl<Array<number> | null | []>;
    interviewRound: FormControl<number | null>;
    departmentID: FormControl<number | null>;
    compensationMin: FormControl<number | null>;
    compensationMax: FormControl<number | null>;
    expiryDate: FormControl<Date | null>;
    isDraftJob: FormControl<boolean>;
    // isAutomatic: FormControl<boolean>;
    requirement: FormControl<number | null>;
    workPlace: FormControl<number | null>;
    companyCode: FormControl<string | null>;
    jobBenefits: FormControl<number[] | null>;
    requiredSkills: FormControl<number | null>;
    requiredExperience: FormControl<number | null>;
    desiredExperience: FormControl<number | null>;
    requiredExperienceMonths: FormControl<number | null>;
    desiredExperienceMonths: FormControl<number | null>;
    desiredSkills: FormControl<number | null>;
    IsVerifiedCandidate: FormControl<boolean | null>;
    IsVerifiedExternalInterviewer: FormControl<boolean | null>;
}

export interface IJobPostLocationControls {
    country: FormControl<number | null>;
    state: FormControl<number | null>;
    city: FormControl<number | null>;
    streetAddress: FormControl<string | null>;
    zipCode: FormControl<string | null>;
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
    skillID?: number,
    skillName: string,
    experience: number
}

export interface IJobPost {
    companyID: number
    jobPostID: number
    description: string
    payScalePeriod: number
    joiningPeriod: number
    industryID: number
    jobTypeID: number
    status: string
    currency: string
    aboutCompany: string
    title: string
    userID: number
    minPay: number
    maxPay: number
    modeOfWork: number
    poc: number
    POCIDs: number[] | []
    watcherIDs: number[] | []
    rounds: number

    departmentID: number
    expiryDate: Date
    isDraftJob: boolean
    isAutomatic?: boolean
    requirement: number
    companyCode: string

    jobPostQualifications: IJobPostQualification[]
    jobPostBenefits: IJobPostBenefit[]
    jobPostLocations: IJobPostLocation[]
    companyJobPosts: ICompanyJobPost[]
    jobPostSkills: IJobPostSkill[]
    jobPostInterviewDetails: IJobPostInterviewDetails[]

    createdBy: string
    createdDate: Date
    modifiedBy: string
    modifiedDate: Date
    isActive: boolean
    isDeleted: boolean

    IsVerifiedCandidate: boolean
    IsVerifiedExternalInterviewer: boolean
}

export interface ICompanyJobPost {
    companyID: number
    companyJobPostID: number
    jobPostID: number
}

export interface IJobPostBenefit {
    companyBenefitID: number
    createdBy: string
    createdDate: Date
    isActive: boolean
    isDeleted: boolean
    jobPostBenefitID: number
    jobPostID: number
    modifiedBy: string
    modifiedDate: Date
}

export interface IJobPostLocation {
    jobPostID: number
    jobPostLocationID: number
    locationID: number;
    countryID: number
    stateID: number
    cityID: number
    streetAddress: string
    zipCode: string
}

export interface IJobPostQualification {
    createdBy: string
    createdDate: Date
    isActive: boolean
    isDeleted: boolean
    jobPostID: number
    jobPostQualificationID: number
    modifiedBy: string
    modifiedDate: Date
    qualificationID: number
    specializationID: number
    status: string
}

export interface ICompanyBenefit {
    benefitID: number
    benefitName: string
    companyID: number
    description: string
    createdBy: string | null
    createdDate: Date | null
    modifiedBy: string | null
    modifiedDate: Date | null
    isActive: boolean
    isDeleted: boolean
}

export interface IJobPostSkill {
    jobSkillID: number;
    jobPostID: number;
    skillID: number;
    yearsOfExperience: number;
    isRequired: boolean;
}

export interface IEditJobPost {
    jobPostID: number
    companyID: number
    userID: number
    jobPostBasicDetails: IEditJobPostBasicDetails | null
    jobPostHeader: IEditJobPostHeader | null
    jobPostLocations: IEditJobPostLocation[]
    jobPostQualifications: IEditJobPostQualification[]
    jobPostSkills: IJobPostSkill[]
    jobPostBenefits: IJobPostBenefit[]
    modifiedObjectNames: string[]
}

export interface IEditJobPostBasicDetails {
    jobPostID: number
    industryID: number
    jobTypeID: number
    maxPay: number
    minPay: number
    rounds: number
    payScalePeriod: number
    joiningPeriod: number
    aboutCompany: string
    modeOfWork: number
    poc: number
    modifiedBy: string
    modifiedDate: Date
}

export interface IEditJobPostHeader {
    jobPostID: number
    title: string
    status: string
    description: string
    modifiedBy: string
    modifiedDate: Date
}

export interface IEditJobPostLocation {
    locationID: number
    countryID: number
    stateID: number
    cityID: number
    zipCode: string
    jobPostID: number
    jobPostLocationID: number
}

export interface IEditJobPostQualification {
    createdBy: string
    createdDate: Date
    modifiedBy: string
    modifiedDate: Date
    isActive: boolean
    isDeleted: boolean
    jobPostQualificationID: number
    qualificationID: number
    jobPostID: number
    specializationID: number
    status: string
}
  
export interface ICreateJobPostParams {
    formGroup: FormGroup<IJobPostFormGroup>;
    locations: any[];
    jobPostLocations: any[];
    qualifications: IJobPostQualificationControls[];
    reqSkillSelectionList: ISkill[];
    desSkillSelectionList: ISkill[];
    jobPostInterviewDetails: IJobPostInterviewDetails[];
}

export interface IUpdateJobPostParams {
    formGroup: FormGroup<IJobPostFormGroup>;
    jobPostData: IJobPost;
    editedSection: string;
    locationControls: IJobPostLocationControls;
    qualificationControls: IJobPostQualificationControls;
    isRequiredSkill: boolean;
    currentUpdateData: any
}

export interface IJobPostInterviewDetails {
    jobPostInterviewDetailID?: number,
    jobPostID?: number,
    round: number,
    interviewType: number,
    interviewingType: string | null,
    interviewingRole: number,
    // interviewerCount: number,
    interviewerExperence: number | null,
    maxCandidatesAccept: number | null,
    includeExternalInterviewer: boolean | null,
    isAutomatic: boolean | null,
    byPassSkillSet: boolean,
    isFacialTracking: boolean,
    botInterviewTopic: number,
    botInterviewLevel: number,
    botInterviewOptions: number,
    botInterviewTotalQuestion: number,  
    botInterviewQualifyingMarks: number,
    botInterviewTotalMarks:number,

    communication: number | null,
    technicalAbilty: number | null,
    attitude: number | null,
    appearance: number | null,
    presentation: number | null,

    interviewRoundSkills: IJobPostInterviewerSkills[],
    jobPostBotInterviewRoundSkillDetails: [],
    IsVerifiedExternalInterviewer: boolean | null,
    internalInterviewerIds: number[] | null,
    hourlyRate: number | null,
    difficultyLevels?: string | null,
    isCodeTest?: boolean | null,
    codingInterviewTime?: number | null,
    codingTestPassPercentage?: number | null,
    codingTestAttempts?: number | null,
    relevantSkillsForRound?: Array<{ skillID: number | null, requiredExperience: number | null }> | null;
    telephonicInterviewQuestions?: Array<{ questionID?: number | null, question: string, answer?: string, isDefault?: boolean, timePerQuestion?: number | null }> | null;
    /** Sent in API payload as list of question strings (PascalCase key). */
    telephonicQuestions?: string[] | null;
    /** Telephonic round: welcome message shown at start of interview. */
    welcomeInterviewMessage?: string | null;
}

export interface IJobPostInterviewDetailsControls {
    round: FormControl<number>,
    interviewType: FormControl<number>,
    interviewingType: FormControl<string | null>,
    interviewingRole: FormControl<number | null>,
    // interviewerCount: FormControl<number | null>,
    interviewerExperence: FormControl<number | null>,
    maxCandidatesAccept: FormControl<number | null>,
    includeExternalInterviewer: FormControl<boolean | null>,
    internalInterviewerIds:FormControl<Array<number> | null | [] >;
    isAutomatic?: FormControl<boolean | null>;
    byPassSkillSet?: FormControl<boolean | null>;
    isFacialTracking?: FormControl<boolean | null>;
    botInterviewTopic: FormControl<number | null>,
    botInterviewLevel: FormControl<number | null>,
    botInterviewOptions: FormControl<number | null>,
    botInterviewTotalQuestion: FormControl<number | null>,
    botInterviewQualifyingMarks: FormControl<number | null>,
    botInterviewTotalMarks: FormControl<number | null>,

    communication: FormControl<number | null>,
    technicalAbilty: FormControl<number | null>,
    attitude: FormControl<number | null>,
    appearance: FormControl<number | null>,
    presentation: FormControl<number | null>,

    interviewRoundSkills: any,
    jobPostBotInterviewRoundSkillDetails: any,
    jobPostInterviewDetailID: any,
    IsVerifiedExternalInterviewer: FormControl<boolean | null>,
    hourlyRate: FormControl<number | null>,
    difficultyLevels: FormControl<string | null>;
    isCodeTest?:FormControl<boolean | null>;
    codingInterviewTime: FormControl<number | null>;
    codingTestPassPercentage: FormControl<number | null>;
    codingTestAttempts: FormControl<number | null>;
    relevantSkillsForRound?: any;
    telephonicInterviewQuestions?: FormControl<Array<{ questionID?: number | null, question: string, answer?: string, isDefault?: boolean, timePerQuestion?: number | null }> | null>;
    welcomeInterviewMessage?: FormControl<string | null>;
}

export interface IInterviewType {
    interviewTypeID: number;
    interviewTypeName: string;
}

export interface InterviewRoundTypes {
    InterviewRoundTypeID: number;
    InterviewRoundName: string;
}

export interface InterviewerDesignations {
    InterviewerDesignationID: number;
    InterviewerDesignationName: string;
}

export interface ICatagories {
    catagoriesType: string;
    catagoriesCode: number;
}

export interface IInterviewTypes {
    interviewType: string;
    interviewTypeCode: number;

}

export interface IInterviewingType {
    interviewingType: string;
    interviewingTypeCode: number;
}

export interface IInterviewingRole {
    interviewingRoleType: string;
    interviewingRoleTypeCode: number;
}

export interface IJobPostIntTable {
    jobPostInterviewDetailID: number,
    jobPostID: number,
    round: number,
    interviewType: string,
    interviewingType: string,
    interviewingRole: string,
    interviewerCount: number,
    interviewerExperence: number,
    includeExternalInterviewer: boolean,

    botInterviewTopic: number,
    botInterviewLevel: number,
    botInterviewOptions: number,
    botInterviewTotalQuestion: number,
    botInterviewQualifyingMarks: number,

    communication: number,
    technicalAbilty: number,
    attitude: number,
    appearance: number,
    presentation: number,
    IsVerifiedExternalInterviewer: boolean,
}

export interface IJobPostInterviewerSkills {
    jobPostInterviewerSkillID?: number,
    jobPostInterviewDetailID?: number,
    skillID: number,
    skillName: string,
    candRelExperience: number,
    intRelExp: number,
    isMandatory: boolean,
    isRequired: boolean,
}