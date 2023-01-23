import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class CountriesService {

// readonly COUNTRY_API = 'https://restcountries.com/v3.1';

readonly COUNTRYSTATECITY_API = 'https://api.countrystatecity.in/v1';
private COUNTRY_API_KEY: string = 'M1RxOURzSTlESzFJY1RRaHh6RVRRbHZhT0djamQ1NHVpN3VsdUV5Rg==';

options = {
  headers: new HttpHeaders({
    'X-CSCAPI-KEY' : this.COUNTRY_API_KEY
  })
};

  constructor(private http: HttpClient) { }

  // getAllCountries() {
  //   return this.http.get<any[]>(this.COUNTRY_API + '/all');    
  // }

  getCountries() {
    const url = this.COUNTRYSTATECITY_API + '/countries';
    return this.http.get<ICountryStateCity[]>(url, this.options);
  }

  getStatesByCountry(countryISO: string) {
    const url = `${this.COUNTRYSTATECITY_API}/countries/${countryISO}/states`;
    return this.http.get<ICountryStateCity[]>(url, this.options);
  }

  getCitiesByState(countryISO: string, stateISO: string) {
    const url = `${this.COUNTRYSTATECITY_API}/countries/${countryISO}/states/${stateISO}/cities`;
    return this.http.get<ICountryStateCity[]>(url, this.options);
  }
  
}

export interface ICountryStateCity {
  id: number;
  iso2: string;
  name: string;
}