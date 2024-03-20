import { Component, OnInit } from '@angular/core';
import { FormArray, FormControl, FormGroup, Validators } from '@angular/forms';

@Component({
  selector: 'hb-weekly-hours',
  templateUrl: './weekly-hours.component.html',
  styleUrl: './weekly-hours.component.scss'
})
export class WeeklyHoursComponent implements OnInit {

  weeklyHoursFormGroup: FormGroup = new FormGroup({})

  dayVisibility: { [key: string]: boolean } = {};
  showCalendar = false
  weekDays = [
    { name: 'Monday', code: 'MON' },
    { name: 'Tuesday', code: 'TUE' },
    { name: 'Wednesday', code: 'WED' },
    { name: 'Thursday', code: 'THU' },
    { name: 'Friday', code: 'FRI' },
    { name: 'Saturday', code: 'SAT' },
    { name: 'Sunday', code: 'SUN' }
  ]

  ngOnInit(): void {

    this.weekDays.forEach(day => {
      this.dayVisibility[day.code] = false; // Initially set to false (collapsed)
    });

    this.weeklyHoursFormGroup = new FormGroup({
      Sunday: new FormArray([]),
      Monday: new FormArray([]),
      Tuesday: new FormArray([]),
      Wednesday: new FormArray([]),
      Thursday: new FormArray([]),
      Friday: new FormArray([]),
      Saturday: new FormArray([]),
      availDate: new FormControl([]),
      availTimeAllDate: new FormArray([this.createWeeklyHours()])
    })
  }

  get getDateArray() {
    return this.weeklyHoursFormGroup.get('availTimeAllDate') as FormArray
  }

  createWeeklyHours() {
    return new FormGroup({
      fromTime: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      toTime: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    })
  }

  getFormArrayName(data: any) {
    return data
  }

  getFromarrayControls(data: any) {
    return this.weeklyHoursFormGroup.get(data) as FormArray
  }

  addData(data: any) {
    this.dayVisibility[data.code] = true
    this.getFromarrayControls(data.name)?.push(this.createWeeklyHours())
  }

  removeArrayData(data: any, index: any, code: any) {
    this.getFromarrayControls(data)?.removeAt(index)

    if (this.getFromarrayControls(data).value.length == 0) {
      this.dayVisibility[code] = false
    }

  }

  toogleElment(data: any) {

    if (this.getFromarrayControls(data.name).value.length == 0) {
      return
    }

    this.dayVisibility[data.code] = !this.dayVisibility[data.code];
    this.weekDays.forEach(day => {
      if (day.code !== data.code) {
        this.dayVisibility[day.code] = false;
      }
    });
  }

  selectedDate: any = new Date()

  dateWiseTime:any[] = []

  onChangeEndDate(e: any) {
    this.selectedDate = e
  }

  saveDateWiseTime() {
    let formObject = <any>{}
    formObject.date = this.selectedDate
    formObject.data = [this.getDateArray.value]
    this.dateWiseTime.push(formObject)
    this.selectedDate = new Date()
    this.getDateArray.reset()
    this.showCalendar = false
  }

  removeDatewiseData(data:any,index:any,innerIndex:any){
    console.log(data);
    console.log(index);
    console.log(innerIndex);
    
  }
}
