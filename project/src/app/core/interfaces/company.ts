import { ICompanyBenefit } from "../../features/company/job-post/models/job-post.model";
import { ILocation } from "../../shared/models/shared.models";

export interface ICompany {
    companyAddress: string;
    companyID: number;
    companyLogo: string | null;
    companyLogoFileType?: string | null;
    companyName: string;
    companyRevenueID: number | null;
    companySizeID: number | null;
    companyWebsiteUrl: string;
    aboutCompany: string;
    industryID: number | null;
    isActive: boolean;
    isDeleted: boolean;
    // industryRoleID: number;
    themeColour: string | null;
    vat: string;
    companyCode: string | null,
    containerName: string | null,
    createdBy: string | null;
    createdDate: Date | null;
    modifiedBy: string | null;
    modifiedDate: Date | null;
    // mobileCode?: number;
    // mobileNumber?: string;
    phoneCode?: number;
    phone: string | null;
    phoneNumber?: string;
    countryID?: number | null;
    stateID?: number;
    cityID?: number;
    zipCode?: string;
    userID?: number | null;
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
        companyLogoFileType:'',
        aboutCompany: '',
        phoneCode: 0,
        phoneNumber: '',
        // mobileCode: 0,
        // mobileNumber: '',
        stateID: 0,
        cityID: 0,
        industryID: 0,
        // industryRoleID: 0,
        zipCode: '',
        companySizeID: 0,
        companyWebsiteUrl: '',
        companyAddress: '',
        companyRevenueID: null,
        vat: '',
        themeColour: '',
        userID: null,
        companyCode: null,
        containerName: null,
        phone: null,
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