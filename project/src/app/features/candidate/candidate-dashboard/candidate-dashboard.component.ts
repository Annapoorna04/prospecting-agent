import { Component, ElementRef, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { CandidateService, TUserDetail } from '../candidate.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { JobSearcher, SearchJobResponse } from '../candidate';
import { ICity, ICountry } from '../../../shared/models/master-data.model';
import { MessageService } from 'primeng/api';
import { Router } from '@angular/router';
import { ISetAvailability } from '../../company/models/company.model';
import { isPlatformBrowser } from '@angular/common';

@Component({
  selector: 'hb-candidate-dashboard',
  templateUrl: './candidate-dashboard.component.html',
  styleUrl: './candidate-dashboard.component.scss'
})
export class CandidateDashboardComponent implements OnInit {
  date: Date[] | undefined;
  upcomingInterview: any = [
    {
      name: 'Ui developer',
      date: '12-09-2022',
      time: '12:20 PM'
    },
    {
      name: 'UX designer',
      date: '12-09-2022',
      time: '12:20 PM'
    },
    {
      name: 'Graphic Designer',
      date: '12-09-2022',
      time: '12:20 PM'
    },
    {
      name: 'Ui developer',
      date: '12-09-2022',
      time: '12:20 PM'
    }
  ]
  interviewDetail:TUserDetail = {
    jobApplyed:undefined,
    profileViewers: undefined, 
    scheduledInterview: undefined
  };
  initialInterviewDetail = this.interviewDetail;
  interviewList: any[] =[
    {
      role: 'UI Developer',
      experience: '4-6 years',
      status: 'Scheduled'
    },
    {
      role: 'UX Designer',
      experience: '5-7 years',
      status: 'Completed'
    },
    {
      role: 'Graphic Designer',
      experience: '4-6 years',
      status: 'Completed'
    },
    {
      role: 'UI Developer',
      experience: '4-6 years',
      status: 'Scheduled'
    },
    {
      role: 'UI Developer',
      experience: '4-6 years',
      status: 'Scheduled'
    }
  ]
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
      }
    }
  }

  onChangeEndDate(e: any) {
    this.selectedDate = e
  }
  
}
