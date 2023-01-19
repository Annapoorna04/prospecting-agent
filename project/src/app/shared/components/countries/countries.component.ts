import { Component, OnInit } from '@angular/core';
import { FormControl } from '@angular/forms';
import { CountriesService } from '../../services/countries.service';

@Component({
  selector: 'hb-countries',
  templateUrl: './countries.component.html',
  styleUrls: ['./countries.component.scss']
})
export class CountriesComponent implements OnInit {

  countryControl: FormControl = new FormControl('');
  countries: any[] = [];

  constructor(private countryService: CountriesService) { }

  ngOnInit() {
    this.countryService.getAllCountries().subscribe(countries => 
      this.countries = countries.sort((a, b) => a.name.common.localeCompare(b.name.common))
      );
  }
}
