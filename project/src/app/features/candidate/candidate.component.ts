import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription } from 'rxjs';

@Component({
  selector: 'hb-candidate',
  templateUrl: './candidate.component.html',
  styleUrl: './candidate.component.scss'
})
export class CandidateComponent implements OnInit {
  registrationRoute:boolean = false
  footerShow: boolean = false
  subscription: Subscription | undefined
  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private router: Router,

  ) {
  }

  ngOnInit(): void {
    const urls = ['/jobseeker/jobseeker-registration','/jobseeker/candidate-dashboard']
    if (isPlatformBrowser(this.platformId)) {
      this.registrationRoute = this.router.url.startsWith('/jobseeker/jobseeker-registration')  ? true : false
      this.footerShow = urls.some((url)=>this.router.url.startsWith(url)) ? true : false
      
      this.subscription = this.router.events.subscribe((event) => {
        if (event instanceof NavigationEnd) {
          this.registrationRoute = this.router.url.startsWith('/jobseeker/jobseeker-registration') ? true : false
          this.footerShow = urls.some((url)=>this.router.url.startsWith(url)) ? true : false;
          //console.log(this.registrationRoute,this.router.url);
          
        }
      });

    }
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe()
    }
  }

}
