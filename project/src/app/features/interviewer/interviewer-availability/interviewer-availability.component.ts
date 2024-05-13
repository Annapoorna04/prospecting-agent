import { Component, OnInit } from '@angular/core';
import { MessageService } from 'primeng/api';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { UserService } from '../../../shared/services/user.service';
import { CompanyService } from '../../company/services/company.service';
import { IGetAvailability, ISetAvailability } from '../models/interviewer.model';

@Component({
  selector: 'hb-interviewer-availability',
  templateUrl: './interviewer-availability.component.html',
  styleUrl: './interviewer-availability.component.scss'
})
export class InterviewerAvailabilityComponent implements OnInit {

  companyUsers: any;
  timeZone = [{
    timeZoneName: 'Eastern Standard Time (EST)  ',
    timeZoneValue: 1
  },
  {
    timeZoneName: 'Central European Time (CET)  ',
    timeZoneValue: 2
  },
  {
    timeZoneName: 'Australian Eastern Standard Time (AEST)  ',
    timeZoneValue: 3
  },
  {
    timeZoneName: 'Indian Standard Time (IST)  ',
    timeZoneValue: 4
  },
  {
    timeZoneName: 'Japan Standard Time (JST)  ',
    timeZoneValue: 5
  }
  ];
  selectedTimeZone: string = '';
  index = 0;
  events: IGetAvailability | {} = {};
  constructor(private loaderService: LoadingSpinnerService,
    private userService: UserService,
    private companyService: CompanyService,
    private toastService: MessageService) { }
  ngOnInit(): void {
    // const getCompanyId = (): number => {
    //   let loginData: any = localStorage.getItem('loginData');
    //   loginData = JSON.parse(loginData);
    //   return loginData?.companyID;
    // }
    // const companyId: number = getCompanyId();
    // this.fetchCompanyUsers(companyId);
    const loginData = this.userService.getLoginData()
    if (typeof loginData === 'object') {
      this.companyService.getAvailability(loginData.userID).subscribe({
        next: (data: any) => {
          this.events = data;
        },
        error: (error) => {
          //console.log(error);
        }
      })
    }
  }
  apiCallMade = false

  setAvailability(ev: ISetAvailability) {
    this.loaderService.showLoading();
    this.companyService.setAvailability(ev).subscribe({
      next: (data: any) => {
        this.ngOnInit();
        this.apiCallMade = true
        this.loaderService.hideLoading();
        this.toastService.add({ severity: 'success', summary: 'Success', detail: data.message });
      },
      error: (error) => {
        this.loaderService.hideLoading();
        this.toastService.add({ severity: 'error', summary: 'Error', detail: error.message });
      }
    });
  }
  // fetchCompanyUsers(companyID: number): Observable<void> {
  //   this.companyService.getCompanyUsersByID(companyID).subscribe({
  //     next: (res) => {
  //       this.companyUsers = res.data;
  //       //console.log('Company Users ', this.companyUsers);
  //     },
  //     error: (err) => {
  //       this.toastService.add({
  //         severity: 'error',
  //         summary: 'Get Company Users',
  //         detail: 'Get CompanyUsers failed...',
  //         life: 3000,
  //       });
  //       //console.log(err);
  //     }
  //   });
  //   return EMPTY;
  // }

}
