import { Component, Inject, PLATFORM_ID, OnDestroy } from '@angular/core';
import { Store, select } from '@ngrx/store';
import { Observable } from 'rxjs';
import { Router } from '@angular/router';
import { ICurrentUser } from '../../../../core/interfaces/current-user';
import { selectLoggedInUser, selectShowCurrentSession, selectShowSidebar } from '../../../../core/store/core.selectors';
import { IAppState } from '../../../../core/store/core.state';
import { isPlatformBrowser } from '@angular/common';
import { coreActions } from '../../../../core/store/core.actions';
import { CompanyService } from '../../../../features/company/services/company.service';
import { SuperAdminPrivilegeService } from '../../../../features/superadmin/services/super-admin-privilege.service';

@Component({
  selector: 'hb-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss']
})
export class SidebarComponent implements OnDestroy {
  loggedInUser: ICurrentUser | null = null;
  currentUserName$!: Observable<string>;
  currentUser$!: Observable<ICurrentUser | null>;
  toggleSidebar$: Observable<boolean> = this.store.select(selectShowSidebar);
  dashboardLink: string | null = null;
  temporaryPass: string | null = null;
  Temppage?: string;
  loggedUser:any
  userRole: string = 'SUPER_ADMIN';
  userType: string = '';
  
  // Cached privilege checks for SuperAdmin sidebar items
  canViewDashboard: boolean = false;
  canViewCompanies: boolean = false;
  canViewFreelancers: boolean = false;
  canViewJobSeekers: boolean = false;
  canViewManageServices: boolean = false;
  canViewPlanConfiguration: boolean = false;
  canViewRoleManagement: boolean = false;
  canViewPointSetup: boolean = false;
  canViewEnterprisePlan: boolean = false;
  canViewSupportManagement: boolean = false;
  canViewInquiryManagement: boolean = false;
  canViewInterviews: boolean = false;
  canViewChat: boolean = false;
  canViewUserManagement: boolean = false;
  canViewGenerateReport: boolean = false;
  
  constructor(
    private store: Store<IAppState>, 
    private rotuer: Router, 
    public companySerice: CompanyService,
    private privilegeService: SuperAdminPrivilegeService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {

  }
  ngOnInit() {
    this.Temppage = this.rotuer.url;
    this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
    this.store.select(selectLoggedInUser).subscribe(user => this.loggedInUser = user);

    this.store.pipe(select(selectShowCurrentSession)).subscribe(session => {
      this.dashboardLink = `/${session}/dashboard`;
    });
    if (isPlatformBrowser(this.platformId)) {
      this.temporaryPass = localStorage.getItem("TempPassword");
      this.loggedUser = localStorage.getItem('loginData')
      this.loggedUser = JSON.parse(this.loggedUser)
      this.loggedUser = this.loggedUser.userType[0]
      
      // Cache privilege checks for SuperAdmin sidebar
      if (this.loggedUser === 'SUPER_ADMIN') {
        this.refreshPrivilegeChecks();
      }
      
      // Listen for privilege refresh events
      if (this.loggedUser === 'SUPER_ADMIN') {
        this.privilegeRefreshHandler = () => {
          this.refreshPrivilegeChecks();
        };
        window.addEventListener('privileges-refreshed', this.privilegeRefreshHandler);
      }
    }
  }

  private privilegeRefreshHandler: (() => void) | null = null;

  /**
   * Refresh privilege checks for sidebar
   */
  private refreshPrivilegeChecks() {
    this.canViewDashboard = this.privilegeService.hasFeatureAccess('Dashboard');
    this.canViewCompanies = this.privilegeService.hasFeatureAccess('Companies Management');
    this.canViewFreelancers = this.privilegeService.hasFeatureAccess('Freelancers Management');
    this.canViewJobSeekers = this.privilegeService.hasFeatureAccess('Job Seekers Management');
    this.canViewManageServices = this.privilegeService.hasFeatureAccess('Manage Services');
    this.canViewPlanConfiguration = this.privilegeService.hasFeatureAccess('Plan Configuration');
    this.canViewRoleManagement = this.privilegeService.hasFeatureAccess('Role Management');
    this.canViewPointSetup = this.privilegeService.hasFeatureAccess('Point Setup');
    this.canViewEnterprisePlan = this.privilegeService.hasFeatureAccess('Enterprise Plan Setup');
    this.canViewSupportManagement = this.privilegeService.hasFeatureAccess('Support Management');
    this.canViewInquiryManagement = this.privilegeService.hasFeatureAccess('Inquiry Management');
    this.canViewInterviews = this.privilegeService.hasFeatureAccess('Interviews');
    this.canViewChat = this.privilegeService.hasFeatureAccess('Chat');
    this.canViewUserManagement = this.privilegeService.hasFeatureAccess('User Management');
    this.canViewGenerateReport = this.privilegeService.hasFeatureAccess('Generate Report');
  }

  ngOnDestroy() {
    // Clean up event listener
    if (this.privilegeRefreshHandler) {
      window.removeEventListener('privileges-refreshed', this.privilegeRefreshHandler);
    }
  }



  images = {
    logo: `/assets/app-images/logo-icon.png`,
    logotext: `/assets/app-images/logo-text.png`,
  }

  sidebarCollapse() {
    this.store.dispatch(coreActions.showSidebar());
  }

 
}
