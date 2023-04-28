export interface ICandidate {
	userProfileID: number;
	userID: number;
	identityUserID?: string;
	email: string;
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
}