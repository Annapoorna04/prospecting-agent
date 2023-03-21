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

export interface IMasterData {
    countries: ICountry[];
    states: IState[];
    cities: ICity[];
    departments: IDepartment[];
    roles: IRole[];
    industries: IIndustry[];
    companyRevenues: ICompanyRevenue[];
    companySizes: ICompanySize[];
    industryRoles?: IIndustryRole[];
}