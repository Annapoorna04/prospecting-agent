import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormControl } from '@angular/forms';

@Component({
  selector: 'hb-numeric',
  templateUrl: './numeric.component.html',
  styleUrls: ['./numeric.component.css']
})
export class NumericComponent {

  @Input() control: FormControl = new FormControl();
  @Input() label = '';
  @Input() requiredErrorMessage = 'This field cannot be zero or empty!';
  @Input() showIncrementButtons = true;
  @Input() minValue = 0;
  @Input() value = 0;
  @Input() maxValue: any;
  @Input() allowDecimals = false;
  @Input() required?: boolean = false;
  @Output() onInput = new EventEmitter<number>();
  @Output() onKeyDown = new EventEmitter<boolean>();
  @Input() placeholder = '';
  
  constructor() { }

  onInputChange(input: any) {
    this.onInput.emit(input);
  }

  fun(){
    this.onKeyDown.emit(true);
  }
}
