import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CompanyService } from '../services/company.service';
import * as CryptoJS from 'crypto-js'; // Ensure this is installed: npm install crypto-js

@Component({
  selector: 'app-view-recording',
  templateUrl: './view-recording.component.html',
  styleUrl: './view-recording.component.scss'
})
export class ViewRecordingComponent implements OnInit {
  videoToken: string | null = null;
  emailToken: string | null = null;
  decryptedEmail: string = '';
  firstName = '';
  lastName = '';
  userEmail = '';
  otp = '';
  otpSent = false;
  accessGranted = false;

  videoLinks: string[] | null = null;
  videoUrl: string = '';
  selectedVideoOption: number | null = 0;

  @ViewChild('interviewVideo', { static: false }) interviewVideo!: ElementRef<HTMLVideoElement>;

  constructor(
    private route: ActivatedRoute,
    private companyService: CompanyService
  ) { }

  ngOnInit(): void {
    debugger
    this.videoToken = this.route.snapshot.queryParamMap.get('token');
    this.emailToken = this.route.snapshot.queryParamMap.get('emailtoken');
    if (this.emailToken) {
      try {
        this.decryptedEmail = atob(this.emailToken); // Use base64 decoding
      } catch (err) {
        console.error('Base64 decoding failed:', err);
      }
    }
  }

  sendOtp(): void {
    debugger
    if (this.userEmail.trim().toLowerCase() !== this.decryptedEmail.toLowerCase()) {
      alert('Email mismatch.');
      return;
    }

    this.companyService.sendOtpToEmail(this.userEmail).subscribe({
      next: () => {
        this.otpSent = true;
        alert('OTP sent to your email.');
      },
      error: () => {
        alert('Failed to send OTP.');
      }
    });
  }

  verifyOtp(): void {
    this.companyService.verifyOtp(this.userEmail, this.otp).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.accessGranted = true;
          this.loadVideos();
          this.logAccess();
        } else {
          alert('Invalid OTP.');
        }
      },
      error: () => {
        alert('OTP verification failed.');
      }
    });
  }

  loadVideos(): void {
    if (this.videoToken) {
      this.companyService.getRecordingByToken(this.videoToken).subscribe({
        next: (res: any) => {
          if (res.success && Array.isArray(res.data) && res.data.length > 0) {
            this.videoLinks = res.data;
            this.setVideo(res.data[0]);
          }
        },
        error: (err) => {
          console.error('Failed to load video recordings', err);
        }
      });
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

  onClickVideo(video: string, index: number): void {
    this.selectedVideoOption = index;
    this.setVideo(video);
  }
}
