import { AfterViewInit, Component, ViewEncapsulation,  } from '@angular/core';
import { ActivatedRoute, Params, Router, UrlSegment } from '@angular/router';
import { setAllCompaniesAction } from 'src/app/core/store/company/company.actions';
import { loadMasterDataAction } from 'src/app/core/store/master-data/master-data.actions';
import { CompanyService } from 'src/app/features/company/services/company.service';
import { pageTypeConstants } from '../../constants/shared.constants';
import { CommonService } from '../../services/common.service';
import { environment } from 'src/environments/environment';
import { ICurrentUser } from 'src/app/core/interfaces/current-user';
import { selectLoggedInUser } from 'src/app/core/store/core.selectors';
import { select, Store } from '@ngrx/store';
import { IAppState } from 'src/app/core/store/core.state';
import { Observable } from 'rxjs';
import { selectShowCurrentSession } from 'src/app/core/store/core.selectors';

@Component({
  selector: 'hb-authenticate',
  templateUrl: './authenticate.component.html',
  styleUrls: ['./authenticate.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class AuthenticateComponent implements AfterViewInit {
  currentUser$: Observable<ICurrentUser | null>;
  tabIndex: number = 0;
  page?: string;
  pageType?: string;
  pageTypes = pageTypeConstants;
  currentSession: string | null = null;

  constructor(private route: ActivatedRoute,
    private commonService: CommonService,
    private store: Store<IAppState>,
    private companyService: CompanyService,
    private router: Router
    ) { 
      this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
    }

  ngOnInit(): void {
    // TODO: Move this call to master data effect.
    this.commonService.getMasterData().subscribe(masterData => {
      this.store.dispatch(loadMasterDataAction({masterData}));
    });

    this.route.params.subscribe((params: Params) => {
      this.page = (this.route.snapshot.url as UrlSegment[])[0].path;
      this.pageType = params['type'];
    })
    this.store.pipe(select(selectShowCurrentSession)).subscribe(session => {
      this.currentSession = session;
    })
    // console.log('Route:', this.route.snapshot.routeConfig?.path);
    // this.page = this.route.snapshot.routeConfig?.path ?? '';
    // console.log('Page type rotue: ', this.route.snapshot.parent?.routeConfig?.path);
    // this.pageType = this.route.snapshot.parent?.routeConfig?.path ?? '';
    // console.log('Page type: ', this.pageType);
    this.switchTab();
  }
  ngAfterViewInit() {
    this.currentUser$.subscribe(userData =>{
     if(userData !== null){
      this.router.navigateByUrl(`/${this.currentSession}/dashboard`);
     }
    })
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
