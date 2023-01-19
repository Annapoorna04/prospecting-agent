import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class CountriesService {

readonly COUNTRY_API = 'https://restcountries.com/v3.1';

readonly COUNTRYSTATECITY_API = 'https://api.countrystatecity.in/v1';

  constructor(private http: HttpClient) { }

  getAllCountries() {
    return this.http.get<any[]>(this.COUNTRY_API + '/all');
  }

  getCountriesByName(partialName: string) {

  }
  
}