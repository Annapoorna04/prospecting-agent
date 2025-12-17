import { Component, Input, OnInit, OnDestroy, Output, EventEmitter, OnChanges, SimpleChanges, ViewEncapsulation } from '@angular/core';
import { JobStatus, SearchJobDataList, SearchJobResponse } from '../candidate';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { CandidateService } from '../candidate.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';
import { JobPostService } from '../../company/job-post/job-post.service';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { UserService } from '../../../shared/services/user.service';
import { CommonService } from '../../../shared/services/common.service';
import { DateTime } from 'luxon';

@Component({
    selector: 'hb-applied-jobs',
    templateUrl: './applied-jobs.component.html',
    styleUrls: ['./applied-jobs.component.scss'],
    encapsulation: ViewEncapsulation.None
})
export class AppliedJobsComponent implements OnInit, OnDestroy, OnChanges {
    @Input() appliedJob!: SearchJobResponse;
    @Input() order = 'Newest';
    @Input() clientPage = false;
    @Input() companyPage = false;
    @Input() pageType: string = 'candidate-jobs'; // New input for page type
    @Output() pageNumber: EventEmitter<number> = new EventEmitter<number>();
    @Output() totalAppliedEmitter: EventEmitter<number> = new EventEmitter<number>();
    @Output() totalSavedEmitter: EventEmitter<number> = new EventEmitter<number>();
    applyForm: any;
    modalOptions = {
        show: false,
        title: 'Company Name',
        jobPostID: 0
    }

    uploadedFileName: any
    uploadedFileType: any = 'application/doc'

    showResumePopup = false
    candidateInfo: any = {
        name: '',
        email: '',
        city: '',
        country: 0,
        mobile: []
    }
    page = '';
    pageOffSet = 1;
    pageArray!: Array<number>;
    private routeSubscription!: Subscription;
    isResumeUploaded = null
    actualUploadedImage: any
    uploadedImage: any
    loginData: any
    userImageUrl: any = 'assets/images/dummy-user.png';

    checkedCheckbox = false
    loggedInCandidate: any
    comapnyCode: any
    idVerificationRedirect = false;
    isApplyingJob = false; // Flag to prevent duplicate apply clicks
    constructor(private toastService: MessageService,
        private loaderService: LoadingSpinnerService,
        private route: ActivatedRoute,
        private candidateService: CandidateService,
        private jobPostService: JobPostService,
        private userService: UserService,
        public router: Router,
        private commonService: CommonService) { }

    ngOnInit(): void {

        this.loginData = this.clientPage ? null : this.userService.getLoginData()
        let temp: any = this.router.url.split('/')
        this.comapnyCode = temp[temp.length - 1]

        if (this.appliedJob?.data?.totalPages) {
            this.pageArray = Array.from({ length: this.appliedJob.data.totalPages }, (_, i) => i + 1);
        }
        let payload: any = {
            userId: this.candidateService.getUserID(),
            pageSize: 10,
            pageNumber: this.pageOffSet,
            startDate: null,
            endDate: null
        }
        this.route.queryParams.subscribe((params: any) => {
            if (params.from || params.to) {
                payload.startDate = new Date(params.from),
                    payload.endDate = new Date(params.to)
            }
        });
        this.routeSubscription = this.route.url.subscribe(urlSegments => {
            if (urlSegments.length > 0) {
                this.page = urlSegments[0].path; //'candidate-dashboard', 'applied-jobs', 'saved-jobs'
            }
            // Use pageType input if available, otherwise use route-based page detection
            const currentPage = this.pageType || this.page;

            if (currentPage === 'applied') {
                this.order = "Newest"
                this.loaderService.showLoading();
                this.candidateService.getAppliedJobs(payload).subscribe({
                    next: (res: SearchJobResponse) => {
                        this.appliedJob = res;
                        this.pageArray = Array.from({ length: this.appliedJob.data.totalPages }, (_, i) => i + 1);
                        this.loaderService.hideLoading();
                    },
                    error: (err) => {
                        this.onerror(err);
                    }
                })
            } else if (currentPage === 'saved') {
                this.loaderService.showLoading();
                this.candidateService.getSavedJobs(this.candidateService.getUserID(), 1).subscribe({
                    next: (res: SearchJobResponse) => {
                        this.appliedJob = res;
                        this.pageArray = Array.from({ length: this.appliedJob.data.totalPages }, (_, i) => i + 1);
                        this.loaderService.hideLoading();
                    },
                    error: (err) => {
                        this.onerror(err);
                    }
                })
            }

        });
        this.candidateInfo = this.clientPage ? {} : {
            name: this.candidateService.getFullName(),
            email: this.candidateService.getUserEmail(),
            city: this.candidateService.getUserCity(),
            country: this.candidateService.getCountryID(),
            mobile: this.candidateService.getUserMobile()
        }
        this.setupApplyForm();

        if (!this.clientPage) {
            this.candidateService.getCandidateData().subscribe({
                next: (data: any) => {
                    this.loggedInCandidate = data.data
                    this.uploadedFileName = this.loggedInCandidate.user.resume.split('.')[0]

                    if (this.loggedInCandidate.user.resume.split('.')[1] == 'pdf') {
                        this.uploadedFileType = 'application/pdf'
                    }
                }
            })
        }

    }

    isOnCandidateJobsPage(): boolean {
        const url = this.router.url;
        return url.endsWith('saved-jobs') || url.endsWith('applied-jobs');
    }

    getColorBasedOnStatus(status: any): string {
        switch (status) {
            case 'OPEN':
                return '#5cb85c'; // Green
            case 'ACTIVE':
                return '#5cb85c'; // Green
            case 'CLOSED':
                return '#d9534f'; // Red
            case 'CANCELLED':
                return '#d9534f'; // Red
            case 'ONHOLD':
                return '#f0ad4e'; // Orange
            case 'DRAFTED':
                return '#5bc0de'; // Blue
            default:
                return '#000'; // Default
        }
    }

    getStatusClass(searchJobData: any): string {
        if (searchJobData.isApplied) {
            return 'applied';
        }

        switch (searchJobData?.status) {
            case 'REJECTED':
            case 'CLOSED':
            case 'CANCELLED':
                return 'rejected';
            case 'COMPLETED':
            case 'FINISHED':
                return 'completed';
            case 'PENDING':
            case 'ONHOLD':
                return 'pending';
            default:
                return 'applied';
        }
    }

    getStatusText(searchJobData: any): string {
        if (searchJobData.isApplied) {
            return 'Applied';
        }

        switch (searchJobData?.status) {
            case 'REJECTED':
                return 'Rejected';
            case 'CLOSED':
                return 'Closed';
            case 'CANCELLED':
                return 'Cancelled';
            case 'COMPLETED':
            case 'FINISHED':
                return 'Completed';
            case 'PENDING':
                return 'Pending';
            case 'ONHOLD':
                return 'On Hold';
            default:
                return 'Applied';
        }
    }

    getMobileNumber(): string {
        if (!this.candidateInfo?.mobile) {
            return 'N/A';
        }

        // If it's an array, combine country code and mobile number
        if (Array.isArray(this.candidateInfo.mobile)) {
            const countryCode = this.candidateInfo.mobile[0] || '';
            const mobileNumber = this.candidateInfo.mobile[1] || '';
            return countryCode && mobileNumber ? `${countryCode}-${mobileNumber}` : (countryCode || mobileNumber || 'N/A');
        }

        // If it's a string, check if it contains a hyphen (country code format)
        if (typeof this.candidateInfo.mobile === 'string') {
            if (this.candidateInfo.mobile.includes('-')) {
                // Already in correct format like "+91-6382381384"
                return this.candidateInfo.mobile;
            } else {
                // Just the number without country code, try to get country code from user data
                const userMobile = this.candidateService.getUserMobile();
                if (userMobile && userMobile.includes('-')) {
                    const parts = userMobile.split('-');
                    const countryCode = parts[0];
                    return `${countryCode}-${this.candidateInfo.mobile}`;
                }
                return this.candidateInfo.mobile;
            }
        }

        return 'N/A';
    }

    radioClicked(e: any) {
        this.checkedCheckbox = true
    }

    private setupApplyForm(): void {
        this.applyForm = new FormGroup({
            email: new FormControl(this.clientPage ? null : this.candidateInfo?.email, [Validators.required, Validators.email]),
            mobile: new FormControl(this.clientPage ? null : this.candidateInfo?.mobile[1], [Validators.required]),
        });
        this.applyForm.disable();
    }
    ngOnChanges(changes: SimpleChanges): void {
        if (changes['appliedJob']?.currentValue?.data?.totalPages) {
            this.pageArray = Array.from({ length: this.appliedJob.data.totalPages }, (_, i) => i + 1);
        }
    }


    handleFileUpload(event: any) {
        const file = event.target?.files[0];
        const imageSize = file?.size;
        const mime = file?.type;
        this.loaderService.showLoading()

        if (imageSize && imageSize > 2 * 1024 * 1024) {
            this.toastService.add({
                summary: 'Upload file',
                severity: 'error',
                detail: 'File size should be less than 2MB',
            });
            this.isResumeUploaded = null
            this.loaderService.hideLoading()

        }
        else if (!['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(mime)) {
            this.toastService.add({
                summary: 'File Upload',
                severity: 'error',
                detail: 'The file format is not supported',
            });
            this.isResumeUploaded = null
            this.loaderService.hideLoading()

        } else {
            this.actualUploadedImage = file
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => {
                this.uploadedImage = reader.result;
                this.isResumeUploaded = null
            };

            this.candidateService.uploadCanddiateResume(this.loginData.user.userID, file).subscribe({
                next: (data: any) => {
                    this.uploadedFileName = file.name
                    this.uploadedFileType = mime

                    this.toastService.add({
                        summary: 'File Upload',
                        severity: 'success',
                        detail: data.message,
                    });
                    this.checkedCheckbox = true
                    this.loaderService.hideLoading()
                }, error: (err: any) => {
                    this.toastService.add({
                        summary: 'File Upload',
                        severity: 'error',
                        detail: 'Error uploading resume',
                    });
                    this.loaderService.hideLoading()
                }
            })
            event.target.value = null
        }
    }

    getBackgroundColor() {
        return this.uploadedFileType === 'application/pdf' ? '#FF281D' : '#47A8EF';
    }

    ngOnDestroy(): void {
        if (this.routeSubscription) {
            this.routeSubscription.unsubscribe();
        }
    }
    onerror(err: any): void {
        this.loaderService.hideLoading();
        let errorSummary = 'Error Occurred';
        let errorDetail = 'An unexpected error occurred. Please try again later.';
        if (err?.error?.message) {
            errorSummary = 'Error';
            errorDetail = err.error.message;
        }
        this.toastService.add({
            severity: 'error',
            summary: errorSummary,
            detail: errorDetail,
            life: 2500
        });
    }
    openApplyJobModal(jobData: SearchJobDataList) {
        if (!('isActualKYC' in this.loginData)) {
            this.loginData.user.isActualKYC = true;
        }
        if (!this.loginData.user.isActualKYC && jobData.isVerifiedCandidate) {
            this.idVerificationRedirect = true;
        } else {
            this.modalOptions.show = true;
            this.modalOptions.title = jobData.companyName;
            this.modalOptions.jobPostID = jobData.jobPostID;
            this.checkedCheckbox = this.uploadedFileName ? true : false;

            if (this.loginData?.user?.profilePhoto) {
                this.commonService.getFiles(this.loginData.user.profilePhoto).subscribe({
                    next: (res: Blob) => {
                        const url = URL.createObjectURL(res);
                        const img = new Image();
                        img.src = url;
                        img.onload = () => {
                            this.userImageUrl = url;
                        };
                        img.onerror = () => {
                            this.userImageUrl = "assets/images/dummy-user.png";
                            URL.revokeObjectURL(url);
                        };
                    },
                    error: (err) => {
                        this.userImageUrl = "assets/images/dummy-user.png";
                        console.error('Error loading image', err);
                    }
                });
            } else {
                this.userImageUrl = "assets/images/dummy-user.png";
            }
        }
    }

    applyJob() {
        // Prevent duplicate clicks
        if (this.isApplyingJob) {
            return;
        }

        this.isApplyingJob = true;
        this.modalOptions.show = false;
        this.showResumePopup = false;
        const jobStatus: JobStatus = {
            userID: this.candidateService.getUserID(),
            jobPostID: this.modalOptions.jobPostID,
            createdBy: this.candidateService.getUserEmail(),
            createdDate: new Date().toISOString(),
            isActive: true,
            status: ''
        };
        this.loaderService.showLoading();
        // add to applied job (api)
        this.candidateService.applyJob(jobStatus).subscribe({
            next: (res: any) => {
                this.loaderService.hideLoading();
                this.isApplyingJob = false;
                this.toastService.add({
                    severity: 'success',
                    summary: 'Success',
                    detail: `Job applied successfully.`,
                });
                // set flag in frontend manually
                const appliedJobDataList = this.appliedJob.data.searchJobDataList;
                const foundJob = appliedJobDataList.find((job: any) => job.jobPostID === this.modalOptions.jobPostID);
                if (foundJob) {
                    foundJob.isApplied = true;
                    foundJob.jobAppliedID = res.jobAppliedID;
                    this.totalAppliedEmitter.emit(this.appliedJob.data.totalApplied + 1);
                }
            },
            error: (err: any) => {
                this.isApplyingJob = false;
                this.onerror(err);
            }
        })
    }

    saveJob(searchJobData: SearchJobDataList) {
        const jobStatus: JobStatus = {
            userID: this.candidateService.getUserID(),
            jobPostID: searchJobData.jobPostID,
            createdBy: this.candidateService.getUserEmail(),
            createdDate: new Date().toISOString(),
            isActive: true,
        };
        this.loaderService.showLoading();

        if (searchJobData.isSaved) {
            // Try to unsave the job
            if (searchJobData.userSavedJobPostID) {
                // Use the saved job ID if available
                this.candidateService.deleteSavedJob(searchJobData.userSavedJobPostID).subscribe({
                    next: (res: any) => {
                        this.loaderService.hideLoading();
                        // Update the job state
                        const savedJobDataList = this.appliedJob.data.searchJobDataList;
                        const foundJob = savedJobDataList.find((job: any) => job.jobPostID === searchJobData.jobPostID);
                        if (foundJob) {
                            foundJob.isSaved = false;
                            foundJob.userSavedJobPostID = undefined;
                        }
                        this.totalSavedEmitter.emit(this.appliedJob.data.totalSaved - 1);

                        this.toastService.add({
                            severity: 'success',
                            summary: 'Success',
                            detail: 'Job unsaved successfully',
                            life: 2000
                        });
                    },
                    error: (err: any) => {
                        this.onerror(err);
                    }
                })
            } else {
                // If no saved job ID, try to find it by making a request to get saved jobs
                // and then delete it, or just toggle the state locally
                this.loaderService.hideLoading();

                // For now, just toggle the state locally and show a message
                const savedJobDataList = this.appliedJob.data.searchJobDataList;
                const foundJob = savedJobDataList.find((job: any) => job.jobPostID === searchJobData.jobPostID);
                if (foundJob) {
                    foundJob.isSaved = false;
                }
                this.totalSavedEmitter.emit(this.appliedJob.data.totalSaved - 1);

                this.toastService.add({
                    severity: 'info',
                    summary: 'Job Unsaved',
                    detail: 'Job has been unsaved locally. Please refresh to see updated status.',
                    life: 3000
                });
            }
        } else {
            // Save the job
            this.candidateService.saveJob(jobStatus).subscribe({
                next: (res: any) => {
                    this.loaderService.hideLoading();
                    const savedJobDataList = this.appliedJob.data.searchJobDataList;
                    const foundJob = savedJobDataList.find((job: any) => job.jobPostID === searchJobData.jobPostID);
                    if (foundJob) {
                        foundJob.isSaved = true;
                        foundJob.userSavedJobPostID = res.userSavedJobPostID;
                    }
                    this.totalSavedEmitter.emit(this.appliedJob.data.totalSaved + 1);

                    this.toastService.add({
                        severity: 'success',
                        summary: 'Success',
                        detail: 'Job saved successfully',
                        life: 2000
                    });
                },
                error: (err: any) => {
                    this.onerror(err);
                }
            })
        }
    }
    modeOfWorkIDToValue(id: number): string {
        return this.jobPostService.getWorkPlaceMasterData().find(c => c.workplaceCode === id)?.workplaceType || '';
    }
    newPage(i: number) {
        if (i !== this.pageOffSet) {
            this.pageOffSet = i;
            const currentPage = this.pageType || this.page;

            if (currentPage === 'applied' || this.page === 'applied-jobs') {
                this.ngOnInit();
            } else if (currentPage === 'saved' || this.page === 'saved-jobs') {
                this.loaderService.showLoading()
                this.candidateService.getSavedJobs(this.candidateService.getUserID(), this.pageOffSet).subscribe({
                    next: (res: SearchJobResponse) => {
                        this.appliedJob = res;
                        this.pageArray = Array.from({ length: this.appliedJob.data.totalPages }, (_, i) => i + 1);
                        this.loaderService.hideLoading();
                    },
                    error: (err) => {
                        this.onerror(err);
                    }
                })
            } else if (this.page === 'candidate-jobs' || this.page == 'jobs') {
                this.pageNumber.emit(this.pageOffSet);
            }
        }
    }

    viewjobDetails(jobdata: SearchJobDataList) {
        if (this.companyPage) {
            this.router.navigateByUrl(`jobs/career/${this.comapnyCode}/${jobdata.jobPostID}`);
        } else {
            this.router.navigateByUrl(`${this.clientPage ? 'jobs' : 'jobseeker'}/view-job-details/${jobdata.jobPostID}`);
        }
    }

    redirectToLogin(type: any, jobDetails: any) {
        sessionStorage.setItem('redirectLink', `/jobseeker/view-job-details/${jobDetails.jobPostID}`);
        this.toastService.add({
            severity: 'error',
            summary: 'Login',
            detail: `Please login to ${type} jobs`,
            life: 2500
        });
        this.router.navigateByUrl(`/login/candidate`);
    }

    first: number = 1;
    rows: number = 10;

    onPageChange(event: any) {
        console.log(event)
        if (event.page + 1 !== this.pageOffSet) {
            this.pageOffSet = event.page + 1;
            const currentPage = this.pageType || this.page;

            if (currentPage === 'applied' || this.page === 'applied-jobs') {
                this.ngOnInit();
            } else if (currentPage === 'saved' || this.page === 'saved-jobs') {
                this.loaderService.showLoading()
                this.candidateService.getSavedJobs(this.candidateService.getUserID(), this.pageOffSet).subscribe({
                    next: (res: SearchJobResponse) => {
                        this.appliedJob = res;
                        this.pageArray = Array.from({ length: this.appliedJob.data.totalPages }, (_, i) => event.page + 1 + 1);
                        this.loaderService.hideLoading();
                    },
                    error: (err) => {
                        this.onerror(err);
                    }
                })
            } else if (this.page === 'candidate-jobs' || this.page == 'jobs') {
                this.pageNumber.emit(this.pageOffSet);
            }
        }

    }

    getPayScale(payScaleID: number): string {
        if (payScaleID == 1) {
            return 'day'
        } else if (payScaleID == 2) {
            return 'hr'
        } else if (payScaleID == 3) {
            return 'week'
        } else if (payScaleID == 4) {
            return 'month'
        } else if (payScaleID == 5) {
            return 'yr'
        } else return ''
    }
    closesIdVerificationRedirectPopup() {
        this.idVerificationRedirect = false;
    }
    idVerificationRedirectTo() {
        let userDetailObject = { ...this.loginData, isKYC: false }
        localStorage.setItem('loginData', JSON.stringify(userDetailObject))
        this.loginData = userDetailObject;
        this.router.navigate(['/interviewer/registration/3']);
    }

    // New methods for the updated template - matching AI job matches functionality
    onImageError(event: any, job: any): void {
        event.target.src = this.getCompanyInitialsAvatar(job.companyName);
    }

    getSkillsPreview(job: any): string[] {
        // Extract skills from job data, matching AI job matches logic
        const skills = job.jobSkills || job.skills || [];
        return skills.slice(0, 3);
    }

    hasMoreSkills(job: any): boolean {
        // Check if there are more skills than displayed
        const skills = job.jobSkills || job.skills || [];
        return skills.length > 3;
    }

    getMoreSkillsCount(job: any): number {
        // Return count of additional skills
        const skills = job.jobSkills || job.skills || [];
        return Math.max(0, skills.length - 3);
    }

    // Company logo and avatar methods from AI job matches
    getCompanyLogoUrl(companyName: string): string {
        return 'assets/images/dummy-company-logo.png';
    }

    getCompanyInitials(companyName: string): string {
        if (!companyName) return '?';
        const words = companyName.trim().split(/\s+/);
        if (words.length === 1) {
            return companyName.substring(0, 2).toUpperCase();
        } else {
            return (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
        }
    }

    getCompanyInitialsAvatar(companyName: string): string {
        const initials = this.getCompanyInitials(companyName);
        const backgroundColor = this.getColorFromString(companyName);

        const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">
        <rect width="48" height="48" fill="${backgroundColor}" rx="6"/>
        <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" 
              fill="white" font-family="Arial, sans-serif" font-size="18" font-weight="600">
          ${initials}
        </text>
      </svg>
    `;

        return 'data:image/svg+xml;base64,' + btoa(svg);
    }

    getColorFromString(str: string): string {
        if (!str) return '#6366f1';

        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            hash = str.charCodeAt(i) + ((hash << 5) - hash);
        }

        const colors = [
            '#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6',
            '#06b6d4', '#f97316', '#84cc16', '#a855f7', '#14b8a6', '#f43f5e'
        ];

        return colors[Math.abs(hash) % colors.length];
    }

    // Format salary method from AI job matches
    formatSalary(compensation: number, payScalePeriod: number): string {
        if (!compensation) return 'NA';

        const formattedAmount = `$${compensation.toLocaleString()}`;
        const periodMap: { [key: number]: string } = {
            1: 'per hour',
            2: 'per day',
            3: 'per week',
            4: 'per month',
            5: 'per year'
        };

        const period = periodMap[payScalePeriod] || '';
        return period ? `${formattedAmount} ${period}` : formattedAmount;
    }

    // Get mode of work label from AI job matches
    getModeOfWorkLabel(modeOfWork: number): string {
        const modeMap: { [key: number]: string } = {
            1: 'On-site',
            2: 'Remote',
            3: 'Hybrid'
        };
        return modeMap[modeOfWork] || 'Mode not specified';
    }

    // Format posted date using moment
    formatPostedDate(postedDate: string | undefined): string {
        if (!postedDate) return 'Recently';
        return (typeof postedDate === 'string' ? DateTime.fromISO(postedDate).toRelative() : DateTime.fromJSDate(postedDate as unknown as Date).toRelative()) || 'Recently';
    }
}
