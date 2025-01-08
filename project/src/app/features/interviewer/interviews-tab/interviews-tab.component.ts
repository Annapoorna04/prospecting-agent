import { Component, OnInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';

@Component({
  selector: 'hb-interviews-tab',
  standalone: false,
  templateUrl: './interviews-tab.component.html',
  styleUrl: './interviews-tab.component.scss'
})

export class InterviewsTabComponent implements OnInit {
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
    this.router.navigateByUrl(`interviewer/interviews?activeTab=${index.index}`)
  }
}
