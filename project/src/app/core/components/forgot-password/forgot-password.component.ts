import { Component } from '@angular/core';

@Component({
  selector: 'hb-forgot-password',
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.scss']
})
export class ForgotPasswordComponent {
  public email!: string;
}
