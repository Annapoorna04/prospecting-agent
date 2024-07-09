import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'hb-otp-verification',
  templateUrl: './otp-verification.component.html',
  styleUrl: './otp-verification.component.scss'
})
export class OtpVerificationComponent {

  @Input() phone: any = ''
  @Input() countryCode: any = ''

  success: boolean = false;
  failed: boolean = false;

  constructor(){

  }

  ngOnInit(): void {
    console.log(this.countryCode)
  }

  onOtpChange(event: any){
    console.log(event)
  }

  onSubmit(){
    this.success = true;
  }
}
