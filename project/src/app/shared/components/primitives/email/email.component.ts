import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormControl } from '@angular/forms';

@Component({
  selector: 'hb-email',
  templateUrl: './email.component.html',
  styles: [`
  .p-inputtext.ng-dirty.ng-invalid {
    border-color: #FF0004!important;
  }
`]
})
export class EmailComponent {

  @Input() control: FormControl = new FormControl();
  @Input() label? = '';
  @Input() placeholder? = '';
  @Input() required?: any = false;
  @Input() inputGroup?: boolean;
  @Input() readonly: boolean = false;


  @Output() onChange: EventEmitter<any> = new EventEmitter();
  @Output() onBlur: EventEmitter<any> = new EventEmitter();

  handleChange(event: any) {
    this.onChange.emit(event);
  }  

  handleBlur(event: any) {
    this.onBlur.emit(event);
  }
}
