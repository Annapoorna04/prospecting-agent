import { Component, EventEmitter, Input, Output, OnInit, OnChanges, SimpleChanges, ElementRef, Renderer2, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-custom-dropdown',
  templateUrl: './custom-dropdown.component.html',
  styleUrls: ['./custom-dropdown.component.scss']
})
export class CustomDropdownComponent implements OnInit, OnChanges, OnDestroy {
  @Input() options: any[] = [];
  @Input() selectedOption: any;
  @Input() placeholder: string = 'Select an option';
  @Input() searchable: boolean = false;
  @Input() customClass: string = '';
  @Input() showCheckmark: boolean = true;
  @Output() selectionChange = new EventEmitter<any>();

  isDropdownOpen = false;
  searchText: string = '';
  filteredOptions: any[] = [];
  private clickListener: (() => void) | null = null;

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
        if (!this.elRef.nativeElement.contains(event.target) && !this.selectedOption) {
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

  selectOption(option: any) {
    this.selectedOption = option;
    this.selectionChange.emit(this.selectedOption);
    this.isDropdownOpen = false;
  }

  filterOptions() {
    if (!this.searchText) {
      this.filteredOptions = [...this.options];
      return;
    }
    this.filteredOptions = this.options.filter(option =>
      option.label.toLowerCase().includes(this.searchText.toLowerCase())
    );
  }
} 
