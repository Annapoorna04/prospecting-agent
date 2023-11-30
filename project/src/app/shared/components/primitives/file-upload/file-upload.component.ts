import { Component, EventEmitter, Input, Output, ViewChild, ElementRef } from '@angular/core';

@Component({
  selector: 'hb-file-upload',
  templateUrl: './file-upload.component.html',
  styleUrls: ['./file-upload.component.scss']
})
export class FileUploadComponent {
  // @Input() mode: string = 'basic'; // 'advanced', 'basic'
  @Input() mode: 'basic' | 'advanced' = 'basic';
  @Input() accept: string = '.jpg, .jpeg, .png, .pdf, .doc, .docx, .xls, .xlsx, .ppt, .pptx';
  @Input() maxFileSize: number = 2000000;
  @Input() fileLimit: number = 0;
  @Input() label: string = '';
  @Input() multiple: boolean = false;
  @Input() disabled: boolean = false;

  @Output() onUploadEvent: EventEmitter<any> = new EventEmitter();
  // Used with mode="advanced"
  @Output() onClearEvent: EventEmitter<any> = new EventEmitter();
  // Used with mode="advanced"
  @Output() onRemoveEvent: EventEmitter<any> = new EventEmitter();
  // Used with mode="advanced"
  @Output() onSelectEvent: EventEmitter<any> = new EventEmitter();

  basicFiles: File[] = [];
  @ViewChild('uploadInput') uploadInput?: ElementRef;

  onUpload(event: any) {
    this.onUploadEvent.emit(event);
  }

  // Used with mode="advanced"
  onClear() {
    this.onClearEvent.emit('OnClearEvent');
  }

  // Used with mode="advanced"
  onRemove(event: any) {
    this.onRemoveEvent.emit(event);
  }

  // Used with mode="advanced"
  onSelect(event: any) {
    this.onSelectEvent.emit(event);
  }

  handleFileUploadClick() {
    this.uploadInput?.nativeElement.click();
  }

  handleFileChange(event: any) {
    let errors = [];
    if ( this.maxFileSize ) {
      for(let item of event.target.files) {
        if ( item.size > this.maxFileSize ) {
          errors.push({error: 'MAXFILESIZE_EXCEEDED', filename: item.name, file: item});
        }
      }
    }

    if ( errors.length > 0 ) {
      return this.onUploadEvent.emit({errors});
    }

    for(let item of event.target.files) this.basicFiles.push(item);
    return this.onUploadEvent.emit({files: this.basicFiles});
  }
}
