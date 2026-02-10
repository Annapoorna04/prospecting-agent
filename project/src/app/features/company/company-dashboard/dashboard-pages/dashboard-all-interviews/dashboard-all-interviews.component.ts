import { Component, OnInit, Input, OnChanges, SimpleChanges, Output, EventEmitter } from '@angular/core';
import { Router } from '@angular/router';
import { CompanyService } from '../../../services/company.service';
import { UserService } from '../../../../../shared/services/user.service';
import { InterviewerService } from '../../../../interviewer/interviewer.service';

interface CalendarDay {
  date: Date | null;
  botCount: number;
  virtualCount: number;
  codingCount: number;
  availableSlots: number;
  interviews: number;
  isToday: boolean;
}

@Component({
  selector: 'hb-dashboard-all-interviews',
  templateUrl: './dashboard-all-interviews.component.html',
  styleUrl: './dashboard-all-interviews.component.scss'
})
export class DashboardAllInterviewsComponent implements OnInit, OnChanges {
  @Input() selectedUser: any = null;
  @Input() dateFilterParams: any = null;
  @Output() onStartLoading = new EventEmitter<void>();
  @Output() onFinishLoading = new EventEmitter<void>();
  calendar: CalendarDay[][] = [];
  // Initialize with current month/year so they're correct even if ngOnChanges fires before ngOnInit
  currentMonth: number = 0;
  currentYear: number = 2025;
  today: Date = new Date();
  todayInApiTimezone: string = ''; 
  interviewCounts: any[] = [];
  availabilityData: any = null;
  isInterviewerDashboard: boolean = false;
  private isLoadingData = false; // Guard to prevent duplicate calls
  utcOffset: string = '+00:00'; // Default to UTC

  constructor(
    private router: Router,
    private companyService: CompanyService,
    private userService: UserService,
    private interviewerService: InterviewerService
  ) { }

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes[ 'dateFilterParams' ] || changes[ 'selectedUser' ]) && !this.isLoadingData) {
      if (changes[ 'selectedUser' ]) {
        this.fetchUtcOffset();
      }
      this.loadInterviewData();
    }
  }

  ngOnInit(): void {
    const nowUTC = new Date();
    this.currentYear = nowUTC.getUTCFullYear();
    this.currentMonth = nowUTC.getUTCMonth();
    this.fetchUtcOffset();
    this.loadInterviewData();
  }

  fetchUtcOffset(): void {
    const loginData: any = this.userService.getLoginData();
    const userID = this.selectedUser?.userID || loginData?.userID;
    
    if (userID) {
      this.companyService.getCompanyUser(userID).subscribe({
        next: (res: any) => {
          const newUtcOffset = res?.data?.utcOffset || '+00:00';
          if (this.utcOffset !== newUtcOffset) {
            this.utcOffset = newUtcOffset;
            this.updateCurrentDateInApiTimezone();
            if (!this.isLoadingData) {
              this.loadInterviewData();
            }
          } else if (!this.utcOffset || this.utcOffset === '+00:00') {
            this.utcOffset = newUtcOffset;
            this.updateCurrentDateInApiTimezone();
          }
        },
        error: () => {
          this.utcOffset = '+00:00';
          this.updateCurrentDateInApiTimezone();
        }
      });
    } else {
      this.updateCurrentDateInApiTimezone();
    }
  }

  updateCurrentDateInApiTimezone(): void {
   
    const nowUTC = new Date();
    const offsetMinutes = this.parseUtcOffsetToMinutes(this.utcOffset);
   
    const dateInApiTimezone = new Date(nowUTC.getTime() + (offsetMinutes * 60 * 1000));
    this.currentYear = dateInApiTimezone.getUTCFullYear();
    this.currentMonth = dateInApiTimezone.getUTCMonth();
    this.todayInApiTimezone = `${this.currentYear}-${String(this.currentMonth + 1).padStart(2, '0')}-${String(dateInApiTimezone.getUTCDate()).padStart(2, '0')}`;
  }

  loadInterviewData(): void {
    this.fetchData();
  }

  processAvailabilityData(): void {
    if (!this.availabilityData) {
      this.interviewCounts = [];
      return;
    }

    const counts: { [ date: string ]: { availableSlots: number; interviews: number } } = {};

    
    if (this.availabilityData.userAvailabilityDateTime) {
      this.availabilityData.userAvailabilityDateTime.forEach((dateItem: any) => {
        const dateStr = this.convertUtcDateToApiTimezone(dateItem.date);

        if (!counts[ dateStr ]) {
          counts[ dateStr ] = { availableSlots: 0, interviews: 0 };
        }

        if (dateItem.availabilityTimeDTO) {
          dateItem.availabilityTimeDTO.forEach((timeSlot: any) => {
            if (timeSlot.isInterviewScheduled) {
              counts[ dateStr ].interviews++;
            } else {
              counts[ dateStr ].availableSlots++;
            }
          });
        }
      });
    }

    
    if (this.availabilityData.userAvailabilityDayTime) {
     
      const lastDay = new Date(Date.UTC(this.currentYear, this.currentMonth + 1, 0));
      const daysInMonth = lastDay.getUTCDate();

      
      for (let day = 1; day <= daysInMonth; day++) {
       
        const dateInApiTz = new Date(Date.UTC(this.currentYear, this.currentMonth, day, 12, 0, 0, 0));
        const dayOfWeek = this.getDayOfWeekName(dateInApiTz.getUTCDay());
        const dateStr = `${this.currentYear}-${String(this.currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

        
        const dayAvailability = this.availabilityData.userAvailabilityDayTime.find((dayItem: any) => dayItem.day === dayOfWeek);

        if (dayAvailability && dayAvailability.availabilityTimeDTO) {
          if (!counts[ dateStr ]) {
            counts[ dateStr ] = { availableSlots: 0, interviews: 0 };
          }

          dayAvailability.availabilityTimeDTO.forEach((timeSlot: any) => {
            if (timeSlot.isInterviewScheduled) {
              counts[ dateStr ].interviews++;
            } else {
              counts[ dateStr ].availableSlots++;
            }
          });
        }
      }
    }

    
    this.interviewCounts = Object.keys(counts).map(dateStr => ({
      date: dateStr,
      availableSlots: counts[ dateStr ].availableSlots,
      interviews: counts[ dateStr ].interviews
    }));
  }

  getDayOfWeekName(dayIndex: number): string {
    const days = [ 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday' ];
    return days[ dayIndex ];
  }

  parseUtcOffsetToMinutes(utcOffset: string): number {
    if (!utcOffset) return 0;
    
    try {
      if (typeof utcOffset === 'string') {
        const match = utcOffset.match(/^([+-])(\d{1,2}):(\d{2})$/);
        if (match) {
          const [_, sign, hours, minutes] = match;
          const offsetMinutes = parseInt(hours) * 60 + parseInt(minutes);
          return sign === '-' ? -offsetMinutes : offsetMinutes;
        }
      }
      return 0;
    } catch (error) {
      return 0;
    }
  }

  convertUtcDateToApiTimezone(utcDateString: string): string {
    if (!utcDateString) return '';
    
    try {
      let utcDate: Date;
      
      if (utcDateString.includes('T') || utcDateString.includes('Z')) {
        utcDate = new Date(utcDateString);
      } else {
       
        const [year, month, day] = utcDateString.split('-').map(Number);
        utcDate = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
      }
      
     
      const offsetMinutes = this.parseUtcOffsetToMinutes(this.utcOffset);
      const dateInApiTimezone = new Date(utcDate.getTime() + (offsetMinutes * 60 * 1000));
      
      
      const year = dateInApiTimezone.getUTCFullYear();
      const month = String(dateInApiTimezone.getUTCMonth() + 1).padStart(2, '0');
      const day = String(dateInApiTimezone.getUTCDate()).padStart(2, '0');
      
      return `${year}-${month}-${day}`;
    } catch (error) {
      console.error('Error converting UTC date to API timezone:', error);
      return utcDateString;
    }
  }

  fetchData(): void {
    if (this.isLoadingData) {
      return;
    }
    
    this.isLoadingData = true;
    this.onStartLoading.emit();
    const loginData: any = this.userService.getLoginData();
    const companyID = loginData?.companyID;
    const userID = this.selectedUser?.userID || loginData?.userID;

    
    this.isInterviewerDashboard = !companyID && !!userID;

    if (companyID) {
      
      this.companyService.getInterviewCount(companyID, this.currentMonth + 1, this.currentYear).subscribe({
        next: (res) => {
          this.interviewCounts = res?.success && res?.data ? res.data : [];
          this.buildCalendar();
          this.isLoadingData = false;
          this.onFinishLoading.emit();
        },
        error: () => {
          this.interviewCounts = [];
          this.buildCalendar();
          this.isLoadingData = false;
          this.onFinishLoading.emit();
        }
      });
    } else if (userID) {
      
      this.interviewerService.getAvailabilityByUser().subscribe({
        next: (res: any) => {
          this.availabilityData = res?.data;
          this.processAvailabilityData();
          this.buildCalendar();
          this.isLoadingData = false;
          this.onFinishLoading.emit();
        },
        error: () => {
          this.availabilityData = null;
          this.interviewCounts = [];
          this.buildCalendar();
          this.isLoadingData = false;
          this.onFinishLoading.emit();
        }
      });
    } else {
      console.log('No companyID or userID available');
      this.interviewCounts = [];
      this.buildCalendar();
      this.isLoadingData = false;
      this.onFinishLoading.emit();
    }
  }

  buildCalendar(): void {
    const year = this.currentYear;
    const month = this.currentMonth;

    const firstDay = new Date(Date.UTC(year, month, 1, 12, 0, 0, 0));
    const lastDay = new Date(Date.UTC(year, month + 1, 0, 12, 0, 0, 0));
    const daysInMonth = lastDay.getUTCDate();
    
    let startDayOfWeek = firstDay.getUTCDay() - 1;
    if (startDayOfWeek < 0) startDayOfWeek = 6; 
    
    const prevMonth = month === 0 ? 11 : month - 1;
    const prevYear = month === 0 ? year - 1 : year;
    const prevMonthLastDay = new Date(Date.UTC(prevYear, prevMonth + 1, 0, 12, 0, 0, 0)).getUTCDate();
    
    const nextMonth = month === 11 ? 0 : month + 1;
    const nextYear = month === 11 ? year + 1 : year;
    
    const countMap: { [ date: string ]: { botCount: number; virtualCount: number; codingCount: number; availableSlots: number; interviews: number } } = {};
    this.interviewCounts.forEach((item: any) => {
      const dateStr = this.convertUtcDateToApiTimezone(item.date);
      
      if (countMap[ dateStr ]) {
        countMap[ dateStr ].botCount += (item.botCount || 0);
        countMap[ dateStr ].virtualCount += (item.virtualCount || 0);
        countMap[ dateStr ].codingCount += (item.codingCount || 0);
        countMap[ dateStr ].availableSlots += (item.availableSlots || 0);
        countMap[ dateStr ].interviews += (item.interviews || 0);
      } else {
        countMap[ dateStr ] = {
          botCount: item.botCount || 0,
          virtualCount: item.virtualCount || 0,
          codingCount: item.codingCount || 0,
          availableSlots: item.availableSlots || 0,
          interviews: item.interviews || 0
        };
      }
    });
    const calendar: CalendarDay[][] = [];
    let week: CalendarDay[] = [];
    let dayCounter = 1;
    
    for (let j = 0; j < 7; j++) {
      if (j < startDayOfWeek) {
        const dayNum = prevMonthLastDay - startDayOfWeek + j + 1;
        const dateObj = new Date(Date.UTC(prevYear, prevMonth, dayNum, 12, 0, 0, 0));
        const dateStr = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
        week.push({
          date: dateObj,
          botCount: 0,
          virtualCount: 0,
          codingCount: 0,
          availableSlots: 0,
          interviews: 0,
          isToday: this.isToday(dateStr),
        });
      } else {
        const dateObj = new Date(Date.UTC(year, month, dayCounter, 12, 0, 0, 0));
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayCounter).padStart(2, '0')}`;
        const counts = countMap[ dateStr ] || { botCount: 0, virtualCount: 0, codingCount: 0, availableSlots: 0, interviews: 0 };
        week.push({
          date: dateObj,
          botCount: counts.botCount,
          virtualCount: counts.virtualCount,
          codingCount: counts.codingCount,
          availableSlots: counts.availableSlots,
          interviews: counts.interviews,
          isToday: this.isToday(dateStr),
        });
        dayCounter++;
      }
    }
    calendar.push(week);
    
    let nextMonthDay = 1;
    while (dayCounter <= daysInMonth) {
      week = [];
      for (let j = 0; j < 7; j++) {
        if (dayCounter > daysInMonth) {
          const dateObj = new Date(Date.UTC(nextYear, nextMonth, nextMonthDay, 12, 0, 0, 0));
          const dateStr = `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}-${String(nextMonthDay).padStart(2, '0')}`;
          week.push({
            date: dateObj,
            botCount: 0,
            virtualCount: 0,
            codingCount: 0,
            availableSlots: 0,
            interviews: 0,
            isToday: this.isToday(dateStr),
          });
          nextMonthDay++;
        } else {
          const dateObj = new Date(Date.UTC(year, month, dayCounter, 12, 0, 0, 0));
          const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayCounter).padStart(2, '0')}`;
          const counts = countMap[ dateStr ] || { botCount: 0, virtualCount: 0, codingCount: 0, availableSlots: 0, interviews: 0 };
          week.push({
            date: dateObj,
            botCount: counts.botCount,
            virtualCount: counts.virtualCount,
            codingCount: counts.codingCount,
            availableSlots: counts.availableSlots,
            interviews: counts.interviews,
            isToday: this.isToday(dateStr),
          });
          dayCounter++;
        }
      }
      calendar.push(week);
    }
    this.calendar = calendar;
  }

  isToday(date: Date | string | null): boolean {
    if (!date) return false;
   
    const dateStr = typeof date === 'string' ? date : this.formatDateInApiTimezone(date);
    return dateStr === this.todayInApiTimezone;
  }

  formatDateInApiTimezone(date: Date): string {
   
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  isCurrentMonth(date: Date | null): boolean {
    if (!date) return false;
   
    return date.getUTCMonth() === this.currentMonth && date.getUTCFullYear() === this.currentYear;
  }

  prevMonth(): void {
    if (this.currentMonth === 0) {
      this.currentMonth = 11;
      this.currentYear--;
    } else {
      this.currentMonth--;
    }
    this.fetchData();
  }

  nextMonth(): void {
    if (this.currentMonth === 11) {
      this.currentMonth = 0;
      this.currentYear++;
    } else {
      this.currentMonth++;
    }
    this.fetchData();
  }

  getCurrentMonthYear(): string {
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return `${monthNames[ this.currentMonth ]} ${this.currentYear}`;
  }

  addAvailability(): void {
    this.router.navigate([ '/interviewer/set-availability' ]);
  }
}
