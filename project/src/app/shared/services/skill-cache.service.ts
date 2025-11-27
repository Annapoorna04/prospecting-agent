import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { tap, catchError, map } from 'rxjs/operators';
import { CommonService } from './common.service';
@Injectable({
    providedIn: 'root'
})
export class SkillCacheService {
    private skillCache: any[] = [];
    private skillCacheSubject = new BehaviorSubject<any[]>([]);
    public skills$ = this.skillCacheSubject.asObservable();
    private isLoading = false;
    private loadPromise: Promise<any[]> | null = null;
    constructor(private commonService: CommonService) { }
    getSkills(forceRefresh: boolean = false): Observable<any[]> {
        if (this.skillCache.length > 0 && !forceRefresh) {
            return of(this.skillCache);
        }
        if (this.isLoading && this.loadPromise) {
            return new Observable(observer => {
                this.skills$.subscribe(skills => {
                    if (skills.length > 0) {
                        observer.next(skills);
                        observer.complete();
                    }
                });
            });
        }
        this.isLoading = true;
        this.loadPromise = new Promise((resolve, reject) => {
            this.commonService.getSkills(undefined, 20).subscribe({
                next: (response: any) => {
                    this.isLoading = false;
                    let skills: any[] = [];
                    if (response?.data && Array.isArray(response.data)) {
                        skills = response.data;
                    } else if (response?.success && response?.data) {
                        skills = Array.isArray(response.data) ? response.data : [];
                    }
                    this.skillCache = skills;
                    this.skillCacheSubject.next(skills);
                    resolve(skills);
                },
                error: (error) => {
                    this.isLoading = false;
                    console.error('Error loading skills:', error);
                    this.skillCache = [];
                    this.skillCacheSubject.next([]);
                    reject(error);
                }
            });
        });
        return new Observable(observer => {
            this.loadPromise!.then(skills => {
                observer.next(skills);
                observer.complete();
            }).catch(error => {
                observer.error(error);
            });
        });
    }
    searchSkills(searchText: string): Observable<any[]> {
        if (!searchText || searchText.trim() === '') {
            return this.getSkills();
        }
        return this.commonService.getSkills(searchText.trim()).pipe(
            map((response: any) => {
                const newSkills = response?.data || (response?.success && Array.isArray(response.data) ? response.data : []);
                this.mergeSkillsIntoCache(newSkills);
                return newSkills;
            }),
            catchError(error => {
                console.error('Error searching skills:', error);
                return of([]);
            })
        );
    }
    private mergeSkillsIntoCache(newSkills: any[]): void {
        const existingSkillIDs = new Set(this.skillCache.map((s: any) => s.skillID));
        const uniqueNewSkills = newSkills.filter((s: any) => !existingSkillIDs.has(s.skillID));
        if (uniqueNewSkills.length > 0) {
            this.skillCache = [ ...this.skillCache, ...uniqueNewSkills ];
            this.skillCacheSubject.next(this.skillCache);
        }
    }
    addSkillToCache(skill: any): void {
        if (!this.skillCache.find((s: any) => s.skillID === skill.skillID)) {
            this.skillCache = [ ...this.skillCache, skill ];
            this.skillCacheSubject.next(this.skillCache);
        }
    }
    getCachedSkills(): any[] {
        return [ ...this.skillCache ];
    }
    clearCache(): void {
        this.skillCache = [];
        this.skillCacheSubject.next([]);
    }
}
