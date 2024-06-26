import { Component, ElementRef, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { CandidateService, TJobSeekerInterviewSchedule, TUserDetail } from '../candidate.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';
import { Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';

@Component({
  selector: 'hb-candidate-dashboard',
  templateUrl: './candidate-dashboard.component.html',
  styleUrl: './candidate-dashboard.component.scss'
})
export class CandidateDashboardComponent implements OnInit {
  date: Date[] | undefined;
  interviews: TJobSeekerInterviewSchedule = {
    todayInterview: [],
    upCommingInterview: []
  }
  
  interviewDetail:TUserDetail = {
    jobApplyed:undefined,
    profileViewers: undefined, 
    scheduledInterview: undefined
  };
  initialInterviewDetail = this.interviewDetail;
  selectedDateCalendar: Date = new Date();
  selectedDate: any = new Date()
  userID!: number
  
  constructor(private toastService: MessageService,
    private candidateService: CandidateService,
    private loaderService: LoadingSpinnerService,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object,
    private element: ElementRef) {
  }
  ngOnInit(): void {
//   this.interviews.todayInterview = [
//           {
//               "interviewscheduleID": 471087,
//               "jobRole": "test",
//               "minExp": 3,
//               "maxExp": 5,
//               "status": "InterviewScheduled"
//           },
//           {
//             "interviewscheduleID": 471087,
//             "jobRole": "test",
//             "minExp": 3,
//             "maxExp": 5,
//             "status": "Completed"
//         },
//         {
//           "interviewscheduleID": 471087,
//           "jobRole": "test",
//           "minExp": 3,
//           "maxExp": 5,
//           "status": "Completed"
//       },
//       {
//         "interviewscheduleID": 471087,
//         "jobRole": "test",
//         "minExp": 3,
//         "maxExp": 5,
//         "status": "InterviewScheduled"
//     },{
//       "interviewscheduleID": 471087,
//       "jobRole": "test",
//       "minExp": 3,
//       "maxExp": 5,
//       "status": "Completed"
//   },
//   {
//     "interviewscheduleID": 471087,
//     "jobRole": "test",
//     "minExp": 3,
//     "maxExp": 5,
//     "status": "InterviewScheduled"
// },
// {
//   "interviewscheduleID": 471087,
//   "jobRole": "test",
//   "minExp": 3,
//   "maxExp": 5,
//   "status": "Completed"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "InterviewScheduled"
// },{
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// },
// {
//   "interviewscheduleID": 471087,
//   "jobRole": "test",
//   "minExp": 3,
//   "maxExp": 5,
//   "status": "Completed"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "InterviewScheduled"
// },{
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// },
// {
//   "interviewscheduleID": 471087,
//   "jobRole": "test",
//   "minExp": 3,
//   "maxExp": 5,
//   "status": "InterviewScheduled"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "InterviewScheduled"
// },{
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "InterviewScheduled"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "InterviewScheduled"
// },{
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// },
// {
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "InterviewScheduled"
// },{
// "interviewscheduleID": 471087,
// "jobRole": "test",
// "minExp": 3,
// "maxExp": 5,
// "status": "Completed"
// }
//       ]
//       this.interviews.upCommingInterview = [
//         {
//           interviewscheduleID: 1,
//           jobRole: 'admin',
//           scheduledDate: new Date('2022-12-1'),
//           startTime: '12:20 AM'
//         },
//         {
//           interviewscheduleID: 1,
//           jobRole: 'admin',
//           scheduledDate: new Date('2022-12-1'),
//           startTime: '12:20 AM'
//         },
//         {
//           interviewscheduleID: 1,
//           jobRole: 'admin',
//           scheduledDate: new Date('2022-12-1'),
//           startTime: '12:20 AM'
//         },{
//           interviewscheduleID: 1,
//           jobRole: 'admin',
//           scheduledDate: new Date('2022-12-1'),
//           startTime: '12:20 AM'
//         },
//         {
//           interviewscheduleID: 1,
//           jobRole: 'admin',
//           scheduledDate: new Date('2022-12-1'),
//           startTime: '12:20 AM'
//         },
//         {
//           interviewscheduleID: 1,
//           jobRole: 'admin',
//           scheduledDate: new Date('2022-12-1'),
//           startTime: '12:20 AM'
//         },
//         {
//           interviewscheduleID: 1,
//           jobRole: 'admin',
//           scheduledDate: new Date('2022-12-1'),
//           startTime: '12:20 AM'
//         },{
//           interviewscheduleID: 1,
//           jobRole: 'admin',
//           scheduledDate: new Date('2022-12-1'),
//           startTime: '12:20 AM'
//         }
//       ]
    if (isPlatformBrowser(this.platformId)) {
      let data = localStorage.getItem('loginData');
      if (data) {
        var loginData = JSON.parse(data);
          this.userID = loginData.user.userID
          this.loaderService.showLoading();
          this.candidateService.getCandidateApplicationCount(this.userID).subscribe((res)=>{
            this.interviewDetail = res?.data || this.initialInterviewDetail
            this.loaderService.hideLoading();
          },
        (err)=>{
          this.loaderService.hideLoading();
          let error: any = sessionStorage.getItem('errorMassage')
          this.toastService.add({
            severity: 'error',
            summary: 'Error uploading photo',
            detail: error,
            life: 3000
          });
          return
        })
        this.loaderService.showLoading();
        this.candidateService.getJobSeekerInterviewSchedule(this.userID).subscribe((res)=>{
          this.interviews = res?.data;
          this.loaderService.hideLoading();
        },
      (err)=>{
        this.loaderService.hideLoading();
        let error: any = sessionStorage.getItem('errorMassage')
        this.toastService.add({
          severity: 'error',
          summary: 'Error uploading photo',
          detail: error,
          life: 3000
        });
        return
      })
      }
    }
  }

  onChangeEndDate(e: any) {
    this.selectedDate = e
  }

  navigateToInterviewView(scheduledId: number | undefined) {
    this.router.navigate([`jobseeker/view-interview/${scheduledId}`])
  }
  
}
