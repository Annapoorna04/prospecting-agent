import { FormControl } from "@angular/forms";
import { ex } from "@fullcalendar/core/internal-common";
import { ICity, ICountry, IQualification, ISpecialization, IState } from "src/app/shared/models/master-data.model";

export interface IJobPostFormGroup {
    jobTitle: FormControl<string>;
    jobType: FormControl<string>;
    compensation: FormControl<string>;
    interviewRound: FormControl<number>;
    payScalePeriod: FormControl<string>;
    joiningPeriod: FormControl<string>;
    jobDescription: FormControl<string>;
    workPlace: FormControl<string>;
    pointOfContact: FormControl<string>;

    requiredSkills: FormControl<string>;
    requiredExperience: FormControl<string>;
    desiredExperience: FormControl<string>;
    desiredSkills: FormControl<string>;
    jobBenefits: FormControl<string>;
    aboutCompany: FormControl<string>;
}

export interface IJobPostLocationControls {
    country: FormControl<number>;
    state: FormControl<number>;
    city: FormControl<number>;
    countryOptions: ICountry[];
    stateOptions: IState[];
    cityOptions: ICity[];
}

export interface IJobPostQualificationControls {
    qualification: FormControl<number>;
    specialization: FormControl<number>;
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
    skillID: string,
    skillName: string,
    experience?: number
}

export interface ICreateJobPostRequest {
    aboutCompany: string
    companyID:number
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
    jobPostLocationID: number
    locationID: number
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
