import { FormControl } from "@angular/forms";
import { ICity, ICountry, IQualification, ISpecialization, IState } from "src/app/shared/models/master-data.model";

export interface IJobPostFormGroup {
    jobTitle: FormControl<string>;
    jobType: FormControl<string>;
    compensation: FormControl<number | null>;
    interviewRound: FormControl<number>;
    payScalePeriod: FormControl<string>;
    joiningPeriod: FormControl<string>;
    jobDescription: FormControl<string>;
    workPlace: FormControl<string>;
    pointOfContact: FormControl<string>;

    requiredSkills: FormControl<number>;
    requiredExperience: FormControl<number>;
    desiredExperience: FormControl<number>;
    desiredSkills: FormControl<number>;
    jobBenefits: FormControl<ICompanyBenefit[]>;
    aboutCompany: FormControl<string>;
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
    skillID: number,
    skillName: string,
    experience: number
}

export interface IJobPost {
    aboutCompany: string
    companyID: number
    companyJobPosts: ICompanyJobPost[]
    createdBy: string
    createdDate: Date
    description: string
    industryID: number
    isActive: boolean
    isDeleted: boolean
    jobPostBenefits: IJobPostBenefit[]
    jobPostID: number
    jobPostLocations: IJobPostLocation[]
    jobPostQualifications: IJobPostQualification[]
    jobPostSkills: IJobPostSkill[]
    jobTypeID: number
    joiningPeriod: number
    maxPay: number
    minPay: number
    modeOfWork: number
    modifiedBy: string
    modifiedDate: Date
    payScalePeriod: number
    poc: string
    rounds: number
    status: string
    title: string
    userID: number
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
    countryID: number
    stateID: number
    cityID: number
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
    createdBy: string
    createdDate: Date
    modifiedBy: string
    modifiedDate: Date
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