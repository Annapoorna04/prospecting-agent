export interface ICandidate {
	userProfileID: number;
	userID?: number;
	identityUserID?: string;
	email: string | undefined;
    firstName: string;
	lastName: string;
	mobile: string;
	phone?: string;
	industryRoleID: number;
	countryID: string;
	isVerified: boolean;
	detailID: number;
	gender: string;
	maritalStatus: string;
	dateOfBirth: string;
	language: string;
	address?: string;
	cityID?: string;
	stateID?: string;
	postalCode?: string;
	professionalSummary?: string;
	executiveSummary?: string;
	profilePhoto?: string;
	resume?: string;
	employments?: ICandidateEmployments[];
}

export interface ICandidateEmployments {
	createdBy?: string;
	createdDate?: string;
	modifiedBy?: string;
	modifiedDate?: string;
	isActive?: boolean;
	isDeleted?: boolean;
	userEmploymentID: number;
	companyName: string;
	jobTitle: string;
	employmentType: string;
	locationCity: string;
	isWorkingCurrently: boolean;
	startDate: string;
	endDate: string;
	industryID: number;
	noticePeriod: number;
	isBuyoutAvailable: boolean;
	jobDescription: string;
	media?: string;
	userProfileID: number;
}