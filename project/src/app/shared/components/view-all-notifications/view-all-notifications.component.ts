import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { collection, doc, Firestore, onSnapshot, updateDoc } from '@angular/fire/firestore';
import { Messaging, onMessage } from '@angular/fire/messaging';

@Component({
  selector: 'hb-view-all-notifications',
  templateUrl: './view-all-notifications.component.html',
  styleUrl: './view-all-notifications.component.scss'
})
export class ViewAllNotificationsComponent implements OnInit {
  message$: Observable<any> = new Observable<any>();
  activeTab: string = 'jobs';
  allNotification: any[] = [];
  selectedNotifications: any;
  notificationCategory: number = 0;
  markAs = [{ name: 'Read' }, { name: 'Unread' }];
  selectedMaskasAction: string = '';
  isAllNotificationsSelected: boolean = false;
  loggedInUser: any;
  private firestore: Firestore = inject(Firestore);

  // New properties for search and filtering
  searchTerm: string = '';
  dateRange: any = null;
  markAllAsRead: boolean = false;
  currentPage: number = 1;
  pageSize: number = 10;

  constructor(
    private router: Router,
    private msg: Messaging
  ) {
    // Get logged in user data from localStorage
    let loginData: any = JSON.parse(localStorage.getItem('loginData') || '{}');
    this.loggedInUser = loginData;
  }

  ngOnInit(): void {
    this.getNotifications();
  }

  getNotifications() {
    this.message$ = new Observable((sub) => onMessage(this.msg, (msg: any) =>
      sub.next(msg))).pipe(
        tap((msg) => {
        })
      );
    const userProfileCollection = collection(this.firestore, 'notifications');
    let loginData: any = JSON.parse(localStorage.getItem('loginData') || '{}');
    let loggedInUserID = loginData?.companyID ? loginData?.userID : loginData?.user?.userID;
    
    onSnapshot(userProfileCollection, (snapshot: any) => {
      // Clear existing notifications first
      this.allNotification = [];
      
      snapshot.docs.forEach((doc: any) => {
        const data = doc.data();
        if (data.UserId == loggedInUserID) {
          data.id = doc.id;
          this.allNotification.push(data);
        }
      });

      // Sort notifications by time (newest first)
      this.allNotification.sort((a, b) => {
        const timeA = a.NotificationTime?.seconds || 0;
        const timeB = b.NotificationTime?.seconds || 0;
        return timeB - timeA;
      });
    });

    onMessage(this.msg, (payload: any) => {
    });
  }

  formatNotificationDateTime(timestamp: { seconds: number, nanoseconds: number }) {
    if (!timestamp || !timestamp.seconds) {
      return '';
    }

    const notificationTime = new Date(timestamp.seconds * 1000);
    
    // Format date: "23 July,2025" (no space before year)
    const day = notificationTime.getDate();
    const month = notificationTime.toLocaleDateString('en-US', { month: 'long' });
    const year = notificationTime.getFullYear();
    const formattedDate = `${day} ${month},${year}`;
    
    // Format time: "22:00"
    const timeOptions: Intl.DateTimeFormatOptions = { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    };
    const formattedTime = notificationTime.toLocaleTimeString('en-US', timeOptions);
    
    // Combine: "23 July,2025 | 22:00"
    return `${formattedDate} | ${formattedTime}`;
  }

  formatNotificationDate(timestamp: { seconds: number, nanoseconds: number }) {
    if (!timestamp || !timestamp.seconds) {
      return '';
    }

    const notificationTime = new Date(timestamp.seconds * 1000);
    
    // Format date only: "23 July, 2025"
    const day = notificationTime.getDate();
    const month = notificationTime.toLocaleDateString('en-US', { month: 'long' });
    const year = notificationTime.getFullYear();
    const formattedDate = `${day} ${month}, ${year}`;
    
    return formattedDate;
  }

  getNotificationTitle(notification: any): string {
    if (notification.CategoryId === 1) {
      return 'Ebot interview scheduled';
    } else if (notification.CategoryId === 3) {
      if (notification.Message?.toLowerCase().includes('applied')) {
        return 'Jobseeker Applied';
      } else if (notification.Message?.toLowerCase().includes('shortlisted')) {
        return 'Candidate Shortlisted';
      } else if (notification.Message?.toLowerCase().includes('rejected')) {
        return 'Application Rejected';
      }
      return notification.JobTitle || 'Job Notification';
    } else if (notification.CategoryId === 4) {
      if (notification.Message?.toLowerCase().includes('success')) {
        return 'Payment Successful';
      } else if (notification.Message?.toLowerCase().includes('failed')) {
        return 'Payment Failed';
      }
      return 'Payment Notification';
    }
    return 'Notification';
  }

  onNotificationClick(notificationData: any) {
    if (!notificationData.IsSeen) {
      this.handleNotificationClick(notificationData.id, notificationData);
      // Update checkbox state after marking notification as read
      this.updateCheckboxState();
    }
    if(notificationData?.RedirectID > 0){
      if (notificationData.CategoryId === 1) {
        if (this.loggedInUser?.userType == 'CANDIDATE') {
          if(notificationData.Message.toLowerCase().includes('shortlisted')){
            this.router.navigateByUrl(`/jobseeker/view-job-details/${notificationData.RedirectID}`)
          } else {
            this.router.navigateByUrl(`/jobseeker/view-interview/${notificationData.RedirectID}`)
          }
        } else if (this.loggedInUser?.userType == 'EXTERNAL_INTERVIEWER') {
          this.router.navigateByUrl(`/interviewer/view-interview/${notificationData.RedirectID}`)
        } else {
          this.router.navigateByUrl(`/company/view-interview/${notificationData.RedirectID}`)
        }
      } else if (notificationData.CategoryId === 3) {
        if (notificationData.Message.toLowerCase().includes('shortlisted')) {
          this.redirectToJobseeker(notificationData);
        } else if (this.loggedInUser?.userType == 'CANDIDATE') {
          this.router.navigateByUrl(`/jobseeker/view-job-details/${notificationData.RedirectID}`)
        } else if (this.loggedInUser?.userType == 'EXTERNAL_INTERVIEWER') {
  
        } else{
          if(notificationData.Message === 'A candidate has applied for the job.'){
            this.router.navigateByUrl(`/company/jobs/view-jobs/${notificationData.RedirectID}?activeTab=1`)
          } else {
            this.router.navigateByUrl(`/company/jobs/view-jobs/${notificationData.RedirectID}`)
          }

        }
      } else if(notificationData.CategoryId === 4 && (this.loggedInUser?.userType == 'COMPANY_USER' || this.loggedInUser?.userType == 'COMPANY_ADMIN')){
        this.router.navigateByUrl(`/company/credit-point`)
      }
    }
  }

  async handleNotificationClick(id: any, notificationData: any, isSeen: boolean = true) {
    try {
      this.allNotification = this.allNotification.filter(data => data.id != id)
      const notificationDoc = doc(this.firestore, 'notifications', id);
      await updateDoc(notificationDoc, { IsSeen: isSeen ? true : false });
    } catch (error) {
      console.error('Error updating notification:', error);
    }
  }

  onCheckbox(event: any, category: number) {
    let isSeen = event.value == 'Read' ? true : false;
    if (this.selectedNotifications) {
      this.selectedNotifications.forEach((notification: any) => {
        this.handleNotificationClick(notification.id, notification, isSeen);
      })
      this.selectedNotifications = null;
      this.isAllNotificationsSelected = false;
      
      // Update checkbox state after bulk operations
      this.updateCheckboxState();
    }
  }

  selectAllNotifications() {
    if(this.isAllNotificationsSelected)
      this.selectedNotifications = this.getNotificationsByCategory(this.getCategoryIdFromTab());
    else
      this.selectedNotifications = [];
  }

  getNotificationCount(category: number) {
    if (category == 0) {
      return this.allNotification.filter(notification => !notification?.IsSeen)?.length;
    } else {
      const count = this.allNotification.filter(notification => notification.CategoryId == category)?.length;
      return count;
    }
  }

  getUnreadNotificationCount(category: number) {
    if (category == 0) {
      return this.allNotification.filter(notification => !notification?.IsSeen)?.length;
    } else {
      return this.allNotification.filter(notification => !notification?.IsSeen && notification.CategoryId == category)?.length;
    }
  }

  setActiveTab(tab: string) {
    this.activeTab = tab;
    this.currentPage = 1; // Reset to first page when changing tabs
    
    // Update checkbox state based on new tab
    this.updateCheckboxState();
  }

  getNotificationsByCategory(categoryId: number): any[] {
    return this.allNotification.filter(notification => notification.CategoryId === categoryId);
  }

  getCategoryIdFromTab(): number {
    switch (this.activeTab) {
      case 'jobs':
        return 3;
      case 'interviews':
        return 1;
      case 'payments':
        return 4;
      default:
        return 3;
    }
  }

  // New methods for search and filtering
  onSearchChange() {
    this.currentPage = 1; // Reset to first page when searching
  }

  onDateRangeChange() {
    this.currentPage = 1; // Reset to first page when changing date range
  }

  onMarkAllAsRead() {
    const categoryId = this.getCategoryIdFromTab();
    const notifications = this.getFilteredNotifications(categoryId);
    
    notifications.forEach(notification => {
      if (!notification.IsSeen) {
        this.handleNotificationClick(notification.id, notification, true);
      }
    });
    
    // Update checkbox state after marking notifications as read
    this.updateCheckboxState();
  }

  /**
   * Check if the mark all as read checkbox should be disabled
   * @returns true if there are no unread notifications in current tab
   */
  isMarkAllAsReadDisabled(): boolean {
    const categoryId = this.getCategoryIdFromTab();
    return this.getUnreadNotificationCount(categoryId) === 0;
  }

  /**
   * Update checkbox state based on current tab's unread notifications
   * This ensures the checkbox reflects the current state accurately
   */
  updateCheckboxState(): void {
    const categoryId = this.getCategoryIdFromTab();
    const unreadCount = this.getUnreadNotificationCount(categoryId);
    
    // If no unread notifications, uncheck the checkbox
    if (unreadCount === 0) {
      this.markAllAsRead = false;
    }
  }

     onPageChange(page: number) {
     this.currentPage = page;
   }

   getTotalPages(): number {
     const totalItems = this.getFilteredNotifications(this.getCategoryIdFromTab()).length;
     return Math.ceil(totalItems / this.pageSize);
   }

  getFilteredNotifications(categoryId: number): any[] {
    let filtered = this.getNotificationsByCategory(categoryId);

    // Apply search filter
    if (this.searchTerm.trim()) {
      filtered = filtered.filter(notification => 
        notification.Message?.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        notification.JobTitle?.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        this.getNotificationTitle(notification).toLowerCase().includes(this.searchTerm.toLowerCase())
      );
    }

    // Apply date range filter
    if (this.dateRange && this.dateRange[0] && this.dateRange[1]) {
      const startDate = new Date(this.dateRange[0]);
      const endDate = new Date(this.dateRange[1]);
      endDate.setHours(23, 59, 59, 999); // Set to end of day

      filtered = filtered.filter(notification => {
        if (!notification.NotificationTime?.seconds) return false;
        const notificationDate = new Date(notification.NotificationTime.seconds * 1000);
        return notificationDate >= startDate && notificationDate <= endDate;
      });
    }

    return filtered;
  }

  getPaginatedNotifications(categoryId: number): any[] {
    const filtered = this.getFilteredNotifications(categoryId);
    const startIndex = (this.currentPage - 1) * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    return filtered.slice(startIndex, endIndex);
  }

  redirectToJobseeker(notificationData: any) {
    const message = notificationData.Message;
    const candidateStart = message.indexOf("Candidate ") + "Candidate ".length;
    const candidateEnd = message.indexOf(" has been shortlisted");
    const jobCodeStart = message.indexOf("Job Code:") + "Job Code:".length;
    const jobCodeEnd = message.indexOf(".", jobCodeStart);
    const jobCode = message.substring(jobCodeStart, jobCodeEnd).trim();
    const candidateNameWithEmail = message.substring(candidateStart, candidateEnd).trim();
    const startIndex = candidateNameWithEmail.indexOf('(');
    const endIndex = candidateNameWithEmail.indexOf(')');
    let candicateEmail = '';
    if (startIndex !== -1 && endIndex !== -1) {
      candicateEmail = candidateNameWithEmail.substring(startIndex + 1, endIndex).trim();
    }
    this.router.navigateByUrl(`/company/jobs/view-jobs/${notificationData.RedirectID}?activeTab=1&jobPosCode=${jobCode}&searchParameter=${candicateEmail}`)
  }

  goBack() {
    this.router.navigate(['/home']);
  }
}
