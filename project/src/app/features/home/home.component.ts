import { Component, OnInit, OnDestroy, PLATFORM_ID, inject, HostBinding } from '@angular/core';
import { Observable } from 'rxjs';
import { ICurrentUser } from '../../core/interfaces/current-user';
import { IAppState } from '../../core/store/core.state';
import { Store, select } from '@ngrx/store';
import { selectLoggedInUser } from '../../core/store/core.selectors';
import { Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { UserService } from '../../shared/services/user.service';
import { MessageService } from 'primeng/api';
import { ScreenRecorderService } from '../../shared/services/screen-recording.service';
import { LoadingSpinnerService } from '../../shared/services/loading-spinner.service';
import { CommonService } from '../../shared/services/common.service';
import { environment } from '../../../environments/environment';

const IMAGEDATA = [
  {
    "id": "1000",
    "title": "Matching developers with great companies.",
    "description": "HiperBrains is designed for organizations, institutions, and recruiters to substantially improve their screening processes, hire faster, and save hundreds of hours.",
    "image": "/assets/app-images/home-bg.jpg",
  },
  {
    "id": "1001",
    "title": "Monetize Your Expertise & Schedule remote interviews",
    "description": "Use your interviewing expertise on the HiperBrains Freelance Interviewers Platform and get paid for each interview.",
    "image": "/assets/app-images/banner3.jpg",
  },
  {
    "id": "1002",
    "title": "Find matching vacancies, Practice interviews",
    "description": "Create your profile and get ahead of the competition. Practice Interview- In-person, online, or with a bot.",
    "image": "/assets/app-images/banner2.jpg",
  }
];

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss'
})
export class HomeComponent implements OnInit, OnDestroy {
  showOldToggle = environment.showOldHiperBrainsToggle;
  oldHiperBrainsUrl = environment.oldHiperBrainsUrl;

  currentUser$: Observable<ICurrentUser | null>;
  imagesData = IMAGEDATA;
  images = {
    banner2: `/assets/app-images/logo.png`,
    companyDown: `/assets/app-images/dwn-comp-icon.png`,
    jobDown: `/assets/app-images/dwn-job-icon.png`,
    interviewerDown: `/assets/app-images/dwn-inter-icon.png`,
  }
  userData: any;
  isMaintenanceActive: boolean = false;
  bannerText: string = '';
  repeatCount = Array(100);
  isBrowser = false
  selectedRole: 'company' | 'jobseeker' | 'interviewer' | null = null;
  isLoggedOut = false;
  showBrowserRecommendation = false;
  private bannerTimeout: any;
  private platformId = inject(PLATFORM_ID);

  @HostBinding('class.banner-visible') get bannerVisible() {
    return this.showBrowserRecommendation;
  }

  constructor(
    private store: Store<IAppState>,
    private router: Router,
    private userService: UserService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private screenRecorderService: ScreenRecorderService,
    private commonService: CommonService
  ) {
    this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
    this.isBrowser = isPlatformBrowser(this.platformId)
  }

  // Add a robust logout/session clear and go home method
  logoutAndGoHome() {
    try {
      localStorage.removeItem('loginData');
      localStorage.removeItem('registrationProgress');
      // Preserve redirectAfterLogin when clearing session storage
      const redirectUrl = sessionStorage.getItem('redirectAfterLogin');
      sessionStorage.clear();
      if (redirectUrl) {
        sessionStorage.setItem('redirectAfterLogin', redirectUrl);
      }
    } catch (e) {}
    this.userData = null;
    this.isLoggedOut = true;
    this.router.navigate(['/']);
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      const refreshed = sessionStorage.getItem('homePageRefreshed');
      if (!refreshed) {
        localStorage.removeItem('loginData');
        // Preserve redirectAfterLogin when clearing session storage
        const redirectUrl = sessionStorage.getItem('redirectAfterLogin');
        sessionStorage.clear();
        if (redirectUrl) {
          sessionStorage.setItem('redirectAfterLogin', redirectUrl);
        }
        sessionStorage.setItem('homePageRefreshed', 'true');
      }
      sessionStorage.removeItem('homePageRefreshed');
    }

    this.currentUser$?.subscribe(userData => {
      this.userData = userData;
      if (!this.userData && isPlatformBrowser(this.platformId)) {
        let loginData: any = localStorage.getItem('loginData');
        if (loginData) {
          loginData = JSON.parse(loginData);
          if (loginData?.roles[0]?.roleName === "EXTERNAL_INTERVIEWER") {
            this.userData = loginData;
          }
        }
      }
    });

    if (this.isBrowser && !this.isLoggedOut) {
      this.showBrowserRecommendation = !this.isChromeBrowser();

      if (isPlatformBrowser(this.platformId) && sessionStorage.getItem('status')) {
        const statusMessage = sessionStorage.getItem('status');
        setTimeout(() => {
          this.toastService.add({
            summary: 'Session Expired!',
            severity: 'error',
            detail: statusMessage || 'Please login again'
          });
          if (isPlatformBrowser(this.platformId)) {
            sessionStorage.removeItem('status');
          }
        });
      }

      this.commonService.getMaintenanceBanner().subscribe({
        next: (res: any) => {
          const banner = res?.data;
          this.bannerText = banner?.bannerText ?? '';
          this.isMaintenanceActive = banner?.isActive === 'Active' && !!this.bannerText;
        },
        error: () => {
          this.bannerText = '';
          this.isMaintenanceActive = false;
        }
      });
    }

    this.loadingService?.hideLoading?.();

    if (this.isBrowser && this.showBrowserRecommendation) {
      this.bannerTimeout = setTimeout(() => {
        this.showBrowserRecommendation = false;
      }, 60000); 
    }
  }

  ngOnDestroy(): void {
   
    if (this.bannerTimeout) {
      clearTimeout(this.bannerTimeout);
    }
  }

  private stream: MediaStream | null = null;
  isRecording = false;


  async startRecording(): Promise<void> {
    try {
      this.stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          displaySurface: 'monitor'
        }
      });

      if (this.stream) {
        this.screenRecorderService.startRecording(this.stream);
        this.isRecording = true;
        this.monitorStream();
      }
    } catch (error) {
    }
  }

  async stopRecording(): Promise<void> {
    try {
      if (this.stream) {
        this.stream.getTracks().forEach(track => track.stop());
        this.stream = null;
      }

      const blob = await this.screenRecorderService.stopRecording();
      const url = URL.createObjectURL(blob);

      const a = document.createElement('a');
      a.href = url;
      a.download = 'recording.webm';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      this.isRecording = false;
    } catch (error) {
    }
  }

  monitorStream(): void {
    if (!this.stream) return;

    this.stream.getTracks().forEach(track => {
      track.onended = () => {
        this.stopRecording();
      };
    });

    this.stream.addEventListener('inactive', () => {
      this.stopRecording();
    });

    this.stream.addEventListener('ended', () => {
      this.stopRecording();
    });
  }

  onTestStart() {
    this.startRecording();
  }

  onTestStop() {
    this.stopRecording();
  }

  onRouteGuardedLinkClick(path: string): void {
    this.commonService.getMaintenanceBanner().subscribe(
      (res: any) => {
        if (res && res.data?.isActive === "Active") {
          this.isMaintenanceActive = true;
          this.router.navigate(['/maintenance']);
        } else {
          this.router.navigate([path]);
        }
      },
      error => {
        console.error('Failed to check maintenance status', error);
        this.router.navigate([path]);
      }
    );
  }

  navigateBack() {
    this.router.navigate(['/']);
  }

  selectRole(role: 'company' | 'jobseeker' | 'interviewer') {
    this.selectedRole = role;
  }

  onRoleSelected(role: 'company' | 'jobseeker' | 'interviewer') {
    this.selectedRole = role;
    if (role === 'jobseeker') {
      if (isPlatformBrowser(this.platformId)) {
        localStorage.removeItem('loginData');
        const redirectUrl = sessionStorage.getItem('redirectAfterLogin');
        sessionStorage.removeItem('redirectAfterLogin');
        if (redirectUrl) {
          sessionStorage.setItem('redirectAfterLogin', redirectUrl);
        }
      }
      this.router.navigateByUrl('/login/candidate').catch((error) => {
        console.error('Navigation error for jobseeker:', error);
        setTimeout(() => {
          this.router.navigate(['/login/candidate']).catch(() => {
            window.location.href = '/home';
          });
        }, 100);
      });
    } else if (role === 'company') {
      this.router.navigate(['/login/company']);
    } else if (role === 'interviewer') {
      this.router.navigate(['/login/interviewer']);
    }
  }
  navigateToV1() {
    if (this.oldHiperBrainsUrl) {
      window.location.href = this.oldHiperBrainsUrl;
    }
  }

  closeBrowserRecommendation() {
    this.showBrowserRecommendation = false;
    if (this.bannerTimeout) {
      clearTimeout(this.bannerTimeout);
    }
  }

  private isChromeBrowser(): boolean {
    if (!this.isBrowser) {
      return false;
    }
    const userAgent = navigator.userAgent;
    const isEdge = userAgent.includes('Edg');
    const isOpera = userAgent.includes('OPR') || userAgent.includes('Opera');
    const isChromium = userAgent.includes('Chrome') || userAgent.includes('CriOS');
    return isChromium && !isEdge && !isOpera;
  }
}
