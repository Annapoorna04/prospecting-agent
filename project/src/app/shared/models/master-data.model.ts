import { IInterviewType, InterviewRoundTypes, InterviewerDesignations } from "../../features/company/job-post/models/post-job.model";

export interface ICountry {
    countryID: number;
    countryName: string;
    countryCode: string;
    countryShortCode: string;
    isoCode: string | null;
    isdCode: number | null;
    isActive?: boolean;
}

export interface IState {
    stateID: number;
    stateName: string;
    countryID: number;
    stateCode: string;
}

export interface ICity {
    cityID: number;
    cityName: string;
    stateID: number;
}

export interface IIndustry {
    industryID: number;
    industryName: string;
}

export interface IDepartment {
    departmentID: number;
    departmentName: string;
}

export interface IRole {
    roleID: number;
    roleName: string;
}

export interface ICompanyRevenue {
    companyRevenueID: number;
    companyRevenueName: string;
}

export interface ICompanySize {
    companySizeID: number;
    companySizeName: string;
}

export interface IIndustryRole {
    industryRoleID: number;
    industryRoleName: string;
}

export interface IJobType {
    jobTypeID: number;
    jobTypeName: string;
    status: string;
    description: string;
}

export interface IQualification {
    qualificationID: number;
    qualificationName?:string;
    isActive?: boolean; 
    jobPostQualificationID: number;
    jobPostID: number;
    specializationID: number,
    status: string
}

export interface ISpecialization {
    specializationID : number;
    specializationName: string;
    qualificationID: number;
    isActive? : boolean;
    isDeleted?: boolean;
}

export interface ISkill {
    skillID: number;
    skillName: string;
    createdBy: string;
    createdDate: string;
    modifiedBy: string;
    modifiedDate: string;
    isActive: boolean;
    isDeleted: boolean
}

export interface ILanguage {
    language: any;
}

export interface IDegree {
    degreeCode: string;
    degreeID: number;
    degreeName: string;
}

export interface IgradingSystem {
    gradingSystemID: number;
    gradingSystemName: string;
}

export interface INotificationCategory {
    id: number;
    categoryName: string;
}


export interface IMasterData {
    [x: string]: any;
    countries: ICountry[];
    states: IState[];
    cities: ICity[];
    departments: IDepartment[];
    degrees:IDegree[];
    roles: IRole[];
    industries: IIndustry[];
    companyRevenues: ICompanyRevenue[];
    companySizes: ICompanySize[];
    industryRoles?: IIndustryRole[];
    jobTypes: IJobType[];
    qualifications: IQualification[];
    specializations: ISpecialization[];
    skills: ISkill[];
    languages: String[];
    interviewTypes: IInterviewType[];
    interviewRoundTypes: InterviewRoundTypes[];
    interviewerDesignations: InterviewerDesignations[]; 
    gradingSystem: IgradingSystem[]; 
    notificationCategory: INotificationCategory[];
}