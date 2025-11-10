import { Component, OnInit } from '@angular/core';
import { UserService } from '../../../../../shared/services/user.service';
import { Router } from '@angular/router';
import { CompanyService } from '../../../services/company.service';
import { LoadingSpinnerService } from '../../../../../shared/services/loading-spinner.service';
import { CandidateService } from '../../../../candidate/candidate.service';
import { CommonService } from '../../../../../shared/services/common.service';
@Component({
  selector: 'hb-pending-profile-information',
  templateUrl: './pending-profile-information.component.html',
  styleUrl: './pending-profile-information.component.scss'
})
export class PendingProfileInformationComponent implements OnInit {
  fetchedData: any = null;
  loginData: any = null;
  isLoading: boolean = true;
  companyUsers: any[] = [];
  searchUsers: any[] = [];
  isInterviewer: boolean = false;
  interviewerData: any = null;
  userImageUrl: any;
  validImage = false;
  userCertifications: any[] = [];
  images = {
    dummy: `/assets/app-images/dummy-user.png`,
  };
  constructor(
    private userService: UserService,
    private router: Router,
    private companyService: CompanyService,
    private loadingService: LoadingSpinnerService,
    private candidateService: CandidateService,
    private commonService: CommonService
  ) { }
  ngOnInit(): void {
    const loginData: any = this.userService.getLoginData();
    this.loginData = loginData;
    const currentUrl = this.router.url || window.location.pathname;
    this.isInterviewer = currentUrl.includes('/interviewer/') ||
      (!loginData?.companyID && loginData?.userDetail?.userProfileID);
    if (this.isInterviewer) {
      this.loadInterviewerProfile();
    } else {
      this.loadUserProfile();
      this.loadAllCompanyUsersForDropdown();
    }
  }
  loadInterviewerProfile(): void {
    this.isLoading = true;
    this.candidateService.getInterviewerData().subscribe({
      next: (interviewerDetails: any) => {
        this.interviewerData = interviewerDetails.data;
        this.fetchedData = interviewerDetails.data;
        if (interviewerDetails.data.user.profilePhoto) {
          this.commonService.getFiles(interviewerDetails.data.user.profilePhoto).subscribe({
            next: (res: Blob) => {
              const url = URL.createObjectURL(res);
              const img = new Image();
              img.src = url;
              img.onload = () => {
                this.userImageUrl = url;
                this.validImage = true;
              };
              img.onerror = () => {
                this.validImage = false;
                URL.revokeObjectURL(url);
              };
            },
            error: (err) => {
              this.validImage = false;
            }
          });
        }
        this.loadUserCertificates();
        this.isLoading = false;
      },
      error: (error: any) => {
        this.isLoading = false;
        this.fetchedData = this.loginData;
      }
    });
  }
  loadUserCertificates(): void {
    const userID = this.loginData?.user?.userID || this.loginData?.userID;
    if (userID) {
      this.commonService.getUserCertificates(userID).subscribe({
        next: (response: any) => {
          if (response.success && response.data) {
            this.userCertifications = response.data;
          }
        },
        error: () => {
        }
      });
    }
  }
  loadUserProfile(): void {
    const loginData: any = this.userService.getLoginData();
    if (loginData && loginData.userID) {
      this.isLoading = true;
      this.companyService.getCompanyUser(loginData.userID).subscribe({
        next: (data: any) => {
          this.fetchedData = data.data;
          this.isLoading = false;
        },
        error: (err: any) => {
          this.fetchedData = loginData;
          this.isLoading = false;
        }
      });
    } else {
      this.isLoading = false;
    }
  }
  loadCompanyUsers(): void {
    const loginData: any = this.userService.getLoginData();
    if (loginData && loginData.companyID) {
      this.companyService.getCompanyUsersInterviewersRecruiters(loginData.companyID, '')
        .subscribe({
          next: (response: any) => {
            if (response.success && response.data) {
              this.companyUsers = response.data.map((user: any) => ({
                ...user,
                displayName: `${user.firstName} ${user.lastName}`,
              }));
            } else {
              this.companyUsers = [];
            }
          },
          error: (error: any) => {
            this.companyUsers = [];
          }
        });
    } else {
    }
  }
  loadAllCompanyUsersForDropdown(): void {
    const loginData: any = this.userService.getLoginData();
    if (loginData && loginData.companyID) {
      this.companyService.getCompanyUsersInterviewersRecruiters(loginData.companyID, '')
        .subscribe({
          next: (response: any) => {
            if (response.success && response.data) {
              this.searchUsers = response.data.map((user: any) => ({
                ...user,
                displayName: `${user.firstName} ${user.lastName}`,
              }));
            } else {
              this.searchUsers = [];
            }
          },
          error: (error: any) => {
            this.searchUsers = [];
          }
        });
    } else {
    }
  }
  getProfileCompletionPercentage(): number {
    if (this.isInterviewer) {
      return this.calculateInterviewerProfileCompletion();
    } else {
      return this.calculateCompanyUserProfileCompletion();
    }
  }
  calculateInterviewerProfileCompletion(): number {
    if (!this.interviewerData) {
      return 0;
    }
    let filledSections = 0;
    const totalSections = 8;
    if (this.validImage && this.userImageUrl && this.userImageUrl !== this.images.dummy) {
      filledSections++;
    }
    if (this.interviewerData.userDetails?.overallExperience !== null &&
      this.interviewerData.userDetails?.overallExperience !== undefined) {
      filledSections++;
    }
    if (this.interviewerData.interviewPreferences &&
      (Array.isArray(this.interviewerData.interviewPreferences) ?
        this.interviewerData.interviewPreferences.length > 0 :
        Object.keys(this.interviewerData.interviewPreferences).length > 0)) {
      filledSections++;
    }
    if (this.interviewerData.user?.resume) {
      filledSections++;
    }
    if (this.interviewerData.userEducations?.length > 0) {
      filledSections++;
    }
    if (this.interviewerData.userEmployments?.length > 0) {
      filledSections++;
    }
    if (this.interviewerData.userSkills?.length > 0) {
      filledSections++;
    }
    if (this.userCertifications?.length > 0) {
      filledSections++;
    }
    return Math.round((filledSections / totalSections) * 100);
  }
  calculateCompanyUserProfileCompletion(): number {
    if (!this.fetchedData) {
      return 0;
    }
    let completedFields = 0;
    let totalFields = 0;
    totalFields += 8;
    if (this.fetchedData.firstName) completedFields++;
    if (this.fetchedData.lastname) completedFields++;
    if (this.fetchedData.email) completedFields++;
    if (this.fetchedData.mobile) completedFields++;
    if (this.fetchedData.userRoles && this.fetchedData.userRoles.length > 0) completedFields++;
    if (this.fetchedData.departmentID) completedFields++;
    if (this.fetchedData.address) completedFields++;
    if (this.fetchedData.dateOfBirth) completedFields++;
    totalFields += 1;
    if (this.fetchedData?.userSkills && this.fetchedData.userSkills.length > 0) completedFields++;
    totalFields += 3;
    if (this.fetchedData?.cityID) completedFields++;
    if (this.fetchedData?.stateID) completedFields++;
    if (this.fetchedData?.countryID) completedFields++;
    const percentage = totalFields > 0 ? Math.round((completedFields / totalFields) * 100) : 0;
    return percentage;
  }
  getStrokeDasharray(): string {
    const percentage = this.getProfileCompletionPercentage();
    return `${percentage}, 100`;
  }
  getCompletionStatusClass(): string {
    const percentage = this.getProfileCompletionPercentage();
    if (percentage < 30) return 'low';
    if (percentage >= 30 && percentage < 70) return 'medium';
    return 'high';
  }
  onCompleteProfile(): void {
    if (this.isInterviewer) {
      this.router.navigateByUrl('/interviewer/view-profile');
    } else {
      this.router.navigateByUrl('/company/view-user');
    }
  }
}
