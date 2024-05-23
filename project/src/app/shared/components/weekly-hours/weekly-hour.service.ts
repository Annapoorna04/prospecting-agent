import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { BehaviorSubject, Observable, map, of } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { DateTime } from 'luxon';
import moment from 'moment';
import { UserService } from '../../services/user.service';
@Injectable()
export class AvailabilityService {
    currentTiemZone: any
    loginData: any
    constructor(private http: HttpClient, @Inject(PLATFORM_ID) private platformId: Object, private userService: UserService) {
        if (isPlatformBrowser(this.platformId)) {

            this.currentTiemZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        }
    }

    weekDays = [
        { name: 'Monday', code: 'MON', value: 0 },
        { name: 'Tuesday', code: 'TUE', value: 1 },
        { name: 'Wednesday', code: 'WED', value: 2 },
        { name: 'Thursday', code: 'THU', value: 3 },
        { name: 'Friday', code: 'FRI', value: 4 },
        { name: 'Saturday', code: 'SAT', value: 5 },
        { name: 'Sunday', code: 'SUN', value: 6 }
    ]

    getAvailabilityByUserRedirect(token: any) {
        const url = `${environment.aggBaseUrl}/ScheduleInterview/getuseravailability?token=${token}`;
        return this.http.get<any>(url).pipe(
            map(response => {
                let result: any = this.remove12Data(response)
                result = this.getCurrentTimezoneDateTime(result)
                let finalResult: any = { data: result }
                finalResult = { data: this.mergeSameDateData(finalResult) }

                finalResult.data?.userAvailabilityDateTime.forEach((e: any) => {
                    e.date = this.convertToStartOfDay(e.date)
                })

                console.log(finalResult);

                return finalResult;
                return response;
            })
        );
    }


    getAvailabilityByUser() {

        this.loginData = this.userService.getLoginData()

        const url = `${environment.aggBaseUrl}/ScheduleInterview/getavailability?userID=${this.loginData?.companyID ? this.loginData?.companyID : this.loginData.user.userID}`;
        return this.http.get<any>(url).pipe(
            map(response => {
                let result = this.remove12Data(response)
                result = this.getCurrentTimezoneDateTime(result)
                let finalResult: any = { data: result }
                finalResult = { data: this.mergeSameDateData(finalResult) }

                finalResult.data?.userAvailabilityDateTime.forEach((e: any) => {
                    e.date = this.convertToStartOfDay(e.date)
                })

                console.log(finalResult);

                return finalResult;
                return response;
            })
        );
    }

    convertToStartOfDay(dateString: string): string {
        const date = new Date(dateString);
        const startOfDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
        return startOfDay.toISOString();
    }

    remove12Data(data: any) {
        console.log('function triggered');

        let temp: any = <any>{}
        let newDataWeek = data?.data.userAvailabilityDayTime.map((e: any, index: any) => {
            let fo = { ...e }
            if (fo?.availabilityTimeDTO.length > 0) {
                fo?.availabilityTimeDTO.forEach((dat: any, innerInd: any) => {
                    if (dat?.startTime == "12:00 AM" && dat?.endTime == "12:00 AM") {
                        fo?.availabilityTimeDTO.splice(innerInd, 1)
                    }
                })
                return fo
            }
        })
        newDataWeek = newDataWeek.filter((e: any, index: any) => {
            return e?.availabilityTimeDTO.length > 0
        })


        let newData = data?.data.userAvailabilityDateTime.map((e: any, index: any) => {
            let fo = { ...e }
            if (fo?.availabilityTimeDTO.length > 0) {
                fo?.availabilityTimeDTO.forEach((dat: any, innerInd: any) => {
                    if (dat?.startTime == "12:00 AM" && dat?.endTime == "12:00 AM") {
                        fo?.availabilityTimeDTO.splice(innerInd, 1)
                    }
                })
                return fo
            }
        })

        newData = newData.filter((e: any, index: any) => {
            return e?.availabilityTimeDTO.length > 0
        })


        temp.userAvailabilityDayTime = newDataWeek
        temp.userAvailabilityDateTime = newData
        return { data: temp }
    }

    mergeSameDateData(data: any) {
        let temp = { ...data?.data }

        temp.userAvailabilityDateTime = temp.userAvailabilityDateTime.map((e: any, index: any) => {
            let fo = { ...e }
            fo.date = moment(fo.date).format("YYYY-MM-DDTHH:mm:ss[Z]")
            return fo
        })

        let nedData = this.groupObjectsByDate(temp.userAvailabilityDateTime)
        temp.userAvailabilityDateTime = []
        nedData.forEach((e: any) => {
            let fo: any = {}
            fo.date = e[0].date
            fo.availabilityTimeDTO = []
            e.forEach((ea: any) => {
                fo.availabilityTimeDTO.push(...ea.availabilityTimeDTO)
            })
            temp.userAvailabilityDateTime.push(fo)
        })

        return temp
    }

    groupObjectsByDate(array: any) {
        const grouped: any = {};
        array.forEach((obj: any) => {
            const date = obj.date.split('T')[0];
            if (!grouped[date]) {
                grouped[date] = [];
            }
            grouped[date].push(obj);
        });

        return Object.values(grouped);
    }


    getCurrentTimezoneDateTime(data: any) {
        let temp = data.data

        let result: any = {
            userAvailabilityDateTime: [],
            userAvailabilityDayTime: []
        }

        temp.userAvailabilityDateTime.forEach((e: any, index: any) => {
            let fo: any = {}
            fo.date = e.date


            fo.availabilityTimeDTO = []
            e.availabilityTimeDTO.forEach((te: any, innerIndex: any) => {
                let convertedStartTime = null
                let convertedEndTime = null
                if (te?.startTime !== te?.endTime) {
                    convertedStartTime = this.convertToTargetTimeZone(te?.startTime)
                    convertedEndTime = this.convertToTargetTimeZone(te?.endTime)

                    convertedStartTime = this.roundTime(convertedStartTime)
                    convertedEndTime = this.roundTime(convertedEndTime)

                    let innerFo: any = {}
                    innerFo.startTime = convertedStartTime

                    innerFo.isInterviewScheduled = te?.isInterviewScheduled
                    innerFo.interviewScheduleID = te?.interviewScheduleID
                    innerFo.interviewScheduleTitle = te?.interviewScheduleTitle

                    if (this.checkTime(convertedStartTime, convertedEndTime)) {
                        innerFo.endTime = "12:00 PM"
                        let newFo: any = {}
                        const dateTime = DateTime.fromISO(e.date);
                        newFo.date = dateTime.plus({ days: 1 }).toUTC().toString();
                        newFo.availabilityTimeDTO = [
                            { startTime: "12:00 AM", endTime: convertedEndTime }
                        ]
                        result.userAvailabilityDateTime.push(newFo)
                    } else {
                        innerFo.endTime = convertedEndTime
                    }
                    fo.availabilityTimeDTO.push(innerFo)
                }
            })
            result.userAvailabilityDateTime.push(fo)
        })

        temp.userAvailabilityDayTime.forEach((e: any, index: any) => {
            let fo: any = {}
            fo.day = e.day

            let dayIndex: any = this.weekDays.findIndex(day => day.name === e.day);
            dayIndex = dayIndex == 6 ? 0 : dayIndex + 1

            fo.availabilityTimeDTO = []
            e.availabilityTimeDTO.forEach((te: any, innerIndex: any) => {
                if (te?.startTime !== te?.endTime) {
                    let convertedStartTime = this.convertToTargetTimeZone(te?.startTime)
                    let convertedEndTime = this.convertToTargetTimeZone(te?.endTime)

                    convertedStartTime = this.roundTime(convertedStartTime)
                    convertedEndTime = this.roundTime(convertedEndTime)

                    let innerFo: any = {}
                    innerFo.startTime = convertedStartTime
                    if (this.checkTime(convertedStartTime, convertedEndTime)) {
                        innerFo.endTime = "12:00 AM"
                        let newFo: any = {}
                        newFo.day = this.weekDays[dayIndex].name
                        newFo.availabilityTimeDTO = [
                            { startTime: "12:00 AM", endTime: convertedEndTime }
                        ]
                        result.userAvailabilityDayTime.push(newFo)
                    } else {
                        innerFo.endTime = convertedEndTime
                    }
                    fo.availabilityTimeDTO.push(innerFo)
                }
            })
            result.userAvailabilityDayTime.push(fo)
        })

        return result

    }

    roundTime(time: string): string {
        const momentTime = moment(time, 'hh:mm A');
        const roundedTime = momentTime.minute(Math.ceil(momentTime.minute() / 5) * 5);
        return roundedTime.format('hh:mm A');
    }

    convertToTargetTimeZone(time: string) {
        const formats = time.includes(':') ? ['h:mm', 'h:mm a'] : ['h', 'h a'];
        let timeUTC: any;
        for (const format of formats) {
            timeUTC = DateTime.fromFormat(time, format, { zone: 'UTC' });
            if (timeUTC.isValid) {
                break;
            }
        }
        if (!timeUTC.isValid) {
            return null;
        }
        let convertedTime = timeUTC.setZone(this.currentTiemZone).toFormat('h:mm a');
        return convertedTime;
    }

    checkTime(start: any, end: any) {
        const startTime = moment(start, 'HH:mm A');
        const endTime = moment(end, 'HH:mm A');
        const spansMidnight = startTime.isAfter(endTime);
        return spansMidnight;
    }

    generateTimeArray(): { name: string, value: string }[] {
        const times: { name: string, value: string }[] = [];
        const ampm = ['AM', 'PM'];

        for (let h = 0; h < 24; h++) {
            for (let m = 0; m < 60; m += 5) { // Increment minutes by 5
                const hour24 = h;
                const hour12 = (hour24 === 0) ? 12 : (hour24 > 12 ? hour24 - 12 : hour24);
                const hour = (hour12 < 10) ? '0' + hour12 : hour12; // Add leading zero if hour is less than 10
                const minute = (m < 10) ? '0' + m : m;
                const period = ampm[Math.floor(h / 12)];
                times.push({ name: `${hour}:${minute} ${period}`, value: `${hour24}:${minute}` });
            }
        }
        times.push({ name: `11:59 PM`, value: `23:59` });
        return times;
    }

}
