import { Component } from '@angular/core';
import { CommonService } from 'src/app/shared/services/common.service';

@Component({
  selector: 'hb-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss']
})
export class SidebarComponent {
  sidebarCollapse: boolean = false;
  constructor(private _commonService: CommonService) { }

  ngOnInit() {
    this._commonService.sidebarCollapsed$.subscribe(state => this.sidebarCollapse = state);
  }
}
