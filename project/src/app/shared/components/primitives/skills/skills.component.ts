import { Component, Output, EventEmitter, Input } from '@angular/core';

@Component({
  selector: 'hb-skills',
  templateUrl: './skills.component.html',
  styleUrls: ['./skills.component.scss']
})
export class SkillsComponent {
  values!: string[];

  @Input() label!: string;
  @Input() max!: number;
  @Input() disabled!: boolean;
  @Input() placeholder!: string;
  @Input() allowDuplicate: boolean = true;
  @Input() addOnTab: boolean = false;
  @Input() addOnBlur: boolean = false;
  @Input() showClear: boolean = false;

  @Output() onAddEvent: EventEmitter<any> = new EventEmitter();
  @Output() onRemoveEvent: EventEmitter<any> = new EventEmitter();
  @Output() onChipClickEvent: EventEmitter<any> = new EventEmitter();
  @Output() onFocusEvent: EventEmitter<any> = new EventEmitter();
  @Output() onBlurEvent: EventEmitter<any> = new EventEmitter();
  @Output() onClearEvent: EventEmitter<any> = new EventEmitter();

  onAdd(event: any) {
    this.onAddEvent.emit(event);
  }

  onRemove(event: any) {
    this.onRemoveEvent.emit(event);
  }

  onChipClick(event: any) {
    this.onChipClickEvent.emit(event);
  }

  onFocus(event: any) {
    this.onFocusEvent.emit(event);
  }
  
  onBlur(event: any) {
    this.onBlurEvent.emit(event);
  }

  onClear() {
    this.onClearEvent.emit();
  }
}
