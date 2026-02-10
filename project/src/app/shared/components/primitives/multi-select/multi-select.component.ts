import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { FormControl } from '@angular/forms';

@Component({
  selector: 'hb-multi-select',
  templateUrl: './multi-select.component.html',
  styleUrls: ['./multi-select.component.scss']
})
export class MultiSelectComponent implements OnChanges {
  @Input() control: FormControl = new FormControl();
  @Input() label?: string = '';
  @Input() placeholder: string = '';
  @Input() required?: boolean = false;
  @Input() options: any[] = [];
  @Input() defaultLabel: string = '';
  @Input() optionLabel: string = '';
  @Input() optionValue: string = '';
  @Input() display?: string = '';
  @Input() optionDisabled: string = '';
  @Input() disabled: boolean = false;
  @Input() group: boolean = false;
  @Input() hidden: boolean = false;
  @Input() requiredErrorMessage = '';
  @Input() appendTo: any = '';

  get effectivePlaceholder(): string {
    return this.placeholder || this.defaultLabel;
  }

  @Output() onChange: EventEmitter<any> = new EventEmitter();

  ngOnChanges(changes: SimpleChanges): void {
    if (this.control && (changes['disabled'] || changes['control'])) {
      if (this.disabled) {
        this.control.disable({ emitEvent: false });
      } else {
        this.control.enable({ emitEvent: false });
      }
    }
  }

  onChangeEvent(event: any) {
    this.onChange.emit(event);
  }
}
