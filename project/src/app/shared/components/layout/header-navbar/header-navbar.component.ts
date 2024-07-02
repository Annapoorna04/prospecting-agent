import { Component, HostListener, Inject, Input, OnInit, PLATFORM_ID } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { select, Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { ICurrentUser } from '../../../../core/interfaces/current-user';
import { CommonService } from '../../../services/common.service';
import { UserService } from '../../../services/user.service';
import { IAppState } from '../../../../core/store/core.state';
import { selectLoggedInUser, selectLoggedInUserName, selectShowCurrentSession, selectShowSidebar } from '../../../../core/store/core.selectors';
import { environment } from '../../../../../environments/environment';
import { coreActions } from '../../../../core/store/core.actions';
import { isPlatformBrowser } from '@angular/common';
import { MessageService } from 'primeng/api';
import { CompanyService } from '../../../../features/company/services/company.service';

@Component({
  selector: 'hb-header-navbar',
  templateUrl: './header-navbar.component.html',
  styleUrls: ['./header-navbar.component.scss']
})
export class HeaderNavbarComponent implements OnInit {

  @HostListener('window:resize', ['$event'])
  onResize(event: Event): void {
    const screenWidth = window.innerWidth;
    let temp: any = localStorage.getItem(('hiperbrains-state'))
    if(temp)
      {
        temp = JSON.parse(temp)
        temp = temp.core.showSidebar
        if (temp == true && screenWidth < 768) {
          if (localStorage.getItem('toggeledAutomatically') != 'true') {
            localStorage.setItem('toggeledAutomatically', 'true')
            this.sidebarCollapse()
          }
        }
      }
  }



  toggleSidebar$: Observable<boolean> = this.store.select(selectShowSidebar);

  loggedInUser: any;
  currentUserName$!: Observable<string>;
  currentUser$!: Observable<ICurrentUser | null>;
  Temppage?: string;
  constructor(public commonService: CommonService,
    private userService: UserService,
    private router: Router,
    private store: Store<IAppState>,
    private route: ActivatedRoute,
    private companyService: CompanyService,
    private toastService: MessageService,

    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
    this.store.select(selectLoggedInUser).subscribe(user => this.loggedInUser = user);

    if (!this.loggedInUser) {
      this.loggedInUser = this.userService.getLoginData();
      
      // Ensure that loggedInUser is an object
      if (typeof this.loggedInUser === 'object' && this.loggedInUser !== null) {
        this.loggedInUser.userType = this.loggedInUser.userType?.[0] || null;
      } else {
        console.error('Logged in user data is not an object:', this.loggedInUser);
      }
    }
  }

  RoleBasedMenu: any = {
    COMPANY: [
      { name: 'HOME', route: '/company/dashboard' },
      { name: 'JOBS', route: '/company/jobs', featureId: 2 },
      { name: 'INTERVIEWS', route: '/company/interviews', featureId: 5 },
      { name: 'INTERVIEWERS', route: '/company/interviewers', featureId: 8 },
      { name: 'JOB SEEKERS', route: '/company/job-seeker', featureId: 4 },
      { name: 'PRICING', route: '/company/payments', featureId: 6 },
      { name: 'USERS', route: '/company/users', featureId: 3 },
      { name: 'SET AVAILABILITY', route: '/company/set-availability', featureId: 7 }
    ],

    CANDIDATE: [
      { name: 'HOME', route: '/jobseeker/candidate-dashboard' },
      // { name: 'My Jobs', route: '' },
      { name: 'INTERVIEWS', route: '/jobseeker/interviews' },
      { name: 'SET AVAILABILITY', route: '/jobseeker/set-availability' },
      { name: 'JOB SEARCH', route: '/jobseeker/candidate-jobs' },
    ],
    INTERVIEWER_INTERNAL: [],
    EXTERNAL_INTERVIEWER: [
      { name: 'HOME', route: '/interviewer/dashboard' },
      { name: 'INTERVIEWS', route: '/interviewer/interviews' },
      { name: 'SET AVAILABILITY', route: '/interviewer/set-availability' },
    ]
  }


  images = {
    logo: `${environment.imageSrc}/logo.png`,
    // dummy: `${environment.imageSrc}/dummy-user.png`,
    dummy: `./../../../../../assets/images/dummy-user.png`,
  }
  dashboardLink: string | null = null;
  page?: string;
  temporaryPass: string | null = null;
  userDetails: any
  firstName: any
  lastName: any
  @Input() feature: string = '';
  @Input() showSidebar: boolean = false;
  @Input() userType: any = '';

  ngOnInit(): void {
    this.Temppage = this.router.url;
    if (isPlatformBrowser(this.platformId)) {
      this.temporaryPass = localStorage.getItem("TempPassword");
      let temp: any = localStorage.getItem("loginData")
      if(temp)
        {
          this.userDetails = JSON.parse(temp)
        }
      this.firstName = this.userDetails?.user ? this.userDetails?.user.firstName : this.userDetails?.firstName
      this.lastName = this.userDetails?.user ? this.userDetails?.user.lastname : this.userDetails?.lastName
    }
    this.store.pipe(select(selectShowCurrentSession)).subscribe(session => {
      this.dashboardLink = `/${session}/dashboard`;
      //console.log('Current Session:', this.dashboardLink);
    });
    // this.page = (this.route.snapshot.url as UrlSegment[])[0].path;
    this.page = this.router.url;
    //console.log(this.router.url, "=>>>>>>>");
    this.currentUserName$ = this.store.pipe(select(selectLoggedInUserName));
    this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
    this.handleInitialLoading()

    let rolePrivilageList = this.companyService.getRolePrivilageList()

    if (rolePrivilageList) {
      this.RoleBasedMenu.COMPANY = this.RoleBasedMenu.COMPANY.filter((menu: any) => {
        const privilege = rolePrivilageList.find((priv: any) => priv.featureID === menu.featureId);
        return !privilege || privilege.activity !== 'NO ACCESS';
      });
    }

  }
  sidebarCollapse() {
    if (localStorage.getItem('toggeledAutomatically')) {
      localStorage.removeItem('toggeledAutomatically')
    }
    this.store.dispatch(coreActions.showSidebar());
  }

  handleInitialLoading() {
    if (typeof window !== 'undefined') {
    const screenWidth = window.innerWidth;
    let temp: any = localStorage.getItem(('hiperbrains-state'))
    temp = JSON.parse(temp)
    temp = temp?.core?.showSidebar
    if (temp == true && screenWidth < 768) {
      if (localStorage.getItem('toggeledAutomatically') != 'true') {
        localStorage.setItem('toggeledAutomatically', 'true')
        this.sidebarCollapse()
      }
    }
  }
  }




  getRoleBasedList(role: string) {
    switch (role) {
      case 'CANDIDATE':
        return this.RoleBasedMenu.CANDIDATE;
      case 'INTERVIEWER_INTERNAL':
        return this.RoleBasedMenu.INTERVIEWER_INTERNAL;
      case 'EXTERNAL_INTERVIEWER':
        return this.RoleBasedMenu.EXTERNAL_INTERVIEWER;
      default:
        return this.RoleBasedMenu.COMPANY;
    }
  }


  logOut() {

    let temp = localStorage.getItem('errorPaymentApi')
    //console.log(temp);

    if (temp == 'true') {
      this.toastService.add({
        summary: 'Logout Error',
        severity: 'error',
        detail: 'Transaction details is not saved . Please logout after some time.',
      });
      return
    }

    this.userService.clearLoginUser();
    this.router.navigate(['/home']);
  }
}
