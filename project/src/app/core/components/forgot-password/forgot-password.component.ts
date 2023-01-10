import { Component } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'hb-forgot-password',
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.scss']
})
export class ForgotPasswordComponent {

  constructor(private router: Router) {}

  email!: string;

  onSubmit(): void {
    this.router.navigateByUrl('/verify-email?email=' + encodeURIComponent(this.email));
  }
}
