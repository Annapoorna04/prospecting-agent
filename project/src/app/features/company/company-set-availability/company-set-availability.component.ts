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
import { EventInput } from '@fullcalendar/core';
import { DateTime } from 'luxon';

type AvailabilitySlot = {
  email: string;
  availabilityView?: string;
  busy?: Array<{
    start?: string;
    end?: string;
    subject?: string;
    id?: string;
    eventId?: string;
    isOutlookSlot?: boolean | string | number;
    interviewScheduleID?: number;
  }>;
  databaseAvailability?: {
    availableSlots?: Array<{ start?: string; end?: string; isInterviewScheduled?: boolean }>;
  };
  availableSlots?: Array<{ start?: string; end?: string; isInterviewScheduled?: boolean }>;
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
  outlookBusyEvents: EventInput[] = [];
  outlookAvailabilityEvents: EventInput[] = [];
  showOutlookAvailabilityOnly = false;
  private calendarRangeStart?: string;
  private calendarRangeEnd?: string;
  private readonly outlookDisplayTimezone = 'Asia/Kolkata';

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
    private msalService: MsalService) {
    this.loginData = this.userService.getLoginData();
  }


  ngOnInit(): void {
    this.isRescheduled = this.activatedRoute.snapshot.url[0].path === 'reschedule-set-availability';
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
    const companyID = this.loginData?.companyID;

    if (!companyID) {
      this.isOutlookConnected = false;
      this.syncHeaderStatusBadge();
      return;
    }

    this.commonService.getAppIntegration(companyID).subscribe({
      next: (response: any) => {
        const integrationData = response?.data || response;
        const outlookIntegration = Array.isArray(integrationData)
          ? integrationData.find((item: any) => (item?.appName || item?.AppName)?.toLowerCase() === 'outlook')
          : integrationData;

        const isActive = outlookIntegration?.isActive ?? outlookIntegration?.IsActive ?? false;
        // Enable Outlook if integration is active (for both company admin and company users)
        this.isOutlookConnected = isActive === true;
        this.syncHeaderStatusBadge();

        if (!this.isOutlookConnected) {
          this.outlookBusyEvents = [];
          this.outlookAvailabilityEvents = [];
          this.showOutlookAvailabilityOnly = false;
        } else {
          setTimeout(() => {
            this.loadOutlookAvailability();
          }, 800);
        }
      },
      error: () => {
        this.isOutlookConnected = false;
        this.syncHeaderStatusBadge();
        this.outlookBusyEvents = [];
        this.outlookAvailabilityEvents = [];
        this.showOutlookAvailabilityOnly = false;
      }
    });
  }

  private registerMsalEvents(): void {
    this.msalCallbackId = this.msalService.instance.addEventCallback((event: EventMessage) => {
      if (event.eventType === EventType.LOGIN_SUCCESS || event.eventType === EventType.ACQUIRE_TOKEN_SUCCESS) {
        // Re-check integration status when MSAL login succeeds
        this.updateOutlookConnectionStatus();
      }

      if (event.eventType === EventType.LOGOUT_SUCCESS) {
        // Only update status if there's an active MSAL account being logged out
        // For company users without MSAL, this won't affect them
        const msalAccount = this.msalService.instance.getActiveAccount();
        if (!msalAccount) {
          // Re-check integration status from API (company users don't need MSAL)
          this.updateOutlookConnectionStatus();
        } else {
          // MSAL account exists, so disable Outlook on logout
          this.isOutlookConnected = false;
          this.syncHeaderStatusBadge();
          this.outlookBusyEvents = [];
        }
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
    if (!this.isOutlookConnected) {
      this.outlookAvailabilityEvents = [];
      this.outlookBusyEvents = [];
      this.showOutlookAvailabilityOnly = false;
      return;
    }

    const userEmail = this.userService.getLoginUser();
    if (!userEmail) {
      this.outlookAvailabilityEvents = [];
      this.outlookBusyEvents = [];
      this.showOutlookAvailabilityOnly = false;
      return;
    }

    // Use calendar range if available, otherwise default to current month
    let startDate: Date;
    let endDate: Date;

    if (this.calendarRangeStart && this.calendarRangeEnd) {
      startDate = new Date(this.calendarRangeStart);
      endDate = new Date(this.calendarRangeEnd);
    } else {
      // Default to current month if range is not set
      const now = new Date();
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    }

    // Set time boundaries for the day
    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(23, 59, 59, 999);

    const payload = {
      emails: [userEmail],
      start: startDate.toISOString(),
      end: endDate.toISOString(),
      timeZone: "",
      intervalMinutes: 30
    };

    this.companyService.getoutlookavailability(payload)
      .subscribe({
        next: response => {
          // Transform and set Outlook busy slots
          this.outlookBusyEvents = this.transformOutlookBusySlots(response ?? []);
          this.outlookAvailabilityEvents = this.transformOutlookAvailableSlots(response ?? []);

          // Show Outlook slots only when data is received, but don't hide database availability
          const hasExternalData = (this.outlookAvailabilityEvents.length + this.outlookBusyEvents.length) > 0;

          // Set to false to ensure database availability is always shown (normal flow)
          this.showOutlookAvailabilityOnly = false;

          // Force change detection to update the calendar
          // Note: Outlook slots are read-only and don't interfere with database availability
          if (hasExternalData) {
            // Trigger change detection by updating the arrays
            this.outlookBusyEvents = [...this.outlookBusyEvents];
            this.outlookAvailabilityEvents = [...this.outlookAvailabilityEvents];
          }
        },
        error: (error) => {
          this.outlookAvailabilityEvents = [];
          this.outlookBusyEvents = [];
          this.showOutlookAvailabilityOnly = false;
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

        const startIso = this.normalizeOutlookDateTime(busy.start);
        const endIso = this.normalizeOutlookDateTime(busy.end);

        if (!startIso || !endIso) {
          return;
        }

        const displayRange = this.formatOutlookDisplayRange(startIso, endIso);


        const originalEventId = busy.id || busy.eventId;
        const generatedId = `outlook-busy-${slot.email}-${busy.start}-${busy.end}`;


        const isOutlookSlot = busy.isOutlookSlot === true || busy.isOutlookSlot === 'true' || busy.isOutlookSlot === 1;
        const eventSubject = isOutlookSlot && busy.subject ? busy.subject : 'Busy';

        events.push({
          id: generatedId,
          title: eventSubject,
          start: startIso,
          end: endIso,
          allDay: false,
          classNames: ['outlook-busy-slot'],
          editable: false,
          startEditable: false,
          durationEditable: false,
          resourceEditable: false,
          display: 'block',
          extendedProps: {
            subject: eventSubject,
            displayRange,
            isExternalBusy: true,
            isReadOnly: true,
            originalEventId: originalEventId,
            email: slot.email,
            interviewScheduleID: busy.interviewScheduleID
          }
        });
      });
    });

    return events;
  }

  private transformOutlookAvailableSlots(slots: AvailabilitySlot[]): EventInput[] {
    // Don't show Outlook available slots - only show busy slots as read-only display
    // This prevents interference with database availability flow
    // Database availability is handled separately by the calendar component
    return [];
  }

  private buildOutlookAvailabilityEvent(params: {
    slot: AvailabilitySlot;
    available: { start?: string; end?: string; isInterviewScheduled?: boolean };
    index: number;
    source: 'database' | 'outlook';
  }): EventInput | null {
    const { slot, available, index, source } = params;

    if (!available?.start || !available?.end) {
      return null;
    }

    const timeRange = this.formatOutlookSlotRange(available.start, available.end);
    const title = timeRange ? `Avail: ${timeRange}` : 'Avail: Slot';

    return {
      id: `outlook-${source}-${slot.email}-${index}-${available.start}-${available.end}`,
      title,
      start: available.start,
      end: available.end,
      allDay: false,
      classNames: source === 'database'
        ? ['outlook-database-availability']
        : ['outlook-available-slot'],
      extendedProps: {
        isExternalAvailability: true,
        source,
        originalEmail: slot.email
      }
    };
  }

  private formatOutlookSlotRange(startIso: string, endIso: string): string {
    const start = this.convertIsoToTimezoneTime(startIso);
    const end = this.convertIsoToTimezoneTime(endIso);

    if (!start && !end) {
      return '';
    }

    return `${start || ''}${start && end ? '-' : ''}${end || ''}`.trim();
  }

  private convertIsoToTimezoneTime(iso: string): string {
    if (!iso) {
      return '';
    }

    try {
      const offsetMinutes = this.getTimezoneOffsetMinutes();
      let date = DateTime.fromISO(iso, { zone: 'utc' });
      if (!date.isValid) {
        return '';
      }
      const targetTimezone = this.determineOutlookDisplayTimezone();
      if (targetTimezone) {
        date = date.setZone(targetTimezone);
      } else if (!isNaN(offsetMinutes)) {
        const sign = offsetMinutes >= 0 ? '+' : '-';
        const abs = Math.abs(offsetMinutes);
        const h = Math.floor(abs / 60).toString().padStart(2, '0');
        const m = (abs % 60).toString().padStart(2, '0');
        const zoneStr = `UTC${sign}${h}:${m}`;
        date = date.setZone(zoneStr);
      }

      return date.toFormat('HH:mm');
    } catch {
      const fallback = new Date(iso);
      if (isNaN(fallback.getTime())) {
        return '';
      }
      return `${fallback.getUTCHours().toString().padStart(2, '0')}:${fallback
        .getUTCMinutes()
        .toString()
        .padStart(2, '0')}`;
    }
  }

  private formatOutlookDisplayRange(startIso: string, endIso: string): string {
    try {
      const timezone = this.determineOutlookDisplayTimezone() ?? 'Asia/Kolkata';
      const start = DateTime.fromISO(startIso, { zone: 'utc' }).setZone(timezone);
      const end = DateTime.fromISO(endIso, { zone: 'utc' }).setZone(timezone);

      if (!start.isValid || !end.isValid) {
        return '';
      }

      return `${start.toFormat('HH:mm')} - ${end.toFormat('HH:mm')} IST`;
    } catch {
      return '';
    }
  }

  private normalizeOutlookDateTime(value: string): string | null {
    if (!value) {
      return null;
    }

    try {
      const normalizedInput = value.endsWith('Z') ? value : `${value}Z`;
      const date = DateTime.fromISO(normalizedInput, { zone: 'utc' });
      if (!date.isValid) {
        return null;
      }
      return date.toISO();
    } catch {
      return null;
    }
  }

  private determineOutlookDisplayTimezone(): string | null {
    if (this.outlookDisplayTimezone) {
      return this.outlookDisplayTimezone;
    }

    if (this.apiTimezoneData?.timeZoneName?.toUpperCase().includes('IST')) {
      return 'Asia/Kolkata';
    }

    if ((this.apiTimezoneData?.utcOffset || this.utcOffset) === '+05:30') {
      return 'Asia/Kolkata';
    }

    return null;
  }

  private getTimezoneOffsetMinutes(): number {
    if (typeof this.apiTimezoneData?.utcOffset !== 'undefined') {
      return this.parseUtcOffsetToMinutes(this.apiTimezoneData.utcOffset);
    }

    if (typeof this.utcOffset !== 'undefined') {
      return this.parseUtcOffsetToMinutes(this.utcOffset);
    }

    return 0;
  }

  private parseUtcOffsetToMinutes(offset: string | number | undefined): number {
    if (typeof offset === 'number') {
      return offset;
    }

    if (!offset) {
      return 0;
    }

    const trimmed = offset.trim();
    const match = trimmed.match(/^([+-])(\d{1,2}):(\d{2})$/);

    if (match) {
      const [, sign, hours, minutes] = match;
      let minutesTotal = parseInt(hours, 10) * 60 + parseInt(minutes, 10);
      if (sign === '-') {
        minutesTotal = -minutesTotal;
      }
      return minutesTotal;
    }

    const compactMatch = trimmed.match(/^([+-])?(\d{1,2})(\d{2})?$/);
    if (compactMatch) {
      const sign = compactMatch[1] === '-' ? -1 : 1;
      const hours = parseInt(compactMatch[2] || '0', 10);
      const minutes = parseInt(compactMatch[3] || '0', 10);
      return sign * (hours * 60 + minutes);
    }

    return 0;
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

        // Auto-load Outlook availability after database availability is loaded
        if (this.isOutlookConnected) {
          setTimeout(() => {
            // Load Outlook availability even if range is not set yet (will use default range)
            this.loadOutlookAvailability();
          }, 500);
        }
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

    // Auto-load Outlook availability when calendar range changes
    if (this.isOutlookConnected) {
      // Small delay to ensure calendar is ready
      setTimeout(() => {
        this.loadOutlookAvailability();
      }, 100);
    }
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

  onOutlookEventCancelled(): void {
    // Refresh Outlook busy events after cancellation
    if (this.isOutlookConnected) {
      this.loadOutlookAvailability();
    }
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
