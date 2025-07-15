import { Component, EventEmitter, Input, Output, OnInit, OnChanges, SimpleChanges, ElementRef, Renderer2, OnDestroy } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-custom-dropdown',
  templateUrl: './custom-dropdown.component.html',
  styleUrls: ['./custom-dropdown.component.scss'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: CustomDropdownComponent,
      multi: true
    }
  ]
})
export class CustomDropdownComponent implements OnInit, OnChanges, OnDestroy, ControlValueAccessor {
  @Input() options: any[] = [];
  @Input() selectedOption: any;
  @Input() placeholder: string = 'Select an option';
  @Input() searchable: boolean = false;
  @Input() customClass: string = '';
  @Input() showCheckmark: boolean = true;
  @Input() compareWith: ((a: any, b: any) => boolean) | null = null;
  @Input() optionLabel: string = 'label';
  @Input() optionValue: string = 'value';
  @Input() allowAddNew: boolean = false;
  @Output() selectionChange = new EventEmitter<any>();
  @Output() newValue = new EventEmitter<any>();

  isDropdownOpen = false;
  searchText: string = '';
  filteredOptions: any[] = [];
  private clickListener: (() => void) | null = null;
  private onChange: any = () => {};
  private onTouched: any = () => {};
  isDisabled = false;

  constructor(private elRef: ElementRef, private renderer: Renderer2) {}

  ngOnInit(): void {
    this.filteredOptions = [...this.options];
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['options']) {
      this.filteredOptions = [...this.options];
    }
  }

  toggleDropdown() {
    this.isDropdownOpen = !this.isDropdownOpen;
    if (this.isDropdownOpen) {
      this.searchText = '';
      this.filterOptions();
      this.addClickOutsideListener();
    } else {
      this.removeClickOutsideListener();
    }
  }

  private addClickOutsideListener() {
    if (!this.clickListener) {
      this.clickListener = this.renderer.listen('document', 'click', (event: Event) => {
        if (!this.elRef.nativeElement.contains(event.target)) {
          this.isDropdownOpen = false;
          this.removeClickOutsideListener();
        }
      });
    }
  }

  private removeClickOutsideListener() {
    if (this.clickListener) {
      this.clickListener();
      this.clickListener = null;
    }
  }

  ngOnDestroy(): void {
    this.removeClickOutsideListener();
  }

  writeValue(value: any): void {
    this.selectedOption = value;
  }
  registerOnChange(fn: any): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.isDisabled = isDisabled;
  }

  selectOption(option: any) {
    this.selectedOption = option;
    this.onChange(option);
    this.onTouched();
    this.selectionChange.emit(option);
    this.isDropdownOpen = false;
  }

  filterOptions() {
    if (!this.searchText) {
      this.filteredOptions = [...this.options];
      return;
    }
    this.filteredOptions = this.options.filter(option =>
      (option[this.optionLabel] || '').toLowerCase().includes(this.searchText.toLowerCase())
    );
  }

  isSelected(option: any): boolean {
    if (this.compareWith) {
      return this.compareWith(this.selectedOption, option);
    }
    // Default comparison by value
    return this.selectedOption?.[this.optionValue] === option[this.optionValue];
  }

  isSearchTextInOptions(): boolean {
    return this.options.some(option => (option[this.optionLabel] || '').toLowerCase() === this.searchText.toLowerCase());
  }

  onSearchKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' && this.searchText && !this.isSearchTextInOptions()) {
      this.addNewValue();
      event.preventDefault();
    }
  }

  onSearchBlur() {
    if (this.searchText && !this.isSearchTextInOptions()) {
      this.addNewValue();
    }
  }

  addNewValue() {
    const newValue = { label: this.searchText, value: this.searchText, isNew: true };
    this.selectionChange.emit(newValue);
    this.isDropdownOpen = false;
    this.searchText = '';
    this.filterOptions();
  }
} 
