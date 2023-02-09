export interface ICompany {
    cityID: number;
    companyAddress: string;
    companyID: number;
    companyLogo: string;
    companyName: string;
    companyRevenueID: number;
    companySizeID: number;
    companyWebsiteUrl: string;
    countryID: number;
    departmentID: number;
    industryID: number;
    isActive: boolean;
    isDeleted: boolean;
    mobileCode: number;
    mobileNumber: string;
    phoneCode: number;
    phoneNumber: string;
    roleID: number;
    stateID: number;
    themeColour: string;
    vat: string;
    zipCode: string;

}

export function getDefaultCompany(): ICompany {
    let defaultCompany: ICompany = {
        companyName: '',
        companyID: 0,
        countryID: 0,
        companyLogo: '',
        phoneCode: 0,
        phoneNumber: '',
        mobileCode: 0,
        mobileNumber: '',
        stateID: 0,
        cityID: 0,
        industryID: 0,
        departmentID: 0,
        roleID: 0,
        zipCode: '',
        companySizeID: 0,
        companyWebsiteUrl: '',
        companyAddress: '',
        companyRevenueID: 0,
        vat: '',
        themeColour: '',
        isActive: true,
        isDeleted: false
    };
    return defaultCompany;
}

export function overWriteCompany(override: Partial<ICompany>): ICompany {
    const defaultCompany = getDefaultCompany();

    return Object.assign(defaultCompany, override);
}