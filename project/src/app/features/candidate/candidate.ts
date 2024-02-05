export interface Candidate {
    userID: number,
    phone: string,
    userProfileID: number,
    detailID: number,
    gender: string,
    maritalStatus: string,
    dateOfBirth: string,
    language: string,
    address: string,
    stateID: number,
    cityID: number,
    postalCode: string,
    professionalSummary: string,
    executiveSummary: string,
    createdBy: string,
    createdDate: string,
    modifiedBy: string,
    modifiedDate: string
}

export class CandidateData {
    static candidate: Candidate = {
        userID: 12,
        phone: "8688836",
        userProfileID: 1,
        detailID: 1,
        gender: "male",
        maritalStatus: "single",
        dateOfBirth: "2024-01-30T09:55:25.6962967Z",
        language: "hindi,english",
        address: " 1, Suite, 3 6-369, 405, Himayatnagar, Hyderabad, Telangana 500029",
        stateID: 2152,
        cityID: 25412,
        postalCode: "455255966",
        professionalSummary: ".Net Developer with 3 years of Experience",
        executiveSummary: ".Net Developer",
        createdBy: "test@test.com",
        createdDate: "2024-01-30T09:55:25.697689Z",
        modifiedBy: "test@test.com",
        modifiedDate: "2024-01-30T09:55:25.6976902Z"
    }
}