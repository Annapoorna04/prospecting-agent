import { Component, signal, ChangeDetectorRef, OnInit, PLATFORM_ID, Inject, ViewChild, Input, SimpleChanges, Renderer2, NgZone, ElementRef, EventEmitter, Output, QueryList, ViewChildren } from '@angular/core';
import { CalendarOptions, DateSelectArg, EventApi, EventClickArg, EventInput } from '@fullcalendar/core';
import interactionPlugin from '@fullcalendar/interaction';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import { isPlatformBrowser } from '@angular/common';
import { createEventId } from './event-utils';
import { RRule, RRuleSet } from 'rrule';
import rrulePlugin from '@fullcalendar/rrule';
import { FullCalendarComponent } from '@fullcalendar/angular';
import { Menu } from 'primeng/menu';
import { MessageService } from 'primeng/api';
import { FormArray, FormControl, FormGroup, Validators } from '@angular/forms';
import { CandidateService } from '../../../features/candidate/candidate.service';
import { LoadingSpinnerService } from '../../services/loading-spinner.service';
import { AvailabilityService } from '../weekly-hours/weekly-hour.service';
import { ISetAvailability } from '../../../features/company/models/company.model';
import moment from 'moment';
import { ActivatedRoute } from '@angular/router';
import { CompanyService } from '../../../features/company/services/company.service';
import { NewCalendarConversionService } from './newCalendarConversion.service';
import { NewConversionService } from '../weekly-hours/new-timeConversion.service';

interface AvailabilityTimeDTO {
  startTime: string;
  endTime: string;
}

interface UserAvailabilityDayTime {
  day: string;
  availabilityTimeDTO: AvailabilityTimeDTO[];
}

interface UserAvailabilityDateTime {
  date: string;
  availabilityTimeDTO: AvailabilityTimeDTO[];
}

interface CustomRRuleOptions {
  freq: string;
  byweekday: string[];
  dtstart: string;
  until: string;
}


@Component({
  selector: 'hb-calendar-new',
  templateUrl: './calendar-new.component.html',
  styleUrls: ['./calendar-new.component.scss'],
  providers: [NewCalendarConversionService, NewConversionService]

})
export class CalendarNewComponent implements OnInit {


  @Input() inputData: any
  @Output() payload: EventEmitter<ISetAvailability> = new EventEmitter<ISetAvailability>();
  @Output() currentStatus: EventEmitter<any> = new EventEmitter<any>();
  @Input() apiCallMade: boolean = false
  @Input() fromRedirection: boolean = false
  @Input() token: any = null
  @Input() isCandidate: boolean = false
  showDateAvailability = false
  showWeekAvailability = false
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

  daysItems = [
    { index: 0, label: 'Sunday', checked: false },
    { index: 1, label: 'Monday', checked: false },
    { index: 2, label: 'Tuesday', checked: false },
    { index: 3, label: 'Wednesday', checked: false },
    { index: 4, label: 'Thursday', checked: false },
    { index: 5, label: 'Friday', checked: false },
    { index: 6, label: 'Saturday', checked: false },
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



  @ViewChild('calendar') calendarComponent!: FullCalendarComponent;
  @ViewChild('sortOptions') sortOptions!: Menu
  @Input() render: any = true

  showCalendar = false;
  calendarVisible = signal(true);
  selectedStartDate: any;
  selectedEndDate: any;

  userAvailabilityDayTime: UserAvailabilityDayTime[] = [
  ];

  userAvailabilityDateTime: UserAvailabilityDateTime[] = [
  ];

  years: number[] = [2022, 2023, 2024]; // Populate with relevant years
  months: string[] = [
    'January', 'February', 'March', 'April',
    'May', 'June', 'July', 'August',
    'September', 'October', 'November', 'December'
  ];

  selectedYear: number = new Date().getFullYear();
  selectedMonth: number = new Date().getMonth() + 1;

  calendarOptions = signal<CalendarOptions>({
    plugins: [
      interactionPlugin,
      dayGridPlugin,
      timeGridPlugin,
      rrulePlugin
    ],
    headerToolbar: {
      right: 'prev,next today',
      center: 'title',
      left: '',
    },
    initialView: 'dayGridMonth',
    initialEvents: [],
    weekends: true,
    editable: true,
    selectable: true,
    selectMirror: true,
    dayMaxEvents: 3,
    select: this.handleDateSelect.bind(this),
    eventClick: this.handleEventClick.bind(this),
    eventsSet: this.handleEvents.bind(this),
    datesSet: this.handleDatesSet.bind(this),
    buttonText: {
      today: 'Today',
      month: 'Month',
      week: 'Week',
      day: 'Day',
      list: 'List',
      prevYear: 'Previous Year',
      nextYear: 'Next Year',
    },
    allDaySlot: false
  });

  currentEvents = signal<EventInput[]>([]);
  isCompanyUser = false
  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private changeDetector: ChangeDetectorRef,
    private renderer: Renderer2,
    private ngZone: NgZone,
    private availabilitySrvc: AvailabilityService,
    private elementRef: ElementRef,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService,
    private activatedRoute: ActivatedRoute,
    private candidateService: CandidateService,
    public companySerice: CompanyService,
    private converisonSrvc: NewConversionService,
    private conversionSrvc: NewCalendarConversionService
  ) {
    if (isPlatformBrowser(this.platformId)) {
      let data: any = localStorage.getItem('loginData');
      if (data) {
        data = JSON.parse(data);
        if (data?.companyID) {
          this.isCompanyUser = true
        }
      }
    }

  }
  initialData: any
  paramsData: any
  data12: any
  ngOnInit(): void {
    this.setDateLimits()

    if (this.inputData?.data12) {
      let stringify = JSON.stringify(this.inputData?.data12)
      if (stringify) {
        this.data12 = JSON.parse(stringify)
      }

      this.inputData = this.inputData?.data

      console.log(this.inputData);
      ////console.log(this.data12);

      this.userAvailabilityDayTime = this.inputData?.userAvailabilityDayTime
      this.userAvailabilityDateTime = this.inputData?.userAvailabilityDateTime

      this.activatedRoute.queryParams.subscribe((e: any) => {
        if (e?.month) {
          // ////console.log(e);
          this.paramsData = e
        }
      })

      if (this.userAvailabilityDateTime) {
        let userStringify = JSON.stringify(this.userAvailabilityDateTime)
        if (userStringify) {
          this.initialData = JSON.parse(userStringify)
        }
      }
      this.userAvailabilityDateTime = this.inputData?.userAvailabilityDateTime
      this.showCalendar = true;
      this.currentTiemZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

      this.calendarOptions.update((options) => ({
        ...options,
        initialEvents: this.convertAvailabilityToEvents(),
        dayCellDidMount: this.dayCellDidMount.bind(this)

      }));

      this.weekDaysFormGroup.reset()
      this.timeArray = this.availabilitySrvc.generateTimeArray()
      this.weekDays.forEach(day => {
        this.dayVisibility[day.code] = false; // Initially set to false (collapsed)
      });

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

      // if (this.fromRedirection) {
      //   this.fetchAvailabilityRedirect()
      // } else {
      this.fetchAvailability()
      // }
    }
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



  ngAfterViewInit() {
    // ////console.log('here', this.paramsData);
    if (this.paramsData?.month) {
      let month = this.paramsData?.month < 10 ? '0' + `${this.paramsData?.month}` : this.paramsData?.month
      let date = `${this.paramsData.year}-${month}-01`
      // ////console.log(date);

      this.calendarComponent.getApi().changeView('dayGridMonth', date);
    }
  }

  dayMap: any = {
    'Sunday': RRule.SU,
    'Monday': RRule.MO,
    'Tuesday': RRule.TU,
    'Wednesday': RRule.WE,
    'Thursday': RRule.TH,
    'Friday': RRule.FR,
    'Saturday': RRule.SA
  };

  rruleMap: any = {
    'Sunday': 'su',
    'Monday': 'mo',
    'Tuesday': 'tu',
    'Wednesday': 'we',
    'Thursday': 'th',
    'Friday': 'fr',
    'Saturday': 'sa'
  };

  convertToStartOfDay(dateString: string): string {
    const date = new Date(dateString);
    const startOfDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
    return startOfDay.toISOString();
  }

  parseTimeString(timeString: string): { hours: number, minutes: number } {
    const [time, modifier] = timeString.split(/[:\s]/);
    let [hours, minutes] = time.split(':').map(Number);

    if (modifier === 'PM' && hours < 12) {
      hours += 12;
    }

    if (modifier === 'AM' && hours === 12) {
      hours = 0;
    }

    return { hours, minutes };
  }

  convertAvailabilityToEvents(val?: any): EventInput[] {
    const events: EventInput[] = [];


    if (val === "fetchWeekend") {
      this.userAvailabilityDayTime?.forEach(dayAvailability => {
        const day = this.dayMap[dayAvailability.day];
        // ////console.log(day);

        if (day !== undefined) {
          dayAvailability.availabilityTimeDTO.forEach((timeSlot: AvailabilityTimeDTO) => {
            const eventTitle = `Week: ${timeSlot.startTime} - ${timeSlot.endTime}`;
            const rruleset = new RRuleSet();

            const untilDate = new Date(Date.UTC(
              this.selectedEndDate.getFullYear(),
              this.selectedEndDate.getMonth(),
              this.selectedEndDate.getDate(),
              23, 59, 59
            ));
            untilDate.setUTCDate(untilDate.getUTCDate() - 1);

            rruleset.rrule(new RRule({
              freq: RRule.WEEKLY,
              byweekday: [day],
              dtstart: new Date(Date.UTC(
                this.selectedStartDate.getFullYear(),
                this.selectedStartDate.getMonth(),
                this.selectedStartDate.getDate(),
              )),
              until: untilDate
            }));

            this.userAvailabilityDateTime.forEach(dateAvailability => {
              const exdate = new Date(dateAvailability.date);
              rruleset.exdate(new Date(Date.UTC(
                exdate.getFullYear(),
                exdate.getMonth(),
                exdate.getDate(),
                0, 0, 0
              )));
            });

            this.data12.forEach((data: any) => {
              if (data.availabilityTimeDTO.length == 1) {
                const exdate = new Date(data.date);
                rruleset.exdate(new Date(Date.UTC(
                  exdate.getFullYear(),
                  exdate.getMonth(),
                  exdate.getDate(),
                  0, 0, 0
                )));
              }
            });

            events.push({
              id: createEventId(),
              title: eventTitle,
              rrule: rruleset.toString(),
              allDay: false,
            });
          });
        }
      });
    }




    // For date-specific availability
    this.userAvailabilityDateTime?.forEach((dateAvailability: any) => {
      const date = new Date(dateAvailability.date);

      let utcStartDate = new Date(Date.UTC(2000, 0, 1)).toISOString(); // January 1, 2000, at 00:00:00 UTC
      let utcEndDate = new Date(Date.UTC(2100, 11, 31, 23, 59, 59)).toISOString(); // December 31, 2100, at 23:59:59 UTC
      if (this.selectedStartDate) {
        utcStartDate = new Date(this.selectedStartDate).toISOString();
      }

      if (this.selectedEndDate) {
        utcEndDate = new Date(this.selectedEndDate).toISOString();
      }

      // Check if the event date is within the selected date range
      if (date >= new Date(utcStartDate) && date <= new Date(utcEndDate)) {
        dateAvailability.availabilityTimeDTO.forEach((timeSlot: any) => {
          const startDateTime = this.getDateTimeForDate(date, timeSlot.startTime);
          const endDateTime = this.getDateTimeForDate(date, timeSlot.endTime);
          const eventTitle = `Avail: ${timeSlot.startTime}-${timeSlot.endTime}` + `${this.checkForScheduledInterview(date, { startTime: timeSlot.startTime, endTime: timeSlot.endTime }) ? ' Interview' : ''}`;
          events.push({
            id: createEventId(),
            title: eventTitle,
            start: startDateTime,
            end: endDateTime,
            allDay: false
          });
        });
      }
    });

    // events.sort((a: any, b: any) => {
    //   const titleA = a.title.toLowerCase();
    //   const titleB = b.title.toLowerCase();

    //   if (titleA.startsWith('week:') && titleB.startsWith('week:')) {
    //     // Extract start times from titles
    //     const timeRegex = /(\d{1,2}:\d{2} [ap]m)/; // Match "HH:MM AM/PM"
    //     const matchA = titleA.match(timeRegex);
    //     const matchB = titleB.match(timeRegex);

    //     if (matchA && matchB) {
    //       const startTimeA = this.convertTo24Hour(matchA[1]); // Convert to 24-hour format
    //       const startTimeB = this.convertTo24Hour(matchB[1]);

    //       // Compare times
    //       if (startTimeA < startTimeB) {
    //         return 1;
    //       } else if (startTimeA > startTimeB) {
    //         return -1;
    //       } else {
    //         return 0;
    //       }
    //     }
    //   }

    //   return 0; // Default to no change in order if times are not matched
    // });


    //console.log({ events });

    return events;
  }

  convertTo24Hour(time12h: string): string {
    const [time, period] = time12h.split(' ');
    let [hours, minutes]: any = time.split(':');
    hours = parseInt(hours, 10);

    if (period.toLowerCase() === 'pm' && hours < 12) {
      hours += 12;
    } else if (period.toLowerCase() === 'am' && hours === 12) {
      hours = 0;
    }

    return `${hours.toString().padStart(2, '0')}:${minutes}`;
  }



  getDatesFromRRule(rrule: any): Date[] {
    const rule = new RRule(rrule);
    return rule.all();
  }

  adjustDate(dateStr: string, days: number): string {
    const date = new Date(dateStr);
    date.setDate(date.getDate() + days);
    return date.toISOString().split('T')[0]; // Return the date part in 'YYYY-MM-DD' format
  }
  viewChangeInProgress: any
  renderType: any = "dayGridMonth"
  currentActiveYear: any
  currentActiveMonth: any
  async handleDatesSet(e: any) {

    // ////console.log(e?.startStr);
    // ////console.log(e?.endStr);


    this.selectedStartDate = e?.startStr;
    this.selectedEndDate = e?.endStr;

    // ////console.log(this.selectedStartDate);
    // ////console.log(this.selectedEndDate);

    const startDate = new Date(this.selectedStartDate);
    const endDate = new Date(this.selectedEndDate);
    const startMonth = startDate.getMonth();
    const startYear = startDate.getFullYear();



    let newMonth = startMonth
    let newYear = startYear;

    if (startDate.getDate() !== 1) {
      newMonth += 1;
      if (newMonth === 12) {
        newMonth = 0; // January (0-indexed)
        newYear += 1;
      }
    }

    this.currentActiveMonth = newMonth + 1
    this.currentActiveYear = newYear

    const currentDate = e.start; // start date of the current view
    const today = new Date();

    console.log('Current Date:', currentDate);
    console.log('Today:', today);

    setTimeout(() => {
      // Disable/Enable Previous button
      const prevButton: any = document.querySelector('.fc-prev-button');

      // Disable the Previous button if the calendar is showing the current month
      console.log(this.currentActiveYear);
      console.log(today.getFullYear());
      console.log(this.currentActiveMonth);
      console.log(today.getMonth());

      if (
        this.currentActiveYear === today.getFullYear() &&
        this.currentActiveMonth === today.getMonth() + 1
      ) {
        prevButton.setAttribute('disabled', 'true');
        console.log('Disabling previous button');
      } else {
        prevButton.removeAttribute('disabled');
        console.log('Enabling previous button');
      }

      // Disable/Enable Next button
      const threeMonthsLater = new Date(today.getFullYear(), today.getMonth() + 3, 0);
      const nextButton: any = document.querySelector('.fc-next-button');

      if (currentDate >= threeMonthsLater) {
        nextButton.setAttribute('disabled', 'true');
        console.log('Disabling next button');
      } else {
        nextButton.removeAttribute('disabled');
        console.log('Enabling next button');
      }
    }, 0);

    this.renderType = e?.view?.type
    if (e?.view?.type == "dayGridMonth") {
      this.selectedStartDate = new Date(newYear, newMonth, 1).toISOString();
      this.selectedEndDate = new Date(newYear, newMonth + 1, 0).toISOString();
      this.selectedStartDate = this.convertDate(this.selectedStartDate);
      this.selectedEndDate = this.convertDate(this.selectedEndDate, 1);

      if (!this.viewChangeInProgress) {
        this.loadingService.showLoading()
        this.viewChangeInProgress = true;
        this.calendarComponent.getApi().changeView('timeGridWeek');
        setTimeout(() => {
          this.calendarComponent.getApi().changeView('dayGridMonth');
          this.viewChangeInProgress = false;
          this.loadingService.hideLoading()

        }, 0);
      }
    }
    else {
      this.selectedStartDate = this.convertDate(this.selectedStartDate);
      this.selectedEndDate = this.convertDate(this.selectedEndDate);
    }

    const prevYearText = newYear - 1; // Calculate the previous year
    const nextYearText = newYear + 1; // Calculate the next year

    this.calendarOptions.update((options) => ({
      ...options,
      buttonText: {
        today: 'Today',
        month: 'Month',
        week: 'Week',
        day: 'Day',
        list: 'List',
        prevYear: `<< ${prevYearText}`,
        nextYear: `${nextYearText} >>`
      },
      events: this.convertAvailabilityToEvents("fetchWeekend"),
      dayCellDidMount: this.dayCellDidMount.bind(this)
    }));

    this.changeDetector.detectChanges();
    this.forceRerenderCalendar();
  }


  convertDate(dat: any, additionalDat?: any) {
    const originalDate = new Date(dat);
    const nextDayDate = new Date(originalDate);
    if (additionalDat) {
      nextDayDate.setDate(nextDayDate.getDate() + additionalDat);
    }
    nextDayDate.setHours(0, 0, 0, 0);
    return nextDayDate
  }

  handleEditButtonClick() {
  }

  filterAvail(text: any) {
    let temp = text.split(" ");
    if (temp[0] == "Avail:" || temp[0] == "Week:") {
      temp.splice(0, 1);
    }
    temp = temp.join(" ")
    if (temp.endsWith('Interview')) {
      temp = temp.replace(' Interview', '')
    }
    return temp;
  }

  checkInterview(text: any) {
    if (text.endsWith('Interview')) {
      return true
    }
    return false
  }



  getDayAbbreviation(day: string): string | undefined {
    const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const daysOfWeekAbbreviation = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
    const index = daysOfWeek.indexOf(day);
    if (index !== -1) {
      return daysOfWeekAbbreviation[index];
    }
    return undefined;
  }

  getDateTimeForWeekday(dayIndex: number, time: string): string {
    const today = new Date();
    const currentDayIndex = today.getDay();
    const daysToAdd = (dayIndex - currentDayIndex + 7) % 7;
    const date = new Date(today);
    date.setDate(today.getDate() + daysToAdd);
    return this.combineDateTime(date, time);
  }

  getDateTimeForDate(date: Date, time: string): string {
    return this.combineDateTime(date, time);
  }

  combineDateTime(date: Date, time: string): string {
    const match = time.match(/(\d+):(\d+) (AM|PM)/);
    if (match) {
      const [hours, minutes, period] = match.slice(1);
      const adjustedHours = (period === 'PM' ? (parseInt(hours) % 12) + 12 : parseInt(hours) % 12);
      date.setHours(adjustedHours, parseInt(minutes), 0, 0);
      return date.toISOString();
    } else {
      throw new Error(`Invalid time format: ${time}`);
    }
  }

  handleCalendarToggle() {
    this.calendarVisible.update((bool) => !bool);
    this.renderCalendar();
  }

  handleWeekendsToggle() {
    this.calendarOptions.update((options) => ({
      ...options,
      weekends: !options.weekends,
      dayCellDidMount: this.dayCellDidMount.bind(this)

    }));
  }

  handleDateSelect(selectInfo: DateSelectArg) {
    // ////console.log("handle select", selectInfo);
    const title = prompt('Please enter a new title for your event');
    const calendarApi = selectInfo.view.calendar;

    calendarApi.unselect();

    if (title) {
      calendarApi.addEvent({
        id: createEventId(),
        title,
        start: selectInfo.startStr,
        end: selectInfo.endStr,
        allDay: selectInfo.allDay
      });
    }
  }

  handleEventClick(clickInfo: EventClickArg) {
    // ////console.log("handle event click", clickInfo);
    // if (confirm(`Are you sure you want to delete the event '${clickInfo.event.title}'`)) {
    //   clickInfo.event.remove();
    // }
  }

  handleEvents(events: EventApi[]) {
    const eventInputs: EventInput[] = events.map(event => ({
      id: event.id,
      title: event.title.split(':')[1].trim(),
      start: event.start || new Date(),
      end: event.end || new Date(),
      allDay: event.allDay || false,
    }));
    this.currentEvents.set(eventInputs);

    this.changeDetector.detectChanges();
    this.forceRerenderCalendar()

    this.render = false
  }

  currentTiemZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  initialDate: any
  @ViewChild('calendar') calendar: any;


  checkAvailability(targetDate: Date): boolean {
    targetDate.setMinutes(targetDate.getMinutes() - targetDate.getTimezoneOffset())
    const targetDateString = targetDate.toISOString().substring(0, 10);
    return this.userAvailabilityDateTime?.some((entry: any) => {
      const entryDateUTCString = new Date(entry.date).toISOString().substring(0, 10);
      return entryDateUTCString === targetDateString;
    });
  }

  has1212Data(targetDate: Date): boolean {
    targetDate.setMinutes(targetDate.getMinutes() - targetDate.getTimezoneOffset())
    const targetDateString = targetDate.toISOString().substring(0, 10);
    let data: any = []
    this.data12.forEach((entry: any) => {
      const entryDateUTCString = new Date(entry.date).toISOString().substring(0, 10);
      if (entryDateUTCString === targetDateString) {
        data.push(entry)
      }
    });
    // ////console.log(data);
    if (data.length == 0) {
      return false
    } else {
      if (data[0].availabilityTimeDTO.length > 1) {
        return false
      } else {
        return true
      }
    }
  }

  checkAvailabilityDayWise(targetDate: Date): boolean {
    let day = targetDate.getDay()
    let dayName: any = this.daysItems.filter((e: any) => {
      return e.index == day
    })
    // ////console.log(dayName);
    // ////console.log(this.userAvailabilityDayTime);

    return this.userAvailabilityDayTime?.some((entry: any) => {
      return dayName[0].label === entry.day;
    });
  }



  dayCellDidMount(arg: any) {
    if (!this.render && arg?.view?.type === 'dayGridMonth') {
      const firstRowElement = this.calendar?.calendar?.currentData?.viewTitle;
      this.initialDate = new Date(firstRowElement);
    }
    // ////console.log(arg);

    if (arg?.view?.type === 'dayGridMonth' && arg.dayNumberText != '') {
      const date = new Date(arg.date);
      const now = new Date();
      const year = now.getUTCFullYear();
      const month = now.getUTCMonth();

      const localStartDate = new Date(year, month, 1);
      const localEndDate = new Date(year, month + 1, 0, 23, 59, 59, 999);

      let selectedStartDate = localStartDate;
      let selectedEndDate = localEndDate;

      if (!this.render) {
        const initialDate = new Date(this.initialDate); // Get initialDate when render is false
        let initialYear = initialDate.getUTCFullYear();
        let initialMonth = initialDate.getUTCMonth() + 1; // Increment month by 1

        if (initialMonth === 12) {
          initialYear++;
          initialMonth = 0; // January (0-indexed)
        }

        selectedStartDate = new Date(initialYear, initialMonth, 1);
        selectedEndDate = new Date(initialYear, initialMonth + 1, 0, 23, 59, 59, 999);
      }

      let schedulerCheck = false
      schedulerCheck = this.checkForScheduledInterview(arg?.date)

      const container = this.renderer.createElement('div');
      const span = this.renderer.createElement('span');
      this.renderer.addClass(span, 'material-symbols-outlined');
      // this.renderer.setStyle(span, 'z-index', '100');
      this.renderer.setStyle(span, 'cursor', 'pointer');
      this.renderer.setStyle(span, 'position', 'absolute');
      this.renderer.setStyle(span, 'top', '2px');
      this.renderer.setStyle(span, 'left', '2px');

      const span2 = this.renderer.createElement('span');
      this.renderer.addClass(span2, 'material-symbols-outlined');
      // this.renderer.setStyle(span2, 'z-index', '100');
      this.renderer.setStyle(span2, 'position', 'absolute');
      this.renderer.setStyle(span2, 'bottom', '2px');
      this.renderer.setStyle(span2, 'right', '2px');

      const span3 = this.renderer.createElement('span');
      // this.renderer.setStyle(span2, 'z-index', '100');
      this.renderer.setStyle(span3, 'position', 'absolute');
      this.renderer.setStyle(span3, 'bottom', '2px');
      this.renderer.setStyle(span3, 'left', '2px');
      this.renderer.setStyle(span3, 'visibility', 'hidden');

      this.renderer.appendChild(container, span);
      this.renderer.appendChild(container, span2);
      this.renderer.appendChild(container, span3);

      this.renderer.setProperty(span3, 'innerHTML', moment(arg.date).format('YYYYMMDD'));

      const localDate = new Date(date.toLocaleString('en-US', { timeZone: this.currentTiemZone }));

      if (localDate >= selectedStartDate && localDate <= selectedEndDate) {

        // if (schedulerCheck) {
        //   const span = this.renderer.createElement('span');
        //   this.renderer.setProperty(span, 'innerHTML', 'View Event');
        //   this.renderer.setStyle(span, 'z-index', '100');
        //   this.renderer.setStyle(span, 'cursor', 'pointer');
        //   this.renderer.setStyle(span, 'position', 'absolute');
        //   this.renderer.setStyle(span, 'bottom', '40px');
        //   this.renderer.setStyle(span, 'left', '85px');
        //   this.renderer.appendChild(container, span);

        //   this.renderer.listen(span, 'click', (e: any) => {
        //     this.viewEvent(arg?.date);
        //   });
        // }


        // const events = this.calendar.getEvents();
        // const eventsForDay = events.filter((event: any) => {
        //   const eventStart = new Date(event.start);
        //   const eventEnd = new Date(event.end || event.start);
        //   return eventStart <= date && eventEnd >= date;
        // });
        // ////console.log(eventsForDay);

        this.renderer.setProperty(span, 'innerHTML', 'edit_note');
        if (this.has1212Data(new Date(arg.date))) {
          this.renderer.setProperty(span2, 'innerHTML', 'event_busy');
        } else {
          if (this.checkAvailability(new Date(arg.date))) {
            this.renderer.setProperty(span2, 'innerHTML', 'event');
          } else if (this.checkAvailabilityDayWise(new Date(arg.date))) {
            this.renderer.setProperty(span2, 'innerHTML', 'event_repeat');
          }
        }


        // Create menu div
        const menuDiv = this.renderer.createElement('div');
        this.renderer.setStyle(menuDiv, 'position', 'absolute');
        this.renderer.setStyle(menuDiv, 'top', '20px');
        this.renderer.setStyle(menuDiv, 'left', `${arg?.dow == '6' ? '-100px' : '2px'} `);
        this.renderer.setStyle(menuDiv, 'padding', '10px');
        this.renderer.setStyle(menuDiv, 'backgroundColor', '#FFF');
        this.renderer.setStyle(menuDiv, 'border', '1px solid #CCC');
        this.renderer.setStyle(menuDiv, 'display', 'none');
        this.renderer.setStyle(menuDiv, 'flex-direction', 'column');
        this.renderer.setStyle(menuDiv, 'gap', '10px');
        this.renderer.setStyle(menuDiv, 'z-index', '103');
        this.renderer.setStyle(menuDiv, 'width', '242px');
        this.renderer.appendChild(container, menuDiv);

        let hasDateAvailability = false
        let hasDayAvailibility = false
        let day: any
        let date = new Date(arg?.date);
        const month = date.toLocaleString('en-US', { month: 'long' });
        const day1 = date.getDate();
        const year = date.getFullYear();
        const dateLocal = `${month} ${day1}, ${year}`;

        hasDayAvailibility = this.hasDayAndDateAvailability(arg?.date).hasDayAvailability
        hasDateAvailability = this.hasDayAndDateAvailability(arg?.date).hasDateAvailability
        day = this.hasDayAndDateAvailability(arg?.date).dayOfWeek

        const head = this.renderer.createElement('span');
        this.renderer.setStyle(head, 'padding', '2px');
        // this.renderer.setStyle(head, 'font-weight', '600');
        this.renderer.setStyle(head, 'background', '#F1F1F1');

        this.renderer.setProperty(head, 'innerHTML', `${dateLocal}`);

        this.renderer.appendChild(menuDiv, head);


        // if (hasDateAvailability) {
        //   const cancelButton = this.renderer.createElement('span');
        //   this.renderer.setProperty(cancelButton, 'innerHTML', 'Delete Availability');
        //   this.renderer.setStyle(cancelButton, 'width', '100%');
        //   this.renderer.setStyle(cancelButton, 'cursor', 'pointer');
        //   this.renderer.setStyle(cancelButton, 'padding', '2px');
        //   this.renderer.appendChild(menuDiv, cancelButton);
        //   this.renderer.listen(cancelButton, 'mouseenter', () => {
        //     this.renderer.setStyle(cancelButton, 'backgroundColor', '#E0E0E0');
        //   });
        //   this.renderer.listen(cancelButton, 'mouseleave', () => {
        //     this.renderer.setStyle(cancelButton, 'backgroundColor', '');
        //   });

        //   this.renderer.listen(cancelButton, 'click', (e: any) => {
        //     ////console.log('Delete Availability clicked for date:', arg.date);
        //     this.deleteAvailibility(arg?.date);
        //   });
        // }

        // if (this.isCompanyUser ? (this.companySerice.getRoleManagementPrivilege(7) !== 'No Access' && this.companySerice.getRoleManagementPrivilege(7) !== 'View') : true) {
        const weekButton = this.renderer.createElement('span');
        // this.renderer.setProperty(weekButton, 'innerHTML', `${hasDayAvailibility ? 'Edit' : 'Add'} all ${day}s`);
        this.renderer.setProperty(weekButton, 'innerHTML', `Edit all ${day}s`);
        this.renderer.setStyle(weekButton, 'width', '100%');
        this.renderer.setStyle(weekButton, 'cursor', 'pointer');
        this.renderer.setStyle(weekButton, 'padding', '2px');
        this.renderer.appendChild(menuDiv, weekButton);
        this.renderer.listen(weekButton, 'mouseenter', () => {
          this.renderer.setStyle(weekButton, 'backgroundColor', '#E0E0E0');
        });
        this.renderer.listen(weekButton, 'mouseleave', () => {
          this.renderer.setStyle(weekButton, 'backgroundColor', '');
        });

        this.renderer.listen(weekButton, 'click', (e: any) => {
          // ////console.log('Week Availability clicked for week:', day);
          this.addUpdateWeekAvailability(day);
        });



        // this.renderer.setProperty(saveButton, 'innerHTML', `${hasDateAvailability ? 'Edit' : 'Add'} date availability`);
        const saveButton = this.renderer.createElement('span');

        this.renderer.setProperty(saveButton, 'innerHTML', `Edit date availability`);
        this.renderer.setStyle(saveButton, 'width', '100%');
        this.renderer.setStyle(saveButton, 'cursor', 'pointer');

        this.renderer.setStyle(saveButton, 'padding', '2px');

        this.renderer.appendChild(menuDiv, saveButton);

        this.renderer.listen(saveButton, 'mouseenter', () => {
          this.renderer.setStyle(saveButton, 'backgroundColor', '#E0E0E0');
        });
        this.renderer.listen(saveButton, 'mouseleave', () => {
          this.renderer.setStyle(saveButton, 'backgroundColor', '');
        });

        this.renderer.listen(saveButton, 'click', (e: any) => {
          this.addUpdateDayAvailability(arg?.date);
        });

        if (this.has1212Data(new Date(arg.date))) {
          const resetButton = this.renderer.createElement('span');
          this.renderer.setProperty(resetButton, 'innerHTML', `Reset to weekly`);
          this.renderer.setStyle(resetButton, 'width', '100%');
          this.renderer.setStyle(resetButton, 'cursor', 'pointer');
          this.renderer.setStyle(resetButton, 'padding', '2px');
          this.renderer.appendChild(menuDiv, resetButton);
          this.renderer.listen(resetButton, 'mouseenter', () => {
            this.renderer.setStyle(resetButton, 'backgroundColor', '#E0E0E0');
          });
          this.renderer.listen(resetButton, 'mouseleave', () => {
            this.renderer.setStyle(resetButton, 'backgroundColor', '');
          });

          this.renderer.listen(resetButton, 'click', (e: any) => {
            // ////console.log('Week Availability clicked for week:', day);
            this.resetAvailability(arg.date);
          });

        }



        // }


        let isMenuVisible = false;

        this.renderer.listen(span, 'click', (e: any) => {
          isMenuVisible = !isMenuVisible;
          this.renderer.setStyle(menuDiv, 'display', isMenuVisible ? 'flex' : 'none');
          // ////console.log('Span clicked for date:', arg.date);
        });

        // Hide menu on blur (click outside)
        if (typeof document !== 'undefined') {
          document.addEventListener('click', (e: any) => {
            if (!menuDiv.contains(e.target) && !span.contains(e.target)) {
              this.renderer.setStyle(menuDiv, 'display', 'none');
              isMenuVisible = false;
            }
          });
        }

        this.renderer.listen(arg.el, 'mouseenter', () => {
          const localSelectedStartDate = new Date(this.selectedStartDate.toLocaleString('en-US', { timeZone: this.currentTiemZone }));
          const localSelectedEndDate = new Date(this.selectedEndDate.toLocaleString('en-US', { timeZone: this.currentTiemZone }));
          if (localDate >= localSelectedStartDate && localDate <= localSelectedEndDate) {
            // if (!schedulerCheck) {
            this.renderer.setStyle(arg.el, 'backgroundColor', '#F3F3F9');
            this.renderer.setStyle(arg.el, 'color', 'black');
            this.renderer.setStyle(span, 'color', 'black');
            // }
          }
        });

        // if (schedulerCheck) {
        //   this.renderer.setStyle(arg.el, 'backgroundColor', '#CCFFCC');
        // }

        this.renderer.listen(arg.el, 'mouseleave', () => {
          // if (!schedulerCheck) {
          this.renderer.removeStyle(arg.el, 'backgroundColor');
          this.renderer.setStyle(arg.el, 'color', 'black');
          this.renderer.removeStyle(span, 'color');
          // }
        });

      } else {
        this.renderer.setProperty(span, 'innerHTML', '');
      }

      this.renderer.setStyle(arg.el, 'position', 'relative');
      this.renderer.appendChild(arg.el, container);
    }

    this.forceRerenderCalendar();
  }

  checkForScheduledInterview(data: any, timeRange?: any) {

    const timeZone = this.currentTiemZone
    const inputDate = new Date(data.toLocaleString('en-US', { timeZone }));
    const formattedInputDate = moment(inputDate).format("YYYY-MM-DD");

    const temp = this.initialData;
    const extractDatePart = (dateString: string) => {
      return dateString.includes('T') ? dateString.split('T')[0] : dateString;
    };

    const initialIndex = temp.findIndex((initialItem: any) => {
      const initialDate = extractDatePart(initialItem.date);
      const comparisonDate = extractDatePart(formattedInputDate);
      return initialDate === comparisonDate;
    });



    let matchFound = false;
    if (initialIndex !== -1) {
      temp[initialIndex].availabilityTimeDTO.forEach((e: any) => {
        if (timeRange) {
          if (e?.startTime == timeRange.startTime && timeRange?.endTime == e?.endTime && e?.isInterviewScheduled) {
            matchFound = true;
          }
        }
        else {
          if (e?.isInterviewScheduled) {
            matchFound = true;
          }
        }
      });
    }
    return matchFound;
  }


  hasDayAndDateAvailability(date?: any) {
    const targetDate = new Date(date);
    const dayOfWeek = targetDate.toLocaleDateString('en-US', { weekday: 'long' });
    const dayAvailability = this.userAvailabilityDayTime?.find(dayTime => dayTime.day === dayOfWeek);
    const hasDayAvailability = !!dayAvailability;
    const dateString = targetDate.toISOString().split('T')[0];
    const dateAvailability = this.userAvailabilityDateTime?.find(dateTime => dateTime.date.startsWith(dateString));
    const hasDateAvailability = !!dateAvailability;
    return {
      hasDayAvailability,
      hasDateAvailability,
      dayOfWeek
    };
  }

  selectedData: any
  selectedDay: any
  selectedWeekDay: any = []





  addUpdateDayAvailability(date?: any, action?: any) {
    ////console.log(date);
    this.selectedDateCalendar = [date]
    this.showDateAvailability = true
    this.editDatewiseData(date)
  }

  viewEvent(data: any) {
    // ////console.log('toggle event for date', data);

    this.calendarComponent.getApi().changeView('timeGridDay', data);
  }

  addUpdateWeekAvailability(day?: any, action?: any) {
    // ////console.log('day', day);
    this.selectedDay = day
    let temp = []
    temp = JSON.parse(JSON.stringify(this.weekDays))
    temp = temp.filter((e: any) => {
      return e.name == day
    })
    this.selectedWeekDay = temp
    this.showWeekAvailability = true
    this.toogleElment(temp[0])
  }

  deleteAvailibility(date?: any, action?: any) {
  }

  resetAvailability(date?: any) {
    let dateObj = new Date(date);
    dateObj.setDate(dateObj.getDate() + 1);
    dateObj.setUTCHours(0, 0, 0, 0);
    let midnightUTCString = dateObj.toISOString();
    date = midnightUTCString;
    console.log(date);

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

    let innerFo: any = {}
    innerFo.date = date
    innerFo.availabilityTimeDTO = []
    innerFo.weeklyReset = true
    formObject.userAvailabilityDateTime.push(innerFo)
    formObject.dataChangedToUtc = true
    this.currentStatus.emit({ month: this.currentActiveMonth, year: this.currentActiveYear })
    this.payload.emit(formObject);
  }

  addOneMonth(date: Date): Date {
    const newDate = new Date(date);
    newDate.setMonth(newDate.getMonth() - 1);
    return newDate;
  }

  createEventId() {
    return String(Date.now() + Math.floor(Math.random() * 1000));
  }

  ngOnChanges(changes: SimpleChanges) {
    // ////console.log(changes['render'].currentValue);

    if (changes['render']?.currentValue) {
      this.render = changes['render']?.currentValue
      if (this.render) {
        // ////console.log('triggered');

        this.ngOnInit()
        this.renderCalendar()
        this.forceRerenderCalendar()
      }
    }
    if (changes['inputData']?.currentValue) {
      this.ngOnInit()
      this.renderCalendar()
      this.forceRerenderCalendar()
    }
  }

  renderCalendar() {
    if (this.calendarComponent) {
      this.calendarComponent.getApi().render();
      this.render = false
    }
  }

  forceRerenderCalendar() {
    this.changeDetector.detectChanges();
  }

  ////////////////// dialog fucntionality ////////////


  fetchAvailability() {
    this.loadingService.showLoading()
    let data = this.inputData
    this.dateWiseTime = []
    data?.userAvailabilityDateTime?.forEach((dat: any) => {
      let formObject = <any>{}
      formObject.date = dat.date
      formObject.data = [...dat.availabilityTimeDTO]
      this.dateWiseTime.push(formObject)
    })
    this.filterDatewiseData()
    this.sortDatewiseTime()
    this.fetchedDateWiseData = JSON.parse(JSON.stringify(this.dateWiseTime))
    data?.userAvailabilityDayTime?.forEach((dataaa: any) => {
      if (dataaa.day != '') {
        let index = this.weekDays.findIndex(d => d.name === dataaa.day)
        dataaa.availabilityTimeDTO.forEach((innerData: any) => {
          this.addData(this.weekDays[index], innerData)
        })
      }
    })
    this.fetchedDayWiseDate = JSON.parse(JSON.stringify(this.weeklyHoursFormGroup.value))
    this.loadingService.hideLoading()
  }

  disableSave = false

  fetchAvailabilityRedirect() {
    this.loadingService.showLoading()
    this.availabilitySrvc.getAvailabilityByUserRedirect(this.token).subscribe({
      next: (data: any) => {
        //////console.log(data.data);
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
        //////console.log(err);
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

  // ngOnChanges(changes: SimpleChanges) {
  //   if (changes['apiCallMade'].currentValue) {
  //     window.location.reload()
  //   }
  // }



  sortDatewiseTime() {
    this.dateWiseTime.sort((a, b) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      return dateA - dateB;
    });
  }

  toggleMenu(index: number, day: any): void {

    // ////console.log(index);
    // ////console.log(day);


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

    if (data == 'availTimeAllDate') {
      if (this.checkIfHasInterview(this.selectedDateCalendar, index)) {
        this.toastService.add({
          severity: 'error',
          summary: 'Cannot delete availability. ',
          detail: `Interview is scheduled for this date range.`,
          life: 2500
        })
        return
      }
    }
    this.getFromarrayControls(data)?.removeAt(index)
    if (this.getFromarrayControls(data).value.length == 0) {
      this.dayVisibility[code] = false
    }
  }

  checkIfHasInterview(date: any, index: any) {
    let temp = this.initialData;

    const timeZone = this.currentTiemZone
    const inputDate = new Date(date[0].toLocaleString('en-US', { timeZone }));
    const formattedInputDate = moment(inputDate).format("YYYY-MM-DD");

    const initialIndex = temp.findIndex((initialItem: any) => {
      const itemDate = new Date(initialItem.date.toLocaleString('en-US', { timeZone }));
      return moment(itemDate).format("YYYY-MM-DD") === formattedInputDate;
    });

    if (initialIndex === -1) {
      return false;
    }

    let matchFound = false;
    temp[initialIndex].availabilityTimeDTO.forEach((e: any) => {
      if (e?.startTime === this.getFromarrayControls('availTimeAllDate').value[index].startTime &&
        e?.endTime === this.getFromarrayControls('availTimeAllDate').value[index].endTime &&
        e?.isInterviewScheduled) {
        matchFound = true;
      }
    });
    return matchFound;
  }

  returnInterviewName(date: any, range: any) {
    ////console.log(date);
    ////console.log(range);

    let temp = this.initialData;
    let dat: any = range
    let startTime: any
    let endTime: any

    if (dat.endsWith('Interview')) {
      dat = dat.replace(' Interview', '')
    }
    if (dat.startsWith('Avail:')) {
      dat = dat.replace('Avail: ', '')
    }
    if (dat.startsWith('Week:')) {
      dat = dat.replace('Week:', '')
    }
    dat = dat.split('-')

    startTime = dat[0]
    endTime = dat[1]
    date = date.view.getCurrentData().currentDate

    const timeZone = this.currentTiemZone
    const inputDate = new Date(date.toLocaleString('en-US', { timeZone }));
    const formattedInputDate = moment(inputDate).format("YYYY-MM-DD");

    const initialIndex = temp.findIndex((initialItem: any) => {
      const itemDate = new Date(initialItem.date.toLocaleString('en-US', { timeZone }));
      return moment(itemDate).format("YYYY-MM-DD") === formattedInputDate;
    });

    if (initialIndex === -1) {
      return false;
    }

    let text = '';
    temp[initialIndex].availabilityTimeDTO.forEach((e: any) => {
      if (e?.startTime === startTime &&
        e?.endTime === endTime) {
        text = e?.interviewScheduleTitle
      }
    });
    ////console.log(temp);

    return text
  }

  showTooltip: any;
  currentInterview: any;
  tooltipPosition = 'top';

  interviews = {
    startTime: "9:15 AM",
    endTime: "11:15 AM",
    isInterviewScheduled: true,
    interviewScheduleID: 471087,
    interviewScheduleTitle: "new test job updated and cloned interview for round 1",
    companyName: "sasa",
    jobPostTitle: "new test job updated and cloned",
    interviewStatus: "Scheduled",
    interviewType: 3
  };

  displayPopdate: any

  returnDate(date: any) {
    // const timeZone = this.currentTiemZone
    const timeZone = 'UTC'
    const inputDate = new Date(date?.event?._instance?.range?.start.toLocaleString('en-US', { timeZone }));
    const formattedInputDate = moment(inputDate).format("YYYY-MM-DD");
    return formattedInputDate
  }

  returnTipDate(date: any, extraParam: any) {
    // const timeZone = this.currentTiemZone  
    const timeZone = 'UTC'
    const inputDate = new Date(date?.event?._instance?.range?.start.toLocaleString('en-US', { timeZone }));
    const formattedInputDate = moment(inputDate).format("YYYYMMDD");
    return formattedInputDate + this.returnSpacedRemovedTitle(extraParam)
  }

  returnSpacedRemovedTitle(extraParam: any) {
    return extraParam.replace(/\s/g, '')
  }

  fetchPopupData(date: any, range: any, event: MouseEvent) {
    // //console.log(event);
    // //console.log(date);

    // const timeZone = this.currentTiemZone
    const timeZone = 'UTC'
    // const inputDate = new Date(date?.event?._instance?.range?.start.toLocaleString('en-US', { timeZone }));
    const inputDate = new Date(date?.event?._instance?.range?.start.toLocaleString('en-US', { timeZone }));
    const formattedInputDate = moment(inputDate).format("YYYY-MM-DD");
    // //console.log(formattedInputDate);
    // //console.log(this.userAvailabilityDateTime);
    // //console.log(range);
    // //console.log(this.filterAvail(range));

    let temp = this.userAvailabilityDateTime.filter((e: any) => {
      if (e.date.split('T')[0] === formattedInputDate) {
        e.availabilityTimeDTO.forEach((dat: any) => {
          if (`${dat.startTime}-${dat.endTime}` === this.filterAvail(range)) {
            this.currentInterview = dat
          }
        })
      }
    })
    //console.log(this.currentInterview);

    // this.currentInterview = this.interviews
    this.showTooltip = true;
    this.showDiv(this.returnTipDate(date, range))
    this.tooltipPosition = this.calculateTooltipPosition(event.target as HTMLElement);
  }

  @ViewChildren('dynamicDiv') dynamicDivs!: QueryList<ElementRef>;

  showDiv(id: string) {
    ////console.log(id);
    this.dynamicDivs.forEach((div) => {
      const element = div.nativeElement;
      if (element.id === id) {
        this.renderer.setStyle(element, 'display', 'block');
      } else {
        this.renderer.setStyle(element, 'display', 'none');
      }
    });
  }


  hideTooltip(date: any, extraParam: any) {
    this.showTooltip = false; // Hide the tooltip for this interview
    this.displayPopdate = null
    this.hideDiv(this.returnTipDate(date, extraParam))
  }


  hideDiv(id: string) {
    ////console.log(id);

    const div = this.dynamicDivs.find((div) => div.nativeElement.id === id);
    if (div) {
      this.renderer.setStyle(div.nativeElement, 'display', 'none');
    }
  }


  calculateTooltipPosition(element: HTMLElement): string {
    const rect = element.getBoundingClientRect();
    const viewWidth = window.innerWidth;
    const viewHeight = window.innerHeight;

    if (rect.bottom + rect.height > viewHeight) {
      return 'top';
    } else if (rect.top - rect.height < 0) {
      return 'bottom';
    } else if (rect.right + rect.width > viewWidth) {
      return 'left';
    } else {
      return 'right';
    }
  }

  toogleElment(data: any) {
    // ////console.log(data);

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

    // ////console.log(this.dateWiseTime);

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
    this.showCalendar = false

    this.preparePayload()
  }

  selectedCalendarDate: any
  isDateEmpty: boolean = false;

  editDatewiseData(data: any) {
    ////console.log(data);
    ////console.log(this.userAvailabilityDateTime);
    this.isDateEmpty = false;

    this.getDateArray.clear()
    this.showCalendar = true
    this.selectedCalendarDate = data
    let targetDateUTC: any = moment(data).format('yyyy-MM-DD');

    let temp: any = this.userAvailabilityDateTime.filter((item: any) => {
      let localDate: any = new Date(item?.date.toLocaleString('en-US', { timeZone: this.currentTiemZone }));
      localDate = moment(localDate).format('yyyy-MM-DD');
      if (localDate === targetDateUTC) {
        // ////console.log(localDate);
        return item
      }
    });

    ////console.log(temp);
    ////console.log(this.getDayWiseAvailabilitySlot(targetDateUTC))
    this.isDateEmpty = temp?.length == 0 ? true : false;
    temp = temp.length == 0 ? this.getDayWiseAvailabilitySlot(targetDateUTC) : temp

    if (temp?.length > 0) {
      temp[0]?.availabilityTimeDTO.forEach((d: any) => {
        this.getDateArray.push(this.createWeeklyHours(d))
      })
    }
    else {
      this.getDateArray.push(this.createWeeklyHours([]))
    }
  }

  getDayWiseAvailabilitySlot(targetDate: Date) {

    let day = new Date(targetDate).getDay()
    let dayName: any = this.daysItems.filter((e: any) => {
      return e.index == day
    })

    let temp: any = this.userAvailabilityDayTime.filter((e: any) => {
      return dayName[0].label === e.day;
    })
    return temp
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
    formObject.userId = loginData?.userID;
    formObject.createdBy = loginData?.email

    // this.dateWiseTime = this.dateWiseTime.map((e: any) => {
    //   let fo = { ...e }
    //   fo.date = this.convertToDateISOString(fo.date)
    //   return fo
    // })

    // let filtereddateWiseTime = this.adjustDeletedData(this.fetchedDateWiseData, this.dateWiseTime, 'dateWise')

    // filtereddateWiseTime.forEach((data: any) => {
    //   let innerFormObject = <any>{}
    //   innerFormObject.availabilityTimeDTO = data.data
    //   innerFormObject.date = typeof data.date == 'string' ? new Date(data.date) : data.date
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

    this.selectedWeekDay = []
    this.showDateAvailability = false
    this.showWeekAvailability = false


    // // ////console.log(this.initialData);
    // // ////console.log(formObject.userAvailabilityDateTime);


    // let newResult = []
    // newResult = this.removeScheduledInterviews(formObject.userAvailabilityDateTime, this.initialData)
    // formObject.userAvailabilityDateTime = newResult



    let fp = this.finalPayload(this.dateWiseTime, this.weeklyHoursFormGroup.value, this.fetchedDateWiseData, this.fetchedDayWiseDate)
    formObject.userAvailabilityDateTime = fp.userAvailabilityDateTime
    formObject.userAvailabilityDayTime = fp.userAvailabilityDayTime
    formObject.dataChangedToUtc = true

    // console.log(formObject);
    // return

    this.currentStatus.emit({ month: this.currentActiveMonth, year: this.currentActiveYear })
    if (this.isDateEmpty && formObject.userAvailabilityDateTime.length == 0 && formObject.userAvailabilityDayTime.length == 0) {
      let fo = {
        date: this.convertToDateISOString(this.selectedCalendarDate),
        availabilityTimeDTO: [{
          startTime: '12:00 AM',
          endTime: '12:00 AM'
        }],
        weeklyReset: false
      }
      formObject.userAvailabilityDateTime.push(fo);
    }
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



    initialData.userAvailabilityDateTime = initialData.userAvailabilityDateTime.map((e: any) => {
      let fo = { ...e }
      fo.date = this.convertToDateISOString(e?.date)
      return fo
    })


    finlaData.userAvailabilityDateTime = finlaData.userAvailabilityDateTime.map((e: any) => {
      let fo = { ...e }
      fo.date = this.convertToDateISOString(e?.date)
      return fo
    })

    initialData.userAvailabilityDateTime.forEach((userAvailability: any, initialIndex: any) => {
      const { availabilityTimeDTO, date } = userAvailability;
    
      availabilityTimeDTO?.forEach((timeSlot: any, outerIndex: any) => {
        if (timeSlot?.isInterviewScheduled) {
          // Find the index in the final data matching the current date
          let finalDataIndex = finlaData.userAvailabilityDateTime.findIndex(
            (finalSlot: any) => finalSlot.date === date
          );
    
          // If a match is found by date
          if (finalDataIndex !== -1) {
            let availabilityTime = finlaData.userAvailabilityDateTime[finalDataIndex].availabilityTimeDTO;
    
            // Find the index of the availability time slot that matches startTime and endTime
            let innerIndex = availabilityTime.findIndex(
              (finalTimeSlot: any) =>
                finalTimeSlot.startTime === timeSlot.startTime &&
                finalTimeSlot.endTime === timeSlot.endTime
            );
    
            // If a match is found by startTime and endTime
            if (innerIndex !== -1) {
              // Replace the matching availability slot with the one from initialData
              finlaData.userAvailabilityDateTime[finalDataIndex].availabilityTimeDTO[innerIndex] =
                initialData.userAvailabilityDateTime[initialIndex].availabilityTimeDTO[outerIndex];
            }
          }
        }
      });
    });
    

    // console.log({ initialData });
    // console.log({ finlaData });
    // return

    // console.log({ initialData });

    let finalUtc = this.availabilitySrvc.mergeSameDateDataSet(this.availabilitySrvc.getCurrentTimezoneDateTimeset(finlaData))
    let initialUtc = this.availabilitySrvc.mergeSameDateDataSet(this.availabilitySrvc.getCurrentTimezoneDateTimeset(initialData))

    // console.log({ initialUtc });
    // console.log(this.availabilitySrvc.getCurrentTimezoneDateTimeset(finlaData));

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




    // let filteredData = this.conversionSrvc.compareAvailabilityDataSets(initialUtc, finalUtc)

    // filteredData.userAvailabilityDateTime = filteredData.userAvailabilityDateTime.map((e: any) => {
    //   let fo = { ...e }
    //   fo.date = this.convertToDateISOString(e?.date)
    //   return fo
    // })
    // console.log({ filteredData });

    let filteredData = this.converisonSrvc.adjustAvailabilityData(initialUtc, finalUtc)

    filteredData.userAvailabilityDateTime = filteredData.userAvailabilityDateTime.map((e: any) => {
      let fo = { ...e }
      fo.date = this.convertToDateISOString(e?.date)
      return fo
    })

    console.log({ filteredData });
    return filteredData
  }

  convertToDateISOString(dateString: any): string {
    if (typeof dateString == 'object') {
      let dateObj = new Date(dateString);
      dateObj.setDate(dateObj.getDate() + 1);
      dateObj.setUTCHours(0, 0, 0, 0);
      let midnightUTCString = dateObj.toISOString();
      return midnightUTCString;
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
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset()); // Set time zone offset to UTC
    const year = date.getUTCFullYear();
    const month = (date.getUTCMonth() + 1).toString().padStart(2, '0');
    const day = date.getUTCDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  removeScheduledInterviews(firstArray: any, secondArray: any) {

    return firstArray.map((firstItem: any) => {
      const firstItemDate = this.formatDateString(firstItem.date);
      const matchingSecondItem = secondArray.find((secondItem: any) => this.formatDateString(secondItem.date) === firstItemDate.split('T')[0]);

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

    //////console.log('current', currentTemp);
    //////console.log('initial', initialTemp);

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

  validateTime(data: any, index: number, timeType: any): void {
    let temp = this.getFromarrayControls(data).value
    const startTime = temp[index][timeType];
    for (let i = 0; i < temp.length; i++) {
      if (i !== index) {
        const existingStart = temp[i].startTime;
        const existingEnd = temp[i].endTime;
        ////console.log(this.isTimeInRange(startTime, existingStart, existingEnd))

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

  isTimeGreaterThan(firstTime: any, secondTime: any) {
    if (secondTime.trim() === firstTime.trim()) {
      return true;
    }
    if (secondTime.trim() === '12:00 AM') {
      return false;
    }
    const firstDate = new Date('2000-01-01 ' + firstTime);
    const secondDate = new Date('2000-01-01 ' + secondTime);
    return firstDate.getTime() >= secondDate.getTime();
  }
}
