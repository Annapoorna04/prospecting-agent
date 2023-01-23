import { Component, OnInit } from '@angular/core';
import { FormControl } from '@angular/forms';
import { CountriesService, ICountryStateCity } from '../../services/countries.service';

@Component({
  selector: 'hb-countries',
  templateUrl: './countries.component.html',
  styleUrls: ['./countries.component.scss']
})
export class CountriesComponent implements OnInit {

  countryControl: FormControl = new FormControl('');
  stateControl: FormControl = new FormControl('');
  cityControl: FormControl = new FormControl('');

  countries: ICountryStateCity[] = [];
  states: ICountryStateCity[] = [];
  cities: ICountryStateCity[] = [];

  selectedCountry!: string;
  selectedState!: string;
  selectedCity!: string;

  constructor(private countryService: CountriesService) { }

  ngOnInit() {
    this.countryService.getCountries()
        .subscribe(countries =>  this.countries = countries);
  }

  onCountrySelection(event: any) {
  this.selectedCountry = event.value;
  console.log('Selected Country: ' + this.selectedCountry);

  this.countryService.getStatesByCountry(this.selectedCountry)
      .subscribe(states => this.states = states.sort((a,b) => a.name.localeCompare(b.name)));

  this.stateControl.setValue('');
  this.cityControl.setValue('');
  this.cities = [];
  }

  onStateSelection(event: any) {
    this.selectedState = event.value;
    console.log('Selected State: ' + this.selectedState);
  
    this.countryService.getCitiesByState(this.selectedCountry, this.selectedState)
        .subscribe(cities => this.cities = cities);
  }

}
