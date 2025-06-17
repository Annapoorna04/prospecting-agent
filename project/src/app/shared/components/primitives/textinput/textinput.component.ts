import { Component, Directive, EventEmitter, Input, Output } from '@angular/core';
import { FormControl } from '@angular/forms';
import { an } from '@fullcalendar/core/internal-common';

@Component({
  selector: 'hb-textinput',
  templateUrl: './textinput.component.html',
  styles: [`
    .p-inputtext.ng-dirty.ng-invalid {
      border-color: #B00020!important;
    }
  `]
})
export class TextinputComponent {

  @Input() control: FormControl = new FormControl();
  @Input() inputType? = 'text';
  @Input() label? = '';
  @Input() placeholder? = '';
  @Input() required?: boolean = false;
  @Input() inputGroup?: boolean;
  @Input() isPassword?: boolean = false;
  @Input() onlyLetters?: boolean = false;
  @Input() onlyNumbers?:boolean = false;
  @Input() zipCodeValidator: boolean = false;
  private _disabled: boolean = false;
  @Input() set disabled(value: boolean) {
    this._disabled = value;
    if (this.control) {
      if (value) {
        this.control.disable();
      } else {
        this.control.enable();
      }
    }
  }
  get disabled(): boolean {
    return this._disabled;
  }
  @Input() readonly: boolean = false;
  @Input() mask: string = ''
  @Input() isCanadaZip: boolean = false;
  @Output() onChange: EventEmitter<any> = new EventEmitter();
  @Output() onBlur: EventEmitter<any> = new EventEmitter();
  @Output() onKeyDown = new EventEmitter<boolean>();

  handleChange(event: any) {
    this.onChange.emit(event);
  }

  handleBlur(event: any) {
    this.onBlur.emit(event);
  }

  handleKeyDown(event: any){
    this.onKeyDown.emit(true);
  }
}
