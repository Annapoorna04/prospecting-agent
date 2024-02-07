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
      // this.handleRoute(this.router.url)
      this.registrationRoute = this.router.url.startsWith('/jobseeker/jobseeker-registration') ? true : false
      
      this.subscription = this.router.events.subscribe((event) => {
        if (event instanceof NavigationEnd) {
          // this.handleRoute(this.router.url);
          this.registrationRoute = this.router.url.startsWith('/jobseeker/jobseeker-registration') ? true : false
        }
      });

    }
  }

  private handleRoute(data: any) {
    let logdata: any = localStorage.getItem('loginData');
    let loginData: any = JSON.parse(logdata)

    if (loginData) {
      switch (true) {

        case !loginData.userDetail:
          console.log('case1', true)
          this.navigateTo('/jobseeker/jobseeker-registration');
          break;

        case loginData.userDetail:
          debugger
          console.log('case2', true)
          this.navigateTo(data);
          break;

        default:
          console.log('deafult', true)
          console.log(data)
          this.navigateTo(data);
          break;
      }
    } else {
      if (data.startsWith('/jobseeker')) {
        this.navigateTo('/home');
      } else {
        this.navigateTo(data);
      }
    }
  }

  private navigateTo(url: string) {
    const urlTree: UrlTree = this.router.parseUrl(url);
    this.router.navigateByUrl(urlTree);
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe()
    }
  }

}
