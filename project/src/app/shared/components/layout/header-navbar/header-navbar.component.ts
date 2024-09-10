import { Component, ElementRef, HostListener, inject, Inject, Input, OnInit, PLATFORM_ID, Renderer2, ViewChild } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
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
import { collection, collectionData, doc, Firestore, onSnapshot, updateDoc } from '@angular/fire/firestore';
import { Messaging, onMessage } from '@angular/fire/messaging';
import { trigger, state, style, transition, animate } from '@angular/animations';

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
export class HeaderNavbarComponent implements OnInit {
  @ViewChild('notificationDropdown') notificationDropdown!: ElementRef;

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
    public companyService: CompanyService,
    private toastService: MessageService,
    private msg: Messaging,
    @Inject(PLATFORM_ID) private platformId: Object,
    private elRef: ElementRef, private renderer: Renderer2
  ) {
    this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
    this.store.select(selectLoggedInUser).subscribe(user => this.loggedInUser = user);
    this.clickListener = this.renderer.listen('document', 'click', this.onDocumentClick.bind(this));
    console.log(this.loggedInUser);

    if (!this.loggedInUser) {
      this.loggedInUser = this.userService.getLoginData();

      // Ensure that loggedInUser is an object
      if (typeof this.loggedInUser === 'object' && this.loggedInUser !== null) {
        this.loggedInUser.userType = this.loggedInUser.userType?.[0] || null;
      } else {
        console.error('Logged in user data is not an object:', this.loggedInUser);
      }
      console.log(this.loggedInUser);

    }

    if (this.loggedInUser?.userType?.toLowerCase() == 'company_admin') {
      this.commonService.updateCreditPoints()
    }


  }

  onDocumentClick(event: Event) {
    const targetElement = event.target as HTMLElement;
    const clickedInside = this.elRef.nativeElement.contains(targetElement);
    if (!clickedInside) {
      this.openNotification = false;
    }
  }
  toggleNotofication() {
    this.openNotification = !this.openNotification
    const dropdownElement = this.notificationDropdown.nativeElement;

    // if (isPlatformBrowser(this.platformId)) {
    //   if (window.innerWidth <= 480) {
    //     dropdownElement.style.right = '0'; // Set your desired left position
    //   } else {
    //     dropdownElement.style.right = ''; // Remove the left position
    //   }
    // }
  }

  RoleBasedMenu: any = {
    COMPANY: [
      { name: 'HOME', route: '/company/dashboard' },
      // , featureId: 2 
      { name: 'JOBS', route: '/company/jobs' },
      { name: 'INTERVIEWS', route: '/company/interviews', featureId: 5 },
      { name: 'INTERVIEWERS', route: '/company/interviewers', featureId: 8 },
      { name: 'JOB SEEKERS', route: '/company/job-seeker', featureId: 4 },
      { name: 'PRICING', route: '/company/credit-point', featureId: 6 },
      { name: 'USERS', route: '/company/users', featureId: 3 },
      { name: 'SET AVAILABILITY', route: '/company/set-availability' }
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
      { name: 'FINANCE', route: '/interviewer/finance' },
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
  private firestore: Firestore = inject(Firestore);
  rolePrivilageList: any

  ngOnInit(): void {
    this.Temppage = this.router.url;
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
      this.dashboardLink = `/${session}/dashboard`;
      //console.log('Current Session:', this.dashboardLink);
    });
    // this.page = (this.route.snapshot.url as UrlSegment[])[0].path;
    this.page = this.router.url;
    //console.log(this.router.url, "=>>>>>>>");
    this.currentUserName$ = this.store.pipe(select(selectLoggedInUserName));
    this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
    this.handleInitialLoading()

    this.rolePrivilageList = this.companyService.getRolePrivilageList()
    console.log(this.rolePrivilageList);

    if (this.rolePrivilageList) {
      this.RoleBasedMenu.COMPANY = this.RoleBasedMenu.COMPANY.filter((menu: any) => {
        const privilege = this.rolePrivilageList.find((priv: any) => priv.featureID === menu.featureId);
        return !privilege || privilege.activityName !== 'No Access';
      });
    }
    console.log(this.RoleBasedMenu.COMPANY);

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

  notificationData: { [key: string]: any[] } = {}
  allNotification: any[] = [];

  getNotifications() {
    this.message$ = new Observable((sub) => onMessage(this.msg, (msg: any) =>
      sub.next(msg))).pipe(
        tap((msg) => {
          console.log("My Firebase Cloud Message", msg);
        })
      );
    const userProfileCollection = collection(this.firestore, 'notifications');
    console.log(collectionData(userProfileCollection) as Observable<any>);
    let loginData: any = this.userService.getLoginData()
    let loggedInUserID = loginData?.companyID ? loginData?.userID : loginData?.user?.userID;
    onSnapshot(userProfileCollection, (snapshot: { docChanges: () => any[]; }) => {
      snapshot.docChanges().forEach((change) => {
        // console.log(change.doc.id,change.doc.data())
        if (change.doc.data().UserId == loggedInUserID) {
          let data = change.doc.data();
          data.id = change.doc.id;
          this.allNotification.push(data)
        }
      });

      // console.log("allNotification", this.allNotification)
      this.groupNotifitaions();

      // console.log("group by category", this.notificationData)
    });

    onMessage(this.msg, (payload: any) => {
      console.log('Message received. ', payload);
      // ...
    });


  }

  groupNotifitaions() {
    // this.allNotification = this.allNotification.filter(notification => !notification.IsSeen)
    this.notificationData = this.allNotification.reduce((acc, item) => {
      if (!acc[item.CategoryId]) {
        acc[item.CategoryId] = [];
      }
      acc[item.CategoryId].push(item);
      return acc;
    }, {} as any);

    const sortByIsSeenAndTime = (a: { IsSeen: number; NotificationTime: { seconds: number; nanoseconds: number; }; }, b: { IsSeen: number; NotificationTime: { seconds: number; nanoseconds: number; }; }) => {
      if (a.IsSeen === b.IsSeen) {
        if (a.NotificationTime.seconds === b.NotificationTime.seconds) {
          return (
            b.NotificationTime.nanoseconds - a.NotificationTime.nanoseconds
          );
        }
        return b.NotificationTime.seconds - a.NotificationTime.seconds;
      }
      return a.IsSeen - b.IsSeen;
    };

    for (let key in this.notificationData) {
      if (this.notificationData.hasOwnProperty(key)) {
        this.notificationData[key].sort(sortByIsSeenAndTime);
      }
    }

    console.log(this.notificationData);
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

  timeAgo(timestamp: { seconds: number, nanoseconds: number }) {
    const seconds = timestamp.seconds;
    const nanoseconds = timestamp.nanoseconds;

    // Convert seconds and nanoseconds to milliseconds
    const timeInMillis = seconds * 1000 + Math.floor(nanoseconds / 1000000);

    // Create a Date object from the timestamp
    const date = new Date(timeInMillis);

    // Get the current time
    const now = new Date();

    // Calculate the difference in milliseconds
    const diff = now.getTime() - date.getTime();

    // Calculate time differences
    const secondsAgo = Math.floor(diff / 1000);
    const minutesAgo = Math.floor(secondsAgo / 60);
    const hoursAgo = Math.floor(minutesAgo / 60);
    const daysAgo = Math.floor(hoursAgo / 24);
    const weeksAgo = Math.floor(daysAgo / 7);
    const monthsAgo = Math.floor(daysAgo / 30);
    const yearsAgo = Math.floor(daysAgo / 365);

    // Return the appropriate time ago string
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
    console.log(notificationData)
    if (!notificationData.IsSeen) {
      this.handleNotificationClick(notificationData.id, notificationData);
    }
    if (notificationData.CategoryId === 1) {
      if (this.loggedInUser?.userType == 'CANDIDATE') {
        this.router.navigateByUrl(`/jobseeker/view-interview/${notificationData.RedirectID}`)
      } else if (this.loggedInUser?.userType == 'EXTERNAL_INTERVIEWER') {
        this.router.navigateByUrl(`/interviewer/view-interview/${notificationData.RedirectID}`)
      } else {
        this.router.navigateByUrl(`/company/view-interview/${notificationData.RedirectID}`)
      }
    } else if (notificationData.CategoryId === 3) {
      if (this.loggedInUser?.userType == 'CANDIDATE') {
        this.router.navigateByUrl(`/jobseeker/view-job-details/${notificationData.RedirectID}`)
      } else if (this.loggedInUser?.userType == 'EXTERNAL_INTERVIEWER') {

      } else {
        this.router.navigateByUrl(`/company/jobs/view-jobs/${notificationData.RedirectID}`)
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
      //   let filtered = this.allNotification.reduce((map, obj) => {
      //     if (!map.has(obj.id) || (map.has(obj.id) && isSeen ? obj.IsSeen : !obj.IsSeen)) {
      //         map.set(obj.id, obj);
      //     }
      //     return map;
      // }, new Map());

      // this.allNotification = Array.from(filtered.values());
      this.groupNotifitaions();
    } catch (error) {
      console.error('Error updating notification:', error);
    }
  };

  onViewAllNotification(category: number) {
    this.notificationCategory = category;
    this.showAllNotification = true
    this.openNotification = false;
  }

  onCheckbox(event: any, category: number) {
    console.log({ event: event, produc: this.selectedNotifications })
    let isSeen = event.value == 'Read' ? true : false;
    if (this.selectedNotifications) {
      this.selectedNotifications.forEach((notification: any) => {
        this.handleNotificationClick(notification.id, notification, isSeen);
      })
      this.selectedNotifications = null;
    }

  }

  getNotificationCount(category: number) {
    if (category == 0) {
      return this.allNotification.filter(notification => !notification?.IsSeen)?.length;
    } else {
      return this.allNotification.filter(notification => !notification?.IsSeen && notification.CategoryId == category)?.length;
    }
  }
}
