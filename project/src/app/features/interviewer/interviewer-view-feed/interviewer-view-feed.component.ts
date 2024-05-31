import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { InterviewerService } from '../interviewer.service';
import { UserService } from '../../../shared/services/user.service';
import { ActivatedRoute } from '@angular/router';
import { MessageService } from 'primeng/api';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';

@Component({
  selector: 'hb-interviewer-view-feed',
  templateUrl: './interviewer-view-feed.component.html',
  styleUrl: './interviewer-view-feed.component.scss'
})
export class InterviewerViewFeedComponent implements OnInit {
  feedbackDetails: any = {
    communication: 2,
    attitude: 3,
    presentation: 3
  };
  loginData: any;
  interviewId: number | null = null;
  localStorageInterviewData:any = [];

  constructor(
    private interviewerService: InterviewerService,
    private userService: UserService,
    private route: ActivatedRoute,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) { }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      let localInterviewData = localStorage.getItem('interviewFeedDefaultValue');
      if(localInterviewData)
      {this.localStorageInterviewData = JSON.parse(localInterviewData);}
    }  
    
    this.route.paramMap.subscribe((e: any) => {
      console.log(e)
      if (e.params) {
        this.interviewId = e.params.id
      }
    })
    this.loginData = this.userService.getLoginData();

    if (this.interviewId) {
      this.loadingService.showLoading();
      this.interviewerService.getinterviewerfeedback(this.interviewId, this.loginData?.user?.userID).subscribe({
        next: (res:any) => {
          this.feedbackDetails = res?.data;
          console.log({ data: this.feedbackDetails})
          this.loadingService.hideLoading();
        },
        error: (err) => {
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
  onBack() {
    window.history.back();
  }


}
