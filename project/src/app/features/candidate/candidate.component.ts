import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { NavigationEnd, Router, UrlTree } from '@angular/router';
import { Subscription } from 'rxjs';

@Component({
  selector: 'hb-candidate',
  templateUrl: './candidate.component.html',
  styleUrl: './candidate.component.scss'
})
export class CandidateComponent implements OnInit {
  registrationRoute:boolean = false
  subscription: Subscription | undefined
  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private router: Router,

  ) {
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.registrationRoute = this.router.url.startsWith('/jobseeker/jobseeker-registration') ? true : false
      //console.log(this.registrationRoute,this.router.url);
      
      this.subscription = this.router.events.subscribe((event) => {
        if (event instanceof NavigationEnd) {
          this.registrationRoute = this.router.url.startsWith('/jobseeker/jobseeker-registration') ? true : false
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
