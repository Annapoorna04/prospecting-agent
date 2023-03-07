import { Component } from '@angular/core';
import { Store } from '@ngrx/store';

import { IAppState } from 'src/app/core/store/core.state';
import { CommonService } from 'src/app/shared/services/common.service';
import { selectShowSidebar } from 'src/app/core/store/core.selectors';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'hb-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss']
})
export class SidebarComponent {
  toggleSidebar$: Observable<boolean> = this.store.select(selectShowSidebar);
  
  constructor(private store: Store<IAppState>) { }
  images = {
    logo: `${environment.imageSrc}/logo-icon.png`,
    logotext: `${environment.imageSrc}/logo-text.png`,
  }
}
