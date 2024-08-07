import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonService } from '../../services/common.service';
import { UserService } from '../../services/user.service';
@Component({
  selector: 'hb-slot-selection-popup',
  templateUrl: './slot-selection-popup.component.html',
  styleUrl: './slot-selection-popup.component.scss'
})
export class SlotSelectionPopupComponent {

  @Input() slots: any
  @Input() interviewData: any
  @Output() toastMessage: EventEmitter<any> = new EventEmitter();
  @Output() closeModal: EventEmitter<any> = new EventEmitter();
  @Output() showLoading: EventEmitter<boolean> = new EventEmitter(false);

  groupedByDate: { [key: string]: any[] } = {}
  activeTimes: { slot: any, time: any }[] = [];
  submitPayload: {
    selectedSlotEmail: any[],
    userID: string,
    jobPostID: number,
    level: number,
    interviewScheduleID: number
  } = { selectedSlotEmail: [], userID: '', jobPostID: 0, level: 0, interviewScheduleID: 0 }
  loginData: any;
  originalData: any
  clonedOriginalData: any

  constructor(
    private userService: UserService,
    private commonService: CommonService,
  ) {
    this.loginData = this.userService.getLoginData();
  }

  ngAfterViewInit() {
    this.originalData = this.slots;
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

    // this.groupedByDate = this.slots.reduce((acc: { [x: string]: any[]; }, item: { date: string | number; }) => {
    //   if (!acc[item.date]) {
    //     acc[item.date] = [];
    //   }
    //   acc[item.date].push(item);
    //   return acc;
    // }, {} as any);
    console.log({ slots: this.slots, grouped: this.groupedByDate })
  }

  isGroupedByDateEmpty(): boolean {
    return Object.keys(this.groupedByDate).length === 0;
  }

  onSlotClick(slot: any, time: any) {
    const index = this.activeTimes.findIndex(active => active.slot === slot && active.time === time);
    if (index === -1) {
      this.activeTimes.push({ slot, time });
      this.submitPayload.selectedSlotEmail.push(time);
    } else {
      this.activeTimes.splice(index, 1);
      this.submitPayload.selectedSlotEmail.splice(index, 1);
    }
  }

  isActive(slot: any, time: any): boolean {
    return this.activeTimes.some(active => active.slot === slot && active.time === time);
  }

  close() {
    this.closeModal.emit();
  }

  submit() {
    if (!this.submitPayload.selectedSlotEmail.length) {
      this.toastMessage.emit({
        severity: 'error',
        summary: 'Error - Reschedule Interview',
        detail: 'Please select atleast one slot!'
      })
      return;
    }
    this.showLoading.emit(true)

    let finalPayload: any = []

    JSON.parse(JSON.stringify(this.submitPayload))?.selectedSlotEmail?.forEach((e: any) => {
      let ind = this.originalData.findIndex((innere: any) => innere.id == e.id)
      if (ind != -1) {
        let innerInd = finalPayload.findIndex((insidee: any) => insidee.id == e.id)
        if (innerInd == -1) {
          finalPayload.push(this.originalData[ind])
        }
      }
    })

    this.submitPayload = {
      selectedSlotEmail: finalPayload,
      userID: this.loginData.user.userID,
      jobPostID: this.interviewData.jobPostID,
      level: 0,
      interviewScheduleID: this.interviewData.interviewScheduleID
    }
    console.log({ payload: this.submitPayload, interviewData: this.interviewData })
    this.commonService.SubmitPreferredSlotsForReschedulePopup(this.submitPayload).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.showLoading.emit(false);
          this.toastMessage.emit({
            severity: 'success',
            summary: 'Success - Reschedule Interview',
            detail: 'Interview rescheduled successfully!'
          })
          this.closeModal.emit();
        }
      }, error: (err: Error) => {
        this.showLoading.emit(false);
        this.toastMessage.emit({
          severity: 'error',
          summary: 'Error - Reschedule Interview',
          detail: this.userService.getErrorMassage()
        })
      }
    })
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

}
