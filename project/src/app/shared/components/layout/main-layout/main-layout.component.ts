import { Component, Input } from '@angular/core';

@Component({
  selector: 'hb-main-layout',
  templateUrl: './main-layout.component.html',
  styleUrls: ['./main-layout.component.scss']
})
export class MainLayoutComponent {
  @Input() isHome: boolean = false;
}
