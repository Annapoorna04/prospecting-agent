import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { Observable, of } from 'rxjs';
import { CandidatePayload } from './candidate';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

@Injectable()
export class CandidateService {

    loginData: any;
    //   getCandidateAppliedJobsUrl = '/api/Candidate/getcandidateappliedjobs';
    //   getCandidateDataUrl = 'https://hiperbrains-api-qa.azurewebsites.net/api/Candidate/getprofile';
    // getCandidateEducationUrl = '/api/Candidate/geteducation';
    // getCandidateEmploymentsUrl ='/api/Candidate/geteemployments';
    // getCandidateProjectsUrl = '/api/Candidate/getprojects';
    //   getCandidateQualificationsUrl = '/api/Candidate/getqualifications';
    // getCandidateWorkPermitsUrl = '/api/Candidate/getworkpermits';
    //    getCandidateJobPreferenceUrl = '/api/Candidate/getjobpreference';
    //   getCandidateSavedJobsUrl = '/api/Candidate/getcandidatesavedjobs';
    candidateJSON = {
        "success": true,
        "statusCode": 200,
        "data": {
            "userProfileID": 145,
            "userID": 488,
            "user": {
                "userID": 488,
                "identityUserID": "43b27cb0-edb4-42c6-b35b-8bcb21a21580",
                "email": "roshan@cherrysfineart.com",
                "firstName": "roshan",
                "lastname": "sharma",
                "phone": "+977-9847118318",
                "mobile": "+91-8971517241",
                "countryID": 101,
                "isVerified": true,
                "createdBy": "roshan@cherrysfineart.com",
                "createdDate": "2024-01-31T09:18:44.340658Z",
                "modifiedBy": "roshan@cherrysfineart.com",
                "modifiedDate": "2024-01-31T09:20:16.759419Z",
                "isActive": true,
                "isDeleted": false
            },
            "userSkills": [
                {
                    "userSkillID": 171,
                    "skillID": 1,
                    "userProfileID": 145,
                    "yearsOfExperience": 10,
                    "isPrimary": true,
                    "createdBy": "System",
                    "createdDate": "2024-02-01T11:34:45.9649Z",
                    "modifiedDate": "2024-02-01T11:34:56.937472Z",
                    "isActive": true,
                    "isDeleted": false
                },
                {
                    "userSkillID": 173,
                    "skillID": 1,
                    "userProfileID": 145,
                    "yearsOfExperience": 11,
                    "isPrimary": true,
                    "createdBy": "System",
                    "createdDate": "2024-02-01T11:59:33.890056Z",
                    "modifiedDate": "2024-02-01T11:59:36.959355Z",
                    "isActive": true,
                    "isDeleted": false
                }
            ],
            "userEmployments": [
                {
                    "userEmploymentID": 18,
                    "companyName": "string",
                    "jobTitle": "string",
                    "employmentType": "string",
                    "cityID": 1,
                    "isWorkingCurrently": true,
                    "startDate": "2024-02-01T11:29:19.566Z",
                    "endDate": "2024-02-01T11:29:19.566Z",
                    "industryID": 1,
                    "noticePeriod": 30,
                    "isBuyoutAvailable": true,
                    "jobDescription": "string",
                    "media": "string",
                    "userProfileID": 145,
                    "userProjects": [],
                    "createdBy": "System",
                    "createdDate": "2024-02-01T11:34:45.9649Z",
                    "modifiedDate": "2024-02-01T11:35:08.653434Z",
                    "isActive": true,
                    "isDeleted": false
                },
                {
                    "userEmploymentID": 20,
                    "companyName": "string",
                    "jobTitle": "string",
                    "employmentType": "string",
                    "cityID": 1,
                    "isWorkingCurrently": true,
                    "startDate": "2024-02-01T11:55:22.45Z",
                    "endDate": "2024-02-01T11:55:22.45Z",
                    "industryID": 1,
                    "noticePeriod": 0,
                    "isBuyoutAvailable": true,
                    "jobDescription": "string",
                    "media": "string",
                    "userProfileID": 145,
                    "userProjects": [],
                    "createdBy": "System",
                    "createdDate": "2024-02-01T11:59:33.890056Z",
                    "modifiedDate": "2024-02-01T11:59:39.591089Z",
                    "isActive": true,
                    "isDeleted": false
                }
            ],
            "userJobPreferences": {
                "userJobPreferenceID": 26,
                "expectedSalary": 6888,
                "preferredJobType": "string",
                "preferredEmploymentType": "string",
                "userProfileID": 145,
                "openToWork": true,
                "cityIDs": [
                    1,
                    1
                ],
                "createdBy": "System",
                "createdDate": "2024-02-01T11:59:33.890056Z",
                "modifiedDate": "2024-02-01T11:59:46.001987Z",
                "isActive": true,
                "isDeleted": false
            },
            "userQualifications": [
                {
                    "userQualificationID": 22,
                    "qualificationID": 1,
                    "specializationID": 1,
                    "yearPassed": 2019,
                    "isPursuing": true,
                    "status": "stim",
                    "userProfileID": 145,
                    "createdBy": "System",
                    "createdDate": "2024-02-01T11:34:45.9649Z",
                    "modifiedDate": "2024-02-01T11:35:26.695774Z",
                    "isActive": true,
                    "isDeleted": false
                },
                {
                    "userQualificationID": 24,
                    "qualificationID": 1,
                    "specializationID": 1,
                    "yearPassed": 1245,
                    "isPursuing": true,
                    "status": "string",
                    "userProfileID": 145,
                    "createdBy": "System",
                    "createdDate": "2024-02-01T11:59:33.890056Z",
                    "modifiedDate": "2024-02-01T11:59:43.277794Z",
                    "isActive": true,
                    "isDeleted": false
                }
            ],
            "userReferences": [
                {
                    "userReferenceId": 34,
                    "userProfileID": 145,
                    "supervisorName": "string",
                    "mobileNumber": "string",
                    "email": "string",
                    "isApproved": true,
                    "createdBy": "string",
                    "createdDate": "2024-02-02T11:02:45.978Z",
                    "modifiedDate": "2024-02-02T11:02:54.788363Z",
                    "isActive": true,
                    "isDeleted": false
                }
            ],
            "userDetails": {
                "detailID": 112,
                "gender": "male",
                "maritalStatus": "single",
                "dateOfBirth": "2023-12-31T18:15:00Z",
                "language": "nepaail",
                "userProfileID": 145,
                "address": "gfchjbkhgcfxdcvhjbgfhxgvchjg",
                "stateID": 4012,
                "cityID": 1,
                "postalCode": "345678765434567",
                "professionalSummary": "hgkjlhfdgxfcvbjlkihugyfhcvbjklihugiyfchvb",
                "executiveSummary": "gkhjgvbjlhkugyifcjbvmnkj;ihougiyfjgcvhbkjliougyhc",
                "createdBy": "roshan@cherrysfineart.com",
                "createdDate": "2024-01-31T09:20:16.759419Z",
                "modifiedDate": "2024-01-31T09:20:18.529258Z",
                "isActive": true,
                "isDeleted": false
            },
            "userEducations": [
                {
                    "userEducationID": 23,
                    "school": "string",
                    "degreeID": 1,
                    "fieldofStudy": "string",
                    "startDate": "2024-02-01T11:29:19.566Z",
                    "endDate": "2024-02-01T11:29:19.566Z",
                    "grade": "string",
                    "activities": "string",
                    "description": "string",
                    "userProfileID": 145,
                    "createdBy": "System",
                    "createdDate": "2024-02-01T11:34:45.9649Z",
                    "modifiedDate": "2024-02-01T11:35:03.33313Z",
                    "isActive": false,
                    "isDeleted": false
                },
                {
                    "userEducationID": 25,
                    "school": "string",
                    "degreeID": 1,
                    "fieldofStudy": "string",
                    "startDate": "2024-02-01T11:55:22.45Z",
                    "endDate": "2024-02-01T11:55:22.45Z",
                    "grade": "string",
                    "activities": "string",
                    "description": "string",
                    "userProfileID": 145,
                    "createdBy": "System",
                    "createdDate": "2024-02-01T11:59:33.890056Z",
                    "modifiedDate": "2024-02-01T11:59:38.36787Z",
                    "isActive": false,
                    "isDeleted": false
                }
            ],
            "userLocationPreferences": [
                {
                    "locationPreferenceID": 1,
                    "cityID": 1,
                    "userProfileID": 145
                },
                {
                    "locationPreferenceID": 3,
                    "cityID": 1,
                    "userProfileID": 145
                }
            ],
            "userProjects": [
                {
                    "userProjectID": 17,
                    "userEmploymentID": 20,
                    "projectTitle": "string",
                    "description": "string",
                    "role": "string",
                    "duration": 10,
                    "teamSize": 10,
                    "skills": "string",
                    "userProfileID": 145,
                    "status": "string",
                    "createdBy": "System",
                    "createdDate": "2024-02-01T11:59:33.890056Z",
                    "modifiedDate": "2024-02-01T11:59:40.816718Z",
                    "isActive": true,
                    "isDeleted": false
                }
            ],
            "userWorkPermits": [
                {
                    "userWorkPermitID": 17,
                    "countryID": 101,
                    "workPermitType": "string",
                    "expiryDate": "2024-02-01T11:29:19.566Z",
                    "description": "string",
                    "userProfileID": 145,
                    "createdBy": "System",
                    "createdDate": "2024-02-01T11:34:45.9649Z",
                    "modifiedDate": "2024-02-01T11:35:34.709965Z",
                    "isActive": true,
                    "isDeleted": false
                },
                {
                    "userWorkPermitID": 19,
                    "countryID": 101,
                    "workPermitType": "string",
                    "expiryDate": "2024-02-01T11:55:22.45Z",
                    "description": "string",
                    "userProfileID": 145,
                    "createdBy": "System",
                    "createdDate": "2024-02-01T11:59:33.890056Z",
                    "modifiedDate": "2024-02-01T11:59:44.622087Z",
                    "isActive": true,
                    "isDeleted": false
                }
            ],
            "userCareerBreak": [
                {
                    "userCareerBreakID": 1,
                    "careerBreakType": "string",
                    "description": "string",
                    "cityID": 1,
                    "isCurrentlyONBreak": true,
                    "startDate": "2024-02-01T11:29:19.566Z",
                    "endDate": "2024-02-01T11:29:19.566Z",
                    "userProfileID": 145,
                    "createdBy": "System",
                    "createdDate": "2024-02-01T11:34:45.9649Z",
                    "modifiedDate": "2024-02-01T11:35:16.208362Z",
                    "isActive": true,
                    "isDeleted": false
                },
                {
                    "userCareerBreakID": 3,
                    "careerBreakType": "string",
                    "description": "string",
                    "cityID": 1,
                    "isCurrentlyONBreak": true,
                    "startDate": "2024-02-01T11:55:22.45Z",
                    "endDate": "2024-02-01T11:55:22.45Z",
                    "userProfileID": 145,
                    "createdBy": "System",
                    "createdDate": "2024-02-01T11:59:33.890056Z",
                    "modifiedDate": "2024-02-01T11:59:42.053838Z",
                    "isActive": true,
                    "isDeleted": false
                }
            ]
        },
        "message": "User Details response data"
    };

    constructor(private http: HttpClient, @Inject(PLATFORM_ID) private platformId: Object) {
        if (isPlatformBrowser(this.platformId)) {
            let data = localStorage.getItem('loginData');
            if (data) {
                this.loginData = JSON.parse(data);
            }
        }
    }

    getCandidateData(companyID: number | null = null): Observable<CandidatePayload> {
        const url = `${environment.aggBaseUrl}/Candidate/getprofile?userID=${this.loginData.user.userID}`;
        return this.http.get<CandidatePayload>(url);
    }
}
