import { ICity, ICompanyRevenue, ICompanySize, ICountry, IDepartment, IIndustry, IIndustryRole, IMasterData, IRole, IState } from "src/app/shared/models/master-data.model";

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
}

export function getDefaultMasterData(): IMasterData {
    return {
        countries: [],
    states: [],
    cities: [],
    industries: [],
    departments: [],
    roles: [],
    companySizes: [],
    companyRevenues: [],
    industryRoles: []
    }
}