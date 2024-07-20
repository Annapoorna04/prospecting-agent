import { Injectable } from "@angular/core";


@Injectable()
export class NewConversionService {

    adjustAvailabilityData(initialData: any, finalData: any): any {
        const adjustedData: any = {
            userAvailabilityDateTime: [],
            userAvailabilityDayTime: []
        };

        // Process userAvailabilityDateTime
        for (const initial of initialData.userAvailabilityDateTime) {
            const foundInFinal = finalData.userAvailabilityDateTime.find((final: any) => final.date === initial.date);

            if (!foundInFinal) {
                // Case 1: Deleted from finalData
                adjustedData.userAvailabilityDateTime.push({ date: initial.date, availabilityTimeDTO: [] });
            } else if (!this.arraysAreEqual(initial.availabilityTimeDTO, foundInFinal.availabilityTimeDTO)) {
                // Case 3: Modified in finalData
                adjustedData.userAvailabilityDateTime.push(foundInFinal);
            }
            // Case 4: No change (do nothing)
        }

        // Check for newly added dates in finalData
        for (const final of finalData.userAvailabilityDateTime) {
            const foundInInitial = initialData.userAvailabilityDateTime.find((initial: any) => initial.date === final.date);
            if (!foundInInitial) {
                // Case 2: Newly added in finalData
                adjustedData.userAvailabilityDateTime.push(final);
            }
        }

        // Process userAvailabilityDayTime similarly
        for (const initial of initialData.userAvailabilityDayTime) {
            const foundInFinal = finalData.userAvailabilityDayTime.find((final: any) => final.day === initial.day);

            if (!foundInFinal) {
                adjustedData.userAvailabilityDayTime.push({ day: initial.day, availabilityTimeDTO: [] });
            } else if (!this.arraysAreEqual(initial.availabilityTimeDTO, foundInFinal.availabilityTimeDTO)) {
                adjustedData.userAvailabilityDayTime.push(foundInFinal);
            }
        }

        for (const final of finalData.userAvailabilityDayTime) {
            const foundInInitial = initialData.userAvailabilityDayTime.find((initial: any) => initial.day === final.day);
            if (!foundInInitial) {
                adjustedData.userAvailabilityDayTime.push(final);
            }
        }

        return adjustedData;
    }

    // Helper function to compare arrays of availabilityTimeDTO
    arraysAreEqual(arr1: any[], arr2: any[]): boolean {
        if (arr1.length !== arr2.length) return false;
        for (let i = 0; i < arr1.length; i++) {
            if (JSON.stringify(arr1[i]) !== JSON.stringify(arr2[i])) {
                return false;
            }
        }
        return true;
    }

    // Example usage:


    compareAvailabilityDataSets(initialData: any, currentData: any): any {
        // Deep clone initial and current data to avoid mutating original objects
        let initialTemp: any = JSON.parse(JSON.stringify(initialData));
        let currentTemp: any = JSON.parse(JSON.stringify(currentData));

        // Remove keys that are not relevant for comparison
        Object.keys(initialTemp).forEach(key => {
            if (Array.isArray(initialTemp[key]) && initialTemp[key].length === 0) {
                delete initialTemp[key];
            } else if (initialTemp[key].every((item: any) => item.availabilityTimeDTO.length === 0)) {
                delete initialTemp[key];
            }
        });

        Object.keys(currentTemp).forEach(key => {
            if (Array.isArray(currentTemp[key]) && currentTemp[key].length === 0) {
                delete currentTemp[key];
            } else if (currentTemp[key].every((item: any) => item.availabilityTimeDTO.length === 0)) {
                delete currentTemp[key];
            }
        });

        let resultTemp: any = {};

        // Merge userAvailabilityDayTime data for the same day before comparison
        initialTemp.userAvailabilityDayTime = this.mergeDayTimeData(initialTemp.userAvailabilityDayTime);
        currentTemp.userAvailabilityDayTime = this.mergeDayTimeData(currentTemp.userAvailabilityDayTime);

        // Compare userAvailabilityDateTime
        resultTemp.userAvailabilityDateTime = this.compareAvailabilityData(initialTemp.userAvailabilityDateTime, currentTemp.userAvailabilityDateTime);

        // Compare userAvailabilityDayTime
        resultTemp.userAvailabilityDayTime = this.compareDayTimeData(initialTemp.userAvailabilityDayTime, currentTemp.userAvailabilityDayTime);

        return resultTemp;
    }

    mergeDayTimeData(dayTimeData: any[]): any[] {
        if (!dayTimeData) return []

        let mergedData: any[] = [];

        dayTimeData.forEach(item => {
            let existingItemIndex = mergedData.findIndex(i => i.day === item.day);
            if (existingItemIndex !== -1) {
                // Update existing item's availabilityTimeDTO
                mergedData[existingItemIndex].availabilityTimeDTO = this.mergeAvailabilityTimeDTO(
                    mergedData[existingItemIndex].availabilityTimeDTO,
                    item.availabilityTimeDTO
                );
            } else {
                // Add new item
                mergedData.push({
                    day: item.day,
                    availabilityTimeDTO: JSON.parse(JSON.stringify(item.availabilityTimeDTO))
                });
            }
        });
        return mergedData;

    }

    compareAvailabilityData(initialData: any[], currentData: any[]): any[] {
        if (!initialData || !currentData) {
            if (currentData) {
                return currentData
            } else if (initialData) {
                let te = initialData.map((e: any) => {
                    let fo = { ...e }
                    fo.availabilityTimeDTO = []
                    return fo
                })
                return te
            } else {
                return []
            }
        }

        let result: any[] = [];


        currentData.forEach((currentItem: any) => {
            let matchIndex = initialData.findIndex((initialItem: any) => initialItem.date === currentItem.date);
            if (matchIndex === -1) {
                // New item in currentData
                result.push(currentItem);
            } else {
                // Compare availabilityTimeDTO arrays
                let updatedDTO = this.updateAvailabilityTimeDTO(initialData[matchIndex].availabilityTimeDTO, currentItem.availabilityTimeDTO);
                if (updatedDTO.length > 0) {
                    result.push({
                        date: currentItem.date,
                        availabilityTimeDTO: updatedDTO
                    });
                }
                // Remove from initialData once compared
                initialData.splice(matchIndex, 1);
            }
        });

        // Items deleted from initialData should not be included if updated
        initialData.forEach((deletedItem: any) => {
            result.push({
                date: deletedItem.date,
                availabilityTimeDTO: [] // Or you can set this to an empty array as needed
            });
        });
        return result;
    }

    compareDayTimeData(initialData: any[], currentData: any[]): any[] {
        let result: any[] = [];

        currentData.forEach((currentItem: any) => {
            let matchIndex = initialData.findIndex((initialItem: any) => initialItem.day === currentItem.day);
            if (matchIndex === -1) {
                // New item in currentData
                result.push(currentItem);
            } else {
                // Compare availabilityTimeDTO arrays
                let updatedDTO = this.updateAvailabilityTimeDTO(initialData[matchIndex].availabilityTimeDTO, currentItem.availabilityTimeDTO);
                if (updatedDTO.length > 0) {
                    result.push({
                        day: currentItem.day,
                        availabilityTimeDTO: updatedDTO
                    });
                }
                // Remove from initialData once compared
                initialData.splice(matchIndex, 1);
            }
        });

        // Items deleted from initialData should not be included if updated
        initialData.forEach((deletedItem: any) => {
            result.push({
                day: deletedItem.day,
                availabilityTimeDTO: [] // Or you can set this to an empty array as needed
            });
        });
        return result;
    }

    updateAvailabilityTimeDTO(initialDTO: any[], currentDTO: any[]): any[] {
        let updatedDTO: any[] = [];

        currentDTO.forEach(currentItem => {
            let match = initialDTO.find(initialItem => initialItem.startTime === currentItem.startTime && initialItem.endTime === currentItem.endTime);
            if (!match) {
                // New item in currentDTO
                updatedDTO.push(currentItem);
            }
        });

        return updatedDTO;
    }


    mergeAvailabilityTimeDTO(arr1: any[], arr2: any[]): any[] {
        let mergedArray: any[] = [];

        // Merge items from arr1
        arr1.forEach(item => {
            let match = arr2.find(i => i.startTime === item.startTime && i.endTime === item.endTime);
            if (match) {
                // Merge existing item
                mergedArray.push({
                    startTime: item.startTime,
                    endTime: item.endTime,
                    isInterviewScheduled: item.isInterviewScheduled !== undefined ? item.isInterviewScheduled : match.isInterviewScheduled
                });
            } else {
                // Use item from arr1
                mergedArray.push(JSON.parse(JSON.stringify(item)));
            }
        });

        // Add items from arr2 not in arr1
        arr2.forEach(item => {
            let match = arr1.find(i => i.startTime === item.startTime && i.endTime === item.endTime);
            if (!match) {
                mergedArray.push(JSON.parse(JSON.stringify(item)));
            }
        });

        return mergedArray;
    }

    compareAvailabilityTimeDTO(initialData: any[], currentData: any[]): any[] {
        let result: any[] = [];

        currentData.forEach((currentItem: any) => {
            let match = initialData.find((initialItem: any) => initialItem.startTime === currentItem.startTime && initialItem.endTime === currentItem.endTime);
            if (!match) {
                // New item in currentData
                result.push(currentItem);
            }
        });

        // Items deleted from initialData
        initialData.forEach((deletedItem: any) => {
            let match = currentData.find((currentItem: any) => currentItem.startTime === deletedItem.startTime && currentItem.endTime === deletedItem.endTime);
            if (!match) {
                result.push({
                    startTime: deletedItem.startTime,
                    endTime: deletedItem.endTime
                });
            }
        });

        return result;
    }

}