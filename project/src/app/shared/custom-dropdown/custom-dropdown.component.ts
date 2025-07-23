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
  @Input() multiSelect: boolean = false;
  @Input() clearOnSelect: boolean = false;
  @Input() error: boolean = false;
  @Input() disabled: boolean = false;
  @Output() selectionChange = new EventEmitter<any>();
  @Output() newValue = new EventEmitter<any>();

  isDropdownOpen = false;
  searchText: string = '';
  filteredOptions: any[] = [];
  private clickListener: (() => void) | null = null;
  private onChange: any = () => { };
  private onTouched: any = () => { };
  isDisabled = false;
  highlightedOptionIndex: number = -1;

  constructor(private elRef: ElementRef, private renderer: Renderer2) { }

  ngOnInit(): void {
    this.filteredOptions = [...this.options];
    if (!this.searchText && this.selectedObject) {
      this.searchText = this.selectedObject[this.optionLabel];
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['options']) {
      this.filteredOptions = [...this.options];
      
      // If we have a selectedOption but it's not a full option object, try to find it in the new options
      if (this.selectedOption && this.options && this.options.length > 0) {
        if (typeof this.selectedOption === 'number' || typeof this.selectedOption === 'string') {
          const foundOption = this.options.find(option => option[this.optionValue] === this.selectedOption);
          if (foundOption) {
            this.selectedOption = foundOption;
          }
        }
      }
    }
    if ((changes['selectedOption'] || changes['options']) && this.selectedObject) {
      this.searchText = this.selectedObject[this.optionLabel];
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
    if (value && this.options && this.options.length > 0) {
      // If value is a primitive (like ID), find the corresponding option
      if (typeof value === 'number' || typeof value === 'string') {
        const foundOption = this.options.find(option => option[this.optionValue] === value);
        this.selectedOption = foundOption || value;
      } else {
        // If value is already an option object, use it directly
        this.selectedOption = value;
      }
    } else {
      this.selectedOption = value;
    }
    
    // Manually trigger searchText update for searchable dropdowns
    if (this.searchable && this.selectedObject) {
      this.searchText = this.selectedObject[this.optionLabel];
    }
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
    if (this.multiSelect) {
      let selectedArr = Array.isArray(this.selectedOption) ? [...this.selectedOption] : [];
      const value = option[this.optionValue];
      const idx = selectedArr.indexOf(value);
      if (idx > -1) {
        selectedArr.splice(idx, 1);
      } else {
        selectedArr.push(value);
      }
      this.selectedOption = selectedArr;
      this.onChange(selectedArr);
      this.onTouched();
      this.selectionChange.emit(selectedArr);
      this.searchText = '';
      this.filterOptions();
      // Keep dropdown open for multi-select
    } else {
      this.selectedOption = option;
      this.onChange(option);
      this.onTouched();
      this.selectionChange.emit(option);
      this.searchText = this.clearOnSelect ? '' : option[this.optionLabel];
      this.filterOptions();
      this.isDropdownOpen = false;
    }
  }

  filterOptions() {
    if (!this.searchText) {
      this.filteredOptions = [...this.options];
    } else {
      this.filteredOptions = this.options.filter(option =>
        (option[this.optionLabel] || '').toLowerCase().includes(this.searchText.toLowerCase())
      );
    }
    // Reset highlight if options change
    this.highlightedOptionIndex = this.filteredOptions.length > 0 ? 0 : -1;
  }

  isSelected(option: any): boolean {
    if (this.multiSelect) {
      return Array.isArray(this.selectedOption) && this.selectedOption.includes(option[this.optionValue]);
    }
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
    if (event.key === 'ArrowDown') {
      if (!this.isDropdownOpen) {
        this.isDropdownOpen = true;
        this.highlightedOptionIndex = 0;
      } else if (this.filteredOptions.length > 0) {
        this.highlightedOptionIndex = (this.highlightedOptionIndex + 1) % this.filteredOptions.length;
      }
      event.preventDefault();
    } else if (event.key === 'ArrowUp') {
      if (this.filteredOptions.length > 0) {
        this.highlightedOptionIndex = (this.highlightedOptionIndex - 1 + this.filteredOptions.length) % this.filteredOptions.length;
      }
      event.preventDefault();
    } else if (event.key === 'Enter') {
      if (this.isDropdownOpen && this.highlightedOptionIndex >= 0 && this.highlightedOptionIndex < this.filteredOptions.length) {
        this.selectOption(this.filteredOptions[this.highlightedOptionIndex]);
        event.preventDefault();
      } else if (this.searchText && !this.isSearchTextInOptions()) {
        this.addNewValue();
        event.preventDefault();
      }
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

  get selectedObject() {
    if (this.selectedOption && typeof this.selectedOption === 'object') {
      return this.selectedOption;
    }
    
    const foundOption = this.options.find(opt => opt[this.optionValue] === this.selectedOption);
    return foundOption || null;
  }

  openDropdownOnInput() {
    this.isDropdownOpen = true;
    this.filterOptions();
    this.highlightedOptionIndex = -1;
  }

  onInputBlur() {
    setTimeout(() => {
      this.isDropdownOpen = false;
      this.onTouched();
    }, 150);
  }

  clearSelection(event: Event) {
    event.stopPropagation(); // Prevent dropdown from opening
    this.selectedOption = null;
    this.searchText = '';
    this.onChange(null);
    this.onTouched();
    this.selectionChange.emit(null);
    this.filterOptions();
  }
} 
