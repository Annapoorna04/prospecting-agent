import { Component, EventEmitter, Inject, Input, OnInit, OnDestroy, Output, PLATFORM_ID, SimpleChanges } from '@angular/core';
import { FormArray, FormControl, FormGroup, Validators } from '@angular/forms';
import { CandidateService } from '../../../features/candidate/candidate.service';
import { AvailabilityService } from './weekly-hour.service';
import { MessageService } from 'primeng/api';
import { ISetAvailability } from '../../../features/company/models/company.model';
import { LoadingSpinnerService } from '../../services/loading-spinner.service';
import { DateTime } from 'luxon';
import moment from 'moment';
import 'moment-timezone';
import { CompanyService } from '../../../features/company/services/company.service';
import { isPlatformBrowser } from '@angular/common';
import { NewConversionService } from './new-timeConversion.service';
import { AvailabilityCommunicationService } from '../../services/availability-communication.service';
@Component({
  selector: 'hb-weekly-hours',
  templateUrl: './weekly-hours.component.html',
  styleUrl: './weekly-hours.component.scss',
  providers: [NewConversionService]

})
export class WeeklyHoursComponent implements OnInit, OnDestroy  {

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
  
  // Store API timezone data instead of browser timezone
  private apiTimezoneData: { timeZoneName?: string; utcOffset?: string } = {};
  currentTiemZone: string = 'UTC'; // Will be updated with API timezone data

  // Timezone mapping for common timezone names to IANA identifiers
  private timezoneMapping: { [key: string]: string } = {
    'India Standard Time': 'Asia/Kolkata',
    'Eastern Standard Time': 'America/New_York',
    'Central Standard Time': 'America/Chicago',
    'Mountain Standard Time': 'America/Denver',
    'Pacific Standard Time': 'America/Los_Angeles',
    'UTC': 'UTC',
    'GMT': 'GMT'
  };
  isCompanyUser = false
  currentDate: Date = new Date();
  constructor(public availabilitySrvc: AvailabilityService,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private candidateService: CandidateService,
    public companySerice: CompanyService,
    private converisonSrvc: NewConversionService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private availabilityCommunicationService: AvailabilityCommunicationService,

  ) {
    // Remove browser timezone initialization - will be set from API
    this.currentDate = new Date();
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

  // Time slot options for the grid (24-hour format)
  timeSlotOptions = [
    { value: '00:00-01:00', label: '00:00-01:00' },
    { value: '01:00-02:00', label: '01:00-02:00' },
    { value: '02:00-03:00', label: '02:00-03:00' },
    { value: '03:00-04:00', label: '03:00-04:00' },
    { value: '04:00-05:00', label: '04:00-05:00' },
    { value: '05:00-06:00', label: '05:00-06:00' },
    { value: '06:00-07:00', label: '06:00-07:00' },
    { value: '07:00-08:00', label: '07:00-08:00' },
    { value: '08:00-09:00', label: '08:00-09:00' },
    { value: '09:00-10:00', label: '09:00-10:00' },
    { value: '10:00-11:00', label: '10:00-11:00' },
    { value: '11:00-12:00', label: '11:00-12:00' },
    { value: '12:00-13:00', label: '12:00-13:00' },
    { value: '13:00-14:00', label: '13:00-14:00' },
    { value: '14:00-15:00', label: '14:00-15:00' },
    { value: '15:00-16:00', label: '15:00-16:00' },
    { value: '16:00-17:00', label: '16:00-17:00' },
    { value: '17:00-18:00', label: '17:00-18:00' },
    { value: '18:00-19:00', label: '18:00-19:00' },
    { value: '19:00-20:00', label: '19:00-20:00' },
    { value: '20:00-21:00', label: '20:00-21:00' },
    { value: '21:00-22:00', label: '21:00-22:00' },
    { value: '22:00-23:00', label: '22:00-23:00' },
    { value: '23:00-24:00', label: '23:00-24:00' }
  ];

  selectedTimeSlots: string[] = [];

  fetchedDateWiseData: any
  fetchedDayWiseDate: any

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

    // Fetch API timezone data first
    this.fetchApiTimezoneData();

    this.weekDaysFormGroup.reset()
    this.timeArray = this.availabilitySrvc.generateTimeArray()
    this.weekDays.forEach(day => {
      this.dayVisibility[day.code] = false; // Initially set to false (collapsed)
    });
    
    // Initialize the weekDaysFormGroup with proper form controls
    this.weekDaysFormGroup = new FormGroup({
      Sunday: new FormControl(false),
      Monday: new FormControl(false),
      Tuesday: new FormControl(false),
      Wednesday: new FormControl(false),
      Thursday: new FormControl(false),
      Friday: new FormControl(false),
      Saturday: new FormControl(false),
    })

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
      this.fetchAvailabilityRedirect()
    } else {
      this.fetchAvailability()
    }
    
    // Subscribe to save availability events from calendar component
    this.subscription = this.availabilityCommunicationService.saveAvailability$.subscribe(() => {
      this.preparePayload();
    });
  }

  /**
   * Fetch API timezone data from getAvailabilityV2
   */
  private fetchApiTimezoneData(): void {
    try {
      // Get login data from localStorage
      const logdata: any = localStorage.getItem('loginData');
      const loginData: any = logdata ? JSON.parse(logdata) : null;
      const userId = loginData?.userID || loginData?.user?.userID;
      
      if (userId) {
        // Get the user's UTC offset and timezone name from API
        this.availabilitySrvc.getCandidateAvailabilityV2(userId, new Date().toISOString().split('T')[0]).subscribe({
          next: (userOffsetData: any) => {
            // Store API timezone data for UI display
            this.apiTimezoneData = {
              timeZoneName: userOffsetData?.data?.timeZoneName,
              utcOffset: userOffsetData?.data?.utcOffset
            };
            
            // Update current timezone with API data
            this.currentTiemZone = this.apiTimezoneData.timeZoneName || 'UTC';
            
            // Set timezone in availability service
            this.availabilitySrvc.setTimezoneFromApi(this.apiTimezoneData);
            
            console.log('Weekly Hours timezone set to:', this.currentTiemZone);
            console.log('User UTC Offset:', this.apiTimezoneData.utcOffset);
          },
          error: (offsetErr: any) => {
            console.error('Error getting user UTC offset:', offsetErr);
            // Fallback to UTC if user offset fails
            this.currentTiemZone = 'UTC';
            this.apiTimezoneData = { timeZoneName: 'UTC', utcOffset: '0' };
            // Set timezone in availability service
            this.availabilitySrvc.setTimezoneFromApi(this.apiTimezoneData);
          }
        });
      } else {
        // Fallback to UTC if no user ID
        this.currentTiemZone = 'UTC';
        this.apiTimezoneData = { timeZoneName: 'UTC', utcOffset: '0' };
        // Set timezone in availability service
        this.availabilitySrvc.setTimezoneFromApi(this.apiTimezoneData);
      }
    } catch (error) {
      console.error('Error fetching API timezone data:', error);
      // Fallback to UTC
      this.currentTiemZone = 'UTC';
      this.apiTimezoneData = { timeZoneName: 'UTC', utcOffset: '0' };
      // Set timezone in availability service
      this.availabilitySrvc.setTimezoneFromApi(this.apiTimezoneData);
    }
  }
  
  private subscription: any;
  
  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
  initialData: any
  fetchAvailability() {
    this.loadingService.showLoading()
    
    // Get login data from localStorage
    const logdata: any = localStorage.getItem('loginData');
    const loginData: any = logdata ? JSON.parse(logdata) : null;
    const userId = loginData?.userID || loginData?.user?.userID;
    
    if (this.isCandidate) {
      this.candidateService.getCandidateAvailability().subscribe({
        next: (data: any) => {
          setTimeout(() => {
            let newDate = JSON.parse(JSON.stringify(data.data))
            this.initialData = JSON.parse(JSON.stringify(data.data.userAvailabilityDateTime))

            this.dateWiseTime = []

            // Process date-specific availability with API timezone data
            data.data.userAvailabilityDateTime.forEach((dat: any) => {
              let formObject = <any>{}
              formObject.date = dat.date
              
              // Convert UTC times to user's timezone using API timezone data
              formObject.data = dat.availabilityTimeDTO.map((timeSlot: any) => {
                if (timeSlot.startTime && timeSlot.endTime) {
                  const localStartTime = this.convertUTCToUserTimezone(timeSlot.startTime, this.apiTimezoneData?.utcOffset || 0);
                  const localEndTime = this.convertUTCToUserTimezone(timeSlot.endTime, this.apiTimezoneData?.utcOffset || 0);
                  
                  return {
                    ...timeSlot,
                    startTime: localStartTime,
                    endTime: localEndTime,
                    utcStartTime: timeSlot.startTime,
                    utcEndTime: timeSlot.endTime
                  };
                }
                return timeSlot;
              });
              
              this.dateWiseTime.push(formObject)
            })
            this.filterDatewiseData()
            this.sortDatewiseTime()

            this.fetchedDateWiseData = JSON.parse(JSON.stringify(this.dateWiseTime))

            // Process weekly availability with API timezone data
            data.data.userAvailabilityDayTime.forEach((dataaa: any) => {
              if (dataaa.day != '') {
                let index = this.weekDays.findIndex(d => d.name === dataaa.day)
                dataaa.availabilityTimeDTO.forEach((innerData: any) => {
                  if (innerData.startTime && innerData.endTime) {
                    // Convert UTC times to user's timezone using API timezone data
                    const localStartTime = this.convertUTCToUserTimezone(innerData.startTime, this.apiTimezoneData?.utcOffset || 0);
                    const localEndTime = this.convertUTCToUserTimezone(innerData.endTime, this.apiTimezoneData?.utcOffset || 0);
                    
                    const timeSlot = {
                      ...innerData,
                      startTime: localStartTime,
                      endTime: localEndTime,
                      utcStartTime: innerData.startTime,
                      utcEndTime: innerData.endTime
                    };
                    
                    this.addData(this.weekDays[index], timeSlot)
                  } else {
                    this.addData(this.weekDays[index], innerData)
                  }
                })
              }
            })

            this.fetchedDayWiseDate = JSON.parse(JSON.stringify(this.weeklyHoursFormGroup.value))

            this.loadingService.hideLoading()
          }, 100)
        },
        error: (err: any) => {
          this.loadingService.hideLoading()
        }
      })
    } else {
      this.availabilitySrvc.getAvailabilityByUser().subscribe({
        next: (data: any) => {
          setTimeout(() => {

            this.dateWiseTime = []
            this.initialData = JSON.parse(JSON.stringify(data.data.userAvailabilityDateTime))

            // Process date-specific availability with API timezone data
            data.data.userAvailabilityDateTime.forEach((dat: any) => {
              let formObject = <any>{}
              formObject.date = dat.date
              
              // Convert UTC times to user's timezone using API timezone data
              formObject.data = dat.availabilityTimeDTO.map((timeSlot: any) => {
                if (timeSlot.startTime && timeSlot.endTime) {
                  const localStartTime = this.convertUTCToUserTimezone(timeSlot.startTime, this.apiTimezoneData?.utcOffset || 0);
                  const localEndTime = this.convertUTCToUserTimezone(timeSlot.endTime, this.apiTimezoneData?.utcOffset || 0);
                  
                  return {
                    ...timeSlot,
                    startTime: localStartTime,
                    endTime: localEndTime,
                    utcStartTime: timeSlot.startTime,
                    utcEndTime: timeSlot.endTime
                  };
                }
                return timeSlot;
              });
              
              this.dateWiseTime.push(formObject)
            })
            this.filterDatewiseData()
            this.sortDatewiseTime()

            this.fetchedDateWiseData = JSON.parse(JSON.stringify(this.dateWiseTime))

            // Process weekly availability with API timezone data
            data.data.userAvailabilityDayTime.forEach((dataaa: any) => {
              if (dataaa.day != '') {
                let index = this.weekDays.findIndex(d => d.name === dataaa.day)
                dataaa.availabilityTimeDTO.forEach((innerData: any) => {
                  if (innerData.startTime && innerData.endTime) {
                    // Convert UTC times to user's timezone using API timezone data
                    const localStartTime = this.convertUTCToUserTimezone(innerData.startTime, this.apiTimezoneData?.utcOffset || 0);
                    const localEndTime = this.convertUTCToUserTimezone(innerData.endTime, this.apiTimezoneData?.utcOffset || 0);
                    
                    const timeSlot = {
                      ...innerData,
                      startTime: localStartTime,
                      endTime: localEndTime,
                      utcStartTime: innerData.startTime,
                      utcEndTime: innerData.endTime
                    };
                    
                    this.addData(this.weekDays[index], timeSlot)
                  } else {
                    this.addData(this.weekDays[index], innerData)
                  }
                })
              }
            })

            this.fetchedDayWiseDate = JSON.parse(JSON.stringify(this.weeklyHoursFormGroup.value))

            this.loadingService.hideLoading()
          }, 100)
        },
        error: (err: any) => {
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
        this.disableSave = false
        setTimeout(() => {

          this.dateWiseTime = []
          this.initialData = JSON.parse(JSON.stringify(data.data.userAvailabilityDateTime))
          
          // Process date-specific availability with API timezone data
          data.data.userAvailabilityDateTime.forEach((dat: any) => {
            let formObject = <any>{}
            formObject.date = dat.date
            
            // Convert UTC times to user's timezone using API timezone data
            formObject.data = dat.availabilityTimeDTO.map((timeSlot: any) => {
              if (timeSlot.startTime && timeSlot.endTime) {
                const localStartTime = this.convertUTCToUserTimezone(timeSlot.startTime, this.apiTimezoneData?.utcOffset || 0);
                const localEndTime = this.convertUTCToUserTimezone(timeSlot.endTime, this.apiTimezoneData?.utcOffset || 0);
                
                return {
                  ...timeSlot,
                  startTime: localStartTime,
                  endTime: localEndTime,
                  utcStartTime: timeSlot.startTime,
                  utcEndTime: timeSlot.endTime
                };
              }
              return timeSlot;
            });
            
            this.dateWiseTime.push(formObject)
          })
          this.filterDatewiseData()
          this.sortDatewiseTime()

          this.fetchedDateWiseData = JSON.parse(JSON.stringify(this.dateWiseTime))

          // Process weekly availability with API timezone data
          data.data.userAvailabilityDayTime.forEach((dataaa: any) => {
            if (dataaa.day != '') {
              let index = this.weekDays.findIndex(d => d.name === dataaa.day)
              dataaa.availabilityTimeDTO.forEach((innerData: any) => {
                if (innerData.startTime && innerData.endTime) {
                  // Convert UTC times to user's timezone using API timezone data
                  const localStartTime = this.convertUTCToUserTimezone(innerData.startTime, this.apiTimezoneData?.utcOffset || 0);
                  const localEndTime = this.convertUTCToUserTimezone(innerData.endTime, this.apiTimezoneData?.utcOffset || 0);
                  
                  const timeSlot = {
                    ...innerData,
                    startTime: localStartTime,
                    endTime: localEndTime,
                    utcStartTime: innerData.startTime,
                    utcEndTime: innerData.endTime
                  };
                  
                  this.addData(this.weekDays[index], timeSlot)
                } else {
                  this.addData(this.weekDays[index], innerData)
                }
              })
            }
          })

          this.fetchedDayWiseDate = JSON.parse(JSON.stringify(this.weeklyHoursFormGroup.value))

          this.loadingService.hideLoading()
        }, 100)
      },
      error: (err: any) => {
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
    
    // Reset all checkboxes when opening the menu
    this.weekDaysFormGroup.reset();
    
    // Disable the current day (can't copy to itself)
    this.weekDaysFormGroup.get(day)?.disable();
  }

  applyChanges(selectedDay: any): void {
    this.activeMenuIndex = -1;

    let newClonedData = JSON.parse(JSON.stringify(this.weekDaysFormGroup.value))
    let dataToInsert = this.weeklyHoursFormGroup.value[selectedDay]
    
    if (dataToInsert && dataToInsert.length > 0) {
      // Get the selected days to copy to
      let selectedDays = Object.keys(newClonedData).filter(day => newClonedData[day] === true);
      
      if (selectedDays.length === 0) {
        this.toastService.add({
          severity: 'warn',
          summary: 'No days selected',
          detail: 'Please select at least one day to copy to',
          life: 2500
        });
        return;
      }
      
      selectedDays.forEach((targetDay: any) => {
        // Clear existing time slots for the target day
        let targetFormArray = this.getFromarrayControls(targetDay);
        if (targetFormArray) {
          targetFormArray.clear();
        }
        
        // Copy time slots to the target day
        dataToInsert.forEach((timeSlot: any) => {
          this.addData({ name: targetDay, code: targetDay.substring(0, 3).toUpperCase() }, timeSlot);
        });
      });
      
      this.toastService.add({
        severity: 'success',
        summary: 'Copy successful',
        detail: `Time slots copied to ${selectedDays.length} day(s)`,
        life: 2500
      });
      
      // Reset the form
      this.weekDaysFormGroup.reset();
      
    } else {
      this.toastService.add({
        severity: 'error',
        summary: 'Data copy error',
        detail: 'No time slots available to copy',
        life: 2500
      });
    }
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
    this.selectedDate = e;
    // Update the selectedDateCalendar array for the save button validation
    if (e && Array.isArray(e)) {
      this.selectedDateCalendar = [...e]; // Create a new array reference
    } else if (e) {
      this.selectedDateCalendar = [e];
    }
    
    // Debug logging
    console.log('Calendar selection changed:', {
      event: e,
      selectedDateCalendar: this.selectedDateCalendar,
      selectedTimeSlots: this.selectedTimeSlots
    });
  }

  onDateCalendarChange(dates: any) {
    this.selectedDateCalendar = dates || [];
    console.log('Date calendar model changed:', {
      dates,
      selectedDateCalendar: this.selectedDateCalendar
    });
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
      // Convert selected time slots to the format expected by the existing logic
      formObject.data = this.selectedTimeSlots.map(timeSlot => {
        const [startTime, endTime] = timeSlot.split('-');
        return { startTime, endTime };
      });
      this.dateWiseTime.push(formObject)
    })

    scheduledData.forEach((dat: any) => {
      let formObject = <any>{}
      formObject.date = dat.date
      formObject.data = dat.availabilityTimeDTO
      this.dateWiseTime.push(formObject)
    })


    this.dateWiseTime.forEach((e: any) => {
      // Use API timezone offset instead of browser timezone
      const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
      const inputDate = new Date(e.date.getTime() + (offsetMinutes * 60000));
      const formattedInputDate = moment(inputDate).tz(this.getIANATimezone(this.apiTimezoneData?.timeZoneName || 'UTC')).format("YYYY-MM-DD");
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
    this.sortDatewiseTime()

    this.selectedDateCalendar = []
    this.selectedDate = new Date()
    this.selectedTimeSlots = []
    this.showCalendar = false
  }

  editDatewiseData(data: any, index: any) {
    this.showCalendar = true
    this.selectedDateCalendar = [new Date(data.date)]
    // Convert existing time slots back to the selection format
    this.selectedTimeSlots = data.data.map((d: any) => `${d.startTime}-${d.endTime}`);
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

    // Add API timezone data to payload
    formObject.timezone = this.apiTimezoneData.timeZoneName || 'UTC';
    formObject.utcOffset = this.apiTimezoneData.utcOffset || '0';

    this.dateWiseTime = this.dateWiseTime.map((e: any) => {
      let fo = { ...e }
      fo.date = this.convertToDateISOString(fo.date)
      return fo
    })

    let temp: any = this.finalPayload(this.dateWiseTime, this.weeklyHoursFormGroup.value, this.fetchedDateWiseData, this.fetchedDayWiseDate)
    formObject.userAvailabilityDateTime = temp?.userAvailabilityDateTime
    formObject.userAvailabilityDayTime = temp?.userAvailabilityDayTime
    formObject.dataChangedToUtc = true
    this.payload.emit(formObject);
  }


  finalPayload(newDateData: any, newDayData: any, initialDateData: any, initialDayData: any) {
    let initialData: any = { userAvailabilityDateTime: initialDateData, userAvailabilityDayTime: [] }
    let finlaData: any = { userAvailabilityDateTime: newDateData, userAvailabilityDayTime: [] }

    // Add null checks to prevent map errors
    if (initialData.userAvailabilityDateTime && Array.isArray(initialData.userAvailabilityDateTime)) {
      initialData.userAvailabilityDateTime = initialData.userAvailabilityDateTime.map((e: any) => {
        let fo = { ...e }
        fo.availabilityTimeDTO = fo.data
        delete fo.data
        return fo
      })
    }

    if (initialDayData && typeof initialDayData === 'object') {
      Object.keys(initialDayData).forEach((val: any) => {
        if (!val.startsWith('avail')) {
          let innerFormObject = <any>{}
          innerFormObject.availabilityTimeDTO = initialDayData[val]
          innerFormObject.day = val
          initialData.userAvailabilityDayTime.push(innerFormObject)
        }
      })
    }

    if (finlaData.userAvailabilityDateTime && Array.isArray(finlaData.userAvailabilityDateTime)) {
      finlaData.userAvailabilityDateTime = finlaData.userAvailabilityDateTime.map((e: any) => {
        let fo = { ...e }
        fo.availabilityTimeDTO = fo.data
        delete fo.data
        return fo
      })
    }

    if (newDayData && typeof newDayData === 'object') {
      Object.keys(newDayData).forEach((val: any) => {
        if (!val.startsWith('avail')) {
          let innerFormObject = <any>{}
          innerFormObject.availabilityTimeDTO = newDayData[val]
          innerFormObject.day = val
          finlaData.userAvailabilityDayTime.push(innerFormObject)
        }
      })
    }

    let finalUtc = this.availabilitySrvc.mergeSameDateDataSet(this.availabilitySrvc.getCurrentTimezoneDateTimeset(finlaData))
    let initialUtc = this.availabilitySrvc.mergeSameDateDataSet(this.availabilitySrvc.getCurrentTimezoneDateTimeset(initialData))

    if (finalUtc.userAvailabilityDateTime && Array.isArray(finalUtc.userAvailabilityDateTime)) {
      finalUtc.userAvailabilityDateTime = finalUtc.userAvailabilityDateTime.filter((e: any) => {
        return !e?.isInterviewScheduled
      })

      finalUtc.userAvailabilityDateTime = finalUtc.userAvailabilityDateTime.filter((e: any) => {
        return e?.availabilityTimeDTO && e?.availabilityTimeDTO.length > 0
      })
    }

    if (finalUtc.userAvailabilityDayTime && Array.isArray(finalUtc.userAvailabilityDayTime)) {
      finalUtc.userAvailabilityDayTime = finalUtc.userAvailabilityDayTime.filter((e: any) => {
        return e?.availabilityTimeDTO && e?.availabilityTimeDTO.length > 0
      })
    }

    if (initialUtc.userAvailabilityDateTime && Array.isArray(initialUtc.userAvailabilityDateTime)) {
      initialUtc.userAvailabilityDateTime = initialUtc.userAvailabilityDateTime.filter((e: any) => {
        return e?.availabilityTimeDTO && e?.availabilityTimeDTO.length > 0
      })
    }

    if (initialUtc.userAvailabilityDayTime && Array.isArray(initialUtc.userAvailabilityDayTime)) {
      initialUtc.userAvailabilityDayTime = initialUtc.userAvailabilityDayTime.filter((e: any) => {
        return e?.availabilityTimeDTO && e?.availabilityTimeDTO.length > 0
      })
    }

    let filteredData = this.converisonSrvc.adjustAvailabilityData(initialUtc, finalUtc)

    if (filteredData.userAvailabilityDateTime && Array.isArray(filteredData.userAvailabilityDateTime)) {
      filteredData.userAvailabilityDateTime = filteredData.userAvailabilityDateTime.map((e: any) => {
        let fo = { ...e }
        fo.date = this.convertToDateISOString(e?.date)
        return fo
      })
    }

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

  // Convert timezone name to IANA format
  getIANATimezone(timezoneName: string): string {
    if (!timezoneName) return 'UTC';
    
    // Check if it's already an IANA identifier
    if (timezoneName.includes('/')) {
      return timezoneName;
    }
    
    // Map common timezone names to IANA identifiers
    return this.timezoneMapping[timezoneName] || 'UTC';
  }

  /**
   * Convert UTC offset string to minutes
   * @param offset - UTC offset string (e.g., "+05:30", "-05:30")
   * @returns Offset in minutes
   */
  private offsetToMin(offset: string | number | null | undefined): number {
    if (typeof offset === 'number' && isFinite(offset)) return offset;
    if (!offset) return 0;
    const s = String(offset).replace(/^UTC/i, '').trim();
    const m = s.match(/^([+-])?(\d{1,2})(?::?(\d{2}))?$/);
    if (!m) throw new Error(`Bad utcOffset: ${s}`);
    const sign = m[1] === '-' ? -1 : 1;
    const hh = parseInt(m[2] || '0', 10);
    const mm = parseInt(m[3] || '0', 10);
    return sign * (hh * 60 + mm);
  }

  /**
   * Convert UTC time to user's timezone using API timezone offset
   * @param utcTime - UTC time in any format
   * @param userUtcOffset - User's UTC offset from API
   * @returns Local time in user's timezone
   */
  convertUTCToUserTimezone(utcTime: string, userUtcOffset: string | number): string {
    try {
      // Convert UTC offset string to minutes
      let offsetMinutes = 0;
      if (typeof userUtcOffset === 'string') {
        const match = userUtcOffset.match(/^([+-])(\d{1,2}):(\d{2})$/);
        if (match) {
          const [_, sign, hours, minutes] = match;
          offsetMinutes = parseInt(hours) * 60 + parseInt(minutes);
          if (sign === '-') offsetMinutes = -offsetMinutes;
        }
      } else {
        offsetMinutes = userUtcOffset;
      }
      
      // Normalize time to 24-hour format first
      const normalizedTime = this.normalizeTimeTo24Hour(utcTime);
      const [hours, minutes] = normalizedTime.split(':').map(Number);
      
      // Create a UTC date object with the time
      const utcDateTime = new Date();
      utcDateTime.setUTCHours(hours, minutes, 0, 0);
      
      // Convert to user's timezone using the offset
      const userTime = new Date(utcDateTime.getTime() + (offsetMinutes * 60000));
      
      // Return in 24hr format
      return userTime.toTimeString().substring(0, 5);
      
    } catch (error) {
      console.error('Error converting UTC time to user timezone:', error);
      return utcTime || '00:00';
    }
  }

  /**
   * Convert local time to UTC time using API timezone offset
   * @param localTime - Local time in any format
   * @param date - Date for the time slot
   * @returns UTC time in 24hr format
   */
  convertLocalTimeToUTC(localTime: string, date: Date): string {
    try {
      let hourNum: number, minuteNum: number;
      
      // Handle 12-hour format with AM/PM first
      if (localTime.includes('AM') || localTime.includes('PM')) {
        const match = localTime.match(/(\d+):(\d+) (AM|PM)/);
        if (match) {
          const [hours, minutes, period] = match.slice(1);
          hourNum = parseInt(hours);
          minuteNum = parseInt(minutes);
          
          // Convert to 24-hour format
          if (period === 'PM' && hourNum < 12) {
            hourNum += 12;
          } else if (period === 'AM' && hourNum === 12) {
            hourNum = 0;
          }
        } else {
          console.warn('Unable to parse 12-hour time format in convertLocalTimeToUTC:', localTime);
          return localTime || '00:00';
        }
      } else {
        // Handle 24-hour format
        if (localTime.includes(':')) {
          const [hours, minutes] = localTime.split(':').map(Number);
          hourNum = hours;
          minuteNum = minutes;
          
          if (isNaN(hourNum) || isNaN(minuteNum) || hourNum < 0 || hourNum > 23 || minuteNum < 0 || minuteNum > 59) {
            console.warn('Invalid 24-hour time format in convertLocalTimeToUTC:', localTime);
            return localTime || '00:00';
          }
        } else {
          console.warn('Unable to parse time format in convertLocalTimeToUTC:', localTime);
          return localTime || '00:00';
        }
      }

      // Create a date object with the local time
      const localDateTime = new Date(date);
      localDateTime.setHours(hourNum, minuteNum, 0, 0);
      
      // Validate the created date
      if (isNaN(localDateTime.getTime())) {
        console.warn('Invalid date created in convertLocalTimeToUTC:', localDateTime);
        return localTime;
      }
      
      // Convert to UTC using API timezone offset instead of browser timezone
      const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
      const utcTime = new Date(localDateTime.getTime() - (offsetMinutes * 60000));
      
      // Validate UTC time
      if (isNaN(utcTime.getTime())) {
        console.warn('Invalid UTC time created in convertLocalTimeToUTC:', utcTime);
        return localTime;
      }
      
      // Return in 24hr format
      return utcTime.toISOString().substring(11, 16);
    } catch (error) {
      console.error('Error converting local time to UTC:', error);
      return localTime || '00:00';
    }
  }

  /**
   * Normalize time to 24-hour format
   * @param time - Time string in any format
   * @returns Normalized time in 24hr format
   */
  normalizeTimeTo24Hour(time: string): string {
    if (!time) return '00:00';
    
    try {
      // Handle 12-hour format with AM/PM
      if (time.includes('AM') || time.includes('PM')) {
        const match = time.match(/(\d+):(\d+) (AM|PM)/);
        if (match) {
          const [hours, minutes, period] = match.slice(1);
          let hourNum = parseInt(hours);
          const minuteNum = parseInt(minutes);
          
          // Convert to 24-hour format
          if (period === 'PM' && hourNum < 12) {
            hourNum += 12;
          } else if (period === 'AM' && hourNum === 12) {
            hourNum = 0;
          }
          
          return `${hourNum.toString().padStart(2, '0')}:${minuteNum.toString().padStart(2, '0')}`;
        }
      }
      
      // Handle 24-hour format
      if (time.includes(':')) {
        const [hours, minutes] = time.split(':');
        const hourNum = parseInt(hours);
        const minuteNum = parseInt(minutes);
        
        if (hourNum >= 0 && hourNum <= 23 && minuteNum >= 0 && minuteNum <= 59) {
          return `${hourNum.toString().padStart(2, '0')}:${minuteNum.toString().padStart(2, '0')}`;
        }
      }
      
      return '00:00';
    } catch (error) {
      console.error('Error normalizing time to 24-hour format:', error);
      return '00:00';
    }
  }

  /**
   * Format time for display (ensures 24hr format)
   * @param time - Time string
   * @returns Formatted time in 24hr format
   */
  formatTimeForDisplay(time: string): string {
    if (!time) return '';
    
    try {
      // Handle 12-hour format with AM/PM first
      if (time.includes('AM') || time.includes('PM')) {
        const match = time.match(/(\d+):(\d+) (AM|PM)/);
        if (match) {
          const [hours, minutes, period] = match.slice(1);
          let hourNum = parseInt(hours);
          const minuteNum = parseInt(minutes);
          
          // Convert to 24-hour format
          if (period === 'PM' && hourNum < 12) {
            hourNum += 12;
          } else if (period === 'AM' && hourNum === 12) {
            hourNum = 0;
          }
          
          return `${hourNum.toString().padStart(2, '0')}:${minuteNum.toString().padStart(2, '0')}`;
        }
      }
      
      // Handle 24-hour format
      if (time.includes(':')) {
        const [hours, minutes] = time.split(':');
        const hourNum = parseInt(hours);
        const minuteNum = parseInt(minutes);
        
        // Ensure 24hr format
        if (hourNum >= 0 && hourNum <= 23 && minuteNum >= 0 && minuteNum <= 59) {
          return `${hourNum.toString().padStart(2, '0')}:${minuteNum.toString().padStart(2, '0')}`;
        }
      }
      
      return time;
    } catch (error) {
      console.error('Error formatting time for display:', error);
      return time;
    }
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



  hasUnsavedChanges(): boolean {
    if (!this.weeklyHoursFormGroup) {
      return false;
    }

    let formObject: any = {}
    let loginData: any = localStorage.getItem('loginData')
    if (loginData) {
      loginData = JSON.parse(loginData)
    }
    formObject.userId = loginData?.userID;
    formObject.createdBy = loginData?.email

    this.dateWiseTime = this.dateWiseTime.map((e: any) => {
      let fo = { ...e }
      fo.date = this.convertToDateISOString(fo.date)
      return fo
    })
    
    // Add safety checks to prevent undefined errors
    const safeFetchedDateWiseData = this.fetchedDateWiseData || [];
    const safeFetchedDayWiseDate = this.fetchedDayWiseDate || {};
    
    let temp: any = this.finalPayload(this.dateWiseTime, this.weeklyHoursFormGroup.value, safeFetchedDateWiseData, safeFetchedDayWiseDate)
    formObject.userAvailabilityDateTime = temp?.userAvailabilityDateTime || []
    formObject.userAvailabilityDayTime = temp?.userAvailabilityDayTime || []
    formObject.dataChangedToUtc = true
    
    if(formObject.userAvailabilityDateTime.length > 0 || formObject.userAvailabilityDayTime.length > 0){
      return true
    } else {
      return false;
    }
  }

  // Time slot selection methods
  isTimeSlotSelected(timeSlot: any): boolean {
    return this.selectedTimeSlots.includes(timeSlot.value);
  }

  toggleTimeSlot(timeSlot: any): void {
    const index = this.selectedTimeSlots.indexOf(timeSlot.value);
    if (index > -1) {
      this.selectedTimeSlots.splice(index, 1);
    } else {
      this.selectedTimeSlots.push(timeSlot.value);
    }
    
    // Debug logging
    console.log('Time slot toggled:', {
      timeSlot: timeSlot.value,
      selectedTimeSlots: this.selectedTimeSlots,
      selectedDateCalendar: this.selectedDateCalendar
    });
  }

  // Check if save button should be enabled
  get isSaveButtonEnabled(): boolean {
    const hasDates = this.selectedDateCalendar.length > 0;
    const hasTimeSlots = this.selectedTimeSlots.length > 0;
    
    // Debug logging
    console.log('Save button validation:', {
      selectedDateCalendar: this.selectedDateCalendar,
      selectedTimeSlots: this.selectedTimeSlots,
      hasDates,
      hasTimeSlots,
      result: hasDates && hasTimeSlots
    });
    
    return hasDates && hasTimeSlots;
  }

  // Check if there's saved availability data
  hasSavedAvailability(): boolean {
    // Only show year if there are actual saved time slots with data
    if (!this.dateWiseTime || this.dateWiseTime.length === 0) {
      console.log('No dateWiseTime data');
      return false;
    }
    
    // Check if we have any real saved data with time slots
    const hasRealData = this.dateWiseTime.some(item => 
      item.data && 
      Array.isArray(item.data) && 
      item.data.length > 0 && 
      item.data.some((slot: any) => 
        slot.startTime && 
        slot.endTime && 
        slot.startTime.trim() !== '' && 
        slot.endTime.trim() !== ''
      )
    );
    
    console.log('hasSavedAvailability check:', {
      dateWiseTime: this.dateWiseTime,
      hasRealData: hasRealData
    });
    
    // Only show year if we have real saved data
    return hasRealData;
  }

  // Get current year from saved availability data
  getCurrentYear(): number {
    if (this.hasSavedAvailability()) {
      // Get the first date that has actual time slots and extract the year
      const firstValidDate = this.dateWiseTime.find(item => item.data && item.data.length > 0);
      if (firstValidDate) {
        const date = new Date(firstValidDate.date);
        return date.getFullYear();
      }
    }
    // Don't show year if no saved availability
    return 0;
  }

}
