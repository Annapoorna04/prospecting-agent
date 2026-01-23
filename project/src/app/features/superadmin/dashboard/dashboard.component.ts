import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { SuperAdminServiceService } from '../super-admin-service.service';
import { SubscribedSuperAdminPayload } from '../super-admin-company/super-admin-company.component';
export interface dashboardPayload{
  startDate:number |string;
  endDate:number | string ;
}


@Component({
  selector: 'hb-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent {
  payload!:dashboardPayload
  totalInterviewCount: number = 0;
  jobSeekerCount: number = 0;
  companyCount: number = 0;
  freelancerCount: number = 0;
  freelancerIDVerificationCount: number = 0;
  jobSeekerIDVerificationCount: number = 0;
  freelancerBackgroundVerificationCount: number = 0;
  jobSeekerBackgroundVerificationCount: number = 0;


  constructor(
    private router: Router,
    private loadingService: LoadingSpinnerService,
    private superAdminServiceService: SuperAdminServiceService,
  ){

  }

  ngOnInit(){
    this.fetchDashboardData();
    this.fetchActiveCompaniesCount();
  }
  fetchDashboardData(){
    this.loadingService.showLoading()
    const payload:dashboardPayload ={
      startDate: new Date().toISOString().split('T')[0], // YYYY-MM-DD
      endDate: new Date().toISOString().split('T')[0] // YYYY-MM-DD
    };
    this.superAdminServiceService.getDashBoardData(payload).subscribe({next:(res:any)=>{
      if (res.success) {
        this.totalInterviewCount = res.data.totalInterviewCount;
        this.jobSeekerCount = res.data.roleCounts.find((role: { name: string; }) => role.name === 'CANDIDATE')?.count || 0;
        // Company count will be set from fetchActiveCompaniesCount
        this.freelancerCount = res.data.roleCounts.find((role: { name: string; }) => role.name === 'EXTERNAL_INTERVIEWER')?.count || 0;
        this.freelancerIDVerificationCount = res.data.idCounts.find((id: { name: string; }) => id.name === 'EXTERNAL_INTERVIEWER')?.count || 0;
        this.jobSeekerIDVerificationCount = res.data.idCounts.find((id: { name: string; }) => id.name === 'CANDIDATE')?.count || 0;
        this.freelancerBackgroundVerificationCount = res.data.backgroundCounts.find((bg: { name: string; }) => bg.name === 'EXTERNAL_INTERVIEWER')?.count || 0;
        this.jobSeekerBackgroundVerificationCount = res.data.backgroundCounts.find((bg: { name: string; }) => bg.name === 'CANDIDATE')?.count || 0;
      }
      this.loadingService.hideLoading();


    }})
  }

  fetchActiveCompaniesCount(){
    // Fetch active companies count using the same API as companies screen
    const payload: SubscribedSuperAdminPayload = {
      searchParameter: '',
      startDate: null,
      endDate: null,
      status: [true], // Only active companies
      planType: [],
      sortByNew: false,
      pageOffSet: 1,
      pageSize: 1 
    };
    
    this.superAdminServiceService.getSuperAdminProfile(payload).subscribe({
      next: (res: any) => {
        if (res.success && res.data) {
          this.companyCount = res.data.totalRecords || 0;
        }
      },
      error: (err) => {
        console.error('Error fetching active companies count:', err);
      }
    });
  }

  onCardClick(){

  }

  navigateToFreelancers(){
    this.router.navigateByUrl(`/superAdmin/freelancers?searchParameter=&minExp=0&maxExp=&minJoiningDate=&maxJoiningDate=&isIDVerified=true`)
  }

  navigateToCompanies() {
    this.router.navigateByUrl('/superAdmin/company');
  }

  navigateToJobseekers(){
    this.router.navigateByUrl('/superAdmin/jobseekers?isIDVerified=true')
  }

  navigateToInterview(){
    this.router.navigateByUrl('/superAdmin/interviews')
  }
 

}
