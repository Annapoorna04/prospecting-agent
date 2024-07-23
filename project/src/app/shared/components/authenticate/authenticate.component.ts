import { AfterViewInit, Component, Inject, PLATFORM_ID, Renderer2, ViewEncapsulation, } from '@angular/core';
import { ActivatedRoute, Params, Router, UrlSegment } from '@angular/router';
import { pageTypeConstants } from '../../constants/shared.constants';
import { CommonService } from '../../services/common.service';
import { select, Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { ICurrentUser } from '../../../core/interfaces/current-user';
import { IAppState } from '../../../core/store/core.state';
import { selectLoggedInUser, selectShowCurrentSession } from '../../../core/store/core.selectors';
import { loadMasterDataAction } from '../../../core/store/master-data/master-data.actions';
import { environment } from '../../../../environments/environment';
import { CompanyService } from '../../../features/company/services/company.service';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { LoadingSpinnerService } from '../../services/loading-spinner.service';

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
  private script!: HTMLScriptElement;

  constructor(private route: ActivatedRoute,
    private commonService: CommonService,
    private store: Store<IAppState>,
    private companyService: CompanyService,
    private router: Router,  
    private renderer2: Renderer2,
    private loadingService: LoadingSpinnerService,
    @Inject(PLATFORM_ID) private platformId: Object,
    @Inject(DOCUMENT) private document: Document,
  ) {
    this.currentUser$ = this.store.pipe(select(selectLoggedInUser));
    this.route.params.subscribe((params: Params) => {
      this.page = (this.route.snapshot.url as UrlSegment[])[0].path;
      this.pageType = params['type'];
    })
  }

  ngOnInit(): void {
    // TODO: Move this call to master data effect.
    if (isPlatformBrowser(this.platformId)) {

      let data: any = localStorage.getItem('hiperbrains-state');
      if (data) {
        data = JSON.parse(data)
      }

      if (!data?.core?.masterData) {
        this.loadingService.showLoading()
        this.commonService.getMasterData().subscribe(masterData => {
          this.loadingService.hideLoading()
          this.store.dispatch(loadMasterDataAction({ masterData }));
        })
      }
    }

    this.store.pipe(select(selectShowCurrentSession)).subscribe(session => {
      this.currentSession = session;
    })
    this.switchTab();
  }

  ngAfterViewInit() {
    this.currentUser$.subscribe(userData => {
      if (userData !== null) {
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

  ngOnDestroy() {
    // this.removeScriptFromIndex();
  }

  removeScriptFromIndex() {
    if (this.script && this.script.parentNode) {
      this.renderer2.removeChild(this.script.parentNode, this.script);
    }
  }
}
