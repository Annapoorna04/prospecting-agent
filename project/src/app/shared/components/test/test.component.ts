import { Component } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';

@Component({
  selector: 'hb-test',
  templateUrl: './test.component.html',
  styleUrls: ['./test.component.scss']
})
export class TestComponent {
  testForm = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email])
  });

  onEmailChange(event: any) {
    console.log('Test');
    console.log(event);
  }

  onEmailBlur(event: any) {
    console.log('Email blur:', event);
  }
}
