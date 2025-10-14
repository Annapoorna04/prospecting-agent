import { Component, OnInit, Input, OnChanges, SimpleChanges, Output, EventEmitter } from '@angular/core';
import { CompanyService } from '../../../services/company.service';
import { UserService } from '../../../../../shared/services/user.service';

interface CalendarDay {
  date: Date | null;
  botCount: number;
  virtualCount: number;
  codingCount: number;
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

  constructor(private companyService: CompanyService, private userService: UserService) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['dateFilterParams'] || changes['selectedUser']) {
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

  fetchData(): void {
    this.onStartLoading.emit();
    const loginData: any = this.userService.getLoginData();
    const companyID = loginData?.companyID;
    if (companyID) {
      // Add date filtering parameters if available
      const params: any = {
        companyID,
        month: this.currentMonth + 1, // Month is 0-based in JS, but API expects 1-based
        year: this.currentYear
      };
      
      if (this.dateFilterParams?.startDate && this.dateFilterParams?.endDate) {
        params.startDate = this.dateFilterParams.startDate;
        params.endDate = this.dateFilterParams.endDate;
      }
      
      if (this.selectedUser?.userID) {
        params.selectedUserID = this.selectedUser.userID;
      }
      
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
    } else {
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
    const countMap: { [date: string]: { botCount: number; virtualCount: number; codingCount: number } } = {};
    this.interviewCounts.forEach((item: any) => {
      const dateObj = new Date(item.date);
      const dateStr = dateObj.getFullYear() + '-' + String(dateObj.getMonth() + 1).padStart(2, '0') + '-' + String(dateObj.getDate()).padStart(2, '0');
      countMap[dateStr] = {
        botCount: item.botCount,
        virtualCount: item.virtualCount,
        codingCount: item.codingCount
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
          isToday: this.isToday(dateObj),
        });
      } else {
        const dateObj = new Date(year, month, dayCounter);
        const dateStr = dateObj.getFullYear() + '-' + String(dateObj.getMonth() + 1).padStart(2, '0') + '-' + String(dateObj.getDate()).padStart(2, '0');
        const counts = countMap[dateStr] || { botCount: 0, virtualCount: 0, codingCount: 0 };
        week.push({
          date: dateObj,
          botCount: counts.botCount,
          virtualCount: counts.virtualCount,
          codingCount: counts.codingCount,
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
            isToday: this.isToday(dateObj),
          });
          nextMonthDay++;
        } else {
          const dateObj = new Date(year, month, dayCounter);
          const dateStr = dateObj.getFullYear() + '-' + String(dateObj.getMonth() + 1).padStart(2, '0') + '-' + String(dateObj.getDate()).padStart(2, '0');
          const counts = countMap[dateStr] || { botCount: 0, virtualCount: 0, codingCount: 0 };
          week.push({
            date: dateObj,
            botCount: counts.botCount,
            virtualCount: counts.virtualCount,
            codingCount: counts.codingCount,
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
    return `${monthNames[this.currentMonth]} ${this.currentYear}`;
  }
}
