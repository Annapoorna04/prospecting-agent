import { Component, Input, Output, EventEmitter } from '@angular/core';
import { FormControl } from '@angular/forms';
import { CalendarTypeView } from 'primeng/calendar';

@Component({
  selector: 'hb-calendar-input',
  templateUrl: './calendar-input.component.html',
  styleUrls: ['./calendar-input.component.scss']
})
export class CalendarInputComponent {
  /**
   * @selectionMode = single/multiple/range
   */
  @Input() control: FormControl = new FormControl();
  @Input() inline: boolean = false;
  @Input() label?: string = '';
  @Input() placeholder: string = '';
  @Input() required?: boolean = false;
  @Input() readonlyInput: boolean = false;
  @Input() minDate!: Date;
  @Input() maxDate!: Date;
  @Input() disabledDates!: Date[];
  @Input() disabledDays: number[] = [];
  @Input() dateFormat: string = 'dd/mm/yy';
  @Input() showTime: boolean = false;
  @Input() hourFormat: string = '';
  @Input() showButtonBar: boolean = false;
  @Input() numberOfMonths: number = 1;
  @Input() view!: CalendarTypeView;
  @Input() touchUI: boolean = false;
  @Input() showTransitionOptions: string = '';
  @Input() hideTransitionOptions: string = '';
  @Input() disabled: boolean = false;
  @Input() showIcon: boolean = false;
  @Input() selectionMode: any = 'single';
  @Input() appendTo: any = '';
  @Input() showClear: boolean = true;

  @Output() onChange = new EventEmitter<Event>();

  handleSelectEvent(event: any) {
    this.onChange.emit(event);
  }
}
