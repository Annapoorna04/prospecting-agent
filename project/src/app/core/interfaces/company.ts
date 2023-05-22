import { ICompanyBenefit } from "src/app/features/company/job-post/models/job-post.model";
import { ILocation } from "src/app/shared/models/shared.models";

export interface ICompany {
    companyAddress: string;
    companyID: number;
    companyLogo: string;
    companyName: string;
    companyRevenueID: number;
    companySizeID: number;
    companyWebsiteUrl: string;
    aboutCompany: string;
    departmentID: number;
    industryID: number;
    isActive: boolean;
    isDeleted: boolean;
    industryRoleID: number;
    themeColour: string;
    vat: string;
    createdBy: string;
    createdDate: Date;
    modifiedBy: string;
    modifiedDate: Date;
    mobileCode?: number;
    mobileNumber?: string;
    phoneCode?: number;
    phoneNumber?: string;
    countryID?: number;
    stateID?: number;
    cityID?: number;
    zipCode?: string;
    userID?: number;
    locations?: ILocation[];
    identityUserID?: string;
    benefits?: ICompanyBenefit[];
}

export function getDefaultCompany(): ICompany {
    let defaultCompany: ICompany = {
        companyName: '',
        companyID: 0,
        countryID: 0,
        companyLogo: '',
        aboutCompany: '',
        phoneCode: 0,
        phoneNumber: '',
        mobileCode: 0,
        mobileNumber: '',
        stateID: 0,
        cityID: 0,
        industryID: 0,
        departmentID: 0,
        industryRoleID: 0,
        zipCode: '',
        companySizeID: 0,
        companyWebsiteUrl: '',
        companyAddress: '',
        companyRevenueID: 0,
        vat: '',
        themeColour: '',
        isActive: true,
        isDeleted: false,
        createdBy: '',
        createdDate: new Date(),
        modifiedBy: '',
        modifiedDate: new Date(),
        locations: []
        };
    return defaultCompany;
}

export function overWriteCompany(override: Partial<ICompany>): ICompany {
    const defaultCompany = getDefaultCompany();

    return Object.assign(defaultCompany, override);
}