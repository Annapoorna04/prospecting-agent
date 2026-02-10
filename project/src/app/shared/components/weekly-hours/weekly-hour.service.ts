import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { BehaviorSubject, Observable, map, of } from 'rxjs';
import { DatePipe, isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { DateTime } from 'luxon';
import moment from 'moment';
import { UserService } from '../../services/user.service';
@Injectable()
export class AvailabilityService {
    // Remove browser timezone - will be set from API timezone data
    currentTiemZone: string = 'UTC'
    currentUtcOffset: string = '+00:00' // Store UTC offset from API
    loginData: any
    constructor(private http: HttpClient, @Inject(PLATFORM_ID) private platformId: Object, private userService: UserService, private datePipe: DatePipe) {
        // Remove browser timezone initialization - will be set from API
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
                let data12 = result.data12
                result = this.getCurrentTimezoneDateTime(result)
                let finalResult: any = { data: result }
                finalResult = { data: this.mergeSameDateData(finalResult) }

                finalResult.data?.userAvailabilityDateTime.forEach((e: any) => {
                    e.date = this.convertToStartOfDay(e.date)
                })
                finalResult.data12 = data12
                finalResult.data = this.cleanAndMergeAvailability(finalResult.data)
                return finalResult;
            })
        );
    }


    getAvailabilityByUser() {

        this.loginData = this.userService.getLoginData()

        const url = `${environment.aggBaseUrl}/ScheduleInterview/getavailability?userID=${this.loginData?.companyID ? this.loginData?.userID : this.loginData.user.userID}`;
        return this.http.get<any>(url).pipe(
            map(response => {
                // Extract utcOffset from API response and set timezone
                if (response?.data?.utcOffset) {
                    const timezoneData = {
                        timeZoneName: response?.data?.timeZoneName || 'UTC',
                        utcOffset: response.data.utcOffset
                    };
                    this.setTimezoneFromApi(timezoneData);
                }

                let result = this.remove12Data(response)
                let data12 = result.data12
                
                // Convert UTC dates and slots to timezone based on utcOffset
                result = this.convertUtcToTimezone(result, response?.data?.utcOffset || '+00:00')
                
                let finalResult: any = { data: result }
                finalResult = { data: this.mergeSameDateData(finalResult) }

                finalResult.data?.userAvailabilityDateTime.forEach((e: any) => {
                    e.date = this.convertToStartOfDay(e.date)
                })
                finalResult.data12 = data12
                finalResult.data = this.cleanAndMergeAvailability(finalResult.data)
                
                // Include timezone data in the response for calendar component
                finalResult.utcOffset = response?.data?.utcOffset || '+00:00';
                finalResult.timeZoneName = response?.data?.timeZoneName || 'UTC';
                
                return finalResult;
            })
        );
    }
    getCandidateAvailabilityV2(userId: string, date: string) {
        this.loginData = this.userService.getLoginData();
        const url = `${environment.aggBaseUrl}/ScheduleInterview/getavailabilityv2?userID=${userId}&date=${date}`;
        return this.http.get<any>(url);
    }

    /**
     * Set timezone from API data
     * @param timezoneData - Timezone data from API
     */
    setTimezoneFromApi(timezoneData: { timeZoneName?: string; utcOffset?: string }) {
        this.currentTiemZone = timezoneData?.timeZoneName || 'UTC';
        this.currentUtcOffset = timezoneData?.utcOffset || '+00:00';
        console.log('Timezone set from API:', {
            timeZoneName: this.currentTiemZone,
            utcOffset: this.currentUtcOffset
        });
    }

    /**
     * Convert UTC dates and slots to timezone based on utcOffset
     * @param data - Data containing UTC dates and time slots
     * @param utcOffset - UTC offset string (e.g., "+05:30", "-08:00")
     * @returns Converted data with timezone-adjusted dates and slots
     */
    convertUtcToTimezone(data: any, utcOffset: string): any {
        if (!utcOffset || utcOffset === '+00:00') {
            return data; // No conversion needed for UTC
        }

        const convertedData = JSON.parse(JSON.stringify(data));

        // Convert userAvailabilityDateTime (specific dates)
        if (convertedData.data?.userAvailabilityDateTime) {
            convertedData.data.userAvailabilityDateTime = convertedData.data.userAvailabilityDateTime.map((dateItem: any) => {
                const convertedDateItem = { ...dateItem };
                
                // Get the first time slot's start time to check for date boundary crossing
                const firstStartTime = dateItem.availabilityTimeDTO?.[0]?.startTime;
                
                // Convert date from UTC to timezone (only if time crosses date boundary)
                convertedDateItem.date = this.convertUtcDateToTimezone(dateItem.date, utcOffset, firstStartTime);
                
                // Convert time slots from UTC to timezone (24-hour format)
                if (convertedDateItem.availabilityTimeDTO) {
                    convertedDateItem.availabilityTimeDTO = convertedDateItem.availabilityTimeDTO.map((timeSlot: any) => {
                        const convertedTimeSlot = { ...timeSlot };
                        
                        // Convert start time from UTC to timezone (24-hour format)
                        if (timeSlot.startTime) {
                            convertedTimeSlot.startTime = this.convertUtcTimeToTimezone(timeSlot.startTime, utcOffset);
                        }
                        
                        // Convert end time from UTC to timezone (24-hour format)
                        if (timeSlot.endTime) {
                            convertedTimeSlot.endTime = this.convertUtcTimeToTimezone(timeSlot.endTime, utcOffset);
                        }
                        
                        return convertedTimeSlot;
                    }).filter((timeSlot: any) => {
                        // Filter out slots where startTime equals endTime (invalid time slots)
                        return !(timeSlot.startTime === timeSlot.endTime);
                    });
                }
                
                return convertedDateItem;
            });
        }

        // Convert userAvailabilityDayTime (weekly recurring)
        if (convertedData.data?.userAvailabilityDayTime) {
            convertedData.data.userAvailabilityDayTime = convertedData.data.userAvailabilityDayTime.map((dayItem: any) => {
                const convertedDayItem = { ...dayItem };
                
                // Convert time slots from UTC to timezone (24-hour format)
                if (convertedDayItem.availabilityTimeDTO) {
                    convertedDayItem.availabilityTimeDTO = convertedDayItem.availabilityTimeDTO.map((timeSlot: any) => {
                        const convertedTimeSlot = { ...timeSlot };
                        
                        // Convert start time from UTC to timezone (24-hour format)
                        if (timeSlot.startTime) {
                            convertedTimeSlot.startTime = this.convertUtcTimeToTimezone(timeSlot.startTime, utcOffset);
                        }
                        
                        // Convert end time from UTC to timezone (24-hour format)
                        if (timeSlot.endTime) {
                            convertedTimeSlot.endTime = this.convertUtcTimeToTimezone(timeSlot.endTime, utcOffset);
                        }
                        
                        return convertedTimeSlot;
                    }).filter((timeSlot: any) => {
                        // Filter out slots where startTime equals endTime (invalid time slots)
                        return !(timeSlot.startTime === timeSlot.endTime);
                    });
                }
                
                return convertedDayItem;
            });
        }

        return convertedData;
    }

    /**
     * Convert UTC date to timezone date only if time slot conversion crosses date boundary
     * @param utcDate - UTC date string
     * @param utcOffset - UTC offset string
     * @param startTime - Optional start time to check if date boundary is crossed
     * @returns Converted date string (only if time crosses date boundary)
     */
    convertUtcDateToTimezone(utcDate: string, utcOffset: string, startTime?: string): string {
        try {
            if (!utcDate || !utcOffset) {
                return utcDate;
            }

            // If no start time provided, don't convert the date
            if (!startTime) {
                return utcDate;
            }

            // Check if time conversion crosses date boundary
            const offsetMinutes = this.parseUtcOffsetToMinutes(utcOffset);
            
            // Parse the start time to get hours
            let hour24: number;
            if (startTime.includes('AM') || startTime.includes('PM')) {
                const match = startTime.match(/(\d+):(\d+) (AM|PM)/);
                if (match) {
                    const [_, hours, minutes, period] = match;
                    hour24 = parseInt(hours);
                    // Convert to 24-hour format
                    if (period === 'PM' && hour24 < 12) {
                        hour24 += 12;
                    } else if (period === 'AM' && hour24 === 12) {
                        hour24 = 0;
                    }
                } else {
                    return utcDate;
                }
            } else {
                const [hours] = startTime.split(':').map(Number);
                hour24 = hours;
            }

            // Apply offset to check if it crosses date boundary
            let localHour = hour24 + Math.floor(offsetMinutes / 60);
            
            // Only convert date if time crosses date boundary (goes to previous or next day)
            if (localHour < 0 || localHour >= 24) {
                const utcDateTime = new Date(utcDate);
                const localDateTime = new Date(utcDateTime.getTime() + (offsetMinutes * 60 * 1000));
                return localDateTime.toISOString();
            }
            
            // No date boundary crossed, return original date
            return utcDate;
        } catch (error) {
            return utcDate;
        }
    }

    /**
     * Convert UTC time to timezone time (24-hour format)
     * @param utcTime - UTC time string (can be 12-hour or 24-hour format)
     * @param utcOffset - UTC offset string
     * @returns Converted time string in 24-hour format (HH:mm)
     */
    convertUtcTimeToTimezone(utcTime: string, utcOffset: string): string {
        try {
            if (!utcTime || !utcOffset) {
                return utcTime;
            }

            // Parse UTC offset to minutes
            const offsetMinutes = this.parseUtcOffsetToMinutes(utcOffset);
            
            let hour24: number, minute: number;
            
            // Handle 12-hour format with AM/PM
            if (utcTime.includes('AM') || utcTime.includes('PM')) {
                const match = utcTime.match(/(\d+):(\d+) (AM|PM)/);
                if (match) {
                    const [_, hours, minutes, period] = match;
                    hour24 = parseInt(hours);
                    minute = parseInt(minutes);
                    
                    // Convert to 24-hour format
                    if (period === 'PM' && hour24 < 12) {
                        hour24 += 12;
                    } else if (period === 'AM' && hour24 === 12) {
                        hour24 = 0;
                    }
                } else {
                    console.warn('Unable to parse 12-hour time format:', utcTime);
                    return utcTime;
                }
            } else {
                // Handle 24-hour format
                if (utcTime.includes(':')) {
                    const [hours, minutes] = utcTime.split(':').map(Number);
                    hour24 = hours;
                    minute = minutes;
                    
                    if (isNaN(hour24) || isNaN(minute) || hour24 < 0 || hour24 > 23 || minute < 0 || minute > 59) {
                        console.warn('Invalid 24-hour time format:', utcTime);
                        return utcTime;
                    }
                } else {
                    console.warn('Unable to parse time format:', utcTime);
                    return utcTime;
                }
            }

            // Apply offset to get local time
            // Formula: local time = UTC time + utcOffset
            let localHour = hour24 + Math.floor(offsetMinutes / 60);
            let localMinute = minute + (offsetMinutes % 60);
            
            // Handle minute overflow
            if (localMinute >= 60) {
                localHour += 1;
                localMinute -= 60;
            } else if (localMinute < 0) {
                localHour -= 1;
                localMinute += 60;
            }
            
            // Handle hour overflow (wrap around to next/previous day)
            if (localHour >= 24) {
                localHour -= 24;
            } else if (localHour < 0) {
                localHour += 24;
            }
            
            // Format as 24-hour string (HH:mm)
            const formattedTime = `${localHour.toString().padStart(2, '0')}:${localMinute.toString().padStart(2, '0')}`;
            
            return formattedTime;
            
        } catch (error) {
            console.error('Error converting UTC time to timezone:', error);
            return utcTime;
        }
    }

    /**
     * Parse UTC offset string to minutes
     * @param utcOffset - UTC offset string (e.g., "+05:30", "-08:00")
     * @returns Offset in minutes
     */
    parseUtcOffsetToMinutes(utcOffset: string): number {
        try {
            if (typeof utcOffset === 'string') {
                const match = utcOffset.match(/^([+-])(\d{1,2}):(\d{2})$/);
                if (match) {
                    const [_, sign, hours, minutes] = match;
                    let offsetMinutes = parseInt(hours) * 60 + parseInt(minutes);
                    if (sign === '-') offsetMinutes = -offsetMinutes;
                    return offsetMinutes;
                } else {
                    // Handle other formats like "+530", "-330", etc.
                    const cleanOffset = utcOffset.replace(/^UTC/i, '').trim();
                    const offsetMatch = cleanOffset.match(/^([+-])?(\d{1,2})(?::?(\d{2}))?$/);
                    if (offsetMatch) {
                        const sign = (offsetMatch[1] === '-') ? -1 : 1;
                        const hh = parseInt(offsetMatch[2] || '0', 10);
                        const mi = parseInt(offsetMatch[3] || '0', 10);
                        return sign * (hh * 60 + mi);
                    }
                }
            }
            return 0; // Default to UTC if parsing fails
        } catch (error) {
            console.error('Error parsing UTC offset:', error);
            return 0;
        }
    }
    convertToUtc(data: any, utcOffset?: string) {
        try {
            let temp = this.convertToTargetTimeZoneInterviews(data, utcOffset)

            return { time: temp?.time, date: temp?.date }
        } catch (e) {
            return { time: data.time, date: data?.date }
        }

    }

    convertToUTCTime(data: any) {
        try {
            const date = new Date(data);
            const hours = date.getUTCHours();
            const minutes = date.getUTCMinutes();
            // Format as HH:mm (24-hour format)
            const formattedHours = hours.toString().padStart(2, '0');
            const formattedMinutes = minutes.toString().padStart(2, '0');
            let formattedTime = formattedHours + ':' + formattedMinutes;
            return formattedTime
        } catch (e) {
            return { data }
        }

    }

    cleanAndMergeAvailability(data: any): any {
        let temp: any = JSON.parse(JSON.stringify(data));

        // Filter out slots with both startTime and endTime as "00:00" in userAvailabilityDateTime
        temp.userAvailabilityDateTime = temp.userAvailabilityDateTime.map((entry: any) => {
            const filteredEntry = { ...entry };
            filteredEntry.availabilityTimeDTO = entry.availabilityTimeDTO.filter((timeSlot: any) => {
                // Filter out slots where startTime equals endTime (invalid time slots)
                return !(timeSlot.startTime === timeSlot.endTime);
            });
            return filteredEntry;
        });

        // Remove entries with empty availabilityTimeDTO arrays in userAvailabilityDateTime
        temp.userAvailabilityDateTime = temp.userAvailabilityDateTime.filter((entry: any) => {
            return entry.availabilityTimeDTO.length > 0;
        });

        // Filter out slots with both startTime and endTime as "00:00" in userAvailabilityDayTime
        temp.userAvailabilityDayTime = temp.data?.userAvailabilityDayTime.map((entry: any) => {
            const filteredEntry = { ...entry };
            filteredEntry.availabilityTimeDTO = entry.availabilityTimeDTO.filter((timeSlot: any) => {
                // Filter out slots where startTime equals endTime (invalid time slots)
                return !(timeSlot.startTime === timeSlot.endTime);
            });
            return filteredEntry;
        });

        // Remove entries with empty availabilityTimeDTO arrays in userAvailabilityDayTime
        temp.userAvailabilityDayTime = temp.userAvailabilityDayTime.filter((entry: any) => {
            return entry.availabilityTimeDTO.length > 0;
        });

        // Merge availabilityTimeDTO arrays with the same day in userAvailabilityDayTime
        let mergedDayTime: any = {};
        temp.userAvailabilityDayTime.forEach((entry: any) => {
            const day = entry.day;
            if (!mergedDayTime[day]) {
                mergedDayTime[day] = [];
            }
            mergedDayTime[day] = mergedDayTime[day].concat(entry.availabilityTimeDTO);
        });

        // Convert mergedDayTime back to array format and sort by day
        temp.userAvailabilityDayTime = Object.keys(mergedDayTime).map((day) => {
            return {
                day: day,
                availabilityTimeDTO: mergedDayTime[day].sort((a: any, b: any) => {
                    return this.compareTime(a.startTime, b.startTime);
                }),
            };
        }).sort((a: any, b: any) => {
            if (a.day < b.day) return -1;
            if (a.day > b.day) return 1;
            return 0;
        });

        // Sort userAvailabilityDateTime by date
        temp.userAvailabilityDateTime.sort((a: any, b: any) => {
            return this.compareDates(a.date, b.date);
        });

        // Sort availabilityTimeDTO within userAvailabilityDateTime entries
        temp.userAvailabilityDateTime.forEach((entry: any) => {
            entry.availabilityTimeDTO.sort((a: any, b: any) => {
                return this.compareTime(a.startTime, b.startTime);
            });
        });

        return temp;
    }

    // Helper s for sorting
    compareTime(timeA: string, timeB: string): number {
        const [hoursA, minutesA] = this.parseTime(timeA);
        const [hoursB, minutesB] = this.parseTime(timeB);

        if (hoursA !== hoursB) {
            return hoursA - hoursB;
        } else {
            return minutesA - minutesB;
        }
    }

    parseTime(timeStr: string): [number, number] {
        const [time, period] = timeStr.split(' ');
        const [hours, minutes] = time.split(':').map(Number);
        if (period === 'PM' && hours < 12) {
            return [hours + 12, minutes];
        } else if (period === 'AM' && hours === 12) {
            return [0, minutes];
        }
        return [hours, minutes];
    }

    compareDates(dateA: string, dateB: string): number {
        const parsedDateA = new Date(dateA).getTime();
        const parsedDateB = new Date(dateB).getTime();
        return parsedDateA - parsedDateB;
    }





    sortData(data: any) {
        return data
    }

    convertToStartOfDay(dateString: string): string {
        const date = new Date(dateString);
        const startOfDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
        return startOfDay.toISOString();
    }

    remove12Data(data: any) {
        let data12: any = []
        let temp: any = <any>{}
        let newDataWeek = data?.data.userAvailabilityDayTime.map((e: any, index: any) => {
            let fo = { ...e }
            if (fo?.availabilityTimeDTO.length > 0) {
                fo?.availabilityTimeDTO.forEach((dat: any, innerInd: any) => {
                    // Filter out slots where startTime equals endTime (invalid time slots)
                    if (dat?.startTime === dat?.endTime) {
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
                    // Filter out slots where startTime equals endTime (invalid time slots)
                    if (dat?.startTime === dat?.endTime) {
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
        return { data: temp, data12: data12 }
    }

    mergeSameDateData(data: any) {
        let temp = { ...data?.data }

        temp.userAvailabilityDateTime = temp.data?.userAvailabilityDateTime.map((e: any, index: any) => {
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
        temp.userAvailabilityDateTime.forEach((e: any) => {
            e.availabilityTimeDTO = this.filterAvailabilityTimes(e.availabilityTimeDTO);
        })
        return temp
    }

    filterAvailabilityTimes(times: any): any {
        const timeMap = new Map<string, any>();
        times.forEach((time: any) => {
            const key = `${time.startTime}-${time.endTime}`;
            if (!timeMap.has(key)) {
                timeMap.set(key, []);
            }
            timeMap.get(key)?.push(time);
        });
        const filteredTimes: any = [];
        timeMap.forEach(group => {
            if (group.length > 1) {
                const scheduledTimes = group.filter((time: any) => time.isInterviewScheduled);
                if (scheduledTimes.length > 0) {
                    filteredTimes.push(scheduledTimes[0]);
                } else {
                    filteredTimes.push(group[0]);
                }
            } else {
                filteredTimes.push(group[0]);
            }
        });

        return filteredTimes;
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
        let temp = data.data ? data.data : data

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
                    innerFo.companyName = te?.companyName
                    innerFo.interviewStatus = te?.interviewStatus
                    innerFo.interviewType = te?.interviewType
                    innerFo.jobPostTitle = te?.jobPostTitle

                    if (te?.endTime == '12:00 AM') {
                        innerFo.endTime = convertedStartTime
                        let newFo: any = {}
                        const dateTime = DateTime.fromISO(e.date);
                        newFo.date = dateTime.plus({ days: 1 }).toUTC().toString();
                        newFo.availabilityTimeDTO = [
                            { ...innerFo, startTime: convertedStartTime, endTime: convertedEndTime }
                        ]
                        result.userAvailabilityDateTime.push(newFo)
                        return
                    }


                    if (this.checkTime(convertedStartTime, convertedEndTime)) {
                        innerFo.endTime = convertedStartTime
                        let newFo: any = {}
                        const dateTime = DateTime.fromISO(e.date);
                        newFo.date = dateTime.plus({ days: 1 }).toUTC().toString();
                        newFo.availabilityTimeDTO = [
                            { startTime: convertedStartTime, endTime: convertedEndTime }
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

                    if (te?.endTime == '12:00 AM') {
                        innerFo.endTime = convertedStartTime
                        let newFo: any = {}
                        newFo.day = this.weekDays[dayIndex].name
                        newFo.availabilityTimeDTO = [
                            { startTime: convertedStartTime, endTime: convertedEndTime }
                        ]
                        result.userAvailabilityDayTime.push(newFo)
                        return
                    }

                    if (this.checkTime(convertedStartTime, convertedEndTime)) {
                        innerFo.endTime = convertedStartTime
                        let newFo: any = {}
                        newFo.day = this.weekDays[dayIndex].name
                        newFo.availabilityTimeDTO = [
                            { startTime: convertedStartTime, endTime: convertedEndTime }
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
        // If we have a specific UTC offset from API, avoid double conversion
        if (this.currentUtcOffset && this.currentUtcOffset !== '+00:00') {
            // Times from API are already in user's timezone, just format them
            const formats = time.includes(':') ? ['h:mm', 'h:mm a'] : ['h', 'h a'];
            let parsedTime: any;
            for (const format of formats) {
                parsedTime = DateTime.fromFormat(time, format);
                if (parsedTime.isValid) {
                    break;
                }
            }
            if (parsedTime && parsedTime.isValid) {
                return parsedTime.toFormat('h:mm a');
            }
        }

        // Fallback to original conversion logic for UTC or when no offset is available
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
        if (end.trim() === '12:00 AM') {
            return false;
        }
        // Parse times using moment.js
        const startTime = moment(start, 'HH:mm A');
        const endTime = moment(end, 'HH:mm A');
        // Check if startTime is after endTime (spans midnight)
        const spansMidnight = startTime.isAfter(endTime);

        return spansMidnight;
    }


    generateTimeArray(): { name: string, value: string }[] {
        const times: { name: string, value: string }[] = [];

        for (let h = 0; h < 24; h++) {
            const hour24 = h;
            const hour = (hour24 < 10) ? '0' + hour24 : hour24; // Add leading zero if hour is less than 10
            times.push({ name: `${hour}:00`, value: `${hour24}:00` });
        }
        return times;
    }

    generateTimeSlots(startTime: string, endTime: string): { name: string, value: string }[] {
        const times: { name: string, value: string }[] = [];

        // Convert start and end times to Date objects
        const start = this.convertTo24HourFormat(startTime);
        const end = this.convertTo24HourFormat(endTime);

        for (let h = start.hours; h <= end.hours; h++) {
            for (let m = (h === start.hours ? start.minutes : 0); m < 60; m += 15) {
                if (h === end.hours && m > end.minutes) break; // Adjust condition to include end time

                const hour24 = h;
                const hour = (hour24 < 10) ? '0' + hour24 : hour24;
                const minute = (m < 10) ? '0' + m : m;
                times.push({ name: `${hour}:${minute}`, value: `${hour24}:${minute}` });

                if (h === end.hours && m === end.minutes) break; // Break after adding the end time
            }
        }
        return times;
    }

    convertTo24HourFormat(time: string): { hours: number, minutes: number } {
        const [timePart, period] = time.split(' ');
        let [hours, minutes] = timePart.split(':').map(Number);

        if (period === 'PM' && hours < 12) {
            hours += 12;
        } else if (period === 'AM' && hours === 12) {
            hours = 0;
        }

        return { hours, minutes };
    }


    createTimeSlots(startTime: string, endTime: string, intervalTimes: string[]): { startTime: string, endTime: string }[] {
        const timeSlots: { startTime: string, endTime: string }[] = [];
        const startDate = this.convertTimeStringToDate(startTime);
        const endDate = this.convertTimeStringToDate(endTime);
        intervalTimes = intervalTimes.map(this.convertTo12HourFormat)
        timeSlots.push({
            startTime: startTime,
            endTime: intervalTimes[0] // Set the end time of the first slot to the first interval time
        });
        for (let i = 0; i < intervalTimes.length - 1; i++) {
            const currentStartTime = intervalTimes[i];
            const currentEndTime = intervalTimes[i + 1];

            timeSlots.push({
                startTime: currentStartTime,
                endTime: currentEndTime
            });
        }
        timeSlots.push({
            startTime: intervalTimes[intervalTimes.length - 1], // Set the start time of the last slot to the last interval time
            endTime: endTime
        });
        return timeSlots;
    }

    convertTimeStringToDate(timeString: string): Date {
        const [hour, minute] = timeString.split(':').map(Number);
        const date = new Date();
        date.setHours(hour, minute);
        return date;
    }

    convertTo12HourFormat(timeString: string): string {
        const [hourStr, minuteStr] = timeString.split(':').map(str => parseInt(str, 10));
        let hour = hourStr;
        let period = 'AM'; // Default period is AM
        if (hour >= 12) {
            period = 'PM';
            if (hour > 12) {
                hour -= 12;
            }
        }
        if (hour === 0) {
            hour = 12;
        }
        return `${hour}:${minuteStr.toString().padStart(2, '0')} ${period}`;
    }


    setAvailability(payload: any) {
        let temp: any
        if (!payload?.dataChangedToUtc) {
            let originalTemp = JSON.parse(JSON.stringify(payload))
            temp = this.ChangeToUTC(payload)
            temp = { ...originalTemp, ...temp }
        }
        
        // Ensure userID is properly set for authentication
        this.loginData = this.userService.getLoginData();
        if (payload?.dataChangedToUtc) {
            payload.userID = Number(`${this.loginData?.companyID ? this.loginData?.userID : this.loginData.user.userID}`);
        } else {
            temp.userID = `${this.loginData?.companyID ? this.loginData?.userID : this.loginData.user.userID}`;
        }
        
        // Convert to UTC using stored utcOffset if data is not already converted
        let finalPayload = payload?.dataChangedToUtc ? payload : temp;
        if (!payload?.dataChangedToUtc && this.currentUtcOffset) {
            finalPayload = this.convertPayloadToUTC(finalPayload, this.currentUtcOffset);
        }
        
        const url = `${environment.aggBaseUrl}/ScheduleInterview/setavailability`;
        return this.http.post<any>(url, finalPayload);
    }

    /**
     * Convert payload times to UTC using stored utcOffset
     * @param payload - The payload to convert
     * @param utcOffset - UTC offset string (e.g., "+05:30")
     * @returns Converted payload with UTC times
     */
    convertPayloadToUTC(payload: any, utcOffset: string): any {
        
        const convertedPayload = JSON.parse(JSON.stringify(payload));
        
        // Convert date-wise availability times to UTC
        if (convertedPayload.userAvailabilityDateTime && convertedPayload.userAvailabilityDateTime.length > 0) {
            convertedPayload.userAvailabilityDateTime = convertedPayload.userAvailabilityDateTime.map((dateItem: any) => {
                if (dateItem.availabilityTimeDTO && dateItem.availabilityTimeDTO.length > 0) {
                    const utcTimeSlots = dateItem.availabilityTimeDTO.map((timeSlot: any) => {
                        if (timeSlot.startTime && timeSlot.endTime) {
                            const utcStartTime = this.convertLocalTimeToUTC(timeSlot.startTime, utcOffset);
                            const utcEndTime = this.convertLocalTimeToUTC(timeSlot.endTime, utcOffset);
                            
                            return {
                                ...timeSlot,
                                startTime: utcStartTime,
                                endTime: utcEndTime
                            };
                        }
                        return timeSlot;
                    });
                    
                    return {
                        ...dateItem,
                        availabilityTimeDTO: utcTimeSlots
                    };
                }
                return dateItem;
            });
        }

        // Convert weekly availability times to UTC
        if (convertedPayload.userAvailabilityDayTime && convertedPayload.userAvailabilityDayTime.length > 0) {
            convertedPayload.userAvailabilityDayTime = convertedPayload.userAvailabilityDayTime.map((dayItem: any) => {
                if (dayItem.availabilityTimeDTO && dayItem.availabilityTimeDTO.length > 0) {
                    const utcTimeSlots = dayItem.availabilityTimeDTO.map((timeSlot: any) => {
                        if (timeSlot.startTime && timeSlot.endTime) {
                            const utcStartTime = this.convertLocalTimeToUTC(timeSlot.startTime, utcOffset);
                            const utcEndTime = this.convertLocalTimeToUTC(timeSlot.endTime, utcOffset);
                            
                            return {
                                ...timeSlot,
                                startTime: utcStartTime,
                                endTime: utcEndTime
                            };
                        }
                        return timeSlot;
                    });
                    
                    return {
                        ...dayItem,
                        availabilityTimeDTO: utcTimeSlots
                    };
                }
                return dayItem;
            });
        }

        // Mark that data has been converted to UTC
        convertedPayload.dataChangedToUtc = true;
        
        return convertedPayload;
    }

    /**
     * Convert local time to UTC using utcOffset
     * @param localTime - Time string in local timezone (e.g., "10:00")
     * @param utcOffset - UTC offset string (e.g., "+05:30")
     * @returns UTC time string (e.g., "04:30" for +05:30 offset)
     */
    convertLocalTimeToUTC(localTime: string, utcOffset: string): string {
        try {
            if (!localTime || !utcOffset) {
                console.warn('Invalid localTime or utcOffset for conversion');
                return localTime;
            }

            let hourNum: number, minuteNum: number;
            
            // Handle 12-hour format with AM/PM first
            if (localTime.includes('AM') || localTime.includes('PM')) {
                const match = localTime.match(/(\d+):(\d+) (AM|PM)/);
                if (match) {
                    const [hours, minutes, period] = match.slice(1);
                    hourNum = parseInt(hours);
                    minuteNum = parseInt(minutes);
                    
                    // Convert to 24-hour format
                    if (period === 'PM' && hourNum < 12) {
                        hourNum += 12;
                    } else if (period === 'AM' && hourNum === 12) {
                        hourNum = 0;
                    }
                } else {
                    console.warn('Unable to parse 12-hour time format:', localTime);
                    return localTime;
                }
            } else {
                // Handle 24-hour format
                if (localTime.includes(':')) {
                    const [hours, minutes] = localTime.split(':').map(Number);
                    hourNum = hours;
                    minuteNum = minutes;
                    
                    if (isNaN(hourNum) || isNaN(minuteNum) || hourNum < 0 || hourNum > 23 || minuteNum < 0 || minuteNum > 59) {
                        console.warn('Invalid 24-hour time format:', localTime);
                        return localTime;
                    }
                } else {
                    console.warn('Unable to parse time format:', localTime);
                    return localTime;
                }
            }

            // Convert UTC offset string to minutes (e.g., "+05:30" -> 330 minutes)
            let offsetMinutes = 0;
            if (typeof utcOffset === 'string') {
                const match = utcOffset.match(/^([+-])(\d{1,2}):(\d{2})$/);
                if (match) {
                    const [_, sign, hours, minutes] = match;
                    offsetMinutes = parseInt(hours) * 60 + parseInt(minutes);
                    if (sign === '-') offsetMinutes = -offsetMinutes;
                } else {
                    // Handle other formats like "+530", "-330", etc.
                    const cleanOffset = utcOffset.replace(/^UTC/i, '').trim();
                    const offsetMatch = cleanOffset.match(/^([+-])?(\d{1,2})(?::?(\d{2}))?$/);
                    if (offsetMatch) {
                        const sign = (offsetMatch[1] === '-') ? -1 : 1;
                        const hh = parseInt(offsetMatch[2] || '0', 10);
                        const mi = parseInt(offsetMatch[3] || '0', 10);
                        offsetMinutes = sign * (hh * 60 + mi);
                    }
                }
            } else {
                offsetMinutes = utcOffset;
            }
            
            // Calculate UTC time by subtracting the offset
            // Formula: UTC = local time - utcOffset
            let utcHour = hourNum - Math.floor(offsetMinutes / 60);
            let utcMinute = minuteNum - (offsetMinutes % 60);
            
            // Handle negative minutes (borrow from hours)
            if (utcMinute < 0) {
                utcHour -= 1;
                utcMinute += 60;
            }
            
            // Handle negative hours (wrap around to previous day)
            if (utcHour < 0) {
                utcHour += 24;
            }
            
            // Handle hours >= 24 (wrap around to next day)
            if (utcHour >= 24) {
                utcHour -= 24;
            }
            
            const utcTimeString = `${utcHour.toString().padStart(2, '0')}:${utcMinute.toString().padStart(2, '0')}`;
            

            return utcTimeString;
            
        } catch (error) {
            console.error('Error converting local time to UTC:', error);
            return localTime;
        }
    }

    setAvailabilityWithToken(payload: any) {
        let temp: any
        if (!payload?.dataChangedToUtc) {
            let originalTemp = JSON.parse(JSON.stringify(payload))
            temp = this.ChangeToUTC(payload)
            temp = { ...originalTemp, ...temp }

        }
        
        // Convert to UTC using stored utcOffset if data is not already converted
        let finalPayload = payload?.dataChangedToUtc ? payload : temp;
        if (!payload?.dataChangedToUtc && this.currentUtcOffset) {
            finalPayload = this.convertPayloadToUTC(finalPayload, this.currentUtcOffset);
        }
        
        const url = `${environment.aggBaseUrl}/ScheduleInterview/setuseravailability`;
        return this.http.post<any>(url, finalPayload);
    }


    ChangeToUTC(data: any) {
        let temp = data

        temp.userAvailabilityDateTime = temp.userAvailabilityDateTime.map((e: any, index: any) => {
            let fo = { ...e }
            fo.date = moment(fo.date).format("YYYY-MM-DDTHH:mm:ss[Z]")
            return fo
        })
        let result = this.getCurrentTimezoneDateTimeset(temp)
        let finalResult: any = this.mergeSameDateDataSet(result)
        return finalResult
    }


    mergeSameDateDataSet(data: any) {
        let temp = { ...data }

        temp.userAvailabilityDateTime = temp.userAvailabilityDateTime.map((e: any, index: any) => {
            let fo = { ...e }
            // FIXED: Don't convert to UTC - keep the original date to prevent day shift
            // Only format the date without timezone conversion
            if (typeof fo.date === 'string' && fo.date.includes('T')) {
                // If it's already an ISO string, just extract the date part
                fo.date = fo.date.split('T')[0] + 'T00:00:00';
            } else {
                // Format without timezone conversion to preserve the original date
                fo.date = moment(fo.date).format("YYYY-MM-DD") + 'T00:00:00';
            }
            return fo
        })

        let nedData = this.groupObjectsByDate(temp.userAvailabilityDateTime)
        let dayWiseData = JSON.parse(JSON.stringify(temp.userAvailabilityDayTime))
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

        temp.userAvailabilityDayTime = []
        dayWiseData.forEach((e: any) => {
            let fo: any = {}
            fo.day = e.day
            fo.availabilityTimeDTO = e.availabilityTimeDTO

            let ind = temp.userAvailabilityDayTime.findIndex((dat: any) => dat?.day == e?.day)
            if (ind == -1) {
                temp.userAvailabilityDayTime.push(fo)
            } else {
                temp.userAvailabilityDayTime[ind].availabilityTimeDTO = [...temp.userAvailabilityDayTime[ind].availabilityTimeDTO, ...e?.availabilityTimeDTO]
            }
        })

        return temp
    }

    sortAvailabilityData(temp: any) {
        temp.userAvailabilityDateTime.forEach((item: any) => {
            item.availabilityTimeDTO.sort((a: any, b: any) => this.compareTimeA(a.startTime, b.startTime));
        });

        temp.userAvailabilityDayTime.forEach((item: any) => {
            item.availabilityTimeDTO.sort((a: any, b: any) => this.compareTimeA(a.startTime, b.startTime));
        });

        return temp
    }

    compareTimeA(timeA: string, timeB: string) {
        const dateA = new Date('1970/01/01 ' + timeA);
        const dateB = new Date('1970/01/01 ' + timeB);
        return dateA.getTime() - dateB.getTime();
    }


    getCurrentTimezoneDateTimeset(data: any) {
        let temp = this.sortAvailabilityData(data)

        let result: any = {
            userAvailabilityDateTime: [],
            userAvailabilityDayTime: []
        }

        temp.userAvailabilityDateTime.forEach((e: any, index: any) => {
            let fo: any = {}
            fo.date = JSON.parse(JSON.stringify(e?.date))
            fo.availabilityTimeDTO = []
            e.availabilityTimeDTO.forEach((te: any, innerIndex: any) => {
                let convertedStartTime = null
                let convertedEndTime = null
                if (te?.startTime !== te?.endTime) {
                    // Use UTC times if available, otherwise convert from local time
                    convertedStartTime = te?.utcStartTime || this.convertToTargetTimeZoneSet(te?.startTime)
                    convertedEndTime = te?.utcEndTime || this.convertToTargetTimeZoneSet(te?.endTime)
                    convertedStartTime = this.roundTime(convertedStartTime)
                    convertedEndTime = this.roundTime(convertedEndTime)
                    let innerFo: any = {}
                    innerFo.startTime = convertedStartTime

                    innerFo.isInterviewScheduled = te?.isInterviewScheduled
                    innerFo.interviewScheduleID = te?.interviewScheduleID
                    innerFo.interviewScheduleTitle = te?.interviewScheduleTitle

                    if (convertedEndTime == "12:00 AM") {
                        let newFo: any = {}
                        const dateTime = DateTime.fromISO(JSON.parse(JSON.stringify(e?.date)));
                        newFo.date = dateTime.minus({ days: 1 }).toUTC().toString();
                        newFo.availabilityTimeDTO = [
                            { ...innerFo, startTime: convertedStartTime, endTime: convertedEndTime }
                        ]
                        result.userAvailabilityDateTime.push(newFo)
                        return
                    }

                    if (this.checkTime(convertedStartTime, convertedEndTime)) {
                        innerFo.endTime = "12:00 AM"
                        let newFo: any = {}
                        const dateTime = DateTime.fromISO(JSON.parse(JSON.stringify(e?.date)));
                        fo.date = dateTime.minus({ days: 1 }).toUTC().toString();
                        newFo.date = JSON.parse(JSON.stringify(e?.date))
                        newFo.availabilityTimeDTO = [
                            { startTime: "12:00 AM", endTime: convertedEndTime }
                        ]
                        result.userAvailabilityDateTime.push(JSON.parse(JSON.stringify(newFo)))
                    } else {
                        innerFo.endTime = convertedEndTime
                    }
                    fo.availabilityTimeDTO.push(innerFo)
                    if (e.availabilityTimeDTO.length > 1) {
                        result.userAvailabilityDateTime.push(JSON.parse(JSON.stringify(fo)))
                        fo.date = JSON.parse(JSON.stringify(e?.date))
                        fo.availabilityTimeDTO = []
                    }
                }
            })
            result.userAvailabilityDateTime.push(JSON.parse(JSON.stringify(fo)))
        })

        temp.userAvailabilityDayTime.forEach((e: any, index: any) => {
            let fo: any = {}
            fo.day = JSON.parse(JSON.stringify(e.day))

            let dayIndex: any = this.weekDays.findIndex(day => day.name === e.day);
            dayIndex = dayIndex == 0 ? 6 : dayIndex - 1

            fo.availabilityTimeDTO = []
            e.availabilityTimeDTO.forEach((te: any, innerIndex: any) => {
                if (te?.startTime !== te?.endTime) {
                    // Use UTC times if available, otherwise convert from local time
                    let convertedStartTime = te?.utcStartTime || this.convertToTargetTimeZoneSet(te?.startTime)
                    let convertedEndTime = te?.utcEndTime || this.convertToTargetTimeZoneSet(te?.endTime)

                    convertedStartTime = this.roundTime(convertedStartTime)
                    convertedEndTime = this.roundTime(convertedEndTime)

                    let innerFo: any = {}
                    innerFo.startTime = convertedStartTime


                    if (convertedEndTime == "12:00 AM") {
                        let newFo: any = {}
                        newFo.day = this.weekDays[dayIndex].name
                        newFo.availabilityTimeDTO = [
                            { ...innerFo, startTime: convertedStartTime, endTime: convertedEndTime }
                        ]
                        result.userAvailabilityDayTime.push(JSON.parse(JSON.stringify(newFo)))
                        return
                    }

                    if (this.checkTime(convertedStartTime, convertedEndTime)) {
                        innerFo.endTime = "12:00 AM"
                        let newFo: any = {}
                        fo.day = this.weekDays[dayIndex].name
                        newFo.day = JSON.parse(JSON.stringify(e.day))
                        newFo.availabilityTimeDTO = [
                            { startTime: "12:00 AM", endTime: convertedEndTime }
                        ]
                        result.userAvailabilityDayTime.push(JSON.parse(JSON.stringify(newFo)))
                    } else {
                        innerFo.endTime = convertedEndTime
                    }
                    fo.availabilityTimeDTO.push(JSON.parse(JSON.stringify(innerFo)))

                    if (e.availabilityTimeDTO.length > 1) {
                        result.userAvailabilityDayTime.push(JSON.parse(JSON.stringify(fo)))
                        fo.day = JSON.parse(JSON.stringify(e?.day))
                        fo.availabilityTimeDTO = []
                    }

                    // if (this.checkTime(convertedStartTime, convertedEndTime)) {
                    //     innerFo.endTime = "12:00 AM"
                    //     let newFo: any = {}
                    //     fo.day = this.weekDays[dayIndex].name
                    //     newFo.day = e?.day
                    //     newFo.availabilityTimeDTO = [
                    //         { startTime: "12:00 AM", endTime: convertedEndTime }
                    //     ]
                    //     result.userAvailabilityDayTime.push(newFo)
                    // } else {
                    //     innerFo.endTime = convertedEndTime
                    // }
                    // fo.availabilityTimeDTO.push(innerFo)
                }
            })
            result.userAvailabilityDayTime.push(fo)
        })

        return result

    }

    convertToTargetTimeZoneSet(time: string) {
        // If we have a specific UTC offset from API, avoid double conversion
        if (this.currentUtcOffset && this.currentUtcOffset !== '+00:00') {
            // Times from API are already in user's timezone, just format them
            const formats = time.includes(':') ? ['h:mm', 'h:mm a'] : ['h', 'h a'];
            let parsedTime: any;
            for (const format of formats) {
                parsedTime = DateTime.fromFormat(time, format);
                if (parsedTime.isValid) {
                    break;
                }
            }
            if (parsedTime && parsedTime.isValid) {
                return parsedTime.toFormat('h:mm a');
            }
        }

        // Fallback to original conversion logic for UTC or when no offset is available
        const formats = time.includes(':') ? ['h:mm', 'h:mm a'] : ['h', 'h a'];
        let timeUTC: any;
        for (const format of formats) {
            timeUTC = DateTime.fromFormat(time, format, { zone: this.currentTiemZone });
            if (timeUTC.isValid) {
                break;
            }
        }
        if (!timeUTC.isValid) {
            return null;
        }
        let convertedTime = timeUTC.setZone('UTC').toFormat('h:mm a');
        return convertedTime;
    }

    convertToDateISOString(dateString: any): string {
        if (typeof dateString === 'object') {
            const dateObj = new Date(dateString);
            const utcDate = new Date(Date.UTC(
                dateObj.getUTCFullYear(),
                dateObj.getUTCMonth(),
                dateObj.getUTCDate(),
                0, 0, 0, 0
            ));
            return utcDate.toISOString();
        }
        // If it's already an ISO string with time, return as-is
        if (typeof dateString === 'string' && dateString.includes('T') && dateString.includes(':')) {
            return new Date(dateString).toISOString(); // full ISO
        }
        // If it's a plain date (no time), attach midnight UTC
        return `${dateString.split('T')[0]}T00:00:00.000Z`;
    }


    convertToTargetTimeZoneInterviews(datetimeObject: any, utcOffset?: string) {
        if (!datetimeObject || !datetimeObject.date || !datetimeObject.time || typeof datetimeObject.date !== 'string' || typeof datetimeObject.time !== 'string') {
            return null; // Input validation: ensure date and time are present and of correct type
        }

        const { date, time } = datetimeObject;

        // Convert the date to Luxon DateTime object in UTC
        const datetimeUTC = DateTime.fromISO(date, { zone: 'UTC' });

        // Convert the time to Luxon DateTime object in UTC
        const timeUTC = DateTime.fromFormat(time, 'h:mm a', { zone: 'UTC' });

        // Validate the datetime and time objects
        if (!datetimeUTC.isValid || !timeUTC.isValid) {
            return null; // Validation: Ensure valid date/time formats
        }

        // Combine the date and time into a single DateTime object in UTC
        const combinedDateTimeUTC = datetimeUTC.set({
            hour: timeUTC.hour,
            minute: timeUTC.minute,
            second: timeUTC.second,
            millisecond: timeUTC.millisecond
        });

       
        let combinedDateTimeLocal: DateTime;
        if (utcOffset && utcOffset !== '+00:00' && utcOffset !== '') {
         
            const offsetMatch = utcOffset.match(/^([+-])(\d{2}):(\d{2})$/);
            if (offsetMatch) {
               
                const offsetString = `UTC${utcOffset}`;
                combinedDateTimeLocal = combinedDateTimeUTC.setZone(offsetString);
            } else {

                combinedDateTimeLocal = combinedDateTimeUTC.setZone(DateTime.local().zoneName);
            }
        } else {
            
            combinedDateTimeLocal = combinedDateTimeUTC.setZone(DateTime.local().zoneName);
        }

        // Format the resulting date and time
        const formattedDateTime = combinedDateTimeLocal.toFormat("yyyy-MM-dd'T'HH:mm:ssZZZ");

        let formattedTime: string;
        if (utcOffset && utcOffset !== '+00:00' && utcOffset !== '') {
            const offsetMatch = utcOffset.match(/^([+-])(\d{2}):(\d{2})$/);
            if (offsetMatch) {
                const offsetString = `UTC${utcOffset}`;
                formattedTime = timeUTC.setZone(offsetString).toFormat('HH:mm');
            } else {
                formattedTime = timeUTC.setZone(DateTime.local().zoneName).toFormat('HH:mm');
            }
        } else {
            formattedTime = timeUTC.setZone(DateTime.local().zoneName).toFormat('HH:mm');
        }

        return {
            date: this.convertToDateISOString(formattedDateTime).split('T')[0],
            time: formattedTime
        };
    }

     isDateTodayOrFuture(date: any) {
        const today = new Date(); // Get the current date and time
        today.setHours(0, 0, 0, 0); // Set to start of today
        
        const dateToCheck = new Date(date);
        dateToCheck.setHours(0, 0, 0, 0); // Normalize to start of the given date
        
        return dateToCheck >= today; // Return true if the date is today or in the future
    }

    setAvailabilityForNewInterviewer(payload: any) {
        const url = `${environment.aggBaseUrl}/ScheduleInterview/adduseravailability`;
        return this.http.post<any>(url, payload);
    }

}
