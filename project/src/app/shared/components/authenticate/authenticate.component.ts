import { Component, ViewEncapsulation } from '@angular/core';
import { ActivatedRoute, Params, Router, UrlSegment } from '@angular/router';
import { Store } from '@ngrx/store';
import { setAllCompaniesAction } from 'src/app/core/store/company/company.actions';
import { IAppState } from 'src/app/core/store/core.state';
import { loadMasterDataAction } from 'src/app/core/store/master-data/master-data.actions';
import { CompanyService } from 'src/app/features/company/services/company.service';
import { pageTypeConstants } from '../../constants/shared.constants';
import { CommonService } from '../../services/common.service';
import { environment } from 'src/environments/environment';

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

  constructor(private route: ActivatedRoute,
    private commonService: CommonService,
    private store: Store<IAppState>,
    private companyService: CompanyService,
    private router: Router
    ) { }

  ngOnInit(): void {
    // TODO: Move this call to master data effect.
    this.commonService.getMasterData().subscribe(masterData => {
      this.store.dispatch(loadMasterDataAction({masterData}));
    });

    this.route.params.subscribe((params: Params) => {
      this.page = (this.route.snapshot.url as UrlSegment[])[0].path;
      this.pageType = params['type'];
    })

    // console.log('Route:', this.route.snapshot.routeConfig?.path);
    // this.page = this.route.snapshot.routeConfig?.path ?? '';
    // console.log('Page type rotue: ', this.route.snapshot.parent?.routeConfig?.path);
    // this.pageType = this.route.snapshot.parent?.routeConfig?.path ?? '';
    // console.log('Page type: ', this.pageType);
    this.switchTab();
  }

  switchTab() {
    this.page === 'signup' ? this.tabIndex = 1 : this.tabIndex = 0;
  }

  changeTab(event: any) {
    event.index === 0 ? this.router.navigate(['login', this.pageType]) : this.router.navigate(['signup', this.pageType]);
  }
  images = {
    compbg: `${environment.imageSrc}/compnay-log-bg.png`,
    jobseeker: `${environment.imageSrc}/jobseeker.png`,
    interviewer: `${environment.imageSrc}/interviewer-icon.svg`,
    interviewerimg: `${environment.imageSrc}/interviewer-image.png`,

  }
}
