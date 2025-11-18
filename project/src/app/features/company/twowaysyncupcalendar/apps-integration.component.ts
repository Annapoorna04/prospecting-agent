import { Component, OnInit } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { MessageService } from 'primeng/api';
import { CalendarOptions, EventInput } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import timeGridPlugin from '@fullcalendar/timegrid';
import { MsalService } from '@azure/msal-angular';
import { environment } from '../../../../environments/environment';
import { AuthenticationResult, SilentRequest } from '@azure/msal-browser';
import { Observable, catchError, throwError } from 'rxjs';
import { UserService } from '../../../shared/services/user.service';
import { CommonService } from '../../../shared/services/common.service';
import { CompanyService } from '../services/company.service';

type AvailabilitySlot = {
  email: string;
  availabilityView?: string;
  busy?: Array<{ start?: string; end?: string; subject?: string; id?: string }>;
};

@Component({
  selector: 'hb-company-apps-integration',
  templateUrl: './apps-integration.component.html',
  styleUrls: ['./apps-integration.component.scss']
})
export class CompanyAppsIntegrationComponent implements OnInit {
  loggedIn = false;

  candidateName = '';
  candidateEmail = '';
  startTime = '';
  endTime = '';
  meetingLink?: string;

  events: EventInput[] = [];
  availability: AvailabilitySlot[] = [];
  colleagueEmails = '';

  readonly scopes = environment.microsoftAuth?.scopes ?? ['User.Read', 'Calendars.ReadWrite'];
  private readonly calendarBaseUrl =
    environment.calendarApi?.baseUrl ?? `${environment.aggBaseUrl}/calendar`;

  private myEvents: EventInput[] = [];
  private overlayEvents: EventInput[] = [];

  calendarOptions: CalendarOptions = {
    initialView: 'dayGridMonth',
    initialDate: new Date(),
    plugins: [dayGridPlugin, interactionPlugin, timeGridPlugin],
    slotDuration: '00:30:00',
    expandRows: true,
    contentHeight: 'auto',
    aspectRatio: 1.35,
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: ''
    },
    events: [],
    eventClick: info => {
      if (info.event.display !== 'background') {
        const eventId = info.event.id;
        if (eventId) {
          this.cancelEvent(eventId);
        }
      }
    }
  };

  constructor(
    private readonly msalService: MsalService,
    private readonly http: HttpClient,
    private readonly messageService: MessageService,
    private readonly userService: UserService,
    private readonly commonService: CommonService,
    private readonly companyService: CompanyService
  ) {}

  ngOnInit(): void {
    this.checkIntegrationStatus();
  }

  login(): void {
    this.msalService
      .loginPopup({
        scopes: this.scopes
      })
      .subscribe({
        next: (result: AuthenticationResult) => {
          this.msalService.instance.setActiveAccount(result.account);
          this.saveAppIntegration(true, result.accessToken);
          this.messageService.add({
            severity: 'success',
            summary: 'Connected',
            detail: 'Microsoft Outlook account connected successfully.'
          });
          // Check integration status after saving to ensure UI is updated
          setTimeout(() => {
            this.checkIntegrationStatus();
          }, 500);
        },
        error: (error: unknown) => {
          console.error('Outlook login failed', error);
          this.messageService.add({
            severity: 'error',
            summary: 'Login failed',
            detail: 'Unable to sign in with Microsoft. Please try again.'
          });
        }
      });
  }

  logout(): void {
    this.acquireToken().subscribe({
      next: token => {
        this.saveAppIntegration(false, token.accessToken);
        this.msalService.instance.setActiveAccount(null);
        this.messageService.add({
          severity: 'success',
          summary: 'Disconnected',
          detail: 'Microsoft Outlook account disconnected successfully.'
        });
        // Check integration status after logout
        setTimeout(() => {
          this.checkIntegrationStatus();
        }, 500);
      },
      error: () => {
        const loginData = this.userService.getLoginData() as any;
        const companyID = loginData?.companyID;
        if (companyID) {
          this.saveAppIntegration(false, '');
        }
        this.msalService.instance.setActiveAccount(null);
        this.messageService.add({
          severity: 'success',
          summary: 'Disconnected',
          detail: 'Microsoft Outlook account disconnected successfully.'
        });
        // Check integration status after logout
        setTimeout(() => {
          this.checkIntegrationStatus();
        }, 500);
      }
    });
  }

  createEvent(): void {
    if (!this.validateEventForm()) {
      return;
    }

    this.acquireToken().subscribe({
      next: token => {
        const headers = new HttpHeaders({
          Authorization: `Bearer ${token.accessToken}`,
          'Content-Type': 'application/json'
        });

        const payload = {
          candidateName: this.candidateName,
          candidateEmail: this.candidateEmail,
          startTime: this.startTime,
          endTime: this.endTime
        };

        this.http.post<{ webLink?: string }>(`${this.calendarBaseUrl}/create`, payload, { headers }).subscribe({
          next: response => {
            this.meetingLink = response?.webLink;
            this.messageService.add({
              severity: 'success',
              summary: 'Event created',
              detail: 'Interview scheduled in Outlook calendar.'
            });
            this.loadMyEvents();
          },
          error: (error: unknown) => {
            console.error('Create event failed', error);
            this.messageService.add({
              severity: 'error',
              summary: 'Create event failed',
              detail: 'Unable to create Outlook calendar event.'
            });
          }
        });
      },
      error: () => {
        // Token errors are handled inside acquireToken()
      }
    });
  }

  loadMyEvents(): void {
    this.acquireToken().subscribe({
      next: token => {
        const headers = new HttpHeaders({ Authorization: `Bearer ${token.accessToken}` });
        this.http.get<any[]>(`${this.calendarBaseUrl}/events`, { headers }).subscribe({
          next: result => {
            const eventList = result ?? [];
            this.myEvents = eventList.map(event => ({
              id: event.id,
              title: event.subject ?? 'No subject',
              start: event.start,
              end: event.end,
              url: event.webLink
            }));
            this.updateCalendarEvents();
          },
          error: (error: unknown) => {
            console.error('Load events failed', error);
            this.messageService.add({
              severity: 'error',
              summary: 'Load failed',
              detail: 'Unable to load Outlook events.'
            });
          }
        });
      },
      error: () => {
        // Token errors are handled inside acquireToken()
      }
    });
  }

  loadAvailability(): void {
    const emails = this.colleagueEmails
      .split(',')
      .map(email => email.trim())
      .filter(Boolean);

    if (!emails.length) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Missing emails',
        detail: 'Enter at least one colleague email to continue.'
      });
      return;
    }

    if (!this.loggedIn) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Sign in required',
        detail: 'Connect Microsoft Outlook to load availability.'
      });
      return;
    }

    const now = new Date();
    const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const payload = {
      emails,
      start: now.toISOString(),
      end: weekFromNow.toISOString(),
      timeZone: '',
      intervalMinutes: 30
    };

    this.http
      .post<AvailabilitySlot[]>(`${environment.aggBaseUrl}/ScheduleInterview/getoutlookavailibility`, payload)
      .subscribe({
        next: response => {
          this.availability = response ?? [];
          this.overlayEvents = this.transformAvailability(response ?? []);
          this.updateCalendarEvents();
          this.messageService.add({
            severity: 'success',
            summary: 'Availability ready',
            detail: 'Busy slots overlaid on the calendar.'
          });
        },
        error: (error: unknown) => {
          console.error('Availability lookup failed', error);
          this.messageService.add({
            severity: 'error',
            summary: 'Availability failed',
            detail: 'Unable to retrieve colleague availability.'
          });
        }
      });
  }

  cancelEvent(eventId: string): void {
    if (!eventId) {
      return;
    }

    // Check both myEvents and overlayEvents
    const event = this.myEvents.find(e => e.id === eventId) || 
                  this.overlayEvents.find(e => e.id === eventId);
    
    if (!event) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Invalid event',
        detail: 'This event cannot be cancelled.'
      });
      return;
    }

    const eventTitle = event.title || 'this event';
    if (!confirm(`Cancel this event: ${eventTitle}?`)) {
      return;
    }

    // For busy slots, use the original event ID if available, otherwise use the generated ID
    const extendedProps = event.extendedProps as any;
    const originalId = extendedProps?.originalId;
    const idToCancel = originalId || eventId;
    
    // For busy slots without original ID, pass email and time info
    const email = extendedProps?.email;
    
    // Convert start and end times to UTC ISO strings
    const startTime = event.start 
      ? (event.start instanceof Date ? event.start.toISOString() : new Date(event.start as string).toISOString())
      : undefined;
    const endTime = event.end 
      ? (event.end instanceof Date ? event.end.toISOString() : new Date(event.end as string).toISOString())
      : undefined;

    this.companyService.cancelOutlookEvent(idToCancel, email, startTime, endTime).subscribe({
      next: () => {
        this.messageService.add({
          severity: 'success',
          summary: 'Event cancelled',
          detail: 'The Outlook event has been removed.'
        });
        // Reload both events and availability
        this.loadMyEvents();
        if (this.colleagueEmails) {
          this.loadAvailability();
        }
      },
      error: (error: unknown) => {
        this.messageService.add({
          severity: 'error',
          summary: 'Cancellation failed',
          detail: 'Unable to cancel the selected event.'
        });
      }
    });
  }

  private validateEventForm(): boolean {
    if (!this.candidateName?.trim() || !this.candidateEmail?.trim() || !this.startTime || !this.endTime) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Missing details',
        detail: 'Provide candidate name, email, start time and end time.'
      });
      return false;
    }
    return true;
  }

  private acquireToken(): Observable<AuthenticationResult> {
    const account = this.msalService.instance.getActiveAccount();
    if (!account) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Sign in required',
        detail: 'Connect your Microsoft account to continue.'
      });
      this.loggedIn = false;
      return throwError(() => new Error('NO_ACCOUNT'));
    }

    const silentRequest: SilentRequest = {
      scopes: this.scopes,
      account
    };

    return this.msalService.acquireTokenSilent(silentRequest).pipe(
      catchError(error => {
        console.error('Token acquisition failed', error);
        this.handleTokenFailure();
        return throwError(() => error);
      })
    );
  }

  private handleTokenFailure(): void {
    this.messageService.add({
      severity: 'error',
      summary: 'Authentication error',
      detail: 'Unable to acquire Microsoft token. Please sign in again.'
    });
    this.loggedIn = false;
  }

  private transformAvailability(slots: AvailabilitySlot[]): EventInput[] {
    const overlays: EventInput[] = [];

    slots.forEach(slot => {
      if (!slot.busy?.length) {
        return;
      }

      slot.busy.forEach(busyBlock => {
        if (!busyBlock.start || !busyBlock.end) {
          return;
        }

        // Use event ID if available, otherwise generate a unique identifier
        const eventId = busyBlock.id || `busy-${slot.email}-${busyBlock.start}-${busyBlock.end}`;

        overlays.push({
          id: eventId,
          start: busyBlock.start,
          end: busyBlock.end,
          title: this.formatSlotLabel(slot.email, busyBlock.start, busyBlock.end),
          display: 'block',
          classNames: ['blue-slot'],
          overlap: true,
          extendedProps: { 
            email: slot.email,
            isBusySlot: true,
            subject: 'Busy',
            originalId: busyBlock.id
          }
        });
      });
    });

    return overlays;
  }

  private formatSlotLabel(email: string, start: string, end: string): string {
    try {
      const formatter = new Intl.DateTimeFormat([], {
        hour: 'numeric',
        minute: '2-digit'
      });
      const startLabel = formatter.format(new Date(start));
      const endLabel = formatter.format(new Date(end));
      const timeRange = `${startLabel} - ${endLabel}`;

      return email ? `${email} • ${timeRange}` : timeRange;
    } catch (error) {
      console.error('Failed to format availability slot label', error);
      return 'Busy';
    }
  }

  private updateCalendarEvents(): void {
    this.calendarOptions = {
      ...this.calendarOptions,
      events: [...this.myEvents, ...this.overlayEvents]
    };
  }

  private checkIntegrationStatus(): void {
    const loginData = this.userService.getLoginData() as any;
    const companyID = loginData?.companyID;

    if (!companyID) {
      this.loggedIn = false;
      return;
    }

    this.commonService.getAppIntegration(companyID).subscribe({
      next: (response: any) => {
        const integrationData = response?.data || response;
        const outlookIntegration = Array.isArray(integrationData)
          ? integrationData.find((item: any) => (item?.appName || item?.AppName)?.toLowerCase() === 'outlook')
          : integrationData;

        const isActive = outlookIntegration?.isActive ?? outlookIntegration?.IsActive ?? false;
        // Show connected if integration is active in the backend
        this.loggedIn = isActive === true;
      },
      error: () => {
        // On error, check MSAL account as fallback
        const account = this.msalService.instance.getActiveAccount();
        this.loggedIn = !!account;
      }
    });
  }

  private saveAppIntegration(isActive: boolean, accessToken: string): void {
    const loginData = this.userService.getLoginData() as any;
    const companyID = loginData?.companyID;

    if (!companyID) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Company ID missing',
        detail: 'Unable to save integration status. Please sign in again.'
      });
      return;
    }

    const credentialToken = accessToken
      ? JSON.stringify({ accessToken: accessToken })
      : '';

    const payload = {
      ClientID: companyID,
      AppName: 'outlook',
      IsActive: isActive,
      CredentialToken: credentialToken
    };

    this.commonService.saveAppIntegration(payload).subscribe({
      next: () => {
        // Update loggedIn status after saving
        this.loggedIn = isActive;
      },
      error: (error: unknown) => {
        console.error('Save app integration failed', error);
        this.messageService.add({
          severity: 'error',
          summary: 'Integration status failed',
          detail: 'Unable to save integration status.'
        });
        // Re-check integration status on error
        this.checkIntegrationStatus();
      }
    });
  }
}

