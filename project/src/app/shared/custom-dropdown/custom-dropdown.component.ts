import { Component, EventEmitter, Input, Output, OnInit, OnChanges, SimpleChanges, ElementRef, Renderer2, OnDestroy } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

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
  @Input() maxlength: number | null = null;
  @Input() inputValidation: 'months' | 'years' | null = null;
  @Output() selectionChange = new EventEmitter<any>();
  @Output() newValue = new EventEmitter<any>();
  @Output() searchChange = new EventEmitter<string>();

  isDropdownOpen = false;
  searchText: string = '';
  filteredOptions: any[] = [];
  private clickListener: (() => void) | null = null;
  private onChange: any = () => { };
  private onTouched: any = () => { };
  isDisabled = false;
  highlightedOptionIndex: number = -1;
  private searchSubject = new Subject<string>();

  constructor(private elRef: ElementRef, private renderer: Renderer2) { }

  ngOnInit(): void {
    this.filteredOptions = [...this.options];
    if (!this.searchText && this.selectedObject) {
      this.searchText = this.selectedObject[this.optionLabel];
    }
    
    // Setup debounced search for better performance
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(searchText => {
      this.searchText = searchText;
      this.filterOptions();
      // Emit search change event for parent component to handle API calls
      if (this.searchable && !this.inputValidation) {
        this.searchChange.emit(searchText);
      }
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['options']) {
      // Only reset filtered options if there's no search text
      if (!this.searchText) {
        this.filteredOptions = [...this.options];
      } else {
        // Re-filter with current search text
        this.filterOptions();
      }
    }
    
    // Handle selectedOption changes - this is crucial for searchable dropdowns
    if (changes['selectedOption']) {
      if (this.selectedObject && this.searchable) {
        // For searchable dropdowns, update the searchText to show the selected value
        this.searchText = this.selectedObject[this.optionLabel];
      }
    }
    
    // Handle both selectedOption and options changes
    if ((changes['selectedOption'] || changes['options']) && !this.searchText && this.selectedObject) {
      this.searchText = this.selectedObject[this.optionLabel];
    }
  }

  toggleDropdown() {
    this.isDropdownOpen = !this.isDropdownOpen;
    if (this.isDropdownOpen) {
      // For numeric inputs (years/months), clear search text to show all options when dropdown opens
      if (this.inputValidation === 'years' || this.inputValidation === 'months') {
        this.searchText = '';
      } else if (!this.searchable) {
        // For non-searchable inputs, also clear search text
        this.searchText = '';
      }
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
    this.searchSubject.complete();
  }

  writeValue(value: any): void {
    this.selectedOption = value;

    // For searchable dropdowns, also update the searchText to display the selected value
    if (this.searchable && value) {
      const selectedObj = this.selectedObject;
      if (selectedObj) {
        this.searchText = selectedObj[this.optionLabel];
      } else if (value && typeof value === 'object' && value[this.optionLabel]) {
        // Handle case where value is already the object with label
        this.searchText = value[this.optionLabel];
      }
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
      const searchLower = this.searchText.toLowerCase();
      this.filteredOptions = this.options.filter(option => {
        const optionLabel = option[this.optionLabel] || '';
        return optionLabel.toLowerCase().includes(searchLower);
      });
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
    // Handle numeric validation for years and months input
    if (this.inputValidation === 'years' || this.inputValidation === 'months') {
      const allowedKeys = ['Backspace', 'Tab', 'Enter', 'ArrowLeft', 'ArrowRight', 'Delete'];
      if (!allowedKeys.includes(event.key) && !/^\d$/.test(event.key)) {
        event.preventDefault();
        return;
      }
    }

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
      } else if (this.searchText && this.isSearchTextInOptions()) {
        // If the typed text matches an option, select that option
        const matchingOption = this.options.find(option => 
          (option[this.optionLabel] || '').toLowerCase() === this.searchText.toLowerCase()
        );
        if (matchingOption) {
          this.selectOption(matchingOption);
        }
        event.preventDefault();
      } else if (this.searchText && !this.isSearchTextInOptions()) {
        // If the typed text doesn't match any option, clear it and mark as invalid
        this.searchText = '';
        this.selectedOption = null;
        this.onChange(null);
        this.onTouched();
        event.preventDefault();
      }
    }
  }

  onSearchBlur() {
    if (this.searchText && this.isSearchTextInOptions()) {
      // If the typed text matches an option, select that option
      const matchingOption = this.options.find(option => 
        (option[this.optionLabel] || '').toLowerCase() === this.searchText.toLowerCase()
      );
      if (matchingOption) {
        this.selectOption(matchingOption);
      }
    } else if (this.searchText && !this.isSearchTextInOptions()) {
      // If the typed text doesn't match any option, clear it and mark as invalid
      this.searchText = '';
      this.selectedOption = null;
      this.onChange(null);
      this.onTouched();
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
    let found = this.options.find(opt => opt[this.optionValue] === this.selectedOption);
    if (!found && this.selectedOption !== null && this.selectedOption !== undefined) {
      found = this.options.find(opt => {
        const optValue = opt[this.optionValue];
        const selectedValue = this.selectedOption;
        return optValue == selectedValue || String(optValue) === String(selectedValue) || Number(optValue) === Number(selectedValue);
      });
    }

    return found || null;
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
      
      // If the typed text matches an option, select that option
      if (this.searchText && this.isSearchTextInOptions()) {
        const matchingOption = this.options.find(option => 
          (option[this.optionLabel] || '').toLowerCase() === this.searchText.toLowerCase()
        );
        if (matchingOption) {
          this.selectOption(matchingOption);
        }
      } else if (this.searchText && !this.isSearchTextInOptions()) {
        // If the typed text doesn't match any option, clear it and mark as invalid
        this.searchText = '';
        this.selectedOption = null;
        this.onChange(null);
        this.onTouched();
      } else {
        // For numeric inputs, restore the selected value in the input field
        if ((this.inputValidation === 'years' || this.inputValidation === 'months') && this.selectedObject) {
          this.searchText = this.selectedObject[this.optionLabel];
        }
      }
    }, 150);
  }

  validateInput(value: string): string {
    if (this.inputValidation === 'months') {
      // Only allow numeric values for months
      const numericValue = value.replace(/[^0-9]/g, '');

      // Handle leading zero case - if first digit is 0 and user types another digit, replace 0
      if (numericValue.length > 1 && numericValue.startsWith('0')) {
        const withoutLeadingZero = numericValue.substring(1);
        const numValue = parseInt(withoutLeadingZero, 10);
        if (numValue >= 0 && numValue <= 11) {
          return withoutLeadingZero;
        }
      }

      const numValue = parseInt(numericValue, 10);
      if (isNaN(numValue) || numValue < 0 || numValue > 11) {
        return '';
      }
      return numericValue;
    }
    if (this.inputValidation === 'years') {
      // Only allow numeric values for years
      const numericValue = value.replace(/[^0-9]/g, '');

      // Handle leading zero case - if first digit is 0 and user types another digit, replace 0
      if (numericValue.length > 1 && numericValue.startsWith('0')) {
        const withoutLeadingZero = numericValue.substring(1);
        const numValue = parseInt(withoutLeadingZero, 10);
        if (numValue >= 0 && numValue <= 100) {
          return withoutLeadingZero;
        }
      }

      const numValue = parseInt(numericValue, 10);
      if (isNaN(numValue) || numValue < 0 || numValue > 100) {
        return '';
      }
      return numericValue;
    }
    return value;
  }

  onInputChange(event: any) {
    const inputValue = event.target.value;

    // Only apply validation for numeric inputs (years/months)
    if (this.inputValidation === 'years' || this.inputValidation === 'months') {
      const validatedValue = this.validateInput(inputValue);

      if (validatedValue !== inputValue) {
        this.searchText = validatedValue;
        event.target.value = validatedValue;
      }
      // For numeric inputs, filter immediately
      this.filterOptions();
    } else {
      // For text inputs (like skills), use debounced search for better performance
      this.searchSubject.next(inputValue);
    }
  }

  onPaste(event: ClipboardEvent) {
    if (this.inputValidation === 'years' || this.inputValidation === 'months') {
      const pastedInput = event.clipboardData?.getData('text') || '';
      if (!/^\d+$/.test(pastedInput)) {
        event.preventDefault();
      }
    }
  }

  trackByOption(index: number, option: any): any {
    return option[this.optionValue] || index;
  }
} 
