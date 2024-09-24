import { Component, ElementRef, EventEmitter, Inject, Input, OnInit, Output, PLATFORM_ID, SimpleChanges } from '@angular/core';
import { FormArray, FormControl, FormGroup, Validators } from '@angular/forms';
import { CandidateService } from '../../../features/candidate/candidate.service';
import { AvailabilityService } from './weekly-hour.service';
import { MessageService } from 'primeng/api';
import { ISetAvailability } from '../../../features/company/models/company.model';
import { LoadingSpinnerService } from '../../services/loading-spinner.service';
import { DateTime } from 'luxon';
import moment from 'moment';
import { CompanyService } from '../../../features/company/services/company.service';
import { isPlatformBrowser } from '@angular/common';
import { NewConversionService } from './new-timeConversion.service';
@Component({
  selector: 'hb-weekly-hours',
  templateUrl: './weekly-hours.component.html',
  styleUrl: './weekly-hours.component.scss',
  providers: [NewConversionService]

})
export class WeeklyHoursComponent implements OnInit  {

  @Output() payload: EventEmitter<ISetAvailability> = new EventEmitter<ISetAvailability>();
  @Input() apiCallMade: boolean = false
  @Input() fromRedirection: boolean = false
  @Input() token: any = null
  @Input() isCandidate: boolean = false
  selectedDateCalendar: Date[] = [];
  weeklyHoursFormGroup: FormGroup = new FormGroup({})
  dayVisibility: { [key: string]: boolean } = {};
  showCalendar = false
  weekDays = [
    { name: 'Monday', code: 'MON' },
    { name: 'Tuesday', code: 'TUE' },
    { name: 'Wednesday', code: 'WED' },
    { name: 'Thursday', code: 'THU' },
    { name: 'Friday', code: 'FRI' },
    { name: 'Saturday', code: 'SAT' },
    { name: 'Sunday', code: 'SUN' }
  ]
  currentTiemZone: any
  isCompanyUser = false
  constructor(public availabilitySrvc: AvailabilityService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private candidateService: CandidateService,
    public companySerice: CompanyService,
    private converisonSrvc: NewConversionService,
    @Inject(PLATFORM_ID) private platformId: Object,

  ) {
    this.currentTiemZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  }
  timeArray: any
  checked = false
  daysItems = [
    { index: 0, label: 'Monday', checked: false },
    { index: 1, label: 'Tuesday', checked: false },
    { index: 2, label: 'Wednesday', checked: false },
    { index: 3, label: 'Thursday', checked: false },
    { index: 4, label: 'Friday', checked: false },
    { index: 5, label: 'Saturday', checked: false },
    { index: 6, label: 'Sunday', checked: false },
  ]

  items = [{
    label: 'Copy items to',
    items: [
      { index: 0, label: 'Monday' },
      { index: 1, label: 'Tuesday' },
      { index: 2, label: 'Wednesday' },
      { index: 3, label: 'Thursday' },
      { index: 4, label: 'Friday' },
      { index: 5, label: 'Saturday' },
      { index: 6, label: 'Sunday' },
      { index: 7, label: 'Button' },
    ]
  }
  ];
  activeMenuIndex: number = -1;

  weekDaysFormGroup = new FormGroup({
    Sunday: new FormControl(),
    Monday: new FormControl(),
    Tuesday: new FormControl(),
    Wednesday: new FormControl(),
    Thursday: new FormControl(),
    Friday: new FormControl(),
    Saturday: new FormControl(),
  })

  fetchedDateWiseData: any
  fetchedDayWiseDate: any
  // pageRefreshed = true

  ngOnInit(): void {

    if (isPlatformBrowser(this.platformId)) {
      let data: any = localStorage.getItem('loginData');
      if (data) {
        data = JSON.parse(data);
        if (data?.companyID) {
          this.isCompanyUser = true
        }
      }

      this.setDateLimits();
    }

    this.weekDaysFormGroup.reset()
    this.timeArray = this.availabilitySrvc.generateTimeArray()
    this.weekDays.forEach(day => {
      this.dayVisibility[day.code] = false; // Initially set to false (collapsed)
    });

    ////console.log('Component initialized');


    this.weeklyHoursFormGroup = new FormGroup({
      Sunday: new FormArray([]),
      Monday: new FormArray([]),
      Tuesday: new FormArray([]),
      Wednesday: new FormArray([]),
      Thursday: new FormArray([]),
      Friday: new FormArray([]),
      Saturday: new FormArray([]),
      availDate: new FormControl([]),
      availTimeAllDate: new FormArray([this.createWeeklyHours()])
    })

    if (this.fromRedirection) {
      ////console.log('get from redirection ')
      this.fetchAvailabilityRedirect()
    } else {
      this.fetchAvailability()
    }
  }
  initialData: any
  fetchAvailability() {
    this.loadingService.showLoading()
    if (this.isCandidate) {
      this.candidateService.getCandidateAvailability().subscribe({
        next: (data: any) => {
          ////console.log(data.data);

          setTimeout(() => {

            let newDate = JSON.parse(JSON.stringify(data.data))
            this.initialData = JSON.parse(JSON.stringify(data.data.userAvailabilityDateTime))

            this.dateWiseTime = []

            data.data.userAvailabilityDateTime.forEach((dat: any) => {
              let formObject = <any>{}
              formObject.date = dat.date
              formObject.data = [...dat.availabilityTimeDTO]
              this.dateWiseTime.push(formObject)
            })
            this.filterDatewiseData()
            this.sortDatewiseTime()

            this.fetchedDateWiseData = JSON.parse(JSON.stringify(this.dateWiseTime))

            data.data.userAvailabilityDayTime.forEach((dataaa: any) => {
              if (dataaa.day != '') {
                let index = this.weekDays.findIndex(d => d.name === dataaa.day)
                dataaa.availabilityTimeDTO.forEach((innerData: any) => {
                  this.addData(this.weekDays[index], innerData)
                })
              }
            })

            this.fetchedDayWiseDate = JSON.parse(JSON.stringify(this.weeklyHoursFormGroup.value))

            this.loadingService.hideLoading()
          }, 100)
        },
        error: (err: any) => {
          ////console.log(err);
          this.loadingService.hideLoading()
        }
      })
    } else {
      this.availabilitySrvc.getAvailabilityByUser().subscribe({
        next: (data: any) => {
          //console.log(data);

          setTimeout(() => {

            this.dateWiseTime = []
            this.initialData = JSON.parse(JSON.stringify(data.data.userAvailabilityDateTime))


            data.data.userAvailabilityDateTime.forEach((dat: any) => {
              let formObject = <any>{}
              formObject.date = dat.date
              formObject.data = [...dat.availabilityTimeDTO]
              this.dateWiseTime.push(formObject)
            })
            this.filterDatewiseData()
            this.sortDatewiseTime()

            this.fetchedDateWiseData = JSON.parse(JSON.stringify(this.dateWiseTime))

            data.data.userAvailabilityDayTime.forEach((dataaa: any) => {
              if (dataaa.day != '') {
                let index = this.weekDays.findIndex(d => d.name === dataaa.day)
                dataaa.availabilityTimeDTO.forEach((innerData: any) => {
                  this.addData(this.weekDays[index], innerData)
                })
              }
            })

            this.fetchedDayWiseDate = JSON.parse(JSON.stringify(this.weeklyHoursFormGroup.value))

            this.loadingService.hideLoading()
          }, 100)
        },
        error: (err: any) => {
          ////console.log(err);
          this.loadingService.hideLoading()
        }
      })
    }
  }

  fetchAvailabilityRedirect() {
    if(!this.token) return  
    this.loadingService.showLoading()
    this.availabilitySrvc.getAvailabilityByUserRedirect(this.token).subscribe({
      next: (data: any) => {
        ////console.log(data.data);
        this.disableSave = false
        setTimeout(() => {

          this.dateWiseTime = []
          this.initialData = JSON.parse(JSON.stringify(data.data.userAvailabilityDateTime))


          data.data.userAvailabilityDateTime.forEach((dat: any) => {
            let formObject = <any>{}
            formObject.date = dat.date
            formObject.data = [...dat.availabilityTimeDTO]
            this.dateWiseTime.push(formObject)
          })
          this.filterDatewiseData()
          this.sortDatewiseTime()

          this.fetchedDateWiseData = JSON.parse(JSON.stringify(this.dateWiseTime))

          data.data.userAvailabilityDayTime.forEach((dataaa: any) => {
            if (dataaa.day != '') {
              let index = this.weekDays.findIndex(d => d.name === dataaa.day)
              dataaa.availabilityTimeDTO.forEach((innerData: any) => {
                this.addData(this.weekDays[index], innerData)
              })
            }
          })

          this.fetchedDayWiseDate = JSON.parse(JSON.stringify(this.weeklyHoursFormGroup.value))

          this.loadingService.hideLoading()
        }, 100)
      },
      error: (err: any) => {
        ////console.log(err);
        this.toastService.add({
          severity: 'error',
          summary: 'Token error',
          detail: 'Invalid token',
          life: 2500
        });
        this.disableSave = true
        this.loadingService.hideLoading()
      }
    })
  }

  disableSave = false

  filterDatewiseData() {
    let temp = JSON.parse(JSON.stringify(this.dateWiseTime))
    for (let i = this.dateWiseTime.length - 1; i >= 0; i--) {
      const data = this.dateWiseTime[i].data;
      let hasEqualStartEndTime = false;
      for (let j = 0; j < data.length; j++) {
        if (data[j].startTime === data[j].endTime) {
          hasEqualStartEndTime = true;
          this.dateWiseTime[i].data.splice(j, 1);
        }
      }
    }
    for (let i = this.dateWiseTime.length - 1; i >= 0; i--) {
      if (this.dateWiseTime[i].data.length == 0) {
        this.dateWiseTime.splice(i, 1);
      }
    }
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['apiCallMade'].currentValue) {
      window.location.reload()
    }

  }



  sortDatewiseTime() {
    this.dateWiseTime.sort((a, b) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      return dateA - dateB;
    });
  }

  toggleMenu(index: number, day: any): void {
    if (this.activeMenuIndex === index) {
      this.activeMenuIndex = -1;
    } else {
      this.activeMenuIndex = index;
    }
    this.daysItems.forEach((day: any) => {
      if (!day.label == day) {
        day.checked = false;
      } else day.checked = true
    })

    Object.keys(this.weekDaysFormGroup.controls).forEach(insideDay => {
      if (insideDay === day) {
        this.weekDaysFormGroup.get(insideDay)?.setValue(true);
        this.weekDaysFormGroup.get(insideDay)?.disable();
      } else {
        this.weekDaysFormGroup.get(insideDay)?.setValue(false);
        this.weekDaysFormGroup.get(insideDay)?.enable()
      }
    });
  }

  applyChanges(selectedDay: any): void {
    this.activeMenuIndex = -1;

    let newClonedData = JSON.parse(JSON.stringify(this.weekDaysFormGroup.value))

    let dataToInsert = this.weeklyHoursFormGroup.value[selectedDay]
    if (dataToInsert.length > 0) {
      Object.keys(newClonedData).forEach((weekDays: any) => {
        if (newClonedData[weekDays]) {

          this.weeklyHoursFormGroup.value[weekDays].forEach((weekDay: any, ind: any) => {
            this.getFromarrayControls(weekDays)?.removeAt(0)
          })

          let index = this.weekDays.findIndex(d => d.name === weekDays)
          dataToInsert.forEach((innerData: any) => {
            this.addData(this.weekDays[index], innerData)
          })
        }
      })

    }
    else {
      this.toastService.add({
        severity: 'error',
        summary: 'Data copy error',
        detail: 'Invalid time slots',
        life: 2500
      });
    }


  }

  getDefaultChecked(day: any) {

  }

  lastItem(index: number): boolean {
    return index === this.items.length - 1;
  }

  get getDateArray() {
    return this.weeklyHoursFormGroup.get('availTimeAllDate') as FormArray
  }

  createWeeklyHours(fetchedValue?: any) {
    return new FormGroup({
      startTime: new FormControl(fetchedValue?.startTime ? fetchedValue?.startTime : null, { nonNullable: true, validators: [Validators.required] }),
      endTime: new FormControl(fetchedValue?.endTime ? fetchedValue?.endTime : null, { nonNullable: true, validators: [Validators.required] }),
    })
  }

  getFormArrayName(data: any) {
    return data
  }

  getFromarrayControls(data: any) {
    return this.weeklyHoursFormGroup.get(data) as FormArray
  }

  addData(data: any, fetchedValue?: any) {
    this.dayVisibility[data.code] = true
    this.getFromarrayControls(data.name)?.push(this.createWeeklyHours(fetchedValue))
  }

  removeArrayData(data: any, index: any, code: any) {
    this.getFromarrayControls(data)?.removeAt(index)

    if (this.getFromarrayControls(data).value.length == 0) {
      this.dayVisibility[code] = false
    }

  }

  toogleElment(data: any) {

    if (this.getFromarrayControls(data.name).value.length == 0) {
      return
    }

    this.dayVisibility[data.code] = !this.dayVisibility[data.code];
    this.weekDays.forEach(day => {
      if (day.code !== data.code) {
        this.dayVisibility[day.code] = false;
      }
    });
  }

  selectedDate: any = new Date()

  dateWiseTime: any[] = []

  onChangeEndDate(e: any) {
    this.selectedDate = e
  }

  saveDateWiseTime() {

    let scheduledData: any = []
    this.initialData.forEach((e: any) => {
      let fo = { ...e }
      fo.availabilityTimeDTO = []
      e.availabilityTimeDTO.forEach((dat: any) => {
        if (dat?.isInterviewScheduled) {
          fo.availabilityTimeDTO.push(dat)
        }
      })
      if (fo.availabilityTimeDTO.length > 0) {
        scheduledData.push(fo)
      }
    })

    if (this.dateWiseTime.length > 0) {
      this.dateWiseTime.forEach((existingData: any, index: any) => {
        this.selectedDateCalendar.forEach((newDate: any) => {

          const existingDate = typeof existingData.date == 'string' ? new Date(existingData.date).getDate() : existingData.date.getDate()
          const existingMonth = typeof existingData.date == 'string' ? new Date(existingData.date).getMonth() : existingData.date.getMonth()
          const existingYear = typeof existingData.date == 'string' ? new Date(existingData.date).getFullYear() : existingData.date.getFullYear()
          const newDateDay = newDate.getDate();
          const newDateMonth = newDate.getMonth();
          const newDateYear = newDate.getFullYear();
          if (existingDate === newDateDay && existingMonth === newDateMonth && existingYear === newDateYear) {
            this.dateWiseTime.splice(index, 1);
          }
        })
      })
    }

    this.selectedDateCalendar.forEach((dat: any) => {
      let formObject = <any>{}
      formObject.date = dat
      formObject.data = this.getDateArray.value
      this.dateWiseTime.push(formObject)
    })

    //console.log(scheduledData)
    //console.log(this.dateWiseTime)

    scheduledData.forEach((dat: any) => {
      let formObject = <any>{}
      formObject.date = dat.date
      formObject.data = dat.availabilityTimeDTO
      this.dateWiseTime.push(formObject)
    })


    this.dateWiseTime.forEach((e: any) => {
      const timeZone = this.currentTiemZone
      const inputDate = new Date(e.date.toLocaleString('en-US', { timeZone }));
      const formattedInputDate = moment(inputDate).format("YYYY-MM-DD");
      e.date = formattedInputDate
    })

    let mergedTemp: any = []

    this.dateWiseTime.forEach((e: any) => {
      const initialIndex = mergedTemp.findIndex((initialItem: any) => initialItem.date === e.date);
      if (initialIndex == -1) {
        mergedTemp.push(e)
      }
      else {
        mergedTemp[initialIndex].data = [...mergedTemp[initialIndex].data, ...e.data]
      }
    })

    this.dateWiseTime = mergedTemp

    this.dateWiseTime.forEach((e: any) => {
      let dat: any = []
      e.data.forEach((et: any) => {
        const initialIndex = dat.findIndex((initialItem: any) => initialItem.startTime === et.startTime && initialItem.endTime === et.endTime);
        if (initialIndex == -1) {
          dat.push(et)
        }
      })
      e.data = dat
    })
    //console.log(this.dateWiseTime);


    this.sortDatewiseTime()

    this.selectedDateCalendar = []
    this.selectedDate = new Date()
    this.getDateArray.clear()
    this.showCalendar = false

    //console.log(this.initialData);

  }

  editDatewiseData(data: any, index: any) {
    this.getDateArray.removeAt(0)
    this.showCalendar = true
    this.selectedDateCalendar = [new Date(data.date)]
    data.data.forEach((d: any) => {
      this.getDateArray.push(this.createWeeklyHours(d))
    })
  }


  removeDatewiseData(data: any, index: any, innerIndex: any) {

    if (this.checkIfHasInterview(index, innerIndex)) {
      this.toastService.add({
        severity: 'error',
        summary: 'Cannot delete availability. ',
        detail: `Interview is scheduled for this date range.`,
        life: 2500
      })
      return
    }

    if (this.dateWiseTime[index].data.length == 1) {
      this.dateWiseTime.splice(index, 1)
    }
    else {
      this.dateWiseTime[index].data.splice(innerIndex, 1)
    }
  }



  getActualTime(time: any) {
    let temp = this.timeArray.filter((e: any) => {
      return e.value == time
    })
    return temp[0].name
  }

  getformControl(name: any) {
    return name as FormControl
  }

  preparePayload() {
    let logdata: any = localStorage.getItem('loginData');
    let loginData: any = logdata ? JSON.parse(logdata) : null;
    if (this.isCandidate && loginData) {
      loginData = loginData.user
    }
    let formObject = <any>{}
    formObject.userAvailabilityDateTime = []
    formObject.userAvailabilityDayTime = []
    formObject.createdDate = new Date()
    if (this.fromRedirection) {
      formObject.token = this.token;
    }
    formObject.userId = loginData?.userID;
    formObject.createdBy = loginData?.email

    this.dateWiseTime = this.dateWiseTime.map((e: any) => {
      let fo = { ...e }
      fo.date = this.convertToDateISOString(fo.date)
      return fo
    })

    // //console.log('current dateWiseTime', this.dateWiseTime);
    // //console.log('urrent dayWiseTime', this.weeklyHoursFormGroup.value);

    // let filtereddateWiseTime = this.adjustDeletedData(this.fetchedDateWiseData, this.dateWiseTime, 'dateWise')

    // filtereddateWiseTime.forEach((data: any) => {
    //   let innerFormObject = <any>{}
    //   innerFormObject.availabilityTimeDTO = data.data
    //   innerFormObject.date = typeof data.date == 'string' ? this.convertToDateISOString(new Date(data.date)) : this.convertToDateISOString(data.date)
    //   formObject.userAvailabilityDateTime.push(innerFormObject)
    // })

    // let filteredWeekDaysData = this.adjustDeletedDataDaywise(this.fetchedDayWiseDate, this.weeklyHoursFormGroup.value)

    // Object.keys(filteredWeekDaysData).forEach((val: any) => {
    //   if (!val.startsWith('avail')) {
    //     let innerFormObject = <any>{}
    //     innerFormObject.availabilityTimeDTO = filteredWeekDaysData[val]
    //     innerFormObject.day = val
    //     formObject.userAvailabilityDayTime.push(innerFormObject)
    //   }
    // })

    // let newResult = []
    // newResult = this.removeScheduledInterviews(formObject.userAvailabilityDateTime, this.initialData)
    // formObject.userAvailabilityDateTime = newResult

    // //console.log(this.finalPayload(this.dateWiseTime, this.weeklyHoursFormGroup.value, this.fetchedDateWiseData, this.fetchedDayWiseDate))

    let temp: any = this.finalPayload(this.dateWiseTime, this.weeklyHoursFormGroup.value, this.fetchedDateWiseData, this.fetchedDayWiseDate)
    formObject.userAvailabilityDateTime = temp?.userAvailabilityDateTime
    formObject.userAvailabilityDayTime = temp?.userAvailabilityDayTime
    formObject.dataChangedToUtc = true

    // console.log(formObject);
    // return

    this.payload.emit(formObject);
  }


  finalPayload(newDateData: any, newDayData: any, initialDateData: any, initialDayData: any) {
    let initialData: any = { userAvailabilityDateTime: initialDateData, userAvailabilityDayTime: [] }
    let finlaData: any = { userAvailabilityDateTime: newDateData, userAvailabilityDayTime: [] }

    initialData.userAvailabilityDateTime = initialData.userAvailabilityDateTime.map((e: any) => {
      let fo = { ...e }
      fo.availabilityTimeDTO = fo.data
      delete fo.data
      return fo
    })

    Object.keys(initialDayData).forEach((val: any) => {
      if (!val.startsWith('avail')) {
        let innerFormObject = <any>{}
        innerFormObject.availabilityTimeDTO = initialDayData[val]
        innerFormObject.day = val
        initialData.userAvailabilityDayTime.push(innerFormObject)
      }
    })

    finlaData.userAvailabilityDateTime = finlaData.userAvailabilityDateTime.map((e: any) => {
      let fo = { ...e }
      fo.availabilityTimeDTO = fo.data
      delete fo.data
      return fo
    })

    Object.keys(newDayData).forEach((val: any) => {
      if (!val.startsWith('avail')) {
        let innerFormObject = <any>{}
        innerFormObject.availabilityTimeDTO = newDayData[val]
        innerFormObject.day = val
        finlaData.userAvailabilityDayTime.push(innerFormObject)
      }
    })

    //console.log({ initialData });
    //console.log({ finlaData });

    let finalUtc = this.availabilitySrvc.mergeSameDateDataSet(this.availabilitySrvc.getCurrentTimezoneDateTimeset(finlaData))
    let initialUtc = this.availabilitySrvc.mergeSameDateDataSet(this.availabilitySrvc.getCurrentTimezoneDateTimeset(initialData))

    finalUtc.userAvailabilityDateTime = finalUtc.userAvailabilityDateTime.filter((e: any) => {
      return !e?.isInterviewScheduled
    })

    finalUtc.userAvailabilityDateTime = finalUtc.userAvailabilityDateTime.filter((e: any) => {
      return e?.availabilityTimeDTO.length > 0
    })
    finalUtc.userAvailabilityDayTime = finalUtc.userAvailabilityDayTime.filter((e: any) => {
      return e?.availabilityTimeDTO.length > 0
    })

    initialUtc.userAvailabilityDateTime = initialUtc.userAvailabilityDateTime.filter((e: any) => {
      return e?.availabilityTimeDTO.length > 0
    })
    initialUtc.userAvailabilityDayTime = initialUtc.userAvailabilityDayTime.filter((e: any) => {
      return e?.availabilityTimeDTO.length > 0
    })

    //console.log({ initialUtc });
    //console.log({ finalUtc });


    // let filteredData = this.converisonSrvc.compareAvailabilityDataSets(initialUtc, finalUtc)
    let filteredData = this.converisonSrvc.adjustAvailabilityData(initialUtc, finalUtc)

    filteredData.userAvailabilityDateTime = filteredData.userAvailabilityDateTime.map((e: any) => {
      let fo = { ...e }
      fo.date = this.convertToDateISOString(e?.date)
      return fo
    })

    //console.log({ filteredData });

    return filteredData
  }

  compareObjects(obj1: any, obj2: any): boolean {
    return JSON.stringify(obj1) === JSON.stringify(obj2);
  }

  checkTime(start: any, end: any) {
    if (end.trim() === '12:00 AM') {
        return false;
    }
    // Parse times using moment.js
    const startTime = moment(start, 'HH:mm A');
    const endTime = moment(end, 'HH:mm A');
    // Check if startTime is after endTime (spans midnight)
    const spansMidnight = startTime.isAfter(endTime);

    return spansMidnight;
}

  convertToTargetTimeZoneSet(time: string) {
    const formats = time.includes(':') ? ['h:mm', 'h:mm a'] : ['h', 'h a'];
    let timeUTC: any;
    for (const format of formats) {
      timeUTC = DateTime.fromFormat(time, format, { zone: this.currentTiemZone });
      if (timeUTC.isValid) {
        break;
      }
    }
    if (!timeUTC.isValid) {
      return null;
    }
    let convertedTime = timeUTC.setZone('UTC').toFormat('h:mm a');
    return convertedTime;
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


  formatDateString(dateString: string): string {
    const date = new Date(dateString);
    const year = date.getUTCFullYear();
    const month = (date.getUTCMonth() + 1).toString().padStart(2, '0');
    const day = date.getUTCDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  removeScheduledInterviews(firstArray: any, secondArray: any) {

    return firstArray.map((firstItem: any) => {
      const firstItemDate = this.formatDateString(firstItem.date);
      const matchingSecondItem = secondArray.find((secondItem: any) => this.formatDateString(secondItem.date) === firstItemDate);

      if (matchingSecondItem) {
        const interviewSlots = matchingSecondItem.availabilityTimeDTO.filter((slot: any) => slot.isInterviewScheduled);

        firstItem.availabilityTimeDTO = firstItem.availabilityTimeDTO.filter((firstSlot: any) => {
          return !interviewSlots.some((interviewSlot: any) =>
            firstSlot.startTime === interviewSlot.startTime && firstSlot.endTime === interviewSlot.endTime
          );
        });
      }
      return firstItem;
    });
  }

  minDateSat!: Date;
  maxDateSat!: Date;

  setDateLimits() {
    const today = new Date();
    this.minDateSat = today;

    // Calculate the end of the month four months after the current month
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    const futureDate = new Date(currentYear, currentMonth + 5, 0); // 0 gets the last day of the previous month

    this.maxDateSat = futureDate;
  }

  checkIfHasInterview(index: any, innerIndex: any) {

    const temp = this.initialData;
    const extractDatePart = (dateString: string) => {
      return dateString.includes('T') ? dateString.split('T')[0] : dateString;
    };

    const initialIndex = temp.findIndex((initialItem: any) => {
      const initialDate = extractDatePart(initialItem.date);
      const comparisonDate = extractDatePart(this.dateWiseTime[index].date);
      return initialDate === comparisonDate;
    });

    let matchFound = false;
    if (initialIndex !== -1) {
      temp[initialIndex].availabilityTimeDTO.forEach((e: any) => {
        if (e?.startTime === this.dateWiseTime[index].data[innerIndex].startTime &&
          e?.endTime === this.dateWiseTime[index].data[innerIndex].endTime &&
          e?.isInterviewScheduled) {
          matchFound = true;
        }
      });
    }
    return matchFound;
  }


  adjustDeletedData(initialData: any[], currentData: any[], type: string): any[] {
    let initialTemp: any[] = JSON.parse(JSON.stringify(initialData));
    let currentTemp: any[] = JSON.parse(JSON.stringify(currentData));

    let resultTemp: any[] = [];

    if (type === 'dateWise') {
      currentTemp.forEach((currentItem: any) => {
        const initialIndex = initialTemp.findIndex((initialItem: any) => initialItem.date === currentItem.date);
        if (initialIndex !== -1) {
          const initialData = initialTemp[initialIndex].data;
          const currentData = currentItem.data;
          if (!this.compareData(initialData, currentData)) {
            resultTemp.push({ date: currentItem.date, data: currentItem.data });
          }
          initialTemp.splice(initialIndex, 1);
        } else {
          resultTemp.push({ date: currentItem.date, data: currentItem.data });
        }
      });
      resultTemp = resultTemp.concat(initialTemp.map((item: any) => ({ date: item.date, data: [] })));
    }
    return resultTemp;
  }

  adjustDeletedDataDaywise(initialData: any, currentData: any): any {
    let initialTemp: any = JSON.parse(JSON.stringify(initialData));
    let currentTemp: any = JSON.parse(JSON.stringify(currentData));

    Object.keys(initialTemp).forEach(key => {
      if (Array.isArray(initialTemp[key]) && initialTemp[key].length === 0) {
        delete initialTemp[key];
      } else if (key === "availDate" || key === "availTimeAllDate") {
        delete initialTemp[key];
      }
    });

    Object.keys(currentTemp).forEach(key => {
      if (Array.isArray(currentTemp[key]) && currentTemp[key].length === 0) {
        delete currentTemp[key];
      } else if (key === "availDate" || key === "availTimeAllDate") {
        delete currentTemp[key];
      }
    });

    let resultTemp: any = {};

    Object.keys(currentTemp).forEach((key: string) => {
      if (initialTemp.hasOwnProperty(key)) {
        const initialData = initialTemp[key];
        const currentData = currentTemp[key];
        if (!this.compareData(initialData, currentData)) {
          resultTemp[key] = currentData;
        }
        delete initialTemp[key];
      } else {
        resultTemp[key] = currentTemp[key];
      }
    });

    Object.keys(initialTemp).forEach((key: string) => {
      resultTemp[key] = [];
    });

    return resultTemp;
  }

  compareData(data1: any[], data2: any[]): boolean {
    if (data1.length !== data2.length) {
      return false;
    }
    for (let i = 0; i < data1.length; i++) {
      if (data1[i].startTime !== data2[i].startTime || data1[i].endTime !== data2[i].endTime) {
        return false;
      }
    }
    return true;
  }

  validateTime(data: any, index: number, timeType: any): void {
    let temp = this.getFromarrayControls(data).value
    const startTime = temp[index][timeType];
    for (let i = 0; i < temp.length; i++) {
      if (i !== index) {
        const existingStart = temp[i].startTime;
        const existingEnd = temp[i].endTime;
        //console.log(this.isTimeInRange(startTime, existingStart, existingEnd))

        if (this.isTimeInRange(startTime, existingStart, existingEnd)) {

          this.toastService.add({
            severity: 'error',
            summary: 'Invalid time error',
            detail: `Time slot overlap with another set of time intervals`,
            life: 2500
          });

          this.getFromarrayControls(data).controls[index].get('startTime')?.setValue(null);
          this.getFromarrayControls(data).controls[index].get('endTime')?.setValue(null);
          return;
        }
      }
    }
  }

  isTimeInRange(time: string, start: string, end: string | null): boolean {
    const startTime = this.convertToMinutes(start);
    const endTime = end ? this.convertToMinutes(end) : Infinity;
    const checkTime = this.convertToMinutes(time);
    return checkTime >= startTime && checkTime < endTime;
  }

  convertToMinutes(timeString: string): number {
    const [time, period] = timeString.split(' ');
    const [hoursStr, minutesStr] = time.split(':');
    let hours = parseInt(hoursStr);
    const minutes = parseInt(minutesStr);

    if (hours === 12 && period === 'AM') {
      // Midnight case (12:00 AM should be 0:00)
      hours = 0;
    } else if (hours === 12 && period === 'PM') {
      // Noon case (12:00 PM should remain 12:00)
      hours = 12;
    } else if (period === 'PM' && hours !== 12) {
      // PM times (except 12 PM) should add 12 to hours
      hours += 12;
    }
    return hours * 60 + minutes;
  }

  checkFromTime(data: any, index: any) {
    let temp = this.getFromarrayControls(data).value;

    if (this.isTimeGreaterThan(temp[index].startTime, temp[index].endTime)) {
      this.toastService.add({
        severity: 'error',
        summary: 'Invalid time error',
        detail: `Please enter a time greater than ${temp[index].startTime}`,
        life: 2500
      });
      this.getFromarrayControls(data).controls[index].get('endTime')?.setValue(null);
    } else {
      let sameTimeSlotIndex = temp.findIndex((slot: any, i: any) =>
        i !== index && slot.startTime === temp[index].startTime && slot.endTime === temp[index].endTime
      );

      if (sameTimeSlotIndex !== -1) {
        this.toastService.add({
          severity: 'error',
          summary: 'Invalid time error',
          detail: `Selected time slot already exists.`,
          life: 2500  
        });
        this.getFromarrayControls(data).controls[index].get('endTime')?.setValue(null);
      }
    }
  }

  isTimeGreaterThan(firstTime:any, secondTime:any) {
    // Check if secondTime is '12:00 AM'
    if (secondTime.trim() === firstTime.trim()) {
      return true;
    }
    
    if (secondTime.trim() === '12:00 AM') {
      return false;
    }
  
    // Create Date objects for comparison
    const firstDate = new Date('2000-01-01 ' + firstTime);
    const secondDate = new Date('2000-01-01 ' + secondTime);
  
    // Compare the times
    return firstDate.getTime() >= secondDate.getTime();
  }



  hasUnsavedChanges(): boolean{
    let logdata: any = localStorage.getItem('loginData');
    let loginData: any = logdata ? JSON.parse(logdata) : null;
    if (this.isCandidate && loginData) {
      loginData = loginData.user
    }
    let formObject = <any>{}
    formObject.userAvailabilityDateTime = []
    formObject.userAvailabilityDayTime = []
    formObject.createdDate = new Date()
    if (this.fromRedirection) {
      formObject.token = this.token;
    }
    formObject.userId = loginData?.userID;
    formObject.createdBy = loginData?.email

    this.dateWiseTime = this.dateWiseTime.map((e: any) => {
      let fo = { ...e }
      fo.date = this.convertToDateISOString(fo.date)
      return fo
    })
    let temp: any = this.finalPayload(this.dateWiseTime, this.weeklyHoursFormGroup.value, this.fetchedDateWiseData, this.fetchedDayWiseDate)
    formObject.userAvailabilityDateTime = temp?.userAvailabilityDateTime
    formObject.userAvailabilityDayTime = temp?.userAvailabilityDayTime
    formObject.dataChangedToUtc = true
    if(formObject.userAvailabilityDateTime.length > 0 || formObject.userAvailabilityDayTime.length > 0){
      return true
    } else {
      return false;
    }
  }




}
