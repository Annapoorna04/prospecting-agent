import { Component, ElementRef, HostListener, inject, Inject, Input, OnInit, OnDestroy, PLATFORM_ID, Renderer2, ViewChild, ChangeDetectorRef } from '@angular/core';
import { Router, NavigationStart, NavigationEnd } from '@angular/router';
import { select, Store } from '@ngrx/store';
import { Observable, tap } from 'rxjs';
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
import { collection, doc, Firestore, onSnapshot, updateDoc } from '@angular/fire/firestore';
import { Messaging, onMessage } from '@angular/fire/messaging';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { LoadingSpinnerService } from '../../../services/loading-spinner.service';
import { SuperAdminPrivilegeService } from '../../../../features/superadmin/services/super-admin-privilege.service';
@Component({
  selector: 'hb-header-navbar',
  templateUrl: './header-navbar.component.html',
  styleUrls: ['./header-navbar.component.scss'],
  animations: [
    trigger('accordion', [
      state('collapsed', style({
        height: '0px',
        overflow: 'hidden',
        opacity: 0,
        display: 'none'
      })),
      state('expanded', style({
        height: '*',
        overflow: 'hidden',
        opacity: 1
      })),
      transition('collapsed <=> expanded', [
        animate('300ms ease-in-out')
      ])
    ])
  ]
})
export class HeaderNavbarComponent implements OnInit, OnDestroy {
  @ViewChild('notificationDropdown') notificationDropdown!: ElementRef;
  @Input() feature: string = '';
  @Input() showSidebar: boolean = false;
  @Input() userType: any = '';
  @Input() notifications: any[] = [];
  @Input() notificationData: { [key: string]: any[] } = {};
  message$: Observable<any> = new Observable<any>();
  cat1: boolean = false;
  cat2: boolean = false;
  cat3: boolean = false;
  cat4: boolean = false;
  openNotification: boolean = false;
  showAllNotification: boolean = false;
  selectedNotifications: any
  notificationCategory: number = 0;
  markAs = [{ name: 'Read' }, { name: 'Unread' }]
  selectedMaskasAction: string = '';
  private clickListener: () => void;
  isAllNotificationsSelected: boolean = false;
  activeTab: string = 'jobs';
  contactForm: FormGroup = new FormGroup({});
  profileImage: any;
  showInitialsAvatar: boolean = false;
  userInitials: string = '';
  avatarColor: string = '#4F8A8B';
  showCompanyInitials: boolean = false;
  companyInitials: string = '';
  companyAvatarColor: string = '#4F8A8B';
  companyLogoUrl: any;
  validCompanyLogo: boolean = false;
  private isLoadingUserImage = false;
  private isLoadingCompanyLogo = false;
  toggleSidebar$!: Observable<boolean>;
  contactUsPopup: boolean = false;
  showChangePasswordModal: boolean = false;
  loggedInUser: any;
  currentUserName$!: Observable<string>;
  currentUser$!: Observable<ICurrentUser | null>;
  Temppage?: string;
  categoryList: any[] = [];
  isInterviewer: boolean = false;
  private menuAlreadyFiltered: boolean = false;
  searchValue: string = '';
  suggestions: any[] = [];
  isJobSearchPage: boolean = false;
  private platformId = inject(PLATFORM_ID);
  private userSubscription: any;
  private profileImageSubscription: any;
  private static creditPointsCalled: boolean = false;
  private static userCompanyCalled: boolean = false;
  private translationVisibleHandler: (() => void) | null = null;
  constructor(public commonService: CommonService,
    private userService: UserService,
    private router: Router,
    private store: Store<IAppState>,
    private formBuilder: FormBuilder,
    public companyService: CompanyService,
    private toastService: MessageService,
    private msg: Messaging,
    private loadingService: LoadingSpinnerService,
    private elRef: ElementRef,
    private renderer: Renderer2,
    private privilegeService: SuperAdminPrivilegeService,
    private cdr: ChangeDetectorRef
  ) {
    this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
    if (isPlatformBrowser(this.platformId)) {
      const loginData: any = this.userService.getLoginData();
      const storedRoles = loginData?.userRoles || [];
      if (storedRoles.includes('INTERVIEWER')) {
        this.RoleBasedMenu.COMPANY = this.RoleBasedMenu.COMPANY.filter(
          (menu: any) => menu.name !== 'Bulk Upload'
        );
        this.isInterviewer = true;
        this.menuAlreadyFiltered = true;
      }
    }
    this.userSubscription = this.store.select(selectLoggedInUser).subscribe(user => {
      this.loggedInUser = user || this.userService.getLoginData();
      const userId = this.loggedInUser?.user?.userID || this.loggedInUser?.userID;
      if (userId && !HeaderNavbarComponent.userCompanyCalled) {
        HeaderNavbarComponent.userCompanyCalled = true;
        this.companyService.getCompanyUser(userId).subscribe({
          next: (res: any) => {
            const roles = res?.data?.userRoles || [];
            if (isPlatformBrowser(this.platformId)) {
              let loginData: any = localStorage.getItem('loginData');
              if (loginData) {
                loginData = JSON.parse(loginData);
                loginData.userRoles = roles;
                localStorage.setItem('loginData', JSON.stringify(loginData));
              }
            }
            if (roles.includes('INTERVIEWER') && !this.menuAlreadyFiltered) {
              this.RoleBasedMenu.COMPANY = this.RoleBasedMenu.COMPANY.filter(
                (menu: any) => menu.name !== 'Bulk Upload'
              );
              this.isInterviewer = true;
              this.menuAlreadyFiltered = true;
            }
          }
        });
      }
      const companyId = (this.loggedInUser as any)?.companyID;
      if (companyId && !HeaderNavbarComponent.creditPointsCalled &&
        (this.userTypeString.toLowerCase() === 'company_admin' || this.userTypeString.toLowerCase() === 'company_user')) {
        HeaderNavbarComponent.creditPointsCalled = true;
        this.commonService.updateCreditPoints();
      }
    });
    this.clickListener = this.renderer.listen('document', 'click', this.onDocumentClick.bind(this));
    if (!this.loggedInUser) {
      this.loggedInUser = this.userService.getLoginData();
      if (typeof this.loggedInUser === 'object' && this.loggedInUser !== null) {
        this.loggedInUser.userType = this.loggedInUser.userType?.[0] || null;
      }
    }
    if (isPlatformBrowser(this.platformId) && (this.userTypeString.toLowerCase() === 'company_admin' || this.userTypeString.toLowerCase() === 'company_user')) {
      this.translationVisibleHandler = () => {
        this.commonService.updateCreditPoints();
        this.cdr.detectChanges();
      };
      window.addEventListener('translationContentVisible', this.translationVisibleHandler);
    }
    this.commonService.getenquirycategory().subscribe({
      next: (res: any) => {
        this.categoryList = res.data;
      }, error: (err: Error) => {
      }
    })
    this.contactForm = this.formBuilder.group({
      firstName: new FormControl(''),
      lastName: new FormControl(''),
      email: new FormControl(''),
      enquiryMessage: new FormControl('', [Validators.required, Validators.maxLength(2000)]),
      EnquiryCategoryID: new FormControl('', [Validators.required])
    });
  }
  get userTypeString(): string {
    if (this.loggedInUser?.userType) {
      if (Array.isArray(this.loggedInUser.userType)) {
        return this.loggedInUser.userType[0] || '';
      } else {
        return this.loggedInUser.userType;
      }
    }
    return '';
  }
  onDocumentClick(event: Event) {
    const targetElement = event.target as HTMLElement;
    const clickedInside = this.elRef.nativeElement.contains(targetElement);
    if (!clickedInside) {
      this.openNotification = false;
      this.closeDropdown();
      return;
    }
    const clickedInDropdownWrapper = targetElement.closest('.dropdown-wrapper');
    if (!clickedInDropdownWrapper && this.activeDropdown) {
      this.closeDropdown();
    }
    if (!targetElement.closest('.navdropdown')) {
      this.openNotification = false;
    }
  }
  toggleNotofication() {
    this.openNotification = !this.openNotification
  }
  RoleBasedMenu: any = {
    COMPANY: [
      { name: 'Home', route: '/company/dashboard' },
      { name: 'Jobs', route: '/company/jobs' },
      { name: 'Interviews', route: '/company/interviews' },
      { name: 'Jobseekers', route: '/company/job-seeker', featureId: 4 },
      { name: 'Interviewers', route: '/company/interviewers', featureId: 8 },
      { name: 'Company', route: '/company/company-management' },
      { name: 'Bulk Upload', route: '/company/bulk-upload' }
    ],
    CANDIDATE: [
      { name: 'Home', route: '/jobseeker/candidate-dashboard' },
      { name: 'Job Matches', route: '/jobseeker/ai-job-matches' },
      { name: 'My Interviews', route: '/jobseeker/interviews' },
      { name: 'Set Availability', route: '/jobseeker/set-availability' },
    ],
    INTERVIEWER_INTERNAL: [],
    EXTERNAL_INTERVIEWER: [
      { name: 'HOME', route: '/interviewer/dashboard' },
      { name: 'INTERVIEWS', route: '/interviewer/interviews' },
      { name: 'SET AVAILABILITY', route: '/interviewer/set-availability' },
      { name: 'FINANCE', route: '/interviewer/finance' },
    ],
    SUPER_ADMIN: []
  }
  superAdminMenuCategories: any[] = [];
  activeDropdown: string | null = null;
  images = {
    logo: `/assets/app-images/logo.png`,
    dummy: `./../../../../../assets/images/dummy-user.png`,
  }
  dashboardLink: string | null = null;
  page?: string;
  temporaryPass: string | null = null;
  userDetails: any
  firstName: any
  lastName: any
  private firestore: Firestore = inject(Firestore);
  rolePrivilageList: any;
  private privilegeRefreshHandler: (() => void) | null = null;
  ngOnInit(): void {
    this.toggleSidebar$ = this.store.select(selectShowSidebar);
    this.Temppage = this.router.url;
    this.checkIfJobSearchPage();
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.checkIfJobSearchPage();
      }
    });
    if (isPlatformBrowser(this.platformId)) {
      this.temporaryPass = localStorage.getItem("TempPassword");
      let temp: any = localStorage.getItem("loginData")
      if (temp) {
        this.userDetails = JSON.parse(temp)
        this.getNotifications()
      }
      this.firstName = this.userDetails?.user ? this.userDetails?.user.firstName : this.userDetails?.firstName
      this.lastName = this.userDetails?.user ? this.userDetails?.user.lastname : this.userDetails?.lastName
    }
    this.store.pipe(select(selectShowCurrentSession)).subscribe(session => {
      if (session == 'candidate') {
        this.dashboardLink = '/jobseeker/candidate-dashboard'
      } else {
        this.dashboardLink = `/${session}/dashboard`;
      }
    });
    this.page = this.router.url;
    this.checkIfJobSearchPage();
    this.currentUserName$ = this.store.pipe(select(selectLoggedInUserName));
    this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
    this.handleInitialLoading()
    this.rolePrivilageList = this.companyService.getRolePrivilageList()
    if (this.rolePrivilageList) {
      this.RoleBasedMenu.COMPANY = this.RoleBasedMenu.COMPANY.filter((menu: any) => {
        const privilege = this.rolePrivilageList.find((priv: any) => priv.featureID === menu.featureId);
        return !privilege || privilege.activityName !== 'No Access';
      });
    }
    this.setUserImage();
    this.setCompanyLogo();
    if (!HeaderNavbarComponent.creditPointsCalled &&
      (this.userTypeString.toLowerCase() === 'company_admin' || this.userTypeString.toLowerCase() === 'company_user')) {
      const loginData: any = this.userService.getLoginData();
      if (loginData?.companyID) {
        HeaderNavbarComponent.creditPointsCalled = true;
        this.commonService.updateCreditPoints();
      }
    }
    if (this.userTypeString === 'SUPER_ADMIN') {
      this.initializeSuperAdminMenu();
      if (isPlatformBrowser(this.platformId)) {
        this.privilegeRefreshHandler = () => {
          this.initializeSuperAdminMenu();
        };
        window.addEventListener('privileges-refreshed', this.privilegeRefreshHandler);
      }
    }
    this.profileImageSubscription = this.commonService.profileImageUpdated$.subscribe(() => {
      this.setUserImage(true);
      this.setCompanyLogo();
    });
    if (isPlatformBrowser(this.platformId)) {
      setTimeout(() => {
        this.ensureCompanyLogoLoaded();
      }, 300);
    }
  }
  @HostListener('window:resize', ['$event'])
  onResize(event: Event): void {
    const screenWidth = window.innerWidth;
    let temp: any = localStorage.getItem(('hiperbrains-state'))
    if (temp) {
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
  allNotification: any[] = [];
  getNotifications() {
    this.message$ = new Observable((sub) => onMessage(this.msg, (msg: any) =>
      sub.next(msg))).pipe(
        tap((msg) => {
        })
      );
    const userProfileCollection = collection(this.firestore, 'notifications');
    let loginData: any = this.userService.getLoginData()
    let loggedInUserID = loginData?.companyID ? loginData?.userID : loginData?.user?.userID;
    onSnapshot(
      userProfileCollection,
      (snapshot: any) => {
        this.allNotification = [];
        snapshot.docs.forEach((doc: any) => {
          const data = doc.data();
          if (data.UserId == loggedInUserID) {
            data.id = doc.id;
            this.allNotification.push(data);
          }
        });
        this.allNotification.sort((a, b) => {
          const timeA = a.NotificationTime?.seconds || 0;
          const timeB = b.NotificationTime?.seconds || 0;
          return timeB - timeA;
        });
        this.cdr.detectChanges();
      },
      (err: any) => {
        if (err?.code === 'permission-denied') {
          this.allNotification = [];
        }
      }
    );
    onMessage(this.msg, (payload: any) => {
    });
  }
  getRoleBasedList(role: string) {
    const userType = this.userTypeString;
    switch (userType) {
      case 'CANDIDATE':
        return this.RoleBasedMenu.CANDIDATE;
      case 'INTERVIEWER_INTERNAL':
        return this.RoleBasedMenu.INTERVIEWER_INTERNAL;
      case 'EXTERNAL_INTERVIEWER':
        return this.RoleBasedMenu.EXTERNAL_INTERVIEWER;
      case 'SUPER_ADMIN':
        return this.superAdminMenuCategories;
      case 'COMPANY_ADMIN':
      case 'COMPANY_USER':
        return this.RoleBasedMenu.COMPANY;
      default:
        return this.RoleBasedMenu.COMPANY;
    }
  }
  initializeSuperAdminMenu() {
    const hasAnyItemAccess = (items: any[]): boolean => {
      return items.some(item => item.hasAccess);
    };
    const resourcesItems = [
      {
        name: 'Companies',
        route: '/superAdmin/company',
        featureName: 'Companies Management',
        hasAccess: this.privilegeService.hasFeatureAccess('Companies Management')
      },
      {
        name: 'Freelancers',
        route: '/superAdmin/freelancers',
        featureName: 'Freelancers Management',
        hasAccess: this.privilegeService.hasFeatureAccess('Freelancers Management')
      },
      {
        name: 'Job Seekers',
        route: '/superAdmin/jobseekers',
        featureName: 'Job Seekers Management',
        hasAccess: this.privilegeService.hasFeatureAccess('Job Seekers Management')
      },
      {
        name: 'Interviews',
        route: '/superAdmin/interviews',
        featureName: 'Interviews',
        hasAccess: this.privilegeService.hasFeatureAccess('Interviews')
      }
    ];
    const servicesItems = [
      {
        name: 'Manage Services',
        route: '/superAdmin/manage-service',
        featureName: 'Manage Services',
        hasAccess: this.privilegeService.hasFeatureAccess('Manage Services')
      },
      {
        name: 'Plan Configuration',
        route: '/superAdmin/plan-configuration',
        featureName: 'Plan Configuration',
        hasAccess: this.privilegeService.hasFeatureAccess('Plan Configuration')
      },
      {
        name: 'Enterprise Plan Setup',
        route: '/superAdmin/enterprise-plansetup',
        featureName: 'Enterprise Plan Setup',
        hasAccess: this.privilegeService.hasFeatureAccess('Enterprise Plan Setup')
      }
    ];
    const userConfigItems = [
      {
        name: 'Role Management',
        route: '/superAdmin/role-management',
        queryParams: { tab: 'role-management' },
        featureName: 'Role Management',
        hasAccess: this.privilegeService.hasFeatureAccess('Role Management')
      },
      {
        name: 'User Management',
        route: '/superAdmin/role-management',
        queryParams: { tab: 'user-management' },
        featureName: 'User Management',
        hasAccess: this.privilegeService.hasFeatureAccess('User Management')
      },
      {
        name: 'Point Setup',
        route: '/superAdmin/point-setup',
        featureName: 'Point Setup',
        hasAccess: this.privilegeService.hasFeatureAccess('Point Setup')
      }
    ];
    const communicationItems = [
      {
        name: 'Chat',
        route: '/superAdmin/chat',
        featureName: 'Chat',
        hasAccess: this.privilegeService.hasFeatureAccess('Chat')
      },
      {
        name: 'Inquiry',
        route: '/superAdmin/inquiry',
        featureName: 'Inquiry Management',
        hasAccess: this.privilegeService.hasFeatureAccess('Inquiry Management')
      },
      {
        name: 'Support Management',
        route: '/superAdmin/support-management',
        featureName: 'Support Management',
        hasAccess: this.privilegeService.hasFeatureAccess('Support Management')
      }
    ];
    const reportsItems = [
      {
        name: 'Generate Report',
        route: '/superAdmin/generate-report',
        featureName: 'Generate Report',
        hasAccess: this.privilegeService.hasFeatureAccess('Generate Report')
      }
    ];
    this.superAdminMenuCategories = [
      {
        name: 'Home',
        route: '/superAdmin/dashboard',
        hasAccess: this.privilegeService.hasFeatureAccess('Dashboard'),
        isCategory: false
      },
      {
        name: 'Resources',
        isCategory: true,
        hasAccess: hasAnyItemAccess(resourcesItems),
        items: resourcesItems
      },
      {
        name: 'Services & Plans',
        isCategory: true,
        hasAccess: hasAnyItemAccess(servicesItems),
        items: servicesItems
      },
      {
        name: 'User Configuration',
        isCategory: true,
        hasAccess: hasAnyItemAccess(userConfigItems),
        items: userConfigItems
      },
      {
        name: 'Communication',
        isCategory: true,
        hasAccess: hasAnyItemAccess(communicationItems),
        items: communicationItems
      },
      {
        name: 'Reports',
        isCategory: true,
        hasAccess: hasAnyItemAccess(reportsItems),
        items: reportsItems
      }
    ];
  }
  toggleDropdown(categoryName: string, event?: Event) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    this.activeDropdown = this.activeDropdown === categoryName ? null : categoryName;
  }
  closeDropdown() {
    this.activeDropdown = null;
  }
  navigateToSuperAdminRoute(item: any) {
    if (item.route) {
      if (item.queryParams) {
        this.router.navigate([item.route], { queryParams: item.queryParams });
      } else {
        this.router.navigate([item.route]);
      }
      this.closeDropdown();
    }
  }
  isSuperAdminRouteActive(item: any): boolean {
    if (!item.route) return false;
    const currentRoute = this.router.url;
    if (item.queryParams) {
      const queryParams = this.router.parseUrl(currentRoute).queryParams;
      return currentRoute.startsWith(item.route) &&
        queryParams['tab'] === item.queryParams['tab'];
    }
    return currentRoute === item.route || currentRoute.startsWith(item.route + '/');
  }
  toggleNotification(): void {
    this.openNotification = !this.openNotification;
  }
  checkIfJobSearchPage(): void {
    this.isJobSearchPage = this.router.url.includes('/jobseeker/ai-job-matches');
  }
  onSearchFocus(): void {
    if (!this.isJobSearchPage) {
      this.router.navigate(['/jobseeker/ai-job-matches'], { queryParams: { fromSearch: 'true' } });
    } else {
      this.router.navigate([], {
        queryParams: { fromSearch: 'true' },
        queryParamsHandling: 'merge'
      });
    }
  }
  onSearch(event: any): void {
    const searchQuery = event.query;
    if (!this.isJobSearchPage) {
      this.router.navigate(['/jobseeker/ai-job-matches'], { queryParams: { fromSearch: 'true' } }).then(() => {
        this.fetchJobSuggestions(searchQuery);
      });
    } else {
      this.router.navigate([], {
        queryParams: { fromSearch: 'true' },
        queryParamsHandling: 'merge'
      });
      this.fetchJobSuggestions(searchQuery);
    }
  }
  fetchJobSuggestions(searchQuery: string): void {
    if (searchQuery && searchQuery.length > 0) {
      this.commonService.getJobSuggestions(searchQuery).subscribe({
        next: (res: any) => {
          if (res?.data && Array.isArray(res.data)) {
            this.suggestions = res.data;
          } else {
            this.suggestions = [];
          }
        },
        error: (err: Error) => {
          this.suggestions = [];
        }
      });
    } else {
      this.suggestions = [];
    }
  }
  onSearchValueChange(value: string): void {
    if (!value || value.trim() === '') {
      this.clearSearchFilter();
    }
  }
  clearSearchFilter(): void {
    if (this.isJobSearchPage) {
      window.dispatchEvent(new CustomEvent('jobSearch', {
        detail: { searchValue: '' }
      }));
    }
  }
  onSearchSubmit(): void {
    if (!this.searchValue || this.searchValue.trim() === '') {
      return;
    }
    if (this.isJobSearchPage) {
      this.router.navigate([], {
        queryParams: { fromSearch: 'true' },
        queryParamsHandling: 'merge'
      });
      window.dispatchEvent(new CustomEvent('jobSearch', {
        detail: { searchValue: this.searchValue }
      }));
    } else {
      this.router.navigate(['/jobseeker/ai-job-matches'], { queryParams: { fromSearch: 'true' } }).then(() => {
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent('jobSearch', {
            detail: { searchValue: this.searchValue }
          }));
        }, 100);
      });
    }
  }
  logOut() {
    let temp = localStorage.getItem('errorPaymentApi')
    if (temp == 'true') {
      this.toastService.add({
        summary: 'Logout Error',
        severity: 'error',
        detail: 'Transaction details is not saved . Please logout after some time.',
      });
      return
    }
    const storedData = JSON.parse(localStorage.getItem('loginData') || '{}');
    const userType = storedData.userType || [];
    if (userType.includes('SUPER_ADMIN')) {
      this.router.navigate(['/login/superAdmin']);
    } else {
      this.router.navigate(['/home']);
    }
    this.userService.clearLoginUser();
  }
  timeAgo(timestamp: { seconds: number, nanoseconds: number }) {
    const seconds = timestamp.seconds;
    const nanoseconds = timestamp.nanoseconds;
    const timeInMillis = seconds * 1000 + Math.floor(nanoseconds / 1000000);
    const date = new Date(timeInMillis);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const secondsAgo = Math.floor(diff / 1000);
    const minutesAgo = Math.floor(secondsAgo / 60);
    const hoursAgo = Math.floor(minutesAgo / 60);
    const daysAgo = Math.floor(hoursAgo / 24);
    const weeksAgo = Math.floor(daysAgo / 7);
    const monthsAgo = Math.floor(daysAgo / 30);
    const yearsAgo = Math.floor(daysAgo / 365);
    if (yearsAgo > 0) {
      return yearsAgo + "y ago";
    } else if (monthsAgo > 0) {
      return monthsAgo + "m ago";
    } else if (weeksAgo > 0) {
      return weeksAgo + "w ago";
    } else if (daysAgo > 0) {
      return daysAgo + "d ago";
    } else if (hoursAgo > 0) {
      return hoursAgo + "h ago";
    } else if (minutesAgo > 0) {
      return minutesAgo + "m ago";
    } else {
      return secondsAgo + "s ago";
    }
  }
  formatNotificationDateTime(timestamp: { seconds: number, nanoseconds: number }) {
    if (!timestamp || !timestamp.seconds) {
      return '';
    }
    const notificationTime = new Date(timestamp.seconds * 1000);
    const day = notificationTime.getDate();
    const month = notificationTime.toLocaleDateString('en-US', { month: 'long' });
    const year = notificationTime.getFullYear();
    const formattedDate = `${day} ${month},${year}`;
    const timeOptions: Intl.DateTimeFormatOptions = {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    };
    const formattedTime = notificationTime.toLocaleTimeString('en-US', timeOptions);
    return `${formattedDate} | ${formattedTime}`;
  }
  toggleMoreNotifications(catID: number) {
    if (catID == 1) {
      this.cat1 = !this.cat1;
      this.cat2 = this.cat3 = this.cat4 = false;
    } else if (catID == 2) {
      this.cat2 = !this.cat2;
      this.cat1 = this.cat3 = this.cat4 = false;
    } else if (catID == 3) {
      this.cat3 = !this.cat3;
      this.cat2 = this.cat1 = this.cat4 = false;
    } else if (catID == 4) {
      this.cat4 = !this.cat4;
      this.cat2 = this.cat3 = this.cat1 = false;
    }
  }
  onNotificationClick(notificationData: any) {
    if (!notificationData.IsSeen) {
      this.handleNotificationClick(notificationData.id, notificationData);
    }
    if (notificationData?.RedirectID > 0) {
      if (notificationData.CategoryId === 1) {
        if (this.loggedInUser?.userType == 'CANDIDATE') {
          if (notificationData.Message.toLowerCase().includes('shortlisted')) {
            this.router.navigateByUrl(`/jobseeker/view-job-details/${notificationData.RedirectID}`)
          } else {
            this.router.navigateByUrl(`/jobseeker/view-interview/${notificationData.RedirectID}`)
          }
        } else if (this.loggedInUser?.userType == 'EXTERNAL_INTERVIEWER') {
          this.router.navigateByUrl(`/interviewer/view-interview/${notificationData.RedirectID}`)
        } else {
          this.router.navigateByUrl(`/company/view-interview/${notificationData.RedirectID}`)
        }
      } else if (notificationData.CategoryId === 3) {
        if (notificationData.Message.toLowerCase().includes('shortlisted')) {
          this.redirectToJobseeker(notificationData);
        } else if (this.loggedInUser?.userType == 'CANDIDATE') {
          this.router.navigateByUrl(`/jobseeker/view-job-details/${notificationData.RedirectID}`)
        } else if (this.loggedInUser?.userType == 'EXTERNAL_INTERVIEWER') {
        } else {
          if (notificationData.Message === 'A candidate has applied for the job.') {
            this.router.navigateByUrl(`/company/jobs/view-jobs/${notificationData.RedirectID}?activeTab=1`)
          } else {
            this.router.navigateByUrl(`/company/jobs/view-jobs/${notificationData.RedirectID}`)
          }
        }
      } else if (notificationData.CategoryId === 4 && (this.loggedInUser?.userType == 'COMPANY_USER' || this.loggedInUser?.userType == 'COMPANY_ADMIN')) {
        this.router.navigateByUrl(`/company/credit-point`)
      }
    }
    this.openNotification = false;
    this.showAllNotification = false;
  }
  async handleNotificationClick(id: any, notificationData: any, isSeen: boolean = true) {
    try {
      this.allNotification = this.allNotification.filter(data => data.id != id)
      const notificationDoc = doc(this.firestore, 'notifications', id);
      await updateDoc(notificationDoc, { IsSeen: isSeen ? true : false });
    } catch (error) {
    }
  };
  onViewAllNotification(category: number) {
    this.notificationCategory = category;
    this.showAllNotification = true
    this.openNotification = false;
  }
  onCheckbox(event: any, category: number) {
    let isSeen = event.value == 'Read' ? true : false;
    if (this.selectedNotifications) {
      this.selectedNotifications.forEach((notification: any) => {
        this.handleNotificationClick(notification.id, notification, isSeen);
      })
      this.selectedNotifications = null;
      this.isAllNotificationsSelected = false;
    }
  }
  selectAllNotifications() {
    if (this.isAllNotificationsSelected)
      this.selectedNotifications = this.notificationData[this.notificationCategory];
    else
      this.selectedNotifications = [];
  }
  getNotificationCount(category: number) {
    if (category == 0) {
      return this.allNotification.filter(notification => !notification?.IsSeen)?.length;
    } else {
      const count = this.allNotification.filter(notification => notification.CategoryId == category)?.length;
      return count;
    }
  }
  getUnreadNotificationCount(category: number) {
    if (category == 0) {
      return this.allNotification.filter(notification => !notification?.IsSeen)?.length;
    } else {
      return this.allNotification.filter(notification => !notification?.IsSeen && notification.CategoryId == category)?.length;
    }
  }
  setActiveTab(tab: string) {
    this.activeTab = tab;
  }
  getNotificationsByCategory(categoryId: number): any[] {
    return this.allNotification.filter(notification => notification.CategoryId === categoryId);
  }
  onViewAllNotifications() {
    this.openNotification = false;
    this.router.navigate(['/view-all-notifications']);
  }
  onContactUsClick() {
    this.contactUsPopup = true;
  }
  contactUsSubmit() {
    let loginData: any = this.userService.getLoginData()
    this.contactForm.get('firstName')?.setValue(loginData?.companyID ? loginData?.firstName : loginData?.user?.firstName)
    this.contactForm.get('lastName')?.setValue(loginData?.companyID ? loginData?.lastName : loginData?.user?.lastname)
    this.contactForm.get('email')?.setValue(loginData?.companyID ? loginData?.email : loginData?.user?.email)
    this.loadingService.showLoading();
    this.commonService.sendContactUs(this.contactForm.value).subscribe({
      next: (response) => {
        if (response?.statusCode === 200) {
          const firstName = response?.data?.firstName;
          this.toastService.add({
            severity: 'success',
            summary: 'Contact form submitted',
            detail: `Thanks for contacting us ${firstName}. Our team will respond to you shortly.`
          });
          this.contactForm.reset();
          this.contactUsPopup = false;
          this.loadingService.hideLoading();
        } else {
          this.toastService.add({
            severity: 'error',
            summary: 'Contact form submitted Error',
            detail: `Contact Us failed. ${response?.message}`
          });
          this.loadingService.hideLoading();
        }
      },
      error: (error: Error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Contact form submitted Error',
          detail: `${this.userService.getErrorMassage()}`
        });
        this.loadingService.hideLoading();
      }
    })
  }
  closeContactUsPopup() {
    this.contactForm.reset();
    this.contactUsPopup = false;
  }
  public setUserImage(update?: boolean) {
    if (this.isLoadingUserImage) {
      return;
    }
    if (this.profileImage && !update) {
      return;
    }
    let loginData: any = this.userService.getLoginData();
    let firstName = '';
    let lastName = '';
    if (loginData?.companyID) {
      firstName = loginData?.firstName || '';
      lastName = loginData?.lastName || '';
    } else {
      firstName = loginData?.user?.firstName || '';
      lastName = loginData?.user?.lastname || loginData?.user?.lastName || '';
    }
    this.userInitials = this.getInitials(firstName, lastName);
    this.avatarColor = this.getAvatarColor(firstName + ' ' + lastName);
    this.showInitialsAvatar = true;
    if (loginData?.companyID) {
      if (loginData.profilePhoto) {
        this.loadProfileImage(loginData.profilePhoto);
      } else {
        const userId = loginData?.userID;
        if (userId) {
          this.fetchAndLoadUserProfilePhoto(userId);
        }
      }
    } else {
      if (loginData?.user?.profilePhoto) {
        this.loadProfileImage(loginData.user.profilePhoto);
      }
    }
  }
  private loadProfileImage(profilePhotoPath: string) {
    if (!profilePhotoPath) {
      this.showInitialsAvatar = true;
      return;
    }
    this.isLoadingUserImage = true;
    this.commonService.getFiles(profilePhotoPath).subscribe({
      next: (res: Blob) => {
        const url = URL.createObjectURL(res);
        const img = new Image();
        img.src = url;
        img.onload = () => {
          this.profileImage = url;
          this.showInitialsAvatar = false;
          this.isLoadingUserImage = false;
        };
        img.onerror = () => {
          this.showInitialsAvatar = true;
          this.isLoadingUserImage = false;
          URL.revokeObjectURL(url);
        };
      },
      error: (err) => {
        this.showInitialsAvatar = true;
        this.isLoadingUserImage = false;
      }
    });
  }
  private fetchAndLoadUserProfilePhoto(userId: number) {
    this.isLoadingUserImage = true;
    this.companyService.getCompanyUser(userId).subscribe({
      next: (response: any) => {
        const profilePhoto = response?.data?.profilePhoto;
        if (profilePhoto) {
          let loginData: any = this.userService.getLoginData();
          loginData.profilePhoto = profilePhoto;
          if (isPlatformBrowser(this.platformId)) {
            localStorage.setItem('loginData', JSON.stringify(loginData));
          }
          this.loadProfileImage(profilePhoto);
        } else {
          this.showInitialsAvatar = true;
          this.isLoadingUserImage = false;
        }
      },
      error: (err) => {
        this.showInitialsAvatar = true;
        this.isLoadingUserImage = false;
      }
    });
  }
  public setCompanyLogo() {
    if (this.isLoadingCompanyLogo || (this.validCompanyLogo && this.companyLogoUrl)) {
      return;
    }
    let loginData: any = this.userService.getLoginData();
    const companyName = loginData?.companyName || '';
    const nameParts = companyName.trim().split(' ');
    if (nameParts.length >= 2) {
      this.companyInitials = (nameParts[0].charAt(0) + nameParts[1].charAt(0)).toUpperCase();
    } else if (nameParts.length === 1 && nameParts[0]) {
      this.companyInitials = nameParts[0].charAt(0).toUpperCase();
    } else {
      this.companyInitials = '';
    }
    this.companyAvatarColor = this.getAvatarColor(companyName);
    this.showCompanyInitials = true;
    this.validCompanyLogo = false;
    if (loginData?.companyID) {
      if (loginData?.companyLogoPath) {
        this.loadCompanyLogoFromPath(loginData.companyLogoPath);
      } else {
        this.fetchAndLoadCompanyLogo(loginData.companyID);
      }
    }
  }
  private ensureCompanyLogoLoaded(): void {
    const loginData: any = this.userService.getLoginData();
    if (loginData?.companyID) {
      if ((this.validCompanyLogo && this.companyLogoUrl) || this.isLoadingCompanyLogo) {
        return;
      }
      if (!loginData?.companyLogoPath || !this.validCompanyLogo) {
        this.fetchAndLoadCompanyLogo(loginData.companyID);
      } else if (loginData?.companyLogoPath && !this.validCompanyLogo) {
        this.loadCompanyLogoFromPath(loginData.companyLogoPath);
      }
    }
  }
  private loadCompanyLogoFromPath(companyLogoPath: string): void {
    if (!companyLogoPath) {
      this.showCompanyInitials = true;
      this.validCompanyLogo = false;
      return;
    }
    if (this.isLoadingCompanyLogo) {
      return;
    }
    this.isLoadingCompanyLogo = true;
    this.commonService.getFiles(companyLogoPath).subscribe({
      next: (res: Blob) => {
        const url = URL.createObjectURL(res);
        const img = new Image();
        img.src = url;
        img.onload = () => {
          this.companyLogoUrl = url;
          this.validCompanyLogo = true;
          this.showCompanyInitials = false;
          this.isLoadingCompanyLogo = false;
        };
        img.onerror = (error) => {
          this.showCompanyInitials = true;
          this.validCompanyLogo = false;
          this.isLoadingCompanyLogo = false;
          URL.revokeObjectURL(url);
        };
      },
      error: (err) => {
        this.isLoadingCompanyLogo = false;
        let loginData: any = this.userService.getLoginData();
        if (loginData?.companyID) {
          this.fetchAndLoadCompanyLogo(loginData.companyID);
        } else {
          this.showCompanyInitials = true;
          this.validCompanyLogo = false;
        }
      }
    });
  }
  private fetchAndLoadCompanyLogo(companyID: number): void {
    if (!companyID) {
      this.showCompanyInitials = true;
      this.validCompanyLogo = false;
      return;
    }
    if (this.isLoadingCompanyLogo) {
      return;
    }
    this.isLoadingCompanyLogo = true;
    this.companyService.getcompany(companyID).subscribe({
      next: (response: any) => {
        if (response?.success && response?.data?.companyLogo) {
          if (isPlatformBrowser(this.platformId)) {
            let userData = JSON.parse(localStorage.getItem('loginData') || '{}');
            userData.companyLogoPath = response.data.companyLogo;
            localStorage.setItem('loginData', JSON.stringify(userData));
          }
          this.loadCompanyLogoFromPath(response.data.companyLogo);
        } else {
          this.showCompanyInitials = true;
          this.validCompanyLogo = false;
          this.isLoadingCompanyLogo = false;
        }
      },
      error: (err) => {
        this.showCompanyInitials = true;
        this.validCompanyLogo = false;
        this.isLoadingCompanyLogo = false;
      }
    });
  }
  toggleNotoficationOff() {
    this.openNotification = false;
  }
  redirectToJobseeker(notificationData: any) {
    const message = notificationData.Message;
    const candidateStart = message.indexOf("Candidate ") + "Candidate ".length;
    const candidateEnd = message.indexOf(" has been shortlisted");
    const jobCodeStart = message.indexOf("Job Code:") + "Job Code:".length;
    const jobCodeEnd = message.indexOf(".", jobCodeStart);
    const jobCode = message.substring(jobCodeStart, jobCodeEnd).trim();
    const candidateNameWithEmail = message.substring(candidateStart, candidateEnd).trim();
    const startIndex = candidateNameWithEmail.indexOf('(');
    const endIndex = candidateNameWithEmail.indexOf(')');
    let candicateEmail = '';
    if (startIndex !== -1 && endIndex !== -1) {
      candicateEmail = candidateNameWithEmail.substring(startIndex + 1, endIndex).trim();
    }
    this.router.navigateByUrl(`/company/jobs/view-jobs/${notificationData.RedirectID}?activeTab=1&jobPosCode=${jobCode}&searchParameter=${candicateEmail}`)
  }
  onLogoClick() {
    this.router.navigateByUrl('/home');
  }
  openChangePassword() {
    this.showChangePasswordModal = true;
  }
  onChangePasswordModalClosed() {
    this.showChangePasswordModal = false;
  }
  getInitials(firstName: string, lastName: string): string {
    if (!firstName && !lastName) return '';
    const first = firstName ? firstName.charAt(0).toUpperCase() : '';
    const last = lastName ? lastName.charAt(0).toUpperCase() : '';
    return first + last;
  }
  getAvatarColor(name: string): string {
    const colors = ['#F59E42', '#4F8A8B', '#A28089', '#6A89CC', '#F6C90E', '#FF6F61', '#6B4226', '#22BD52'];
    let hash = 0;
    const str = name || '';
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  }
  onViewEditUserProfileClick(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    const loginData: any = this.userService.getLoginData();
    const userProfileId = loginData?.userProfileID;
    if (!userProfileId || userProfileId === 0) {
      this.toastService.add({
        severity: 'info',
        summary: 'User Profile',
        detail: 'Please create your user profile before viewing or editing it. Please re-login to create your user profile',
        life: 3000
      });
      return;
    }
    this.router.navigate(['/company/view-user']);
  }
  ngOnDestroy(): void {
    HeaderNavbarComponent.creditPointsCalled = false;
    if (this.userSubscription) {
      this.userSubscription.unsubscribe();
    }
    if (this.profileImageSubscription) {
      this.profileImageSubscription.unsubscribe();
    }
    if (this.clickListener) {
      this.clickListener();
    }
    if (this.privilegeRefreshHandler) {
      window.removeEventListener('privileges-refreshed', this.privilegeRefreshHandler);
    }
    if (isPlatformBrowser(this.platformId) && this.translationVisibleHandler) {
      window.removeEventListener('translationContentVisible', this.translationVisibleHandler);
      this.translationVisibleHandler = null;
    }
  }
}
