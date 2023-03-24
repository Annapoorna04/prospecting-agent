import { Form, FormControl } from "@angular/forms";
import { ex } from "@fullcalendar/core/internal-common";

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
    countries: FormControl<number>;
    states: FormControl<number>;
    cities: FormControl<number>;

    qualifications: FormControl<number>;
    specialization: FormControl<number>;
    requiredSkills: FormControl<string>;
    requiredExperience: FormControl<string>;
    desiredExperience: FormControl<string>;
    desiredSkills: FormControl<string>;
    jobBenefits: FormControl<string>;
    aboutCompany: FormControl<string>;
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