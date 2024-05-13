import { Component, OnInit } from '@angular/core';
import { UserService } from '../../../shared/services/user.service';
import { MessageService } from 'primeng/api';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { IGetAvailability, ISetAvailability } from '../../company/models/company.model';
import { CandidateService } from '../candidate.service';

@Component({
  selector: 'hb-candidate-set-availability',
  templateUrl: './candidate-set-availability.component.html',
  styleUrl: './candidate-set-availability.component.scss'
})
export class CandidateSetAvailabilityComponent implements OnInit {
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
    private candidateService: CandidateService,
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
      //console.log('change here', loginData)
      this.candidateService.getCandidateAvailability().subscribe({
        next: (data: any) => {
          this.events = data.data;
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

    this.candidateService.setAvailability(ev).subscribe({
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
