import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { CandidateService } from '../candidate.service';
import { UserService } from '../../../shared/services/user.service';
import { ActivatedRoute, Router } from '@angular/router';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';

@Component({
  selector: 'hb-candidate-feedback',
  templateUrl: './candidate-feedback.component.html',
  styleUrl: './candidate-feedback.component.scss'
})
export class CandidateFeedbackComponent {

  feedForm: FormGroup = new FormGroup({});
  jobseekerName: string = 'N/A';
  evaluatorName: string = 'N/A';
  date = new Date();
  loginData: any;
  interviewData: any | null;
  interviewId: number = 0

  rating = [{
    value : 1,
    label : '1'
  },{
    value : 2,
    label : '2'
  },{
    value : 3,
    label : '3'
  },{
    value : 4,
    label : '4'
  },{
    value : 5,
    label : '5'
  }]
  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private userService: UserService,
    private formBuilder: FormBuilder,
    private toastService: MessageService,
    private candidateSerivce: CandidateService,
    private loadingService: LoadingSpinnerService,
  ){
    this.loginData = this.userService.getLoginData();
    this.jobseekerName = this.loginData?.user?.firstName + ' ' + this.loginData?.user?.lastname;
    let interviewData = localStorage.getItem('interviewData')
    this.interviewData = interviewData ? JSON.parse(interviewData) : null 
    this.evaluatorName = this.interviewData?.interviewer

    this.route.paramMap.subscribe((e: any) => {
      console.log(e)
      if (e.params) {
        this.interviewId = e.params.id
      }
    })
  }

  ngOnInit(){
    this.feedForm = this.formBuilder.group({
      question: [null, Validators.required],
      feedback: [null, Validators.required],
      rating: [null, Validators.required],
      interviewScheduleID: [this.interviewId],
      token: ['']
    })
  }

  onBack(){
    window.history.back();
  }

  addFeedback(){
    if(!this.feedForm.valid){
      this.toastService.add({ severity: 'error', summary: 'Error', detail: 'Please enter all data.' });
      return
    }
    console.log('addFeedback', this.feedForm.value);
    this.loadingService.showLoading();
    this.candidateSerivce.candidatefeedback(this.feedForm.getRawValue()).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.loadingService.hideLoading();
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Interviewer feedback recorded successfully.'
          });
          this.onBack();
        } else {
          this.loadingService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error - Interview Feedback',
            detail: 'Interviewer feedback failed.'
          });
        }
      }, error: (err: any) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error - Interview Feedback',
          detail: this.userService.getErrorMassage()
        })
      }
    })
  }

  ngOnDestroy(){
    localStorage.removeItem('interviewData')
  }
}
