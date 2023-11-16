import { Component, OnInit, Input } from '@angular/core';
import { Validators, FormGroup, FormBuilder } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { CommonService } from 'src/app/shared/services/common.service';
import { LoadingSpinnerService } from 'src/app/shared/services/loading-spinner.service';


@Component({
  selector: 'hb-contact-us',
  templateUrl: './contact-us.component.html',
  styleUrls: ['./contact-us.component.scss']
})
export class ContactUsComponent implements OnInit {

  constructor(private formBuilder: FormBuilder,
    private toastService: MessageService,
    private commonService: CommonService,
    private loadingService: LoadingSpinnerService) { }

  contactForm: FormGroup = new FormGroup({});
  @Input() isChild = false;
  
  ngOnInit(): void {
    this.contactForm = this.formBuilder.group({
      firstName: ['', [Validators.required]],
      lastName: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      enquiryMessage: ['', [Validators.required]]
    });
  }

  onSubmit() {
    if (this.contactForm.valid) {
      this.commonService.sendContactUs(this.contactForm.value).subscribe({next: (response) => {
        if (response?.statusCode === 200) {
          const firstName = this.contactForm.get('firstName')?.value;
          this.toastService.add({
            severity: 'success',
            summary: 'Contact form submitted',
            detail: `Thanks for contacting us ${firstName}. Our team will respond to you shortly.`
          });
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
          detail: 'Contact Us failed.'
        });
        this.loadingService.hideLoading();
      }
    })
      this.contactForm.reset();
    }
  }
}
