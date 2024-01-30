import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormControl } from '@angular/forms';

@Component({
  selector: 'hb-email',
  templateUrl: './email.component.html',
  styles: [`
  .p-inputtext.ng-dirty.ng-invalid {
    border-color: #B00020!important;
  }
`]
})
export class EmailComponent implements OnInit {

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

  ngOnInit(): void {
  }

  handleBlur(event: any) {
    this.onBlur.emit(event);
  }
}
