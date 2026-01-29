export interface JobStatus {
    userID: number;
    jobPostID: number;
    createdBy: string;
    createdDate: string;
    isActive: boolean;
    status?: string;
    jobAppliedID?: number;
    userSavedJobPostID?: number;
    isDeleted?: boolean;
}
export interface JobSearcher {
    jobTitle: string | null;
    cityID: Array<number | string>;
    countryID: number;
    minSalary: number;
    maxSalary: number | null;
    maxExp: number | null;
    minExp: number;
    modeOfWork: Array<number | string>;
    jobTypeID: Array<number | string>;
    pageOffSet: number;
    sortByNew: boolean;
    companyCode: any | null;
    userID: number;
    searchParam: string;
    jobPostedTime?: string; // 'week' | '15days' | 'month' | '3months' | '6months'
    sortBy?: string; // 'matchPercentage' | 'postedDate' | 'salary'
    sortOrder?: string; // 'asc' | 'desc'
    pageSize?: number;
}
export interface SearchJobResponse {
    data: SearchJobResponseData;
    message: string;
    statusCode: number;
    success: boolean;
}
export interface SearchJobResponseData {
    searchJobDataList: SearchJobDataList[];
    totalApplied: number;
    totalSaved: number;
    totalRecords: number;
    totalPages: number;
    maxSalary: number;
}
export interface SearchJobDataList {
    aboutCompany: string;
    companyName: string;
    compensation: number;
    currency?: string;
    days: number;
    description: string;
    isApplied: boolean;
    isSaved: boolean;
    jobPostID: number;
    jobPostLocations: Array<string>;
    jobPostSkills: Array<string>;
    jobPostSpecializations: string[];
    jobType: string;
    location: Array<string>;
    maxPay: number | null;
    minPay: number;
    modeOfWork: number;
    payScalePeriod: number;
    status: string;
    title: string;
    userSavedJobPostID?: number;
    jobAppliedID?: number;
    postedDate?: string;
    savedDate?: string;
    appliedDate?: string;
    jobPostCode: string;
    isVerifiedCandidate: boolean;
    matchPercentage?: number;
}

export interface CandidatePayload {
    success: boolean;
    statusCode: number;
    data: CandidateData;
    message: string;
}

export interface CandidateData {
    userProfileID: number;
    userID: number;
    user: UserData;
    userSkills: UserSkill[];
    userEmployments: UserEmployment[];
    userJobPreferences: UserJobPreferences;
    userQualifications: UserQualification[];
    userReferences: UserReference[];
    userDetails: UserDetails;
    userEducations: UserEducation[];
    userLocationPreferences: UserLocationPreference[];
    userProjects: UserProject[];
    userWorkPermits: UserWorkPermit[];
    userCareerBreak: UCB[];
}

export interface UserData {
    userID: number;
    identityUserID: string;
    email: string;
    firstName: string;
    lastname: string;
    phone: string;
    mobile: string;
    countryID: number;
    timezone?: string;
    isVerified: boolean;
    regDate?: string;
    createdBy: string;
    createdDate: string;
    modifiedBy: string;
    modifiedDate: string;
    isActive: boolean;
    isDeleted: boolean;
    isIDVerified: boolean;
}

export interface UserSkill {
    userSkillID: number;
    skillID: number;
    skillName?: string;
    userProfileID: number;
    yearsOfExperience: number;
    monthsOfExperience: number;
    formatedYearsOfExperience: string;
    isPrimary: boolean;
    createdBy: string;
    createdDate: string;
    modifiedBy?: string; // Added modifiedBy property
    modifiedDate: string;
    isActive: boolean;
    isDeleted: boolean;
    displaySkillName?: string;
}

export interface UserEmployment {
    userEmploymentID: number;
    companyName: string;
    jobTitle: string;
    employmentType: string;
    cityID: number;
    isWorkingCurrently: boolean;
    startDate: string;
    endDate: string;
    industryID: number;
    noticePeriod: number;
    isBuyoutAvailable: boolean;
    jobDescription: string;
    media: string;
    userProfileID: number;
    userProjects: Array<any>;
    createdBy: string;
    createdDate: string;
    modifiedDate: string;
    isActive: boolean;
    isDeleted: boolean;
}

export interface UserJobPreferences {
    userJobPreferenceID: number;
    expectedSalary: number;
    preferredJobType: string;
    preferredEmploymentType: string;
    userProfileID: number;
    openToWork: boolean;
    cityIDs: Array<number>;
    createdBy: string;
    createdDate: string;
    modifiedDate: string;
    isActive: boolean;
    isDeleted: boolean;
}

export interface UserQualification {
    userQualificationID: number;
    qualificationID: number;
    specializationID: number;
    yearPassed: number;
    isPursuing: boolean;
    status: string;
    userProfileID: number;
    createdBy: string;
    createdDate: string;
    modifiedDate: string;
    isActive: boolean;
    isDeleted: boolean;
}

export interface UserReference {
    userReferenceId: number;
    userProfileID: number;
    supervisorName: string;
    mobileNumber: string;
    email: string;
    isApproved: boolean;
    createdBy: string;
    createdDate: string;
    modifiedDate: string;
    isActive: boolean;
    isDeleted: boolean;
}

export interface UserDetails {
    detailID: number;
    gender: string;
    maritalStatus: string;
    dateOfBirth: string;
    language: string;
    userProfileID: number;
    address: string;
    stateID: number;
    cityID: number;
    postalCode: string;
    jobTitle?: string;
    professionalSummary: string;
    executiveSummary: string;
    createdBy: string;
    createdDate: string;
    modifiedDate: string;
    isActive: boolean;
    isDeleted: boolean;
    mobile: string;
    phone: string;
}

export interface UserEducation {
    userEducationID: number;
    school: string;
    degreeID: number;
    fieldofStudy: string;
    startDate: string;
    endDate: string;
    grade: string;
    activities: string;
    description: string;
    userProfileID: number;
    createdBy: string;
    createdDate: string;
    modifiedDate: string;
    isActive: boolean;
    isDeleted: boolean;
}

export interface UserLocationPreference {
    locationPreferenceID: number;
    cityID: number;
    userProfileID: number;
}

export interface UserProject {
    userProjectID: number;
    userEmploymentID: number;
    projectTitle: string;
    description: string;
    role: string;
    duration: number;
    teamSize: number;
    skills: string;
    userProfileID: number;
    status: string;
    createdBy: string;
    createdDate: string;
    modifiedDate: string;
    isActive: boolean;
    isDeleted: boolean;
}

export interface UserWorkPermit {
    userWorkPermitID: number;
    countryID: number;
    workPermitType: string;
    expiryDate: string;
    description: string;
    userProfileID: number;
    createdBy: string;
    createdDate: string;
    modifiedDate: string;
    isActive: boolean;
    isDeleted: boolean;
}

export interface UCB {
    userCareerBreakID: number;
    careerBreakType: string;
    description: string;
    cityID: number;
    isCurrentlyONBreak: boolean;
    startDate: string;
    endDate: string;
    userProfileID: number;
    createdBy: string;
    createdDate: string;
    modifiedDate: string;
    isActive: boolean;
    isDeleted: boolean;
}

export interface CandidateFeedback {
    interviewerFeedbackID: number,
    interviewScheduleID: number,
    rating: number,
    feedback: string,
    question: string,
    token: string
}

export interface CandidateInvitationResponse {
    userProfileID: 0;
    userSkillID: 0;
    countryID: number;
    mobile: string;
    companyID: number;
    firstName: string;
    lastName: string;
    email: string;
    overallExperience: number;
    gender: string;
    language: string;
    address: string;
    stateID: number;
    cityID: number;
    postalCode: string;
    professionalSummary: string;
    invitationFrom: number;
    jobPostID: number;
    maritalStatus: string;
    dateOfBirth: string;
    userSkills: UserSkill[];
}



