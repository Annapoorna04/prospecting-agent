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
    temp = JSON.parse(temp)
    temp = temp.core.showSidebar
    if (temp == true && screenWidth < 768) {
      if (localStorage.getItem('toggeledAutomatically') != 'true') {
        localStorage.setItem('toggeledAutomatically', 'true')
        this.sidebarCollapse()
      }
    }
  }

  RoleBasedMenu: any = {
    COMPANY_USER: [
      { name: 'Home', route: '/company/dashboard' },
      { name: 'Jobs', route: '/company/jobs' },
      { name: 'Interviews', route: '/company/interviews' },
      { name: 'Interviewers', route: '/company/interviewers' },
      { name: 'Job Seekers', route: '/company/job-seeker' },
      // { name: 'Pricing', route: '' },
      { name: 'Users', route: '/company/users' },
      { name: 'Set Availability', route: '/company/set-availability' }
    ],
    COMPANY_ADMIN: [
      { name: 'Home', route: '/company/dashboard' },
      { name: 'Jobs', route: '/company/jobs' },
      { name: 'Interviews', route: '/company/interviews' },
      { name: 'Interviewers', route: '/company/interviewers' },
      { name: 'Job Seekers', route: '/company/job-seeker' },
      { name: 'Pricing', route: '' },
      { name: 'Users', route: '/company/users' },
      { name: 'Set Availability', route: '/company/set-availability' }
    ],
    CANDIDATE: [
      { name: 'Home', route: '/jobseeker/candidate-dashboard' },
      { name: 'Jobs', route: '/jobseeker/candidate-dashboard' },
      { name: 'My Jobs', route: '' },
      { name: 'Interviews', route: '/jobseeker/interviews' },
      { name: 'Set Availability', route: '/jobseeker/set-availability' },
    ],
    INTERVIEWER_INTERNAL: [],
    EXTERNAL_INTERVIEWER: [
      { name: 'Home', route: '/interviewer/dashboard' },
      { name: 'Interviews', route: '/interviewer/interviews' },
      { name: 'Set Availability', route: '/interviewer/set-availability' },
    ]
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
    private toastService: MessageService,

    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
    this.store.select(selectLoggedInUser).subscribe(user => this.loggedInUser = user);

    if (!this.loggedInUser) {
      this.loggedInUser = this.userService.getLoginData()
      this.loggedInUser.userType = this.loggedInUser?.userType[0]
    }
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
      this.userDetails = JSON.parse(temp)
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
  }
  sidebarCollapse() {
    if (localStorage.getItem('toggeledAutomatically')) {
      localStorage.removeItem('toggeledAutomatically')
    }
    this.store.dispatch(coreActions.showSidebar());
  }

  handleInitialLoading() {
    const screenWidth = window.innerWidth;
    let temp: any = localStorage.getItem(('hiperbrains-state'))
    temp = JSON.parse(temp)
    temp = temp.core.showSidebar
    if (temp == true && screenWidth < 768) {
      if (localStorage.getItem('toggeledAutomatically') != 'true') {
        localStorage.setItem('toggeledAutomatically', 'true')
        this.sidebarCollapse()
      }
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
