import { Component, Input, OnInit, OnDestroy, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { JobStatus, SearchJobDataList, SearchJobResponse } from '../candidate';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { CandidateService } from '../candidate.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';
import { JobPostService } from '../../company/job-post/job-post.service';

@Component({
    selector: 'hb-applied-jobs',
    templateUrl: './applied-jobs.component.html',
    styleUrls: ['./applied-jobs.component.scss']
})
export class AppliedJobsComponent implements OnInit, OnDestroy, OnChanges {
    @Input() appliedJob!: SearchJobResponse;
    @Input() order = 'Newest';
    @Output() pageNumber: EventEmitter<number> = new EventEmitter<number>();
    @Output() totalAppliedEmitter: EventEmitter<number> = new EventEmitter<number>();
    @Output() totalSavedEmitter: EventEmitter<number> = new EventEmitter<number>();    
    page = '';
    pageOffSet = 1;
    pageArray!: Array<number>;
    private routeSubscription!: Subscription;

    constructor(private toastService: MessageService,
        private loaderService: LoadingSpinnerService,
        private route: ActivatedRoute,
        private candidateService: CandidateService,
        private jobPostService: JobPostService) { }

    ngOnInit(): void {
        console.log('applied-job initialized')
        if (this.appliedJob?.data?.totalPages) {
            this.pageArray = Array.from({ length: this.appliedJob.data.totalPages }, (_, i) => i + 1);
        }
        this.routeSubscription = this.route.url.subscribe(urlSegments => {
            if (urlSegments.length > 0) {
                this.page = urlSegments[0].path; //'candidate-dashboard', 'applied-jobs', 'saved-jobs'
            }
            if (this.page === 'applied-jobs') {
                this.order = "Newest"
                this.loaderService.showLoading();
                this.candidateService.getAppliedJobs(this.candidateService.getUserID(), this.pageOffSet).subscribe({
                    next: (res: SearchJobResponse) => {
                        this.appliedJob = res;
                        this.pageArray = Array.from({ length: this.appliedJob.data.totalPages }, (_, i) => i + 1);
                        this.loaderService.hideLoading();
                        console.log('this.appliedJob', this.appliedJob);
                    },
                    error: (err) => {
                        this.onerror(err);
                    }
                })
            }

        });
    }
    ngOnChanges(changes: SimpleChanges): void {
        if (changes['appliedJob']?.currentValue?.data?.totalPages) {
            this.pageArray = Array.from({ length: this.appliedJob.data.totalPages }, (_, i) => i + 1);
        }
    }

    ngOnDestroy(): void {
        if (this.routeSubscription) {
            this.routeSubscription.unsubscribe();
        }
    }
    onerror(err: any): void {
        this.loaderService.hideLoading();
        console.log('on error', err)
        let errorSummary = 'Error Occurred';
        let errorDetail = 'An unexpected error occurred. Please try again later.';
        if (err && err.error && err.error.message) {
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

    applyJob(jobPostID: number) {
        const jobStatus: JobStatus = {
            userID: this.candidateService.getUserID(),
            jobPostID: jobPostID,
            createdBy: this.candidateService.getUserEmail(),
            createdDate: new Date().toISOString(),
            isActive: true,
            status: ''
        };
        this.loaderService.showLoading();
        // add to applied job (api)
        this.candidateService.applyJob(jobStatus).subscribe({
            next: (res: any) => {
                console.log('applied job response', res);
                this.loaderService.hideLoading();
                // set flag in frontend manually
                const appliedJobDataList = this.appliedJob.data.searchJobDataList;
                const foundJob = appliedJobDataList.find((job: any) => job.jobPostID === jobPostID);
                if (foundJob) {
                    foundJob.isApplied = true;
                    foundJob.jobAppliedID = res.jobAppliedID;
                    console.log('found job', foundJob);
                    // TODO increase {{searchJobResponse.data.totalApplied}} value in candidate dashboard by 1
                    this.totalAppliedEmitter.emit(this.appliedJob.data.totalApplied+1);
                }
            },
            error: (err: any) => {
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
            // delete from saved job (api)
            this.candidateService.deleteSavedJob(searchJobData.userSavedJobPostID).subscribe({
                next: (res: any) => {
                    console.log('deleted job response', res);
                    this.pageArray = Array.from({ length: this.appliedJob.data.totalPages }, (_, i) => i + 1);
                    this.loaderService.hideLoading();
                    // TODO decrease {{searchJobResponse.data.totalSaved}} value in candidate dashboard by 1
                    this.totalSavedEmitter.emit(this.appliedJob.data.totalSaved-1);
                },
                error: (err: any) => {
                    this.onerror(err);
                }
            })
        } else {
            // add to saved job (api)
            this.candidateService.saveJob(jobStatus).subscribe({
                next: (res: any) => {
                    console.log('saved job response', res);
                    // change the isSaved flag to true manually
                    const savedJobDataList = this.appliedJob.data.searchJobDataList;
                    const foundJob = savedJobDataList.find((job: any) => job.jobPostID === searchJobData.jobPostID);
                    if (foundJob) {
                        foundJob.isSaved = true;
                        foundJob.userSavedJobPostID = res.userSavedJobPostID;;
                    }
                    this.loaderService.hideLoading();
                    // TODO increase {{searchJobResponse.data.totalSaved}} value in candidate dashboard by 1
                    this.totalSavedEmitter.emit(this.appliedJob.data.totalSaved+1);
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
            if (this.page === 'applied-jobs') {
                this.ngOnInit();
            } else if (this.page === 'saved-jobs') {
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
            } else if (this.page === 'candidate-dashboard') {
                this.pageNumber.emit(this.pageOffSet);
            }
        }
    }
}
