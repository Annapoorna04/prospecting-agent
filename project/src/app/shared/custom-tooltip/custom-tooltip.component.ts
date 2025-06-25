import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'hb-custom-tooltip',
  templateUrl: './custom-tooltip.component.html',
  styleUrls: ['./custom-tooltip.component.scss']
})
export class CustomTooltipComponent {
  @Input() iconSrc: string = 'assets/images-v2/info.svg';
  @Input() customClass: string = '';
  @Input() marginLeft: number = 6;
}
