import { Component, OnDestroy, OnInit } from '@angular/core';
import { UserService } from '../../../shared/services/user.service';
import { CompanyService } from '../services/company.service';
import { MessageService } from 'primeng/api';
import { IGetAvailability, ISetAvailability } from '../models/company.model';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { AvailabilityService } from '../../../shared/components/weekly-hours/weekly-hour.service';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonService } from '../../../shared/services/common.service';
import { CanComponentDeactivate } from '../../../core/guards/unsaved-changes.guard';
import { Location } from '@angular/common';
import { MsalService } from '@azure/msal-angular';
import { EventMessage, EventType } from '@azure/msal-browser';
import { CalendarHeaderBadge } from '../../../shared/components/calendar-new/calendar-new.component';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { EventInput } from '@fullcalendar/core';
// Removed WeeklyHoursComponent import since we're only using calendar now

type AvailabilitySlot = {
  email: string;
  availabilityView?: string;
  busy?: Array<{ start?: string; end?: string; subject?: string }>;
};

@Component({
  selector: 'hb-company-set-availability',
  templateUrl: './company-set-availability.component.html',
  styleUrl: './company-set-availability.component.scss'
})
export class CompanySetAvailabilityComponent implements OnInit, OnDestroy, CanComponentDeactivate {
  // Removed WeeklyHoursComponent reference since we're only using calendar now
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
  // Removed index since we only have calendar view now
  events: IGetAvailability | {} = {};
  fetchedData: any;
  isRescheduled: boolean = false;
  loginData: any;
  isOutlookConnected = false;
  headerStatusBadge: CalendarHeaderBadge | null = null;
  private msalCallbackId: string | null = null;
  colleagueEmails = '';
  outlookBusyEvents: EventInput[] = [];
  private calendarRangeStart?: string;
  private calendarRangeEnd?: string;
  
  // Store UTC offset from availability service for time conversion
  utcOffset: string = '+00:00';
  
  // Global timezone data for calendar component
  apiTimezoneData: { timeZoneName?: string; utcOffset?: string } = {};
  constructor(private loaderService: LoadingSpinnerService,
    private userService: UserService,
    private companyService: CompanyService,
    private availabilitySrvc: AvailabilityService,
    private loadingService: LoadingSpinnerService,
    private router: Router, private activatedRoute: ActivatedRoute,
    private toastService: MessageService,
    private commonService: CommonService,
    private location: Location,
    private msalService: MsalService,
    private http: HttpClient) { }


  ngOnInit(): void {
    this.isRescheduled = this.activatedRoute.snapshot.url[0].path === 'reschedule-set-availability';
    this.loginData = this.userService.getLoginData();
    this.updateOutlookConnectionStatus();
    this.registerMsalEvents();
    if (typeof this.loginData === 'object') {
      this.fetchAvailability('calendar') // Default to calendar view
    }
  }

  ngOnDestroy(): void {
    if (this.msalCallbackId) {
      this.msalService.instance.removeEventCallback(this.msalCallbackId);
      this.msalCallbackId = null;
    }
  }

  private updateOutlookConnectionStatus(): void {
    this.isOutlookConnected = !!this.msalService.instance.getActiveAccount();
    this.syncHeaderStatusBadge();
    if (!this.isOutlookConnected) {
      this.outlookBusyEvents = [];
    }
  }

  private registerMsalEvents(): void {
    this.msalCallbackId = this.msalService.instance.addEventCallback((event: EventMessage) => {
      if (event.eventType === EventType.LOGIN_SUCCESS || event.eventType === EventType.ACQUIRE_TOKEN_SUCCESS) {
        this.updateOutlookConnectionStatus();
      }

      if (event.eventType === EventType.LOGOUT_SUCCESS) {
        this.isOutlookConnected = false;
        this.syncHeaderStatusBadge();
        this.outlookBusyEvents = [];
      }
    });
  }

  private syncHeaderStatusBadge(): void {
    this.headerStatusBadge = this.isOutlookConnected
      ? {
        text: 'Connected Outlook',
        dotColor: '#C16B47',
        backgroundColor: '#FFE7DD',
        textColor: 'var(--Text-Paragraph, #444)'
      }
      : null;
  }

  loadOutlookAvailability(): void {
    const emails = this.colleagueEmails
      .split(',')
      .map(email => email.trim())
      .filter(Boolean);

    if (!emails.length) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Missing emails',
        detail: 'Enter at least one colleague email to continue.'
      });
      return;
    }

    if (!this.isOutlookConnected) {
      this.toastService.add({
        severity: 'warn',
        summary: 'Sign in required',
        detail: 'Connect Microsoft Outlook to load availability.'
      });
      return;
    }

    const startRange = this.createRangeBoundary(this.calendarRangeStart, 10);
    const endRange = this.createRangeBoundary(this.calendarRangeEnd ?? this.calendarRangeStart, 22);

    const payload = {
      emails,
      start: startRange.toISOString(),
      end: endRange.toISOString(),
      timeZone: "",
      intervalMinutes: 30
    };

    this.http
      .post<AvailabilitySlot[]>(`${environment.aggBaseUrl}/ScheduleInterview/getoutlookavailibility`, payload)
      .subscribe({
        next: response => {
          this.outlookBusyEvents = this.transformOutlookBusySlots(response ?? []);
          this.toastService.add({
            severity: 'success',
            summary: 'Availability ready',
            detail: 'Outlook busy slots added to your calendar.'
          });
        },
        error: () => {
          this.toastService.add({
            severity: 'error',
            summary: 'Availability failed',
            detail: 'Unable to retrieve colleague availability.'
          });
        }
      });
  }

  private transformOutlookBusySlots(slots: AvailabilitySlot[]): EventInput[] {
    const events: EventInput[] = [];

    slots.forEach(slot => {
      slot.busy?.forEach(busy => {
        if (!busy.start || !busy.end) {
          return;
        }

        events.push({
          id: `outlook-${slot.email}-${busy.start}-${busy.end}`,
          title: slot.email,
          start: busy.start,
          end: busy.end,
          allDay: false,
          display: 'background'
        });
      });
    });

    return events;
  }

  private createRangeBoundary(rawValue: string | undefined, hour: number): Date {
    const base = rawValue ? new Date(rawValue) : new Date();
    base.setHours(hour, 0, 0, 0);
    return base;
  }

  fetchAvailability(mode?: any) {
    this.loaderService.showLoading();
    this.availabilitySrvc.getAvailabilityByUser().subscribe({
      next: (data: any) => {
        this.fetchedData = data;
        
        
        // Assign utcOffset to component variable for use in setAvailability
        this.utcOffset = this.availabilitySrvc.currentUtcOffset || '+00:00';
        
        // Ensure utcOffset is included in fetchedData for calendar component
        if (data && !data.utcOffset) {
          data.utcOffset = this.utcOffset;
          data.timeZoneName = this.availabilitySrvc.currentTiemZone;
        }
        
        // Set global timezone data for calendar component
        this.apiTimezoneData = {
          timeZoneName: this.availabilitySrvc.currentTiemZone,
          utcOffset: this.utcOffset
        };
        
        // Also set in service for consistency
        this.availabilitySrvc.setTimezoneFromApi(this.apiTimezoneData);

        // Calendar is now the default view, no need to check tab index
        // Always navigate to calendar view since it's the only view now
        this.router.navigate([], {
          relativeTo: this.activatedRoute,
          queryParams: {
            type: 'calendar',
            month: this.currentActiveMonth,
            year: this.currentActiveYear
          },
          queryParamsHandling: 'merge'
        });
        this.loaderService.hideLoading();
      },
      error: (err: any) => {
        this.loadingService.hideLoading();
      }
    });
  }

  apiCallMade = false
  currentActiveYear: any
  currentActiveMonth: any

  setActiveData(e: any) {
    this.currentActiveMonth = e.month
    this.currentActiveYear = e.year
    this.calendarRangeStart = e.start;
    this.calendarRangeEnd = e.end;
  }

  // Removed onTabChange since we no longer have tabs

  goBack() {
    this.router.navigate(['/']);
  }

  onBack() {
    const hasQueryParams = this.activatedRoute.snapshot.queryParams['type'];
    
    if (hasQueryParams) {
      // Go back twice: once to remove query params, once to go to previous page
      this.location.back();
      setTimeout(() => {
        this.location.back();
      }, 10);
    } else {
      this.location.back();
    }
  }

  setAvailability(ev: ISetAvailability, mode: any) {
    this.loaderService.showLoading();
    this.setAvailabilityNormal(ev, mode)
  }

  setAvailabilityNormal(ev: ISetAvailability, mode: any) {
    this.companyService.setAvailability(ev).subscribe({
      next: (data: any) => {
        this.toastService.add({ severity: 'success', summary: 'Success', detail: data.message });
        this.fetchedData = null
        if (this.isRescheduled) {
          this.setAvailabilityForReschedule(ev, mode)
        }
       
        // Calendar is now the default view, no need to refresh weekly component
        
        // Refresh the page after successful availability save
        setTimeout(() => {
          window.location.reload();
          this.fetchAvailability(mode)
        }, 100);
      },
      error: (error) => {
        this.loaderService.hideLoading();
        this.toastService.add({ severity: 'error', summary: 'Error', detail: error.message });
      }
    });
  }

  setAvailabilityForReschedule(ev: ISetAvailability, mode: any) {
    let data: {
      interviewScheduleID: number,
      candidateUserID: number,
      interviewerUserID: number,
      jobPostID: number,
      userID: number
    } = {
      interviewScheduleID: 0,
      candidateUserID: 0,
      interviewerUserID: 0,
      jobPostID: 0,
      userID: this.loginData.userID
    }
    this.activatedRoute.queryParams.subscribe((params: any) => {
      data.interviewScheduleID = Number(params['interviewScheduleID']);
      data.candidateUserID = Number(params['candidateUserID']);
      data.interviewerUserID = Number(params['interviewerUserID']);
      data.jobPostID = Number(params['jobPostID']);
    });
    this.commonService.rescheduleInterview(data).subscribe({
      next: (data: any) => {
        if (data.success) {
          this.toastService.add({ severity: 'success', summary: 'Success', detail: data.message });
        }
      }, error: (err: any) => {
        this.toastService.add({ severity: 'error', summary: 'Error', detail: this.userService.getErrorMassage() });
      }
    })
  }

  canDeactivate(): boolean {
    // Since we only have calendar now, always allow deactivation
    return true
  }

  /**
   * Convert local time to UTC using the stored utcOffset
   * @param localTime - Time string in local timezone (e.g., "10:00")
   * @returns UTC time string (e.g., "04:30" for +05:30 offset)
   */
  convertLocalTimeToUTC(localTime: string): string {
    try {
      // Check if localTime is null, undefined, or empty
      if (!localTime || typeof localTime !== 'string') {
        console.warn('Invalid local time provided:', localTime);
        return '00:00';
      }
      
      // Check if utcOffset is available
      if (!this.utcOffset) {
        console.warn('No UTC offset available, returning original time');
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
      if (typeof this.utcOffset === 'string') {
        const match = this.utcOffset.match(/^([+-])(\d{1,2}):(\d{2})$/);
        if (match) {
          const [_, sign, hours, minutes] = match;
          offsetMinutes = parseInt(hours) * 60 + parseInt(minutes);
          if (sign === '-') offsetMinutes = -offsetMinutes;
        } else {
          // Handle other formats like "+530", "-330", etc.
          const cleanOffset = this.utcOffset.replace(/^UTC/i, '').trim();
          const offsetMatch = cleanOffset.match(/^([+-])?(\d{1,2})(?::?(\d{2}))?$/);
          if (offsetMatch) {
            const sign = (offsetMatch[1] === '-') ? -1 : 1;
            const hh = parseInt(offsetMatch[2] || '0', 10);
            const mi = parseInt(offsetMatch[3] || '0', 10);
            offsetMinutes = sign * (hh * 60 + mi);
          }
        }
      } else {
        offsetMinutes = this.utcOffset;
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
      return localTime;
    }
  }

  /**
   * Convert availability data from local time to UTC before sending to API
   * @param availabilityData - The availability data to convert
   * @returns Converted availability data with UTC times
   */
  convertAvailabilityToUTC(availabilityData: ISetAvailability): ISetAvailability {
    const convertedData = { ...availabilityData };
    
    // Skip conversion if data is already converted to UTC
    if (availabilityData.dataChangedToUtc) {
      return convertedData;
    }
    
    // Convert date-wise availability times to UTC
    if (convertedData.userAvailabilityDateTime && convertedData.userAvailabilityDateTime.length > 0) {
      convertedData.userAvailabilityDateTime = convertedData.userAvailabilityDateTime.map((dateItem: any) => {
        if (dateItem.availabilityTimeDTO && dateItem.availabilityTimeDTO.length > 0) {
          const utcTimeSlots = dateItem.availabilityTimeDTO.map((timeSlot: any) => {
            if (timeSlot.startTime && timeSlot.endTime) {
              // Convert local times to UTC
              const utcStartTime = this.convertLocalTimeToUTC(timeSlot.startTime);
              const utcEndTime = this.convertLocalTimeToUTC(timeSlot.endTime);
              
              return {
                ...timeSlot,
                startTime: utcStartTime,
                endTime: utcEndTime
              };
            }
            return timeSlot;
          });
          
          return {
            ...dateItem,
            availabilityTimeDTO: utcTimeSlots
          };
        }
        return dateItem;
      });
    }

    // Convert weekly availability times to UTC
    if (convertedData.userAvailabilityDayTime && convertedData.userAvailabilityDayTime.length > 0) {
      convertedData.userAvailabilityDayTime = convertedData.userAvailabilityDayTime.map((dayItem: any) => {
        if (dayItem.availabilityTimeDTO && dayItem.availabilityTimeDTO.length > 0) {
          const utcTimeSlots = dayItem.availabilityTimeDTO.map((timeSlot: any) => {
            if (timeSlot.startTime && timeSlot.endTime) {
              // Convert local times to UTC (using a reference date)
              const utcStartTime = this.convertLocalTimeToUTC(timeSlot.startTime);
              const utcEndTime = this.convertLocalTimeToUTC(timeSlot.endTime);  
              return {
                ...timeSlot,
                startTime: utcStartTime,
                endTime: utcEndTime
              };
            }
            return timeSlot;
          });
          
          return {
            ...dayItem,
            availabilityTimeDTO: utcTimeSlots
          };
        }
        return dayItem;
      });
    }

    return convertedData;
  }
}
