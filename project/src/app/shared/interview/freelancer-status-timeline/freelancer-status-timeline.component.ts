import { Component, Input, OnInit } from '@angular/core';
import { FreelancerInterviewService } from '../../services/freelancer-interview.service';

@Component({
    selector: 'app-freelancer-status-timeline',
    templateUrl: './freelancer-status-timeline.component.html',
    styleUrls: ['./freelancer-status-timeline.component.scss']
})
export class FreelancerStatusTimelineComponent implements OnInit {
    @Input() freelancerId!: number;
    timeline: any[] = [];

    constructor(private interviewService: FreelancerInterviewService) { }

    ngOnInit(): void {
        if (this.freelancerId) {
            this.interviewService.getStatusTimeline(this.freelancerId).subscribe((data: any[]) => {
                this.timeline = data;
            });
        }
    }
}
