import { Component } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { RegisterValidators } from '../../validators/register-validators';

@Component({
  selector: 'hb-test',
  templateUrl: './test.component.html',
  styleUrls: ['./test.component.scss']
})
export class TestComponent {
  showPassword: boolean = true;
  testForm = new FormGroup({
    name: new FormControl('', [ Validators.required ]),
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required, Validators.pattern(/^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[a-zA-Z]).{8,}$/gm)]),
    confirmPassword: new FormControl('', [Validators.required])
  }, [RegisterValidators.match('password', 'confirmPassword')]);

  onEmailChange(event: any) {
    console.log('Test');
    console.log(event);
  }

  onEmailBlur(event: any) {
    console.log('Email blur:', event);
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }
}
