import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OtpVerificationService } from './otp-verification.service';
import { LoadingSpinnerService } from '../../services/loading-spinner.service';
import { MessageService } from 'primeng/api';
import { UserService } from '../../services/user.service';
import { IMasterData } from '../../../shared/models/master-data.model';
import { getDefaultMasterData } from '../../../core/store/master-data/master-data.state';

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

  constructor(private otpVerificationService: OtpVerificationService,
    private loadingService: LoadingSpinnerService, private toastService: MessageService, private userService: UserService) {
  }

  ngOnInit(): void {
    this.loginData = this.userService.getLoginData();
    // Send OTP automatically when modal opens
    this.sendOtpOnOpen();
  }

  sendOtpOnOpen() {
    this.isLoading = true;
    // Use the @Input countryName if available, otherwise look up by dial_code
    let countryName = this.countryName || '';
    // Defensive: ensure countryCode is a string and not null/undefined
    const safeCountryCode = (this.countryCode !== undefined && this.countryCode !== null) ? String(this.countryCode) : '';
    if (!countryName) {
      const dialCode = safeCountryCode.startsWith('+') ? safeCountryCode : ('+' + safeCountryCode);
      const found = this.masterData.countries?.find((c: any) => c.dial_code === dialCode);
      countryName = found?.countryName || '';
    }
    // Defensive: ensure phone is a string and not null/undefined
    const safePhone = (this.phone !== undefined && this.phone !== null) ? String(this.phone) : '';
    // Remove any space after the country code/dial code
    const formattedPhoneNumber = `${safeCountryCode}-${safePhone}`.replace(/\+([0-9]+)\s*-/, '+$1-');
    this.otpVerificationService
      .sendotp(
        formattedPhoneNumber,
        countryName
      ).subscribe(res => {
        this.toastService.add({
          severity: 'success',
          summary: 'Resume Submitted',
          detail: 'Your OTP has been successfully sent!\nPlease check your phone to continue.',
          life: 4000,
          styleClass: 'resume-success-toast'
        });
        this.isLoading = false;
      }, (error) => {
        this.isLoading = false;
        this.toastService.add({
          summary: 'Send OTP',
          severity: 'error',
          detail: `Error ${this.userService.getErrorMassage()}`,
        });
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
      // Defensive: ensure countryCode and phone are strings
      const safeCountryCode = (this.countryCode !== undefined && this.countryCode !== null) ? String(this.countryCode) : '';
      const safePhone = (this.phone !== undefined && this.phone !== null) ? String(this.phone) : '';
      // Remove any space after the country code/dial code
      const formattedPhoneNumber = `${safeCountryCode}-${safePhone}`.replace(/\+([0-9]+)\s*-/, '+$1-');
      this.otpVerificationService
        .verifyotp(
          formattedPhoneNumber,
          this.userEnteredOtp
        ).subscribe(res => {
          this.success = res.success;
          this.isLoading = false;
          if (!this.success) {
            this.otpError = res.message;
            this.otpDigits = ['', '', '', '', '', ''];
            this.updateOtpValidity();
          }
          else {
            this.otpError = '';
            // Show success toast
            this.toastService.add({
              severity: 'success',
              summary: 'Phone Verified',
              detail: 'Your phone number has been successfully verified!',
              life: 4000,
              styleClass: 'resume-success-toast'
            });
            // Emit success to parent
            this.cancellation.emit(true);
          }
        }, (error) => {
          this.isLoading = false;
          this.toastService.add({
            summary: 'Send OTP',
            severity: 'error',
            detail: `Error ${this.userService.getErrorMassage()}`,
          })
        })
    }
  }

  onResendOtp() {
    this.isLoading = true;

    let countryName = this.countryName ||
      (this.masterData?.countries?.find((c: any) => c.countryID === this.loginData?.user.countryID)?.countryName ?? '');
    // Defensive: ensure countryCode and phone are strings
    const safeCountryCode = (this.countryCode !== undefined && this.countryCode !== null) ? String(this.countryCode) : '';
    const safePhone = (this.phone !== undefined && this.phone !== null) ? String(this.phone) : '';
    // Remove any space after the country code/dial code
    const formattedPhoneNumber = `${safeCountryCode}-${safePhone}`.replace(/\+([0-9]+)\s*-/, '+$1-');
    this.otpVerificationService
      .sendotp(
        formattedPhoneNumber,
        countryName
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

  onFailCloseBtnClicked() {
    this.failed = false;
    this.otpDigits = ['', '', '', '', '', ''];
    this.updateOtpValidity();
  }

  cancel(status: boolean = false) {
    this.failed = false;
    this.success = false;
    this.otpDigits = ['', '', '', '', '', ''];
    this.otpError = '';
    this.updateOtpValidity();
    this.cancellation.emit(status);
  }

  ngOnDestroy() {
    this.success = false;
  }
}
