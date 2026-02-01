import { Component, signal, ChangeDetectorRef, OnInit, PLATFORM_ID, Inject, ViewChild, Input, SimpleChanges, Renderer2, NgZone, ElementRef, EventEmitter, Output, QueryList, ViewChildren, HostListener } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CalendarOptions, DateSelectArg, EventApi, EventClickArg, EventInput, EventMountArg } from '@fullcalendar/core';
import interactionPlugin from '@fullcalendar/interaction';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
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
import 'moment-timezone';
import { ActivatedRoute } from '@angular/router';
import { CompanyService } from '../../../features/company/services/company.service';
import { NewCalendarConversionService } from './newCalendarConversion.service';
import { NewConversionService } from '../weekly-hours/new-timeConversion.service';
import { InterviewerService } from '../../../features/interviewer/interviewer.service';
import { AvailabilityCommunicationService } from '../../services/availability-communication.service';
import { TooltipComponent } from '../tooltip/tooltip.component';
import { UserService } from '../../services/user.service';
interface AvailabilityTimeDTO {
  startTime: string;
  endTime: string;
  isInterviewScheduled?: boolean;
  interviewScheduleID?: number;
  interviewScheduleTitle?: string;
  interviewStatus?: string;
  interviewType?: number;
  companyName?: string;
  jobPostTitle?: string;
  joinLink?: string;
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
export interface CalendarHeaderBadge {
  text: string;
  dotColor?: string;
  backgroundColor?: string;
  textColor?: string;
}
@Component({
  selector: 'hb-calendar-new',
  templateUrl: './calendar-new.component.html',
  styleUrls: ['./calendar-new.component.scss'],
  providers: [NewCalendarConversionService, NewConversionService]
})
export class CalendarNewComponent implements OnInit {
  @Input() inputData: any
  @Input() apiTimezoneData: { timeZoneName?: string; utcOffset?: string } = {}
  @Output() payload: EventEmitter<ISetAvailability> = new EventEmitter<ISetAvailability>();
  @Output() currentStatus: EventEmitter<any> = new EventEmitter<any>();
  @Input() apiCallMade: boolean = false
  @Input() fromRedirection: boolean = false
  @Input() token: any = null
  @Input() isCandidate: boolean = false
  @Input() headerStatusBadge: CalendarHeaderBadge | null = null
  @Output() outlookEventCancelled: EventEmitter<void> = new EventEmitter<void>();
  private externalBusyEventsInternal: EventInput[] = []
  private externalAvailabilityEventsInternal: EventInput[] = []
  private showExternalAvailabilityOnlyInternal = false;
  showCancelOutlookModal = false;
  cancelOutlookEventData: { eventId?: string; email?: string; startTime?: string; endTime?: string; displayRange?: string; interviewScheduleID?: number } | null = null;
  @Input()
  set externalBusyEvents(value: EventInput[] | null) {
    this.externalBusyEventsInternal = value ?? [];
    this.updateCalendarEventsWithExternalData();
  }
  get externalBusyEvents(): EventInput[] {
    return this.externalBusyEventsInternal;
  }
  @Input()
  set externalAvailabilityEvents(value: EventInput[] | null) {
    this.externalAvailabilityEventsInternal = value ?? [];
    this.updateCalendarEventsWithExternalData();
  }
  get externalAvailabilityEvents(): EventInput[] {
    return this.externalAvailabilityEventsInternal;
  }
  @Input()
  set showExternalAvailabilityOnly(value: boolean) {
    this.showExternalAvailabilityOnlyInternal = value;
    this.updateCalendarEventsWithExternalData();
  }
  get showExternalAvailabilityOnly(): boolean {
    return this.showExternalAvailabilityOnlyInternal;
  }
  private updateCalendarEventsWithExternalData(): void {
    this.calendarOptions.update(options => ({
      ...options,
      events: this.convertAvailabilityToEvents(this.renderType === 'dayGridMonth' ? 'fetchWeekend' : undefined)
    }));
  }
  showDateAvailability = false
  showWeekAvailability = false
  isLeftPanelCollapsed = true;
  toggleLeftPanel(): void {
    this.isLeftPanelCollapsed = !this.isLeftPanelCollapsed;
  }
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
  editOptionsItems = [
    {
      label: 'Edit date',
      icon: 'pi pi-pencil',
      command: () => this.editDateAvailability()
    },
    {
      label: 'Edit all Wednesdays',
      icon: 'pi pi-calendar',
      command: () => this.editAllWednesdays()
    }
  ];
  @ViewChild('editOptionsMenu') editOptionsMenu!: any;
  currentEditEvent: any = null;
  activeMenuIndex: number = -1;
  @HostListener('document:contextmenu', ['$event'])
  onContextMenu(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (target.closest('.fc-event') || target.closest('.edit-dots-container')) {
      event.preventDefault();
      event.stopPropagation();
    }
  }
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
  todayInterviews: Array<{
    interviewscheduleID?: number;
    jobRole?: string;
    status?: string;
    maxExp: number;
    minExp: number;
    joinLink: string;
  }> = [];
  userID!: number;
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
  years: number[] = [2022, 2023, 2024];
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
    dayMaxEvents: 20,
    select: this.handleDateSelect.bind(this),
    eventClick: this.handleEventClick.bind(this),
    eventsSet: this.handleEvents.bind(this),
    eventDidMount: this.handleEventMount.bind(this),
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
    allDaySlot: false,
    slotMinTime: '00:00:00',
    slotMaxTime: '24:00:00',
    slotDuration: '01:00:00',
    slotLabelInterval: '01:00:00',
    slotLabelFormat: {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    },
    dayHeaderFormat: {
      weekday: 'short'
    },
    eventOrder: (a: any, b: any) => {
      const aIsViewMore = a.extendedProps?.isViewMoreButton;
      const bIsViewMore = b.extendedProps?.isViewMoreButton;
      if (aIsViewMore && !bIsViewMore) return 1;
      if (!aIsViewMore && bIsViewMore) return -1;
      return new Date(a.start).getTime() - new Date(b.start).getTime();
    }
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
    private conversionSrvc: NewCalendarConversionService,
    private interviewerService: InterviewerService,
    private availabilityCommunicationService: AvailabilityCommunicationService,
    private userService: UserService,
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
    this.configureMomentTimezone();
    this.setDateLimits()
    const data = localStorage.getItem('loginData');
    if (data) {
      const loginData = JSON.parse(data);
      this.userID = loginData?.userID ?? loginData?.user?.userID ?? null;
      this.loadTodayInterviewSchedule(this.userID);
      this.loadTodayInterviewScheduleForInterviewer(this.userID);
    }
    this.initializeLeftCalendar();
    if (!this.userAvailabilityDateTime || this.userAvailabilityDateTime.length === 0) {
      this.userAvailabilityDateTime = [
        {
          date: '2025-09-03T00:00:00.000Z',
          availabilityTimeDTO: [
            { startTime: '06:30', endTime: '07:30' },
            { startTime: '07:30', endTime: '08:30' },
            { startTime: '08:30', endTime: '09:30' },
            { startTime: '20:30', endTime: '21:30' }
          ]
        }
      ];
    }
    if (this.inputData?.data12) {
      let stringify = JSON.stringify(this.inputData?.data12)
      if (stringify) {
        this.data12 = JSON.parse(stringify)
      }
      this.inputData = this.inputData?.data
      this.userAvailabilityDayTime = this.inputData?.userAvailabilityDayTime
      this.userAvailabilityDateTime = this.inputData?.userAvailabilityDateTime
      this.activatedRoute.queryParams.subscribe((e: any) => {
        if (e?.month) {
          this.paramsData = e
        }
      })
      if (this.userAvailabilityDateTime) {
        let userStringify = JSON.stringify(this.userAvailabilityDateTime)
        if (userStringify) {
          this.initialData = JSON.parse(userStringify)
        }
      }
      this.weekDaysFormGroup.reset()
      this.timeArray = this.availabilitySrvc.generateTimeArray()
      this.weekDays.forEach(day => {
        this.dayVisibility[day.code] = false;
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
      this.fetchAvailability()
    }
    this.cleanupPastAvailability();
    this.existingAvailabilityList = this.getExistingAvailability();
    this.timeSlotOptions = [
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
  }
  minDateSat!: Date;
  maxDateSat!: Date;
  setDateLimits() {
    const today = new Date();
    this.minDateSat = today;
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    const futureDate = new Date(currentYear, currentMonth + 5, 0);
    this.maxDateSat = futureDate;
  }
  ngAfterViewInit() {
    if (this.paramsData?.month) {
      let month = this.paramsData?.month < 10 ? '0' + `${this.paramsData?.month}` : this.paramsData?.month
      let date = `${this.paramsData.year}-${month}-01`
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
  getDayNumber(dayName: string): number {
    const dayMap: { [key: string]: number } = {
      'Sunday': 0,
      'Monday': 1,
      'Tuesday': 2,
      'Wednesday': 3,
      'Thursday': 4,
      'Friday': 5,
      'Saturday': 6
    };
    return dayMap[dayName] || 0;
  }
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
    if (this.userAvailabilityDayTime && this.userAvailabilityDayTime.length > 0) {
      this.userAvailabilityDayTime.forEach(dayAvailability => {
        const day = this.dayMap[dayAvailability.day];
        if (day !== undefined) {
          dayAvailability.availabilityTimeDTO.forEach((timeSlot: AvailabilityTimeDTO) => {
            const eventTitle = `Week: ${timeSlot.startTime} - ${timeSlot.endTime}`;
            const startDate = this.selectedStartDate ? new Date(this.selectedStartDate) : new Date();
            startDate.setDate(1);
            const endDate = this.selectedEndDate ? new Date(this.selectedEndDate) : new Date();
            endDate.setMonth(endDate.getMonth() + 3);
            const currentDate = new Date(startDate);
            while (currentDate <= endDate) {
              const apiDateString = this.formatDateForAPITimezone(currentDate); // YYYY-MM-DD in API TZ
              const apiDate = new Date(apiDateString + 'T00:00:00.000Z');

              const dayOfWeek = apiDate.getUTCDay();
              const targetDay = this.getDayNumber(dayAvailability.day);

              if (dayOfWeek === targetDay) {
                const eventDate = apiDate;
                const startDateTime = this.getDateTimeForDate(eventDate, timeSlot.startTime);
                const endDateTime = this.getDateTimeForDate(eventDate, timeSlot.endTime);
                events.push({
                  id: this.createEventId(),
                  title: eventTitle,
                  start: startDateTime,
                  end: endDateTime,
                  allDay: false,
                  extendedProps: {
                    isWeekly: true,
                    day: dayAvailability.day,
                    totalEvents: dayAvailability.availabilityTimeDTO.length
                  }
                });
              }
              currentDate.setDate(currentDate.getDate() + 1);
            }
          });
        }
      });
    }
    this.userAvailabilityDateTime?.forEach((dateAvailability: any) => {
      let date: Date;
      const dateStr = String(dateAvailability.date);
      if (dateStr.includes('T') && dateStr.includes('Z')) {
        date = new Date(dateAvailability.date);
      } else if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
        date = new Date(dateStr + 'T00:00:00.000Z');
      } else {
        date = new Date(dateAvailability.date);
      }
      let shouldIncludeEvent = true;
      if (shouldIncludeEvent) {
        const totalSlots = dateAvailability.availabilityTimeDTO.length;
        const maxSlotsToShow = 3;
        const slotsToShow = this.currentView === 'week' ? totalSlots : (totalSlots > maxSlotsToShow ? maxSlotsToShow : totalSlots);
        for (let index = 0; index < slotsToShow; index++) {
          const timeSlot = dateAvailability.availabilityTimeDTO[index];
          const startDateTime = this.getDateTimeForDate(date, timeSlot.startTime);
          const endDateTime = this.getDateTimeForDate(date, timeSlot.endTime);
          const eventTitle = `Avail: ${timeSlot.startTime}-${timeSlot.endTime}` +
            `${this.checkForScheduledInterview(date, { startTime: timeSlot.startTime, endTime: timeSlot.endTime }) ? ' Interview' : ''}`;
          events.push({
            id: this.createEventId(),
            title: eventTitle,
            start: startDateTime,
            end: endDateTime,
            allDay: false,
            extendedProps: {
              totalEvents: totalSlots,
              date: date.toISOString().split('T')[0],
              allSlots: dateAvailability.availabilityTimeDTO,
              slotIndex: index,
              hasMultipleSlots: totalSlots > maxSlotsToShow,
              isIndividualSlot: true,
              isViewMoreButton: false
            }
          });
        }
        if (totalSlots > maxSlotsToShow && this.currentView !== 'week') {
          let latestEndTime = new Date(0);
          dateAvailability.availabilityTimeDTO.forEach((slot: AvailabilityTimeDTO) => {
            const slotEndTimeString = this.getDateTimeForDate(date, slot.endTime);
            const slotEndTime = new Date(slotEndTimeString);
            if (slotEndTime > latestEndTime) {
              latestEndTime = new Date(slotEndTime);
            }
          });
          const viewMoreStartTime = new Date(latestEndTime);
          viewMoreStartTime.setMinutes(viewMoreStartTime.getMinutes() + 5);
          const viewMoreEndTime = new Date(viewMoreStartTime);
          viewMoreEndTime.setMinutes(viewMoreEndTime.getMinutes() + 15);
          const viewMoreEvent = {
            id: this.createEventId(),
            title: `View more (${totalSlots - maxSlotsToShow} more slots)`,
            start: viewMoreStartTime,
            end: viewMoreEndTime,
            allDay: false,
            extendedProps: {
              totalEvents: totalSlots,
              date: date.toISOString().split('T')[0],
              allSlots: dateAvailability.availabilityTimeDTO,
              hasMultipleSlots: true,
              isIndividualSlot: false,
              isViewMoreButton: true,
              hiddenSlots: totalSlots - maxSlotsToShow
            }
          };
          events.push(viewMoreEvent);
        }
      }
    });
    events.forEach(event => {
      if (event.extendedProps?.['isViewMoreButton']) {
      }
    });
    const hasExternalData = (this.externalAvailabilityEventsInternal.length + this.externalBusyEventsInternal.length) > 0;
    let combinedEvents: EventInput[] = this.showExternalAvailabilityOnlyInternal && hasExternalData
      ? []
      : events;
    if (this.externalAvailabilityEventsInternal.length) {
      const availabilityEvents = this.externalAvailabilityEventsInternal.map(event => ({
        ...event,
        classNames: [...(event.classNames ?? []), 'outlook-available-event']
      }));
      combinedEvents = this.showExternalAvailabilityOnlyInternal
        ? availabilityEvents
        : [...combinedEvents, ...availabilityEvents];
    }
    if (this.externalBusyEventsInternal?.length) {
      const busyEvents = this.externalBusyEventsInternal.map(event => ({
        ...event,
        classNames: [...(event.classNames ?? []), 'outlook-busy-event']
      }));
      combinedEvents = this.showExternalAvailabilityOnlyInternal
        ? [...busyEvents, ...combinedEvents]
        : [...combinedEvents, ...busyEvents];
    }
    
   
    const uniqueEvents: EventInput[] = [];
    const seenSlots = new Set<string>();
    
    combinedEvents.forEach(event => {
      
      if (event.extendedProps?.['isViewMoreButton']) {
        uniqueEvents.push(event);
        return;
      }
      

      if (event.extendedProps?.['isExternalBusy']) {
        uniqueEvents.push(event);
        return;
      }
      

      const eventStart = new Date(event.start as string | Date);
      const eventEnd = new Date(event.end as string | Date);
      const dateKey = eventStart.toISOString().split('T')[0]; 
      const startTime = `${String(eventStart.getUTCHours()).padStart(2, '0')}:${String(eventStart.getUTCMinutes()).padStart(2, '0')}`; 
      const endTime = `${String(eventEnd.getUTCHours()).padStart(2, '0')}:${String(eventEnd.getUTCMinutes()).padStart(2, '0')}`;
      const slotKey = `${dateKey}_${startTime}_${endTime}`;
      
      if (!seenSlots.has(slotKey)) {
        seenSlots.add(slotKey);
        uniqueEvents.push(event);
      }
    });
    
    return uniqueEvents;
  }
  handleEventMount(arg: EventMountArg): void {
    const subject = arg.event.extendedProps?.['subject'];
    const range = arg.event.extendedProps?.['displayRange'];
    if (range || subject) {
      const tooltip = `${subject || arg.event.title}${range ? ` | ${range}` : ''}`;
      arg.el.setAttribute('title', tooltip);
    }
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
    return date.toISOString().split('T')[0];
  }
  viewChangeInProgress: any
  renderType: any = "dayGridMonth"
  currentActiveYear: any
  currentActiveMonth: any
  async handleDatesSet(e: any) {
    this.selectedStartDate = e?.startStr;
    this.selectedEndDate = e?.endStr;
    const startDate = new Date(this.selectedStartDate);
    const endDate = new Date(this.selectedEndDate);
    const startMonth = startDate.getMonth();
    const startYear = startDate.getFullYear();
    this.changeDetector.detectChanges();
    let newMonth = startMonth
    let newYear = startYear;
    if (startDate.getDate() !== 1) {
      newMonth += 1;
      if (newMonth === 12) {
        newMonth = 0;
        newYear += 1;
      }
    }
    this.currentActiveMonth = newMonth + 1
    this.currentActiveYear = newYear
    const currentDate = e.start;
    const today = new Date();
    setTimeout(() => {
      const prevButton: any = document.querySelector('.fc-prev-button');
      if (
        this.currentActiveYear === today.getFullYear() &&
        this.currentActiveMonth === today.getMonth() + 1
      ) {
        prevButton.setAttribute('disabled', 'true');
      } else {
        prevButton.removeAttribute('disabled');
      }
      const threeMonthsLater = new Date(today.getFullYear(), today.getMonth() + 3, 0);
      const nextButton: any = document.querySelector('.fc-next-button');
      if (currentDate >= threeMonthsLater) {
        nextButton.setAttribute('disabled', 'true');
      } else {
        nextButton.removeAttribute('disabled');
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
    const prevYearText = newYear - 1;
    const nextYearText = newYear + 1;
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
  filterAvail(text: any) {
    let temp = text.split(" ");
    if (temp[0] == "Avail:" || temp[0] == "Week:") {
      temp.splice(0, 1);
    }
    temp = temp.join(" ")
    if (temp.endsWith('Interview')) {
      temp = temp.replace(' Interview', '')
    }
    if (temp.includes('-')) {
      const [startTime, endTime] = temp.split('-');
      const formattedStartTime = this.formatTimeForDisplay(startTime.trim());
      const formattedEndTime = this.formatTimeForDisplay(endTime.trim());
      return `${formattedStartTime}-${formattedEndTime}`;
    }
    return temp;
  }
  checkInterview(text: any) {
    if (text.endsWith('Interview')) {
      return true
    }
    return false
  }
  hasInterviewDataForSlot(date: any, timeRange: string): boolean {
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const inputDate = new Date(date?.event?._instance?.range?.start.getTime() + (offsetMinutes * 60000));
    const formattedInputDate = this.formatDateForAPITimezone(inputDate);
    for (const e of this.userAvailabilityDateTime) {
      const entryDate = new Date(e.date);
      const entryDateString = this.formatDateForAPITimezone(entryDate);
      if (entryDateString === formattedInputDate) {
        for (const dat of e.availabilityTimeDTO) {
          if (`${dat.startTime}-${dat.endTime}` === this.filterAvail(timeRange)) {
            if (dat.isInterviewScheduled === true && dat.interviewScheduleID) {
              return true;
            }
          }
        }
      }
    }
    if (this.initialData) {
      for (const e of this.initialData) {
        const entryDate = new Date(e.date);
        const entryDateString = this.formatDateForAPITimezone(entryDate);
        if (entryDateString === formattedInputDate) {
          for (const dat of e.availabilityTimeDTO) {
            if (`${dat.startTime}-${dat.endTime}` === this.filterAvail(timeRange)) {
              if (dat.isInterviewScheduled === true && dat.interviewScheduleID) {
                return true;
              }
            }
          }
        }
      }
    }
    return false;
  }
  getEventClass(date: any, timeRange: string): string {
    return this.hasInterviewDataForSlot(date, timeRange) ? 'interview-scheduled' : '';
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
  getDayAbbreviationForDate(date: Date): string {
    const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    return days[date.getUTCDay()];
  }
  getDateNumber(date: Date): string {
    return date.getUTCDate().toString().padStart(2, '0');
  }
  isCurrentDate(date: Date): boolean {
    const nowUTC = new Date();
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const todayInApiTimezone = new Date(nowUTC.getTime() + (offsetMinutes * 60000));
    const todayDateStr = `${todayInApiTimezone.getUTCFullYear()}-${String(todayInApiTimezone.getUTCMonth() + 1).padStart(2, '0')}-${String(todayInApiTimezone.getUTCDate()).padStart(2, '0')}`;
    return this.formatDateForAPITimezone(date) === todayDateStr;
  }
  updateWeekViewHeaders(): void {
    if (this.currentView === 'week' && this.calendarComponent) {
      const headerCells = document.querySelectorAll('.fc-timegrid .fc-col-header-cell');
      const nowUTC = new Date();
      const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
      const todayInApiTimezone = new Date(nowUTC.getTime() + (offsetMinutes * 60000));
      const todayDateStr = `${todayInApiTimezone.getUTCFullYear()}-${String(todayInApiTimezone.getUTCMonth() + 1).padStart(2, '0')}-${String(todayInApiTimezone.getUTCDate()).padStart(2, '0')}`;
      headerCells.forEach((cell: any) => {
        const dateStr = cell.getAttribute('data-date');
        let cellDateInApiTimezone: string;
        let apiDate: Date;
        if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
          const [year, month, day] = dateStr.split('-').map(Number);
          const utcDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0, 0));
          const dateInApiTz = new Date(utcDate.getTime() + (offsetMinutes * 60000));
          cellDateInApiTimezone = `${dateInApiTz.getUTCFullYear()}-${String(dateInApiTz.getUTCMonth() + 1).padStart(2, '0')}-${String(dateInApiTz.getUTCDate()).padStart(2, '0')}`;
          apiDate = dateInApiTz;
        } else {
          const cellDate = new Date(dateStr);
          cellDateInApiTimezone = this.formatDateForAPITimezone(cellDate);
          apiDate = new Date(cellDate.getTime() + (offsetMinutes * 60000));
        }
        const dayAbbr = this.getDayAbbreviationForDate(apiDate);
        const dayNum = this.getDateNumber(apiDate);
        const isToday = cellDateInApiTimezone === todayDateStr;
        const cushion = cell.querySelector('.fc-col-header-cell-cushion');
        if (cushion) {
          cushion.innerHTML = `
            <div class="week-header-content">
              <span class="day-abbreviation">${dayAbbr}</span>
              <span class="date-number ${isToday ? 'current-date' : ''}">${dayNum}</span>
            </div>
          `;
        }
      });
    }
  }
  getDateTimeForWeekday(dayIndex: number, time: string): string {
    const nowUTC = new Date();
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const apiToday = new Date(nowUTC.getTime() + (offsetMinutes * 60000));
    const currentDayIndex = apiToday.getUTCDay();
    const daysToAdd = (dayIndex - currentDayIndex + 7) % 7;
    const targetDate = new Date(Date.UTC(apiToday.getUTCFullYear(), apiToday.getUTCMonth(), apiToday.getUTCDate() + daysToAdd, 12, 0, 0, 0));
    return this.combineDateTime(targetDate, time);
  }
  getDateTimeForDate(date: Date, time: string): string {
    return this.combineDateTime(date, time);
  }
  combineDateTime(date: Date, time: string): string {
    if (!time || typeof time !== 'string') {
    }
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth();
    const day = date.getUTCDate();
    
    let hourNum: number;
    let minuteNum: number;
    const match12Hour = time.match(/(\d+):(\d+) (AM|PM)/);
    if (match12Hour) {
      const [hours, minutes, period] = match12Hour.slice(1);
      hourNum = (period === 'PM' ? (parseInt(hours) % 12) + 12 : parseInt(hours) % 12);
      minuteNum = parseInt(minutes);
    } else {
      const match24Hour = time.match(/(\d+):(\d+)/);
      if (match24Hour) {
        const [hours, minutes] = match24Hour.slice(1);
        hourNum = parseInt(hours);
        minuteNum = parseInt(minutes);
        if (hourNum < 0 || hourNum > 23 || minuteNum < 0 || minuteNum > 59) {
          throw new Error(`Invalid time format: ${time}`);
        }
      } else {
        throw new Error(`Invalid time format: ${time}`);
      }
    }
    
    let utcHour = hourNum - Math.floor(offsetMinutes / 60);
    let utcMinute = minuteNum - (offsetMinutes % 60);
    
    if (utcMinute < 0) {
      utcHour -= 1;
      utcMinute += 60;
    }
    
    let dateAdjustment = 0;
    if (utcHour < 0) {
      dateAdjustment = -1;
      utcHour += 24;
    } else if (utcHour >= 24) {
      dateAdjustment = 1;
      utcHour -= 24;
    }
    
    const browserOffsetMinutes = -new Date().getTimezoneOffset();
    const apiOffsetMinutes = offsetMinutes;
    const displayAdjustment = browserOffsetMinutes - apiOffsetMinutes;
    
    const utcDate = new Date(Date.UTC(year, month, day + dateAdjustment, utcHour, utcMinute, 0, 0));
    const adjustedForDisplay = new Date(utcDate.getTime() - (displayAdjustment * 60000));
    
    return adjustedForDisplay.toISOString();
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
    const currentView = selectInfo.view.type;
    if (currentView === 'timeGridWeek') {
      this.openAddAvailabilityWithSelectedTime(selectInfo);
    } else {
    }
    selectInfo.view.calendar.unselect();
  }
  openAddAvailabilityWithSelectedTime(selectInfo: DateSelectArg): void {
    this.selectedTimeSlotInfo = {
      start: new Date(selectInfo.startStr),
      end: new Date(selectInfo.endStr),
      allDay: selectInfo.allDay
    };
    this.openAddAvailability();
  }
  handleEventClick(clickInfo: EventClickArg) {
    clickInfo.jsEvent.preventDefault();
    clickInfo.jsEvent.stopPropagation();
    const extendedProps = clickInfo.event.extendedProps || {};
    const isExternalBusy = extendedProps['isExternalBusy'] === true;
    if (isExternalBusy) {
      clickInfo.jsEvent.stopImmediatePropagation();
      this.cancelOutlookBusyEvent(clickInfo.event);
      return;
    }
  }
  private cancelOutlookBusyEvent(event: any): void {
    const extendedProps = event.extendedProps || {};
    const eventId = event.id;
    const start = event.start;
    const end = event.end;
    const emailMatch = eventId?.match(/outlook-busy-(.+?)-/);
    const email = emailMatch ? emailMatch[1] : extendedProps['email'];
    const interviewScheduleID = extendedProps['interviewScheduleID'];
    
    if (!interviewScheduleID) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Cannot cancel',
        detail: 'This slot cannot be cancelled because it is not scheduled from HiperBrains.'
      });
      return;
    }
    
    if (!eventId || !start || !end) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Invalid event',
        detail: 'This busy slot cannot be cancelled.'
      });
      return;
    }
    const displayRange = extendedProps['displayRange'] || '';
    const originalEventId = extendedProps['originalEventId'] || eventId;
    const startTime = start ? (start instanceof Date ? start.toISOString() : new Date(start).toISOString()) : undefined;
    const endTime = end ? (end instanceof Date ? end.toISOString() : new Date(end).toISOString()) : undefined;
    this.cancelOutlookEventData = {
      eventId: originalEventId,
      email: email,
      startTime: startTime,
      endTime: endTime,
      displayRange: displayRange,
      interviewScheduleID: interviewScheduleID
    };
    this.showCancelOutlookModal = true;
  }
  confirmCancelOutlookEvent(): void {
    if (!this.cancelOutlookEventData) {
      return;
    }
    const { eventId, email, startTime, endTime, interviewScheduleID } = this.cancelOutlookEventData;
    this.companySerice.cancelOutlookEvent(eventId || '', email, startTime, endTime, interviewScheduleID).subscribe({
      next: () => {
        this.toastService.add({
          severity: 'success',
          summary: 'Event cancelled',
          detail: 'The Outlook event has been removed.'
        });
        this.closeCancelOutlookModal();
        this.emitOutlookEventCancelled();
      },
      error: (error: unknown) => {
        this.toastService.add({
          severity: 'error',
          summary: 'Cancellation failed',
          detail: 'Unable to cancel the selected Outlook event.'
        });
      }
    });
  }
  closeCancelOutlookModal(): void {
    this.showCancelOutlookModal = false;
    this.cancelOutlookEventData = null;
  }
  private emitOutlookEventCancelled(): void {
    this.outlookEventCancelled.emit();
  }
  showEditOptions(event: any, arg: any) {
    event.preventDefault();
    event.stopPropagation();
    this.currentEditEvent = arg;
    if (this.editOptionsMenu) {
      this.editOptionsMenu.toggle(event);
    }
  }
  editDateAvailability() {
    if (this.currentEditEvent) {
      this.openAddAvailability();
    }
  }
  editAllWednesdays() {
    if (this.currentEditEvent) {
      this.openAddAvailability();
      setTimeout(() => {
        this.selectedAvailabilityType = 'repeat';
        this.repeatUnit = 'week';
        this.selectedWeekDays = [3];
      }, 100);
    }
  }
  handleEvents(events: EventApi[]) {
    const viewMoreEvents = events.filter(event => event.extendedProps?.['isViewMoreButton']);
    viewMoreEvents.forEach(event => {
    });
    const eventInputs: EventInput[] = events.map(event => ({
      id: event.id,
      title: event.title || '',
      start: event.start || new Date(),
      end: event.end || new Date(),
      allDay: event.allDay || false,
    }));
    this.currentEvents.set(eventInputs);
    this.changeDetector.detectChanges();
    this.forceRerenderCalendar()
    this.render = false
  }
  currentTiemZone = 'UTC';
  initialDate: any
  checkAvailability(targetDate: Date): boolean {
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const apiDate = new Date(targetDate.getTime() + (offsetMinutes * 60000));
    const targetDateString = this.formatDateForAPITimezone(apiDate);
    return this.userAvailabilityDateTime?.some((entry: any) => {
      const entryDate = new Date(entry.date);
      const entryDateString = this.formatDateForAPITimezone(entryDate);
      return entryDateString === targetDateString;
    });
  }
  has1212Data(targetDate: Date): boolean {
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const apiDate = new Date(targetDate.getTime() + (offsetMinutes * 60000));
    const targetDateString = this.formatDateForAPITimezone(apiDate);
    let data: any = []
    this.data12.forEach((entry: any) => {
      const entryDate = new Date(entry.date);
      const entryDateString = this.formatDateForAPITimezone(entryDate);
      if (entryDateString === targetDateString) {
        data.push(entry)
      }
    });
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
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const apiDate = new Date(targetDate.getTime() + (offsetMinutes * 60000));
    let day = apiDate.getUTCDay()
    let dayName: any = this.daysItems.filter((e: any) => {
      return e.index == day
    })
    return this.userAvailabilityDayTime?.some((entry: any) => {
      return dayName[0].label === entry.day;
    });
  }
  dayCellDidMount(arg: any) {
    if (!this.render && arg?.view?.type === 'dayGridMonth') {
      const firstRowElement = this.calendarComponent?.getApi()?.view?.title;
      this.initialDate = new Date(firstRowElement);
    }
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
        const initialDate = new Date(this.initialDate);
        let initialYear = initialDate.getUTCFullYear();
        let initialMonth = initialDate.getUTCMonth() + 1;
        if (initialMonth === 12) {
          initialYear++;
          initialMonth = 0;
        }
        selectedStartDate = new Date(initialYear, initialMonth, 1);
        selectedEndDate = new Date(initialYear, initialMonth + 1, 0, 23, 59, 59, 999);
      }
      let schedulerCheck = false
      schedulerCheck = this.checkForScheduledInterview(arg?.date)
      const container = this.renderer.createElement('div');
      const span = this.renderer.createElement('img');
      this.renderer.setAttribute(span, 'src', 'assets/images-v2/3dots.svg');
      this.renderer.setAttribute(span, 'alt', 'Menu');
      this.renderer.setStyle(span, 'cursor', 'pointer');
      this.renderer.setStyle(span, 'position', 'absolute');
      this.renderer.setStyle(span, 'top', '2px');
      this.renderer.setStyle(span, 'left', '2px');
      this.renderer.setStyle(span, 'width', '20px');
      this.renderer.setStyle(span, 'height', '16px');
      const span2 = this.renderer.createElement('span');
      this.renderer.addClass(span2, 'material-symbols-outlined');
      this.renderer.setStyle(span2, 'position', 'absolute');
      this.renderer.setStyle(span2, 'bottom', '2px');
      this.renderer.setStyle(span2, 'right', '2px');
      const span3 = this.renderer.createElement('span');
      this.renderer.setStyle(span3, 'position', 'absolute');
      this.renderer.setStyle(span3, 'bottom', '2px');
      this.renderer.setStyle(span3, 'left', '2px');
      this.renderer.setStyle(span3, 'visibility', 'hidden');
      this.renderer.appendChild(container, span);
      this.renderer.appendChild(container, span2);
      this.renderer.appendChild(container, span3);
      this.renderer.setProperty(span3, 'innerHTML', moment(arg.date).tz(this.getIANATimezone(this.apiTimezoneData?.timeZoneName || 'UTC')).format('YYYYMMDD'));
      const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
      const localDate = new Date(date.getTime() + (offsetMinutes * 60000));
      if (localDate >= selectedStartDate && localDate <= selectedEndDate) {
        if (this.has1212Data(new Date(arg.date))) {
          this.renderer.setProperty(span2, 'innerHTML', 'event_busy');
        } else {
          if (this.checkAvailability(new Date(arg.date))) {
          } else if (this.checkAvailabilityDayWise(new Date(arg.date))) {
          }
        }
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
        const weekButton = this.renderer.createElement('span');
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
          this.openAddAvailabilityWithWednesday();
        });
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
          this.openAddAvailability();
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
            this.resetAvailability(arg.date);
          });
        }
        let isMenuVisible = false;
        this.renderer.listen(span, 'click', (e: any) => {
          isMenuVisible = !isMenuVisible;
          this.renderer.setStyle(menuDiv, 'display', isMenuVisible ? 'flex' : 'none');
        });
        if (typeof document !== 'undefined') {
          document.addEventListener('click', (e: any) => {
            if (!menuDiv.contains(e.target) && !span.contains(e.target)) {
              this.renderer.setStyle(menuDiv, 'display', 'none');
              isMenuVisible = false;
            }
          });
        }
        this.renderer.listen(arg.el, 'mouseenter', () => {
          const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
          const localSelectedStartDate = new Date(this.selectedStartDate.getTime() + (offsetMinutes * 60000));
          const localSelectedEndDate = new Date(this.selectedEndDate.getTime() + (offsetMinutes * 60000));
          if (localDate >= localSelectedStartDate && localDate <= localSelectedEndDate) {
            this.renderer.setStyle(arg.el, 'backgroundColor', '#F3F3F9');
            this.renderer.setStyle(arg.el, 'color', 'black');
            this.renderer.setStyle(span, 'color', 'black');
          }
        });
        this.renderer.listen(arg.el, 'mouseleave', () => {
          this.renderer.removeStyle(arg.el, 'backgroundColor');
          this.renderer.setStyle(arg.el, 'color', 'black');
          this.renderer.removeStyle(span, 'color');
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
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const inputDate = new Date(data.getTime() + (offsetMinutes * 60000));
    const formattedInputDate = this.formatDateForAPITimezone(inputDate);
    const temp = this.initialData;
    const extractDatePart = (dateString: string) => {
      return dateString.includes('T') ? dateString.split('T')[0] : dateString;
    };
    const initialIndex = temp.findIndex((initialItem: any) => {
      const initialDate = new Date(initialItem.date);
      const initialDateString = this.formatDateForAPITimezone(initialDate);
      const comparisonDate = formattedInputDate;
      return initialDateString === comparisonDate;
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
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const apiDate = new Date(targetDate.getTime() + (offsetMinutes * 60000));
    const apiDateString = this.formatDateForAPITimezone(apiDate);
    const dateAvailability = this.userAvailabilityDateTime?.find(dateTime => dateTime.date.startsWith(apiDateString));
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
    this.selectedDateCalendar = [date]
    this.showDateAvailability = true
    this.editDatewiseData(date)
  }
  viewEvent(data: any) {
    this.calendarComponent.getApi().changeView('timeGridDay', data);
  }
  addUpdateWeekAvailability(day?: any, action?: any) {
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
  resetAvailability(date?: any) {
    let dateObj = new Date(date);
    dateObj.setDate(dateObj.getDate() + 1);
    dateObj.setUTCHours(0, 0, 0, 0);
    let midnightUTCString = dateObj.toISOString();
    date = midnightUTCString;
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
    const rangeStart = this.selectedStartDate instanceof Date ? this.selectedStartDate.toISOString() : this.selectedStartDate;
    const rangeEnd = this.selectedEndDate instanceof Date ? this.selectedEndDate.toISOString() : this.selectedEndDate;
    this.currentStatus.emit({
      month: this.currentActiveMonth,
      year: this.currentActiveYear,
      start: rangeStart,
      end: rangeEnd
    })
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
    if (changes['render']?.currentValue) {
      this.render = changes['render']?.currentValue
      if (this.render) {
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
  fetchAvailability() {
    this.loadingService.showLoading()
    let data = this.inputData
    this.dateWiseTime = []
    if (this.apiTimezoneData?.timeZoneName && this.apiTimezoneData?.utcOffset) {
      this.currentTiemZone = this.apiTimezoneData.timeZoneName;
    } else {
      this.apiTimezoneData = {
        timeZoneName: 'UTC',
        utcOffset: '+00:00'
      };
      this.currentTiemZone = 'UTC';
    }
    this.processAvailabilityData(data);
    this.loadingService.hideLoading();
  }
  processAvailabilityData(data: any) {
    this.showCalendar = true;
    this.calendarOptions.update((options) => ({
      ...options,
      initialEvents: this.convertAvailabilityToEvents(),
      dayCellDidMount: this.dayCellDidMount.bind(this)
    }));
    this.userAvailabilityDateTime = data?.userAvailabilityDateTime || [];
    this.userAvailabilityDayTime = data?.userAvailabilityDayTime || [];
    data?.userAvailabilityDateTime?.forEach((dateAvailability: any) => {
      let formObject: any = {
        date: dateAvailability.date,
        data: []
      };
      dateAvailability.availabilityTimeDTO?.forEach((timeSlot: any) => {
        if (timeSlot.startTime && timeSlot.endTime) {
          formObject.data.push({
            ...timeSlot,
            startTime: timeSlot.startTime,
            endTime: timeSlot.endTime
          });
        }
      });
      if (formObject.data.length > 0) {
        this.dateWiseTime.push(formObject);
      }
    });
    data?.userAvailabilityDayTime?.forEach((dayAvailability: any) => {
      if (dayAvailability.day && dayAvailability.availabilityTimeDTO) {
        const dayIndex = this.weekDays.findIndex(d => d.name === dayAvailability.day);
        if (dayIndex !== -1) {
          dayAvailability.availabilityTimeDTO.forEach((timeSlot: any) => {
            if (timeSlot.startTime && timeSlot.endTime) {
              this.addData(this.weekDays[dayIndex], {
                ...timeSlot,
                startTime: timeSlot.startTime,
                endTime: timeSlot.endTime
              });
            }
          });
        }
      }
    });
    this.updateCalendarEvents();
  }
  formatTimeTo24Hour(time: string): string {
    if (!time) return '';
    if (time.match(/^\d{2}:\d{2}$/)) {
      return time;
    }
    const match = time.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
    if (match) {
      let hours = parseInt(match[1]);
      const minutes = match[2];
      const period = match[3].toUpperCase();
      if (period === 'PM' && hours < 12) {
        hours += 12;
      } else if (period === 'AM' && hours === 12) {
        hours = 0;
      }
      return `${hours.toString().padStart(2, '0')}:${minutes}`;
    }
    return time;
  }
  fetchAvailabilityDataWithTimezone(data: any) {
    this.showCalendar = true;
    this.calendarOptions.update((options) => ({
      ...options,
      initialEvents: this.convertAvailabilityToEvents(),
      dayCellDidMount: this.dayCellDidMount.bind(this)
    }));
    data?.userAvailabilityDateTime?.forEach((dat: any) => {
      let formObject = <any>{}
      formObject.date = dat.date
      formObject.data = dat.availabilityTimeDTO.map((timeSlot: any) => {
        if (timeSlot.startTime && timeSlot.endTime) {
          const localStartTime = this.utcToLocal(timeSlot.startTime, this.apiTimezoneData?.utcOffset || "+00:00");
          const localEndTime = this.utcToLocal(timeSlot.endTime, this.apiTimezoneData?.utcOffset || "+00:00");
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
    data?.userAvailabilityDayTime?.forEach((dataaa: any) => {
      if (dataaa.day != '') {
        let index = this.weekDays.findIndex(d => d.name === dataaa.day)
        if (index !== -1 && dataaa.availabilityTimeDTO && Array.isArray(dataaa.availabilityTimeDTO)) {
          dataaa.availabilityTimeDTO.forEach((innerData: any) => {
            if (innerData && typeof innerData === 'object') {
              if (innerData.startTime && innerData.endTime) {
                try {
                  const localStartTime = this.utcToLocal(innerData.startTime, this.apiTimezoneData?.utcOffset || "+00:00");
                  const localEndTime = this.utcToLocal(innerData.endTime, this.apiTimezoneData?.utcOffset || "+00:00");
                  const timeSlot = {
                    ...innerData,
                    startTime: localStartTime,
                    endTime: localEndTime,
                    utcStartTime: innerData.startTime,
                    utcEndTime: innerData.endTime
                  };
                  this.addData(this.weekDays[index], timeSlot)
                } catch (error) {
                  console.error('Error converting weekly time:', error);
                  this.addData(this.weekDays[index], innerData)
                }
              } else {
                this.addData(this.weekDays[index], innerData)
              }
            }
          })
        }
      }
    })
    this.fetchedDayWiseDate = JSON.parse(JSON.stringify(this.weeklyHoursFormGroup.value))
    this.cleanupPastAvailability();
    this.convertInitialDataWithTimezone();
    this.updateCalendarEvents();
    this.refreshAllDataWithTimezone();
    this.debugAvailabilityData();
    this.loadingService.hideLoading()
  }
  updateCalendarEvents(): void {
    if (this.dateWiseTime && this.dateWiseTime.length > 0) {
      this.userAvailabilityDateTime = this.dateWiseTime.map((dateData: any) => ({
        date: dateData.date,
        availabilityTimeDTO: dateData.data || []
      }));
    }
    if (this.weeklyHoursFormGroup.value) {
      this.userAvailabilityDayTime = [];
      Object.keys(this.weeklyHoursFormGroup.value).forEach((day: string) => {
        const dayData = this.weeklyHoursFormGroup.value[day];
        if (dayData && dayData.length > 0) {
          this.userAvailabilityDayTime.push({
            day: day,
            availabilityTimeDTO: dayData
          });
        }
      });
    }
    this.syncDataStructures();
    if (this.calendarComponent) {
      this.calendarOptions.update((options) => ({
        ...options,
        events: this.convertAvailabilityToEvents(),
        dayCellDidMount: this.dayCellDidMount.bind(this)
      }));
      this.calendarComponent.getApi().refetchEvents();
      this.changeDetector.detectChanges();
    }
    this.refreshExistingAvailability();
  }
  fetchAvailabilityFallback(data: any) {
    this.dateWiseTime = []
    data?.userAvailabilityDateTime?.forEach((dat: any) => {
      let formObject = <any>{}
      formObject.date = dat.date
      formObject.data = dat.availabilityTimeDTO.map((timeSlot: any) => {
        if (timeSlot.startTime && timeSlot.endTime) {
          const normalizedStartTime = this.normalizeTimeTo24Hour(timeSlot.startTime);
          const normalizedEndTime = this.normalizeTimeTo24Hour(timeSlot.endTime);
          return {
            ...timeSlot,
            startTime: normalizedStartTime,
            endTime: normalizedEndTime
          };
        }
        return timeSlot;
      });
      this.dateWiseTime.push(formObject)
    })
    this.filterDatewiseData()
    this.sortDatewiseTime()
    this.fetchedDateWiseData = JSON.parse(JSON.stringify(this.dateWiseTime))
    data?.userAvailabilityDayTime?.forEach((dataaa: any) => {
      if (dataaa.day != '') {
        let index = this.weekDays.findIndex(d => d.name === dataaa.day)
        if (index !== -1 && dataaa.availabilityTimeDTO && Array.isArray(dataaa.availabilityTimeDTO)) {
          dataaa.availabilityTimeDTO.forEach((innerData: any) => {
            if (innerData && typeof innerData === 'object') {
              if (innerData.startTime && innerData.endTime) {
                try {
                  const normalizedStartTime = this.normalizeTimeTo24Hour(innerData.startTime);
                  const normalizedEndTime = this.normalizeTimeTo24Hour(innerData.endTime);
                  const timeSlot = {
                    ...innerData,
                    startTime: normalizedStartTime,
                    endTime: normalizedEndTime
                  };
                  this.addData(this.weekDays[index], timeSlot)
                } catch (error) {
                  this.addData(this.weekDays[index], innerData)
                }
              } else {
                this.addData(this.weekDays[index], innerData)
              }
            }
          })
        }
      }
    })
    this.fetchedDayWiseDate = JSON.parse(JSON.stringify(this.weeklyHoursFormGroup.value))
    this.cleanupPastAvailability();
    this.updateCalendarEvents();
    this.refreshExistingAvailability();
    this.loadingService.hideLoading()
  }
  disableSave = false
  fetchAvailabilityRedirect() {
    this.loadingService.showLoading()
    const logdata: any = localStorage.getItem('loginData');
    const loginData: any = logdata ? JSON.parse(logdata) : null;
    const userId = loginData?.userID || loginData?.user?.userID;
    this.availabilitySrvc.getCandidateAvailabilityV2(userId, new Date().toISOString().split('T')[0]).subscribe({
      next: (userOffsetData: any) => {
        const userUtcOffset = userOffsetData?.utcOffset || 0;
        this.availabilitySrvc.getAvailabilityByUserRedirect(this.token).subscribe({
          next: (data: any) => {
            this.disableSave = false
            setTimeout(() => {
              this.dateWiseTime = []
              data.data.userAvailabilityDateTime.forEach((dat: any) => {
                let formObject = <any>{}
                formObject.date = dat.date
                formObject.data = dat.availabilityTimeDTO.map((timeSlot: any) => {
                  if (timeSlot.startTime && timeSlot.endTime) {
                    return {
                      ...timeSlot,
                      startTime: timeSlot.startTime,
                      endTime: timeSlot.endTime,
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
              data.data.userAvailabilityDayTime.forEach((dataaa: any) => {
                if (dataaa.day != '') {
                  let index = this.weekDays.findIndex(d => d.name === dataaa.day)
                  dataaa.availabilityTimeDTO.forEach((innerData: any) => {
                    if (innerData.startTime && innerData.endTime) {
                      const timeSlot = {
                        ...innerData,
                        startTime: innerData.startTime,
                        endTime: innerData.endTime,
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
              this.cleanupPastAvailability();
              this.refreshExistingAvailability();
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
      },
      error: (offsetErr: any) => {
        this.fetchAvailabilityRedirectFallback();
      }
    })
  }
  fetchAvailabilityRedirectFallback() {
    this.loadingService.showLoading()
    this.availabilitySrvc.getAvailabilityByUserRedirect(this.token).subscribe({
      next: (data: any) => {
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
          this.cleanupPastAvailability();
          this.refreshExistingAvailability();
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
    if (fetchedValue && fetchedValue.startTime && fetchedValue.endTime) {
      try {
        if (typeof fetchedValue.startTime === 'string' && typeof fetchedValue.endTime === 'string') {
          if (fetchedValue.utcStartTime && fetchedValue.utcEndTime) {
            const localTimeSlot = {
              ...fetchedValue,
              startTime: fetchedValue.startTime,
              endTime: fetchedValue.endTime,
              utcStartTime: fetchedValue.utcStartTime,
              utcEndTime: fetchedValue.utcEndTime
            };
            this.getFromarrayControls(data.name)?.push(this.createWeeklyHours(localTimeSlot));
          } else {
            this.getFromarrayControls(data.name)?.push(this.createWeeklyHours(fetchedValue));
          }
        } else {
          this.getFromarrayControls(data.name)?.push(this.createWeeklyHours(fetchedValue));
        }
      } catch (error) {
        console.error('Error processing time data:', error);
        this.getFromarrayControls(data.name)?.push(this.createWeeklyHours(fetchedValue));
      }
    } else {
      this.getFromarrayControls(data.name)?.push(this.createWeeklyHours(fetchedValue));
    }
    this.refreshExistingAvailability();
    this.existingAvailabilityList = this.getExistingAvailability();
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
    this.emitAvailabilityPayload();
  }
  checkIfHasInterview(date: any, index: any) {
    let temp = this.initialData;
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const inputDate = new Date(date[0].getTime() + (offsetMinutes * 60000));
    const formattedInputDate = this.formatDateForAPITimezone(inputDate);
    const initialIndex = temp.findIndex((initialItem: any) => {
      const itemDate = new Date(initialItem.date.getTime() + (offsetMinutes * 60000));
      const itemDateString = this.formatDateForAPITimezone(itemDate);
      return itemDateString === formattedInputDate;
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
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const inputDate = new Date(date.getTime() + (offsetMinutes * 60000));
    const formattedInputDate = this.formatDateForAPITimezone(inputDate);
    const initialIndex = temp.findIndex((initialItem: any) => {
      const itemDate = new Date(initialItem.date.getTime() + (offsetMinutes * 60000));
      const itemDateString = this.formatDateForAPITimezone(itemDate);
      return itemDateString === formattedInputDate;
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
    return text
  }
  showTooltip: any;
  currentInterview: any;
  tooltipPosition = 'top';
  interviews = {
    startTime: "09:15",
    endTime: "11:15",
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
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const inputDate = new Date(date?.event?._instance?.range?.start.getTime() + (offsetMinutes * 60000));
    const formattedInputDate = this.formatDateForAPITimezone(inputDate);
    return formattedInputDate
  }
  returnTipDate(date: any, extraParam: any) {
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const inputDate = new Date(date?.event?._instance?.range?.start.getTime() + (offsetMinutes * 60000));
    const formattedInputDate = this.formatDateForAPITimezone(inputDate).replace(/-/g, '');
    const result = formattedInputDate + this.returnSpacedRemovedTitle(extraParam);
    return result;
  }
  returnSpacedRemovedTitle(extraParam: any) {
    return extraParam.replace(/\s/g, '')
  }
  fetchPopupData(date: any, range: any, event: MouseEvent) {
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const inputDate = new Date(date?.event?._instance?.range?.start.getTime() + (offsetMinutes * 60000));
    const formattedInputDate = this.formatDateForAPITimezone(inputDate);
    let hasInterviewData = false;
    let interviewData: any = null;
    this.userAvailabilityDateTime.forEach((e: any) => {
      const entryDate = new Date(e.date);
      const entryDateString = this.formatDateForAPITimezone(entryDate);
      if (entryDateString === formattedInputDate) {
        e.availabilityTimeDTO.forEach((dat: any) => {
          if (`${dat.startTime}-${dat.endTime}` === this.filterAvail(range)) {
            if (dat.isInterviewScheduled === true && dat.interviewScheduleID) {
              hasInterviewData = true;
              interviewData = dat;
            }
          }
        });
      }
    });
    if (!hasInterviewData && this.initialData) {
      this.initialData.forEach((e: any) => {
        const entryDate = new Date(e.date);
        const entryDateString = this.formatDateForAPITimezone(entryDate);
        if (entryDateString === formattedInputDate) {
          e.availabilityTimeDTO.forEach((dat: any) => {
            if (`${dat.startTime}-${dat.endTime}` === this.filterAvail(range)) {
              if (dat.isInterviewScheduled === true && dat.interviewScheduleID) {
                hasInterviewData = true;
                interviewData = dat;
              }
            }
          });
        }
      });
    }
    if (hasInterviewData && interviewData) {
      const matchedToday = this.todayInterviews.find((intv: any) =>
        intv.interviewscheduleID === interviewData.interviewScheduleID
      );
      const matchedExternal = this.interviewList.find((intv: any) =>
        intv.interviewscheduleID === interviewData.interviewScheduleID
      );
      const hasTodayLink = !!matchedToday?.joinLink;
      const hasExternalLink = !!matchedExternal?.joinLink;
      if (hasTodayLink && !hasExternalLink) {
        interviewData.joinLink = matchedToday.joinLink;
      } else if (!hasTodayLink && hasExternalLink) {
        interviewData.joinLink = matchedExternal.joinLink;
      }
    }
    if (hasInterviewData && interviewData) {
      this.currentInterview = interviewData;
      this.showTooltip = true;
      const tipDate = this.returnTipDate(date, range);
      this.showDiv(tipDate);
      this.tooltipPosition = this.calculateTooltipPosition(event.target as HTMLElement);
      this.changeDetector.detectChanges();
    } else {
      this.showTooltip = false;
      this.currentInterview = null;
    }
  }
  loadTodayInterviewSchedule(userId: number, fromDate?: Date | "", toDate?: Date | ""): void {
    this.candidateService.getJobSeekerInterviewSchedule(userId, fromDate, toDate)
      .subscribe({
        next: (response) => {
          if (response.success && response.data) {
            this.todayInterviews = response.data.todayInterview || [];
          } else {
            this.handleError(response.message || "No interviews found for today.");
          }
        },
        error: (err) => {
          this.handleError(err.message || "Failed to load today's interviews.");
        }
      });
  }
  interviewList: any[] = [];
  loadTodayInterviewScheduleForInterviewer(interviewerId: number, fromDate?: Date | '', toDate?: Date | ''): void {
    this.interviewerService.getinterviewdashboardinterviewsection(interviewerId, fromDate, toDate)
      .subscribe({
        next: (response: any) => {
          if (response?.success && response?.data?.externalInterviewerTodayList) {
            this.interviewList = response.data.externalInterviewerTodayList;
          } else {
            this.interviewList = [];
            this.handleError(response?.message || "No interviews found for the interviewer.");
          }
        },
        error: (err) => {
          this.interviewList = [];
          this.handleError(err.message || "Failed to load interviewer's schedule.");
        }
      });
  }
  handleError(message: string): void {
    this.toastService.add({ severity: 'error', summary: 'Error', detail: message });
  }
  @ViewChildren('dynamicDiv') dynamicDivs!: QueryList<ElementRef>;
  showDiv(id: string) {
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
    this.showTooltip = false;
    this.displayPopdate = null
    this.hideDiv(this.returnTipDate(date, extraParam))
    this.changeDetector.detectChanges();
  }
  hideDiv(id: string) {
    const div = this.dynamicDivs.find((div) => div.nativeElement.id === id);
    if (div) {
      this.renderer.setStyle(div.nativeElement, 'display', 'none');
    } else {
    }
  }
  calculateTooltipPosition(element: HTMLElement): string {
    if (!isPlatformBrowser(this.platformId)) {
      return 'bottom';
    }
    const rect = element.getBoundingClientRect();
    const viewWidth = window.innerWidth;
    const viewHeight = window.innerHeight;
    const spaceTop = rect.top;
    const spaceBottom = viewHeight - rect.bottom;
    const spaceLeft = rect.left;
    const spaceRight = viewWidth - rect.right;
    const tooltipWidth = 300;
    const tooltipHeight = 200;
    if (spaceBottom >= tooltipHeight) {
      return 'bottom';
    } else if (spaceTop >= tooltipHeight) {
      return 'top';
    } else if (spaceRight >= tooltipWidth) {
      return 'right';
    } else if (spaceLeft >= tooltipWidth) {
      return 'left';
    } else {
      const maxSpace = Math.max(spaceTop, spaceBottom, spaceLeft, spaceRight);
      if (maxSpace === spaceBottom) return 'bottom';
      if (maxSpace === spaceTop) return 'top';
      if (maxSpace === spaceRight) return 'right';
      return 'left';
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
  saveDateWiseTime(): void {
    if (this.selectedAvailabilityType === 'repeat') {
      if (this.selectedWeekDays && this.selectedWeekDays.length > 0 && this.selectedTimeSlots && this.selectedTimeSlots.length > 0) {
        const uiToDayNameMap: { [key: number]: string } = {
          0: 'Monday',
          1: 'Tuesday',
          2: 'Wednesday',
          3: 'Thursday',
          4: 'Friday',
          5: 'Saturday',
          6: 'Sunday'
        };
        this.selectedWeekDays.forEach(dayIndex => {
          const dayName = uiToDayNameMap[dayIndex];
          const existingDaySlots = this.getFromarrayControls(dayName)?.value || [];
          const newTimeSlots = this.selectedTimeSlots.map(timeSlot => {
            const [startTime, endTime] = timeSlot.split('-');
            const referenceDate = this.selectedDateCalendar && this.selectedDateCalendar.length > 0
              ? new Date(this.selectedDateCalendar[0])
              : new Date();
            const utcStartTime = this.convertLocalTimeToUTC(startTime, referenceDate);
            const utcEndTime = this.convertLocalTimeToUTC(endTime, referenceDate);
            return {
              startTime: startTime,
              endTime: endTime,
              utcStartTime: utcStartTime,
              utcEndTime: utcEndTime,
              isConvertedToUtc: true
            };
          });
          const mergedSlots = this.mergeTimeSlots(existingDaySlots, newTimeSlots);
          const dayFormArray = this.getFromarrayControls(dayName);
          if (dayFormArray) {
            dayFormArray.clear();
            mergedSlots.forEach((slot: any) => {
              dayFormArray.push(this.createWeeklyHours(slot));
            });
          }
        });
      }
    } else {
      this.dateWiseTime = [];
      const utcOffset = this.apiTimezoneData?.utcOffset || '+00:00';
      if (!this.apiTimezoneData?.utcOffset) {
        console.warn('⚠️ No UTC offset available! Using default +00:00');
      }
      this.selectedDateCalendar.forEach((date: any) => {
        let formObject: any = {};
        formObject.date = date;
        const existingSlots = this.getExistingSlotsForDate(date);
        const newTimeSlots = this.selectedTimeSlots.map(timeSlot => {
          const [startTime, endTime] = timeSlot.split('-');
          const utcStartTime = this.convertLocalTimeToUTC(startTime, date);
          const utcEndTime = this.convertLocalTimeToUTC(endTime, date);
          const result = {
            startTime: startTime,
            endTime: endTime,
            originalLocalTime: `${startTime}-${endTime}`,
            utcStartTime: utcStartTime,
            utcEndTime: utcEndTime,
            isConvertedToUtc: true
          };
          return result;
        });
        let mergedSlots = [...newTimeSlots];
        if (existingSlots && existingSlots.length > 0) {
          const convertedExistingSlots = this.convertExistingSlotsToUTC(existingSlots, date);
          mergedSlots = this.mergeTimeSlots(convertedExistingSlots, newTimeSlots);
        }
        formObject.data = mergedSlots;
        this.dateWiseTime.push(formObject);
      });
    }
    const wasRepeatSelected = this.selectedAvailabilityType === 'repeat';
    const savedEndDate = this.endDate;
    this.selectedDateCalendar = [];
    this.selectedTimeSlots = [];
    this.showWeeklyHoursDialog = false;
    this.refreshExistingAvailability();
    this.availabilityCommunicationService.triggerSaveAvailability();
    this.preparePayload();
    if (wasRepeatSelected) {
    }
    this.toastService.add({
      severity: 'success',
      summary: 'Success',
      detail: 'Availability saved and API call triggered!',
      life: 3000
    });
  }
  private getExistingSlotsForDate(date: Date): any[] {
    const existingSlots: any[] = [];
    const dateStr = new Date(date).toDateString();
    if (this.userAvailabilityDateTime && this.userAvailabilityDateTime.length > 0) {
      const dateData = this.userAvailabilityDateTime.find((item: any) => {
        const itemDate = new Date(item.date);
        return itemDate.toDateString() === dateStr;
      });
      if (dateData && dateData.availabilityTimeDTO && dateData.availabilityTimeDTO.length > 0) {
        existingSlots.push(...dateData.availabilityTimeDTO);
      }
    }
    if (this.dateWiseTime && this.dateWiseTime.length > 0) {
      const existingDateData = this.dateWiseTime.find((item: any) => {
        const itemDate = new Date(item.date);
        return itemDate.toDateString() === dateStr;
      });
      if (existingDateData && existingDateData.data && existingDateData.data.length > 0) {
        existingSlots.push(...existingDateData.data);
      }
    }
    return existingSlots;
  }
  private convertExistingSlotsToUTC(existingSlots: any[], date: Date): any[] {
    return existingSlots.map(slot => {
      if (slot.isConvertedToUtc && slot.utcStartTime && slot.utcEndTime) {
        return slot;
      }
      const startTime = slot.startTime;
      const endTime = slot.endTime;
      const utcStartTime = this.convertLocalTimeToUTC(startTime, date);
      const utcEndTime = this.convertLocalTimeToUTC(endTime, date);
      return {
        ...slot,
        startTime: startTime,
        endTime: endTime,
        originalLocalTime: `${startTime}-${endTime}`,
        utcStartTime: utcStartTime,
        utcEndTime: utcEndTime,
        isConvertedToUtc: true
      };
    });
  }
  private mergeTimeSlots(existingSlots: any[], newSlots: any[]): any[] {
    const merged = [...existingSlots];
    newSlots.forEach(newSlot => {
      const isDuplicate = merged.some(existingSlot => {
        return existingSlot.startTime === newSlot.startTime &&
          existingSlot.endTime === newSlot.endTime;
      });
      if (!isDuplicate) {
        merged.push(newSlot);
      }
    });
    return merged;
  }
  selectedCalendarDate: any
  isDateEmpty: boolean = false;
  editDatewiseData(data: any) {
    this.isDateEmpty = false;
    this.getDateArray.clear()
    this.showCalendar = true
    this.selectedCalendarDate = data
    let targetDateUTC: any = this.formatDateForAPITimezone(new Date(data));
    let temp: any = this.userAvailabilityDateTime.filter((item: any) => {
      const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
      let localDate: any = new Date(item?.date.getTime() + (offsetMinutes * 60000));
      let localDateString = this.formatDateForAPITimezone(localDate);
      if (localDateString === targetDateUTC) {
        return item
      }
    });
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
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const apiDate = new Date(targetDate.getTime() + (offsetMinutes * 60000));
    let day = apiDate.getDay()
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
    this.emitAvailabilityPayload();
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
    this.selectedWeekDay = []
    this.showDateAvailability = false
    this.showWeekAvailability = false
    const weeklyData = this.selectedAvailabilityType === 'oneTime' ? {} : this.weeklyHoursFormGroup.value;
    const initialWeeklyData = this.selectedAvailabilityType === 'oneTime' ? {} : this.fetchedDayWiseDate;
    let fp = this.finalPayload(this.dateWiseTime, weeklyData, this.fetchedDateWiseData, initialWeeklyData)
    formObject.userAvailabilityDateTime = fp.userAvailabilityDateTime;
    if (this.selectedAvailabilityType === 'oneTime') {
      formObject.userAvailabilityDayTime = [];
    } else {
      formObject.userAvailabilityDayTime = fp.userAvailabilityDayTime;
    }
    if (this.selectedAvailabilityType === 'repeat' && this.endDate) {
      const [year, month, day] = this.endDate.split('-').map(Number);
      const endDateObj = new Date(year, month - 1, day, 23, 59, 59, 999);
      const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || '+00:00');
      const utcEndDate = new Date(endDateObj.getTime() - (offsetMinutes * 60000));
      const endDateISOString = utcEndDate.toISOString();
      if (formObject.userAvailabilityDayTime && Array.isArray(formObject.userAvailabilityDayTime)) {
        formObject.userAvailabilityDayTime.forEach((dayEntry: any) => {
          dayEntry.endDate = endDateISOString;
        });
      }
    } else if (this.selectedAvailabilityType === 'repeat' && !this.endDate) {
      console.warn('⚠️ Repeat option selected but endDate is not set');
    }
    formObject.dataChangedToUtc = true
    const rangeStart = this.selectedStartDate instanceof Date ? this.selectedStartDate.toISOString() : this.selectedStartDate;
    const rangeEnd = this.selectedEndDate instanceof Date ? this.selectedEndDate.toISOString() : this.selectedEndDate;
    this.currentStatus.emit({
      month: this.currentActiveMonth,
      year: this.currentActiveYear,
      start: rangeStart,
      end: rangeEnd
    })
    if (this.isDateEmpty && formObject.userAvailabilityDateTime.length == 0 && formObject.userAvailabilityDayTime.length == 0) {
      let fo = {
        date: this.convertToDateISOString(this.selectedCalendarDate),
        availabilityTimeDTO: [{
          startTime: '00:00',
          endTime: '00:00'
        }],
        weeklyReset: false
      }
      formObject.userAvailabilityDateTime.push(fo);
    }
    if (formObject.userAvailabilityDayTime && Array.isArray(formObject.userAvailabilityDayTime)) {
      formObject.userAvailabilityDayTime.forEach((entry: any, index: number) => {
      });
    }
    this.payload.emit(formObject);
  }
  finalPayload(newDateData: any, newDayData: any, initialDateData: any, initialDayData: any) {
    let initialData: any = { userAvailabilityDateTime: initialDateData || [], userAvailabilityDayTime: [] }
    let finlaData: any = { userAvailabilityDateTime: newDateData || [], userAvailabilityDayTime: [] }
    if (initialData.userAvailabilityDateTime && Array.isArray(initialData.userAvailabilityDateTime)) {
      initialData.userAvailabilityDateTime = initialData.userAvailabilityDateTime.map((e: any) => {
        let fo = { ...e }
        fo.availabilityTimeDTO = fo.data
        delete fo.data
        return fo
      })
    } else {
      initialData.userAvailabilityDateTime = []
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
    } else {
      finlaData.userAvailabilityDateTime = []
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
    if (initialData.userAvailabilityDateTime && Array.isArray(initialData.userAvailabilityDateTime)) {
      initialData.userAvailabilityDateTime = initialData.userAvailabilityDateTime.map((e: any) => {
        let fo = { ...e }
        fo.date = this.convertToDateISOString(e?.date)
        return fo
      })
    }
    if (finlaData.userAvailabilityDateTime && Array.isArray(finlaData.userAvailabilityDateTime)) {
      finlaData.userAvailabilityDateTime = finlaData.userAvailabilityDateTime.map((e: any) => {
        let fo = { ...e }
        fo.date = this.convertToDateISOString(e?.date)
        return fo
      })
    }
    if (initialData.userAvailabilityDateTime && Array.isArray(initialData.userAvailabilityDateTime)) {
      initialData.userAvailabilityDateTime.forEach((userAvailability: any, initialIndex: any) => {
        const { availabilityTimeDTO, date } = userAvailability;
        availabilityTimeDTO?.forEach((timeSlot: any, outerIndex: any) => {
          if (timeSlot?.isInterviewScheduled) {
            let finalDataIndex = finlaData.userAvailabilityDateTime.findIndex(
              (finalSlot: any) => finalSlot.date === date
            );
            if (finalDataIndex !== -1) {
              let availabilityTime = finlaData.userAvailabilityDateTime[finalDataIndex].availabilityTimeDTO;
              let innerIndex = availabilityTime.findIndex(
                (finalTimeSlot: any) =>
                  finalTimeSlot.startTime === timeSlot.startTime &&
                  finalTimeSlot.endTime === timeSlot.endTime
              );
              if (innerIndex !== -1) {
                finlaData.userAvailabilityDateTime[finalDataIndex].availabilityTimeDTO[innerIndex] =
                  initialData.userAvailabilityDateTime[initialIndex].availabilityTimeDTO[outerIndex];
              }
            }
          }
        });
      });
    }
    const isDataConvertedToUtc = finlaData.userAvailabilityDateTime?.some((item: any) =>
      item.availabilityTimeDTO?.some((slot: any) => slot.isConvertedToUtc)
    );
    let finalUtc, initialUtc;
    if (isDataConvertedToUtc) {
      const cleanedFinlaData = this.cleanConvertedDataStructure(finlaData);
      finalUtc = this.availabilitySrvc.mergeSameDateDataSet(cleanedFinlaData);
      initialUtc = this.availabilitySrvc.mergeSameDateDataSet(this.convertToApiTimezone(initialData));
    } else {
      finalUtc = this.availabilitySrvc.mergeSameDateDataSet(this.convertToApiTimezone(finlaData));
      initialUtc = this.availabilitySrvc.mergeSameDateDataSet(this.convertToApiTimezone(initialData));
    }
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
    let filteredData = this.converisonSrvc.adjustAvailabilityData(initialUtc, finalUtc)
    filteredData.userAvailabilityDateTime = filteredData.userAvailabilityDateTime.map((e: any) => {
      let fo = { ...e }
      fo.date = this.convertToDateISOString(e?.date)
      return fo
    })
    return filteredData
  }
  cleanConvertedDataStructure(data: any) {
    let result: any = {
      userAvailabilityDateTime: [],
      userAvailabilityDayTime: []
    }
    if (data.userAvailabilityDateTime) {
      data.userAvailabilityDateTime.forEach((e: any) => {
        let fo: any = {}
        fo.date = JSON.parse(JSON.stringify(e?.date))
        fo.availabilityTimeDTO = []
        e.availabilityTimeDTO.forEach((te: any) => {
          if (te?.startTime !== te?.endTime) {
            const cleanTimeSlot: any = {
              startTime: te?.utcStartTime || te?.startTime,
              endTime: te?.utcEndTime || te?.endTime,
              isInterviewScheduled: te?.isInterviewScheduled,
              interviewScheduleID: te?.interviewScheduleID,
              interviewScheduleTitle: te?.interviewScheduleTitle
            }
            if (cleanTimeSlot.startTime && cleanTimeSlot.endTime) {
              fo.availabilityTimeDTO.push(cleanTimeSlot)
            }
          }
        })
        if (fo.availabilityTimeDTO.length > 0) {
          result.userAvailabilityDateTime.push(fo)
        }
      })
    }
    if (data.userAvailabilityDayTime) {
      data.userAvailabilityDayTime.forEach((e: any) => {
        let fo: any = {}
        fo.day = JSON.parse(JSON.stringify(e.day))
        fo.availabilityTimeDTO = []
        e.availabilityTimeDTO.forEach((te: any) => {
          if (te?.startTime !== te?.endTime) {
            const cleanTimeSlot: any = {
              startTime: te?.utcStartTime || te?.startTime,
              endTime: te?.utcEndTime || te?.endTime,
              isInterviewScheduled: te?.isInterviewScheduled,
              interviewScheduleID: te?.interviewScheduleID,
              interviewScheduleTitle: te?.interviewScheduleTitle
            }
            if (cleanTimeSlot.startTime && cleanTimeSlot.endTime) {
              fo.availabilityTimeDTO.push(cleanTimeSlot)
            }
          }
        })
        if (fo.availabilityTimeDTO.length > 0) {
          result.userAvailabilityDayTime.push(fo)
        }
      })
    }
    return result
  }
  convertToApiTimezone(data: any) {
    let result: any = {
      userAvailabilityDateTime: [],
      userAvailabilityDayTime: []
    }
    if (data.userAvailabilityDateTime) {
      data.userAvailabilityDateTime.forEach((e: any) => {
        let fo: any = {}
        fo.date = JSON.parse(JSON.stringify(e?.date))
        fo.availabilityTimeDTO = []
        e.availabilityTimeDTO.forEach((te: any) => {
          if (te?.startTime !== te?.endTime) {
            const convertedStartTime = te?.utcStartTime || this.convertTimeToApiTimezone(te?.startTime)
            const convertedEndTime = te?.utcEndTime || this.convertTimeToApiTimezone(te?.endTime)
            if (convertedStartTime && convertedEndTime) {
              let innerFo: any = {
                startTime: convertedStartTime,
                endTime: convertedEndTime,
                isInterviewScheduled: te?.isInterviewScheduled,
                interviewScheduleID: te?.interviewScheduleID,
                interviewScheduleTitle: te?.interviewScheduleTitle
              }
              fo.availabilityTimeDTO.push(innerFo)
            }
          }
        })
        if (fo.availabilityTimeDTO.length > 0) {
          result.userAvailabilityDateTime.push(fo)
        }
      })
    }
    if (data.userAvailabilityDayTime) {
      data.userAvailabilityDayTime.forEach((e: any) => {
        let fo: any = {}
        fo.day = JSON.parse(JSON.stringify(e.day))
        fo.availabilityTimeDTO = []
        e.availabilityTimeDTO.forEach((te: any) => {
          if (te?.startTime !== te?.endTime) {
            const convertedStartTime = te?.utcStartTime || this.convertTimeToApiTimezone(te?.startTime)
            const convertedEndTime = te?.utcEndTime || this.convertTimeToApiTimezone(te?.endTime)
            if (convertedStartTime && convertedEndTime) {
              let innerFo: any = {
                startTime: convertedStartTime,
                endTime: convertedEndTime,
                isInterviewScheduled: te?.isInterviewScheduled,
                interviewScheduleID: te?.interviewScheduleID,
                interviewScheduleTitle: te?.interviewScheduleTitle
              }
              fo.availabilityTimeDTO.push(innerFo)
            }
          }
        })
        if (fo.availabilityTimeDTO.length > 0) {
          result.userAvailabilityDayTime.push(fo)
        }
      })
    }
    return result
  }
  configureMomentTimezone(): void {
    try {
      const apiTimezone = this.apiTimezoneData?.timeZoneName || 'UTC';
      const ianaTimezone = this.getIANATimezone(apiTimezone);
      moment.tz.setDefault(ianaTimezone);
    } catch (error) {
      moment.tz.setDefault('UTC');
    }
  }
  convertTimeToApiTimezone(time: string): string {
    try {
      if (!this.apiTimezoneData?.utcOffset) {
        console.warn('No API timezone offset available, returning original time');
        return time;
      }
      const normalizedTime = this.normalizeTimeTo24Hour(time)
      const [hours, minutes] = normalizedTime.split(':').map(Number)
      let offsetMinutes = 0;
      if (typeof this.apiTimezoneData.utcOffset === 'string') {
        const match = this.apiTimezoneData.utcOffset.match(/^([+-])(\d{1,2}):(\d{2})$/);
        if (match) {
          const [_, sign, hours, minutes] = match;
          offsetMinutes = parseInt(hours) * 60 + parseInt(minutes);
          if (sign === '-') offsetMinutes = -offsetMinutes;
        } else {
          const cleanOffset = this.apiTimezoneData.utcOffset.replace(/^UTC/i, '').trim();
          const offsetMatch = cleanOffset.match(/^([+-])?(\d{1,2})(?::?(\d{2}))?$/);
          if (offsetMatch) {
            const sign = (offsetMatch[1] === '-') ? -1 : 1;
            const hh = parseInt(offsetMatch[2] || '0', 10);
            const mi = parseInt(offsetMatch[3] || '0', 10);
            offsetMinutes = sign * (hh * 60 + mi);
          }
        }
      } else {
        offsetMinutes = this.apiTimezoneData.utcOffset;
      }
      let utcHour = hours - Math.floor(offsetMinutes / 60);
      let utcMinute = minutes - (offsetMinutes % 60);
      if (utcMinute < 0) {
        utcHour -= 1;
        utcMinute += 60;
      }
      if (utcHour < 0) {
        utcHour += 24;
      }
      if (utcHour >= 24) {
        utcHour -= 24;
      }
      const utcTimeString = `${utcHour.toString().padStart(2, '0')}:${utcMinute.toString().padStart(2, '0')}`;
      return utcTimeString;
    } catch (error) {
      console.error('Error converting time to UTC:', error);
      return time
    }
  }
  convertToDateISOString(dateString: any): string {
    if (typeof dateString == 'object') {
      let dateObj = new Date(dateString);
      let year = dateObj.getFullYear();
      let month = dateObj.getMonth();
      let date = dateObj.getDate();
      let normalizedDate = new Date(Date.UTC(year, month, date, 0, 0, 0, 0));
      let midnightUTCString = normalizedDate.toISOString();
      return midnightUTCString;
    } else {
      if (dateString.includes('T')) {
        return `${dateString.split('T')[0]}T00:00:00.000Z`
      } else {
        return `${dateString}T00:00:00.000Z`;
      }
    }
  }
  formatDateString(dateString: string): string {
    const date = new Date(dateString);
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    date.setMinutes(date.getMinutes() - offsetMinutes);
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
      hours = 0;
    } else if (hours === 12 && period === 'PM') {
      hours = 12;
    } else if (period === 'PM' && hours !== 12) {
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
  viewAllSlots(date: string, totalEvents: number) {
  }
  expandedDates: Set<string> = new Set()
  isExpanded(date: string): boolean {
    return this.expandedDates.has(date);
  }
  expandSlots(date: string, totalEvents: number) {
    this.expandedDates.add(date);
    this.changeDetector.detectChanges();
  }
  minimizeSlots(date: string) {
    this.expandedDates.delete(date);
    this.changeDetector.detectChanges();
  }
  getSlotsForDate(date: string): any[] {
    const allEvents = this.calendarComponent?.getApi()?.getEvents() || [];
    const dateEvent = allEvents.find((event: any) => {
      const eventDate = new Date(event.start).toISOString().split('T')[0];
      return eventDate === date;
    });
    if (dateEvent && dateEvent.extendedProps?.['allSlots']) {
      return dateEvent.extendedProps['allSlots'].map((slot: any) => ({
        startTime: slot.startTime,
        endTime: slot.endTime,
        isInterviewScheduled: slot.isInterviewScheduled || false
      }));
    }
    return [];
  }
  hasMultipleSlots(date: string): boolean {
    const allEvents = this.calendarComponent?.getApi()?.getEvents() || [];
    const eventsForDate = allEvents.filter((event: any) => {
      const eventDate = new Date(event.start).toISOString().split('T')[0];
      return eventDate === date && event.title?.includes('Avail:');
    });
    return eventsForDate.length > 2;
  }
  getVisibleSlotsForDate(date: string): any[] {
    const allEvents = this.calendarComponent?.getApi()?.getEvents() || [];
    const eventsForDate = allEvents.filter((event: any) => {
      const eventDate = new Date(event.start).toISOString().split('T')[0];
      return eventDate === date && event.title?.includes('Avail:');
    });
    const slots = eventsForDate.map((event: any) => {
      const title = event.title || '';
      const timeMatch = title.match(/Avail: (\d{2}:\d{2})-(\d{2}:\d{2})/);
      if (timeMatch) {
        return {
          startTime: timeMatch[1],
          endTime: timeMatch[2]
        };
      }
      return null;
    }).filter(slot => slot !== null);
    if (this.isExpanded(date)) {
      return slots;
    } else {
      return slots.slice(0, 2);
    }
  }
  toggleViewMore(date: string): void {
    if (this.isExpanded(date)) {
      this.minimizeSlots(date);
    } else {
      this.expandSlots(date, this.getSlotsForDate(date).length);
    }
  }
  getFormattedDateString(event: any): string {
    if (event?.start) {
      return new Date(event.start).toISOString().split('T')[0];
    }
    return '';
  }
  getCurrentDateDisplay(): string {
    if (this.calendarComponent) {
      const api = this.calendarComponent.getApi();
      const currentDate = api.getDate();
      const day = currentDate.getDate();
      const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
      const apiDate = new Date(currentDate.getTime() + (offsetMinutes * 60000));
      const month = apiDate.toLocaleDateString('en-US', { month: 'long' });
      const year = currentDate.getFullYear();
      const today = new Date();
      const todayOffsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
      const apiCurrentDate = new Date(currentDate.getTime() + (todayOffsetMinutes * 60000));
      const apiToday = new Date(today.getTime() + (todayOffsetMinutes * 60000));
      const isToday = apiCurrentDate.toDateString() === apiToday.toDateString();
      if (isToday) {
        return `Today, ${month} ${day}, ${year}`;
      } else {
        return `${month} ${day}, ${year}`;
      }
    }
    const today = new Date();
    const day = today.getDate();
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const apiDate = new Date(today.getTime() + (offsetMinutes * 60000));
    const month = apiDate.toLocaleDateString('en-US', { month: 'long' });
    const year = today.getFullYear();
    return `Today, ${month} ${day}, ${year}`;
  }
  goToPreviousMonth(): void {
    if (this.calendarComponent) {
      const api = this.calendarComponent.getApi();
      const currentDate = api.getDate();
      const newDate = new Date(currentDate);
      if (this.currentView === 'week') {
        newDate.setDate(newDate.getDate() - 7);
      } else {
        newDate.setMonth(newDate.getMonth() - 1);
      }
      api.gotoDate(newDate);
      api.refetchEvents();
      const view = api.view;
      if (view) {
        const datesSetEvent = {
          start: view.currentStart,
          end: view.currentEnd,
          startStr: view.currentStart.toISOString(),
          endStr: view.currentEnd.toISOString(),
          view: view
        };
        this.handleDatesSet(datesSetEvent);
      }
      if (this.currentView === 'week') {
        setTimeout(() => {
          this.updateWeekViewHeaders();
        }, 100);
      }
      setTimeout(() => {
        this.changeDetector.detectChanges();
      }, 100);
    }
  }
  goToNextMonth(): void {
    if (this.calendarComponent) {
      const api = this.calendarComponent.getApi();
      const currentDate = api.getDate();
      const newDate = new Date(currentDate);
      if (this.currentView === 'week') {
        newDate.setDate(newDate.getDate() + 7);
      } else {
        newDate.setMonth(newDate.getMonth() + 1);
      }
      api.gotoDate(newDate);
      api.refetchEvents();
      const view = api.view;
      if (view) {
        const datesSetEvent = {
          start: view.currentStart,
          end: view.currentEnd,
          startStr: view.currentStart.toISOString(),
          endStr: view.currentEnd.toISOString(),
          view: view
        };
        this.handleDatesSet(datesSetEvent);
      }
      if (this.currentView === 'week') {
        setTimeout(() => {
          this.updateWeekViewHeaders();
        }, 100);
      }
      setTimeout(() => {
        this.changeDetector.detectChanges();
      }, 100);
    }
  }
  isPreviousMonthDisabled(): boolean {
    if (!this.calendarComponent) return true;
    const api = this.calendarComponent.getApi();
    const currentDate = api.getDate();
    const today = new Date();
    const fiveYearsAgo = new Date(today.getFullYear() - 5, today.getMonth(), 0);
    return currentDate <= fiveYearsAgo;
  }
  isNextMonthDisabled(): boolean {
    if (!this.calendarComponent) return true;
    const api = this.calendarComponent.getApi();
    const currentDate = api.getDate();
    const today = new Date();
    const fiveYearsLater = new Date(today.getFullYear() + 5, today.getMonth(), 0);
    return currentDate >= fiveYearsLater;
  }
  getBlueCalendarDays(): any[] {
    const days: any[] = [];
    const today = new Date();
    if (this.calendarComponent) {
      const api = this.calendarComponent.getApi();
      const currentDate = api.getDate();
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth();
      const firstDay = new Date(year, month, 1);
      const lastDay = new Date(year, month + 1, 0);
      const firstDayOfWeek = firstDay.getDay();
      for (let i = firstDayOfWeek - 1; i >= 0; i--) {
        const prevDate = new Date(year, month, -i);
        days.push({
          date: prevDate.getDate(),
          isOtherMonth: true,
          isToday: false,
          hasEvents: false
        });
      }
      for (let day = 1; day <= lastDay.getDate(); day++) {
        const currentDay = new Date(year, month, day);
        const todayOffsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
        const apiCurrentDay = new Date(currentDay.getTime() + (todayOffsetMinutes * 60000));
        const apiToday = new Date(today.getTime() + (todayOffsetMinutes * 60000));
        const isToday = apiCurrentDay.toDateString() === apiToday.toDateString();
        const hasEvents = this.checkDayHasEvents(currentDay);
        days.push({
          date: day,
          isOtherMonth: false,
          isToday: isToday,
          hasEvents: hasEvents
        });
      }
      const remainingCells = 42 - days.length;
      for (let day = 1; day <= remainingCells; day++) {
        const nextDate = new Date(year, month + 1, day);
        days.push({
          date: day,
          isOtherMonth: true,
          isToday: false,
          hasEvents: false
        });
      }
    }
    return days;
  }
  private checkDayHasEvents(date: Date): boolean {
    if (!this.calendarComponent) return false;
    const api = this.calendarComponent.getApi();
    const events = api.getEvents();
    const dateStr = date.toISOString().split('T')[0];
    return events.some((event: any) => {
      const eventDate = new Date(event.start).toISOString().split('T')[0];
      return eventDate === dateStr;
    });
  }
  leftCalendarCurrentDate: Date = new Date();
  leftCalendarSelectedDate: Date | null = null;
  goToPreviousMonthLeft(): void {
    const newDate = new Date(this.leftCalendarCurrentDate);
    newDate.setMonth(newDate.getMonth() - 1);
    this.leftCalendarCurrentDate = newDate;
    this.changeDetector.detectChanges();
  }
  goToNextMonthLeft(): void {
    const newDate = new Date(this.leftCalendarCurrentDate);
    newDate.setMonth(newDate.getMonth() + 1);
    this.leftCalendarCurrentDate = newDate;
    this.changeDetector.detectChanges();
  }
  getLeftCalendarMonthDisplay(): string {
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const apiDate = new Date(this.leftCalendarCurrentDate.getTime() + (offsetMinutes * 60000));
    const month = apiDate.toLocaleDateString('en-US', { month: 'long' });
    const year = this.leftCalendarCurrentDate.getFullYear();
    const display = `${month} ${year}`;
    return display;
  }
  getLeftCalendarDays(): any[] {
    const days: any[] = [];
    const today = new Date();
    const year = this.leftCalendarCurrentDate.getFullYear();
    const month = this.leftCalendarCurrentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const firstDayOfWeek = firstDay.getDay();
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const prevDate = new Date(year, month, -i);
      days.push({
        date: prevDate.getDate(),
        isOtherMonth: true,
        isToday: false,
        isSelected: false,
        hasAvailability: false,
        fullDate: prevDate
      });
    }
    for (let day = 1; day <= lastDay.getDate(); day++) {
      const currentDay = new Date(year, month, day);
      const todayOffsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
      const apiCurrentDay = new Date(currentDay.getTime() + (todayOffsetMinutes * 60000));
      const apiToday = new Date(today.getTime() + (todayOffsetMinutes * 60000));
      const apiSelectedDate = this.leftCalendarSelectedDate ? new Date(this.leftCalendarSelectedDate.getTime() + (todayOffsetMinutes * 60000)) : null;
      const isToday = apiCurrentDay.toDateString() === apiToday.toDateString();
      const isSelected = this.leftCalendarSelectedDate &&
        apiCurrentDay.toDateString() === apiSelectedDate?.toDateString();
      const hasAvailability = this.checkDayHasAvailability(currentDay);
      days.push({
        date: day,
        isOtherMonth: false,
        isToday: isToday,
        isSelected: isSelected,
        hasAvailability: hasAvailability,
        fullDate: currentDay
      });
    }
    const remainingCells = 42 - days.length;
    for (let day = 1; day <= remainingCells; day++) {
      const nextDate = new Date(year, month + 1, day);
      days.push({
        date: day,
        isOtherMonth: true,
        isToday: false,
        isSelected: false,
        hasAvailability: false,
        fullDate: nextDate
      });
    }
    return days;
  }
  selectLeftCalendarDate(day: any): void {
    if (day.isOtherMonth) {
      this.leftCalendarCurrentDate = new Date(day.fullDate);
    } else {
      this.leftCalendarSelectedDate = day.fullDate;
    }
    this.changeDetector.detectChanges();
  }
  private initializeLeftCalendar(): void {
    this.leftCalendarCurrentDate = new Date();
    this.leftCalendarSelectedDate = null;
  }
  currentView: 'week' | 'month' = 'month';
  switchToWeekView(): void {
    this.currentView = 'week';
    if (this.calendarComponent) {
      this.calendarComponent.getApi().changeView('timeGridWeek');
      setTimeout(() => {
        this.updateWeekViewHeaders();
      }, 100);
    }
  }
  switchToMonthView(): void {
    this.currentView = 'month';
    if (this.calendarComponent) {
      this.calendarComponent.getApi().changeView('dayGridMonth');
    }
  }
  private _cachedAvailabilityList: any[] = [];
  private _lastCacheUpdate: number = 0;
  private readonly CACHE_DURATION = 1000;
  public existingAvailabilityList: any[] = [];
  getExistingAvailability(): any[] {
    const now = Date.now();
    if (this._cachedAvailabilityList.length > 0 && (now - this._lastCacheUpdate) < this.CACHE_DURATION) {
      return this._cachedAvailabilityList;
    }
    const availabilityList: any[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (this.userAvailabilityDayTime && this.userAvailabilityDayTime.length > 0) {
      this.userAvailabilityDayTime.forEach((dayAvailability: any) => {
        const day = dayAvailability.day;
        if (dayAvailability.availabilityTimeDTO && dayAvailability.availabilityTimeDTO.length > 0) {
          dayAvailability.availabilityTimeDTO.forEach((timeSlot: any, index: number) => {
            if (timeSlot && timeSlot.startTime && timeSlot.endTime) {
              try {
                const normalizedStartTime = this.normalizeTimeTo24Hour(timeSlot.startTime);
                const normalizedEndTime = this.normalizeTimeTo24Hour(timeSlot.endTime);
                const displayStartTime = this.formatTimeForDisplay(normalizedStartTime);
                const displayEndTime = this.formatTimeForDisplay(normalizedEndTime);
                availabilityList.push({
                  id: `weekly_${day}_${index}`,
                  time: `${displayStartTime}-${displayEndTime}`,
                  repeat: `Every ${day}`,
                  type: 'weekly',
                  day: day,
                  timeSlot: timeSlot,
                  displayTime: `${displayStartTime}-${displayEndTime}`,
                  utcTime: `${normalizedStartTime}-${normalizedEndTime}`,
                  originalSlot: timeSlot,
                  localStartTime: normalizedStartTime,
                  localEndTime: normalizedEndTime
                });
              } catch (error) {
                console.error('Error processing weekly availability:', error);
              }
            }
          });
        }
      });
    }
    if (this.userAvailabilityDateTime && this.userAvailabilityDateTime.length > 0) {
      this.userAvailabilityDateTime.forEach((dateAvailability: any, index: number) => {
        if (dateAvailability && dateAvailability.availabilityTimeDTO && dateAvailability.availabilityTimeDTO.length > 0) {
          const date = new Date(dateAvailability.date);
          const dateOnly = new Date(date);
          dateOnly.setHours(0, 0, 0, 0);
          if (dateOnly >= today) {
            dateAvailability.availabilityTimeDTO.forEach((timeSlot: any, timeIndex: number) => {
              if (timeSlot && timeSlot.startTime && timeSlot.endTime) {
                try {
                  const formattedDate = date.toLocaleDateString('en-US', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric'
                  });
                  const normalizedStartTime = this.normalizeTimeTo24Hour(timeSlot.startTime);
                  const normalizedEndTime = this.normalizeTimeTo24Hour(timeSlot.endTime);
                  const displayStartTime = this.formatTimeForDisplay(normalizedStartTime);
                  const displayEndTime = this.formatTimeForDisplay(normalizedEndTime);
                  availabilityList.push({
                    id: `date_${index}_${timeIndex}`,
                    time: `${displayStartTime}-${displayEndTime}`,
                    repeat: `On ${formattedDate}`,
                    type: 'date-specific',
                    date: dateAvailability.date,
                    timeSlot: timeSlot,
                    displayTime: `${displayStartTime}-${displayEndTime}`,
                    utcTime: `${normalizedStartTime}-${normalizedEndTime}`,
                    originalSlot: timeSlot,
                    localStartTime: normalizedStartTime,
                    localEndTime: normalizedEndTime
                  });
                } catch (error) {
                  console.error('Error processing date-specific availability:', error);
                }
              }
            });
          }
        }
      });
    }

    const uniqueAvailabilityMap = new Map<string, any>();
    availabilityList.forEach((slot) => {
      const keyParts = [
        slot.type || '',
        slot.repeat || '',
        slot.utcTime || '',
        slot.day || '',
        slot.date || ''
      ];
      const key = keyParts.join('|');

      if (!uniqueAvailabilityMap.has(key)) {
        uniqueAvailabilityMap.set(key, slot);
      }
    });

    const dedupedAvailabilityList = Array.from(uniqueAvailabilityMap.values());

    this._cachedAvailabilityList = dedupedAvailabilityList;
    this._lastCacheUpdate = Date.now();
    this.existingAvailabilityList = dedupedAvailabilityList;
    return dedupedAvailabilityList;
  }
  deleteAvailability(availability: any): void {
    try {
      if (this.hasScheduledInterviews(availability)) {
        this.toastService.add({
          severity: 'error',
          summary: 'Cannot Delete',
          detail: 'Cannot delete availability with scheduled interviews',
          life: 3000
        });
        return;
      }
      let logdata: any = localStorage.getItem('loginData');
      let loginData: any = logdata ? JSON.parse(logdata) : null;
      if (this.isCandidate && loginData) {
        loginData = loginData.user;
      }
      let formObject: ISetAvailability = {
        userAvailabilityDateTime: [],
        userAvailabilityDayTime: [],
        createdDate: new Date().toISOString(),
        userID: loginData?.userID,
        createdBy: loginData?.email,
        token: '',
        dataChangedToUtc: true
      };
      if (availability.type === 'weekly') {
        const dayFormArray = this.getFromarrayControls(availability.day);
        const dayData = dayFormArray?.value || [];

        if (dayData && dayData.length > 0) {
          const [utcStartTime, utcEndTime] = availability.utcTime.split('-');
          const convertedUtcStart = this.convertTimeToApiTimezone(utcStartTime);
          const convertedUtcEnd = this.convertTimeToApiTimezone(utcEndTime);

          const index = dayData.findIndex((slot: any) => {
            const slotStartUTC = this.convertTimeToApiTimezone(slot.startTime);
            const slotEndUTC = this.convertTimeToApiTimezone(slot.endTime);
            return slotStartUTC === convertedUtcStart && slotEndUTC === convertedUtcEnd;
          });

          if (index !== -1) {
            dayFormArray.removeAt(index);
          }
        }
        const remainingDayTimes = (dayFormArray?.value || []) as { startTime: string; endTime: string }[];
        const utcRemainingDayTimes = remainingDayTimes.map((slot: any) => ({
          ...slot,
          startTime: this.convertTimeToApiTimezone(slot.startTime),
          endTime: this.convertTimeToApiTimezone(slot.endTime)
        }));
        formObject.userAvailabilityDayTime.push({
          day: availability.day,
          availabilityTimeDTO: utcRemainingDayTimes
        });
      }
      else if (availability.type === 'date-specific') {
        const dateIndex = this.dateWiseTime.findIndex((dateData: any) => {
          const availabilityDate = new Date(availability.date);
          const dataDate = new Date(dateData.date);
          return availabilityDate.toDateString() === dataDate.toDateString();
        });
        if (dateIndex !== -1) {
          const [utcStartTime, utcEndTime] = availability.utcTime.split('-');
          const convertedUtcStart = this.convertTimeToApiTimezone(utcStartTime);
          const convertedUtcEnd = this.convertTimeToApiTimezone(utcEndTime);
          const timeIndex = this.dateWiseTime[dateIndex].data.findIndex((slot: any) => {
            const slotStartUTC = this.convertTimeToApiTimezone(slot.startTime);
            const slotEndUTC = this.convertTimeToApiTimezone(slot.endTime);
            return slotStartUTC === convertedUtcStart && slotEndUTC === convertedUtcEnd;
          });
          if (timeIndex !== -1) {
            this.dateWiseTime[dateIndex].data.splice(timeIndex, 1);
            if (this.dateWiseTime[dateIndex].data.length === 0) {
              this.dateWiseTime.splice(dateIndex, 1);
            }
          }
          const singleDate = this.dateWiseTime.find(
            (dateData: any) =>
              new Date(dateData.date).toDateString() === new Date(availability.date).toDateString()
          );
          if (singleDate) {
            const utcAvailabilityTimeDTO = singleDate.data.map((slot: any) => ({
              ...slot,
              startTime: this.convertTimeToApiTimezone(slot.startTime),
              endTime: this.convertTimeToApiTimezone(slot.endTime)
            }));
            formObject.userAvailabilityDateTime.push({
              date: singleDate.date,
              availabilityTimeDTO: utcAvailabilityTimeDTO,
              weeklyReset: false
            });
          } else {
            formObject.userAvailabilityDateTime.push({
              date: availability.date,
              availabilityTimeDTO: [],
              weeklyReset: false
            });
          }
        }
      }
      this.refreshExistingAvailability();
      this.changeDetector.detectChanges();
      this.payload.emit(formObject);
    } catch (error) {
      console.error("Delete failed:", error);
    }
  }
  refreshExistingAvailability(): void {
    this._cachedAvailabilityList = [];
    this._lastCacheUpdate = 0;
    this.existingAvailabilityList = this.getExistingAvailability();
    this.changeDetector.detectChanges();
    if (this.calendarComponent) {
      setTimeout(() => {
        this.calendarComponent.getApi().refetchEvents();
      }, 100);
    }
  }
  refreshAllDataWithTimezone(): void {
    this.syncDataStructures();
    if (this.calendarComponent) {
      this.calendarOptions.update((options) => ({
        ...options,
        events: this.convertAvailabilityToEvents(),
        dayCellDidMount: this.dayCellDidMount.bind(this)
      }));
      this.calendarComponent.getApi().refetchEvents();
    }
    this.refreshExistingAvailability();
    this.changeDetector.detectChanges();
  }
  debugAvailabilityData(): void {
  }
  convertInitialDataWithTimezone(): void {
    if (this.initialData && this.apiTimezoneData?.utcOffset) {
      this.initialData = this.initialData.map((item: any) => {
        if (item.availabilityTimeDTO && item.availabilityTimeDTO.length > 0) {
          const convertedTimeSlots = item.availabilityTimeDTO.map((timeSlot: any) => {
            if (timeSlot.startTime && timeSlot.endTime) {
              return {
                ...timeSlot,
                startTime: timeSlot.startTime,
                endTime: timeSlot.endTime,
                utcStartTime: timeSlot.startTime,
                utcEndTime: timeSlot.endTime
              };
            }
            return timeSlot;
          });
          return {
            ...item,
            availabilityTimeDTO: convertedTimeSlots
          };
        }
        return item;
      });
    }
  }
  convertAvailabilityToUTC(availabilityData: any[]): any[] {
    if (!availabilityData || !Array.isArray(availabilityData)) {
      return [];
    }
    return availabilityData.map((item: any) => {
      if (item.availabilityTimeDTO && item.availabilityTimeDTO.length > 0) {
        const utcTimeSlots = item.availabilityTimeDTO.map((timeSlot: any) => {
          if (timeSlot.startTime && timeSlot.endTime) {
            const utcStartTime = this.convertLocalTimeToUTC(timeSlot.startTime, new Date(item.date));
            const utcEndTime = this.convertLocalTimeToUTC(timeSlot.endTime, new Date(item.date));
            return {
              ...timeSlot,
              startTime: utcStartTime,
              endTime: utcEndTime
            };
          }
          return timeSlot;
        });
        return {
          ...item,
          availabilityTimeDTO: utcTimeSlots
        };
      }
      return item;
    });
  }
  convertWeeklyAvailabilityToUTC(availabilityData: any[]): any[] {
    if (!availabilityData || !Array.isArray(availabilityData)) {
      return [];
    }
    return availabilityData.map((item: any) => {
      if (item.availabilityTimeDTO && item.availabilityTimeDTO.length > 0) {
        const utcTimeSlots = item.availabilityTimeDTO.map((timeSlot: any) => {
          if (timeSlot.startTime && timeSlot.endTime) {
            const utcStartTime = this.convertLocalTimeToUTC(timeSlot.startTime, new Date());
            const utcEndTime = this.convertLocalTimeToUTC(timeSlot.endTime, new Date());
            return {
              ...timeSlot,
              startTime: utcStartTime,
              endTime: utcEndTime
            };
          }
          return timeSlot;
        });
        return {
          ...item,
          availabilityTimeDTO: utcTimeSlots
        };
      }
      return item;
    });
  }
  formatDateForAPITimezone(date: Date): string {
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const apiDate = new Date(date.getTime() + (offsetMinutes * 60000));
    const year = apiDate.getUTCFullYear();
    const month = String(apiDate.getUTCMonth() + 1).padStart(2, '0');
    const day = String(apiDate.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  syncDataStructures(): void {
    if (this.userAvailabilityDateTime && this.userAvailabilityDateTime.length > 0) {
      this.dateWiseTime = this.userAvailabilityDateTime.map((dateData: any) => ({
        date: dateData.date,
        data: dateData.availabilityTimeDTO || []
      }));
    }
    if (this.userAvailabilityDayTime && this.userAvailabilityDayTime.length > 0) {
      Object.keys(this.weeklyHoursFormGroup.value).forEach((day: string) => {
        const dayControls = this.getFromarrayControls(day);
        while (dayControls.length > 0) {
          dayControls.removeAt(0);
        }
      });
      this.userAvailabilityDayTime.forEach((dayData: any) => {
        if (dayData.day && dayData.availabilityTimeDTO && dayData.availabilityTimeDTO.length > 0) {
          dayData.availabilityTimeDTO.forEach((timeSlot: any) => {
            this.addData({ name: dayData.day }, timeSlot);
          });
        }
      });
    }
  }
  refreshCalendarEvents(): void {
    if (this.calendarComponent) {
      try {
        this.calendarOptions.update((options) => ({
          ...options,
          events: this.convertAvailabilityToEvents("fetchWeekend"),
          dayCellDidMount: this.dayCellDidMount.bind(this)
        }));
        this.calendarComponent.getApi().refetchEvents();
        setTimeout(() => {
          this.calendarComponent.getApi().render();
        }, 100);
        this.changeDetector.detectChanges();
      } catch (error) {
        console.error('Error refreshing calendar events:', error);
      }
    }
  }
  cleanupEmptyDateEntries(): void {
    if (this.dateWiseTime && this.dateWiseTime.length > 0) {
      for (let i = this.dateWiseTime.length - 1; i >= 0; i--) {
        if (!this.dateWiseTime[i].data || this.dateWiseTime[i].data.length === 0) {
          this.dateWiseTime.splice(i, 1);
        }
      }
    }
  }
  hasScheduledInterviews(availability: any): boolean {
    try {
      if (availability.type === 'weekly') {
        const dayData = this.weeklyHoursFormGroup.value[availability.day];
        if (dayData && dayData.length > 0) {
          const [utcStartTime, utcEndTime] = availability.utcTime.split('-');
          const normalizedUtcStart = this.normalizeTimeTo24Hour(utcStartTime);
          const normalizedUtcEnd = this.normalizeTimeTo24Hour(utcEndTime);
          return dayData.some((slot: any) => {
            if (!slot.startTime || !slot.endTime) return false;
            const slotStartNormalized = this.normalizeTimeTo24Hour(slot.startTime);
            const slotEndNormalized = this.normalizeTimeTo24Hour(slot.endTime);
            return slotStartNormalized === normalizedUtcStart &&
              slotEndNormalized === normalizedUtcEnd &&
              slot.isInterviewScheduled;
          });
        }
      } else if (availability.type === 'date-specific') {
        const dateIndex = this.dateWiseTime.findIndex((dateData: any) => {
          const availabilityDate = new Date(availability.date);
          const dataDate = new Date(dateData.date);
          return availabilityDate.toDateString() === dataDate.toDateString();
        });
        if (dateIndex !== -1) {
          const [utcStartTime, utcEndTime] = availability.utcTime.split('-');
          const normalizedUtcStart = this.normalizeTimeTo24Hour(utcStartTime);
          const normalizedUtcEnd = this.normalizeTimeTo24Hour(utcEndTime);
          return this.dateWiseTime[dateIndex].data.some((slot: any) => {
            if (!slot.startTime || !slot.endTime) return false;
            const slotStartNormalized = this.normalizeTimeTo24Hour(slot.startTime);
            const slotEndNormalized = this.normalizeTimeTo24Hour(slot.endTime);
            return slotStartNormalized === normalizedUtcStart &&
              slotEndNormalized === normalizedUtcEnd &&
              slot.isInterviewScheduled;
          });
        }
      }
      return false;
    } catch (error) {
      return false;
    }
  }
  addNewAvailability(availability: any): void {
    this.refreshExistingAvailability();
  }
  forceRefreshAvailabilityList(): void {
    this._cachedAvailabilityList = [];
    this._lastCacheUpdate = 0;
    this.existingAvailabilityList = this.getExistingAvailability();
    this.changeDetector.detectChanges();
  }
  verifyDataIntegrity(): void {
    const currentAvailability = this.getExistingAvailability();
    const weeklyData = this.weeklyHoursFormGroup.value;
    const dateData = this.dateWiseTime;
    this.changeDetector.markForCheck();
    this.changeDetector.detectChanges();
  }
  trackAvailabilityById(index: number, availability: any): string {
    return availability.id;
  }
  openAddAvailability(): void {
    if (this.selectedTimeSlotInfo) {
      this.prePopulateAvailabilityForm(this.selectedTimeSlotInfo);
    }
    this.showWeeklyHoursDialog = true;
  }
  openAddAvailabilityWithWednesday(): void {
    this.showWeeklyHoursDialog = true;
    setTimeout(() => {
      this.selectedAvailabilityType = 'repeat';
      this.repeatUnit = 'week';
      this.selectedWeekDays = [3];
    }, 100);
  }
  prePopulateAvailabilityForm(timeSlotInfo: { start: Date; end: Date; allDay: boolean }): void {
    const startTime = this.formatTimeForDisplay(timeSlotInfo.start.toTimeString().slice(0, 5));
    const endTime = this.formatTimeForDisplay(timeSlotInfo.end.toTimeString().slice(0, 5));
    this.selectedTimeSlots = [`${startTime}-${endTime}`];
    this.selectedDateCalendar = [timeSlotInfo.start];
    this.updateSaveButtonState();
  }
  clearSelectedTimeSlotInfo(): void {
    this.selectedTimeSlotInfo = null;
  }
  showAllSlots(date: string, event: any): void {
    event.stopPropagation();
    const dateAvailability = this.userAvailabilityDateTime?.find((item: any) =>
      item.date === date || new Date(item.date).toISOString().split('T')[0] === date
    );
    if (dateAvailability) {
      this.showAllSlotsDialog(dateAvailability);
    }
  }
  showAllSlotsDialog(dateAvailability: any): void {
    this.selectedDateForAllSlots = dateAvailability;
    this.showAllSlotsDialogVisible = true;
  }
  closeWeeklyHoursDialog(): void {
    this.showWeeklyHoursDialog = false;
    this.clearSelectedTimeSlotInfo();
    this.selectedTimeSlots = [];
    this.selectedDateCalendar = [];
    this.isSaveButtonEnabled = false;
  }
  showWeeklyHoursDialog: boolean = false;
  isSaveButtonEnabled: boolean = false;
  selectedTimeSlots: string[] = [];
  timeSlotOptions: any[] = [];
  selectedTimeSlotInfo: { start: Date; end: Date; allDay: boolean } | null = null;
  selectedDateForAllSlots: any = null;
  showAllSlotsDialogVisible: boolean = false;
  onDateCalendarChange(dates: any): void {
    this.selectedDateCalendar = dates || [];
    if (this.selectedAvailabilityType === 'repeat' && this.selectedDateCalendar && this.selectedDateCalendar.length > 0) {
      const startDate = new Date(this.selectedDateCalendar[0]);
      startDate.setHours(0, 0, 0, 0);
      const jsDayIndex = startDate.getDay();
      const uiDayIndex = jsDayIndex === 0 ? 6 : jsDayIndex - 1;
      this.selectedWeekDays = [uiDayIndex];
      this.minEndDate = new Date(startDate);
      const maxEndDate = new Date(startDate);
      maxEndDate.setDate(maxEndDate.getDate() + 60);
      this.maxEndDate = maxEndDate;
      if (this.endDate) {
        const currentEndDate = new Date(this.endDate);
        currentEndDate.setHours(0, 0, 0, 0);
        if (currentEndDate > maxEndDate) {
          this.endDate = maxEndDate.toISOString().split('T')[0];
        } else if (currentEndDate < startDate) {
          this.endDate = maxEndDate.toISOString().split('T')[0];
        }
      } else {
        this.endDate = maxEndDate.toISOString().split('T')[0];
      }
    }
    this.updateSaveButtonState();
  }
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
    this.updateSaveButtonState();
  }
  updateSaveButtonState(): void {
    const hasDates = this.selectedDateCalendar && this.selectedDateCalendar.length > 0;
    const hasTimeSlots = this.selectedTimeSlots && this.selectedTimeSlots.length > 0;
    let hasValidRepeatOptions = true;
    let hasValidEndDate = true;
    if (this.selectedAvailabilityType === 'repeat') {
      if (this.repeatUnit === 'week') {
        hasValidRepeatOptions = this.selectedWeekDays && this.selectedWeekDays.length > 0;
      }
      hasValidEndDate = !!this.endDate;
      this.isSaveButtonEnabled = hasTimeSlots && hasValidRepeatOptions && hasValidEndDate;
    } else {
      this.isSaveButtonEnabled = hasDates && hasTimeSlots;
    }
  }
  private checkDayHasAvailability(date: Date): boolean {
    if (!this.calendarComponent) return false;
    const api = this.calendarComponent.getApi();
    const events = api.getEvents();
    const dateStr = date.toISOString().split('T')[0];
    return events.some((event: any) => {
      const eventDate = new Date(event.start).toISOString().split('T')[0];
      return eventDate === dateStr && event.title.includes('Avail:');
    });
  }
  private timezoneMapping: { [key: string]: string } = {
    'India Standard Time': 'Asia/Kolkata',
    'Eastern Standard Time': 'America/New_York',
    'Central Standard Time': 'America/Chicago',
    'Mountain Standard Time': 'America/Denver',
    'Pacific Standard Time': 'America/Los_Angeles',
    'UTC': 'UTC',
    'GMT': 'GMT'
  };
  getIANATimezone(timezoneName: string): string {
    if (!timezoneName) return 'UTC';
    if (timezoneName.includes('/')) {
      return timezoneName;
    }
    return this.timezoneMapping[timezoneName] || 'UTC';
  }
  getCurrentTimezone(): string {
    try {
      if (this.apiTimezoneData?.timeZoneName && this.apiTimezoneData?.utcOffset) {
        return `${this.apiTimezoneData.timeZoneName} (GMT${this.apiTimezoneData.utcOffset})`;
      }
      return 'UTC (GMT+00:00)';
    } catch (error) {
      return 'UTC (GMT+00:00)';
    }
  }
  onCalendarDateSelect(event: any): void {
    const selectedDate = new Date(event);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    selectedDate.setHours(0, 0, 0, 0);
    if (selectedDate >= today) {
      this.selectedDateCalendar = [selectedDate];
      this.showWeeklyHoursDialog = true;
      this.updateSaveButtonState();
    } else {
    }
  }
  onCalendarDoubleClick(event: any): void {
    const target = event.target as HTMLElement;
    if (target.classList.contains('p-datepicker-day') ||
      target.closest('.p-datepicker-day') ||
      target.classList.contains('p-datepicker-today') ||
      target.closest('.p-datepicker-day')) {
      const dateElement = target.classList.contains('p-datepicker-day') ? target : target.closest('.p-datepicker-day');
      if (dateElement) {
        const dateText = dateElement.textContent?.trim();
        if (dateText && !isNaN(Number(dateText))) {
          const day = parseInt(dateText);
          const currentDate = new Date();
          const currentMonth = currentDate.getMonth();
          const currentYear = currentDate.getFullYear();
          const selectedDate = new Date(currentYear, currentMonth, day);
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          selectedDate.setHours(0, 0, 0, 0);
          if (selectedDate >= today) {
            this.selectedDateCalendar = [selectedDate];
            this.showWeeklyHoursDialog = true;
            this.updateSaveButtonState();
          } else {
          }
        }
      }
    }
  }
  onAvailabilityTypeChange(): void {
    if (this.selectedAvailabilityType === 'repeat') {
      this.repeatInterval = 1;
      this.repeatUnit = 'week';
      if (!this.selectedDateCalendar || this.selectedDateCalendar.length === 0) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        this.selectedDateCalendar = [today];
      }
      const startDate = this.selectedDateCalendar && this.selectedDateCalendar.length > 0
        ? new Date(this.selectedDateCalendar[0])
        : new Date();
      startDate.setHours(0, 0, 0, 0);
      const jsDayIndex = startDate.getDay();
      const uiDayIndex = jsDayIndex === 0 ? 6 : jsDayIndex - 1;
      this.selectedWeekDays = [uiDayIndex];
      const defaultEndDate = new Date(startDate);
      defaultEndDate.setDate(defaultEndDate.getDate() + 60);
      this.endDate = defaultEndDate.toISOString().split('T')[0];
      this.minEndDate = new Date(startDate);
      const maxEndDate = new Date(startDate);
      maxEndDate.setDate(maxEndDate.getDate() + 60);
      this.maxEndDate = maxEndDate;
    }
    this.updateSaveButtonState();
    this.changeDetector.detectChanges();
  }
  onRepeatOptionsChange(): void {
    this.updateSaveButtonState();
  }
  toggleWeekDay(dayIndex: number): void {
    if (this.selectedWeekDays.includes(dayIndex)) {
      this.selectedWeekDays = this.selectedWeekDays.filter(d => d !== dayIndex);
    } else {
      this.selectedWeekDays.push(dayIndex);
    }
    this.selectedWeekDays.sort();
    this.onRepeatOptionsChange();
  }
  removeEndDate(): void {
    this.endDate = '';
    this.onRepeatOptionsChange();
  }
  getRepeatSummary(): string {
    if (this.selectedAvailabilityType !== 'repeat') {
      return '';
    }
    let summary = `Occurs every `;
    if (this.repeatUnit === 'week' && this.selectedWeekDays.length > 0) {
      const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      const selectedDayNames = this.selectedWeekDays.map(index => dayNames[index]);
      if (selectedDayNames.length === 1) {
        summary += selectedDayNames[0];
      } else if (selectedDayNames.length === 2) {
        summary += `${selectedDayNames[0]} and ${selectedDayNames[1]}`;
      } else {
        const lastDay = selectedDayNames.pop();
        summary += `${selectedDayNames.join(', ')} and ${lastDay}`;
      }
    } else {
      summary += `${this.repeatInterval} ${this.repeatUnit}${this.repeatInterval > 1 ? 's' : ''}`;
    }
    if (this.endDate) {
      const endDateObj = new Date(this.endDate);
      const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
      const apiDate = new Date(endDateObj.getTime() + (offsetMinutes * 60000));
      const formattedEndDate = apiDate.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      });
      summary += ` until ${formattedEndDate}`;
    }
    return summary;
  }
  selectedAvailabilityType: 'oneTime' | 'repeat' = 'oneTime';
  repeatInterval: number = 1;
  repeatUnit: 'day' | 'week' | 'month' | 'year' = 'week';
  selectedWeekDays: number[] = [1];
  endDate: string = '';
  weekDayLabels: string[] = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  intervalOptions = [
    { value: 1, label: '1' },
    { value: 2, label: '2' },
    { value: 3, label: '3' },
    { value: 4, label: '4' },
    { value: 5, label: '5' },
    { value: 6, label: '6' },
    { value: 7, label: '7' }
  ];
  unitOptions = [
    { value: 'day', label: 'day' },
    { value: 'week', label: 'week' },
    { value: 'month', label: 'month' }
  ];
  showEndDatePickerDialog: boolean = false;
  tempEndDate: Date | null = null;
  minEndDate: Date = new Date();
  maxEndDate: Date | null = null;
  openEndDatePicker(event?: MouseEvent): void {
    this.tempEndDate = this.endDate ? new Date(this.endDate) : null;
    this.showEndDatePickerDialog = true;
    this.changeDetector.detectChanges();
  }
  onEndDateSelected(event: any): void {
    if (event && event instanceof Date) {
      const year = event.getFullYear();
      const month = event.getMonth();
      const day = event.getDate();
      this.tempEndDate = new Date(year, month, day);
    } else if (event && typeof event === 'string') {
      const dateParts = event.split('-');
      if (dateParts.length === 3) {
        const year = parseInt(dateParts[0]);
        const month = parseInt(dateParts[1]) - 1;
        const day = parseInt(dateParts[2]);
        this.tempEndDate = new Date(year, month, day);
      } else {
        this.tempEndDate = new Date(event);
      }
    } else {
      this.tempEndDate = new Date(event);
    }
    this.confirmEndDate();
  }
  confirmEndDate(): void {
    if (this.tempEndDate) {
      if (this.selectedDateCalendar && this.selectedDateCalendar.length > 0) {
        const startDate = new Date(this.selectedDateCalendar[0]);
        startDate.setHours(0, 0, 0, 0);
        const selectedEndDate = new Date(this.tempEndDate);
        selectedEndDate.setHours(0, 0, 0, 0);
        const maxAllowedDate = new Date(startDate);
        maxAllowedDate.setDate(maxAllowedDate.getDate() + 60);
        if (selectedEndDate > maxAllowedDate) {
          this.toastService.add({
            severity: 'error',
            summary: 'Invalid Date',
            detail: 'End date cannot be more than 60 days from the start date',
            life: 3000
          });
          this.showEndDatePickerDialog = false;
          return;
        }
        if (selectedEndDate < startDate) {
          this.toastService.add({
            severity: 'error',
            summary: 'Invalid Date',
            detail: 'End date cannot be before the start date',
            life: 3000
          });
          this.showEndDatePickerDialog = false;
          return;
        }
      }
      const year = this.tempEndDate.getFullYear();
      const month = String(this.tempEndDate.getMonth() + 1).padStart(2, '0');
      const day = String(this.tempEndDate.getDate()).padStart(2, '0');
      this.endDate = `${year}-${month}-${day}`;
      this.onRepeatOptionsChange();
    }
    this.showEndDatePickerDialog = false;
  }
  onEndDatePickerHide(): void {
    this.showEndDatePickerDialog = false;
  }
  getFormattedEndDate(): string {
    if (!this.endDate) return '';
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const endDateObj = new Date(this.endDate);
    const apiDate = new Date(endDateObj.getTime() + (offsetMinutes * 60000));
    return apiDate.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  }
  setAvailabilityType(type: 'oneTime' | 'repeat'): void {
    this.selectedAvailabilityType = type;
    this.onAvailabilityTypeChange();
  }
  getSelectedIntervalOption(): any {
    return this.intervalOptions.find(option => option.value === this.repeatInterval);
  }
  getSelectedUnitOption(): any {
    return this.unitOptions.find(option => option.value === this.repeatUnit);
  }
  onIntervalChange(option: any): void {
    this.repeatInterval = option.value;
    this.onRepeatOptionsChange();
  }
  onUnitChange(option: any): void {
    this.repeatUnit = option.value;
    this.onRepeatOptionsChange();
  }
  getRepeatSummaryWithoutUntil(): string {
    const summary = this.getRepeatSummary();
    const withoutUntil = summary.replace(/\s+until\s+[^,]+$/, '');
    return withoutUntil + ' until';
  }
  convertLocalTimeToUTC(localTime: string, date: Date): string {
    try {
      if (!localTime || typeof localTime !== 'string') {
        console.warn('Invalid local time provided:', localTime);
        return '00:00';
      }
      if (!this.apiTimezoneData?.utcOffset) {
        console.warn('❌ No API timezone offset available, returning original time');
        console.warn('❌ apiTimezoneData:', this.apiTimezoneData);
        return localTime;
      }
      let hourNum: number, minuteNum: number;
      if (localTime.includes('AM') || localTime.includes('PM')) {
        const match = localTime.match(/(\d+):(\d+) (AM|PM)/);
        if (match) {
          const [hours, minutes, period] = match.slice(1);
          hourNum = parseInt(hours);
          minuteNum = parseInt(minutes);
          if (period === 'PM' && hourNum < 12) {
            hourNum += 12;
          } else if (period === 'AM' && hourNum === 12) {
            hourNum = 0;
          }
        } else {
          console.warn('Unable to parse 12-hour time format:', localTime);
          return localTime;
        }
      } else {
        if (localTime.includes(':')) {
          const [hours, minutes] = localTime.split(':').map(Number);
          hourNum = hours;
          minuteNum = minutes;
          if (isNaN(hourNum) || isNaN(minuteNum) || hourNum < 0 || hourNum > 23 || minuteNum < 0 || minuteNum > 59) {
            console.warn('Invalid 24-hour time format:', localTime);
            return localTime;
          }
        } else {
          console.warn('Unable to parse time format:', localTime);
          return localTime;
        }
      }
      let offsetMinutes = 0;
      if (typeof this.apiTimezoneData.utcOffset === 'string') {
        const match = this.apiTimezoneData.utcOffset.match(/^([+-])(\d{1,2}):(\d{2})$/);
        if (match) {
          const [_, sign, hours, minutes] = match;
          offsetMinutes = parseInt(hours) * 60 + parseInt(minutes);
          if (sign === '-') offsetMinutes = -offsetMinutes;
        } else {
          const cleanOffset = this.apiTimezoneData.utcOffset.replace(/^UTC/i, '').trim();
          const offsetMatch = cleanOffset.match(/^([+-])?(\d{1,2})(?::?(\d{2}))?$/);
          if (offsetMatch) {
            const sign = (offsetMatch[1] === '-') ? -1 : 1;
            const hh = parseInt(offsetMatch[2] || '0', 10);
            const mi = parseInt(offsetMatch[3] || '0', 10);
            offsetMinutes = sign * (hh * 60 + mi);
          }
        }
      } else {
        offsetMinutes = this.apiTimezoneData.utcOffset;
      }
      let utcHour = hourNum - Math.floor(offsetMinutes / 60);
      let utcMinute = minuteNum - (offsetMinutes % 60);
      if (utcMinute < 0) {
        utcHour -= 1;
        utcMinute += 60;
      }
      if (utcHour < 0) {
        utcHour += 24;
      }
      if (utcHour >= 24) {
        utcHour -= 24;
      }
      const utcTimeString = `${utcHour.toString().padStart(2, '0')}:${utcMinute.toString().padStart(2, '0')}`;
      return utcTimeString;
    } catch (error) {
      console.error('Error converting local time to UTC:', error);
      return localTime || '00:00';
    }
  }
  formatTimeForDisplay(time: string): string {
    if (!time) return '';
    try {
      if (time.includes('AM') || time.includes('PM')) {
        const match = time.match(/(\d+):(\d+) (AM|PM)/);
        if (match) {
          const [hours, minutes, period] = match.slice(1);
          let hourNum = parseInt(hours);
          const minuteNum = parseInt(minutes);
          if (period === 'PM' && hourNum < 12) {
            hourNum += 12;
          } else if (period === 'AM' && hourNum === 12) {
            hourNum = 0;
          }
          return `${hourNum.toString().padStart(2, '0')}:${minuteNum.toString().padStart(2, '0')}`;
        }
      }
      if (time.includes(':')) {
        const [hours, minutes] = time.split(':');
        const hourNum = parseInt(hours);
        const minuteNum = parseInt(minutes);
        if (hourNum >= 0 && hourNum <= 23 && minuteNum >= 0 && minuteNum <= 59) {
          return `${hourNum.toString().padStart(2, '0')}:${minuteNum.toString().padStart(2, '0')}`;
        }
      }
      return time;
    } catch (error) {
      return time;
    }
  }
  normalizeTimeTo24Hour(time: string): string {
    if (!time) return '00:00';
    try {
      if (time.includes('AM') || time.includes('PM')) {
        const match = time.match(/(\d+):(\d+) (AM|PM)/);
        if (match) {
          const [hours, minutes, period] = match.slice(1);
          let hourNum = parseInt(hours);
          const minuteNum = parseInt(minutes);
          if (period === 'PM' && hourNum < 12) {
            hourNum += 12;
          } else if (period === 'AM' && hourNum === 12) {
            hourNum = 0;
          }
          return `${hourNum.toString().padStart(2, '0')}:${minuteNum.toString().padStart(2, '0')}`;
        }
      }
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
      return '00:00';
    }
  }
  getUserTimezone(): string {
    if (this.apiTimezoneData.timeZoneName) {
      return this.apiTimezoneData.timeZoneName;
    }
    return 'UTC';
  }
  convertUTCToUserTimezone(utcTime: string, userUtcOffset: string | number): string {
    try {
      if (!utcTime || typeof utcTime !== 'string') {
        console.warn('Invalid UTC time provided:', utcTime);
        return '00:00';
      }
      if (!userUtcOffset && userUtcOffset !== 0) {
        console.warn('Invalid UTC offset provided:', userUtcOffset);
        return utcTime;
      }
      let offsetMinutes = 0;
      if (typeof userUtcOffset === 'string') {
        const match = userUtcOffset.match(/^([+-])(\d{1,2}):(\d{2})$/);
        if (match) {
          const [_, sign, hours, minutes] = match;
          offsetMinutes = parseInt(hours) * 60 + parseInt(minutes);
          if (sign === '-') offsetMinutes = -offsetMinutes;
        } else {
          const cleanOffset = userUtcOffset.replace(/^UTC/i, '').trim();
          const offsetMatch = cleanOffset.match(/^([+-])?(\d{1,2})(?::?(\d{2}))?$/);
          if (offsetMatch) {
            const sign = (offsetMatch[1] === '-') ? -1 : 1;
            const hh = parseInt(offsetMatch[2] || '0', 10);
            const mi = parseInt(offsetMatch[3] || '0', 10);
            offsetMinutes = sign * (hh * 60 + mi);
          }
        }
      } else {
        offsetMinutes = userUtcOffset;
      }
      const normalizedTime = this.normalizeTimeTo24Hour(utcTime);
      const [hours, minutes] = normalizedTime.split(':').map(Number);
      const utcDateTime = new Date();
      utcDateTime.setUTCHours(hours, minutes, 0, 0);
      const userTime = new Date(utcDateTime.getTime() + (offsetMinutes * 60000));
      return userTime.toTimeString().substring(0, 5);
    } catch (error) {
      console.error('Error converting UTC to user timezone:', error);
      return utcTime || '00:00';
    }
  }
  prepareAvailabilityPayloadForBackend(): any {
    const payload: any = {
      userAvailabilityDayTime: [],
      userAvailabilityDateTime: [],
      timezone: this.getUserTimezone()
    };
    if (this.weeklyHoursFormGroup.value) {
      Object.keys(this.weeklyHoursFormGroup.value).forEach((day: string) => {
        const dayData = this.weeklyHoursFormGroup.value[day];
        if (dayData && dayData.length > 0) {
          const utcDayData = dayData.map((timeSlot: any) => {
            if (timeSlot.startTime && timeSlot.endTime) {
              const utcStartTime = this.convertLocalTimeToUTC(timeSlot.startTime, new Date());
              const utcEndTime = this.convertLocalTimeToUTC(timeSlot.endTime, new Date());
              return {
                ...timeSlot,
                startTime: utcStartTime,
                endTime: utcEndTime
              };
            }
            return timeSlot;
          });
          payload.userAvailabilityDayTime.push({
            day: day,
            availabilityTimeDTO: utcDayData
          });
        }
      });
    }
    if (this.dateWiseTime && this.dateWiseTime.length > 0) {
      this.dateWiseTime.forEach((dateData: any) => {
        if (dateData.data && dateData.data.length > 0) {
          const utcDateData = dateData.data.map((timeSlot: any) => {
            if (timeSlot.startTime && timeSlot.endTime) {
              const utcStartTime = this.convertLocalTimeToUTC(timeSlot.startTime, new Date(dateData.date));
              const utcEndTime = this.convertLocalTimeToUTC(timeSlot.endTime, new Date(dateData.date));
              return {
                ...timeSlot,
                startTime: utcStartTime,
                endTime: utcEndTime
              };
            }
            return timeSlot;
          });
          payload.userAvailabilityDateTime.push({
            date: dateData.date,
            availabilityTimeDTO: utcDateData
          });
        }
      });
    }
    return payload;
  }
  saveAvailabilityToBackend(): void {
    try {
      const payload = this.prepareAvailabilityPayloadForBackend();
      this.loadingService.showLoading();
      setTimeout(() => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'success',
          summary: 'Availability Saved',
          detail: 'Your availability has been saved successfully (UTC times sent to backend)',
          life: 3000
        });
      }, 1000);
    } catch (error) {
      this.loadingService.hideLoading();
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Failed to prepare availability data',
        life: 3000
      });
    }
  }
  cleanupPastAvailability(): void {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (this.dateWiseTime && this.dateWiseTime.length > 0) {
      for (let i = this.dateWiseTime.length - 1; i >= 0; i--) {
        const dateData = this.dateWiseTime[i];
        const date = new Date(dateData.date);
        const dateOnly = new Date(date);
        dateOnly.setHours(0, 0, 0, 0);
        if (dateOnly < today) {
          this.dateWiseTime.splice(i, 1);
        }
      }
    }
    if (this.fetchedDateWiseData && this.fetchedDateWiseData.length > 0) {
      for (let i = this.fetchedDateWiseData.length - 1; i >= 0; i--) {
        const dateData = this.fetchedDateWiseData[i];
        const date = new Date(dateData.date);
        const dateOnly = new Date(date);
        dateOnly.setHours(0, 0, 0, 0);
        if (dateOnly < today) {
          this.fetchedDateWiseData.splice(i, 1);
        }
      }
    }
  }
  emitAvailabilityPayload(): void {
    this.preparePayload();
  }
  isValidTimeFormat(time: string): boolean {
    if (!time || typeof time !== 'string') {
      return false;
    }
    if (!time.includes(':') || time.split(':').length !== 2) {
      return false;
    }
    const [hours, minutes] = time.split(':').map(Number);
    return !isNaN(hours) && !isNaN(minutes) &&
      hours >= 0 && hours <= 23 &&
      minutes >= 0 && minutes <= 59;
  }
  isValidDate(date: any): boolean {
    return date && date instanceof Date && !isNaN(date.getTime());
  }
  private ensureYYYYMMDD(val: any): string {
    if (val === null || val === undefined) {
      throw new Error(`Bad date value (null or undefined): ${String(val)}`);
    }
    if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
      return val;
    }
    if (val instanceof Date && !isNaN(val.getTime())) {
      return `${val.getUTCFullYear()}-${String(val.getUTCMonth() + 1).padStart(2, '0')}-${String(val.getUTCDate()).padStart(2, '0')}`;
    }
    if (typeof val === 'string') {
      const m = val.match(/^(\d{4}-\d{2}-\d{2})/);
      if (m) return m[1];
    }
    throw new Error(`Bad date value (expected YYYY-MM-DD): ${String(val)}`);
  }
  private normalizeOffsetToMinutes(offset: string | number | null | undefined): number {
    if (typeof offset === 'number' && isFinite(offset)) return offset;
    if (!offset) return 0;
    const s = String(offset).replace(/^UTC/i, '').trim();
    const m = s.match(/^([+-])?(\d{1,2})(?::?(\d{2}))?$/);
    if (!m) throw new Error(`Bad utcOffset format: ${s}`);
    const sign = (m[1] === '-') ? -1 : 1;
    const hh = parseInt(m[2] || '0', 10);
    const mi = parseInt(m[3] || '0', 10);
    return sign * (hh * 60 + mi);
  }
  private offsetToMin(off: string | number | null | undefined): number {
    if (typeof off === 'number' && isFinite(off)) return off;
    if (!off) return 0;
    const s = String(off).replace(/^UTC/i, '').trim();
    const m = s.match(/^([+-])?(\d{1,2})(?::?(\d{2}))?$/);
    if (!m) throw new Error(`Bad utcOffset: ${s}`);
    const sign = m[1] === '-' ? -1 : 1;
    const hh = parseInt(m[2] || '0', 10);
    const mm = parseInt(m[3] || '0', 10);
    return sign * (hh * 60 + mm);
  }
  private to24h(t: string): string {
    if (!t || typeof t !== 'string') {
    }
    const ampm = t.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (ampm) {
      let h = parseInt(ampm[1], 10), m = parseInt(ampm[2], 10);
      const p = ampm[3].toUpperCase();
      if (p === 'PM' && h < 12) h += 12; if (p === 'AM' && h === 12) h = 0;
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }
    const m = t.match(/^(\d{1,2}):(\d{2})$/);
    if (!m) throw new Error(`Bad HH:mm: ${t}`);
    const h = +m[1], mm = +m[2];
    if (h < 0 || h > 23 || mm < 0 || mm > 59) throw new Error(`Out-of-range: ${t}`);
    return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }
  private mins(hhmm: string) { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; }
  private hhmm(m: number) { m = ((m % 1440) + 1440) % 1440; const h = Math.floor(m / 60), mi = m % 60; return `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`; }
  private addDaysUTC(yyyyMMdd: string, days: number) {
    const [y, mo, d] = yyyyMMdd.split('-').map(Number);
    const ms = Date.UTC(y, mo - 1, d) + days * 86400000;
    const dt = new Date(ms);
    return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
  }
  private localToUtc(localDateYYYYMMDD: string, localHHmm: string, offset: string | number) {
    const off = this.offsetToMin(offset);
    const total = this.mins(this.to24h(localHHmm)) - off;
    const dayShift = Math.floor(total / 1440);
    const utcMins = ((total % 1440) + 1440) % 1440;
    return { utcDate: this.addDaysUTC(localDateYYYYMMDD, dayShift), utcHHmm: this.hhmm(utcMins) };
  }
  debugAPIDataConversion(apiData: any, utcOffset: string = "+05:30") {
    let offsetMinutes = 0;
    if (typeof utcOffset === 'string') {
      const match = utcOffset.match(/^([+-])(\d{1,2}):(\d{2})$/);
      if (match) {
        const [_, sign, hours, minutes] = match;
        offsetMinutes = parseInt(hours) * 60 + parseInt(minutes);
        if (sign === '-') offsetMinutes = -offsetMinutes;
      }
    }
    if (apiData.userAvailabilityDateTime && apiData.userAvailabilityDateTime.length > 0) {
      apiData.userAvailabilityDateTime.forEach((dateData: any, index: number) => {
        if (dateData.availabilityTimeDTO && dateData.availabilityTimeDTO.length > 0) {
          dateData.availabilityTimeDTO.forEach((timeSlot: any, slotIndex: number) => {
            const originalStartTime = timeSlot.startTime;
            const originalEndTime = timeSlot.endTime;
            const normalizedStartTime = this.normalizeTimeTo24Hour(originalStartTime);
            const normalizedEndTime = this.normalizeTimeTo24Hour(originalEndTime);
            if (timeSlot.isInterviewScheduled) {
            }
          });
        }
      });
    }
    if (apiData.userAvailabilityDayTime && apiData.userAvailabilityDayTime.length > 0) {
      apiData.userAvailabilityDayTime.forEach((dayData: any, index: number) => {
        if (dayData.availabilityTimeDTO && dayData.availabilityTimeDTO.length > 0) {
          dayData.availabilityTimeDTO.forEach((timeSlot: any, slotIndex: number) => {
            const originalStartTime = timeSlot.startTime;
            const originalEndTime = timeSlot.endTime;
            const normalizedStartTime = this.normalizeTimeTo24Hour(originalStartTime);
            const normalizedEndTime = this.normalizeTimeTo24Hour(originalEndTime);
          });
        }
      });
    }
  }
  debugUTCConversion(localTime: string, utcOffset: string = "+05:30") {
    const originalTimezoneData = this.apiTimezoneData;
    this.apiTimezoneData = {
      timeZoneName: 'Test Timezone',
      utcOffset: utcOffset
    };
    const utcTime = this.convertLocalTimeToUTC(localTime, new Date('2025-09-24T00:00:00.000Z'));
    this.apiTimezoneData = originalTimezoneData;
  }
  debugAPITimezoneConversion(localTime: string, utcOffset: string = "+05:30") {
    const originalTimezoneData = this.apiTimezoneData;
    this.apiTimezoneData = {
      timeZoneName: 'Test Timezone',
      utcOffset: utcOffset
    };
    const utcTime = this.convertTimeToApiTimezone(localTime);
    this.apiTimezoneData = originalTimezoneData;
  }
  async deleteAvailabilitySlot(timeSlot: any, date: string, slotType: 'date' | 'weekly' = 'date', dayName?: string) {
    try {
      this.loadingService.showLoading();
      const utcOffset = this.apiTimezoneData?.utcOffset || "+00:00";
      const convertedTimeSlot = this.convertForDeleteOperation(timeSlot, utcOffset);
      const deletePayload = await this.prepareDeletePayload(convertedTimeSlot, date, slotType, dayName);
      if (!deletePayload) {
        throw new Error('Failed to prepare delete payload');
      }
      const result = await this.executeDeleteWithRetry(deletePayload);
      if (result.success) {
        this.removeSlotFromLocalData(timeSlot, date, slotType, dayName);
        this.refreshExistingAvailability();
        this.showSuccessMessage('Slot deleted successfully');
      } else {
        throw new Error(result.error || 'Delete operation failed');
      }
    } catch (error) {
      console.error('Error deleting slot:', error);
      this.showErrorMessage('Failed to delete slot. Please try again.');
      this.refreshExistingAvailability();
    } finally {
      this.loadingService.hideLoading();
    }
  }
  private async prepareDeletePayload(convertedTimeSlot: any, date: string, slotType: 'date' | 'weekly', dayName?: string): Promise<any> {
    try {
      const currentData = await this.getCurrentAvailabilityData();
      if (slotType === 'date') {
        return this.removeSlotFromDateAvailability(currentData, convertedTimeSlot, date);
      } else {
        return this.removeSlotFromWeeklyAvailability(currentData, convertedTimeSlot, dayName || '');
      }
    } catch (error: any) {
      console.error('Error preparing delete payload:', error);
      return null;
    }
  }
  private removeSlotFromDateAvailability(currentData: any, slotToDelete: any, date: string): any {
    const payload: any = {
      userAvailabilityDateTime: [],
      userAvailabilityDayTime: currentData.userAvailabilityDayTime || []
    };
    currentData.userAvailabilityDateTime?.forEach((dateData: any) => {
      if (dateData.date === date) {
        const filteredSlots = dateData.availabilityTimeDTO?.filter((slot: any) => {
          return !(slot.startTime === slotToDelete.startTime && slot.endTime === slotToDelete.endTime);
        }) || [];
        if (filteredSlots.length > 0) {
          payload.userAvailabilityDateTime.push({
            ...dateData,
            availabilityTimeDTO: filteredSlots
          });
        }
      } else {
        payload.userAvailabilityDateTime.push(dateData);
      }
    });
    return payload;
  }
  private removeSlotFromWeeklyAvailability(currentData: any, slotToDelete: any, dayName: string): any {
    const payload: any = {
      userAvailabilityDateTime: currentData.userAvailabilityDateTime || [],
      userAvailabilityDayTime: []
    };
    currentData.userAvailabilityDayTime?.forEach((dayData: any) => {
      if (dayData.day === dayName) {
        const filteredSlots = dayData.availabilityTimeDTO?.filter((slot: any) => {
          return !(slot.startTime === slotToDelete.startTime && slot.endTime === slotToDelete.endTime);
        }) || [];
        if (filteredSlots.length > 0) {
          payload.userAvailabilityDayTime.push({
            ...dayData,
            availabilityTimeDTO: filteredSlots
          });
        }
      } else {
        payload.userAvailabilityDayTime.push(dayData);
      }
    });
    return payload;
  }
  private async executeDeleteWithRetry(payload: any, maxRetries: number = 3): Promise<{ success: boolean; error?: string }> {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const loginData = this.userService.getLoginData();
        const token = this.activatedRoute.snapshot.queryParams['token'];
        let result: any;
        if (token && this.fromRedirection) {
          result = await this.availabilitySrvc.setAvailabilityWithToken(payload).toPromise();
        } else {
          result = await this.availabilitySrvc.setAvailability(payload).toPromise();
        }
        if (result && result.success !== false) {
          return { success: true };
        } else {
          throw new Error(result?.message || 'Delete operation failed');
        }
      } catch (error) {
        console.error(`Delete attempt ${attempt} failed:`, error);
        if (attempt === maxRetries) {
          return { success: false, error: (error as any).message || 'All delete attempts failed' };
        }
        await this.delay(1000 * attempt);
      }
    }
    return { success: false, error: 'Unexpected error in delete operation' };
  }
  private async getCurrentAvailabilityData(): Promise<any> {
    try {
      const loginData = this.userService.getLoginData();
      const token = this.activatedRoute.snapshot.queryParams['token'];
      let result: any;
      if (token && this.fromRedirection) {
        result = await this.availabilitySrvc.getAvailabilityByUserRedirect(token).toPromise();
      } else {
        result = await this.availabilitySrvc.getAvailabilityByUser().toPromise();
      }
      return result?.data || { userAvailabilityDateTime: [], userAvailabilityDayTime: [] };
    } catch (error: any) {
      console.error('Error fetching current availability data:', error);
      return { userAvailabilityDateTime: [], userAvailabilityDayTime: [] };
    }
  }
  private removeSlotFromLocalData(timeSlot: any, date: string, slotType: 'date' | 'weekly', dayName?: string) {
    if (slotType === 'date') {
      this.dateWiseTime = this.dateWiseTime.map((dateData: any) => {
        if (dateData.date === date) {
          return {
            ...dateData,
            data: dateData.data?.filter((slot: any) => {
              return !(slot.startTime === timeSlot.startTime && slot.endTime === timeSlot.endTime);
            }) || []
          };
        }
        return dateData;
      }).filter((dateData: any) => dateData.data?.length > 0);
    } else {
      this.weekDays.forEach((day: any) => {
        if (day.name === dayName) {
          day.timeSlots = day.timeSlots?.filter((slot: any) => {
            return !(slot.startTime === timeSlot.startTime && slot.endTime === timeSlot.endTime);
          }) || [];
        }
      });
    }
  }
  private showSuccessMessage(message: string) {
  }
  private showErrorMessage(message: string) {
  }
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  parseUTCOffsetToMinutes(utcOffset: string): number {
    try {
      const match = utcOffset.match(/^([+-])(\d{1,2}):(\d{2})$/);
      if (match) {
        const [_, sign, hours, minutes] = match;
        const offsetMinutes = parseInt(hours) * 60 + parseInt(minutes);
        return sign === '-' ? -offsetMinutes : offsetMinutes;
      }
      const compactMatch = utcOffset.match(/^([+-])?(\d{1,4})$/);
      if (compactMatch) {
        const sign = compactMatch[1] === '-' ? -1 : 1;
        const value = parseInt(compactMatch[2]);
        const hours = Math.floor(value / 100);
        const minutes = value % 100;
        return sign * (hours * 60 + minutes);
      }
      const numericValue = parseInt(utcOffset);
      if (!isNaN(numericValue)) {
        return numericValue;
      }
      console.warn('Unable to parse UTC offset:', utcOffset);
      return 0;
    } catch (error) {
      console.error('Error parsing UTC offset:', error);
      return 0;
    }
  }
  localToUTC(localTime: string, utcOffset: string): string {
    try {
      if (!localTime || !utcOffset) {
        console.warn('Missing localTime or utcOffset for conversion');
        return localTime;
      }
      const normalizedTime = this.normalizeTimeTo24Hour(localTime);
      const [hours, minutes] = normalizedTime.split(':').map(Number);
      const offsetMinutes = this.parseUTCOffsetToMinutes(utcOffset);
      let utcHour = hours - Math.floor(offsetMinutes / 60);
      let utcMinute = minutes - (offsetMinutes % 60);
      if (utcMinute < 0) {
        utcHour -= 1;
        utcMinute += 60;
      }
      if (utcHour < 0) {
        utcHour += 24;
      }
      if (utcHour >= 24) {
        utcHour -= 24;
      }
      const utcTimeString = `${utcHour.toString().padStart(2, '0')}:${utcMinute.toString().padStart(2, '0')}`;
      return utcTimeString;
    } catch (error) {
      console.error('Error converting local to UTC:', error);
      return localTime;
    }
  }
  utcToLocal(utcTime: string, utcOffset: string): string {
    try {
      if (!utcTime || !utcOffset) {
        console.warn('Missing utcTime or utcOffset for conversion');
        return utcTime;
      }
      const normalizedTime = this.normalizeTimeTo24Hour(utcTime);
      const [hours, minutes] = normalizedTime.split(':').map(Number);
      const offsetMinutes = this.parseUTCOffsetToMinutes(utcOffset);
      let localHour = hours + Math.floor(offsetMinutes / 60);
      let localMinute = minutes + (offsetMinutes % 60);
      if (localMinute >= 60) {
        localHour += 1;
        localMinute -= 60;
      }
      if (localHour >= 24) {
        localHour -= 24;
      }
      if (localHour < 0) {
        localHour += 24;
      }
      const localTimeString = `${localHour.toString().padStart(2, '0')}:${localMinute.toString().padStart(2, '0')}`;
      return localTimeString;
    } catch (error) {
      console.error('Error converting UTC to local:', error);
      return utcTime;
    }
  }
  convertForSetOperation(availabilityData: any[], utcOffset: string): any[] {
    return availabilityData.map((item: any) => {
      if (item.availabilityTimeDTO && item.availabilityTimeDTO.length > 0) {
        const convertedTimeSlots = item.availabilityTimeDTO.map((timeSlot: any) => {
          if (timeSlot.startTime && timeSlot.endTime) {
            return {
              ...timeSlot,
              startTime: this.localToUTC(timeSlot.startTime, utcOffset),
              endTime: this.localToUTC(timeSlot.endTime, utcOffset)
            };
          }
          return timeSlot;
        });
        return {
          ...item,
          availabilityTimeDTO: convertedTimeSlots
        };
      }
      return item;
    });
  }
  convertForGetOperation(availabilityData: any[], utcOffset: string): any[] {
    return availabilityData.map((item: any) => {
      if (item.availabilityTimeDTO && item.availabilityTimeDTO.length > 0) {
        const convertedTimeSlots = item.availabilityTimeDTO.map((timeSlot: any) => {
          if (timeSlot.startTime && timeSlot.endTime) {
            return {
              ...timeSlot,
              startTime: this.utcToLocal(timeSlot.startTime, utcOffset),
              endTime: this.utcToLocal(timeSlot.endTime, utcOffset),
              utcStartTime: timeSlot.startTime,
              utcEndTime: timeSlot.endTime
            };
          }
          return timeSlot;
        });
        return {
          ...item,
          availabilityTimeDTO: convertedTimeSlots
        };
      }
      return item;
    });
  }
  convertForDeleteOperation(timeSlot: any, utcOffset: string): any {
    if (timeSlot.startTime && timeSlot.endTime) {
      return {
        ...timeSlot,
        startTime: this.localToUTC(timeSlot.startTime, utcOffset),
        endTime: this.localToUTC(timeSlot.endTime, utcOffset)
      };
    }
    return timeSlot;
  }
}
