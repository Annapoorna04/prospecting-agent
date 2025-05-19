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

  @ViewChild('ngOtpInput') ngOtpInputRef:any;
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

  constructor(private otpVerificationService: OtpVerificationService, 
    private loadingService: LoadingSpinnerService,private toastService: MessageService,private userService: UserService){
  }

  ngOnInit(): void {
    console.log(this.countryCode);
    this.loginData = this.userService.getLoginData();
  }

  isOtpVerified() {
    if(this.userEnteredOtp)
      {
        this.loadingService.showLoading();
        const phoneNumber = `${this.countryCode}-${this.phone}`
        this.otpVerificationService
        .verifyotp(
          phoneNumber,
          this.userEnteredOtp
        ).subscribe(res =>{
          this.success = res.success;
          this.loadingService.hideLoading();
          if(!this.success)
            {
              this.otpError = res.message;
              this.ngOtpInputRef.setValue('');
            }
            else{
              this.otpError = '';
            }
        },(error) => {
          this.loadingService.hideLoading();
              this.toastService.add({
                summary: 'Send OTP',
                severity: 'error',
                detail: `Error ${this.userService.getErrorMassage()}`,
              })
            })
      }
  }

  onResendOtp() {
    this.loadingService.showLoading();

    let countryName = this.countryName || 
    (this.masterData?.countries?.find((c: any) => c.countryID === this.loginData?.user.countryID)?.countryName ?? '');
    this.otpVerificationService
    .sendotp(
      `${this.countryCode}-${this.phone}`, 
      countryName
    ).subscribe(res =>{
        this.toastService.add({
          severity: 'success',
          summary: 'Send OTP',
          detail: `OTP has been send successfully.`
        });
        this.loadingService.hideLoading();
      },(error) => {
        this.loadingService.hideLoading();
            this.toastService.add({
              summary: 'Send OTP',
              severity: 'error',
              detail: `Error ${this.userService.getErrorMassage()}`,
            })
          })
  }

  onOtpChange(event: any){
    this.selectedCountryName = event?.countryName ?? '';
    this.userEnteredOtp = event;
    if(this.userEnteredOtp?.length === 6) {
      this.isOtpValid = true;
    }
    else {
      this.isOtpValid = false;
    }
  }

  onSubmit(){
    this.isOtpVerified();
  }

  onFailCloseBtnClicked() {
    this.failed = false;
    this.ngOtpInputRef.setValue('');
  }

  cancel(status: boolean = false){
    this.failed = false;
    this.success = false;
    this.ngOtpInputRef?.setValue('');
    this.otpError = '';
    this.cancellation.emit(status);
  }

  ngOnDestroy(){
    this.success = false;
  }
}
