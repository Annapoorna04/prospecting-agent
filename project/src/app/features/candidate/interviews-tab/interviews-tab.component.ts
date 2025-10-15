import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'hb-interviews-tab-jobseeker',
  standalone: false,
  templateUrl: './interviews-tab.component.html',
  styleUrl: './interviews-tab.component.scss'
})

export class JobSeekerInterviewsTabComponent implements OnInit {
  activeTab = 'today';
  activeTabIndex = 0;

  interviewTabs = [
    { label: "Today's Interviews", value: 'today' },
    { label: 'Scheduled Interviews', value: 'scheduled' },
    { label: 'Interview History', value: 'history' }
  ];

  constructor(private router: Router, private route: ActivatedRoute) { }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      const tabValue = params['activeTab'];
      if (tabValue && ['today', 'scheduled', 'history'].includes(tabValue)) {
        this.activeTab = tabValue;
        this.activeTabIndex = this.interviewTabs.findIndex(tab => tab.value === tabValue);
      } else {
        this.activeTab = 'today';
        this.activeTabIndex = 0;
      }
    });
  }

  onInterviewTabClick(tabValue: string) {
    this.activeTab = tabValue;
    this.activeTabIndex = this.interviewTabs.findIndex(tab => tab.value === tabValue);
    this.router.navigateByUrl(`jobseeker/interviews?activeTab=${tabValue}`);
  }


  changeIndex(index: any) {
    this.activeTabIndex = index.index
    this.router.navigateByUrl(`jobseeker/interviews?activeTab=${index.index}`)
  }
}
