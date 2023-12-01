import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { environment } from '../../../../environments/environment';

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
  images = {
    fp: `${environment.imageSrc}/forgot-password.png`,
  }
  visible!: boolean;
  showDialog() {
      this.visible = true;
  }
  forgotimg = {
    sucess: `${environment.imageSrc}/sucess-icon.png`,
  }
}
