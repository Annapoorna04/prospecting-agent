import { Component, ElementRef, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
import {
  MbscCalendarEvent,
  MbscEventcalendarOptions,
  setOptions,
} from '@mobiscroll/angular-ivy';
import { IAddUserAvailabilityDateTime, IAddUserAvailabilityDayTime, IGetAvailability, ISetAvailability } from '../../../features/company/models/company.model';
import { UserService } from '../../services/user.service';
import { FormArray, FormControl, FormGroup, Validators } from '@angular/forms';
import { AvailabilityService } from '../weekly-hours/weekly-hour.service';
import { MessageService } from 'primeng/api';
import { LoadingSpinnerService } from '../../services/loading-spinner.service';
import { Menu } from 'primeng/menu';
import { CandidateService } from '../../../features/candidate/candidate.service';

setOptions({
  theme: 'material',
  themeVariant: 'light'
});

const days = [
  {
    name: 'Sunday',
    short: 'SU',
    checked: true,
  },
  {
    name: 'Monday',
    short: 'MO',
    checked: false,
  },
  {
    name: 'Tuesday',
    short: 'TU',
    checked: false,
  },
  {
    name: 'Wednesday',
    short: 'WE',
    checked: false,
  },
  {
    name: 'Thursday',
    short: 'TH',
    checked: false,
  },
  {
    name: 'Friday',
    short: 'FR',
    checked: false,
  },
  {
    name: 'Saturday',
    short: 'SA',
    checked: false,
  },
];
@Component({
  selector: 'hb-calendar-view',
  templateUrl: './calendar-view.component.html',
  styleUrl: './calendar-view.component.scss',
})
export class CalendarViewComponent implements OnInit, OnChanges {
  @Input() responseEvents: IGetAvailability = {};
  @Input() fromRedirection: boolean = false
  @Input() token: any = null
  @Input() isCandidate: boolean = false
  @Output() payload: EventEmitter<ISetAvailability> = new EventEmitter<ISetAvailability>();
  @ViewChild('mymenu') mymenu!: Menu;


  events!: MbscCalendarEvent[];
  mainModal = false;
  showCalendar = false;
  showWeeklyHours = false;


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



  selectedDateCalendar: Date[] = [];
  weeklyHoursFormGroup: FormGroup = new FormGroup({})
  dayVisibility: { [key: string]: boolean } = {};
  weekDays = [
    { name: 'Monday', code: 'MON' },
    { name: 'Tuesday', code: 'TUE' },
    { name: 'Wednesday', code: 'WED' },
    { name: 'Thursday', code: 'THU' },
    { name: 'Friday', code: 'FRI' },
    { name: 'Saturday', code: 'SAT' },
    { name: 'Sunday', code: 'SUN' }
  ]
  timeArray: any
  checked = false

  menuItems: any = [{
    label: 'Add datewise time slot',
    icon: 'pi pi-fw pi-plus',
    command: () => {
    }
  },
  {
    label: 'Add weekwise time slot',
    icon: 'pi pi-fw pi-plus',
    command: () => {
    }
  }]


  calendarOptions: MbscEventcalendarOptions = {
    clickToCreate: false,
    dragToCreate: false,
    dragToMove: false,
    dragToResize: false,
    eventDelete: false,
    view: {
      calendar: {
        labels: true,
      },
    },
    onCellDoubleClick: (args) => {
      //console.log(args);
      this.selectedDateCalendar = [args.date]
      // this.showModal(1);
      if (!this.fromRedirection) {
        this.fetchAvailability();
      }
      this.editDatewiseData(args)
    },
    onEventClick: (event: any) => {
      //console.log(event);
      this.editDatewiseData(event)
    },
    onLabelClick: (event: any, args: any) => {
      //console.log(event)
      // //console.log(args)
      if (!this.fromRedirection) {
        this.fetchAvailability();
      }

    }
  };

  openMenu(event: any) {
    this.mymenu.toggle(event);

  }

  showModal(val: number = 4) {
    if (val === 1) {
      this.mainModal = true;
      this.showCalendar = false;
      this.showWeeklyHours = false;
      // this.selectedDateCalendar = []
      this.buildWeeklyFormGroup()
    }
    else if (val === 2) {
      this.mainModal = false;
      this.showCalendar = true;
      this.showWeeklyHours = false;
    }
    else if (val === 3) {
      this.mainModal = false;
      this.showCalendar = false;
      this.showWeeklyHours = true;
    } else {
      this.mainModal = false;
      this.showCalendar = false;
      this.showWeeklyHours = false;
    }
  }
  constructor(private availabilitySrvc: AvailabilityService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private candidateService: CandidateService) { }
  ngOnInit(): void {
    if (this.fromRedirection) {
      this.fetchAvailabilityRedirect();
    }
    else {
      this.fetchAvailability()
    }

    this.timeArray = this.availabilitySrvc.generateTimeArray()
    this.weekDays.forEach(day => {
      this.dayVisibility[day.code] = false; // Initially set to false (collapsed)
    });

    this.buildWeeklyFormGroup()
    // this.events = [
    //   {
    //     id: 1,
    //     start: '2024-03-21T00:00',
    //     end: '2024-03-24T00:00',
    //     title: 'Alice OFF',
    //     allDay: true,
    //     color: '#67ab0d',
    //   },
    //   {
    //     id: 2,
    //     start: '18:00',
    //     end: '20:00',
    //     recurring: {
    //       repeat: 'weekly',
    //       weekDays: 'MO',
    //     },
    //     title: 'Football training',
    //     allDay: false,
    //     color: '#fd966a',
    //   },
    //   {
    //     id: 3,
    //     start: '17:00',
    //     end: '17:30',
    //     recurring: {
    //       repeat: 'monthly',
    //       day: 1,
    //     },
    //     title: 'Rent payment',
    //     allDay: false,
    //     color: '#3ea39e',
    //   },
    //   {
    //     id: 4,
    //     recurring: {
    //       repeat: 'yearly',
    //       day: 6,
    //       month: 5,
    //     },
    //     title: 'Dexter BD',
    //     allDay: true,
    //     color: '#d00f0f',
    //   },
    // ];
  }

  buildWeeklyFormGroup() {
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
  }


  fetchAvailability() {
    this.loadingService.showLoading()
    if (this.isCandidate) {
      this.candidateService.getCandidateAvailability().subscribe({
        next: (data: any) => {
          //console.log(data.data);

          setTimeout(() => {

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
            this.getDateArray.reset()
            this.loadingService.hideLoading()
          }, 100)
        },
        error: (err: any) => {
          //console.log(err);
          this.loadingService.hideLoading()
        }
      })
    } else {
      this.availabilitySrvc.getAvailabilityByUser().subscribe({
        next: (data: any) => {
          //console.log(data.data);

          setTimeout(() => {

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
            this.getDateArray.reset()
            this.loadingService.hideLoading()
          }, 100)
        },
        error: (err: any) => {
          //console.log(err);
          this.loadingService.hideLoading()
        }
      })
    }
  }
  disableSave = false
  fetchAvailabilityRedirect() {
    this.loadingService.showLoading()
    this.availabilitySrvc.getAvailabilityByUserRedirect(this.token).subscribe({
      next: (data: any) => {
        //console.log(data.data)
        this.disableSave = false

        setTimeout(() => {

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
        //console.log(err);
        this.disableSave = true
        this.toastService.add({
          severity: 'error',
          summary: 'Token error',
          detail: 'Invalid token',
          life: 2500
        });
        this.loadingService.hideLoading()
      }
    })
  }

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
          this.weeklyHoursFormGroup.value[weekDays].clear();
          // this.weeklyHoursFormGroup.value[weekDays].forEach((weekDay: any, ind: any) => {
          // })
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
    this.sortDatewiseTime()

    this.selectedDateCalendar = []
    this.selectedDate = new Date()
    this.getDateArray.clear()
    this.showCalendar = false;
    this.editableMode = false
    this.preparePayload();
  }

  removeDatewiseData(data: any, index: any, innerIndex: any) {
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
    else {
      formObject.userID = loginData?.userID
      formObject.createdBy = loginData?.email
    }
    let filtereddateWiseTime = this.adjustDeletedData(this.fetchedDateWiseData, this.dateWiseTime, 'dateWise')

    filtereddateWiseTime.forEach((data: any) => {
      let innerFormObject = <any>{}
      innerFormObject.availabilityTimeDTO = data.data
      innerFormObject.date = typeof data.date == 'string' ? new Date(data.date) : data.date
      formObject.userAvailabilityDateTime.push(innerFormObject)
    })

    let filteredWeekDaysData = this.adjustDeletedDataDaywise(this.fetchedDayWiseDate, this.weeklyHoursFormGroup.value)


    Object.keys(filteredWeekDaysData).forEach((val: any) => {
      if (!val.startsWith('avail')) {
        let innerFormObject = <any>{}
        innerFormObject.availabilityTimeDTO = filteredWeekDaysData[val]
        innerFormObject.day = val
        formObject.userAvailabilityDayTime.push(innerFormObject)
      }
    })

    this.payload.emit(formObject);
    this.showModal();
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

    //console.log('current', currentTemp);
    //console.log('initial', initialTemp);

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
  editableMode = false
  editDatewiseData(event: any) {

    let date = event.date.toISOString()
    this.selectedDateCalendar = [new Date(date)]

    let temp = JSON.parse(JSON.stringify(this.fetchedDateWiseData))
    this.editableMode = true
    // if (event.event.recurring) {
    //   this.showWeeklyHours = true
    // }
    // else {
    this.showCalendar = true
    temp = temp.filter((e: any) => {
      if (new Date(e.date).getTime() === new Date(date).getTime())
        return e
    })

    // this.buildWeeklyFormGroup()

    while (this.getDateArray.length !== 0) {
      this.getDateArray.removeAt(0);
    }
    //console.log(this.getDateArray.value);


    if (temp[0]?.data?.length > 0) {
      this.editableMode = true
      temp[0].data.forEach((d: any) => {
        this.getDateArray.push(this.createWeeklyHours(d))
      })

      // if (event?.event?.recurring) {
      //   let daysTemp = []
      //   daysTemp = days.filter((e: any) => {
      //     if (e.short === event?.event?.recurring?.weekDays) {
      //       return e
      //     }

      //   })
      //   let val = null
      //   val = this.getFromarrayControls(daysTemp[0].name).value
      //   //console.log(val);

      //   val.forEach((daa: any) => {
      //     this.getDateArray.push(this.createWeeklyHours(daa))
      //   })
      // }
    }
    else {
      this.getDateArray.push(this.createWeeklyHours())
      this.editableMode = false
    }



    // }
  }

  ngOnChanges(changes: SimpleChanges): void {
    const userAvailabilityDateTime = changes['responseEvents'].currentValue.userAvailabilityDateTime;
    const userAvailabilityDayTime = changes['responseEvents'].currentValue.userAvailabilityDayTime;
    this.events = [];
    // Process userAvailabilityDayTime
    if (userAvailabilityDayTime) {
      userAvailabilityDayTime.forEach((dayAvailability: IAddUserAvailabilityDayTime) => {
        const dayName = dayAvailability.day;
        const shortDay = this.getShortDay(dayName);

        if (shortDay) {
          dayAvailability.availabilityTimeDTO.forEach(timeSlot => {
            let endMinutes: string;
            let [hours, startMinutes] = timeSlot.startTime.split(':');
            let startHours = parseInt(hours);
            if (startHours === 12 && timeSlot.startTime.includes('AM')) {
              startHours = 0; // Midnight
            } else if (timeSlot.startTime.includes('PM') && startHours !== 12) {
              startHours += 12; // Convert to 24-hour format
            }
            [hours, endMinutes] = timeSlot.endTime.split(':');
            let endHours = parseInt(hours);
            if (endHours === 12 && timeSlot.endTime.includes('AM')) {
              endHours = 0; // Midnight
            } else if (timeSlot.endTime.includes('PM') && endHours !== 12) {
              endHours += 12; // Convert to 24-hour format
            }
            this.events.push({
              start: startHours.toString().padStart(2, '0') + ':' + parseInt(startMinutes).toString().padStart(2, '0'),
              end: endHours.toString().padStart(2, '0') + ':' + parseInt(endMinutes).toString().padStart(2, '0'),
              title: `* ${this.formatTime1(startHours, parseInt(startMinutes))} to ${this.formatTime1(endHours, parseInt(endMinutes))}`,
              allDay: false,
              recurring: {
                repeat: 'weekly',
                weekDays: shortDay
              },
              // color: '#1877F2'
            });
            //console.log(this.events)
          });
        }
      });
    }
    // Process userAvailabilityDateTime
    if (userAvailabilityDateTime) {
      userAvailabilityDateTime.forEach((dateTimeAvailability: IAddUserAvailabilityDateTime) => {
        const date = new Date(dateTimeAvailability.date);

        dateTimeAvailability.availabilityTimeDTO.forEach((timeSlot) => {
          let [hours, minutes] = timeSlot.startTime.split(':');
          let startHours = parseInt(hours);
          if (startHours === 12 && timeSlot.startTime.includes('AM')) {
            startHours = 0; // Midnight
          } else if (timeSlot.startTime.includes('PM') && startHours !== 12) {
            startHours += 12; // Convert to 24-hour format
          }
          const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), startHours, parseInt(minutes));
          [hours, minutes] = timeSlot.endTime.split(':');
          let endHours = parseInt(hours);
          if (endHours === 12 && timeSlot.endTime.includes('AM')) {
            endHours = 0; // Midnight
          } else if (timeSlot.endTime.includes('PM') && endHours !== 12) {
            endHours += 12; // Convert to 24-hour format
          }
          const end = new Date(date.getFullYear(), date.getMonth(), date.getDate(), endHours, parseInt(minutes));
          if (start.toISOString() !== end.toISOString()) {
            this.events.push({
              start: start, // getHours().toString().padStart(2, '0') + ':' + start.getMinutes().toString().padStart(2, '0'),
              end: end, // .getHours().toString().padStart(2, '0') + ':' + end.getMinutes().toString().padStart(2, '0'),
              title: this.formatTime2(start) + ' to ' + this.formatTime2(end),
              allDay: false
            });
          }
        });
      });
    }
  }
  getShortDay(dayName: string) {
    return days.find(day => day.name === dayName)?.short;
  }
  formatTime1(hours: number, minutes: number) {
    let ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // Handle midnight
    return hours.toString().padStart(2, '0') + ':' + minutes.toString().padStart(2, '0') + ' ' + ampm;
  }
  formatTime2(date: Date) {
    let hours = date.getHours();
    let minutes = date.getMinutes();
    let ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // Handle midnight
    return hours.toString().padStart(2, '0') + ':' + minutes.toString().padStart(2, '0') + ' ' + ampm;
  }

  checkPreviousToTime(data: any, index: any) {
    let temp = this.getFromarrayControls(data).value
    temp.forEach((val: any, ind: any) => {
      if (ind == index - 1) {
        if (this.isTimeGreaterThan(val.endTime, temp[index].startTime,)) {
          this.toastService.add({
            severity: 'error',
            summary: 'Invalid time error',
            detail: `Please enter time greater than ${val.endTime}`,
            life: 2500
          });
          this.getFromarrayControls(data).controls[index].get('startTime')?.setValue(null)
        }
      }
    })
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
      return false;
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


}
