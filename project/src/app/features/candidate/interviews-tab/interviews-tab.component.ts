import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'hb-interviews-tab-jobseeker',
  standalone: false,
  templateUrl: './interviews-tab.component.html',
  styleUrl: './interviews-tab.component.scss'
})

export class JobSeekerInterviewsTabComponent implements OnInit {
  activeTabIndex = 0;
  constructor(private router: Router, private route: ActivatedRoute) { }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      const tabIndex = params['activeTab'];
      this.activeTabIndex = tabIndex ? +tabIndex : 0;
    });
  }

  changeIndex(index: any) {
    this.activeTabIndex = index.index
    this.router.navigateByUrl(`jobseeker/interviews?activeTab=${index.index}`)
  }
}
