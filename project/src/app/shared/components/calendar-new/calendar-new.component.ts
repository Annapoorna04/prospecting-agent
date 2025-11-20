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
  
  // Outlook cancel confirmation modal
  showCancelOutlookModal = false;
  cancelOutlookEventData: { eventId?: string; email?: string; startTime?: string; endTime?: string; displayRange?: string } | null = null;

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
  
  // Left panel collapse functionality
  isLeftPanelCollapsed = true; // Default to collapsed state
  
  toggleLeftPanel(): void {
    this.isLeftPanelCollapsed = !this.isLeftPanelCollapsed;
  }

  // Remove left calendar methods - no longer needed
  // getLeftCalendarDays(): any[] { return []; }
  // getLeftCalendarMonthDisplay(): string { return ''; }
  // goToPreviousMonthLeft(): void {}
  // goToNextMonthLeft(): void {}
  // selectLeftCalendarDate(day: any): void {}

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
  
  // Edit options menu items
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
  
  // Reference to edit options menu
  @ViewChild('editOptionsMenu') editOptionsMenu!: any;
  
  // Store the current event data for edit operations
  currentEditEvent: any = null;
  activeMenuIndex: number = -1;

  // Global context menu handler to prevent default context menu
  @HostListener('document:contextmenu', ['$event'])
  onContextMenu(event: MouseEvent): void {
    // Only prevent default context menu on calendar elements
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
    dayMaxEvents: 20, // Increased to ensure View more button shows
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
    // 24-hour time configuration
    slotMinTime: '00:00:00',
    slotMaxTime: '24:00:00',
    slotDuration: '01:00:00',
    slotLabelInterval: '01:00:00',
    // 24-hour time format
    slotLabelFormat: {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    },
    // Day header format for month view (shows only day abbreviations)
    dayHeaderFormat: {
      weekday: 'short'
    },
    // Ensure View more buttons appear at the bottom
    eventOrder: (a: any, b: any) => {
      // If one is a View more button and the other isn't, View more goes last
      const aIsViewMore = a.extendedProps?.isViewMoreButton;
      const bIsViewMore = b.extendedProps?.isViewMoreButton;
      
      if (aIsViewMore && !bIsViewMore) return 1; // a (View more) comes after b
      if (!aIsViewMore && bIsViewMore) return -1; // a comes before b (View more)
      
      // If both are View more buttons or both are regular slots, sort by start time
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
    // Configure Moment.js to use API timezone instead of browser timezone
    this.configureMomentTimezone();
    
    this.setDateLimits()
    const data = localStorage.getItem('loginData');
    if (data) {
      const loginData = JSON.parse(data);
      this.userID = loginData?.userID ?? loginData?.user?.userID ?? null;
      this.loadTodayInterviewSchedule(this.userID);
      this.loadTodayInterviewScheduleForInterviewer(this.userID);
    }

    // Initialize left calendar
    this.initializeLeftCalendar();

    // Temporary test data for View more functionality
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

      // Store original data for processing after timezone is fetched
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

      // Always fetch availability to get timezone data first
      this.fetchAvailability()
    }

          // Clean up past availability data on component initialization
      this.cleanupPastAvailability();

      // Initialize existing availability list
      this.existingAvailabilityList = this.getExistingAvailability();

      // Initialize time slot options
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

    // Calculate the end of the month four months after the current month
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    const futureDate = new Date(currentYear, currentMonth + 5, 0); // 0 gets the last day of the previous month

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

  // Helper method to convert day name to day number (0 = Sunday, 1 = Monday, etc.)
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

    // Process events regardless of timezone data (data is already processed)

    // Always process weekly/recurring availability (like "Every Thursday")
    if (this.userAvailabilityDayTime && this.userAvailabilityDayTime.length > 0) {
      this.userAvailabilityDayTime.forEach(dayAvailability => {
        const day = this.dayMap[dayAvailability.day];

        if (day !== undefined) {
          dayAvailability.availabilityTimeDTO.forEach((timeSlot: AvailabilityTimeDTO) => {
            // Times are already in 24-hour format from processAvailabilityData
            const eventTitle = `Week: ${timeSlot.startTime} - ${timeSlot.endTime}`;
            
            // Set start date to beginning of current month
            const startDate = this.selectedStartDate ? new Date(this.selectedStartDate) : new Date();
            startDate.setDate(1); // First day of the month
            
            // Set end date to end of current month + 3 months
            const endDate = this.selectedEndDate ? new Date(this.selectedEndDate) : new Date();
            endDate.setMonth(endDate.getMonth() + 3); // 3 months from now

            // Create individual events for each occurrence instead of using RRule
            const currentDate = new Date(startDate);
            while (currentDate <= endDate) {
              // Check if this date matches the day of week
              const dayOfWeek = currentDate.getDay(); // 0 = Sunday, 1 = Monday, etc.
              const targetDay = this.getDayNumber(dayAvailability.day);
              
              if (dayOfWeek === targetDay) {
                // Create event for this specific date
                const eventDate = new Date(currentDate);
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
              
              // Move to next day
              currentDate.setDate(currentDate.getDate() + 1);
            }
          });
        }
      });
    }

    // For date-specific availability
    this.userAvailabilityDateTime?.forEach((dateAvailability: any) => {
      const date = new Date(dateAvailability.date);

      // Check if event should be included based on date range
      let shouldIncludeEvent = true;
      
      // Temporarily disable date filtering to test View more functionality
      /*
      if (this.selectedStartDate && this.selectedEndDate) {
        let utcStartDate = new Date(Date.UTC(2000, 0, 1)).toISOString();
        let utcEndDate = new Date(Date.UTC(2100, 11, 31, 23, 59, 59)).toISOString();
        
        if (this.selectedStartDate) {
          utcStartDate = new Date(this.selectedStartDate).toISOString();
        }

        if (this.selectedEndDate) {
          utcEndDate = new Date(this.selectedEndDate).toISOString();
        }

        // Check if the event date is within the selected date range
        shouldIncludeEvent = date >= new Date(utcStartDate) && date <= new Date(utcEndDate);
      }
      */

      if (shouldIncludeEvent) {
        const totalSlots = dateAvailability.availabilityTimeDTO.length;

        // In week view, show all slots; in month view, limit to first 3 slots
        const maxSlotsToShow = 3;
        const slotsToShow = this.currentView === 'week' ? totalSlots : (totalSlots > maxSlotsToShow ? maxSlotsToShow : totalSlots);
        
        // Create events for visible slots
        for (let index = 0; index < slotsToShow; index++) {
          const timeSlot = dateAvailability.availabilityTimeDTO[index];
          
          // Times are already in 24-hour format from processAvailabilityData
          const startDateTime = this.getDateTimeForDate(date, timeSlot.startTime);
          const endDateTime = this.getDateTimeForDate(date, timeSlot.endTime);
          
          // Create title for each individual slot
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
        
        // Add "View more" button if there are more than 3 slots (only for month view)
        if (totalSlots > maxSlotsToShow && this.currentView !== 'week') {
          // Find the latest end time among all slots for this date to position View more at the bottom
          let latestEndTime = new Date(0); // Initialize with earliest possible time
          
          dateAvailability.availabilityTimeDTO.forEach((slot: AvailabilityTimeDTO) => {
            const slotEndTimeString = this.getDateTimeForDate(date, slot.endTime);
            const slotEndTime = new Date(slotEndTimeString);
            if (slotEndTime > latestEndTime) {
              latestEndTime = new Date(slotEndTime);
            }
          });
          
          // Position View more button after the latest slot ends
          const viewMoreStartTime = new Date(latestEndTime);
          viewMoreStartTime.setMinutes(viewMoreStartTime.getMinutes() + 5); // Small gap after last slot
          
          const viewMoreEndTime = new Date(viewMoreStartTime);
          viewMoreEndTime.setMinutes(viewMoreEndTime.getMinutes() + 15); // 15 minutes duration
          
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

    return combinedEvents;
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
    return date.toISOString().split('T')[0]; // Return the date part in 'YYYY-MM-DD' format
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

    // Trigger change detection to update month display
    this.changeDetector.detectChanges();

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


    setTimeout(() => {
      // Disable/Enable Previous button
      const prevButton: any = document.querySelector('.fc-prev-button');

      // Disable the Previous button if the calendar is showing the current month
      if (
        this.currentActiveYear === today.getFullYear() &&
        this.currentActiveMonth === today.getMonth() + 1
      ) {
        prevButton.setAttribute('disabled', 'true');
      } else {
        prevButton.removeAttribute('disabled');
      }

      // Disable/Enable Next button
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

  filterAvail(text: any) {
    let temp = text.split(" ");
    if (temp[0] == "Avail:" || temp[0] == "Week:") {
      temp.splice(0, 1);
    }
    temp = temp.join(" ")
    if (temp.endsWith('Interview')) {
      temp = temp.replace(' Interview', '')
    }
    
    // Convert time to 24-hour format if it contains a time range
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

  /**
   * Check if a slot has interview data by checking both current and initial data
   * @param date - The date to check
   * @param timeRange - The time range to check
   * @returns true if the slot has interview data, false otherwise
   */
  hasInterviewDataForSlot(date: any, timeRange: string): boolean {
    // Use API timezone offset instead of browser timezone
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const inputDate = new Date(date?.event?._instance?.range?.start.getTime() + (offsetMinutes * 60000));
    const formattedInputDate = this.formatDateForAPITimezone(inputDate);

    // Check current userAvailabilityDateTime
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

    // Check initialData if not found in current data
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

  /**
   * Get CSS class for event based on interview status
   * @param date - The date to check
   * @param timeRange - The time range to check
   * @returns CSS class string
   */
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
    return days[date.getDay()];
  }

  getDateNumber(date: Date): string {
    return date.getDate().toString().padStart(2, '0');
  }

  isCurrentDate(date: Date): boolean {
    const today = new Date();
    return date.getDate() === today.getDate() && 
           date.getMonth() === today.getMonth() && 
           date.getFullYear() === today.getFullYear();
  }

  updateWeekViewHeaders(): void {
    if (this.currentView === 'week' && this.calendarComponent) {
      const headerCells = document.querySelectorAll('.fc-timegrid .fc-col-header-cell');
      headerCells.forEach((cell: any) => {
        const date = new Date(cell.getAttribute('data-date'));
        const dayAbbr = this.getDayAbbreviationForDate(date);
        const dayNum = this.getDateNumber(date);
        const isToday = this.isCurrentDate(date);
        
        // Update the cell content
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
    const today = new Date();
    // Use API timezone for day calculation instead of browser timezone
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const apiToday = new Date(today.getTime() + (offsetMinutes * 60000));
    const currentDayIndex = apiToday.getDay();
    const daysToAdd = (dayIndex - currentDayIndex + 7) % 7;
    const date = new Date(today);
    date.setDate(today.getDate() + daysToAdd);
    return this.combineDateTime(date, time);
  }

  getDateTimeForDate(date: Date, time: string): string {
    return this.combineDateTime(date, time);
  }

  combineDateTime(date: Date, time: string): string {
    // Check if time is null, undefined, or empty
    if (!time || typeof time !== 'string') {
      //throw new Error(`Invalid time value: ${time}`);
    }
    
    // Handle 12-hour format with AM/PM
    const match12Hour = time.match(/(\d+):(\d+) (AM|PM)/);
    if (match12Hour) {
      const [hours, minutes, period] = match12Hour.slice(1);
      const adjustedHours = (period === 'PM' ? (parseInt(hours) % 12) + 12 : parseInt(hours) % 12);
      date.setHours(adjustedHours, parseInt(minutes), 0, 0);
      return date.toISOString();
    }
    
    // Handle 24-hour format (HH:MM)
    const match24Hour = time.match(/(\d+):(\d+)/);
    if (match24Hour) {
      const [hours, minutes] = match24Hour.slice(1);
      const hourNum = parseInt(hours);
      const minuteNum = parseInt(minutes);
      
      if (hourNum >= 0 && hourNum <= 23 && minuteNum >= 0 && minuteNum <= 59) {
        date.setHours(hourNum, minuteNum, 0, 0);
        return date.toISOString();
      }
    }
    
    throw new Error(`Invalid time format: ${time}`);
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
    // Check if the current view is weekly view
    const currentView = selectInfo.view.type;
    
    if (currentView === 'timeGridWeek') {
      // For weekly view, open add availability popup
      this.openAddAvailabilityWithSelectedTime(selectInfo);
    } else {
      // For other views (month, day), handle differently if needed
    }
    
    // Unselect the date range
    selectInfo.view.calendar.unselect();
  }

  // Open add availability popup with pre-selected time slot
  openAddAvailabilityWithSelectedTime(selectInfo: DateSelectArg): void {
    // Store the selected time information
    this.selectedTimeSlotInfo = {
      start: new Date(selectInfo.startStr),
      end: new Date(selectInfo.endStr),
      allDay: selectInfo.allDay
    };
    
    // Open the add availability dialog
    this.openAddAvailability();
  }

  handleEventClick(clickInfo: EventClickArg) {
    // Prevent default browser behavior
    clickInfo.jsEvent.preventDefault();
    clickInfo.jsEvent.stopPropagation();
    
    const extendedProps = clickInfo.event.extendedProps || {};
    const isExternalBusy = extendedProps['isExternalBusy'] === true;
    
    // Handle Outlook busy slot cancellation
    if (isExternalBusy) {
      // Prevent any browser default dialogs
      clickInfo.jsEvent.stopImmediatePropagation();
      this.cancelOutlookBusyEvent(clickInfo.event);
      return;
    }
    
    // Handle regular availability events (existing logic can be added here if needed)
    // Regular events don't need confirmation for now
  }

  private cancelOutlookBusyEvent(event: any): void {
    const extendedProps = event.extendedProps || {};
    const eventId = event.id;
    const start = event.start;
    const end = event.end;
    
    // Extract email from event ID or extended props
    const emailMatch = eventId?.match(/outlook-busy-(.+?)-/);
    const email = emailMatch ? emailMatch[1] : extendedProps['email'];
    
    if (!eventId || !start || !end) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Invalid event',
        detail: 'This busy slot cannot be cancelled.'
      });
      return;
    }

    const displayRange = extendedProps['displayRange'] || '';
    
    // Extract original event ID if available, otherwise use the generated ID
    const originalEventId = extendedProps['originalEventId'] || eventId;
    
    // Convert start and end times to UTC ISO strings
    const startTime = start ? (start instanceof Date ? start.toISOString() : new Date(start).toISOString()) : undefined;
    const endTime = end ? (end instanceof Date ? end.toISOString() : new Date(end).toISOString()) : undefined;

    // Store event data and show modal
    this.cancelOutlookEventData = {
      eventId: originalEventId,
      email: email,
      startTime: startTime,
      endTime: endTime,
      displayRange: displayRange
    };
    this.showCancelOutlookModal = true;
  }

  confirmCancelOutlookEvent(): void {
    if (!this.cancelOutlookEventData) {
      return;
    }

    const { eventId, email, startTime, endTime } = this.cancelOutlookEventData;

    this.companySerice.cancelOutlookEvent(eventId || '', email, startTime, endTime).subscribe({
      next: () => {
        this.toastService.add({
          severity: 'success',
          summary: 'Event cancelled',
          detail: 'The Outlook event has been removed.'
        });
        this.closeCancelOutlookModal();
        // Emit event to parent component to refresh Outlook busy events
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

  // Show edit options context menu
  showEditOptions(event: any, arg: any) {
    event.preventDefault();
    event.stopPropagation();
    this.currentEditEvent = arg;
    
    if (this.editOptionsMenu) {
      this.editOptionsMenu.toggle(event);
    }
  }

  // Edit date availability - opens the same add availability dialog
  editDateAvailability() {
    if (this.currentEditEvent) {
      // Open the add availability dialog
      this.openAddAvailability();
    }
  }

  // Edit all Wednesdays - opens the same dialog but selects repeat option for Wednesday
  editAllWednesdays() {
    if (this.currentEditEvent) {
      // Open the add availability dialog
      this.openAddAvailability();
      
      // Set the availability type to repeat and select Wednesday
      setTimeout(() => {
        this.selectedAvailabilityType = 'repeat';
        this.repeatUnit = 'week';
        this.selectedWeekDays = [3]; // Wednesday is index 3 (0-based)
      }, 100);
    }
  }

  handleEvents(events: EventApi[]) {

    
    // Check for View more buttons
    const viewMoreEvents = events.filter(event => event.extendedProps?.['isViewMoreButton']);

    viewMoreEvents.forEach(event => {
    });
    
    const eventInputs: EventInput[] = events.map(event => ({
      id: event.id,
      title: event.title || '', // Keep the full title instead of splitting
      start: event.start || new Date(),
      end: event.end || new Date(),
      allDay: event.allDay || false,
    }));
    this.currentEvents.set(eventInputs);

    this.changeDetector.detectChanges();
    this.forceRerenderCalendar()

    this.render = false
  }

  currentTiemZone = 'UTC'; // Will be updated with API timezone data

  initialDate: any


  checkAvailability(targetDate: Date): boolean {
    // Use API timezone offset instead of browser timezone
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    
    // Create date using API timezone, not browser timezone
    const apiDate = new Date(targetDate.getTime() + (offsetMinutes * 60000));
    const targetDateString = this.formatDateForAPITimezone(apiDate);
    
    return this.userAvailabilityDateTime?.some((entry: any) => {
      // Use API timezone for comparison
      const entryDate = new Date(entry.date);
      const entryDateString = this.formatDateForAPITimezone(entryDate);
      return entryDateString === targetDateString;
    });
  }

  has1212Data(targetDate: Date): boolean {
    // Use API timezone offset instead of browser timezone
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    
    // Create date using API timezone, not browser timezone
    const apiDate = new Date(targetDate.getTime() + (offsetMinutes * 60000));
    const targetDateString = this.formatDateForAPITimezone(apiDate);
    
    let data: any = []
    this.data12.forEach((entry: any) => {
      // Use API timezone for comparison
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
    // Use API timezone for day calculation instead of browser timezone
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const apiDate = new Date(targetDate.getTime() + (offsetMinutes * 60000));
    let day = apiDate.getDay()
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

      this.renderer.setProperty(span3, 'innerHTML', moment(arg.date).tz(this.getIANATimezone(this.apiTimezoneData?.timeZoneName || 'UTC')).format('YYYYMMDD'));

      // Use API timezone offset instead of browser timezone
      const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
      const localDate = new Date(date.getTime() + (offsetMinutes * 60000));

      if (localDate >= selectedStartDate && localDate <= selectedEndDate) {

        this.renderer.setProperty(span, 'innerHTML', 'more_vert');
        if (this.has1212Data(new Date(arg.date))) {
          this.renderer.setProperty(span2, 'innerHTML', 'event_busy');
        } else {
          if (this.checkAvailability(new Date(arg.date))) {
            //this.renderer.setProperty(span2, 'innerHTML', 'event');
          } else if (this.checkAvailabilityDayWise(new Date(arg.date))) {
            //this.renderer.setProperty(span2, 'innerHTML', 'event_repeat');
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

        // Removed the date header for cleaner menu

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
          // Use API timezone offset instead of browser timezone
          const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
          const localSelectedStartDate = new Date(this.selectedStartDate.getTime() + (offsetMinutes * 60000));
          const localSelectedEndDate = new Date(this.selectedEndDate.getTime() + (offsetMinutes * 60000));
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

    // Use API timezone offset instead of browser timezone
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const inputDate = new Date(data.getTime() + (offsetMinutes * 60000));
    const formattedInputDate = this.formatDateForAPITimezone(inputDate);

    const temp = this.initialData;
    const extractDatePart = (dateString: string) => {
      return dateString.includes('T') ? dateString.split('T')[0] : dateString;
    };

    const initialIndex = temp.findIndex((initialItem: any) => {
      // Use API timezone for comparison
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
    
    // FIXED: Use the original date directly for day calculation to avoid timezone offset issues
    // The day of the week should be calculated from the actual date, not from a timezone-adjusted date
    const dayOfWeek = targetDate.toLocaleDateString('en-US', { weekday: 'long' });
    
    const dayAvailability = this.userAvailabilityDayTime?.find(dayTime => dayTime.day === dayOfWeek);
    const hasDayAvailability = !!dayAvailability;
    
    // Use API timezone offset for date availability lookup (but not for day calculation)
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

  ////////////////// dialog fucntionality ////////////


  /**
   * Fetch Availability Data
   * 1. Get timezone data from getAvailabilityV2 API
   * 2. Get availability data from getAvailability API
   * 3. Enrich data with timezone information
   */
  fetchAvailability() {
    this.loadingService.showLoading()
    let data = this.inputData
    this.dateWiseTime = []
    
    // Use timezone data from input (provided by company-set-availability)
    if (this.apiTimezoneData?.timeZoneName && this.apiTimezoneData?.utcOffset) {
      this.currentTiemZone = this.apiTimezoneData.timeZoneName;
    } else {
      // Set default timezone data if not provided
      this.apiTimezoneData = {
        timeZoneName: 'UTC',
        utcOffset: '+00:00'
      };
      this.currentTiemZone = 'UTC';
    }
    
    // Process availability data directly (no additional API calls needed)
    // Data structure: { utcOffset: "+05:30", userAvailabilityDateTime: [...], userAvailabilityDayTime: [...] }
    this.processAvailabilityData(data);
    
    this.loadingService.hideLoading();
  }

  /**
   * Process availability data for display
   * Use data as-is without any conversions since it's already converted in the service
   * No additional API calls - uses data already provided by parent component
   */
  processAvailabilityData(data: any) {
    
    // Initialize calendar
    this.showCalendar = true;
    
    this.calendarOptions.update((options) => ({
      ...options,
      initialEvents: this.convertAvailabilityToEvents(),
      dayCellDidMount: this.dayCellDidMount.bind(this)
    }));
    
    // Store the processed data for calendar events
    this.userAvailabilityDateTime = data?.userAvailabilityDateTime || [];
    this.userAvailabilityDayTime = data?.userAvailabilityDayTime || [];
    
    // Process date-specific availability - use data as-is (already converted in service)
    data?.userAvailabilityDateTime?.forEach((dateAvailability: any) => {
      let formObject: any = {
        date: dateAvailability.date,
        data: []
      };
      
      // Use times as-is since they're already converted to timezone in the service
      dateAvailability.availabilityTimeDTO?.forEach((timeSlot: any) => {
        if (timeSlot.startTime && timeSlot.endTime) {
          formObject.data.push({
            ...timeSlot,
            startTime: timeSlot.startTime, // Already in 24-hour format and timezone-adjusted
            endTime: timeSlot.endTime      // Already in 24-hour format and timezone-adjusted
          });
        }
      });
      
      if (formObject.data.length > 0) {
        this.dateWiseTime.push(formObject);
      }
    });
    
    // Process weekly availability - use data as-is (already converted in service)
    data?.userAvailabilityDayTime?.forEach((dayAvailability: any) => {
      if (dayAvailability.day && dayAvailability.availabilityTimeDTO) {
        const dayIndex = this.weekDays.findIndex(d => d.name === dayAvailability.day);
        if (dayIndex !== -1) {
          dayAvailability.availabilityTimeDTO.forEach((timeSlot: any) => {
            if (timeSlot.startTime && timeSlot.endTime) {
              this.addData(this.weekDays[dayIndex], {
                ...timeSlot,
                startTime: timeSlot.startTime, // Already in 24-hour format and timezone-adjusted
                endTime: timeSlot.endTime      // Already in 24-hour format and timezone-adjusted
              });
            }
          });
        }
      }
    });
    
    // Update calendar events
    this.updateCalendarEvents();
  }

  /**
   * Format time to 24-hour format for display
   */
  formatTimeTo24Hour(time: string): string {
    if (!time) return '';
    
    // If already in 24-hour format, return as-is
    if (time.match(/^\d{2}:\d{2}$/)) {
      return time;
    }
    
    // Convert 12-hour format to 24-hour format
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

  /**
   * Fetch availability data and enrich with timezone information
   * @deprecated - Use processAvailabilityData instead
   */
  fetchAvailabilityDataWithTimezone(data: any) {
    
    // Initialize calendar with timezone data
    this.showCalendar = true;
    
    this.calendarOptions.update((options) => ({
      ...options,
      initialEvents: this.convertAvailabilityToEvents(),
      dayCellDidMount: this.dayCellDidMount.bind(this)
    }));
    
    // Process date-specific availability - Convert UTC from API to local timezone for display
    data?.userAvailabilityDateTime?.forEach((dat: any) => {
      let formObject = <any>{}
      formObject.date = dat.date
      
      // Convert UTC times from API to local timezone for display
      formObject.data = dat.availabilityTimeDTO.map((timeSlot: any) => {
        if (timeSlot.startTime && timeSlot.endTime) {
          // Convert UTC to local time using unified converter
          const localStartTime = this.utcToLocal(timeSlot.startTime, this.apiTimezoneData?.utcOffset || "+00:00");
          const localEndTime = this.utcToLocal(timeSlot.endTime, this.apiTimezoneData?.utcOffset || "+00:00");
          
          return {
            ...timeSlot,
            startTime: localStartTime,
            endTime: localEndTime,
            utcStartTime: timeSlot.startTime, // Keep original UTC for reference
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
    
    // Process weekly availability - Convert UTC from API to local timezone for display
    data?.userAvailabilityDayTime?.forEach((dataaa: any) => {
      if (dataaa.day != '') {
        let index = this.weekDays.findIndex(d => d.name === dataaa.day)
        if (index !== -1 && dataaa.availabilityTimeDTO && Array.isArray(dataaa.availabilityTimeDTO)) {
          dataaa.availabilityTimeDTO.forEach((innerData: any) => {
            // Validate innerData before processing
            if (innerData && typeof innerData === 'object') {
              // Convert UTC times from API to local timezone for display
              if (innerData.startTime && innerData.endTime) {
                try {
                  const localStartTime = this.utcToLocal(innerData.startTime, this.apiTimezoneData?.utcOffset || "+00:00");
                  const localEndTime = this.utcToLocal(innerData.endTime, this.apiTimezoneData?.utcOffset || "+00:00");
                  
                  const timeSlot = {
                    ...innerData,
                    startTime: localStartTime,
                    endTime: localEndTime,
                    utcStartTime: innerData.startTime, // Keep original UTC for reference
                    utcEndTime: innerData.endTime
                  };
                  
                  this.addData(this.weekDays[index], timeSlot)
                } catch (error) {
                  console.error('Error converting weekly time:', error);
                  // Fallback to original data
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
    
    // Clean up past availability data
    this.cleanupPastAvailability();
    
    // Convert initialData with timezone if it exists
    this.convertInitialDataWithTimezone();
    
    // Update calendar events with the processed data
    this.updateCalendarEvents();
    
    // Refresh all data with proper timezone conversion
    this.refreshAllDataWithTimezone();
    
    // Debug log to verify data
    this.debugAvailabilityData();
    
    this.loadingService.hideLoading()
    
  }

  // Update calendar events with processed data
  updateCalendarEvents(): void {
    // Convert dateWiseTime back to userAvailabilityDateTime format for calendar
    if (this.dateWiseTime && this.dateWiseTime.length > 0) {
      this.userAvailabilityDateTime = this.dateWiseTime.map((dateData: any) => ({
        date: dateData.date,
        availabilityTimeDTO: dateData.data || []
      }));
    }
    
    // Also process weekly availability data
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
    
    // Ensure data structures are synchronized
    this.syncDataStructures();
    
    // Update calendar events
    if (this.calendarComponent) {
      this.calendarOptions.update((options) => ({
        ...options,
        events: this.convertAvailabilityToEvents(),
        dayCellDidMount: this.dayCellDidMount.bind(this)
      }));
      
      this.calendarComponent.getApi().refetchEvents();
      this.changeDetector.detectChanges();
    }
    
    // Update existing availability list
    this.refreshExistingAvailability();
  }

  // Fallback method using browser timezone
  fetchAvailabilityFallback(data: any) {
    this.dateWiseTime = []
    
    // Process date-specific availability - API times are already in user's timezone, just normalize to 24-hour format
    data?.userAvailabilityDateTime?.forEach((dat: any) => {
      let formObject = <any>{}
      formObject.date = dat.date
      
      // API times are already in user's timezone, just normalize to 24-hour format
      formObject.data = dat.availabilityTimeDTO.map((timeSlot: any) => {
        if (timeSlot.startTime && timeSlot.endTime) {
          // Normalize times to 24-hour format (API times are already in user's timezone)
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
    
    // Process weekly availability - API times are already in user's timezone, just normalize to 24-hour format
    data?.userAvailabilityDayTime?.forEach((dataaa: any) => {
      if (dataaa.day != '') {
        let index = this.weekDays.findIndex(d => d.name === dataaa.day)
        if (index !== -1 && dataaa.availabilityTimeDTO && Array.isArray(dataaa.availabilityTimeDTO)) {
          dataaa.availabilityTimeDTO.forEach((innerData: any) => {
            // Validate innerData before processing
            if (innerData && typeof innerData === 'object') {
              // API times are already in user's timezone, just normalize to 24-hour format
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
                  // Fallback to original data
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
    
    // Clean up past availability data
    this.cleanupPastAvailability();
    
    // Update calendar events with the processed data
    this.updateCalendarEvents();
    
    // Refresh existing availability list to show all data including previous data
    this.refreshExistingAvailability();
    
    this.loadingService.hideLoading()
  }

  disableSave = false

  fetchAvailabilityRedirect() {
    this.loadingService.showLoading()
    
    // Get login data from localStorage
    const logdata: any = localStorage.getItem('loginData');
    const loginData: any = logdata ? JSON.parse(logdata) : null;
    const userId = loginData?.userID || loginData?.user?.userID;
    
    // First get the user's UTC offset
    this.availabilitySrvc.getCandidateAvailabilityV2(userId, new Date().toISOString().split('T')[0]).subscribe({
      next: (userOffsetData: any) => {
        // Get the UTC offset from the response
        const userUtcOffset = userOffsetData?.utcOffset || 0; // Default to 0 if not provided
        
        // Now get the availability data
        this.availabilitySrvc.getAvailabilityByUserRedirect(this.token).subscribe({
          next: (data: any) => {
            this.disableSave = false
            setTimeout(() => {

              this.dateWiseTime = []

              // Process date-specific availability with user's UTC offset
              data.data.userAvailabilityDateTime.forEach((dat: any) => {
                let formObject = <any>{}
                formObject.date = dat.date
                
                formObject.data = dat.availabilityTimeDTO.map((timeSlot: any) => {
                  if (timeSlot.startTime && timeSlot.endTime) {
                    // Use times as-is since they're already converted to timezone in the service
                    return {
                      ...timeSlot,
                      startTime: timeSlot.startTime, // Already in 24-hour format and timezone-adjusted
                      endTime: timeSlot.endTime,     // Already in 24-hour format and timezone-adjusted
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

              // Process weekly availability with user's UTC offset
              data.data.userAvailabilityDayTime.forEach((dataaa: any) => {
                if (dataaa.day != '') {
                  let index = this.weekDays.findIndex(d => d.name === dataaa.day)
                  dataaa.availabilityTimeDTO.forEach((innerData: any) => {
                    if (innerData.startTime && innerData.endTime) {
                      // Use times as-is since they're already converted to timezone in the service
                      const timeSlot = {
                        ...innerData,
                        startTime: innerData.startTime, // Already in 24-hour format and timezone-adjusted
                        endTime: innerData.endTime,     // Already in 24-hour format and timezone-adjusted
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
              
              // Clean up past availability data
              this.cleanupPastAvailability();
              
              // Refresh existing availability list to show all data including previous data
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
        // Fallback to browser timezone if user offset fails
        this.fetchAvailabilityRedirectFallback();
      }
    })
  }

  // Fallback method using browser timezone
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
          
          // Clean up past availability data
          this.cleanupPastAvailability();
          
          // Refresh existing availability list to show all data including previous data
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
    
    // If fetchedValue contains time data, convert to UTC before adding
    if (fetchedValue && fetchedValue.startTime && fetchedValue.endTime) {
      try {
        // Validate the fetchedValue data before processing
        if (typeof fetchedValue.startTime === 'string' && typeof fetchedValue.endTime === 'string') {
          // If the times are already in UTC (from API), convert them to local for display
          if (fetchedValue.utcStartTime && fetchedValue.utcEndTime) {
            // Use times as-is since they're already converted to timezone in the service
            const localTimeSlot = {
              ...fetchedValue,
              startTime: fetchedValue.startTime, // Already in 24-hour format and timezone-adjusted
              endTime: fetchedValue.endTime,     // Already in 24-hour format and timezone-adjusted
              utcStartTime: fetchedValue.utcStartTime,
              utcEndTime: fetchedValue.utcEndTime
            };
            
            this.getFromarrayControls(data.name)?.push(this.createWeeklyHours(localTimeSlot));
          } else {
            // If no UTC times, assume the times are already in local format
            this.getFromarrayControls(data.name)?.push(this.createWeeklyHours(fetchedValue));
          }
        } else {
          this.getFromarrayControls(data.name)?.push(this.createWeeklyHours(fetchedValue));
        }
      } catch (error) {
        console.error('Error processing time data:', error);
        // Fallback to original data
        this.getFromarrayControls(data.name)?.push(this.createWeeklyHours(fetchedValue));
      }
    } else {
      this.getFromarrayControls(data.name)?.push(this.createWeeklyHours(fetchedValue));
    }
    
    // Refresh the existing availability list when new data is added
    this.refreshExistingAvailability();
    
    // Update the public property immediately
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
    
    // Emit payload to parent component for proper UTC conversion and API call
    this.emitAvailabilityPayload();
  }

  checkIfHasInterview(date: any, index: any) {
    let temp = this.initialData;

    // Use API timezone offset instead of browser timezone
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

    // Use API timezone offset instead of browser timezone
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
    // Use API timezone offset instead of browser timezone
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const inputDate = new Date(date?.event?._instance?.range?.start.getTime() + (offsetMinutes * 60000));
    const formattedInputDate = this.formatDateForAPITimezone(inputDate);
    return formattedInputDate
  }

  returnTipDate(date: any, extraParam: any) {
    // Use API timezone offset instead of browser timezone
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
    
    // Use API timezone offset instead of browser timezone
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const inputDate = new Date(date?.event?._instance?.range?.start.getTime() + (offsetMinutes * 60000));
    const formattedInputDate = this.formatDateForAPITimezone(inputDate);

    // First, check if this slot has interview data in current userAvailabilityDateTime
    let hasInterviewData = false;
    let interviewData: any = null;

    // Check current userAvailabilityDateTime
    this.userAvailabilityDateTime.forEach((e: any) => {
      // Use API timezone for comparison
      const entryDate = new Date(e.date);
      const entryDateString = this.formatDateForAPITimezone(entryDate);
      if (entryDateString === formattedInputDate) {
        e.availabilityTimeDTO.forEach((dat: any) => {
          if (`${dat.startTime}-${dat.endTime}` === this.filterAvail(range)) {
            // Check if this slot has interview data
            if (dat.isInterviewScheduled === true && dat.interviewScheduleID) {
              hasInterviewData = true;
              interviewData = dat;
            }
          }
        });
      }
    });

    // If not found in current data, check initialData (previous/interview data)
    if (!hasInterviewData && this.initialData) {
      this.initialData.forEach((e: any) => {
        // Use API timezone for comparison
        const entryDate = new Date(e.date);
        const entryDateString = this.formatDateForAPITimezone(entryDate);
        if (entryDateString === formattedInputDate) {
          e.availabilityTimeDTO.forEach((dat: any) => {
            if (`${dat.startTime}-${dat.endTime}` === this.filterAvail(range)) {
              // Check if this slot has interview data
              if (dat.isInterviewScheduled === true && dat.interviewScheduleID) {
                hasInterviewData = true;
                interviewData = dat;
              }
            }
          });
        }
      });
    }

    // If interview data found, add join link if available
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

    // Only show tooltip if there's interview data
    if (hasInterviewData && interviewData) {
      this.currentInterview = interviewData;
      this.showTooltip = true;
      
      const tipDate = this.returnTipDate(date, range);
      this.showDiv(tipDate);
      
      this.tooltipPosition = this.calculateTooltipPosition(event.target as HTMLElement);
      
      // Force change detection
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
            this.interviewList = []; // clear list if no data
            this.handleError(response?.message || "No interviews found for the interviewer.");
          }
        },
        error: (err) => {
          this.interviewList = []; // ensure it's reset on error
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
    this.showTooltip = false; // Hide the tooltip for this interview
    this.displayPopdate = null
    this.hideDiv(this.returnTipDate(date, extraParam))
    
    // Force change detection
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
      return 'bottom'; // Default position for SSR
    }
    const rect = element.getBoundingClientRect();
    const viewWidth = window.innerWidth;
    const viewHeight = window.innerHeight;

    // Check if there's space to show the tooltip on each side
    const spaceTop = rect.top;
    const spaceBottom = viewHeight - rect.bottom;
    const spaceLeft = rect.left;
    const spaceRight = viewWidth - rect.right;

    // Tooltip dimensions (approximate)
    const tooltipWidth = 300;
    const tooltipHeight = 200;

    // Determine the best position based on available space
    if (spaceBottom >= tooltipHeight) {
      return 'bottom'; // Place below if there's enough space
    } else if (spaceTop >= tooltipHeight) {
      return 'top'; // Place above if there's enough space
    } else if (spaceRight >= tooltipWidth) {
      return 'right'; // Place to the right if there's enough space
    } else if (spaceLeft >= tooltipWidth) {
      return 'left'; // Place to the left if there's enough space
    } else {
      // If no single side has enough space, default to the side with the most available space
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
    // Create date-wise availability data
    this.dateWiseTime = [];
    
    // Get the UTC offset from apiTimezoneData (stored from API on page load)
    const utcOffset = this.apiTimezoneData?.utcOffset || '+00:00';
    
    if (!this.apiTimezoneData?.utcOffset) {
      console.warn('⚠️ No UTC offset available! Using default +00:00');
    }
    
    // Test conversion with a sample time to verify it's working
    if (this.apiTimezoneData?.utcOffset) {
      const testTime = '10:00';
      const testUtcTime = this.convertLocalTimeToUTC(testTime, new Date());
    }
    
    this.selectedDateCalendar.forEach((date: any) => {
      let formObject: any = {};
      formObject.date = date;
      
      // Check if this date already has existing slots
      const existingSlots = this.getExistingSlotsForDate(date);
      
      // Convert selected time slots from local timezone to UTC for backend
      const newTimeSlots = this.selectedTimeSlots.map(timeSlot => {
        const [startTime, endTime] = timeSlot.split('-');
        
        const utcStartTime = this.convertLocalTimeToUTC(startTime, date);
        const utcEndTime = this.convertLocalTimeToUTC(endTime, date);

        
        const result = { 
          startTime: startTime, // Keep original local time
          endTime: endTime,     // Keep original local time
          originalLocalTime: `${startTime}-${endTime}`, // Keep original for reference
          utcStartTime: utcStartTime,
          utcEndTime: utcEndTime,
          isConvertedToUtc: true // Flag to indicate this data is ready for UTC conversion
        };
        
        
        return result;
      });
      
      // If there are existing slots, apply the same UTC conversion flow to them
      let mergedSlots = [...newTimeSlots];
      if (existingSlots && existingSlots.length > 0) {
        const convertedExistingSlots = this.convertExistingSlotsToUTC(existingSlots, date);
        // Merge existing slots with new slots, avoiding duplicates
        mergedSlots = this.mergeTimeSlots(convertedExistingSlots, newTimeSlots);
      }
      
      formObject.data = mergedSlots;
      this.dateWiseTime.push(formObject);
    });

    // Reset selections and close dialog
    this.selectedDateCalendar = [];
    this.selectedTimeSlots = [];
    this.showWeeklyHoursDialog = false;
    
    // Refresh the existing availability list
    this.refreshExistingAvailability();
    
    // Trigger the weekly-hours component's preparePayload method
    this.availabilityCommunicationService.triggerSaveAvailability();
    
    // Emit payload to parent component for proper UTC conversion and API call
    this.preparePayload();
    
    // Show success message
    this.toastService.add({
      severity: 'success',
      summary: 'Success',
      detail: 'Availability saved and API call triggered!',
      life: 3000
    });
  }
  
  /**
   * Get existing time slots for a specific date
   */
  private getExistingSlotsForDate(date: Date): any[] {
    const existingSlots: any[] = [];
    const dateStr = new Date(date).toDateString();
    
    // Check in userAvailabilityDateTime (data from API)
    if (this.userAvailabilityDateTime && this.userAvailabilityDateTime.length > 0) {
      const dateData = this.userAvailabilityDateTime.find((item: any) => {
        const itemDate = new Date(item.date);
        return itemDate.toDateString() === dateStr;
      });
      
      if (dateData && dateData.availabilityTimeDTO && dateData.availabilityTimeDTO.length > 0) {
        existingSlots.push(...dateData.availabilityTimeDTO);
      }
    }
    
    // Also check in existing dateWiseTime (previously added slots)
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
  
  /**
   * Convert existing slots to UTC using the same flow as new slots
   */
  private convertExistingSlotsToUTC(existingSlots: any[], date: Date): any[] {
    return existingSlots.map(slot => {
      // If slot already has UTC conversion data, return as is
      if (slot.isConvertedToUtc && slot.utcStartTime && slot.utcEndTime) {
        return slot;
      }
      
      // Otherwise, apply the same UTC conversion flow
      const startTime = slot.startTime;
      const endTime = slot.endTime;
      
      const utcStartTime = this.convertLocalTimeToUTC(startTime, date);
      const utcEndTime = this.convertLocalTimeToUTC(endTime, date);
      
      return {
        ...slot,
        startTime: startTime, // Keep original local time
        endTime: endTime,     // Keep original local time
        originalLocalTime: `${startTime}-${endTime}`,
        utcStartTime: utcStartTime,
        utcEndTime: utcEndTime,
        isConvertedToUtc: true
      };
    });
  }
  
  /**
   * Merge existing and new time slots, avoiding duplicates
   */
  private mergeTimeSlots(existingSlots: any[], newSlots: any[]): any[] {
    const merged = [...existingSlots];
    
    newSlots.forEach(newSlot => {
      // Check if this slot already exists (same time range)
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
      // Use API timezone offset instead of browser timezone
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
    // Use API timezone for day calculation instead of browser timezone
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
    
    // Emit payload to parent component for proper UTC conversion and API call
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

  /**
   * Prepare payload for setAvailability API
   * Converts all availability data from user's timezone to UTC
   */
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

    // Process the data with timezone conversion
    let fp = this.finalPayload(this.dateWiseTime, this.weeklyHoursFormGroup.value, this.fetchedDateWiseData, this.fetchedDayWiseDate)
    
    // Data is already converted to UTC in saveDateWiseTime(), so use it directly
    formObject.userAvailabilityDateTime = fp.userAvailabilityDateTime;
    formObject.userAvailabilityDayTime = fp.userAvailabilityDayTime;
    
    // Mark that data has been converted to UTC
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

    console.log('🔍 preparePayload - Final payload being emitted:', formObject);
    this.payload.emit(formObject);
  }

  finalPayload(newDateData: any, newDayData: any, initialDateData: any, initialDayData: any) {

    let initialData: any = { userAvailabilityDateTime: initialDateData || [], userAvailabilityDayTime: [] }
    let finlaData: any = { userAvailabilityDateTime: newDateData || [], userAvailabilityDayTime: [] }

    // Add null check for initialData.userAvailabilityDateTime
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

    // Add null check for initialDayData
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

    // Add null check for finlaData.userAvailabilityDateTime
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

    // Add null check for newDayData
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



    // Add null check for initialData.userAvailabilityDateTime before second map
    if (initialData.userAvailabilityDateTime && Array.isArray(initialData.userAvailabilityDateTime)) {
      initialData.userAvailabilityDateTime = initialData.userAvailabilityDateTime.map((e: any) => {
        let fo = { ...e }
        fo.date = this.convertToDateISOString(e?.date)
        return fo
      })
    }

    // Add null check for finlaData.userAvailabilityDateTime before second map
    if (finlaData.userAvailabilityDateTime && Array.isArray(finlaData.userAvailabilityDateTime)) {
      finlaData.userAvailabilityDateTime = finlaData.userAvailabilityDateTime.map((e: any) => {
        let fo = { ...e }
        fo.date = this.convertToDateISOString(e?.date)
        return fo
      })
    }

    // Add null check for forEach
    if (initialData.userAvailabilityDateTime && Array.isArray(initialData.userAvailabilityDateTime)) {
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
    } // Close the null check for forEach

    // Check if data is already converted to UTC in saveDateWiseTime()
    const isDataConvertedToUtc = finlaData.userAvailabilityDateTime?.some((item: any) => 
      item.availabilityTimeDTO?.some((slot: any) => slot.isConvertedToUtc)
    );

    let finalUtc, initialUtc;
    
    if (isDataConvertedToUtc) {
      // Data is already converted to UTC, clean up structure and merge
      
      // Clean up the data structure to only include startTime, endTime, and required fields
      const cleanedFinlaData = this.cleanConvertedDataStructure(finlaData);
      finalUtc = this.availabilitySrvc.mergeSameDateDataSet(cleanedFinlaData);
      initialUtc = this.availabilitySrvc.mergeSameDateDataSet(this.convertToApiTimezone(initialData));
    } else {
      // Use our own API timezone-based conversion for regular data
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

  /**
   * Clean up converted data structure to only include required fields
   * @param data - Data with utcStartTime, utcEndTime, etc.
   * @returns Cleaned data with only startTime, endTime, and required fields
   */
  cleanConvertedDataStructure(data: any) {
    let result: any = {
      userAvailabilityDateTime: [],
      userAvailabilityDayTime: []
    }

    // Clean date-specific availability
    if (data.userAvailabilityDateTime) {
      data.userAvailabilityDateTime.forEach((e: any) => {
        let fo: any = {}
        fo.date = JSON.parse(JSON.stringify(e?.date))
        fo.availabilityTimeDTO = []
        
        e.availabilityTimeDTO.forEach((te: any) => {
          if (te?.startTime !== te?.endTime) {
            // Use UTC times and create clean structure
            const cleanTimeSlot: any = {
              startTime: te?.utcStartTime || te?.startTime,  // Use UTC time as startTime
              endTime: te?.utcEndTime || te?.endTime,        // Use UTC time as endTime
              isInterviewScheduled: te?.isInterviewScheduled,
              interviewScheduleID: te?.interviewScheduleID,
              interviewScheduleTitle: te?.interviewScheduleTitle
            }
            
            // Only add if we have valid times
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

    // Clean weekly availability
    if (data.userAvailabilityDayTime) {
      data.userAvailabilityDayTime.forEach((e: any) => {
        let fo: any = {}
        fo.day = JSON.parse(JSON.stringify(e.day))
        fo.availabilityTimeDTO = []
        
        e.availabilityTimeDTO.forEach((te: any) => {
          if (te?.startTime !== te?.endTime) {
            // Use UTC times and create clean structure
            const cleanTimeSlot: any = {
              startTime: te?.utcStartTime || te?.startTime,  // Use UTC time as startTime
              endTime: te?.utcEndTime || te?.endTime,        // Use UTC time as endTime
              isInterviewScheduled: te?.isInterviewScheduled,
              interviewScheduleID: te?.interviewScheduleID,
              interviewScheduleTitle: te?.interviewScheduleTitle
            }
            
            // Only add if we have valid times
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

  /**
   * Convert availability data to API timezone instead of browser timezone
   * @param data - Availability data
   * @returns Converted data using API timezone
   */
  convertToApiTimezone(data: any) {
    let result: any = {
      userAvailabilityDateTime: [],
      userAvailabilityDayTime: []
    }

    // Convert date-specific availability
    if (data.userAvailabilityDateTime) {
      data.userAvailabilityDateTime.forEach((e: any) => {
        let fo: any = {}
        fo.date = JSON.parse(JSON.stringify(e?.date))
        fo.availabilityTimeDTO = []
        
        e.availabilityTimeDTO.forEach((te: any) => {
          if (te?.startTime !== te?.endTime) {
            // Use UTC times if available, otherwise convert from local time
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

    // Convert weekly availability
    if (data.userAvailabilityDayTime) {
      data.userAvailabilityDayTime.forEach((e: any) => {
        let fo: any = {}
        fo.day = JSON.parse(JSON.stringify(e.day))
        fo.availabilityTimeDTO = []
        
        e.availabilityTimeDTO.forEach((te: any) => {
          if (te?.startTime !== te?.endTime) {
            // Use UTC times if available, otherwise convert from local time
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

  /**
   * Configure Moment.js to use API timezone instead of browser timezone
   */
  configureMomentTimezone(): void {
    try {
      // Set Moment.js to use API timezone if available, otherwise use UTC
      const apiTimezone = this.apiTimezoneData?.timeZoneName || 'UTC';
      const ianaTimezone = this.getIANATimezone(apiTimezone);
      
      // Configure Moment.js to use the IANA timezone
      moment.tz.setDefault(ianaTimezone);
    } catch (error) {
      // Fallback to UTC if configuration fails
      moment.tz.setDefault('UTC');
    }
  }

  /**
   * Convert local time to UTC for API
   * @param time - Time string in user's local timezone (e.g., "18:00")
   * @returns Converted time in UTC (e.g., "12:30" for +05:30 offset)
   */
  convertTimeToApiTimezone(time: string): string {
    try {
      // Check if API timezone data is available
      if (!this.apiTimezoneData?.utcOffset) {
        console.warn('No API timezone offset available, returning original time');
        return time;
      }
      
      // Normalize time to 24-hour format first
      const normalizedTime = this.normalizeTimeTo24Hour(time)
      const [hours, minutes] = normalizedTime.split(':').map(Number)
      
      // Convert UTC offset string to minutes (e.g., "+05:30" -> 330 minutes)
      let offsetMinutes = 0;
      if (typeof this.apiTimezoneData.utcOffset === 'string') {
        const match = this.apiTimezoneData.utcOffset.match(/^([+-])(\d{1,2}):(\d{2})$/);
        if (match) {
          const [_, sign, hours, minutes] = match;
          offsetMinutes = parseInt(hours) * 60 + parseInt(minutes);
          if (sign === '-') offsetMinutes = -offsetMinutes;
        } else {
          // Handle other formats like "+530", "-330", etc.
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
      
      // Calculate UTC time by subtracting the offset
      // Formula: UTC = local time - utcOffset
      let utcHour = hours - Math.floor(offsetMinutes / 60);
      let utcMinute = minutes - (offsetMinutes % 60);
      
      // Handle negative minutes (borrow from hours)
      if (utcMinute < 0) {
        utcHour -= 1;
        utcMinute += 60;
      }
      
      // Handle negative hours (wrap around to previous day)
      if (utcHour < 0) {
        utcHour += 24;
      }
      
      // Handle hours >= 24 (wrap around to next day)
      if (utcHour >= 24) {
        utcHour -= 24;
      }
      
      const utcTimeString = `${utcHour.toString().padStart(2, '0')}:${utcMinute.toString().padStart(2, '0')}`;
      
      return utcTimeString;
      
    } catch (error) {
      console.error('Error converting time to UTC:', error);
      return time // Return original time if conversion fails
    }
  }

  convertToDateISOString(dateString: any): string {
    if (typeof dateString == 'object') {
      let dateObj = new Date(dateString);
      // Preserve the original date components to avoid timezone shifts
      let year = dateObj.getFullYear();
      let month = dateObj.getMonth();
      let date = dateObj.getDate();
      
      // Create a new date with the same date components but at midnight UTC
      let normalizedDate = new Date(Date.UTC(year, month, date, 0, 0, 0, 0));
      let midnightUTCString = normalizedDate.toISOString();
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
    // Use API timezone offset instead of browser timezone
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

  // View all slots for a specific date
  viewAllSlots(date: string, totalEvents: number) {
    // You can implement a modal or expand the day view here

    
    // Option 1: Show a modal with all slots
    // this.showAllSlotsModal(date);
    
    // Option 2: Expand the day view
    // this.expandDayView(date);
    
    // Option 3: Navigate to day view
    // this.calendarComponent.getApi().changeView('timeGridDay', date);
  }

  // Track expanded dates for showing all slots
  expandedDates: Set<string> = new Set()

  // Check if a date is expanded to show all slots
  isExpanded(date: string): boolean {
    return this.expandedDates.has(date);
  }

  // Expand slots for a specific date
  expandSlots(date: string, totalEvents: number) {
    this.expandedDates.add(date);
    this.changeDetector.detectChanges();
  }

  // Minimize slots for a specific date
  minimizeSlots(date: string) {
    this.expandedDates.delete(date);
    this.changeDetector.detectChanges();
  }

  // Get all time slots for a specific date
  getSlotsForDate(date: string): any[] {
    // Find the event for the given date and return its stored slots
    const allEvents = this.calendarComponent?.getApi()?.getEvents() || [];
    
    // Find the event for the specific date
    const dateEvent = allEvents.find((event: any) => {
      const eventDate = new Date(event.start).toISOString().split('T')[0];
      return eventDate === date;
    });
    
    // Return the stored slots from extendedProps
    if (dateEvent && dateEvent.extendedProps?.['allSlots']) {
      return dateEvent.extendedProps['allSlots'].map((slot: any) => ({
        startTime: slot.startTime,
        endTime: slot.endTime,
        isInterviewScheduled: slot.isInterviewScheduled || false
      }));
    }
    
    return [];
  }

  // Check if a date has multiple slots (more than 2)
  hasMultipleSlots(date: string): boolean {
    // Since we now create individual events for each slot, 
    // we need to count how many events exist for this date
    const allEvents = this.calendarComponent?.getApi()?.getEvents() || [];
    const eventsForDate = allEvents.filter((event: any) => {
      const eventDate = new Date(event.start).toISOString().split('T')[0];
      return eventDate === date && event.title?.includes('Avail:');
    });
    
    return eventsForDate.length > 2;
  }

  // Get visible slots for a date (first 2 if collapsed, all if expanded)
  getVisibleSlotsForDate(date: string): any[] {
    // Since we now create individual events for each slot,
    // we need to get the events for this date and extract their time information
    const allEvents = this.calendarComponent?.getApi()?.getEvents() || [];
    const eventsForDate = allEvents.filter((event: any) => {
      const eventDate = new Date(event.start).toISOString().split('T')[0];
      return eventDate === date && event.title?.includes('Avail:');
    });
    
    // Extract time information from event titles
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

  // Toggle view more/less for a date
  toggleViewMore(date: string): void {
    if (this.isExpanded(date)) {
      this.minimizeSlots(date);
    } else {
      this.expandSlots(date, this.getSlotsForDate(date).length);
    }
  }

  // Get formatted date string for template
  getFormattedDateString(event: any): string {
    if (event?.start) {
      return new Date(event.start).toISOString().split('T')[0];
    }
    return '';
  }

  // Month Navigation Methods
  getCurrentDateDisplay(): string {
    if (this.calendarComponent) {
      const api = this.calendarComponent.getApi();
      const currentDate = api.getDate();
      const day = currentDate.getDate();
      // Use API timezone for month display instead of browser timezone
      const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
      const apiDate = new Date(currentDate.getTime() + (offsetMinutes * 60000));
      const month = apiDate.toLocaleDateString('en-US', { month: 'long' });
      const year = currentDate.getFullYear();
      
      // Check if it's today
      const today = new Date();
      // Use API timezone for today comparison instead of browser timezone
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
    
    // Fallback to today's date
    const today = new Date();
    const day = today.getDate();
    // Use API timezone for month display instead of browser timezone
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
      
      // Navigate by week if in week view, by month if in month view
      if (this.currentView === 'week') {
        newDate.setDate(newDate.getDate() - 7); // Go back 7 days
      } else {
        newDate.setMonth(newDate.getMonth() - 1); // Go back 1 month
      }
      
      // Navigate to the new date
      api.gotoDate(newDate);
      
      // Force refresh the calendar view
      api.refetchEvents();
      
      // Manually trigger datesSet event to update display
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
      
      // Update week headers if in week view
      if (this.currentView === 'week') {
        setTimeout(() => {
          this.updateWeekViewHeaders();
        }, 100);
      }
      
      // Force change detection to update display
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
      
      // Navigate by week if in week view, by month if in month view
      if (this.currentView === 'week') {
        newDate.setDate(newDate.getDate() + 7); // Go forward 7 days
      } else {
        newDate.setMonth(newDate.getMonth() + 1); // Go forward 1 month
      }
      
      // Navigate to the new date
      api.gotoDate(newDate);
      
      // Force refresh the calendar view
      api.refetchEvents();
      
      // Manually trigger datesSet event to update display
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
      
      // Update week headers if in week view
      if (this.currentView === 'week') {
        setTimeout(() => {
          this.updateWeekViewHeaders();
        }, 100);
      }
      
      // Force change detection to update display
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
    
    // Allow navigation to previous weeks/months - much more flexible
    // Only disable if we're trying to go beyond a reasonable past limit (e.g., 5 years ago)
    const fiveYearsAgo = new Date(today.getFullYear() - 5, today.getMonth(), 0);
    return currentDate <= fiveYearsAgo;
  }

  isNextMonthDisabled(): boolean {
    if (!this.calendarComponent) return true;
    
    const api = this.calendarComponent.getApi();
    const currentDate = api.getDate();
    const today = new Date();
    
    // Allow navigation to any future month - much more flexible
    // Only disable if we're trying to go beyond a reasonable future limit (e.g., 5 years)
    const fiveYearsLater = new Date(today.getFullYear() + 5, today.getMonth(), 0);
    return currentDate >= fiveYearsLater;
  }

  // Generate calendar days for the blue calendar
  getBlueCalendarDays(): any[] {
    const days: any[] = [];
    const today = new Date();
    
    if (this.calendarComponent) {
      const api = this.calendarComponent.getApi();
      const currentDate = api.getDate();
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth();
      
      // Get first day of the month
      const firstDay = new Date(year, month, 1);
      // Get last day of the month
      const lastDay = new Date(year, month + 1, 0);
      
      // Get the day of week for first day (0 = Sunday, 1 = Monday, etc.)
      const firstDayOfWeek = firstDay.getDay();
      
      // Add days from previous month to fill the first week
      for (let i = firstDayOfWeek - 1; i >= 0; i--) {
        const prevDate = new Date(year, month, -i);
        days.push({
          date: prevDate.getDate(),
          isOtherMonth: true,
          isToday: false,
          hasEvents: false
        });
      }
      
      // Add all days of current month
      for (let day = 1; day <= lastDay.getDate(); day++) {
        const currentDay = new Date(year, month, day);
        // Use API timezone for today comparison instead of browser timezone
        const todayOffsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
        const apiCurrentDay = new Date(currentDay.getTime() + (todayOffsetMinutes * 60000));
        const apiToday = new Date(today.getTime() + (todayOffsetMinutes * 60000));
        const isToday = apiCurrentDay.toDateString() === apiToday.toDateString();
        
        // Check if this day has events
        const hasEvents = this.checkDayHasEvents(currentDay);
        
        days.push({
          date: day,
          isOtherMonth: false,
          isToday: isToday,
          hasEvents: hasEvents
        });
      }
      
      // Add days from next month to complete the grid (6 rows = 42 cells)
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

  // Check if a specific day has events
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

  // Individual Left Calendar Properties
  leftCalendarCurrentDate: Date = new Date();
  leftCalendarSelectedDate: Date | null = null;

  // Left Calendar Navigation Methods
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

  // Get month display for left calendar
  getLeftCalendarMonthDisplay(): string {
    // Use API timezone for month display instead of browser timezone
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const apiDate = new Date(this.leftCalendarCurrentDate.getTime() + (offsetMinutes * 60000));
    const month = apiDate.toLocaleDateString('en-US', { month: 'long' });
    const year = this.leftCalendarCurrentDate.getFullYear();
    const display = `${month} ${year}`;
    return display;
  }

  // Generate calendar days for the individual left calendar
  getLeftCalendarDays(): any[] {
    const days: any[] = [];
    const today = new Date();
    
    const year = this.leftCalendarCurrentDate.getFullYear();
    const month = this.leftCalendarCurrentDate.getMonth();
    
    // Get first day of the month
    const firstDay = new Date(year, month, 1);
    // Get last day of the month
    const lastDay = new Date(year, month + 1, 0);
    
    // Get the day of week for first day (0 = Sunday, 1 = Monday, etc.)
    const firstDayOfWeek = firstDay.getDay();
    
    // Add days from previous month to fill the first week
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
    
    // Add all days of current month
    for (let day = 1; day <= lastDay.getDate(); day++) {
      const currentDay = new Date(year, month, day);
      // Use API timezone for today comparison instead of browser timezone
      const todayOffsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
      const apiCurrentDay = new Date(currentDay.getTime() + (todayOffsetMinutes * 60000));
      const apiToday = new Date(today.getTime() + (todayOffsetMinutes * 60000));
      const apiSelectedDate = this.leftCalendarSelectedDate ? new Date(this.leftCalendarSelectedDate.getTime() + (todayOffsetMinutes * 60000)) : null;
      const isToday = apiCurrentDay.toDateString() === apiToday.toDateString();
      const isSelected = this.leftCalendarSelectedDate && 
                        apiCurrentDay.toDateString() === apiSelectedDate?.toDateString();
      
      // Check if this day has availability (from the main calendar)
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
    
    // Add days from next month to complete the grid (6 rows = 42 cells)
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

  // Select date in left calendar
  selectLeftCalendarDate(day: any): void {

    if (day.isOtherMonth) {
      // If clicking on other month, navigate to that month
      this.leftCalendarCurrentDate = new Date(day.fullDate);
    } else {
      // Select the date
      this.leftCalendarSelectedDate = day.fullDate;
    }
    this.changeDetector.detectChanges();
  }

  // Initialize left calendar
  private initializeLeftCalendar(): void {
    this.leftCalendarCurrentDate = new Date();
    this.leftCalendarSelectedDate = null;
  }

  // View toggle functionality
  currentView: 'week' | 'month' = 'month';

  switchToWeekView(): void {
    this.currentView = 'week';
    if (this.calendarComponent) {
      this.calendarComponent.getApi().changeView('timeGridWeek');
      // Update day headers after view change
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

  // Cache for existing availability to improve performance
  private _cachedAvailabilityList: any[] = [];
  private _lastCacheUpdate: number = 0;
  private readonly CACHE_DURATION = 1000; // 1 second cache
  
  // Public property for template binding
  public existingAvailabilityList: any[] = [];

  // Get existing availability for display
  getExistingAvailability(): any[] {
    const now = Date.now();
    
    // Return cached data if it's still valid
    if (this._cachedAvailabilityList.length > 0 && (now - this._lastCacheUpdate) < this.CACHE_DURATION) {
      return this._cachedAvailabilityList;
    }
    
    const availabilityList: any[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset time to start of day for comparison
    
    // Use the same data sources as convertAvailabilityToEvents for consistency
    // Process weekly availability (recurring) - use userAvailabilityDayTime
    if (this.userAvailabilityDayTime && this.userAvailabilityDayTime.length > 0) {
      this.userAvailabilityDayTime.forEach((dayAvailability: any) => {
        const day = dayAvailability.day;
        if (dayAvailability.availabilityTimeDTO && dayAvailability.availabilityTimeDTO.length > 0) {
          dayAvailability.availabilityTimeDTO.forEach((timeSlot: any, index: number) => {
            if (timeSlot && timeSlot.startTime && timeSlot.endTime) {
              try {
                // API times are already in user's timezone, just normalize to 24-hour format (same as calendar)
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
                // Continue to next slot
              }
            }
          });
        }
      });
    }
    
    // Process date-specific availability (only current and future dates) - use userAvailabilityDateTime
    if (this.userAvailabilityDateTime && this.userAvailabilityDateTime.length > 0) {
      this.userAvailabilityDateTime.forEach((dateAvailability: any, index: number) => {
        if (dateAvailability && dateAvailability.availabilityTimeDTO && dateAvailability.availabilityTimeDTO.length > 0) {
          const date = new Date(dateAvailability.date);
          const dateOnly = new Date(date);
          dateOnly.setHours(0, 0, 0, 0); // Reset time to start of day for comparison
          
          // Only include current and future dates
          if (dateOnly >= today) {
            dateAvailability.availabilityTimeDTO.forEach((timeSlot: any, timeIndex: number) => {
              if (timeSlot && timeSlot.startTime && timeSlot.endTime) {
                try {
                  // Format the date for display
                  const formattedDate = date.toLocaleDateString('en-US', { 
                    month: 'long', 
                    day: 'numeric', 
                    year: 'numeric' 
                  });
                  
                  // API times are already in user's timezone, just normalize to 24-hour format (same as calendar)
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
                  // Continue to next slot
                }
              }
            });
          }
        }
      });
    }
    
    // Update cache and public property
    this._cachedAvailabilityList = availabilityList;
    this._lastCacheUpdate = Date.now();
    this.existingAvailabilityList = availabilityList;
    
    return availabilityList;
  }

  // Delete availability
  deleteAvailability(availability: any): void {
    try {
      // 1. Prevent deletion if interviews exist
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

    let formObject: any = {
      userAvailabilityDateTime: [],
      userAvailabilityDayTime: [],
      createdDate: new Date(),
      userId: loginData?.userID,
      createdBy: loginData?.email,
      dataChangedToUtc: true
    };
  
      // 2. Weekly slot deletion
      if (availability.type === 'weekly') {
        const dayData = this.weeklyHoursFormGroup.value[availability.day];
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
            this.getFromarrayControls(availability.day).removeAt(index);
          }
        }
  
        // Build payload for this one weekday with UTC converted times
        const availableDayTimes = this.getFromarrayControls(availability.day).value || [];
        const utcAvailableDayTimes = availableDayTimes.map((slot: any) => ({
          ...slot,
          startTime: this.convertTimeToApiTimezone(slot.startTime),
          endTime: this.convertTimeToApiTimezone(slot.endTime)
        }));
        
        formObject.userAvailabilityDayTime.push({
          day: availability.day,
          availabilityTimeDTO: utcAvailableDayTimes
        });
      }
  
      // 3. Date-specific slot deletion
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
  
            // If no slots remain for this date, remove the date entry
            if (this.dateWiseTime[dateIndex].data.length === 0) {
              this.dateWiseTime.splice(dateIndex, 1);
            }
          }
  
          // Build payload for this one date with UTC converted times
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
              availabilityTimeDTO: utcAvailabilityTimeDTO
            });
          } else {
            // If all slots deleted, send empty list for that date
            formObject.userAvailabilityDateTime.push({
              date: availability.date,
              availabilityTimeDTO: []
            });
          }
        }
      }
  
      // 4. Update UI
      this.refreshExistingAvailability();
      this.changeDetector.detectChanges();
  
      // 5. Emit updated single-date/day payload
      this.payload.emit(formObject);
  
    } catch (error) {
      console.error("Delete failed:", error);
    }
  }
  
  // Refresh existing availability list
  refreshExistingAvailability(): void {
    // Clear the cache to force a fresh calculation
    this._cachedAvailabilityList = [];
    this._lastCacheUpdate = 0;
    
    // Update the public property with fresh data
    this.existingAvailabilityList = this.getExistingAvailability();
    
    // Force a complete refresh of the availability list
    this.changeDetector.detectChanges();
    
    // Also trigger a re-evaluation of the calendar events
    if (this.calendarComponent) {
      setTimeout(() => {
        this.calendarComponent.getApi().refetchEvents();
      }, 100);
    }
  }

  /**
   * Refresh all data with proper timezone conversion
   */
  refreshAllDataWithTimezone(): void {
    
    // Ensure data structures are synchronized
    this.syncDataStructures();
    
    // Refresh calendar events
    if (this.calendarComponent) {
      this.calendarOptions.update((options) => ({
        ...options,
        events: this.convertAvailabilityToEvents(),
        dayCellDidMount: this.dayCellDidMount.bind(this)
      }));
      
      this.calendarComponent.getApi().refetchEvents();
    }
    
    // Refresh existing availability list
    this.refreshExistingAvailability();
    
    // Force change detection
    this.changeDetector.detectChanges();
    

  }

  /**
   

  /**
   * Debug method to log all availability data
   */
  debugAvailabilityData(): void {
  }

  // Removed saveAvailabilityData method - now handled by parent component for proper UTC conversion

  /**
   * Convert initialData with timezone conversion
   */
  convertInitialDataWithTimezone(): void {
    if (this.initialData && this.apiTimezoneData?.utcOffset) {

      
      this.initialData = this.initialData.map((item: any) => {
        if (item.availabilityTimeDTO && item.availabilityTimeDTO.length > 0) {
          const convertedTimeSlots = item.availabilityTimeDTO.map((timeSlot: any) => {
            if (timeSlot.startTime && timeSlot.endTime) {
              // Use times as-is since they're already converted to timezone in the service
              return {
                ...timeSlot,
                startTime: timeSlot.startTime, // Already in 24-hour format and timezone-adjusted
                endTime: timeSlot.endTime,     // Already in 24-hour format and timezone-adjusted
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

  /**
   * Convert date-specific availability data to UTC for API
   * @param availabilityData - Array of date-specific availability
   * @returns Array with all times converted to UTC
   */
  convertAvailabilityToUTC(availabilityData: any[]): any[] {
    if (!availabilityData || !Array.isArray(availabilityData)) {
      return [];
    }

    
    return availabilityData.map((item: any) => {
      if (item.availabilityTimeDTO && item.availabilityTimeDTO.length > 0) {
        const utcTimeSlots = item.availabilityTimeDTO.map((timeSlot: any) => {
          if (timeSlot.startTime && timeSlot.endTime) {
            // Convert local times to UTC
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

  /**
   * Convert weekly availability data to UTC for API
   * @param availabilityData - Array of weekly availability
   * @returns Array with all times converted to UTC
   */
  convertWeeklyAvailabilityToUTC(availabilityData: any[]): any[] {
    if (!availabilityData || !Array.isArray(availabilityData)) {
      return [];
    }

    
    return availabilityData.map((item: any) => {
      if (item.availabilityTimeDTO && item.availabilityTimeDTO.length > 0) {
        const utcTimeSlots = item.availabilityTimeDTO.map((timeSlot: any) => {
          if (timeSlot.startTime && timeSlot.endTime) {
            // Convert local times to UTC (using a reference date)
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

  /**
   * Format date using API timezone instead of browser timezone
   * @param date - Date object
   * @returns Date string in YYYY-MM-DD format using API timezone
   */
  formatDateForAPITimezone(date: Date): string {
    // Use API timezone offset instead of browser timezone
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    
    // Create a new date adjusted by API timezone offset
    const apiDate = new Date(date.getTime() + (offsetMinutes * 60000));
    
    // Format as YYYY-MM-DD using API timezone
    const year = apiDate.getFullYear();
    const month = String(apiDate.getMonth() + 1).padStart(2, '0');
    const day = String(apiDate.getDate()).padStart(2, '0');
    
    return `${year}-${month}-${day}`;
  }

  /**
   * Synchronize data structures to ensure consistency between
   * userAvailabilityDateTime/userAvailabilityDayTime and dateWiseTime/weeklyHoursFormGroup
   */
  syncDataStructures(): void {

    
    // Sync date-specific data: userAvailabilityDateTime <-> dateWiseTime
    if (this.userAvailabilityDateTime && this.userAvailabilityDateTime.length > 0) {
      this.dateWiseTime = this.userAvailabilityDateTime.map((dateData: any) => ({
        date: dateData.date,
        data: dateData.availabilityTimeDTO || []
      }));
    }
    
    // Sync weekly data: userAvailabilityDayTime <-> weeklyHoursFormGroup
    if (this.userAvailabilityDayTime && this.userAvailabilityDayTime.length > 0) {
      // Clear existing weekly form data
      Object.keys(this.weeklyHoursFormGroup.value).forEach((day: string) => {
        const dayControls = this.getFromarrayControls(day);
        while (dayControls.length > 0) {
          dayControls.removeAt(0);
        }
      });
      
      // Add data from userAvailabilityDayTime
      this.userAvailabilityDayTime.forEach((dayData: any) => {
        if (dayData.day && dayData.availabilityTimeDTO && dayData.availabilityTimeDTO.length > 0) {
          dayData.availabilityTimeDTO.forEach((timeSlot: any) => {
            this.addData({ name: dayData.day }, timeSlot);
          });
        }
      });
    }
    
  }

  // Refresh calendar events after data changes
  refreshCalendarEvents(): void {
    if (this.calendarComponent) {
      try {
        // Update calendar events
        this.calendarOptions.update((options) => ({
          ...options,
          events: this.convertAvailabilityToEvents("fetchWeekend"),
          dayCellDidMount: this.dayCellDidMount.bind(this)
        }));
        
        // Force calendar to re-render
        this.calendarComponent.getApi().refetchEvents();
        
        // Force calendar to re-render the view
        setTimeout(() => {
          this.calendarComponent.getApi().render();
        }, 100);
        
        // Force change detection
        this.changeDetector.detectChanges();
      } catch (error) {
        console.error('Error refreshing calendar events:', error);
      }
    }
  }

  // Clean up empty date entries
  cleanupEmptyDateEntries(): void {
    if (this.dateWiseTime && this.dateWiseTime.length > 0) {
      // Remove entries with no data
      for (let i = this.dateWiseTime.length - 1; i >= 0; i--) {
        if (!this.dateWiseTime[i].data || this.dateWiseTime[i].data.length === 0) {
          this.dateWiseTime.splice(i, 1);
        }
      }
    }
  }







  // Check if availability has scheduled interviews
  hasScheduledInterviews(availability: any): boolean {
    try {
      if (availability.type === 'weekly') {
        // Check weekly availability for scheduled interviews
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
        // Check date-specific availability for scheduled interviews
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

  // Add new availability to the list
  addNewAvailability(availability: any): void {
    // This method can be called when new availability is added
    // Clear cache and refresh
    this.refreshExistingAvailability();
  }

  // Force refresh of availability list (for debugging)
  forceRefreshAvailabilityList(): void {
    this._cachedAvailabilityList = [];
    this._lastCacheUpdate = 0;
    this.existingAvailabilityList = this.getExistingAvailability();
    this.changeDetector.detectChanges();
  }

  // Verify data integrity after deletion
  verifyDataIntegrity(): void {
    // Log current state for verification
    const currentAvailability = this.getExistingAvailability();
    
    // Check if the data structures are consistent
    const weeklyData = this.weeklyHoursFormGroup.value;
    const dateData = this.dateWiseTime;
    
    // Force UI update
    this.changeDetector.markForCheck();
    this.changeDetector.detectChanges();
  }

  // Track availability by ID for better performance
  trackAvailabilityById(index: number, availability: any): string {
    return availability.id;
  }

  // Open Add Availability
  openAddAvailability(): void {
    // If we have selected time slot info from calendar click, pre-populate the form
    if (this.selectedTimeSlotInfo) {
      this.prePopulateAvailabilityForm(this.selectedTimeSlotInfo);
    }
    
    // Open the weekly hours dialog
    this.showWeeklyHoursDialog = true;
  }

  // Open Add Availability with Wednesday pre-selected
  openAddAvailabilityWithWednesday(): void {
    // Open the weekly hours dialog
    this.showWeeklyHoursDialog = true;
    
    // Pre-select Wednesday (index 3) in the repeat options
    setTimeout(() => {
      this.selectedAvailabilityType = 'repeat';
      this.repeatUnit = 'week';
      this.selectedWeekDays = [3]; // Wednesday is index 3 (0-based)
    }, 100);
  }

  // Pre-populate the availability form with selected time slot
  prePopulateAvailabilityForm(timeSlotInfo: { start: Date; end: Date; allDay: boolean }): void {
    // Convert the selected time to the format expected by the form
    const startTime = this.formatTimeForDisplay(timeSlotInfo.start.toTimeString().slice(0, 5));
    const endTime = this.formatTimeForDisplay(timeSlotInfo.end.toTimeString().slice(0, 5));
    
    // Set the selected time slots
    this.selectedTimeSlots = [`${startTime}-${endTime}`];
    
    // Set the selected date
    this.selectedDateCalendar = [timeSlotInfo.start];
    
    // Update the save button state
    this.updateSaveButtonState();
  }

  // Clear selected time slot info
  clearSelectedTimeSlotInfo(): void {
    this.selectedTimeSlotInfo = null;
  }

  // Show all slots for a specific date
  showAllSlots(date: string, event: any): void {
    event.stopPropagation(); // Prevent event bubbling
    
    // Find all slots for this date
    const dateAvailability = this.userAvailabilityDateTime?.find((item: any) => 
      item.date === date || new Date(item.date).toISOString().split('T')[0] === date
    );
    
    if (dateAvailability) {
      // Create a popup or modal to show all slots
      this.showAllSlotsDialog(dateAvailability);
    }
  }

  // Show dialog with all slots for a date
  showAllSlotsDialog(dateAvailability: any): void {
    this.selectedDateForAllSlots = dateAvailability;
    this.showAllSlotsDialogVisible = true;
  }

  // Close the weekly hours dialog and clear selections
  closeWeeklyHoursDialog(): void {
    this.showWeeklyHoursDialog = false;
    this.clearSelectedTimeSlotInfo();
    this.selectedTimeSlots = [];
    this.selectedDateCalendar = [];
    this.isSaveButtonEnabled = false;
  }

  // Weekly Hours Dialog Properties
  showWeeklyHoursDialog: boolean = false;
  isSaveButtonEnabled: boolean = false;
  selectedTimeSlots: string[] = [];
  timeSlotOptions: any[] = [];
  selectedTimeSlotInfo: { start: Date; end: Date; allDay: boolean } | null = null;
  selectedDateForAllSlots: any = null;
  showAllSlotsDialogVisible: boolean = false;



  // Missing methods for dialog functionality
  onDateCalendarChange(dates: any): void {
    this.selectedDateCalendar = dates || [];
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
    // Check if dates are selected
    const hasDates = this.selectedDateCalendar && this.selectedDateCalendar.length > 0;
    
    // Check if time slots are selected
    const hasTimeSlots = this.selectedTimeSlots && this.selectedTimeSlots.length > 0;
    
    // Check if repeat options are valid (when repeat is selected)
    let hasValidRepeatOptions = true;
    if (this.selectedAvailabilityType === 'repeat') {
      if (this.repeatUnit === 'week') {
        hasValidRepeatOptions = this.selectedWeekDays && this.selectedWeekDays.length > 0;
      }
      // For other units (day, month, year), just having an interval is enough
    }
    
    // Enable save button only when all required fields are filled
    this.isSaveButtonEnabled = hasDates && hasTimeSlots && hasValidRepeatOptions;
  }



  // Check if a specific day has availability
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

  // Get current timezone (prefer API data over browser timezone)
  getCurrentTimezone(): string {
    try {
      // If we have API timezone data, use it
      if (this.apiTimezoneData?.timeZoneName && this.apiTimezoneData?.utcOffset) {
        return `${this.apiTimezoneData.timeZoneName} (GMT${this.apiTimezoneData.utcOffset})`;
      }
      
      // Fallback to UTC if no API timezone data
      return 'UTC (GMT+00:00)';
    } catch (error) {
      return 'UTC (GMT+00:00)';
    }
  }

  // Handle calendar date selection (double-click)
  onCalendarDateSelect(event: any): void {
    // Check if the selected date is current or future date
    const selectedDate = new Date(event);
    const today = new Date();
    
    // Reset time to compare only dates
    today.setHours(0, 0, 0, 0);
    selectedDate.setHours(0, 0, 0, 0);
    
    // Only open dialog for current and future dates
    if (selectedDate >= today) {
      // Set the selected date in the calendar
      this.selectedDateCalendar = [selectedDate];
      
      // Open the weekly hours dialog
      this.showWeeklyHoursDialog = true;
      
      // Update save button state
      this.updateSaveButtonState();
    } else {
      // Optionally show a message that past dates are not allowed
    }
  }

  // Handle double-click on calendar dates
  onCalendarDoubleClick(event: any): void {
    // Get the clicked element
    const target = event.target as HTMLElement;
    
    // Check if the clicked element is a date cell
    if (target.classList.contains('p-datepicker-day') || 
        target.closest('.p-datepicker-day') ||
        target.classList.contains('p-datepicker-today') ||
        target.closest('.p-datepicker-day')) {
      
      // Get the date from the clicked element
      const dateElement = target.classList.contains('p-datepicker-day') ? target : target.closest('.p-datepicker-day');
      if (dateElement) {
        const dateText = dateElement.textContent?.trim();
        if (dateText && !isNaN(Number(dateText))) {
          const day = parseInt(dateText);
          
          // Get current month and year from the calendar
          const currentDate = new Date();
          const currentMonth = currentDate.getMonth();
          const currentYear = currentDate.getFullYear();
          
          // Create the selected date
          const selectedDate = new Date(currentYear, currentMonth, day);
          const today = new Date();
          
          // Reset time to compare only dates
          today.setHours(0, 0, 0, 0);
          selectedDate.setHours(0, 0, 0, 0);
          
          // Only open dialog for current and future dates
          if (selectedDate >= today) {
            // Set the selected date in the calendar
            this.selectedDateCalendar = [selectedDate];
            
            // Open the weekly hours dialog
            this.showWeeklyHoursDialog = true;
            
            // Update save button state
            this.updateSaveButtonState();
          } else {
            // Optionally show a message that past dates are not allowed
          }
        }
      }
    }
  }

  // Handle availability type change (One Time vs Repeat)
  onAvailabilityTypeChange(): void {
    // If switching to repeat, set default values
    if (this.selectedAvailabilityType === 'repeat') {
      this.repeatInterval = 1;
      this.repeatUnit = 'week';
      this.selectedWeekDays = [1]; // Monday selected by default
      
      // Set default end date to 1 year from now
      const defaultEndDate = new Date();
      defaultEndDate.setFullYear(defaultEndDate.getFullYear() + 1);
      this.endDate = defaultEndDate.toISOString().split('T')[0];
    }
    
    this.updateSaveButtonState();
    
    // Force change detection
    this.changeDetector.detectChanges();
  }

  // Handle repeat options change
  onRepeatOptionsChange(): void {
    this.updateSaveButtonState();
  }

  // Toggle week day selection
  toggleWeekDay(dayIndex: number): void {
    if (this.selectedWeekDays.includes(dayIndex)) {
      this.selectedWeekDays = this.selectedWeekDays.filter(d => d !== dayIndex);
    } else {
      this.selectedWeekDays.push(dayIndex);
    }
    
    // Sort the array to maintain order
    this.selectedWeekDays.sort();
    
    this.onRepeatOptionsChange();
  }

  // Remove end date
  removeEndDate(): void {
    this.endDate = '';
    this.onRepeatOptionsChange();
  }

  // Generate repeat summary text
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
      // Use API timezone for end date formatting instead of browser timezone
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

  // Availability type properties
  selectedAvailabilityType: 'oneTime' | 'repeat' = 'oneTime';
  repeatInterval: number = 1;
  repeatUnit: 'day' | 'week' | 'month' | 'year' = 'week';
  selectedWeekDays: number[] = [1]; // Monday selected by default
  endDate: string = '';
  weekDayLabels: string[] = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  
  // Options for custom dropdowns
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
  
  // End date picker properties
  showEndDatePickerDialog: boolean = false;
  tempEndDate: Date | null = null;
  minEndDate: Date = new Date();

  // End date picker methods
  openEndDatePicker(event?: MouseEvent): void {
    this.tempEndDate = this.endDate ? new Date(this.endDate) : null;
    this.showEndDatePickerDialog = true;
    this.changeDetector.detectChanges();
  }

  onEndDateSelected(event: any): void {
    // Handle the date selection without timezone conversion issues
    if (event && event instanceof Date) {
      // Create date in local timezone to avoid conversion issues
      const year = event.getFullYear();
      const month = event.getMonth();
      const day = event.getDate();
      this.tempEndDate = new Date(year, month, day);
    } else if (event && typeof event === 'string') {
      // If it's a string, parse it correctly
      const dateParts = event.split('-');
      if (dateParts.length === 3) {
        const year = parseInt(dateParts[0]);
        const month = parseInt(dateParts[1]) - 1; // Month is 0-indexed
        const day = parseInt(dateParts[2]);
        this.tempEndDate = new Date(year, month, day);
      } else {
        this.tempEndDate = new Date(event);
      }
    } else {
      this.tempEndDate = new Date(event);
    }
    
    // Directly confirm the date selection without showing confirmation dialog
    this.confirmEndDate();
  }

  confirmEndDate(): void {
    if (this.tempEndDate) {
      // Format the date as YYYY-MM-DD without timezone conversion
      const year = this.tempEndDate.getFullYear();
      const month = String(this.tempEndDate.getMonth() + 1).padStart(2, '0');
      const day = String(this.tempEndDate.getDate()).padStart(2, '0');
      this.endDate = `${year}-${month}-${day}`;
      this.onRepeatOptionsChange();
    }
    this.showEndDatePickerDialog = false;
  }

  onEndDatePickerHide(): void {
    // Handle when dialog is closed by clicking outside or pressing escape
    this.showEndDatePickerDialog = false;
  }

  getFormattedEndDate(): string {
    if (!this.endDate) return '';
    
    // Use API timezone for end date formatting instead of browser timezone
    const offsetMinutes = this.offsetToMin(this.apiTimezoneData?.utcOffset || 0);
    const endDateObj = new Date(this.endDate);
    const apiDate = new Date(endDateObj.getTime() + (offsetMinutes * 60000));
    return apiDate.toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric', 
      year: 'numeric' 
    });
  }

  // Set availability type explicitly
  setAvailabilityType(type: 'oneTime' | 'repeat'): void {
    this.selectedAvailabilityType = type;
    this.onAvailabilityTypeChange();
  }

  // Helper methods for custom dropdowns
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

  // Get repeat summary without "until" text to avoid duplication
  getRepeatSummaryWithoutUntil(): string {
    const summary = this.getRepeatSummary();
    // Remove "until" and any date that follows it from the summary
    const withoutUntil = summary.replace(/\s+until\s+[^,]+$/, '');
    // Add "until" back without the date
    return withoutUntil + ' until';
  }

  // Timezone conversion methods
  /**
   * Convert local time to UTC using API timezone offset
   * @param localTime - Time string in local timezone (e.g., "10:00")
   * @param utcOffset - UTC offset string (e.g., "+05:30")
   * @returns UTC time string (e.g., "04:30" for +05:30 offset)
   */
  convertLocalTimeToUTC(localTime: string, date: Date): string {
    try {
      // Check if localTime is null, undefined, or empty
      if (!localTime || typeof localTime !== 'string') {
        console.warn('Invalid local time provided:', localTime);
        return '00:00';
      }
      
      // Check if API timezone data is available
      if (!this.apiTimezoneData?.utcOffset) {
        console.warn('❌ No API timezone offset available, returning original time');
        console.warn('❌ apiTimezoneData:', this.apiTimezoneData);
        return localTime;
      }
      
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
          console.warn('Unable to parse 12-hour time format:', localTime);
          return localTime;
        }
      } else {
        // Handle 24-hour format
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

      // Convert UTC offset string to minutes (e.g., "+05:30" -> 330 minutes)
      let offsetMinutes = 0;
      if (typeof this.apiTimezoneData.utcOffset === 'string') {
        const match = this.apiTimezoneData.utcOffset.match(/^([+-])(\d{1,2}):(\d{2})$/);
        if (match) {
          const [_, sign, hours, minutes] = match;
          offsetMinutes = parseInt(hours) * 60 + parseInt(minutes);
          if (sign === '-') offsetMinutes = -offsetMinutes;
        } else {
          // Handle other formats like "+530", "-330", etc.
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
      
      
      
      // Calculate UTC time by subtracting the offset
      // Formula: UTC = local time - utcOffset
      let utcHour = hourNum - Math.floor(offsetMinutes / 60);
      let utcMinute = minuteNum - (offsetMinutes % 60);
      
      // Handle negative minutes (borrow from hours)
      if (utcMinute < 0) {
        utcHour -= 1;
        utcMinute += 60;
      }
      
      // Handle negative hours (wrap around to previous day)
      if (utcHour < 0) {
        utcHour += 24;
      }
      
      // Handle hours >= 24 (wrap around to next day)
      if (utcHour >= 24) {
        utcHour -= 24;
      }
      
      const utcTimeString = `${utcHour.toString().padStart(2, '0')}:${utcMinute.toString().padStart(2, '0')}`;
      
      return utcTimeString;
      
    } catch (error) {
      console.error('Error converting local time to UTC:', error);
      return localTime || '00:00'; // Fallback to original time or default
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
      return time;
    }
  }

  /**
   * Normalize time to 24-hour format (handles both 12hr and 24hr inputs)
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
      
      return '00:00'; // Default fallback
    } catch (error) {
      return '00:00';
    }
  }

  /**
   * Get user's timezone (prefer API data over browser timezone)
   * @returns User's timezone string
   */
  getUserTimezone(): string {
    // If we have API timezone data, use it
    if (this.apiTimezoneData.timeZoneName) {
      return this.apiTimezoneData.timeZoneName;
    }
    
    // Fallback to UTC if no API timezone data
    return 'UTC';
  }

  /**
   * Convert UTC time to user's timezone using the API timezone offset
   * @param utcTime - UTC time in any format (12hr or 24hr)
   * @param userUtcOffset - User's UTC offset from API (e.g., "+05:30", "-05:30")
   * @returns Local time in user's timezone in 24hr format
   */
  convertUTCToUserTimezone(utcTime: string, userUtcOffset: string | number): string {
    try {
      // Check if utcTime is null, undefined, or empty
      if (!utcTime || typeof utcTime !== 'string') {
        console.warn('Invalid UTC time provided:', utcTime);
        return '00:00';
      }
      
      // Check if userUtcOffset is valid
      if (!userUtcOffset && userUtcOffset !== 0) {
        console.warn('Invalid UTC offset provided:', userUtcOffset);
        return utcTime; // Return original time if no offset
      }
      
      // Convert UTC offset string to minutes (e.g., "+05:30" -> 330 minutes)
      let offsetMinutes = 0;
      if (typeof userUtcOffset === 'string') {
        const match = userUtcOffset.match(/^([+-])(\d{1,2}):(\d{2})$/);
        if (match) {
          const [_, sign, hours, minutes] = match;
          offsetMinutes = parseInt(hours) * 60 + parseInt(minutes);
          if (sign === '-') offsetMinutes = -offsetMinutes;
        } else {
          // Handle other formats like "+530", "-330", etc.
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
      console.error('Error converting UTC to user timezone:', error);
      return utcTime || '00:00'; // Fallback to original time or default
    }
  }



  /**
   * Prepare availability payload for backend (convert all times to UTC)
   * @returns Formatted payload with UTC times
   */
  prepareAvailabilityPayloadForBackend(): any {
    const payload: any = {
      userAvailabilityDayTime: [],
      userAvailabilityDateTime: [],
      timezone: this.getUserTimezone()
    };

    // Convert weekly availability to UTC
    if (this.weeklyHoursFormGroup.value) {
      Object.keys(this.weeklyHoursFormGroup.value).forEach((day: string) => {
        const dayData = this.weeklyHoursFormGroup.value[day];
        if (dayData && dayData.length > 0) {
          const utcDayData = dayData.map((timeSlot: any) => {
            if (timeSlot.startTime && timeSlot.endTime) {
              // Convert local times to UTC for backend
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

    // Convert date-specific availability to UTC
    if (this.dateWiseTime && this.dateWiseTime.length > 0) {
      this.dateWiseTime.forEach((dateData: any) => {
        if (dateData.data && dateData.data.length > 0) {
          const utcDateData = dateData.data.map((timeSlot: any) => {
            if (timeSlot.startTime && timeSlot.endTime) {
              // Convert local times to UTC for backend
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

  /**
   * Save availability to backend with UTC conversion
   */
  saveAvailabilityToBackend(): void {
    try {
      const payload = this.prepareAvailabilityPayloadForBackend();
      
      // Show loading
      this.loadingService.showLoading();
      
      // Here you would make the actual API call
      // For now, we'll simulate the API call
      
      // Example API call (uncomment and modify as needed):
      /*
      this.availabilitySrvc.saveAvailability(payload).subscribe({
        next: (response: any) => {
          this.loadingService.hideLoading();
          this.toastService.add({
            severity: 'success',
            summary: 'Availability Saved',
            detail: 'Your availability has been saved successfully',
            life: 3000
          });
          
          // Refresh the data without full page refresh
          this.refreshAvailabilityData();
        },
        error: (error: any) => {
          this.loadingService.hideLoading();
          this.toastService.add({
            severity: 'error',
            summary: 'Save Failed',
            detail: 'Failed to save availability. Please try again.',
            life: 3000
          });
        }
      });
      */
      
      // Simulate success for now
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

  /**
   * Clean up past availability data
   */
  cleanupPastAvailability(): void {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset time to start of day for comparison
    
    // Clean up past date-specific availability
    if (this.dateWiseTime && this.dateWiseTime.length > 0) {
      for (let i = this.dateWiseTime.length - 1; i >= 0; i--) {
        const dateData = this.dateWiseTime[i];
        const date = new Date(dateData.date);
        const dateOnly = new Date(date);
        dateOnly.setHours(0, 0, 0, 0);
        
        // Remove past dates
        if (dateOnly < today) {
          this.dateWiseTime.splice(i, 1);
        }
      }
    }
    
    // Clean up past fetched data
    if (this.fetchedDateWiseData && this.fetchedDateWiseData.length > 0) {
      for (let i = this.fetchedDateWiseData.length - 1; i >= 0; i--) {
        const dateData = this.fetchedDateWiseData[i];
        const date = new Date(dateData.date);
        const dateOnly = new Date(date);
        dateOnly.setHours(0, 0, 0, 0);
        
        // Remove past dates
        if (dateOnly < today) {
          this.fetchedDateWiseData.splice(i, 1);
        }
      }
    }
  }

  /**
   * Emit availability payload to trigger API call
   * Now only prepares payload and emits to parent component for proper UTC conversion
   */
  emitAvailabilityPayload(): void {
    
    // Prepare payload and emit to parent component for proper UTC conversion
    this.preparePayload();
  }
  
  
  

  /**
   * Validate time string format
   * @param time - Time string to validate
   * @returns boolean indicating if time is valid
   */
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

  /**
   * Validate date object
   * @param date - Date object to validate
   * @returns boolean indicating if date is valid
   */
  isValidDate(date: any): boolean {
    return date && date instanceof Date && !isNaN(date.getTime());
  }




  /** Force any date-like value into YYYY-MM-DD string (UTC-safe). */
private ensureYYYYMMDD(val: any): string {
  // Check if val is null or undefined
  if (val === null || val === undefined) {
    throw new Error(`Bad date value (null or undefined): ${String(val)}`);
  }
  
  // Already correct format
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
    return val;
  }

  // If it's a Date object
  if (val instanceof Date && !isNaN(val.getTime())) {
    return `${val.getUTCFullYear()}-${String(val.getUTCMonth() + 1).padStart(2, '0')}-${String(val.getUTCDate()).padStart(2, '0')}`;
  }

  // If it's an ISO string with time, trim to date part
  if (typeof val === 'string') {
    const m = val.match(/^(\d{4}-\d{2}-\d{2})/);
    if (m) return m[1];
  }

  throw new Error(`Bad date value (expected YYYY-MM-DD): ${String(val)}`);
}
/**
 * Parse utcOffset from API into minutes.
 * Accepts: "+05:30", "-05:30", "+530", "-330", 330, "UTC+05:30"
 */
private normalizeOffsetToMinutes(offset: string | number | null | undefined): number {
  if (typeof offset === 'number' && isFinite(offset)) return offset;
  if (!offset) return 0;

  const s = String(offset).replace(/^UTC/i, '').trim(); // remove "UTC" prefix if present

  // Match "+05:30", "-05:30", "+530", "-330", "530"
  const m = s.match(/^([+-])?(\d{1,2})(?::?(\d{2}))?$/);
  if (!m) throw new Error(`Bad utcOffset format: ${s}`);

  const sign = (m[1] === '-') ? -1 : 1;
  const hh = parseInt(m[2] || '0', 10);
  const mi = parseInt(m[3] || '0', 10);

  return sign * (hh * 60 + mi);
}

/** "+05:30" | "-0530" | 330 | "UTC+05:30" → minutes */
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
  // Check if t is null, undefined, or empty
  if (!t || typeof t !== 'string') {
    //throw new Error(`Invalid time value: ${t}`);
  }
  
  const ampm = t.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (ampm) {
    let h = parseInt(ampm[1],10), m = parseInt(ampm[2],10);
    const p = ampm[3].toUpperCase();
    if (p==='PM' && h<12) h+=12; if (p==='AM' && h===12) h=0;
    return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
  }
  const m = t.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) throw new Error(`Bad HH:mm: ${t}`);
  const h = +m[1], mm = +m[2];
  if (h<0||h>23||mm<0||mm>59) throw new Error(`Out-of-range: ${t}`);
  return `${String(h).padStart(2,'0')}:${String(mm).padStart(2,'0')}`;
}
private mins(hhmm: string){ const [h,m]=hhmm.split(':').map(Number); return h*60+m; }
private hhmm(m:number){ m=((m%1440)+1440)%1440; const h=Math.floor(m/60), mi=m%60; return `${String(h).padStart(2,'0')}:${String(mi).padStart(2,'0')}`; }
private addDaysUTC(yyyyMMdd: string, days:number){
  const [y,mo,d]=yyyyMMdd.split('-').map(Number);
  const ms = Date.UTC(y,mo-1,d)+days*86400000;
  const dt = new Date(ms);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth()+1).padStart(2,'0')}-${String(dt.getUTCDate()).padStart(2,'0')}`;
}



/** local → UTC by API offset (no browser tz) */
private localToUtc(localDateYYYYMMDD: string, localHHmm: string, offset: string|number){
  const off = this.offsetToMin(offset);
  const total = this.mins(this.to24h(localHHmm)) - off;
  const dayShift = Math.floor(total/1440);
  const utcMins = ((total%1440)+1440)%1440;
  return { utcDate: this.addDaysUTC(localDateYYYYMMDD, dayShift), utcHHmm: this.hhmm(utcMins) };
}

  /**
   * Debug method to show API data conversion to 24-hour format based on UTC offset
   * @param apiData The raw API data from getavailability
   * @param utcOffset The user's UTC offset (e.g., "+05:30", "-05:00")
   */
  debugAPIDataConversion(apiData: any, utcOffset: string = "+05:30") {
    
    // Convert UTC offset to minutes
    let offsetMinutes = 0;
    if (typeof utcOffset === 'string') {
      const match = utcOffset.match(/^([+-])(\d{1,2}):(\d{2})$/);
      if (match) {
        const [_, sign, hours, minutes] = match;
        offsetMinutes = parseInt(hours) * 60 + parseInt(minutes);
        if (sign === '-') offsetMinutes = -offsetMinutes;
      }
    }
    
    
    // Process date-specific availability
    if (apiData.userAvailabilityDateTime && apiData.userAvailabilityDateTime.length > 0) {

      
      apiData.userAvailabilityDateTime.forEach((dateData: any, index: number) => {
        
        if (dateData.availabilityTimeDTO && dateData.availabilityTimeDTO.length > 0) {
          dateData.availabilityTimeDTO.forEach((timeSlot: any, slotIndex: number) => {
            const originalStartTime = timeSlot.startTime;
            const originalEndTime = timeSlot.endTime;
            
            // Normalize to 24-hour format (API times are already in user's timezone)
            const normalizedStartTime = this.normalizeTimeTo24Hour(originalStartTime);
            const normalizedEndTime = this.normalizeTimeTo24Hour(originalEndTime);
            
            // Show interview data if present
            if (timeSlot.isInterviewScheduled) {
            }
          });
        }
      });
    }
    
    // Process weekly availability
    if (apiData.userAvailabilityDayTime && apiData.userAvailabilityDayTime.length > 0) {
      
      apiData.userAvailabilityDayTime.forEach((dayData: any, index: number) => {
        
        if (dayData.availabilityTimeDTO && dayData.availabilityTimeDTO.length > 0) {
          dayData.availabilityTimeDTO.forEach((timeSlot: any, slotIndex: number) => {
            const originalStartTime = timeSlot.startTime;
            const originalEndTime = timeSlot.endTime;
            
            // Normalize to 24-hour format (API times are already in user's timezone)
            const normalizedStartTime = this.normalizeTimeTo24Hour(originalStartTime);
            const normalizedEndTime = this.normalizeTimeTo24Hour(originalEndTime);
          });
        }
      });
    }

    }

  /**
   * Debug method to test UTC conversion logic
   * @param localTime Local time to convert (e.g., "10:00")
   * @param utcOffset UTC offset (e.g., "+05:30")
   */
  debugUTCConversion(localTime: string, utcOffset: string = "+05:30") {

    
    // Store original API timezone data
    const originalTimezoneData = this.apiTimezoneData;
    
    // Set test timezone data
    this.apiTimezoneData = {
      timeZoneName: 'Test Timezone',
      utcOffset: utcOffset
    };
    
    // Test the conversion
    const utcTime = this.convertLocalTimeToUTC(localTime, new Date('2025-09-24T00:00:00.000Z'));
    
    // Restore original timezone data
    this.apiTimezoneData = originalTimezoneData;
    }

  /**
   * Debug method to test API timezone conversion
   * @param localTime Local time to convert (e.g., "18:00")
   * @param utcOffset UTC offset (e.g., "+05:30")
   */
  debugAPITimezoneConversion(localTime: string, utcOffset: string = "+05:30") {
 
    
    // Store original API timezone data
    const originalTimezoneData = this.apiTimezoneData;
    
    // Set test timezone data
    this.apiTimezoneData = {
      timeZoneName: 'Test Timezone',
      utcOffset: utcOffset
    };
    
    // Test the conversion
    const utcTime = this.convertTimeToApiTimezone(localTime);
    

    
    // Restore original timezone data
    this.apiTimezoneData = originalTimezoneData;
    

  }

  /**
   * Delete availability slot with proper UTC conversion and error handling
   * @param timeSlot - Time slot to delete (in local timezone)
   * @param date - Date of the slot
   * @param slotType - Type of slot ('date' or 'weekly')
   * @param dayName - Day name for weekly slots
   */
  async deleteAvailabilitySlot(timeSlot: any, date: string, slotType: 'date' | 'weekly' = 'date', dayName?: string) {
    try {
      
      // Show loading indicator
      this.loadingService.showLoading();
      
      // Convert local time to UTC for backend
      const utcOffset = this.apiTimezoneData?.utcOffset || "+00:00";
      const convertedTimeSlot = this.convertForDeleteOperation(timeSlot, utcOffset);

      
      // Prepare the payload for deletion
      const deletePayload = await this.prepareDeletePayload(convertedTimeSlot, date, slotType, dayName);
      
      if (!deletePayload) {
        throw new Error('Failed to prepare delete payload');
      }
      

      
      // Make the API call with retry logic
      const result = await this.executeDeleteWithRetry(deletePayload);
      
      if (result.success) {

        
        // Update local data structures
        this.removeSlotFromLocalData(timeSlot, date, slotType, dayName);
        
        // Refresh UI
        this.refreshExistingAvailability();
        
        // Show success message
        this.showSuccessMessage('Slot deleted successfully');
      } else {
        throw new Error(result.error || 'Delete operation failed');
      }
      
    } catch (error) {
      console.error('Error deleting slot:', error);
      this.showErrorMessage('Failed to delete slot. Please try again.');
      
      // Revert any local changes
      this.refreshExistingAvailability();
      
    } finally {
      // Hide loading indicator
      this.loadingService.hideLoading();
    }
  }

  /**
   * Prepare payload for delete operation
   */
  private async prepareDeletePayload(convertedTimeSlot: any, date: string, slotType: 'date' | 'weekly', dayName?: string): Promise<any> {
    try {
      // Get current availability data
      const currentData = await this.getCurrentAvailabilityData();
      
      if (slotType === 'date') {
        // Remove the slot from date-specific availability
        return this.removeSlotFromDateAvailability(currentData, convertedTimeSlot, date);
      } else {
        // Remove the slot from weekly availability
        return this.removeSlotFromWeeklyAvailability(currentData, convertedTimeSlot, dayName || '');
      }
      
    } catch (error: any) {
      console.error('Error preparing delete payload:', error);
      return null;
    }
  }

  /**
   * Remove slot from date-specific availability
   */
  private removeSlotFromDateAvailability(currentData: any, slotToDelete: any, date: string): any {
    const payload: any = {
      userAvailabilityDateTime: [],
      userAvailabilityDayTime: currentData.userAvailabilityDayTime || []
    };

    // Filter out the slot to be deleted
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
        // If no slots remain, don't include this date
      } else {
        payload.userAvailabilityDateTime.push(dateData);
      }
    });

    return payload;
  }

  /**
   * Remove slot from weekly availability
   */
  private removeSlotFromWeeklyAvailability(currentData: any, slotToDelete: any, dayName: string): any {
    const payload: any = {
      userAvailabilityDateTime: currentData.userAvailabilityDateTime || [],
      userAvailabilityDayTime: []
    };

    // Filter out the slot to be deleted from weekly availability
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
        // If no slots remain, don't include this day
      } else {
        payload.userAvailabilityDayTime.push(dayData);
      }
    });

    return payload;
  }

  /**
   * Execute delete operation with retry logic
   */
  private async executeDeleteWithRetry(payload: any, maxRetries: number = 3): Promise<{ success: boolean; error?: string }> {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {

        
        // Determine which API to call based on authentication
        const loginData = this.userService.getLoginData();
        const token = this.activatedRoute.snapshot.queryParams['token'];
        
        let result: any;
        
        if (token && this.fromRedirection) {
          // Use token-based API for redirected users
          result = await this.availabilitySrvc.setAvailabilityWithToken(payload).toPromise();
        } else {
          // Use regular API for authenticated users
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
        
        // Wait before retrying (exponential backoff)
        await this.delay(1000 * attempt);
      }
    }
    
    return { success: false, error: 'Unexpected error in delete operation' };
  }

  /**
   * Get current availability data
   */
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

  /**
   * Remove slot from local data structures
   */
  private removeSlotFromLocalData(timeSlot: any, date: string, slotType: 'date' | 'weekly', dayName?: string) {
    if (slotType === 'date') {
      // Remove from dateWiseTime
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
      // Remove from weekly availability
      this.weekDays.forEach((day: any) => {
        if (day.name === dayName) {
          day.timeSlots = day.timeSlots?.filter((slot: any) => {
            return !(slot.startTime === timeSlot.startTime && slot.endTime === timeSlot.endTime);
          }) || [];
        }
      });
    }
  }


  /**
   * Show success message
   */
  private showSuccessMessage(message: string) {
    // You can implement your preferred notification system here
    // Example: this.toastr.success(message);
  }

  /**
   * Show error message
   */
  private showErrorMessage(message: string) {
    // You can implement your preferred notification system here

    // Example: this.toastr.error(message);
  }

  /**
   * Utility function for delay
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Parse UTC offset string to minutes
   * @param utcOffset - UTC offset string (e.g., "+05:30", "-05:00", "+530")
   * @returns Offset in minutes
   */
  parseUTCOffsetToMinutes(utcOffset: string): number {
    try {
      // Handle standard format: "+05:30" or "-05:00"
      const match = utcOffset.match(/^([+-])(\d{1,2}):(\d{2})$/);
      if (match) {
        const [_, sign, hours, minutes] = match;
        const offsetMinutes = parseInt(hours) * 60 + parseInt(minutes);
        return sign === '-' ? -offsetMinutes : offsetMinutes;
      }
      
      // Handle compact format: "+530", "-500"
      const compactMatch = utcOffset.match(/^([+-])?(\d{1,4})$/);
      if (compactMatch) {
        const sign = compactMatch[1] === '-' ? -1 : 1;
        const value = parseInt(compactMatch[2]);
        const hours = Math.floor(value / 100);
        const minutes = value % 100;
        return sign * (hours * 60 + minutes);
      }
      
      // Handle numeric format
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

  /**
   * Convert local time to UTC (for sending to backend)
   * @param localTime - Time in user's timezone (e.g., "18:00")
   * @param utcOffset - UTC offset string (e.g., "+05:30")
   * @returns UTC time string (e.g., "12:30")
   */
  localToUTC(localTime: string, utcOffset: string): string {
    try {
      if (!localTime || !utcOffset) {
        console.warn('Missing localTime or utcOffset for conversion');
        return localTime;
      }

      // Normalize time to 24-hour format
      const normalizedTime = this.normalizeTimeTo24Hour(localTime);
      const [hours, minutes] = normalizedTime.split(':').map(Number);
      
      // Parse UTC offset to minutes
      const offsetMinutes = this.parseUTCOffsetToMinutes(utcOffset);
      
      // Calculate UTC time: UTC = local time - utcOffset
      let utcHour = hours - Math.floor(offsetMinutes / 60);
      let utcMinute = minutes - (offsetMinutes % 60);
      
      // Handle negative minutes (borrow from hours)
      if (utcMinute < 0) {
        utcHour -= 1;
        utcMinute += 60;
      }
      
      // Handle negative hours (wrap around to previous day)
      if (utcHour < 0) {
        utcHour += 24;
      }
      
      // Handle hours >= 24 (wrap around to next day)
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

  /**
   * Convert UTC time to local time (for display from backend)
   * @param utcTime - Time in UTC (e.g., "12:30")
   * @param utcOffset - UTC offset string (e.g., "+05:30")
   * @returns Local time string (e.g., "18:00")
   */
  utcToLocal(utcTime: string, utcOffset: string): string {
    try {
      if (!utcTime || !utcOffset) {
        console.warn('Missing utcTime or utcOffset for conversion');
        return utcTime;
      }

      // Normalize time to 24-hour format
      const normalizedTime = this.normalizeTimeTo24Hour(utcTime);
      const [hours, minutes] = normalizedTime.split(':').map(Number);
      
      // Parse UTC offset to minutes
      const offsetMinutes = this.parseUTCOffsetToMinutes(utcOffset);
      
      // Calculate local time: local time = UTC + utcOffset
      let localHour = hours + Math.floor(offsetMinutes / 60);
      let localMinute = minutes + (offsetMinutes % 60);
      
      // Handle minutes >= 60 (carry to hours)
      if (localMinute >= 60) {
        localHour += 1;
        localMinute -= 60;
      }
      
      // Handle hours >= 24 (wrap around to next day)
      if (localHour >= 24) {
        localHour -= 24;
      }
      
      // Handle negative hours (wrap around to previous day)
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

  /**
   * Convert availability data for SET operation (local → UTC)
   * @param availabilityData - Array of availability data
   * @param utcOffset - UTC offset string
   * @returns Converted data ready for backend
   */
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

  /**
   * Convert availability data for GET operation (UTC → local)
   * @param availabilityData - Array of availability data from backend
   * @param utcOffset - UTC offset string
   * @returns Converted data ready for display
   */
  convertForGetOperation(availabilityData: any[], utcOffset: string): any[] {

    
    return availabilityData.map((item: any) => {
      if (item.availabilityTimeDTO && item.availabilityTimeDTO.length > 0) {
        const convertedTimeSlots = item.availabilityTimeDTO.map((timeSlot: any) => {
          if (timeSlot.startTime && timeSlot.endTime) {
            return {
              ...timeSlot,
              startTime: this.utcToLocal(timeSlot.startTime, utcOffset),
              endTime: this.utcToLocal(timeSlot.endTime, utcOffset),
              // Keep original UTC times for reference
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

  /**
   * Convert single time slot for DELETE operation (local → UTC)
   * @param timeSlot - Single time slot object
   * @param utcOffset - UTC offset string
   * @returns Converted time slot ready for backend
   */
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
