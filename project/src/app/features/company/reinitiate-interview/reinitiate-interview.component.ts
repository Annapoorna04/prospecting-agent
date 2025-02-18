import { Component } from '@angular/core';
import { CompanyService } from '../services/company.service';
import { MessageService } from 'primeng/api';
import { UserService } from '../../../shared/services/user.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

@Component({
  selector: 'hb-reinitiate-interview',
  templateUrl: './reinitiate-interview.component.html',
  styleUrl: './reinitiate-interview.component.scss'
})
export class ReinitiateInterviewComponent {
  interviewForm!: FormGroup;
  jobPostCode: string = '';
  startTime: string = ''; // Use ISO format for DateTime
  round: number = 0;
  candidateEmail: string = '';
  interviewerEmail: string = '';
  duration: number = 0; // Duration in minutes
  // formData = {
  //   jobPostCode: '',
  //   startTime: new Date(),
  //   round: 0,
  //   candidateEmail: '',
  //   interviewerEmail: '',
  //   duration: 0
  // };
  constructor
  (private companyService: CompanyService,
    private toastService: MessageService,
    private userService: UserService,
    private loadingService: LoadingSpinnerService,
    private fb: FormBuilder
  ) 
  {}
  ngOnInit(): void {
    this.interviewForm = this.fb.group({
      jobPostCode: ['', Validators.required],
      startTime: ['', Validators.required],
      round: [1, [Validators.required, Validators.min(1)]],
      candidateEmail: ['', [Validators.required, Validators.email]],
      interviewerEmail: ['', [Validators.required, Validators.email]],
      duration: [0, [Validators.required, Validators.min(1)]]
    });
  }
  onReinitiateInterview() {
    const formData = this.interviewForm.value;
    let startTime: string | null = null;
    if (formData.startTime) {
      const parsedDate = new Date(formData.startTime);
      if (!isNaN(parsedDate.getTime())) {
        startTime = parsedDate.toISOString(); 
      } else {
        console.error('Invalid start time');
        return; 
      }
    }
    const payload = {
      ...formData,
      startTime,
    };
    this.loadingService.showLoading(); 
    this.companyService.updateInterviewDetails(payload).subscribe({
      next: (response) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'success',
          summary: 'Update Interview Details',
          detail: response?.message || 'Interview details updated successfully!',
          life: 3000
        });
        this.interviewForm.reset();
      },
      error: (error) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Update Interview Details',
          detail: error?.message || 'Failed to update interview details.',
          life: 3000
        });
        this.interviewForm.reset();
        this.loadingService.hideLoading();
      },
    });
  }}


