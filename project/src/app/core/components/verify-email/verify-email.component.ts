import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MessageService } from 'primeng/api';
import { map, Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'hb-verify-email',
  templateUrl: './verify-email.component.html',
  styleUrls: ['./verify-email.component.scss']
})
export class VerifyEmailComponent implements OnInit {

  constructor(private route: ActivatedRoute, private toastService: MessageService) {}

  userEmail$?: Observable<string>;

  ngOnInit(): void {
    this.userEmail$ = this.route.queryParams.pipe(map(queryParams => queryParams['email']));
  }

  onResend(): void {
    this.toastService.add({
      severity: 'success',
      summary: 'Resend Email',
      detail: `Email has been resent successfully.`
    });
  }
  images = {
    verify: `${environment.imageSrc}/verify-mail.png`,
  }
}
