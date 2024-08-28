import { Component, Inject, PLATFORM_ID } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CandidateService } from '../candidate.service';
import { UserService } from '../../../shared/services/user.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { CandidateFeedback } from '../candidate';
import { MessageService } from 'primeng/api';
import { isPlatformBrowser } from '@angular/common';

@Component({
  selector: 'hb-view-candidate-feedback',
  templateUrl: './view-candidate-feedback.component.html',
  styleUrl: './view-candidate-feedback.component.scss'
})
export class ViewCandidateFeedbackComponent {

  interviewId: number | null = null;
  loginData: any;
  feedbackData!: CandidateFeedback;
  interviewData: any;

  constructor(
    private route: ActivatedRoute,
    private userService: UserService,
    private toastService: MessageService, 
    private candidateService: CandidateService,
    private loadingService: LoadingSpinnerService,
    @Inject(PLATFORM_ID) private platformId: Object
  ){

  }

  ngOnInit() {
    this.loadingService.showLoading();
    this.loginData = this.userService.getLoginData();
    this.route.paramMap.subscribe((e: any) => {
      console.log(e)
      if (e.params) {
        this.interviewId = e.params.id
      }
    })

    let interviewData = localStorage.getItem('interviewData')
    this.interviewData = interviewData ? JSON.parse(interviewData) : null

    if(this.interviewId){
      this.candidateService.getcandidatefeedbackbyid(this.interviewId, this.loginData.user.userID).subscribe({
        next: (res: any) => {
          if(res.success && res.data){
            this.loadingService.hideLoading();
            this.feedbackData = res.data
          }
        },
        error: (err: any) => {
          this.loadingService.hideLoading();
          this.toastService.add({
            summary: 'Error - View Interview',
            severity: 'error',
            detail: this.userService.getErrorMassage()
          });
        }
      })
    } else {
      this.loadingService.hideLoading();
      this.toastService.add({
        summary: 'Error - View Interview',
        severity: 'error',
        detail: 'Interview ID not found!'
      });
    }
  }

  onBack(){
    window.history.back();
  }

  ngOnDestroy(){
    if(isPlatformBrowser(this.platformId)){
      localStorage.removeItem('interviewData');
    }
  }

}
