import { ChangeDetectorRef, Component, Inject, PLATFORM_ID, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ConfirmationService, MessageService } from 'primeng/api';
import { Panel } from 'primeng/panel';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { UserService } from '../../../shared/services/user.service';
import { PostJobService } from '../../company/job-post/post-job.service';
import { SuperAdminServiceService } from '../super-admin-service.service';
import { ActivatedRoute, Router } from '@angular/router';
import { PaymentService } from '../../company/services/payment.service';
import { CommonService } from '../../../shared/services/common.service';
import { AvailabilityService } from '../../../shared/components/weekly-hours/weekly-hour.service';
import { isPlatformBrowser } from '@angular/common';
import moment from "moment";

interface IFreelancerCardData {
  paidAmount: number
  pendingApproval: number
  pendingCredits: number
  totalEarned: number
  totalFreelancers: number
}

@Component({
  selector: 'hb-super-admin-freelancers',
  templateUrl: './super-admin-freelancers.component.html',
  styleUrl: './super-admin-freelancers.component.scss'
})
export class SuperAdminFreelancersComponent {

  @ViewChild('toggleablePanel5') toggleablePanel5: Panel | any;
  @ViewChild('toggleablePanel7') toggleablePanel7: Panel | any;
  @ViewChild('toggleablePanel8') toggleablePanel8: Panel | any;
  @ViewChild('toggleablePanel9') toggleablePanel9: Panel | any;

  user: any
  deactivationConfirmed: boolean = false;
  isScreenSizeGreaterThan500: boolean = false;
  selectedDate: { label: string }[] = [
    { label: 'Last 7 days' },
    { label: 'Last 30 days' },
    { label: 'Last 3 months' },
    { label: 'Last 6 months' },
    { label: 'Last 12 months' },
  ];
  rejectReason: string = ''
  deactiveConfirmation: boolean = false;
  associateCompaniesPopup: boolean = false;
  selectedFreelancer: any;
  interviewerStatus: any[] = []
  activeStatus: any[] = [
    { label: 'Active', count: 0 },
    { label: 'In Active', count: 0 },
  ]
  approvalStatus: any[] = [
    { label: 'Pending', status: 'ApprovalPending', count: 0 },
    { label: 'Approved', status: 'Approved', count: 0 },
    { label: 'Rejected', status: 'Rejected', count: 0 },
  ];
  cardData: IFreelancerCardData = {
    paidAmount: 0,
    pendingApproval: 0,
    pendingCredits: 0,
    totalEarned: 0,
    totalFreelancers: 0
  }
  rejectMessageBox: boolean = false;
  selectedStatus: string | null = null;
  showInterviewStatusPopup: boolean = false;
  showCodingTestDialog: boolean = false;
  showVirtualInterviewDialog: boolean = false;
  codingTestStartTime: Date | null = null;
  codingTestDifficulty: string = 'Medium';
  virtualInterviewStartTime: Date | null = null;
  virtualInterviewDuration: number = 60;
  availableInterviewers: any[] = [];
  selectedInterviewerIDs: number[] = [];
  isLoadingInterviewers: boolean = false;
  difficultyLevels: { label: string, value: string }[] = [
    { label: 'Easy', value: 'Easy' },
    { label: 'Medium', value: 'Medium' },
    { label: 'Hard', value: 'Hard' }
  ];

  currentDate: Date = new Date();

  images = {
    dummy: `/assets/app-images/dummy-user.png`,
    nodata: `/assets/app-images/nodata.png`,
    user: `/assets/app-images/userimage-new.png`,
  };

  approveMenu: any = {
    label: 'Approve',
    svg: `<svg width="20" height="20" viewBox="3 3 18 18" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="SVGRepo_bgCarrier" stroke-width="0"></g><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"></g><g id="SVGRepo_iconCarrier"> <path d="M4.89163 13.2687L9.16582 17.5427L18.7085 8" stroke="#22BD52" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"></path> </g></svg>`,
  }

  rejectMenu: any = {
    label: 'Reject',
    svg: `<svg width="20" height="20" viewBox="4 4 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" stroke="#ff0000"><g id="SVGRepo_bgCarrier" stroke-width="0"></g><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"></g><g id="SVGRepo_iconCarrier"> <path d="M6.99486 7.00636C6.60433 7.39689 6.60433 8.03005 6.99486 8.42058L10.58 12.0057L6.99486 15.5909C6.60433 15.9814 6.60433 16.6146 6.99486 17.0051C7.38538 17.3956 8.01855 17.3956 8.40907 17.0051L11.9942 13.4199L15.5794 17.0051C15.9699 17.3956 16.6031 17.3956 16.9936 17.0051C17.3841 16.6146 17.3841 15.9814 16.9936 15.5909L13.4084 12.0057L16.9936 8.42059C17.3841 8.03007 17.3841 7.3969 16.9936 7.00638C16.603 6.61585 15.9699 6.61585 15.5794 7.00638L11.9942 10.5915L8.40907 7.00636C8.01855 6.61584 7.38538 6.61584 6.99486 7.00636Z" fill="#ff0000"></path> </g></svg>`,
  }
  items: any[] = [
    {
      label: 'status',
      svg: `<svg width="22" height="22" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g clip-path="url(#clip0_14333_40553)">
      <path d="M5.13341 3.66663C5.5224 3.66663 5.89545 3.82115 6.1705 4.0962C6.44556 4.37126 6.60008 4.74431 6.60008 5.13329C6.60008 5.52228 6.44556 5.89533 6.1705 6.17038C5.89545 6.44544 5.5224 6.59996 5.13341 6.59996C4.74443 6.59996 4.37138 6.44544 4.09632 6.17038C3.82127 5.89533 3.66675 5.52228 3.66675 5.13329C3.66675 4.74431 3.82127 4.37126 4.09632 4.0962C4.37138 3.82115 4.74443 3.66663 5.13341 3.66663Z" stroke="#22BD52" stroke-width="1.46667"/>
      <path d="M16.8667 0.733276H5.1334C3.96645 0.733276 2.84729 1.19685 2.02213 2.02201C1.19697 2.84717 0.733398 3.96632 0.733398 5.13328C0.733398 6.30023 1.19697 7.41939 2.02213 8.24455C2.84729 9.06971 3.96645 9.53328 5.1334 9.53328H16.8667C17.4445 9.53328 18.0167 9.41947 18.5505 9.19835C19.0844 8.97722 19.5694 8.65312 19.978 8.24455C20.3866 7.83597 20.7107 7.35092 20.9318 6.81708C21.1529 6.28325 21.2667 5.71109 21.2667 5.13328C21.2667 4.55546 21.1529 3.9833 20.9318 3.44947C20.7107 2.91564 20.3866 2.43058 19.978 2.02201C19.5694 1.61343 19.0844 1.28933 18.5505 1.06821C18.0167 0.847086 17.4445 0.733276 16.8667 0.733276ZM16.8667 18.3333C16.4777 18.3333 16.1047 18.1788 15.8296 17.9037C15.5546 17.6286 15.4001 17.2556 15.4001 16.8666C15.4001 16.4776 15.5546 16.1046 15.8296 15.8295C16.1047 15.5545 16.4777 15.3999 16.8667 15.3999C17.2557 15.3999 17.6288 15.5545 17.9038 15.8295C18.1789 16.1046 18.3334 16.4776 18.3334 16.8666C18.3334 17.2556 18.1789 17.6286 17.9038 17.9037C17.6288 18.1788 17.2557 18.3333 16.8667 18.3333Z" stroke="#22BD52" stroke-width="1.46667"/>
      <path d="M5.1334 21.2666H16.8667C18.0337 21.2666 19.1528 20.803 19.978 19.9778C20.8032 19.1527 21.2667 18.0335 21.2667 16.8666C21.2667 15.6996 20.8032 14.5804 19.978 13.7553C19.1528 12.9301 18.0337 12.4666 16.8667 12.4666H5.1334C3.96645 12.4666 2.84729 12.9301 2.02213 13.7553C1.19697 14.5804 0.733398 15.6996 0.733398 16.8666C0.733398 18.0335 1.19697 19.1527 2.02213 19.9778C2.84729 20.803 3.96645 21.2666 5.1334 21.2666Z" stroke="#22BD52" stroke-width="1.46667"/>
      </g>
      <defs>
      <clipPath id="clip0_14333_40553">
      <rect width="22" height="22" fill="white"/>
      </clipPath>
      </defs>
      </svg>
      `,
    },
    {
      label: 'Payment History',
      svg: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M14.5491 12C14.5491 12.663 14.2857 13.2989 13.8168 13.7678C13.348 14.2366 12.7121 14.5 12.0491 14.5C11.386 14.5 10.7501 14.2366 10.2813 13.7678C9.81246 13.2989 9.54907 12.663 9.54907 12C9.54907 11.337 9.81246 10.7011 10.2813 10.2322C10.7501 9.76339 11.386 9.5 12.0491 9.5C12.7121 9.5 13.348 9.76339 13.8168 10.2322C14.2857 10.7011 14.5491 11.337 14.5491 12Z" stroke="#5856D6" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M18.51 12H18.5M5.5 12H5.491M2 12C2 8.463 2 6.694 3.053 5.513C3.22167 5.32367 3.40633 5.14967 3.607 4.991C4.862 4 6.741 4 10.5 4H13.5C17.259 4 19.138 4 20.392 4.99C20.5933 5.15 20.7783 5.32433 20.947 5.513C22 6.693 22 8.463 22 12C22 15.537 22 17.306 20.947 18.487C20.7774 18.6767 20.5917 18.8514 20.392 19.009C19.138 20 17.26 20 13.5 20H10.5C6.741 20 4.862 20 3.607 19.01C3.40756 18.852 3.2222 18.677 3.053 18.487C2 17.307 2 15.537 2 12Z" stroke="#5856D6" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
      command: () => { },
    },
    {
      label: 'Pay Now',
      svg: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M3.795 13.611L4.4955 14.991C4.0155 15.4635 3.75 15.978 3.75 16.5C3.75 18.429 7.3905 20.25 12 20.25C16.6095 20.25 20.25 18.429 20.25 16.5C20.25 15.978 19.983 15.465 19.5045 14.9925L20.2185 13.623C21.186 14.433 21.75 15.414 21.75 16.5C21.75 19.5405 17.331 21.75 12 21.75C6.669 21.75 2.25 19.5405 2.25 16.5C2.25 15.408 2.82 14.424 3.795 13.611Z" fill="#0465CB"/>
      <path d="M3.795 9.11096L4.4955 10.491C4.0155 10.965 3.75 11.4795 3.75 12C3.75 13.929 7.3905 15.75 12 15.75C16.6095 15.75 20.25 13.929 20.25 12C20.25 11.478 19.983 10.965 19.5045 10.4925L20.2185 9.12296C21.186 9.93296 21.75 10.914 21.75 12C21.75 15.0405 17.331 17.25 12 17.25C6.669 17.25 2.25 15.0405 2.25 12C2.25 10.908 2.82 9.92396 3.795 9.11096Z" fill="#0465CB"/>
      <path d="M12 12.75C6.669 12.75 2.25 10.5405 2.25 7.5C2.25 4.4595 6.669 2.25 12 2.25C17.331 2.25 21.75 4.4595 21.75 7.5C21.75 10.5405 17.331 12.75 12 12.75ZM12 11.25C16.6095 11.25 20.25 9.429 20.25 7.5C20.25 5.571 16.6095 3.75 12 3.75C7.3905 3.75 3.75 5.571 3.75 7.5C3.75 9.429 7.3905 11.25 12 11.25Z" fill="#0465CB"/>
      </svg>`,
      command: () => {
      },
    },
    {
      label: 'Associated Companies',
      svg: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M18.75 21.75H5.25C4.65326 21.75 4.08097 21.5129 3.65901 21.091C3.23705 20.669 3 20.0967 3 19.5V13.5C3 13.3011 3.07902 13.1103 3.21967 12.9697C3.36032 12.829 3.55109 12.75 3.75 12.75H10.5C10.6989 12.75 10.8897 12.829 11.0303 12.9697C11.171 13.1103 11.25 13.3011 11.25 13.5C11.25 13.6989 11.171 13.8897 11.0303 14.0303C10.8897 14.171 10.6989 14.25 10.5 14.25H4.5V19.5C4.5 19.6989 4.57902 19.8897 4.71967 20.0303C4.86032 20.171 5.05109 20.25 5.25 20.25H18.75C18.9489 20.25 19.1397 20.171 19.2803 20.0303C19.421 19.8897 19.5 19.6989 19.5 19.5V14.25H13.5C13.3011 14.25 13.1103 14.171 12.9697 14.0303C12.829 13.8897 12.75 13.6989 12.75 13.5C12.75 13.3011 12.829 13.1103 12.9697 12.9697C13.1103 12.829 13.3011 12.75 13.5 12.75H20.25C20.4489 12.75 20.6397 12.829 20.7803 12.9697C20.921 13.1103 21 13.3011 21 13.5V19.5C21 20.0967 20.7629 20.669 20.341 21.091C19.919 21.5129 19.3467 21.75 18.75 21.75Z" fill="#AF52DE"/>
      <path d="M19.5 14.25H13.5C13.3011 14.25 13.1103 14.171 12.9697 14.0303C12.829 13.8897 12.75 13.6989 12.75 13.5C12.75 13.3011 12.829 13.1103 12.9697 12.9697C13.1103 12.829 13.3011 12.75 13.5 12.75H19.5C19.6989 12.75 19.8897 12.671 20.0303 12.5303C20.171 12.3897 20.25 12.1989 20.25 12V7.5C20.25 7.30109 20.171 7.11032 20.0303 6.96967C19.8897 6.82902 19.6989 6.75 19.5 6.75H4.5C4.30109 6.75 4.11032 6.82902 3.96967 6.96967C3.82902 7.11032 3.75 7.30109 3.75 7.5V12C3.75 12.1989 3.82902 12.3897 3.96967 12.5303C4.11032 12.671 4.30109 12.75 4.5 12.75H10.5C10.6989 12.75 10.8897 12.829 11.0303 12.9697C11.171 13.1103 11.25 13.3011 11.25 13.5C11.25 13.6989 11.171 13.8897 11.0303 14.0303C10.8897 14.171 10.6989 14.25 10.5 14.25H4.5C3.90326 14.25 3.33097 14.0129 2.90901 13.591C2.48705 13.169 2.25 12.5967 2.25 12V7.5C2.25 6.90326 2.48705 6.33097 2.90901 5.90901C3.33097 5.48705 3.90326 5.25 4.5 5.25H19.5C20.0967 5.25 20.669 5.48705 21.091 5.90901C21.5129 6.33097 21.75 6.90326 21.75 7.5V12C21.75 12.5967 21.5129 13.169 21.091 13.591C20.669 14.0129 20.0967 14.25 19.5 14.25Z" fill="#AF52DE"/>
      <path d="M16.5 6.75H7.5C7.30109 6.75 7.11032 6.67098 6.96967 6.53033C6.82902 6.38968 6.75 6.19891 6.75 6V4.5C6.75 3.90326 6.98705 3.33097 7.40901 2.90901C7.83097 2.48705 8.40326 2.25 9 2.25H15C15.5967 2.25 16.169 2.48705 16.591 2.90901C17.0129 3.33097 17.25 3.90326 17.25 4.5V6C17.25 6.19891 17.171 6.38968 17.0303 6.53033C16.8897 6.67098 16.6989 6.75 16.5 6.75ZM8.25 5.25H15.75V4.5C15.75 4.30109 15.671 4.11032 15.5303 3.96967C15.3897 3.82902 15.1989 3.75 15 3.75H9C8.80109 3.75 8.61032 3.82902 8.46967 3.96967C8.32902 4.11032 8.25 4.30109 8.25 4.5V5.25Z" fill="#AF52DE"/>
      <path d="M12 16.5C11.4033 16.5 10.831 16.2629 10.409 15.841C9.98705 15.419 9.75 14.8467 9.75 14.25V12.75C9.75 12.1533 9.98705 11.581 10.409 11.159C10.831 10.7371 11.4033 10.5 12 10.5C12.5967 10.5 13.169 10.7371 13.591 11.159C14.0129 11.581 14.25 12.1533 14.25 12.75V14.25C14.25 14.8467 14.0129 15.419 13.591 15.841C13.169 16.2629 12.5967 16.5 12 16.5ZM12 12C11.8011 12 11.6103 12.079 11.4697 12.2197C11.329 12.3603 11.25 12.5511 11.25 12.75V14.25C11.25 14.4489 11.329 14.6397 11.4697 14.7803C11.6103 14.921 11.8011 15 12 15C12.1989 15 12.3897 14.921 12.5303 14.7803C12.671 14.6397 12.75 14.4489 12.75 14.25V12.75C12.75 12.5511 12.671 12.3603 12.5303 12.2197C12.3897 12.079 12.1989 12 12 12Z" fill="#AF52DE"/>
      </svg>`,
      command: () => {
      },
    },
    {
      label: 'View Status',
      svg: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M19 4H5C3.89543 4 3 4.89543 3 6V20C3 21.1046 3.89543 22 5 22H19C20.1046 22 21 21.1046 21 20V6C21 4.89543 20.1046 4 19 4Z" stroke="#007AFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M16 2V6" stroke="#007AFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M8 2V6" stroke="#007AFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M3 10H21" stroke="#007AFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
      command: () => { },
    },
    {
      label: 'View Interview',
      svg: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 5C7 5 2.73 8.11 1 12.5C2.73 16.89 7 20 12 20C17 20 21.27 16.89 23 12.5C21.27 8.11 17 5 12 5Z" stroke="#22BD52" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M12 15.5C13.933 15.5 15.5 13.933 15.5 12C15.5 10.067 13.933 8.5 12 8.5C10.067 8.5 8.5 10.067 8.5 12C8.5 13.933 10.067 15.5 12 15.5Z" stroke="#22BD52" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
      command: () => { },
    },
    {
      label: 'Schedule Coding Test',
      svg: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M8 6L4 10L8 14" stroke="#FF9500" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M16 6L20 10L16 14" stroke="#FF9500" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M14 4L10 20" stroke="#FF9500" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
      command: () => { },
    },
    {
      label: 'Schedule Virtual Interview',
      svg: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M23 7L16 12L23 17V7Z" stroke="#5856D6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M14 5H3C1.89543 5 1 5.89543 1 7V17C1 18.1046 1.89543 19 3 19H14C15.1046 19 16 18.1046 16 17V7C16 5.89543 15.1046 5 14 5Z" stroke="#5856D6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
      command: () => { },
    },
    {
      label: 'Reschedule Bot Interview',
      svg: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M21.5 2V8M21.5 8H15.5M21.5 8L18 4.5C16.5 3 14.5 2 12 2C6.5 2 2 6.5 2 12C2 17.5 6.5 22 12 22C17 22 21.5 17.5 21.5 12" stroke="#34C759" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
      command: () => { },
    },
  ];

  deactivationReason: string | null = null
  selectDate: string | null = null;
  freelancerList: any[] = [];
  first: number = 1;
  rows: number = 10;
  totalRecords: number = 0;
  checkedInterviewerStatus: { [key: string]: boolean } = {};
  associateCompanies: any;
  filterForm: FormGroup = new FormGroup({})
  message: string = '';
  displayMinExperience!: number;
  displayMaxExperience!: number;
  experienceRange: number[] = [];
  showAmtPopup: boolean = false;
  bankDetails: any;
  selectedBank: any;
  amount: number = 0;
  payoutRemarks: string = ''
  pageSize: number = 10
  pageSizeList: { value: number }[] = [
    { value: 10 },
    { value: 20 },
    { value: 30 },
    { value: 40 }
  ]

  sortByList: { name: string, value: string }[] = [
    { name: 'Asc', value: 'true' },
    { name: 'Desc', value: 'false' }
  ]

  loginData: any;
  appliedFilters: any = {}; // Track applied filters separately from form state

  constructor(
    private fb: FormBuilder,
    private sanitizer: DomSanitizer,
    private confirmationService: ConfirmationService,
    private loadingService: LoadingSpinnerService,
    private userService: UserService,
    private toastService: MessageService,
    private service: SuperAdminServiceService,
    private router: Router,
    private paymentService: PaymentService,
    private commonService: CommonService,
    private activatedRoute: ActivatedRoute,
    private availabilityService: AvailabilityService,
    private cdr: ChangeDetectorRef,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.user = {
      isVerified: true
    }
    if (isPlatformBrowser(this.platformId)) {
      this.isScreenSizeGreaterThan500 = window.innerWidth > 500;
    }
    if (isPlatformBrowser(this.platformId)) {
      this.isScreenSizeGreaterThan500 = window.innerWidth > 500;
    }
  }

  ngOnInit() {
    this.selectedStatus = null;
    this.experienceRange = [0, 100];
    this.currentDate = this.formatDate(new Date())
    this.buildForm();

    this.getCardData();
    this.loginData = this.userService.getLoginData();
    this.activatedRoute.queryParams.subscribe((params) => {
      if (Object.keys(params).length) {
        // Initialize applied filters from query params
        this.appliedFilters = {
          searchParameter: params['searchParameter'] || '',
          minExp: params['minExp'] || 0,
          maxExp: params['maxExp'] || null,
          minJoiningDate: params['minJoiningDate'] || null,
          maxJoiningDate: params['maxJoiningDate'] || null,
          isIDVerified: params['isIDVerified'] && (params['isIDVerified'] == 'true' ? true : false) || null,
          isActive: params['isActive'] && (params['isActive'] == 'true' ? true : false) || null,
          approvalPendingStatus: params['approvalPendingStatus'] || null,
        };

        this.filterForm.patchValue({
          searchParameter: params['searchParameter'] || '',
          minExp: params['minExp'] || 0,
          maxExp: params['maxExp'] || null,
          pageOffSet: params['pageOffSet'] || 1,
          pageSize: params['pageSize'] || 10,
          minJoiningDate: params['minJoiningDate'] || null,
          maxJoiningDate: params['maxJoiningDate'] || null,
          sortByAsc: params['sortByAsc'] === 'true',
          isIDVerified: params['isIDVerified'] && (params['isIDVerified'] == 'true' ? true : false) || null,
          isActive: params['isActive'] && (params['isActive'] == 'true' ? true : false) || null,
          approvalPendingStatus: params['approvalPendingStatus'] || null,
        });

        // Set experience range slider based on query params
        const minExp = params['minExp'] ? Number(params['minExp']) : 0;
        const maxExp = params['maxExp'] ? Number(params['maxExp']) : null;
        if (maxExp !== null) {
          this.experienceRange = [(minExp / 30) * 100, (maxExp / 30) * 100];
        } else {
          this.experienceRange = [(minExp / 30) * 100, 100];
        }
        this.configureExperienceRange();
      } else {
        // No query params - clear applied filters
        this.appliedFilters = {};
      }
    })
    this.fetchAllFreelancers();
  }

  ngOnDestroy(): void {
    this.filterForm.reset({
      searchParameter: '',
      minExp: 0,
      maxExp: null,
      pageOffSet: 1,
      pageSize: 10,
      minJoiningDate: null,
      maxJoiningDate: null,
      sortByAsc: false,
      isIDVerified: null,
      isActive: null,
      approvalPendingStatus: null,
    });
  }

  buildForm() {
    this.filterForm = this.fb.group({
      searchParameter: [''],
      minExp: [0],
      maxExp: [null],
      pageOffSet: [1],
      pageSize: [10],
      minJoiningDate: [],
      maxJoiningDate: [],
      sortByAsc: [false],
      isIDVerified: [null],
      isActive: [null],
      approvalPendingStatus: [null]
    })
  }

  getCardData() {
    this.service.getfreelancercardsuperadmin().subscribe({
      next: (res: any) => {
        this.cardData = {
          paidAmount: res.data.paidAmount,
          pendingApproval: res.data.pendingApproval,
          pendingCredits: res.data.pendingCredits,
          totalEarned: res.data.totalEarned,
          totalFreelancers: res.data.totalFreelancers
        }
      }, error: (err: Error) => {

      }
    })
  }

  sortFreelancers(event: any) {
    if (event.value == 'true') {
      this.filterForm.get('sortByAsc')?.setValue(false)
    } else {
      this.filterForm.get('sortByAsc')?.setValue(true)
    }
    // Sorting doesn't require Apply Filter - it's immediate
    this.fetchAllFreelancers();
  }

  fetchAllFreelancers() {
    this.loadingService.showLoading()

    // Use applied filters if they exist, otherwise use current form values for pagination/sorting only
    const filtersToUse = Object.keys(this.appliedFilters).length > 0
      ? { ...this.appliedFilters, pageOffSet: this.filterForm.value.pageOffSet, pageSize: this.filterForm.value.pageSize, sortByAsc: this.filterForm.value.sortByAsc }
      : { ...this.filterForm.value };

    // Format dates if they are Date objects
    if (filtersToUse.minJoiningDate && filtersToUse.minJoiningDate instanceof Date) {
      filtersToUse.minJoiningDate = this.formatDate(filtersToUse.minJoiningDate);
    }
    if (filtersToUse.maxJoiningDate && filtersToUse.maxJoiningDate instanceof Date) {
      filtersToUse.maxJoiningDate = this.formatDate(filtersToUse.maxJoiningDate);
    }

    const queryParams = {
      filter: encodeURIComponent(JSON.stringify(filtersToUse))
    }
    this.service.getAllInterviewers(filtersToUse).subscribe({
      next: (res: any) => {
        this.freelancerList = res.data.freelancers.map((freelancer: any) => {
          let formData = { ...freelancer };
          let utcTime = this.availabilityService.convertToUtc({ date: formData?.lastLoginTime, time: formData?.lastLoginDate });

          formData.localDate = moment.utc(formData?.lastLoginTime).local().format();
          formData.localTime = utcTime.time;

          // Cap experience at 50 years for display
          if (formData.experience && formData.experience > 50) {
            formData.experience = 50;
          }

          return formData;
        });
        this.totalRecords = res.data.totalCount;
        // this.rows = res.data.freelancers?.length;
        this.interviewerStatus = res.data.idCounts;
        this.activeStatus[0].count = res.data.activeCount;
        this.activeStatus[1].count = res.data.inActiveCount;
        this.approvalStatus = this.approvalStatus.map(item => {
          const matchingCount = res.data.approvalFlowCounts.find((countItem: any) => countItem.status === item.status);
          return {
            ...item,
            count: matchingCount ? matchingCount.count : item.count
          };
        });
        this.freelancerList.forEach((freelancer: any) => {
          // Build menu items based on status
          freelancer.menuItemList = this.buildMenuItems(freelancer);
        })
        this.loadingService.hideLoading();
        this.cdr.detectChanges();

      }, error: (err: any) => {
        this.loadingService.hideLoading();
        this.cdr.detectChanges();
      }
    })
  }

  getSvg(item: any): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(item);
  }

  configureExperienceRange() {
    const maxExperience = 30;
    this.displayMinExperience = Math.round(this.experienceRange[0] / 100 * maxExperience);
    this.displayMaxExperience = Math.round(this.experienceRange[1] / 100 * maxExperience);
    if (this.experienceRange[1] === 100) {
      this.filterForm.get('maxExp')?.setValue(null)
    } else {
      this.filterForm.get('maxExp')?.setValue(this.displayMaxExperience)
    }
    this.filterForm.get('minExp')?.setValue(this.displayMinExperience)
  }

  ngAfterViewInit(): void {
    this.toggleablePanel5.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel5.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel7.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel7.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel8.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel8.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel9.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel9.expandIcon = 'pi pi-chevron-up';
  }

  onChangeDate() {
    // this.selectDate = null;
  }

  onDateChange() {
    setTimeout(() => {
      this.selectDate = null;
      this.selectDate = '';
    })
  }

  onChangeSelectDate(event: any) {
    if (event.value === 'Last 7 days') {
      const minDate = new Date();
      minDate.setDate(minDate.getDate() - 7); // Set minDate to 7 days ago
      this.filterForm.patchValue({ minJoiningDate: minDate, maxJoiningDate: new Date() });
    } else if (event.value === 'Last 30 days') {
      const minDate = new Date();
      minDate.setDate(minDate.getDate() - 30); // Set minDate to 30 days ago
      this.filterForm.patchValue({ minJoiningDate: minDate, maxJoiningDate: new Date() });
    } else if (event.value === 'Last 3 months') {
      const minDate = new Date();
      minDate.setMonth(minDate.getMonth() - 3); // Set minDate to 3 months ago
      this.filterForm.patchValue({ minJoiningDate: minDate, maxJoiningDate: new Date() });
    } else if (event.value === 'Last 6 months') {
      const minDate = new Date();
      minDate.setMonth(minDate.getMonth() - 6); // Set minDate to 6 months ago
      this.filterForm.patchValue({ minJoiningDate: minDate, maxJoiningDate: new Date() });
    } else if (event.value === 'Last 12 months') {
      const minDate = new Date();
      minDate.setFullYear(minDate.getFullYear() - 1); // Set minDate to 1 year ago
      this.filterForm.patchValue({ minJoiningDate: minDate, maxJoiningDate: new Date() });
    }
  }

  onApplyFilterClick() {
    const formValues = this.filterForm.value;

    // Store applied filters
    this.appliedFilters = {
      searchParameter: formValues.searchParameter ? formValues.searchParameter.trim() : '',
      minExp: formValues.minExp || 0,
      maxExp: formValues.maxExp || null,
      minJoiningDate: formValues.minJoiningDate || null,
      maxJoiningDate: formValues.maxJoiningDate || null,
      isIDVerified: formValues.isIDVerified,
      isActive: formValues.isActive,
      approvalPendingStatus: formValues.approvalPendingStatus,
    };

    const queryParams = {
      searchParameter: this.appliedFilters.searchParameter || '',
      minExp: this.appliedFilters.minExp || 0,
      maxExp: this.appliedFilters.maxExp || '',
      minJoiningDate: this.appliedFilters.minJoiningDate || '',
      maxJoiningDate: this.appliedFilters.maxJoiningDate || '',
      isIDVerified: this.appliedFilters.isIDVerified,
      isActive: this.appliedFilters.isActive,
      approvalPendingStatus: this.appliedFilters.approvalPendingStatus,
    };
    this.router.navigate([], {
      relativeTo: this.activatedRoute,
      queryParams: queryParams,
    });
    this.filterForm.get('pageOffSet')?.setValue(1);
    this.filterForm.get('searchParameter')?.setValue(this.appliedFilters.searchParameter);
    this.fetchAllFreelancers();
  }

  onClearFilterClick() {
    // Clear applied filters
    this.appliedFilters = {};

    // Reset form
    this.buildForm();
    this.filterForm.get('pageOffSet')?.setValue(1);

    // Reset UI elements
    setTimeout(() => {
      this.selectDate = null;
      this.selectDate = '';
    });
    this.selectedStatus = null;
    this.experienceRange = [0, 100];
    this.configureExperienceRange();

    // Clear query params
    this.router.navigate([], {
      relativeTo: this.activatedRoute,
      queryParams: {},
    }).then(() => {
      // Fetch data after navigation completes
      this.fetchAllFreelancers();
    });
  }

  deactivePopup() {
    if (this.selectedFreelancer.isActive) {
      this.deactivationConfirmed = true;
    } else {
      this.deactive();
    }
  }

  deactive() {
    this.deactiveConfirmation = false;
    this.loadingService.showLoading();
    let payload: {
      status: string
      userID: number
      usersType: string
      deactivationReason?: string | null
    } = {
      status: this.selectedFreelancer.isActive ? 'Deactivate' : 'Activate',
      userID: this.selectedFreelancer.userID,
      usersType: 'EXTERNAL_INTERVIEWER',
      deactivationReason: this.deactivationReason
    }
    this.deactivationConfirmed = false;
    this.service.activateDeactivateUser(payload).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        this.cdr.detectChanges();
        this.toastService.add({
          summary: 'Success',
          severity: 'success',
          detail: this.selectedFreelancer.isActive ? 'Freelancer deactivated Successfully' : 'Freelancer activated Successfully',
          life: 5000
        });
        this.selectedFreelancer = null;
        this.ngOnInit();
      }, error: (err: any) => {
        this.loadingService.hideLoading();
        this.cdr.detectChanges();
        this.toastService.add({
          summary: 'Error',
          severity: 'error',
          detail: this.userService.getErrorMassage(),
          life: 5000
        });
      }
    })
  }

  associated(freelancerDetail: any) {
    this.loadingService.showLoading();
    this.service.getfreelancerassociatedcompanies(freelancerDetail.userID).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        this.cdr.detectChanges();
        this.associateCompanies = res.data;
        if (res.data.totalCount > 0) {
          this.associateCompanies.associatedCompanies.forEach((superData: any) => {
            if (superData?.companyLogo) {
              this.commonService.getFiles(superData?.companyLogo).subscribe({
                next: (res: Blob) => {
                  const url = URL.createObjectURL(res);
                  const img = new Image();
                  img.src = url;
                  img.onload = () => {
                    superData.logo = url;
                  };
                  img.onerror = () => {
                    superData.logo = this.images.dummy;
                    URL.revokeObjectURL(url);
                  };
                },
                error: () => {
                  superData.logo = this.images.dummy;
                }
              });
            }
          });
          this.associateCompaniesPopup = true;
        } else {
          this.toastService.add({
            summary: 'Not Found',
            severity: 'error',
            detail: 'No associated companies found.',
            life: 5000
          });
        }
      }, error: (err: Error) => {
        this.loadingService.hideLoading();
        this.cdr.detectChanges();
      }
    })
  }

  getCurrentPage(): number {
    // Handle both 0-indexed and 1-indexed first values
    const adjustedFirst = this.first > 0 ? this.first - 1 : this.first;
    return Math.floor(adjustedFirst / this.rows) + 1;
  }

  getTotalPages(): number {
    return Math.ceil(this.totalRecords / this.rows);
  }

  onCustomPageChange(page: number) {
    this.first = (page - 1) * this.rows;
    this.filterForm.get('pageOffSet')?.setValue(page);
    this.fetchAllFreelancers();
    this.cdr.detectChanges();
  }

  onPageChange(event: any) {
    console.log(event)
    if (event.page + 1 !== this.filterForm.value.pageOffSet || event.rows != this.filterForm.value.pageSize) {
      this.filterForm.get('pageOffSet')?.setValue(event.page + 1);
      this.filterForm.get('pageSize')?.setValue(event.rows);
      this.fetchAllFreelancers();
    }
  }

  getStatus(status: boolean) {
    if (status) {
      return 'De-Activate'
    } else return 'Activate'
  }

  changeStatus(status: string, data: any) {
    if (status == 'status') {
      if (data.isActive) {
        this.message = 'Are you sure you want to deactivate?'
      } else {
        this.message = 'Are you sure you want to activate?'
      }
      this.deactiveConfirmation = true;
      this.selectedFreelancer = data;
    } else if (status == 'Payment History') {
      this.router.navigateByUrl(`superAdmin/freelancers/payment-history?userID=${data.userID}&email=${data.email}`);
    } else if (status == 'Pay Now') {
      this.payNow(data)
    } else if (status == 'Reject') {
      this.selectedFreelancer = data;
      this.rejectMessageBox = true;
    } else if (status == 'Approve') {
      this.approveFreelancer(data);
    } else if (status == 'View Status') {
      this.selectedFreelancer = data;
      this.showInterviewStatusPopup = true;
    } else if (status == 'View Interview') {
      this.viewFreelancerInterview(data.userID);
    } else if (status == 'Schedule Coding Test') {
      this.openCodingTestDialog(data);
    } else if (status == 'Schedule Virtual Interview') {
      this.openVirtualInterviewDialog(data);
    } else if (status == 'Reschedule Bot Interview') {
      this.rescheduleBotInterview(data);
    } else {
      this.associated(data);
    }
  }

  approveFreelancer(data: any) {
    this.loadingService.showLoading();
    let payload = {
      userId: data.userID,
      approvedByUserId: this.loginData.userID,
      interviewerEmail: data.email,
      rejcetReason: null
    }
    this.service.approveinterviewer(payload).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        this.cdr.detectChanges();
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Freelancer approved successfully.',
          life: 5000
        });
        this.selectedFreelancer = null;
        this.ngOnInit();
      }, error: (err: Error) => {
        this.loadingService.hideLoading();
        this.cdr.detectChanges();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage(),
          life: 5000
        });
        this.selectedFreelancer = null;
      }
    })
  }

  rejectFreelancer() {
    this.loadingService.showLoading();
    let payload = {
      userId: this.selectedFreelancer.userID,
      approvedByUserId: this.loginData.userID,
      interviewerEmail: this.selectedFreelancer.email,
      rejcetReason: this.rejectReason
    }
    this.service.rejectinterviewer(payload).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        this.cdr.detectChanges();
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Freelancer rejected successfully.',
          life: 5000
        });
        this.ngOnInit();
        this.rejectMessageBox = false;
      }, error: (err: Error) => {
        this.loadingService.hideLoading();
        this.cdr.detectChanges();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage(),
          life: 5000
        });
      }
    })
  }

  payNow(data: any) {
    this.loadingService.showLoading();
    this.paymentService.checkstripeaccountexists(data.userID).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        this.cdr.detectChanges();
        if (res.data.status === 'NotCreated' || res.data.status === 'InComplete') {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: "The user's stripe account has not been created!",
            life: 5000
          });
          return;
        } else if (res.data.status === 'Completed') {
          this.bankDetails = res.data;
          this.selectedBank = this.bankDetails.bankDetails.data[0]
          this.selectedFreelancer = data;
          this.showAmtPopup = true;
        }
      }, error: (err: Error) => {
        this.loadingService.hideLoading();
        this.cdr.detectChanges();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage(),
          life: 5000
        });
      }
    })
  }

  onChangeInterviewerStatus(idStatus: string, event: Event): void {
    const isChecked = (event.target as HTMLInputElement).checked;

    if (idStatus === 'Verified' && isChecked) {
      this.filterForm.patchValue({ isIDVerified: true });
    } else if (idStatus === 'Not Verified' && isChecked) {
      this.filterForm.patchValue({ isIDVerified: false });
    } else {
      this.filterForm.patchValue({ isIDVerified: null }); // Default if unchecked
    }
  }

  onChangeActiveStatus(status: string, event: Event): void {
    const isChecked = (event.target as HTMLInputElement).checked;

    if (status === 'Active' && isChecked) {
      this.filterForm.patchValue({ isActive: true });
    } else if (status === 'In Active' && isChecked) {
      this.filterForm.patchValue({ isActive: false });
    } else {
      this.filterForm.patchValue({ isActive: null }); // Default if unchecked
    }
  }

  onChangeApprovalStatus(status: any, event: Event): void {
    const isChecked = (event.target as HTMLInputElement).checked;

    if (isChecked) {
      this.selectedStatus = status.status; // Set selected status
      this.filterForm.patchValue({ approvalPendingStatus: status.status });
    } else {
      this.selectedStatus = null; // Deselect if unchecked
      this.filterForm.patchValue({ approvalPendingStatus: null });
    }

  }

  onAmtChange() {
    if (this.amount > this.selectedFreelancer.currentBalance) {
      setTimeout(() => {
        this.amount = 0;
      })
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Entered amount should be less or equal to the available balance.',
        life: 5000
      });
    }
  }

  cancelCollect() {
    this.amount = 0;
    this.showAmtPopup = false;
    this.selectedFreelancer = null;
  }

  payout() {

    if (this.amount < 1) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Please enter amount to proceed.',
        life: 5000
      });
    }
    if ((Number(this.amount) - 1) < 1) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Total receivable amount should be more than 0.',
        life: 5000
      });
      return
    }
    this.loadingService.showLoading();
    let payload = {
      amount: this.amount,
      currency: 'usd',
      userID: this.selectedFreelancer.userID,
      createdBy: this.selectedFreelancer.email,
      remarks: this.payoutRemarks
    }
    this.paymentService.payout(payload).subscribe({
      next: (res: any) => {
        this.showAmtPopup = false;
        this.loadingService.hideLoading();
        this.cdr.detectChanges();
        this.ngOnInit();
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: res.message,
          life: 5000
        });
      }, error: (err: Error) => {
        this.loadingService.hideLoading();
        this.cdr.detectChanges();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage(),
          life: 5000
        });
      }
    })
  }

  changePageSize() {
    this.rows = this.filterForm.value.pageSize;
    this.filterForm.get('pageOffSet')?.setValue(1);
    // Only use pagination/sorting, not unapplied filters
    this.fetchAllFreelancers();
  }

  onClickFreelancer(freelancer: any) {
    this.router.navigateByUrl(`superAdmin/freelancer-profile/${freelancer.userID}`)
  }

  buildMenuItems(freelancer: any): any[] {
    // Clone all items (all are shown at all times now)
    let menuItems = JSON.parse(JSON.stringify(this.items));

    // Add approve/reject buttons based on approval status
    if (!this.checkApproval(freelancer)) {
      menuItems.unshift(this.rejectMenu);
      menuItems.unshift(this.approveMenu);
    } else if (freelancer.isApproved) {
      menuItems.unshift(this.rejectMenu);
    } else {
      menuItems.unshift(this.approveMenu);
    }

    return menuItems;
  }

  viewFreelancerInterview(userID: number): void {
    this.router.navigate(['/superadmin/freelancers/view-interview', userID]);
  }

  // Coding Interview Methods
  openCodingTestDialog(freelancer: any): void {
    this.selectedFreelancer = freelancer;
    this.codingTestStartTime = new Date();
    this.codingTestDifficulty = 'Medium';
    this.showCodingTestDialog = true;
  }

  scheduleCodingTest(): void {
    if (!this.codingTestStartTime) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Please select a start time for the coding test.',
        life: 5000
      });
      return;
    }

    this.loadingService.showLoading();
    const payload = {
      freelancerUserID: this.selectedFreelancer.userID,
      startTime: this.codingTestStartTime.toISOString(),
      difficultyLevel: this.codingTestDifficulty,
      round: 1
    };

    this.service.scheduleFreelancerCodingTest(payload).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        this.showCodingTestDialog = false;
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Coding test scheduled successfully.',
          life: 5000
        });
        this.ngOnInit();
      },
      error: (err: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage(),
          life: 5000
        });
      }
    });
  }

  cancelCodingTestDialog(): void {
    this.showCodingTestDialog = false;
    this.selectedFreelancer = null;
    this.codingTestStartTime = null;
    this.codingTestDifficulty = 'Medium';
  }

  // Virtual Interview Methods
  openVirtualInterviewDialog(freelancer: any): void {
    this.selectedFreelancer = freelancer;
    this.virtualInterviewStartTime = new Date();
    this.virtualInterviewDuration = 60;
    this.selectedInterviewerIDs = [];
    this.showVirtualInterviewDialog = true;
    this.loadAvailableInterviewers();
  }

  loadAvailableInterviewers(): void {
    this.isLoadingInterviewers = true;
    const payload = {
      searchParameter: '',
      pageOffSet: 1,
      pageSize: 100,
      sortBy: '',
      isActive: true,
      approvalPendingStatus: 'Approved' // Only show approved interviewers
    };

    this.service.getAllInterviewers(payload).subscribe({
      next: (res: any) => {
        this.isLoadingInterviewers = false;
        if (res && res.data && res.data.freelancers) {
          this.availableInterviewers = res.data.freelancers.map((interviewer: any) => ({
            userID: interviewer.userID,
            fullName: interviewer.fullName || `${interviewer.firstName || ''} ${interviewer.lastName || ''}`.trim(),
            email: interviewer.email,
            designation: interviewer.designation,
            experience: interviewer.experience,
            country: interviewer.country
          }));
        } else {
          this.availableInterviewers = [];
        }
      },
      error: (err: any) => {
        this.isLoadingInterviewers = false;
        this.availableInterviewers = [];
      }
    });
  }

  scheduleVirtualInterview(): void {
    if (!this.virtualInterviewStartTime) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Please select a start time for the virtual interview.',
        life: 5000
      });
      return;
    }

    if (!this.selectedInterviewerIDs || this.selectedInterviewerIDs.length === 0) {
      this.toastService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Please select at least one interviewer for the virtual interview.',
        life: 5000
      });
      return;
    }

    this.loadingService.showLoading();
    const payload = {
      freelancerUserID: this.selectedFreelancer.userID,
      startTime: this.virtualInterviewStartTime.toISOString(),
      duration: this.virtualInterviewDuration,
      interviewerUserIDs: this.selectedInterviewerIDs,
      round: 1
    };

    this.service.scheduleFreelancerVirtualInterview(payload).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();
        this.showVirtualInterviewDialog = false;
        this.toastService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Virtual interview scheduled successfully.',
          life: 5000
        });
        this.ngOnInit();
      },
      error: (err: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: this.userService.getErrorMassage(),
          life: 5000
        });
      }
    });
  }

  cancelVirtualInterviewDialog(): void {
    this.showVirtualInterviewDialog = false;
    this.selectedFreelancer = null;
    this.virtualInterviewStartTime = null;
    this.virtualInterviewDuration = 60;
    this.selectedInterviewerIDs = [];
    this.availableInterviewers = [];
  }

  // Reschedule Bot Interview
  rescheduleBotInterview(freelancer: any): void {
    this.loadingService.showLoading();

    // First, get the freelancer's interviews to find the bot interview ID
    this.service.getFreelancerInterviewDetails(freelancer.userID).subscribe({
      next: (res: any) => {
        this.loadingService.hideLoading();

        // Find the bot interview (InterviewType = 1 for Bot interview)
        const botInterview = res.data?.interviews?.find((interview: any) =>
          interview.interviewType === 1 || interview.interviewType === '1' || interview.interviewType === 'Bot' || interview.interviewType === 'Ebot'
        );

        if (!botInterview) {
          this.toastService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'No bot interview found for this freelancer.',
            life: 5000
          });
          return;
        }

        // Now reschedule the bot interview
        this.loadingService.showLoading();
        this.service.rescheduleFreelancerBotInterview(botInterview.interviewScheduleID).subscribe({
          next: (rescheduleRes: any) => {
            this.loadingService.hideLoading();
            this.toastService.add({
              severity: 'success',
              summary: 'Success',
              detail: 'Bot interview rescheduled successfully.',
              life: 5000
            });
            this.ngOnInit();
          },
          error: (err: Error) => {
            this.loadingService.hideLoading();
            this.toastService.add({
              severity: 'error',
              summary: 'Error',
              detail: this.userService.getErrorMassage(),
              life: 5000
            });
          }
        });
      },
      error: (err: Error) => {
        this.loadingService.hideLoading();
        this.toastService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to fetch interview details.',
          life: 5000
        });
      }
    });
  }

  maxDateValidation() {
    if (this.filterForm.value?.maxJoiningDate) {
      return this.filterForm.value?.maxJoiningDate
    } else return this.currentDate
  }

  formatDate(date: Date): Date {
    return new Date(new Date(date).getTime() -
      new Date(date).getTimezoneOffset() * 60000
    )
  }

  checkApproval(freelancer: any) {
    if (freelancer.hasOwnProperty('isApproved')) {
      return true
    } else return false
  }

}
