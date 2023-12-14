import { Component, OnInit, Input } from '@angular/core';
import { Validators, FormGroup, FormBuilder, FormControl } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { CommonService } from '../../../shared/services/common.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { UserService } from '../../../shared/services/user.service';
import { validateEmailWithTwoDotsMax } from '../../../shared/validators/email-validators';


@Component({
  selector: 'hb-contact-us',
  templateUrl: './contact-us.component.html',
  styleUrls: ['./contact-us.component.scss']
})
export class ContactUsComponent implements OnInit {

  constructor(private formBuilder: FormBuilder,
    private toastService: MessageService,
    private commonService: CommonService,
    private loadingService: LoadingSpinnerService,
    private userService: UserService) { }

  contactForm: FormGroup = new FormGroup({});
  @Input() isChild = false;
  
  ngOnInit(): void {
    this.contactForm = this.formBuilder.group({
      firstName: new FormControl('', [Validators.required, Validators.pattern(/^[a-zA-Z]+$/), Validators.minLength(3), Validators.maxLength(50)]),
      lastName: new FormControl('', [Validators.required, Validators.pattern(/^[a-zA-Z]+$/), Validators.minLength(3),  Validators.maxLength(50)]),
      email: new FormControl('', [Validators.required, Validators.email, Validators.pattern('[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}'),validateEmailWithTwoDotsMax]),
      enquiryMessage: new FormControl('', [Validators.required,Validators.maxLength(2000)])
    });
  }

  onSubmit() {
    if (this.contactForm.valid) {
      this.loadingService.showLoading();
      this.commonService.sendContactUs(this.contactForm.value).subscribe({next: (response) => {
        if (response?.statusCode === 200) {
          const firstName = response?.data?.firstName;
          this.toastService.add({
            severity: 'success',
            summary: 'Contact form submitted',
            detail: `Thanks for contacting us ${firstName}. Our team will respond to you shortly.`
          });
          this.contactForm.reset();
          this.loadingService.hideLoading();
        } else {
          this.toastService.add({
            severity: 'error',
            summary: 'Contact form submitted Error',
            detail: `Contact Us failed. ${response?.message}`
          });
          this.loadingService.hideLoading();
        }
      },
      error: (error:Error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Contact form submitted Error',
          detail: `${this.userService.getErrorMassage()}`
        });
        this.loadingService.hideLoading();
      }
    })
    }
    else{
      this.validateAllFormFields(this.contactForm);
    }
  }

  validateAllFormFields(contactForm:FormGroup){
    Object.keys(contactForm.controls).forEach(field => {
      const control = contactForm.get(field);
      if (control instanceof FormControl) {
         control.markAsTouched({ onlySelf: true });
      } else if (control instanceof FormGroup) {
         this.validateAllFormFields(control);
       }
    });
  }
  
}
