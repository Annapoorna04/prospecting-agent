import { Component, OnInit, Input } from '@angular/core';
import { Validators, FormGroup, FormBuilder } from '@angular/forms';
import { MessageService } from 'primeng/api';


@Component({
  selector: 'hb-contact-us',
  templateUrl: './contact-us.component.html',
  styleUrls: ['./contact-us.component.scss']
})
export class ContactUsComponent implements OnInit {

  constructor(private formBuilder: FormBuilder,
    private toastService: MessageService) { }

  contactForm: FormGroup = new FormGroup({});
  @Input() isChild = false;
  
  ngOnInit(): void {
    this.contactForm = this.formBuilder.group({
      firstName: ['', [Validators.required]],
      lastName: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      message: ['', [Validators.required]]
    });
  }

  onSubmit(event: any) {
    if (this.contactForm.valid) {
      const firstName = this.contactForm.get('firstName')?.value;
      this.toastService.add({
        severity: 'success',
        summary: 'Contact form submitted',
        detail: `Thanks for contacting us ${firstName}. Our team will respond to you shortly.`
      });
      this.contactForm.reset();
    }
  }
}
