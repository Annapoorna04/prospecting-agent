import { Component, ViewEncapsulation } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { pageTypeConstants } from '../../constants/shared.constants';
@Component({
  selector: 'hb-authenticate',
  templateUrl: './authenticate.component.html',
  styleUrls: ['./authenticate.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class AuthenticateComponent {
  tabIndex: number = 0;
  page?: string;
  pageType?: string;
  pageTypes = pageTypeConstants;

  constructor(private route: ActivatedRoute) { }

  ngOnInit(): void {
    console.log('Route:', this.route.snapshot.routeConfig?.path);
    this.page = this.route.snapshot.routeConfig?.path ?? '';
    console.log('Page type rotue: ', this.route.snapshot.parent?.routeConfig?.path);
    this.pageType = this.route.snapshot.parent?.routeConfig?.path ?? '';
    console.log('Page type: ', this.pageType);
    this.switchTab();
  }

  switchTab() {
    this.page === 'signup' ? this.tabIndex = 1 : this.tabIndex = 0;
  }
}
