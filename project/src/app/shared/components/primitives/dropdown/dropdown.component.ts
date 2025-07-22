import { Component, EventEmitter, Input, Output, OnInit } from '@angular/core';
import { FormControl } from '@angular/forms';

@Component({
  selector: 'hb-dropdown',
  templateUrl: './dropdown.component.html',
  styleUrls: ['./dropdown.component.scss'],
  styles: [`
  p-dropdown.ng-dirty.ng-invalid {
    border-color: #FF0004!important;
  }
`]
})
export class DropdownComponent implements OnInit {
  @Input() control: FormControl = new FormControl();
  @Input() label?: string = '';
  @Input() placeholder: string = '';
  @Input() required?: boolean = false;
  @Input() requiredErrorMessage = '';
  @Input() options: any[] = [];
  @Input() showClear: boolean = true;
  @Input() optionLabel: string = '';
  @Input() optionValue: string = '';
  @Input() optionDisabled: string = '';
  @Input() group: boolean = false;
  @Input() set disabled(value: boolean) {
    if (value) {
      this.control.disable();
    } else {
      this.control.enable();
    }
  }
  @Input() hidden: boolean = false;
  @Input() filter: boolean = false;
  @Input() showItemIcon: boolean = false;
  @Input() readonly: boolean = false;
  @Input() iconSrc: string = '';

  @Output() onChange: EventEmitter<any> = new EventEmitter();

  ngOnInit() {
    // Initialize the control's disabled state if needed
    if (this.control.disabled) {
      this.control.disable();
    }
  }

  onChangeEvent(event: any) {
    this.onChange.emit(event);
  }
}
