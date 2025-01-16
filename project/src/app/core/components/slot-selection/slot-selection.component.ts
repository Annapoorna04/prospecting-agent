import { Component, Inject, PLATFORM_ID } from '@angular/core';
import { MessageService } from 'primeng/api';
import { ActivatedRoute, Router } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { UserService } from '../../../shared/services/user.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { CommonService } from '../../../shared/services/common.service';
import { isPlatformBrowser } from '@angular/common';

@Component({
  selector: 'hb-slot-selection',
  templateUrl: './slot-selection.component.html',
  styleUrl: './slot-selection.component.scss'
})
export class SlotSelectionComponent {

  // test = {
  //   "success": true,
  //   "statusCode": 200,
  //   "data": [
  //     {
  //       "startTime": "04:00:00",
  //       "endTime": "05:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-24T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "05:00:00",
  //       "endTime": "06:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-24T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "06:00:00",
  //       "endTime": "07:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-24T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "07:00:00",
  //       "endTime": "08:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-24T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "08:00:00",
  //       "endTime": "09:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-24T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "09:00:00",
  //       "endTime": "10:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-24T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "10:00:00",
  //       "endTime": "11:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-24T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "11:00:00",
  //       "endTime": "12:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-24T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "12:00:00",
  //       "endTime": "13:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-24T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "04:00:00",
  //       "endTime": "05:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-25T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "05:00:00",
  //       "endTime": "06:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-25T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "06:00:00",
  //       "endTime": "07:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-25T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "07:00:00",
  //       "endTime": "08:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-25T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "08:00:00",
  //       "endTime": "09:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-25T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "09:00:00",
  //       "endTime": "10:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-25T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "10:00:00",
  //       "endTime": "11:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-25T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "11:00:00",
  //       "endTime": "12:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-25T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "12:00:00",
  //       "endTime": "13:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-25T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "04:00:00",
  //       "endTime": "05:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-26T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "05:00:00",
  //       "endTime": "06:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-26T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "06:00:00",
  //       "endTime": "07:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-26T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "07:00:00",
  //       "endTime": "08:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-26T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "08:00:00",
  //       "endTime": "09:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-26T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "09:00:00",
  //       "endTime": "10:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-26T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "10:00:00",
  //       "endTime": "11:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-26T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "11:00:00",
  //       "endTime": "12:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-26T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "12:00:00",
  //       "endTime": "13:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-26T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "04:00:00",
  //       "endTime": "05:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-29T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "05:00:00",
  //       "endTime": "06:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-29T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "06:00:00",
  //       "endTime": "07:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-29T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "07:00:00",
  //       "endTime": "08:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-29T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "08:00:00",
  //       "endTime": "09:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-29T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "09:00:00",
  //       "endTime": "10:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-29T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "10:00:00",
  //       "endTime": "11:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-29T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "11:00:00",
  //       "endTime": "12:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-29T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     },
  //     {
  //       "startTime": "12:00:00",
  //       "endTime": "13:00:00",
  //       "slotType": "WEEKLY",
  //       "date": "2024-07-29T00:00:00Z",
  //       "availabilityID": 0,
  //       "interviewerID": 501
  //     }
  //   ],
  //   "message": "Candidate Get Slots response data"
  // }

  originalData: any
  clonedOriginalData: any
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
  isBrowser: boolean = false;
  soNoData: boolean = false;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private userService: UserService,
    private toastService: MessageService,
    private commonService: CommonService,
    private activatedRoute: ActivatedRoute,
    private spinnerService: LoadingSpinnerService,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) {

  }
  groupedByDate: { [key: string]: any[] } = {}
  ngOnInit() {

    this.isBrowser = isPlatformBrowser(this.platformId)
    this.isRescheduled = this.activatedRoute.snapshot.url[0].path === 'reschedule-slot-selection'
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

        this.commonService.getpreferredslotsforreschedule(this.token).subscribe({
          next: (data: any) => {
            if (data.success) {
              this.spinnerService.hideLoading();

              this.soNoData = true;
              this.originalData = data.data
              this.originalData.forEach((e: any) => {
                e['id'] = this.commonService.getRand()
              })
              this.clonedOriginalData = JSON.parse(JSON.stringify(this.originalData))

              let utcConvertedSlot: any = []

              this.clonedOriginalData.forEach((e: any) => {
                let fo = { ...e }
                utcConvertedSlot.push(...this.commonService.convertToUTC(fo))
              })

              this.clonedOriginalData = utcConvertedSlot.map((e: any) => {
                let fo = { ...e }
                fo.date = this.convertToDateISOString(fo.date)
                return fo
              })
              console.log(this.clonedOriginalData);

              this.groupedByDate = this.clonedOriginalData.reduce((acc: { [x: string]: any[]; }, item: { date: string | number; }) => {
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
            if(this.isBrowser){
              this.toastService.add({
                severity: 'error',
                summary: 'Error',
                detail: this.userService.getErrorMassage()
              });
            }
          }
        })
      } else {
        this.commonService.candidategetslots(this.token).subscribe({
          next: (data: any) => {
            if (data.success) {
              this.spinnerService.hideLoading();
              this.soNoData = true;
              this.originalData = data.data
              this.originalData.forEach((e: any) => {
                e['id'] = this.commonService.getRand()
              })
              this.clonedOriginalData = JSON.parse(JSON.stringify(this.originalData))

              let utcConvertedSlot: any = []

              this.clonedOriginalData.forEach((e: any) => {
                let fo = { ...e }
                utcConvertedSlot.push(...this.commonService.convertToUTC(fo))
              })

              this.clonedOriginalData = utcConvertedSlot.map((e: any) => {
                let fo = { ...e }
                fo.date = this.convertToDateISOString(fo.date)
                return fo
              })
              this.groupedByDate = this.clonedOriginalData.reduce((acc: { [x: string]: any[]; }, item: { date: string | number; }) => {
                if (!acc[item.date]) {
                  acc[item.date] = [];
                }
                acc[item.date].push(item);
                return acc;
              }, {} as any);
            }
          }, error: (err: Error) => {
            this.spinnerService.hideLoading();
            if(this.isBrowser){
              this.toastService.add({
                severity: 'error',
                summary: 'Error',
                detail: this.userService.getErrorMassage()
              });
            }
          }
        })

      }
    } else {
      this.onHomeRoute();
      if(this.isBrowser){
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Token Not Found!'
        });
      }
    }
  }

  onHomeRoute() {
    this.userService.clearLoginUser();
  }

  onSlotClick(slot: any, time: any) {
    console.log(slot);
    console.log(time);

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
    let finalPayload: any = []

    JSON.parse(JSON.stringify(this.submitPayload))?.emailSlot?.forEach((e: any) => {
      let ind = this.originalData.findIndex((innere: any) => innere.id == e.id)
      if (ind != -1) {
        let innerInd = finalPayload.findIndex((insidee: any) => insidee.id == e.id)
        if (innerInd == -1) {
          finalPayload.push(this.originalData[ind])
        }
      }
    })
    this.submitPayload.emailSlot = finalPayload


    this.spinnerService.showLoading();
    if (this.isRescheduled) {
      this.commonService.submitpreferredslotsforreschedule(this.submitPayload).subscribe({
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
          if(this.isBrowser){
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: this.userService.getErrorMassage()
            });
          }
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
          if(this.isBrowser){
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: this.userService.getErrorMassage()
            });
          }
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

  login() {
    this.onHomeRoute();
  }

  convertToDateISOString(dateString: any): string {
    if (typeof dateString == 'object') {
      const dateObj = new Date(dateString);
      let utcDate = new Date(Date.UTC(
        dateObj.getUTCFullYear(),
        dateObj.getUTCMonth(),
        dateObj.getUTCDate(),
        0, // Set hours to 0 (midnight UTC)
        0, // Set minutes to 0
        0, // Set seconds to 0
        0  // Set milliseconds to 0
      ));

      // Format as ISO string
      return utcDate.toISOString();
    } else {

      if (dateString.includes('T')) {
        return `${dateString.split('T')[0]}T00:00:00.000Z` // Return as-is
      } else {
        return `${dateString}T00:00:00.000Z`;
      }
    }
  }

  contactUs(){
    this.router.navigate(['/home'], { fragment: 'contact-us' });
  }

  notify(){
    this.spinnerService.showLoading();
    this.commonService.notifyPocByEmail(this.token).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.spinnerService.hideLoading();
          this.toastService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Point of contact notified successfully!'
          });
        }
      }, error: (err: any) => {
        this.spinnerService.hideLoading();
        if(this.isBrowser){
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: this.userService.getErrorMassage()
          });
        }
      }
    })

  }
}
