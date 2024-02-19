import { Component, Input, OnInit, OnDestroy } from '@angular/core';
import { SearchJobResponse } from '../candidate';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';

@Component({
    selector: 'hb-applied-jobs',
    templateUrl: './applied-jobs.component.html',
    styleUrls: ['./applied-jobs.component.scss']
})
export class AppliedJobsComponent implements OnInit, OnDestroy {
    @Input() appliedJob!: SearchJobResponse;
    page = '';
    private routeSubscription!: Subscription;

    constructor(private route: ActivatedRoute) { }

    ngOnInit(): void {
        this.routeSubscription = this.route.url.subscribe(urlSegments => {
            if (urlSegments.length > 0) {
                this.page = urlSegments[0].path; //'candidate-dashboard', 'applied-jobs', 'saved-jobs'
            }
        });
        console.log('this.appliedJob', this.appliedJob);
    }

    ngOnDestroy(): void {
        if (this.routeSubscription) {
            this.routeSubscription.unsubscribe();
        }
    }

    applyJob(jobPostID: number) {
        // add to applied job (api)
        // change the isApplied flag to true
    }

    saveJob(isAlreadySaved: boolean, jobPostID: number) {
        if (isAlreadySaved) {
            // delete from saved job (api)
            // change the isSaved flag to false 
        } else {
            // add to saved job (api)
            // change the isSaved flag to true
        }
    }
}
