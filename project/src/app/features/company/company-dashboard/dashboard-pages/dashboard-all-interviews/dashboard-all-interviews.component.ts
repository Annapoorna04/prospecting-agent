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
  currentMonth: number = 0;
  currentYear: number = 0;
  today: Date = new Date();
  interviewCounts: any[] = [];
  availabilityData: any = null;
  isInterviewerDashboard: boolean = false;

  constructor(
    private router: Router,
    private companyService: CompanyService,
    private userService: UserService,
    private interviewerService: InterviewerService
  ) { }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes[ 'dateFilterParams' ] || changes[ 'selectedUser' ]) {
      this.loadInterviewData();
    }
  }

  ngOnInit(): void {
    const now = new Date();
    this.currentMonth = now.getMonth();
    this.currentYear = now.getFullYear();
    this.loadInterviewData();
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

    // Process specific date availability
    if (this.availabilityData.userAvailabilityDateTime) {
      this.availabilityData.userAvailabilityDateTime.forEach((dateItem: any) => {
        const date = new Date(dateItem.date);
        const dateStr = date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');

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

    // Process weekly recurring availability
    if (this.availabilityData.userAvailabilityDayTime) {
      const currentDate = new Date(this.currentYear, this.currentMonth, 1);
      const lastDay = new Date(this.currentYear, this.currentMonth + 1, 0);

      // Generate all dates in the current month
      for (let day = 1; day <= lastDay.getDate(); day++) {
        const date = new Date(this.currentYear, this.currentMonth, day);
        const dayOfWeek = this.getDayOfWeekName(date.getDay());
        const dateStr = date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');

        // Find matching day in weekly availability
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

    // Convert to array format for compatibility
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

  fetchData(): void {
    this.onStartLoading.emit();
    const loginData: any = this.userService.getLoginData();
    const companyID = loginData?.companyID;
    const userID = this.selectedUser?.userID || loginData?.userID;

    // Set flag to determine if this is interviewer dashboard
    this.isInterviewerDashboard = !companyID && !!userID;

    if (companyID) {
      // Company user - use company service
      this.companyService.getInterviewCount(companyID, this.currentMonth + 1, this.currentYear).subscribe({
        next: (res) => {
          this.interviewCounts = res?.success && res?.data ? res.data : [];
          this.buildCalendar();
          this.onFinishLoading.emit();
        },
        error: () => {
          this.interviewCounts = [];
          this.buildCalendar();
          this.onFinishLoading.emit();
        }
      });
    } else if (userID) {
      // Interviewer user - get availability data and process it
      this.interviewerService.getAvailabilityByUser().subscribe({
        next: (res: any) => {
          this.availabilityData = res?.data;
          this.processAvailabilityData();
          this.buildCalendar();
          this.onFinishLoading.emit();
        },
        error: () => {
          this.availabilityData = null;
          this.interviewCounts = [];
          this.buildCalendar();
          this.onFinishLoading.emit();
        }
      });
    } else {
      console.log('No companyID or userID available');
      this.interviewCounts = [];
      this.buildCalendar();
      this.onFinishLoading.emit();
    }
  }

  buildCalendar(): void {
    const year = this.currentYear;
    const month = this.currentMonth;
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    // Calculate the day of the week for the first day (Monday = 0, Sunday = 6)
    let startDayOfWeek = firstDay.getDay() - 1;
    if (startDayOfWeek < 0) startDayOfWeek = 6; // Sunday correction
    // Previous month
    const prevMonth = month === 0 ? 11 : month - 1;
    const prevYear = month === 0 ? year - 1 : year;
    const prevMonthLastDay = new Date(prevYear, prevMonth + 1, 0).getDate();
    // Next month
    const nextMonth = month === 11 ? 0 : month + 1;
    const nextYear = month === 11 ? year + 1 : year;
    // Map interview counts by date (YYYY-MM-DD)
    const countMap: { [ date: string ]: { botCount: number; virtualCount: number; codingCount: number; availableSlots: number; interviews: number } } = {};
    this.interviewCounts.forEach((item: any) => {
      const dateObj = new Date(item.date);
      const dateStr = dateObj.getFullYear() + '-' + String(dateObj.getMonth() + 1).padStart(2, '0') + '-' + String(dateObj.getDate()).padStart(2, '0');
      countMap[ dateStr ] = {
        botCount: item.botCount || 0,
        virtualCount: item.virtualCount || 0,
        codingCount: item.codingCount || 0,
        availableSlots: item.availableSlots || 0,
        interviews: item.interviews || 0
      };
    });
    const calendar: CalendarDay[][] = [];
    let week: CalendarDay[] = [];
    let dayCounter = 1;
    // Fill first week with previous month days if needed
    for (let j = 0; j < 7; j++) {
      if (j < startDayOfWeek) {
        const dateObj = new Date(prevYear, prevMonth, prevMonthLastDay - startDayOfWeek + j + 1);
        week.push({
          date: dateObj,
          botCount: 0,
          virtualCount: 0,
          codingCount: 0,
          availableSlots: 0,
          interviews: 0,
          isToday: this.isToday(dateObj),
        });
      } else {
        const dateObj = new Date(year, month, dayCounter);
        const dateStr = dateObj.getFullYear() + '-' + String(dateObj.getMonth() + 1).padStart(2, '0') + '-' + String(dateObj.getDate()).padStart(2, '0');
        const counts = countMap[ dateStr ] || { botCount: 0, virtualCount: 0, codingCount: 0, availableSlots: 0, interviews: 0 };
        week.push({
          date: dateObj,
          botCount: counts.botCount,
          virtualCount: counts.virtualCount,
          codingCount: counts.codingCount,
          availableSlots: counts.availableSlots,
          interviews: counts.interviews,
          isToday: this.isToday(dateObj),
        });
        dayCounter++;
      }
    }
    calendar.push(week);
    // Fill the rest of the weeks
    let nextMonthDay = 1;
    while (dayCounter <= daysInMonth) {
      week = [];
      for (let j = 0; j < 7; j++) {
        if (dayCounter > daysInMonth) {
          // Next month days
          const dateObj = new Date(nextYear, nextMonth, nextMonthDay);
          week.push({
            date: dateObj,
            botCount: 0,
            virtualCount: 0,
            codingCount: 0,
            availableSlots: 0,
            interviews: 0,
            isToday: this.isToday(dateObj),
          });
          nextMonthDay++;
        } else {
          const dateObj = new Date(year, month, dayCounter);
          const dateStr = dateObj.getFullYear() + '-' + String(dateObj.getMonth() + 1).padStart(2, '0') + '-' + String(dateObj.getDate()).padStart(2, '0');
          const counts = countMap[ dateStr ] || { botCount: 0, virtualCount: 0, codingCount: 0, availableSlots: 0, interviews: 0 };
          week.push({
            date: dateObj,
            botCount: counts.botCount,
            virtualCount: counts.virtualCount,
            codingCount: counts.codingCount,
            availableSlots: counts.availableSlots,
            interviews: counts.interviews,
            isToday: this.isToday(dateObj),
          });
          dayCounter++;
        }
      }
      calendar.push(week);
    }
    this.calendar = calendar;
  }

  isToday(date: Date | null): boolean {
    if (!date) return false;
    const today = this.today;
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  }

  isCurrentMonth(date: Date | null): boolean {
    if (!date) return false;
    return date.getMonth() === this.currentMonth && date.getFullYear() === this.currentYear;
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
