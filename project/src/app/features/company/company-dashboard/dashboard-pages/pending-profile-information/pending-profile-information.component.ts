import { Component, OnInit } from '@angular/core';
import { UserService } from '../../../../../shared/services/user.service';
import { Router } from '@angular/router';
import { CompanyService } from '../../../services/company.service';
import { LoadingSpinnerService } from '../../../../../shared/services/loading-spinner.service';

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
  searchUsers: any[] = []; // For dropdown data

  constructor(
    private userService: UserService,
    private router: Router,
    private companyService: CompanyService,
    private loadingService: LoadingSpinnerService
  ) {}

  ngOnInit(): void {
    this.loadUserProfile();
    this.loadAllCompanyUsersForDropdown();
  }

  loadUserProfile(): void {
    const loginData: any = this.userService.getLoginData();
    if (loginData && loginData.userID) {
      this.isLoading = true;
      // Fetch complete user profile data from API
      this.companyService.getCompanyUser(loginData.userID).subscribe({
        next: (data: any) => {
          this.fetchedData = data.data;
          this.isLoading = false;
        },
        error: (err: any) => {
          // Fallback to login data if API fails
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
      // Call API with company ID and empty search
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
      // Load all company users for dropdown with empty search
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

  // Profile completion percentage calculation (same as view-user-profile)
  getProfileCompletionPercentage(): number {
    if (!this.fetchedData) {
      return 0; // Return 0 if no data is loaded yet
    }

    let completedFields = 0;
    let totalFields = 0;

    // Basic profile fields (8 fields)
    totalFields += 8;
    if (this.fetchedData.firstName) completedFields++;
    if (this.fetchedData.lastname) completedFields++;
    if (this.fetchedData.email) completedFields++;
    if (this.fetchedData.mobile) completedFields++;
    if (this.fetchedData.userRoles && this.fetchedData.userRoles.length > 0) completedFields++;
    if (this.fetchedData.departmentID) completedFields++;
    if (this.fetchedData.address) completedFields++;
    if (this.fetchedData.dateOfBirth) completedFields++;

    // Skills (1 field)
    totalFields += 1;
    if (this.fetchedData?.userSkills && this.fetchedData.userSkills.length > 0) completedFields++;

    // Location fields (3 fields)
    totalFields += 3;
    if (this.fetchedData?.cityID) completedFields++;
    if (this.fetchedData?.stateID) completedFields++;
    if (this.fetchedData?.countryID) completedFields++;

    const percentage = totalFields > 0 ? Math.round((completedFields / totalFields) * 100) : 0;
    
    return percentage;
  }

  // Calculate stroke dasharray for SVG circle progress
  getStrokeDasharray(): string {
    const percentage = this.getProfileCompletionPercentage();
    return `${percentage}, 100`;
  }

  // Get status class for styling based on completion percentage
  getCompletionStatusClass(): string {
    const percentage = this.getProfileCompletionPercentage();
    if (percentage < 30) return 'low';
    if (percentage >= 30 && percentage < 70) return 'medium';
    return 'high';
  }

  // Navigate to profile completion
  onCompleteProfile(): void {
    this.router.navigateByUrl('/company/view-user');
  }
}
