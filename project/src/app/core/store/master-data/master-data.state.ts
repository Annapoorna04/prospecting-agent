import { ICity, ICompanyRevenue, ICompanySize, ICountry, IDepartment, IIndustry, IIndustryRole, IJobType, IMasterData, IQualification, IRole, ISpecialization, IState } from "../../../shared/models/master-data.model";

export interface IMasterDataState {
    countries?: ICountry[];
    states?: IState[];
    cities?: ICity[];
    industries?: IIndustry[];
    departments?: IDepartment[];
    roles?: IRole[];
    companySizes?: ICompanySize[];
    companyRevenues?: ICompanyRevenue[];
    industryRoles?: IIndustryRole[];
    jobTypes?: IJobType[];
    qualifications?: IQualification[];
    specializations?: ISpecialization[];
}

export function getDefaultMasterData(): IMasterData {
    return {
        countries: [],
        states: [],
        cities: [],
        degrees: [],
        industries: [],
        departments: [],
        roles: [],
        companySizes: [],
        companyRevenues: [],
        industryRoles: [],
        jobTypes: [],
        qualifications: [],
        specializations: [],
        skills: [],
        languages: [],
        interviewTypes: [],
        interviewRoundTypes: [],
        interviewerDesignations: [], 
        gradingSystem:[],
        notificationCategory:[]

    }
}