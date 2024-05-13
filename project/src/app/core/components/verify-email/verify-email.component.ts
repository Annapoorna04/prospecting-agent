import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Route, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { map, Observable, delay } from 'rxjs';
import { CommonService } from '../../../shared/services/common.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'hb-verify-email',
  templateUrl: './verify-email.component.html',
  styleUrls: ['./verify-email.component.scss']
})
export class VerifyEmailComponent implements OnInit {

  constructor(private route: ActivatedRoute, private toastService: MessageService, private commonService: CommonService,private router:Router) { }

  siteKey = environment.catpchaSiteKey;
  captchaChecked = false;
  email = '';
  
  ngOnInit(): void {
    this.email = this.route.snapshot.queryParams['email'];
  }

  onResend(): void {
    this.commonService.resendEmailVerification(this.email).pipe(map(response => {
      if (response.statusCode === 200) {
        this.toastService.add({
          summary: 'Resend Email',
          severity: 'success',
          detail: 'Email sent successfully..'
        });
      } else {
        this.toastService.add({
          summary: 'Resend Email',
          severity: 'error',
          detail: 'Failed to send email..'
        });
      }
    }), delay(3000)).subscribe({
      next:()=>{
        this.router.navigateByUrl('/');
      },
      error: (error) => {
        this.toastService.add({
          summary: 'Resend Email',
          severity: 'error',
          detail: 'Failed to send email..'
        });
      }
    });

  }
  images = {
    verify: `${environment.imageSrc}/verify-mail.png`,
  }

  onCaptchaResponse(event: any) {
    //console.log(event);
    this.captchaChecked = true;
  }
}
