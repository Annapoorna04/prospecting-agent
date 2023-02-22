import { HttpClient } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { environment } from 'src/environments/environment';
import { RegisterValidators } from '../../validators/register-validators';

@Component({
  selector: 'hb-test',
  templateUrl: './test.component.html',
  styleUrls: ['./test.component.scss']
})
export class TestComponent {

  constructor(private http: HttpClient) {}

  today = new Date();
  showPassword: boolean = true;
  testForm = new FormGroup({
    name: new FormControl('', [ Validators.required ]),
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required, Validators.pattern(/^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[a-zA-Z]).{8,}$/gm)]),
    confirmPassword: new FormControl('', [Validators.required]),
    gender: new FormControl(''),
    course: new FormControl(''),
    courses: new FormControl(['php', 'javascript']),
    testcourses: new FormControl(['angular', 'vue']),
    message: new FormControl('', [ Validators.required ]),
    city: new FormControl(''),
    groupedCity: new FormControl(''),
    date: new FormControl('', [ Validators.required ]),
    autocomplete: new FormControl('', [Validators.required])
  }, [RegisterValidators.match('password', 'confirmPassword')]);

  courses = [
    { label: 'PHP', value: 'php', active: true },
    { label: 'Python', value: 'python', active: false },
    { label: 'Java', value: 'java', active: false },
    { label: 'JavaScript', value: 'javascript', active: true }
  ]

  cities = [
    { name: 'Pune', code: 'pn' },
    { name: 'Mumbai', code: 'mm' },
    { name: 'Banglore', code: 'bg' },
    { name: 'Nashik', code: 'nh' }
  ];

  groupedCities = [
    {
      label: 'Germany', value: 'de',
      items: [
        {label: 'Berlin', value: 'Berlin', code: 'BR'},
        {label: 'Frankfurt', value: 'Frankfurt', code: 'FR'},
        {label: 'Hamburg', value: 'Hamburg', code: 'HM'},
        {label: 'Munich', value: 'Munich', code: 'MU'}
      ]
    },
    {
      label: 'USA', value: 'us',
      items: [
        {label: 'Chicago', value: 'Chicago'},
        {label: 'Los Angeles', value: 'Los Angeles'},
        {label: 'New York', value: 'New York'},
        {label: 'San Francisco', value: 'San Francisco'}
      ]
    },
    {
      label: 'Japan', value: 'jp',
      items: [
        {label: 'Kyoto', value: 'Kyoto'},
        {label: 'Osaka', value: 'Osaka'},
        {label: 'Tokyo', value: 'Tokyo'},
        {label: 'Yokohama', value: 'Yokohama'}
      ]
    }
  ];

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

  handleSubmit() {
    console.log('Form Data: ', this.testForm.value);
  }

  handleDropdownChange(event: any) {
    console.log('Handle event:', event);
  }

  handleCalendarChange(event: any) {
    console.log('Handle calendar event:', event);
  }

  handleAutoCompleteChange(event: any) {
    console.log(event);
  }

  handleFileUpload(event: any) {
    console.log('Test File Upload Event:', event);
    if ( !event.errors ) {
      this.uploadTest(event.files);
    }
  }

  handleFileSelect(event: any) {
    console.log('Test File Select Event:', event);
  }

  uploadTest(files: any) {
    let url = `${environment.aggBaseUrl}/Company/uploadcompanylogo`;
    const formData = new FormData();
    formData.append('file', files[0]);
    this.http.put(url, formData,).subscribe(response => {
      console.log('File upload to backend response:', response);
    });
  }

  handleSkillEvents(event: any, type: string) {
    switch(type) {
      case 'onAdd':
        console.log('onAdd Event:', event);
        break;
      case 'onRemove':
        console.log('onRemove Event:', event);
        break;
      case 'onChipClick':
        console.log('onChipClick Event:', event);
        break;
      case 'onFocus':
        console.log('onFocus Event:', event);
        break;
      case 'onBlur':
        console.log('onBlur Event:', event);
        break;
    }
  }

  handleSkillsClearEvent() {
    console.log('On Skills Clear!');
  }
}
