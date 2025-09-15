import { Component, ElementRef, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CompanyService } from '../services/company.service';

@Component({
  selector: 'app-view-recording',
  templateUrl: './view-recording.component.html',
  styleUrl: './view-recording.component.scss'
})
export class ViewRecordingComponent implements OnInit, AfterViewInit {
  videoToken: string | null = null;
  emailToken: string | null = null;
  decryptedEmail: string = '';
  firstName = '';
  lastName = '';
  userEmail = '';
  otp = '';
  otpDigits: string[] = ['', '', '', '', '', ''];
  otpSent = false;
  accessGranted = false;
  consentGiven: boolean = false;
  otpError: string = '';
  isOtpValid: boolean = false;
  success: boolean = false;
  failed: boolean = false;
  isLoading: boolean = false;
  videoLinks: string[] | null = null;
  videoUrl: string = '';
  selectedVideoOption: number | null = 0;
  showTerms: boolean = false;
  viewState: 'form' | 'otp' | 'terms' = 'form';

  @ViewChild('interviewVideo', { static: false }) interviewVideo!: ElementRef<HTMLVideoElement>;
  playbackRate: number = 1;
  playbackSpeeds: number[] = [0.5, 1, 1.25, 1.5, 2];
  showCustomSpeedInput: boolean = false;
  customPlaybackRate: number = 1;
  videoDuration: number | null = null;

  constructor(
    private route: ActivatedRoute,
    private companyService: CompanyService
  ) {}

  ngOnInit(): void {
    this.videoToken = this.route.snapshot.queryParamMap.get('token');
    this.emailToken = this.route.snapshot.queryParamMap.get('emailtoken');

    if (this.emailToken) {
      try {
        this.decryptedEmail = atob(this.emailToken); // base64 decoding
      } catch (err) {
        console.error('Base64 decoding failed:', err);
      }
    }
  }

  sendOtp(): void {
    if (this.userEmail.trim().toLowerCase() !== this.decryptedEmail.toLowerCase()) {
      alert('Email mismatch.');
      return;
    }
  
    if (!this.consentGiven) {
      alert('You must accept the Terms & Conditions.');
      return;
    }
  
    this.isLoading = true;
    const payload = {
      firstName: this.firstName,
      lastName: this.lastName,
      email: this.userEmail,
      consentGiven: this.consentGiven
    };
  
    this.companyService.sendOtpToEmail(
      payload.firstName,
      payload.lastName,
      payload.email,
      payload.consentGiven
    ).subscribe({
      next: () => {
        this.isLoading = false;
        this.otpSent = true;
        this.otpError = '';
        alert('OTP sent to your email.');
        this.viewState = 'otp';
      },
      error: () => {
        this.isLoading = false;
        this.otpError = 'Failed to send OTP.';
      }
    });
  }  

  verifyOtp(): void {
    this.companyService.verifyOtp(this.userEmail, this.otp).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.accessGranted = true;
          this.success = true;
          this.failed = false;
          this.loadVideos();
          this.logAccess();
        } else {
          this.failed = true;
          this.success = false;
          this.otpError = 'Invalid OTP.';
        }
      },
      error: () => {
        this.failed = true;
        this.success = false;
        this.otpError = 'OTP verification failed. Please try again.';
      }
    });
  }
  
  onOtpInput(event: any, index: number): void {
    const value = event.target.value;
    
    // Only allow numbers
    if (!/^\d*$/.test(value)) {
      event.target.value = '';
      this.otpDigits[index] = '';
      return;
    }
    
    this.otpDigits[index] = value;
    
    // Auto-focus next input
    if (value && index < 5) {
      const nextInput = event.target.parentElement.children[index + 1];
      if (nextInput) {
        nextInput.focus();
      }
    }
    
    // Update OTP string and validation
    this.updateOtpValidation();
  }

  onOtpKeydown(event: KeyboardEvent, index: number): void {
    // Handle backspace
    if (event.key === 'Backspace' && !this.otpDigits[index] && index > 0) {
      const prevInput = (event.target as HTMLElement).parentElement?.children[index - 1] as HTMLInputElement;
      if (prevInput) {
        prevInput.focus();
      }
    }
    
    // Handle arrow keys
    if (event.key === 'ArrowLeft' && index > 0) {
      const prevInput = (event.target as HTMLElement).parentElement?.children[index - 1] as HTMLInputElement;
      if (prevInput) {
        prevInput.focus();
      }
    }
    
    if (event.key === 'ArrowRight' && index < 5) {
      const nextInput = (event.target as HTMLElement).parentElement?.children[index + 1] as HTMLInputElement;
      if (nextInput) {
        nextInput.focus();
      }
    }
  }

  updateOtpValidation(): void {
    this.otp = this.otpDigits.join('');
    this.isOtpValid = this.otp.length === 6;
    this.otpError = '';
  }

  showTermsPage() {
    this.viewState = 'terms';
  }
  
  goBackFromTerms() {
    this.viewState = 'form';
  }

  goBackToForm() {
    this.viewState = 'form';
    this.otpDigits = ['', '', '', '', '', ''];
    this.otp = '';
    this.isOtpValid = false;
    this.otpError = '';
  }

  onSuccessCloseBtnClicked(): void {
    // This method can be used if needed for success message handling
  }

  loadVideos(): void {
    if (this.videoToken) {
      this.companyService.getRecordingByToken(this.videoToken).subscribe({
        next: (res: any) => {
          if (res.success && Array.isArray(res.data) && res.data.length > 0) {
            this.videoLinks = res.data;
            this.setVideo(res.data[0]);
          } else if (res.success && Array.isArray(res.data) && res.data.length === 0) {
            alert('No recordings are available for this interview. This could mean:\n\n• The interview was not recorded\n• The recording is still being processed\n• The interview was cancelled\n\nPlease contact the interviewer for more information.');
          } else {
            alert('Unable to load recordings. Please try again or contact support.');
          }
        },
        error: (err) => {
          alert('Failed to load recordings. Please try again.');
        }
      });
    } else {
      alert('Invalid access token.');
    }
  }

  logAccess(): void {
    const tokenToLog = this.videoToken ?? '';
    this.companyService.logAccess({
      firstName: this.firstName,
      lastName: this.lastName,
      email: this.userEmail,
      token: tokenToLog
    }).subscribe({
      next: () => console.log('Access logged.'),
      error: () => console.warn('Failed to log access.')
    });
  }

  setVideo(video: string): void {
    this.videoUrl = video;
    setTimeout(() => {
      const videoEl = this.interviewVideo?.nativeElement;
      if (videoEl) {
        videoEl.load();
        videoEl.play().catch(err => console.warn('Autoplay failed:', err));
      }
    }, 0);
  }

  ngAfterViewInit(): void {
    this.setPlaybackRate();
  }
  
  onPlaybackRateChange(value: any): void {
    if (value === 'custom') {
      this.showCustomSpeedInput = true;
      this.customPlaybackRate = this.playbackRate;
    } else {
      this.playbackRate = parseFloat(value);
      this.showCustomSpeedInput = false;
      this.setPlaybackRate();
    }
  }
  
  applyCustomSpeed(): void {
    this.playbackRate = parseFloat(this.customPlaybackRate.toFixed(2));
    this.setPlaybackRate();
  }
  
  setPlaybackRate(): void {
    const video = this.interviewVideo?.nativeElement;
    if (video) {
      video.playbackRate = this.playbackRate;
    }
  }

  seekVideo(seconds: number): void {
    const video = this.interviewVideo?.nativeElement;
    if (video) {
      video.currentTime += seconds;
    }
  }

  onClickVideo(video: string, index: number): void {
    this.selectedVideoOption = index;
    this.setVideo(video);
  }

  onLoadedMetadata(): void {
    const video = this.interviewVideo?.nativeElement;
    if (video && isFinite(video.duration)) {
      this.videoDuration = video.duration;
      console.log('Duration:', this.formatDuration(video.duration));
    } else {
      console.warn('Invalid video duration');
    }
  }
  
  onTimeUpdate(): void {
    const video = this.interviewVideo?.nativeElement;
    if (video) {
      console.log('Current Time:', video.currentTime);
    }
  }
  
  formatDuration(duration: number): string {
    const minutes = Math.floor(duration / 60);
    const seconds = Math.floor(duration % 60);
    const paddedSeconds = seconds < 10 ? `0${seconds}` : seconds;
    return `${minutes}:${paddedSeconds}`;
  }
  
  getMimeType(link: string): string {
    if (link.endsWith('.mp4')) return 'video/mp4';
    if (link.endsWith('.webm')) return 'video/webm';
    if (link.endsWith('.mkv')) return 'video/x-matroska';
    return 'video/webm';
  }

  cancel(resetAccess: boolean = false): void {
    if (resetAccess) {
      // Optional: navigate away or close modal
    } else {
      this.otp = '';
      this.otpError = '';
      this.otpSent = false;
      this.success = false;
      this.failed = false;
    }
  }

  onFailCloseBtnClicked(): void {
    this.cancel();
  }
}
