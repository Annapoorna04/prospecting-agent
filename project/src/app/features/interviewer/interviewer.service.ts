import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { HttpClient } from '@angular/common/http';
import { ISetAvailability } from './models/interviewer.model';

@Injectable()
export class InterviewerService {

  constructor(private http: HttpClient) { }

}
