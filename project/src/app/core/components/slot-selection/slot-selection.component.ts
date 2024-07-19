import { Component } from '@angular/core';
import { MessageService } from 'primeng/api';
import { ActivatedRoute, Router } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { UserService } from '../../../shared/services/user.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { CommonService } from '../../../shared/services/common.service';

@Component({
  selector: 'hb-slot-selection',
  templateUrl: './slot-selection.component.html',
  styleUrl: './slot-selection.component.scss'
})
export class SlotSelectionComponent {

  // test = {
  //   "success": true, "statusCode": 200, "data": [
  //     { "startTime": "11:30", "endTime": "22:15", "slotType": "DATE", "date": "2024-06-26T11:30:00Z", "availabilityID": 182, "interviewerID": 378 },
  //     { "startTime": "08:30", "endTime": "09:30", "slotType": "DATE", "date": "2024-06-28T11:30:00Z", "availabilityID": 182, "interviewerID": 378 },
  //     { "startTime": "08:30", "endTime": "09:30", "slotType": "DATE", "date": "2024-06-28T11:30:00Z", "availabilityID": 182, "interviewerID": 378 },
  //     { "startTime": "08:30", "endTime": "09:30", "slotType": "DATE", "date": "2024-06-28T11:30:00Z", "availabilityID": 182, "interviewerID": 378 },
  //     { "startTime": "08:30", "endTime": "09:30", "slotType": "DATE", "date": "2024-06-28T11:30:00Z", "availabilityID": 182, "interviewerID": 378 },
  //     { "startTime": "08:30", "endTime": "09:30", "slotType": "DATE", "date": "2024-06-28T11:30:00Z", "availabilityID": 182, "interviewerID": 378 },
  //     { "startTime": "08:30", "endTime": "09:30", "slotType": "DATE", "date": "2024-06-28T11:30:00Z", "availabilityID": 182, "interviewerID": 378 },
  //     { "startTime": "08:30", "endTime": "09:30", "slotType": "DATE", "date": "2024-06-28T11:30:00Z", "availabilityID": 182, "interviewerID": 378 },
  //     { "startTime": "08:30", "endTime": "09:30", "slotType": "DATE", "date": "2024-06-28T11:30:00Z", "availabilityID": 182, "interviewerID": 378 },
  //     { "startTime": "08:30", "endTime": "09:30", "slotType": "DATE", "date": "2024-06-28T11:30:00Z", "availabilityID": 182, "interviewerID": 378 },
  //     { "startTime": "08:30", "endTime": "09:30", "slotType": "DATE", "date": "2024-06-28T11:30:00Z", "availabilityID": 182, "interviewerID": 378 },
  //     { "startTime": "09:30", "endTime": "10:30", "slotType": "DATE", "date": "2024-06-28T11:30:00Z", "availabilityID": 182, "interviewerID": 378 },
  //     { "startTime": "07:30", "endTime": "08:30", "slotType": "WEEKLY", "date": "2024-06-28T00:00:00Z", "availabilityID": 0, "interviewerID": 378 },
  //     { "startTime": "08:30", "endTime": "09:30", "slotType": "WEEKLY", "date": "2024-06-28T00:00:00Z", "availabilityID": 0, "interviewerID": 378 },
  //     { "startTime": "07:30", "endTime": "08:30", "slotType": "WEEKLY", "date": "2024-06-27T00:00:00Z", "availabilityID": 0, "interviewerID": 378 },
  //     { "startTime": "08:30", "endTime": "09:30", "slotType": "WEEKLY", "date": "2024-06-27T00:00:00Z", "availabilityID": 0, "interviewerID": 378 },
  //     { "startTime": "07:30", "endTime": "08:30", "slotType": "WEEKLY", "date": "2024-06-29T00:00:00Z", "availabilityID": 0, "interviewerID": 378 },
  //     { "startTime": "08:30", "endTime": "09:30", "slotType": "WEEKLY", "date": "2024-06-29T00:00:00Z", "availabilityID": 0, "interviewerID": 378 },
  //     { "startTime": "07:30", "endTime": "08:30", "slotType": "WEEKLY", "date": "2024-06-30T00:00:00Z", "availabilityID": 0, "interviewerID": 378 },
  //     { "startTime": "05:30", "endTime": "11:30", "slotType": "WEEKLY", "date": "2024-06-30T00:00:00Z", "availabilityID": 0, "interviewerID": 378 }],
  //   "message": "Candidate Get Slots response data"
  // }

  images = {
    logo: `${environment.imageSrc}/logo.png`,
    white_logo: `${environment.imageSrc}/logo-white.png`,
  }

  token: string = '';
  submitPayload: {
    emailSlot: any[],
    token: string
  } = { emailSlot: [], token: '' };
  activeTimes: { slot: any, time: any }[] = [];
  isRescheduled: boolean = false;
  paramsBody: any = {};

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private userService: UserService,
    private toastService: MessageService,
    private commonService: CommonService,
    private activatedRoute: ActivatedRoute,
    private spinnerService: LoadingSpinnerService,
  ) {

  }
  groupedByDate: { [key: string]: any[] } = {}
  ngOnInit() {
    this.isRescheduled = this.activatedRoute.snapshot.url[0].path === 'reschedule-slot-selection' ? true : false
    this.spinnerService.showLoading();
    this.token = this.route.snapshot.queryParams['token'];
    this.submitPayload.token = this.token;
    if (this.token) {
      if (this.isRescheduled) {

        this.activatedRoute.queryParams.subscribe((params: any) => {
          this.paramsBody.userID = Number(params['id2']);
          this.paramsBody.jobPostID = Number(params['jobPostID']);
          this.paramsBody.candidateUserID = Number(params['id1']);
          this.paramsBody.interviewerUserID = Number(params['id2']);
          this.paramsBody.interviewScheduleID = Number(params['interviewScheduleID']);
          this.paramsBody.name = params['name'];
        });

        let data = {
         jobPostID: this.paramsBody.jobPostID,
         candidateUserID: this.paramsBody.candidateUserID,
         interviewerUserID: this.paramsBody.interviewerUserID
        }
        this.commonService.getpreferredslotsforreschedule(data, this.token).subscribe({
          next: (data: any) => {
            if (data.success) {
              this.spinnerService.hideLoading();
              this.groupedByDate = data.data.reduce((acc: { [x: string]: any[]; }, item: { date: string | number; }) => {
                if (!acc[item.date]) {
                  acc[item.date] = [];
                }
                acc[item.date].push(item);
                return acc;
              }, {} as any);
              console.log(this.groupedByDate)
            }
          }, error: (err: Error) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: this.userService.getErrorMassage()
            });
          }
        })
      } else {
        this.commonService.candidategetslots(this.token).subscribe({
          next: (data: any) => {
            if (data.success) {
              this.spinnerService.hideLoading();
              this.groupedByDate = data.data.reduce((acc: { [x: string]: any[]; }, item: { date: string | number; }) => {
                if (!acc[item.date]) {
                  acc[item.date] = [];
                }
                acc[item.date].push(item);
                return acc;
              }, {} as any);
            }
          }, error: (err: Error) => {
            this.spinnerService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: this.userService.getErrorMassage()
            });
          }
        })

      }
    } else {
      this.onHomeRoute();
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Token Not Found!'
      });
    }
    // this.groupedByDate = this.test.data.reduce((acc: { [x: string]: any[]; }, item: { date: string | number; }) => {
    //   if (!acc[item.date]) {
    //     acc[item.date] = [];
    //   }
    //   acc[item.date].push(item);
    //   return acc;
    // }, {} as any);
  }

  onHomeRoute() {
    this.userService.clearLoginUser();
  }

  onSlotClick(slot: any, time: any) {
    const index = this.activeTimes.findIndex(active => active.slot === slot && active.time === time);
    if (index === -1) {
      this.activeTimes.push({ slot, time });
      this.submitPayload.emailSlot.push(time);
    } else {
      this.activeTimes.splice(index, 1);
      this.submitPayload.emailSlot.splice(index, 1);
    }

  }

  submit() {
    console.log(this.submitPayload);



    this.spinnerService.showLoading();
    if (this.isRescheduled) {
      let payload = {
        selectedSlotEmail: this.submitPayload.emailSlot,
        userID: this.paramsBody.userID,
        jobPostID: this.paramsBody.jobPostID,
        level: 0,
        InterviewScheduleID: this.paramsBody.interviewScheduleID,
      }
      this.commonService.submitpreferredslotsforreschedule(payload).subscribe({
        next: (res: any) => {
          if (res.success) {
            this.spinnerService.hideLoading();
            this.onHomeRoute();
            this.toastService.add({
              severity: 'success',
              summary: 'Success',
              detail: 'Time slot updated successfully!'
            });
          }
        }, error: (err: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: this.userService.getErrorMassage()
          });
        }
      })
    } else {
      this.commonService.candidatesubmitslots(this.submitPayload).subscribe({
        next: (res: any) => {
          if (res.success) {
            this.spinnerService.hideLoading();
            this.onHomeRoute();
            this.toastService.add({
              severity: 'success',
              summary: 'Success',
              detail: 'Time slot updated successfully!'
            });
          }
        }, error: (err: any) => {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: this.userService.getErrorMassage()
          });
        }
      })
    }
  }

  isActive(slot: any, time: any): boolean {
    return this.activeTimes.some(active => active.slot === slot && active.time === time);
  }

  isGroupedByDateEmpty(): boolean {
    return Object.keys(this.groupedByDate).length === 0;
  }

  login(){
    this.onHomeRoute();
  }

}
