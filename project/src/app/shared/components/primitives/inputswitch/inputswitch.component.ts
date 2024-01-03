import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SharedModule } from 'primeng/api';
import { CoreModule } from '../../../../core/core.module';
import { FormControl } from '@angular/forms';

@Component({
  selector: 'hb-inputswitch',
  standalone: true,
  imports: [CommonModule, CoreModule],
  templateUrl: './inputswitch.component.html',
  styleUrl: './inputswitch.component.scss'
})
export class InputswitchComponent {
  @Input() control: FormControl = new FormControl();
  @Input() label? = '';
  @Input() name: string = '';
  @Input() value: string = '';
  @Input() onLabel: string = 'Yes';
  @Input() offLabel: string = 'No';
}
