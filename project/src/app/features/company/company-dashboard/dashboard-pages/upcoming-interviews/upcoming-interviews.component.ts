import { Component, Input, OnInit } from '@angular/core';
import { PostJobService } from '../../../job-post/post-job.service';
import { UserService } from '../../../../../shared/services/user.service';
import { InterviewSchedule } from '../../../models/company.model';
import { Router } from '@angular/router';

interface ExtendedInterviewSchedule extends InterviewSchedule {
  localDateStr?: string;
  localStartTimeStr?: string;
  localEndTimeStr?: string;
  showJoinNow?: boolean;
  showReminder?: boolean;
  reminderText?: string;
}

@Component({
  selector: 'hb-upcoming-interviews',
  templateUrl: './upcoming-interviews.component.html',
  styleUrl: './upcoming-interviews.component.scss'
})
export class UpcomingInterviewsComponent implements OnInit {
  interviews: ExtendedInterviewSchedule[] = [];
  @Input() selectedUser: any = null;
  hoveredInterviewerIndex: { [key: string]: number } = {};
  private avatarColors = [
    '#22BD52', '#FF6B6B', '#4ECDC4', '#45B7D1', 
    '#8E44AD', '#E67E22', '#E74C3C', '#3498DB',
    '#2ECC71', '#F39C12', '#9B59B6', '#1ABC9C',
    '#34495E', '#E91E63', '#FF9800', '#607D8B'
  ];

  constructor(private postJobService: PostJobService, private userService: UserService, private router: Router) {}

  ngOnInit(): void {
    const loginData: any = this.userService.getLoginData();
    const companyID = loginData?.companyID;
    const userID = loginData?.userID;

    if (companyID && userID) {
      const today = new Date();
      const minDate = today.toISOString();
      const maxDate = new Date(today);
      maxDate.setMonth(today.getMonth() + 1);
      const maxDateString = maxDate.toISOString();

      const payload = {
        IsSpecialRound: false,
        bulkAction: '',
        candidateId: null,
        companyID: companyID,
        interviewRound: [],
        interviewStatus: ['InterviewScheduled'],
        interviewType: [],
        isJobSeekerProfileTab: false,
        isNoAccess: false,
        jobPostID: null,
        minDate: null,
        maxDate: null,
        pageOffSet: 1,
        pageSize: 1000000000,
        searchParameter: '',
        sortBy: false,
        userID: userID,
      };

      this.postJobService.getinterviewsforcompany(payload).subscribe({
        next: (res) => {
          if (res?.success && res?.data?.interviewSearchData) {
            this.interviews = res.data.interviewSearchData.map((interview: any) => {
              const status = this.getInterviewStatus(interview);
              const localDateTime = this.convertToLocalDateTime(interview.inteviewDate, interview.startTime, interview.endTime);

              return {
                ...interview,
                ...status,
                localDateStr: localDateTime.localDateStr,
                localStartTimeStr: localDateTime.localStartTimeStr,
                localEndTimeStr: localDateTime.localEndTimeStr
              };
            });
          }
        },
        error: (err) => {
          // Optionally handle error
        }
      });
    }
  }

  getInterviewStatus(interview: any) {
    const interviewDateUtc = new Date(interview.inteviewDate);
    const parseTime = (timeStr: string) => {
      if (!timeStr) return null;
      const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
      if (!match) return null;
      let hour = parseInt(match[1], 10);
      let minute = parseInt(match[2], 10);
      const period = match[3];
      if (period.toUpperCase() === 'PM' && hour !== 12) hour += 12;
      if (period.toUpperCase() === 'AM' && hour === 12) hour = 0;
      return { hour, minute };
    };

    const start = parseTime(interview.startTime);
    const end = parseTime(interview.endTime);

    let startUtc = new Date(interviewDateUtc);
    let endUtc = new Date(interviewDateUtc);
    if (start) startUtc.setUTCHours(start.hour, start.minute, 0, 0);
    if (end) endUtc.setUTCHours(end.hour, end.minute, 0, 0);

    const startLocal = new Date(startUtc.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const endLocal = new Date(endUtc.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const nowLocal = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));

    const msToStart = startLocal.getTime() - nowLocal.getTime();
    const msToEnd = endLocal.getTime() - nowLocal.getTime();

    const showJoinNow = !!interview.joinLink && msToEnd > 0;
    const showReminder =
    !!interview.joinLink &&
    msToStart > 0 &&
    msToStart <= 60 * 60 * 1000;
  
  let reminderText = '';
  if (showReminder) {
    const totalMinutes = Math.ceil(msToStart / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;  
    if (hours === 1 && minutes === 0) {
      reminderText = `Starts in 1 hour`;
    } else {
      reminderText = `Starts in ${minutes} minute${minutes !== 1 ? 's' : ''}`;
    }
  }
  

    return { showJoinNow, showReminder, reminderText };
  }

  convertToLocalDateTime(dateStr: string, startTimeStr: string, endTimeStr: string) {
    const dateUtc = new Date(dateStr);

    const parseTime = (timeStr: string) => {
      // Check if time is already in 24-hour format (no AM/PM)
      const is24Hour = !timeStr?.match(/(AM|PM)/i);
      
      if (is24Hour) {
        // Already in 24-hour format, just parse hours and minutes
        const match = timeStr?.match(/(\d+):(\d+)/);
        if (match) {
          return {
            hour: parseInt(match[1], 10),
            minute: parseInt(match[2], 10)
          };
        }
      } else {
        // Convert from 12-hour to 24-hour format
        const match = timeStr?.match(/(\d+):(\d+)\s*(AM|PM)/i);
        if (match) {
          let hour = parseInt(match[1], 10);
          const minute = parseInt(match[2], 10);
          const period = match[3];
          
          if (period.toUpperCase() === 'PM' && hour !== 12) hour += 12;
          if (period.toUpperCase() === 'AM' && hour === 12) hour = 0;
          
          return { hour, minute };
        }
      }
      
      return { hour: 0, minute: 0 };
    };

    const start = parseTime(startTimeStr);
    const end = parseTime(endTimeStr);

    const utcStart = new Date(dateUtc);
    const utcEnd = new Date(dateUtc);
    utcStart.setUTCHours(start.hour, start.minute, 0, 0);
    utcEnd.setUTCHours(end.hour, end.minute, 0, 0);

    const localStart = new Date(utcStart.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const localEnd = new Date(utcEnd.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));

    const localDateStr = localStart.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    
    // Always display in 24-hour format
    const localStartTimeStr = localStart.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });
    const localEndTimeStr = localEnd.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });

    return { localDateStr, localStartTimeStr, localEndTimeStr };
  }

  redirectToInterviewer(interviewer: any) {
    if (interviewer?.userID && interviewer.userID !== 0) {
      this.router.navigateByUrl(`company/interviewer-profile/${interviewer.userID}`);
    } else {
      console.warn('Invalid or missing userID');
    }
  }

  onViewAll() {
    this.router.navigateByUrl('/company/interviews');
  }

  getStatusClass(status: string | null): string {
    if (!status) return 'status-default';

    const statusLower = status.toLowerCase();

    if (statusLower.includes('rejected') || statusLower.includes('declined')) {
      return 'status-rejected';
    } else if (statusLower.includes('completed') || statusLower.includes('finished')) {
      return 'status-completed';
    } else if (statusLower.includes('no show') || statusLower.includes('absent')) {
      return 'status-no-show';
    } else if (statusLower.includes('scheduled') || statusLower.includes('upcoming')) {
      return 'status-scheduled';
    } else if (statusLower.includes('in progress') || statusLower.includes('ongoing')) {
      return 'status-in-progress';
    } else if (statusLower.includes('cancelled')) {
      return 'status-cancelled';
    } else {
      return 'status-default';
    }
  }
  getInitials(user: any): string {
    if (!user?.name) return '?';
    const names = user.name.trim().split(' ');
    if (names.length >= 2) {
      return (names[0].charAt(0) + names[names.length - 1].charAt(0)).toUpperCase();
    }
    return names[0].charAt(0).toUpperCase();
  }

  getAvatarColor(user: any): string {
    const index = user?.userID ? user.userID % this.avatarColors.length : 0;
    return this.avatarColors[index];
  }

  isDummyPhoto(photoUrl: string | null | undefined): boolean {
    return !photoUrl || 
           photoUrl.includes('dummy') || 
           photoUrl.includes('default') ||
           photoUrl === 'null' ||
           photoUrl === 'undefined';
  }

  getVisibleInterviewers(interviewers: any[], maxVisible: number = 4): any[] {
    return interviewers.slice(0, maxVisible);
  }

  getRemainingCount(interviewers: any[], maxVisible: number = 4): number {
    return Math.max(0, interviewers.length - maxVisible);
  }

  onInterviewerMouseEnter(interviewId: string, index: number): void {
    this.hoveredInterviewerIndex[interviewId] = index;
  }

  onInterviewerMouseLeave(interviewId: string): void {
    this.hoveredInterviewerIndex[interviewId] = -1;
  }

  getAvatarStyle(interviewId: string, index: number, baseSize: number = 24): any {
    const isHovered = this.hoveredInterviewerIndex[interviewId] === index;
    const isExpanded = this.hoveredInterviewerIndex[interviewId] !== -1 && this.hoveredInterviewerIndex[interviewId] !== index;
    
    return {
      'width.px': isHovered ? baseSize * 1.2 : baseSize,
      'height.px': isHovered ? baseSize * 1.2 : baseSize,
      'margin-left.px': index > 0 ? (isHovered ? -8 : -12) : 0,
      'z-index': isHovered ? 10 : (isExpanded ? 1 : 5),
      'opacity': isExpanded ? 0.6 : 1,
      'transition': 'all 0.3s ease',
      'cursor': 'pointer'
    };
  }

  getTooltipText(user: any): string {
    let text = user.name || 'Unknown User';
    if (user.userType === 'Client') {
      text += ' (client)';
    }
    return text;
  }
}
