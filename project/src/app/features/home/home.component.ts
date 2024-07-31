import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { environment } from '../../../environments/environment';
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

const IMAGEDATA = [
  {
    "id": "1000",
    "title": "Matching developers with great companies.",
    "description": "HiperBrains is designed for organizations, institutions, and recruiters to substantially improve their screening processes, hire faster, and save hundreds of hours.",
    "image": "home-bg.jpg",
  },
  {
    "id": "1001",
    "title": "Monetize Your Expertise & Schedule remote interviews",
    "description": "Use your interviewing expertise on the HiperBrains Freelance Interviewers Platform and get paid for each interview.",
    "image": "banner3.jpg",
  },
  {
    "id": "1002",
    "title": "Find matching vacancies, Practice interviews",
    "description": "Create your profile and get ahead of the competition. Practice Interview- In-person, online, or with a bot.",
    "image": "banner2.jpg",
  }
];

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss'
})
export class HomeComponent implements OnInit {

  currentUser$: Observable<ICurrentUser | null>;
  imagesData = IMAGEDATA;
  imagePath = environment.imageSrc;
  images = {
    banner2: `${environment.imageSrc}/logo.png`,
    companyDown: `${environment.imageSrc}/dwn-comp-icon.png`,
    jobDown: `${environment.imageSrc}/dwn-job-icon.png`,
    interviewerDown: `${environment.imageSrc}/dwn-inter-icon.png`,
  }
  userData: any;
  isBrowser = false
  constructor(
    private store: Store<IAppState>,
    private router: Router,
    private userService: UserService,
    private toastService: MessageService,
    private screenRecorderService: ScreenRecorderService,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
    this.isBrowser = isPlatformBrowser(this.platformId)
  }

  ngOnInit(): void {
    this.currentUser$.subscribe(userData => {
      this.userData = userData
      if (!this.userData && isPlatformBrowser(this.platformId)) {
        let loginData: any = localStorage.getItem('loginData')
        if (loginData) {
          loginData = JSON.parse(loginData)

          if (loginData?.roles[0]?.roleName === "EXTERNAL_INTERVIEWER") {
            this.userData = loginData
          }
        }
      }
    })
    if (this.isBrowser) {
      if (sessionStorage.getItem('showUnauthorized') && sessionStorage.getItem('showUnauthorized') == 'true') {
        setTimeout(() => {
          this.toastService.add({
            summary: 'Unauthorized or session expired',
            severity: 'error',
            detail: 'Please login again.'
          });
          sessionStorage.removeItem('showUnauthorized')
        }, 100)
      }
    }
  }

  private stream: MediaStream | null = null;
  isRecording = false;


  async startRecording(): Promise<void> {
    try {
      this.stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          displaySurface: 'monitor' // Suggests capturing the entire screen
        }
      });

      if (this.stream) {
        this.screenRecorderService.startRecording(this.stream);
        this.isRecording = true;

        // Monitor the stream for changes
        this.monitorStream();
      }
    } catch (error) {
      console.error('Error starting screen recording:', error);
    }
  }

  async stopRecording(): Promise<void> {
    try {
      if (this.stream) {
        this.stream.getTracks().forEach(track => track.stop());
        this.stream = null; // Clear the stream after stopping
      }

      const blob = await this.screenRecorderService.stopRecording();
      const url = URL.createObjectURL(blob);

      // Create a link element and simulate a click to download the recording
      const a = document.createElement('a');
      a.href = url;
      a.download = 'recording.webm';
      document.body.appendChild(a); // Append to body for Firefox
      a.click();
      document.body.removeChild(a); // Remove the link from the document
      URL.revokeObjectURL(url); // Clean up the URL object

      this.isRecording = false;
    } catch (error) {
      console.error('Error stopping screen recording:', error);
    }
  }

  monitorStream(): void {
    if (!this.stream) return;

    // Listen for the end of the stream
    this.stream.getTracks().forEach(track => {
      track.onended = () => {
        console.log('Stream ended');
        this.stopRecording();
      };
    });

    // Handle stream errors
    this.stream.addEventListener('inactive', () => {
      console.log('Stream is inactive');
      this.stopRecording();
    });

    // Listen for track removals
    this.stream.addEventListener('ended', () => {
      console.log('Stream ended');
      this.stopRecording();
    });
  }

  onTestStart() {
    this.startRecording();
  }

  onTestStop() {
    this.stopRecording();
  }


}
