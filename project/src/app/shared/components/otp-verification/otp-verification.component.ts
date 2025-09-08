import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OtpVerificationService } from './otp-verification.service';
import { LoadingSpinnerService } from '../../services/loading-spinner.service';
import { MessageService } from 'primeng/api';
import { UserService } from '../../services/user.service';
import { IMasterData } from '../../../shared/models/master-data.model';
import { getDefaultMasterData } from '../../../core/store/master-data/master-data.state';
import { Router } from '@angular/router';

@Component({
  selector: 'hb-otp-verification',
  templateUrl: './otp-verification.component.html',
  styleUrl: './otp-verification.component.scss'
})
export class OtpVerificationComponent implements OnInit {

  @ViewChild('ngOtpInput') ngOtpInputRef: any;
  @Input() phone: any = ''
  @Input() countryCode: any = ''
  @Input() countryName?: string;
  success: boolean = false;
  failed: boolean = false;
  userEnteredOtp: string = '';
  isOtpValid: boolean = false
  otpError: string = '';
  @Output() cancellation: EventEmitter<boolean> = new EventEmitter<boolean>();
  masterData: IMasterData = getDefaultMasterData();
  loginData: any;
  selectedCountryName: string = '';

  // New for 6-digit OTP UI
  otpDigits: string[] = ['', '', '', '', '', ''];
  isLoading: boolean = false;
  @Input() redirectOnSuccess: boolean = false;
  private otpSent = false;

  constructor(private otpVerificationService: OtpVerificationService,
    private loadingService: LoadingSpinnerService, private toastService: MessageService, private userService: UserService,
    private router: Router) {
    this.loginData = this.userService.getLoginData();
  }

  ngOnInit(): void {
    this.selectedCountryName = this.countryName || '';
  }

  sendOtpOnOpen() {
    // Prevent multiple OTP calls
    if (this.otpSent) {
      console.log('[OTP] OTP already sent, skipping...');
      return;
    }
    
    this.otpSent = true;
    console.log('[OTP] Sending OTP...');
    
    // Defensive: ensure countryCode and phone are strings
    const safeCountryCode = (this.countryCode !== undefined && this.countryCode !== null) ? String(this.countryCode) : '';
    const safePhone = (this.phone !== undefined && this.phone !== null) ? String(this.phone) : '';
    // Remove any space after the country code/dial code
    const formattedPhoneNumber = `${safeCountryCode}-${safePhone}`.replace(/\+([0-9]+)\s*-/, '+$1-');
    
    this.otpVerificationService
      .sendotp(formattedPhoneNumber, this.countryName)
      .subscribe({
        next: (res: any) => {
          console.log('[OTP] OTP sent successfully:', res);
          this.toastService.add({
            severity: 'success',
            summary: 'OTP Sent',
            detail: 'Verification code has been sent to your phone number.',
            life: 3000
          });
        },
        error: (err: any) => {
          console.error('[OTP] Failed to send OTP:', err);
          this.otpSent = false; // Reset flag on error
          this.toastService.add({
            severity: 'error',
            summary: 'OTP Send Failed',
            detail: 'Failed to send verification code. Please try again.',
            life: 3000,
            styleClass: 'otp-failure-toast'
          });
        }
      });
  }

  // Handle OTP input logic for 5 boxes
  onOtpInput(event: any, idx: number) {
    const value = event.target.value.replace(/[^0-9]/g, '');
    this.otpDigits[idx] = value;
    // Move to next input if value entered
    if (value && idx < 5) {
      const next = event.target.parentElement.querySelectorAll('.otp-input')[idx + 1];
      if (next) next.focus();
    }
    // If backspace on empty, move to previous
    if (!value && idx > 0) {
      const prev = event.target.parentElement.querySelectorAll('.otp-input')[idx - 1];
      if (prev) prev.focus();
    }
    this.updateOtpValidity();
  }

  onOtpKeydown(event: KeyboardEvent, idx: number) {
    if (event.key === 'Backspace' && !this.otpDigits[idx] && idx > 0) {
      const prev = (event.target as HTMLElement).parentElement?.querySelectorAll('.otp-input')[idx - 1];
      if (prev) (prev as HTMLElement).focus();
    }
  }

  updateOtpValidity() {
    this.userEnteredOtp = this.otpDigits.join('');
    this.isOtpValid = this.userEnteredOtp.length === 6 && this.otpDigits.every(d => d.length === 1);
  }

  isOtpVerified() {
    if (this.userEnteredOtp) {
      this.isLoading = true;
      console.log('[OTP] Starting verification for:', this.userEnteredOtp);
      
      // Defensive: ensure countryCode and phone are strings
      const safeCountryCode = (this.countryCode !== undefined && this.countryCode !== null) ? String(this.countryCode) : '';
      const safePhone = (this.phone !== undefined && this.phone !== null) ? String(this.phone) : '';
      // Remove any space after the country code/dial code
      const formattedPhoneNumber = `${safeCountryCode}-${safePhone}`.replace(/\+([0-9]+)\s*-/, '+$1-');
      
      this.otpVerificationService
        .verifyotp(
          formattedPhoneNumber,
          this.userEnteredOtp,
          this.countryName
        ).subscribe({
          next: (res) => {
            console.log('[OTP] Verification response:', res);
            this.success = res.success;
            this.isLoading = false;
            
            if (!this.success) {
              this.failed = true;
              this.otpError = res.message || 'Invalid OTP. Please try again.';
              this.otpDigits = ['', '', '', '', '', ''];
              this.updateOtpValidity();
              
              // Show failure toast with red background
              this.toastService.add({
                severity: 'error',
                summary: 'Verification Failed',
                detail: this.otpError,
                life: 4000,
                styleClass: 'otp-failure-toast'
              });
            } else {
              this.otpError = '';
              this.success = true;
              
              // Show success toast
              this.toastService.add({
                severity: 'success',
                summary: 'Phone Verified Successfully',
                detail: 'Your phone number has been successfully verified!',
                life: 4000,
                styleClass: 'resume-success-toast'
              });
              
              console.log('[OTP] Emitting success event to parent');
              // Emit success to parent
              this.cancellation.emit(true);
              
              // Auto-close success modal after 2 seconds
              setTimeout(() => {
                if (this.success) {
                  this.onSuccessCloseBtnClicked();
                }
              }, 2000);
              
              if (this.redirectOnSuccess) {
                this.router.navigate(['/jobseeker/jobseeker-registration/2']);
              }
            }
          },
          error: (error) => {
            console.error('[OTP] Verification error:', error);
            this.isLoading = false;
            this.failed = true;
            this.otpError = 'Verification failed. Please try again.';
            
            // Show failure toast with red background
            this.toastService.add({
              severity: 'error',
              summary: 'Verification Failed',
              detail: 'OTP verification failed. Please check your code and try again.',
              life: 4000,
              styleClass: 'otp-failure-toast'
            });
          }
        });
    }
  }

  onResendOtp() {
    this.isLoading = true;

    // Always pass the full country object (or string) to the service
    const safeCountryCode = (this.countryCode !== undefined && this.countryCode !== null) ? String(this.countryCode) : '';
    const safePhone = (this.phone !== undefined && this.phone !== null) ? String(this.phone) : '';
    const formattedPhoneNumber = `${safeCountryCode}-${safePhone}`.replace(/\+([0-9]+)\s*-/, '+$1-');
    this.otpVerificationService
      .sendotp(
        formattedPhoneNumber,
        this.countryName
      ).subscribe(res => {
        this.toastService.add({
          severity: 'success',
          summary: 'Send OTP',
          detail: `OTP has been send successfully.`
        });
        this.isLoading = false;
      }, (error) => {
        this.isLoading = false;
        this.toastService.add({
          summary: 'Send OTP',
          severity: 'error',
          detail: `Error ${this.userService.getErrorMassage()}`,
        })
      })
  }

  onOtpChange(event: any) {
    // Not used in new UI
  }

  onSubmit() {
    this.isOtpVerified();
  }

  onSuccessCloseBtnClicked() {
    this.success = false;
    this.otpDigits = ['', '', '', '', '', ''];
    this.updateOtpValidity();
    this.otpSent = false; // Reset flag
    // Emit true to indicate success
    this.cancellation.emit(true);
  }

  onFailCloseBtnClicked() {
    this.failed = false;
    this.otpDigits = ['', '', '', '', '', ''];
    this.updateOtpValidity();
    this.otpSent = false; // Reset flag
    // Emit false to indicate failure/cancellation
    this.cancellation.emit(false);
  }

  cancel(status: boolean = false) {
    this.otpSent = false; // Reset flag
    this.cancellation.emit(status);
  }

  ngOnDestroy() {
    this.success = false;
  }

  // ✅ NEW: Method to reset OTP component state when phone number changes
  resetOtpState() {
    this.otpSent = false;
    this.userEnteredOtp = '';
    this.otpDigits = ['', '', '', '', '', ''];
    this.isOtpValid = false;
    this.success = false;
    this.failed = false;
    this.isLoading = false;
    console.log('[OTP] Component state reset for new phone number');
  }
}
