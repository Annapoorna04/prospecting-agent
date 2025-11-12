import { Component, Input, OnInit, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { CandidateService } from '../../../candidate.service';
import { CommonService } from '../../../../../shared/services/common.service';
import { UserService } from '../../../../../shared/services/user.service';
import { LoadingSpinnerService } from '../../../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';
import { ConfirmationService } from 'primeng/api';
import { PaymentService } from '../../../../company/services/payment.service';
import { Store, select } from '@ngrx/store';
import { IAppState } from '../../../../../core/store/core.state';
import { selectMasterData } from '../../../../../core/store/master-data/master-data.selectors';
import { IMasterData } from '../../../../../shared/models/master-data.model';

@Component({
  selector: 'hb-welcome-section',
  templateUrl: './welcome-section.component.html',
  styleUrls: ['./welcome-section.component.scss']
})
export class WelcomeSectionComponent implements OnInit {
  @Input() user: any = {};
  
  // Open to work status
  isOpenToWork: boolean = true; // Default to open to work

  // Profile statistics
  profileViews: number = 0;
  recruiterActions: number = 0;
  jobApplied: number = 0;
  scheduledInterview: number = 0;
  
  // Profile completion data
  profileCompletionPercentage: number = 0;
  employabilityScore: number = 0;
  userProfile: any = { userProfile: '', userProfileFileType: '' };
  userDetails: any = {};
  userSkills: any[] = [];
  userEducations: any[] = [];
  userEmployments: any[] = [];
  userWorkPermits: any[] = [];
  userLocationPreferences: any[] = [];
  userProjects: any[] = [];
  pdfUrl: string = '';
  
  // Login data
  loginData: any = {};
  
  // Display data
  displayHeadline: string = '';
  
  // Master data
  masterData: IMasterData | null = null;

  constructor(
    private router: Router,
    private candidateService: CandidateService,
    private commonService: CommonService,
    private userService: UserService,
    private spinnerService: LoadingSpinnerService,
    private toastService: MessageService,
    private confirmationService: ConfirmationService,
    private paymentService: PaymentService,
    private cdr: ChangeDetectorRef,
    private store: Store<IAppState>
  ) {}

  ngOnInit(): void {
    this.loginData = this.userService.getLoginData();
    
    // Load master data
    this.store.select(selectMasterData).subscribe((masterData) => {
      this.masterData = masterData;
    });
    
    this.loadProfileStatistics();
    this.loadProfileData();
  }

  get currentTimeGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }

  // Load profile statistics from API
  loadProfileStatistics(): void {
    // Get userID from localStorage
    const loginData = localStorage.getItem('loginData');
    if (loginData) {
      const userData = JSON.parse(loginData);
      const userID = userData?.user?.userID;

      if (userID) {
        console.log('Loading profile statistics for userID:', userID);
        this.candidateService.getCandidateApplicationCount(userID).subscribe({
          next: (response) => {
            console.log('Profile statistics response:', response);
            if (response && response.data) {
              this.profileViews = response.data.profileViewers || 0;
              this.recruiterActions = response.data.profileViewers || 0; // Using profileViewers for now as per your note
              this.jobApplied = response.data.jobApplyed || 0;
              this.scheduledInterview = response.data.scheduledInterview || 0;
              console.log('Updated profileViews:', this.profileViews);
              console.log('Updated recruiterActions:', this.recruiterActions);
              // Manually trigger change detection
              this.cdr.detectChanges();
            } else {
              console.warn('No data in response');
            }
          },
          error: (error) => {
            console.error('Error loading profile statistics:', error);
          }
        });
      } else {
        console.warn('No userID found in loginData');
      }
    } else {
      console.warn('No loginData found in localStorage');
    }
  }

  // Toggle open to work status
  toggleOpenToWork(): void {
    this.isOpenToWork = !this.isOpenToWork;
    
    // Show loading
    this.spinnerService.showLoading();
    
    // Prepare the payload for the API - include all existing fields to keep them unchanged
    // Use camelCase format as per Candidate/update endpoint
    const payload = {
        detailID: this.userDetails.detailID,
        userProfileID: this.loginData?.userDetail?.userProfileID,
        openToWork: this.isOpenToWork,
        // Include all other fields from userDetails to maintain them
        gender: this.userDetails.gender || '',
        maritalStatus: this.userDetails.maritalStatus || '',
        dateOfBirth: this.userDetails.dateOfBirth || '',
        language: this.userDetails.language || '',
        address: this.userDetails.address || '',
        stateID: this.userDetails.stateID || 0,
        cityID: this.userDetails.cityID || 0,
        postalCode: this.userDetails.postalCode || '',
        professionalSummary: this.userDetails.professionalSummary || '',
        executiveSummary: this.userDetails.executiveSummary || '',
        overallExperience: this.userDetails.overallExperience || 0,
        userID: this.loginData?.user?.userID || 0,
        countryID: this.loginData?.user?.countryID || 0
    };
    
    // Call the API
    this.candidateService.updateUserDetail(payload).subscribe({
        next: (response: any) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
                severity: 'success',
                summary: 'Status Updated',
                detail: this.isOpenToWork ? 'You are now open to work' : 'Open to work status removed',
                life: 2500
            });
            
            // Update local userDetails
            this.userDetails.openToWork = this.isOpenToWork;
            
            // Update loginData in localStorage
            if (this.loginData?.userDetail) {
                this.loginData.userDetail.openToWork = this.isOpenToWork;
                localStorage.setItem('loginData', JSON.stringify(this.loginData));
            }
            
            this.cdr.detectChanges();
        },
        error: (error: any) => {
            this.spinnerService.hideLoading();
            // Revert the toggle on error
            this.isOpenToWork = !this.isOpenToWork;
            this.toastService.add({
                severity: 'error',
                summary: 'Error',
                detail: error.error?.message || 'Failed to update open to work status',
                life: 3000
            });
        }
    });
  }

  // Handle verify profile button click (same logic as candidate-profile component)
  handleVerifyProfile(): void {
    this.spinnerService.showLoading();
    this.commonService.checkKYCVerification(this.loginData?.userDetail?.userProfileID).subscribe({
      next: (data: any) => {
        if (data.data) {
          this.router.navigate(['/id-verification']);
          this.checkPayment();
        } else {
          this.spinnerService.hideLoading();
          let userDetailObject = { ...this.loginData, isKYC: false }
          localStorage.setItem('loginData', JSON.stringify(userDetailObject))
          this.loginData = userDetailObject
          this.router.navigate(['/user-idverification'])
        }
      }, 
      error: (err: Error) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage()
        });
      }
    })
  }

  // Navigate to complete profile
  handleCompleteProfile(): void {
    this.router.navigate(['/jobseeker/view-profile']);
  }

  // Check payment status and show confirmation dialog
  checkPayment(): void {
    this.commonService.getPaymentStatus(this.loginData.user.userID).subscribe({
      next: (data: any) => {
        this.spinnerService.hideLoading();
        if (!data.data.allowForIDVerification) {
          this.confirmationService.confirm({
            message: 'If your ID is verified, you will be added to the preferred list of all companies and receive priority consideration.<br><br>To proceed with ID Verification, a fee of $5 will be charged. Do you want to proceed?',
            header: 'ID Verification',
            icon: 'pi pi-info-circle',
            accept: () => {
              this.goToPayment()
            },
            reject: () => { }
          })
        } else {
          this.getPlaidURL();
        }
      },
      error: (error: any) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error verifying profile',
          detail: error.error.message,
          life: 2500
        });
      }
    })
  }

  // Go to payment
  goToPayment(): void {
    this.spinnerService.showLoading();
    let payload = {
      paymentID: 0,
      userID: this.loginData?.user.userID,
      currency: 'usd',
      createdBy: this.loginData?.user.email,
      domain: window.location.origin,
      returnURL: window.location.origin + '/jobseeker/view-profile'
    }
    this.paymentService.idVerificationPayment(payload).subscribe({
      next: (res: any) => {
        this.spinnerService.hideLoading();
        window.location.href = res.data;
      }, 
      error: (err: Error) => {
        this.spinnerService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage()
        });
      }
    })
  }

  // Get Plaid URL
  getPlaidURL(): void {
    // This would be implemented similar to the candidate-profile component
    this.spinnerService.hideLoading();
    this.toastService.add({
      severity: 'info',
      summary: 'Info',
      detail: 'Redirecting to verification...',
      life: 2500
    });
  }

  // Load profile data to calculate completion percentage
  loadProfileData(): void {
    this.candidateService.getCandidateData().subscribe({
      next: (candidatePayload: any) => {
        this.user = candidatePayload.data.user;
        this.userDetails = candidatePayload.data.userDetails;
        
        // Copy professionalSummary from executiveSummary if missing (same as candidate-profile)
        if (!this.userDetails?.professionalSummary && this.userDetails?.executiveSummary) {
          this.userDetails.professionalSummary = this.userDetails.executiveSummary;
        }
        
        // Store profile photo exactly like candidate-profile component (string)
        this.userProfile = candidatePayload.data.user.profilePhoto;
        this.pdfUrl = candidatePayload.data?.user?.resume || '';
        this.userSkills = candidatePayload.data.userSkills || [];
        this.userEducations = candidatePayload.data.userEducations || [];
        this.userEmployments = candidatePayload.data.userEmployments || [];
        
        // Create currentCompanies like candidate-profile component
        this.userEmployments = this.userEmployments.map((dat: any) => {
          let employmentWithProjects = { ...dat, project: [] };
          return employmentWithProjects;
        });
        
        this.userWorkPermits = candidatePayload.data.userWorkPermits || [];
        this.userLocationPreferences = candidatePayload.data.userLocationPreferences || [];
        this.userProjects = candidatePayload.data.userProjects || [];
        
        // Add jobTitle and headline to userDetails for display (same as candidate-profile)
        if (!this.userDetails.jobTitle && this.userEmployments && this.userEmployments.length > 0) {
            this.userDetails.jobTitle = this.extractJobTitleFromEmployment();
        }
        // Set headline from executiveSummary only if headline doesn't exist
        if (!this.userDetails.headline && this.userDetails.executiveSummary) {
            this.userDetails.headline = this.userDetails.executiveSummary;
        }
        
        // Set initial OpenToWork status
        this.isOpenToWork = this.userDetails.openToWork || false;
        
        // Use headline from userDetails
        this.displayHeadline = this.userDetails.headline || '';
        
        // Calculate profile completion percentage - use cached value from profile page
        this.profileCompletionPercentage = this.getProfileCompletionFromCache();
        
        // Debug logging
        console.log('=== Profile Completion Debug ===');
        console.log('Profile completion percentage:', this.profileCompletionPercentage);
        console.log('userDetails:', this.userDetails);
        console.log('userSkills:', this.userSkills);
        console.log('userEducations:', this.userEducations);
        console.log('userEmployments:', this.userEmployments);
        console.log('userWorkPermits:', this.userWorkPermits);
        console.log('userLocationPreferences:', this.userLocationPreferences);
        console.log('pdfUrl:', this.pdfUrl);
        console.log('userProfile:', this.userProfile);
        
        // Calculate employability score
        this.employabilityScore = this.calculateEmployabilityScore();
        
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error loading profile data:', error);
      }
    });
  }

  // Calculate profile completion percentage (same logic as candidate-profile component)
  calculateProfileCompletion(): number {
    if (!this.userDetails) return 0;
    
    const sections = [
      // Basic Info
      { name: 'firstName&lastname', hasData: !!(this.user?.firstName && this.user?.lastname), weight: 1 },
      { name: 'email', hasData: !!(this.user?.email), weight: 1 },
      { name: 'mobile', hasData: !!(this.user?.mobile), weight: 1 },
      { name: 'address', hasData: !!(this.userDetails?.address), weight: 1 },
      { name: 'cityID', hasData: !!(this.userDetails?.cityID), weight: 1 },
      { name: 'stateID', hasData: !!(this.userDetails?.stateID), weight: 1 },
      { name: 'countryID', hasData: !!(this.userDetails?.countryID), weight: 1 },
      { name: 'postalCode', hasData: !!(this.userDetails?.postalCode), weight: 1 },
      
      // Professional Info
      { name: 'professionalSummary', hasData: !!(this.userDetails?.professionalSummary), weight: 1 },
      { name: 'jobTitle', hasData: !!(this.userDetails?.jobTitle), weight: 1 },
      { name: 'headline', hasData: !!(this.userDetails?.headline), weight: 1 },
      { name: 'overallExperience', hasData: !!(this.userDetails?.overallExperience), weight: 1 },
      
      // Skills
      { name: 'skills', hasData: !!(this.userSkills && this.userSkills.length > 0), weight: 1 },
      
      // Education
      { name: 'educations', hasData: !!(this.userEducations && this.userEducations.length > 0), weight: 1 },
      
      // Employment
      { name: 'employments', hasData: !!(this.userEmployments && this.userEmployments.length > 0), weight: 1 },
      
      // Work Permit
      { name: 'workPermits', hasData: !!(this.userWorkPermits && this.userWorkPermits.length > 0), weight: 1 },
      
      // Job Preferences
      { name: 'locationPreferences', hasData: !!(this.userLocationPreferences && this.userLocationPreferences.length > 0), weight: 1 },
      
      // Resume
      { name: 'resume', hasData: !!(this.pdfUrl), weight: 1 },
      
      // Profile Photo
      { name: 'profilePhoto', hasData: !!(this.userProfile && this.userProfile.userProfile), weight: 1 }
    ];
    
    const totalWeight = sections.reduce((sum, section) => sum + section.weight, 0);
    const completedWeight = sections.reduce((sum, section) => sum + (section.hasData ? section.weight : 0), 0);
    
    // Debug: log each section with values
    console.log('=== Section Details (Welcome Section) ===');
    sections.forEach(section => {
      console.log(`${section.name}: ${section.hasData ? '✓' : '✗'}`, this.getValueForSection(section.name));
    });
    
    console.log('Total sections:', totalWeight);
    console.log('Completed sections:', completedWeight);
    console.log('Percentage:', Math.round((completedWeight / totalWeight) * 100));
    
    return Math.round((completedWeight / totalWeight) * 100);
  }

  // Generate headline from skills (same logic as candidate-profile component)
  generateHeadlineFromSkills(): string {
    const allSkills = new Set<string>();
    
    // Add skills from userSkills
    if (this.userSkills && this.userSkills.length > 0) {
      this.userSkills.forEach((skill: any) => {
        // Try to get skill name from master data
        const skillData = this.masterData?.skills?.find((s: any) => s.skillID === skill.skillID);
        if (skillData) {
          allSkills.add(skillData.skillName);
        }
      });
    }
    
    // Add skills from projects
    if (this.userProjects && this.userProjects.length > 0) {
      this.userProjects.forEach((project: any) => {
        if (project.skillsUsed) {
          const projectSkills = project.skillsUsed.split(',').map((s: string) => s.trim());
          projectSkills.forEach((skill: string) => {
            if (skill) allSkills.add(skill);
          });
        }
      });
    }
    
    return Array.from(allSkills).join(' | ');
  }

  // Calculate employability score based on profile completeness and skills
  calculateEmployabilityScore(): number {
    if (!this.userDetails) return 0;
    
    let score = 0;
    let maxScore = 100;
    
    // Basic Info (10 points)
    if (this.user?.firstName && this.user?.lastname) score += 2;
    if (this.user?.email) score += 1;
    if (this.user?.mobile) score += 1;
    if (this.userDetails?.address) score += 1;
    if (this.userDetails?.cityID) score += 1;
    if (this.userDetails?.stateID) score += 1;
    if (this.userDetails?.countryID) score += 1;
    if (this.userDetails?.postalCode) score += 1;
    if (this.userDetails?.dateOfBirth) score += 1;
    
    // Professional Info (20 points)
    if (this.userDetails?.professionalSummary) score += 5;
    if (this.userDetails?.jobTitle) score += 3;
    if (this.userDetails?.headline) score += 2;
    if (this.userDetails?.overallExperience) score += 5;
    if (this.userDetails?.gender) score += 1;
    if (this.userDetails?.maritalStatus) score += 1;
    if (this.userDetails?.language) score += 3;
    
    // Skills (20 points) - Weighted more heavily
    if (this.userSkills && this.userSkills.length > 0) {
      score += Math.min(20, this.userSkills.length * 2); // 2 points per skill, max 20
    }
    
    // Education (15 points)
    if (this.userEducations && this.userEducations.length > 0) {
      score += Math.min(15, this.userEducations.length * 5); // 5 points per education, max 15
    }
    
    // Employment (15 points)
    if (this.userEmployments && this.userEmployments.length > 0) {
      score += Math.min(15, this.userEmployments.length * 5); // 5 points per employment, max 15
    }
    
    // Work Permit (5 points)
    if (this.userWorkPermits && this.userWorkPermits.length > 0) score += 5;
    
    // Job Preferences (5 points)
    if (this.userLocationPreferences && this.userLocationPreferences.length > 0) score += 5;
    
    // Resume (5 points)
    if (this.pdfUrl) score += 5;
    
    // Profile Photo (5 points)
    if (this.userProfile) score += 5;
    
    return Math.min(100, Math.round(score));
  }

  // Extract job title from employment experience (same as candidate-profile component)
  extractJobTitleFromEmployment(): string {
    if (!this.userEmployments || this.userEmployments.length === 0) return '';
    
    const currentCompanies = this.userEmployments;
    
    // First, prioritize jobs with "Present" end date (current jobs)
    const currentJobs = currentCompanies.filter((emp: any) => 
      !emp.endDate || emp.endDate === '0001-01-01T00:00:00' || emp.isWorkingCurrently
    );
    
    if (currentJobs.length > 0) {
      // Sort current jobs by start date (most recent first)
      const sortedCurrentJobs = currentJobs.sort((a: any, b: any) => 
        new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
      );
      return sortedCurrentJobs[0]?.jobTitle || '';
    }
    
    // If no current jobs, get the most recent past job
    const sortedCompanies = currentCompanies.sort((a: any, b: any) => 
      new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
    );
    return sortedCompanies[0]?.jobTitle || '';
  }
  
  // Helper function to get value for debugging
  getValueForSection(name: string): any {
    switch(name) {
      case 'firstName&lastname': return `${this.user?.firstName} ${this.user?.lastname}`;
      case 'email': return this.user?.email;
      case 'mobile': return this.user?.mobile;
      case 'address': return this.userDetails?.address;
      case 'cityID': return this.userDetails?.cityID;
      case 'stateID': return this.userDetails?.stateID;
      case 'countryID': return this.userDetails?.countryID;
      case 'postalCode': return this.userDetails?.postalCode;
      case 'professionalSummary': return this.userDetails?.professionalSummary ? 'exists' : 'missing';
      case 'jobTitle': return this.userDetails?.jobTitle;
      case 'headline': return this.userDetails?.headline;
      case 'overallExperience': return this.userDetails?.overallExperience;
      case 'skills': return this.userSkills?.length;
      case 'educations': return this.userEducations?.length;
      case 'employments': return this.userEmployments?.length;
      case 'workPermits': return this.userWorkPermits?.length;
      case 'locationPreferences': return this.userLocationPreferences?.length;
      case 'resume': return this.pdfUrl ? 'exists' : 'missing';
      case 'profilePhoto': return this.userProfile?.userProfile ? 'exists' : 'missing';
      default: return '';
    }
  }

  // Use the same calculation method from candidate-profile component
  // This ensures 100% match
  getProfileCompletionFromCache(): number {
    const cached = localStorage.getItem('profileCompletionPercent');
    if (cached) {
      return Number(cached);
    }
    return this.calculateProfileCompletion();
  }
}