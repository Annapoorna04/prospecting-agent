import { Injectable } from '@angular/core';
import moment from 'moment-timezone';

export interface TimezoneInfo {
  name: string;
  offset: number;
  abbreviation: string;
  country?: string;
  region?: string;
  displayName: string;
}

@Injectable({
  providedIn: 'root'
})
export class TimezoneService {

  constructor() { }

  /**
   * Get all available timezones with real-time data
   */
  getAllTimezones(): TimezoneInfo[] {
    const timezones = moment.tz.names();
    return timezones.map(timezone => this.getTimezoneInfo(timezone));
  }

  /**
   * Get timezone by country code and state code (for multi-timezone countries)
   */
  getTimezoneFromState(countryCode: string, stateCode: string): string | null {
    if (!countryCode || !stateCode) return null;
    const cc = countryCode.toUpperCase();
    const sc = stateCode.toUpperCase();

    if (cc === 'US') {
      const usMap: { [key: string]: string } = {
        CA: 'America/Los_Angeles', WA: 'America/Los_Angeles', OR: 'America/Los_Angeles', NV: 'America/Los_Angeles',
        AZ: 'America/Phoenix', NM: 'America/Denver', CO: 'America/Denver', UT: 'America/Denver', MT: 'America/Denver',
        ID: 'America/Denver', WY: 'America/Denver', ND: 'America/Chicago', SD: 'America/Chicago', NE: 'America/Chicago',
        KS: 'America/Chicago', OK: 'America/Chicago', TX: 'America/Chicago', MN: 'America/Chicago', IA: 'America/Chicago',
        MO: 'America/Chicago', AR: 'America/Chicago', LA: 'America/Chicago', WI: 'America/Chicago', IL: 'America/Chicago',
        MS: 'America/Chicago', AL: 'America/Chicago', TN: 'America/Chicago', KY: 'America/New_York',
        IN: 'America/Indiana/Indianapolis', MI: 'America/Detroit', OH: 'America/New_York', GA: 'America/New_York',
        FL: 'America/New_York', SC: 'America/New_York', NC: 'America/New_York', VA: 'America/New_York',
        WV: 'America/New_York', PA: 'America/New_York', NY: 'America/New_York', NJ: 'America/New_York',
        DE: 'America/New_York', MD: 'America/New_York', DC: 'America/New_York', MA: 'America/New_York',
        CT: 'America/New_York', RI: 'America/New_York', NH: 'America/New_York', VT: 'America/New_York',
        ME: 'America/New_York', AK: 'America/Anchorage', HI: 'Pacific/Honolulu'
      };
      return usMap[sc] || null;
    }

    if (cc === 'CA') {
      const caMap: { [key: string]: string } = {
        BC: 'America/Vancouver', AB: 'America/Edmonton', SK: 'America/Regina', MB: 'America/Winnipeg',
        ON: 'America/Toronto', QC: 'America/Toronto', NB: 'America/Moncton', NS: 'America/Halifax',
        PE: 'America/Halifax', NL: 'America/St_Johns', YT: 'America/Whitehorse', NT: 'America/Yellowknife',
        NU: 'America/Iqaluit'
      };
      return caMap[sc] || null;
    }

    if (cc === 'AU') {
      const auMap: { [key: string]: string } = {
        NSW: 'Australia/Sydney', VIC: 'Australia/Melbourne', QLD: 'Australia/Brisbane', SA: 'Australia/Adelaide',
        WA: 'Australia/Perth', TAS: 'Australia/Hobart', NT: 'Australia/Darwin', ACT: 'Australia/Sydney'
      };
      return auMap[sc] || null;
    }

    return null;
  }

  /**
   * Get timezone information for a specific timezone
   */
  getTimezoneInfo(timezone: string): TimezoneInfo {
    const now = moment();
    const tzMoment = now.tz(timezone);
    const offset = tzMoment.utcOffset() / 60; // Convert to hours
    const abbreviation = tzMoment.format('z');
    
    // Parse timezone name to extract country/region
    const parts = timezone.split('/');
    const region = parts.length > 1 ? parts[0] : '';
    const country = parts.length > 1 ? parts[parts.length - 1].replace(/_/g, ' ') : timezone;
    
    // Create display name
    const offsetStr = this.formatOffset(offset);
    const displayName = `${country} (${abbreviation} ${offsetStr})`;
    
    return {
      name: timezone,
      offset: offset,
      abbreviation: abbreviation,
      country: country,
      region: region,
      displayName: displayName
    };
  }

  /**
   * Get timezones grouped by region
   */
  getTimezonesByRegion(): { [region: string]: TimezoneInfo[] } {
    const timezones = this.getAllTimezones();
    const grouped: { [region: string]: TimezoneInfo[] } = {};
    
    timezones.forEach(tz => {
      const region = tz.region || 'Other';
      if (!grouped[region]) {
        grouped[region] = [];
      }
      grouped[region].push(tz);
    });
    
    // Sort regions and timezones within each region
    Object.keys(grouped).forEach(region => {
      grouped[region].sort((a, b) => a.offset - b.offset);
    });
    
    return grouped;
  }

  /**
   * Get popular/common timezones
   */
  getPopularTimezones(): TimezoneInfo[] {
    const popularTimezoneNames = [
      'UTC',
      'America/New_York',
      'America/Chicago',
      'America/Denver',
      'America/Los_Angeles',
      'Europe/London',
      'Europe/Paris',
      'Europe/Berlin',
      'Asia/Tokyo',
      'Asia/Shanghai',
      'Asia/Kolkata',
      'Asia/Dubai',
      'Australia/Sydney',
      'Australia/Melbourne',
      'Pacific/Auckland'
    ];
    
    return popularTimezoneNames.map(name => this.getTimezoneInfo(name));
  }

  /**
   * Get timezone by country code
   */
  getTimezonesByCountry(countryCode: string): TimezoneInfo[] {
    const timezones = this.getAllTimezones();
    return timezones.filter(tz => 
      tz.name.toLowerCase().includes(countryCode.toLowerCase()) ||
      tz.country?.toLowerCase().includes(countryCode.toLowerCase())
    );
  }

  /**
   * Get current user's timezone
   */
  getCurrentTimezone(): TimezoneInfo {
    const currentTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return this.getTimezoneInfo(currentTz);
  }

  /**
   * Convert time between timezones
   */
  convertTime(time: string, fromTimezone: string, toTimezone: string): string {
    try {
      const [hours, minutes] = time.split(':').map(Number);
      const now = moment();
      // Create a wall-clock time in the source timezone (avoid local timezone influence)
      const fromMoment = moment.tz(
        {
          year: now.year(),
          month: now.month(),
          day: now.date(),
          hour: hours,
          minute: minutes,
          second: 0,
          millisecond: 0,
        },
        fromTimezone
      );
      const toMoment = fromMoment.clone().tz(toTimezone);
      return toMoment.format('HH:mm');
    } catch (error) {
      console.error('Error converting time:', error);
      return time;
    }
  }

  /**
   * Get timezone offset in hours
   */
  getTimezoneOffset(timezone: string): number {
    try {
      const tzMoment = moment().tz(timezone);
      return tzMoment.utcOffset() / 60;
    } catch (error) {
      console.error('Error getting timezone offset:', error);
      return 0;
    }
  }

  /**
   * Get timezone abbreviation
   */
  getTimezoneAbbreviation(timezone: string): string {
    try {
      const tzMoment = moment().tz(timezone);
      return tzMoment.format('z');
    } catch (error) {
      console.error('Error getting timezone abbreviation:', error);
      return 'UTC';
    }
  }

  /**
   * Format offset for display
   */
  private formatOffset(offset: number): string {
    const sign = offset >= 0 ? '+' : '-';
    const absOffset = Math.abs(offset);
    const hours = Math.floor(absOffset);
    const minutes = Math.round((absOffset - hours) * 60);
    
    if (minutes === 0) {
      return `${sign}${hours.toString().padStart(2, '0')}`;
    } else {
      return `${sign}${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    }
  }

  /**
   * Search timezones by name or country
   */
  searchTimezones(query: string): TimezoneInfo[] {
    const timezones = this.getAllTimezones();
    const lowerQuery = query.toLowerCase();
    
    return timezones.filter(tz => 
      tz.name.toLowerCase().includes(lowerQuery) ||
      tz.country?.toLowerCase().includes(lowerQuery) ||
      tz.region?.toLowerCase().includes(lowerQuery) ||
      tz.abbreviation.toLowerCase().includes(lowerQuery) ||
      tz.displayName.toLowerCase().includes(lowerQuery)
    );
  }

  /**
   * Get timezone suggestions based on user's location
   */
  getTimezoneSuggestions(): TimezoneInfo[] {
    const currentTz = this.getCurrentTimezone();
    const popularTzs = this.getPopularTimezones();
    
    // Remove current timezone from popular list if it exists
    const filteredPopular = popularTzs.filter(tz => tz.name !== currentTz.name);
    
    // Return current timezone first, then popular ones
    return [currentTz, ...filteredPopular];
  }

  /**
   * Get timezone by country ID (for backward compatibility)
   */
  getTimezoneByCountryId(countryId: number): string {
    // Comprehensive mapping for common country IDs
    const countryTimezoneMap: { [key: number]: string } = {
      // North America
      1: 'America/Los_Angeles',    // USA - PST/PDT
      233: 'America/New_York',     // USA - EST/EDT
      124: 'America/Toronto',      // Canada - EST/EDT
      52: 'America/Mexico_City',   // Mexico - CST/CDT
      
      // Europe
      44: 'Europe/London',         // UK - GMT/BST
      49: 'Europe/Berlin',         // Germany - CET/CEST
      33: 'Europe/Paris',          // France - CET/CEST
      39: 'Europe/Rome',           // Italy - CET/CEST
      34: 'Europe/Madrid',         // Spain - CET/CEST
      31: 'Europe/Amsterdam',      // Netherlands - CET/CEST
      46: 'Europe/Stockholm',      // Sweden - CET/CEST
      47: 'Europe/Oslo',           // Norway - CET/CEST
      45: 'Europe/Copenhagen',     // Denmark - CET/CEST
      358: 'Europe/Helsinki',      // Finland - EET/EEST
      48: 'Europe/Warsaw',         // Poland - CET/CEST
      420: 'Europe/Prague',        // Czech Republic - CET/CEST
      36: 'Europe/Budapest',       // Hungary - CET/CEST
      43: 'Europe/Vienna',         // Austria - CET/CEST
      41: 'Europe/Zurich',         // Switzerland - CET/CEST
      32: 'Europe/Brussels',       // Belgium - CET/CEST
      351: 'Europe/Lisbon',        // Portugal - WET/WEST
      353: 'Europe/Dublin',        // Ireland - GMT/IST
      
      // Asia
      86: 'Asia/Shanghai',         // China - CST
      81: 'Asia/Tokyo',            // Japan - JST
      82: 'Asia/Seoul',            // South Korea - KST
      91: 'Asia/Kolkata',          // India - IST
      101: 'Asia/Kolkata',         // India - IST (alternative)
      880: 'Asia/Dhaka',           // Bangladesh - BST
      66: 'Asia/Bangkok',          // Thailand - ICT
      84: 'Asia/Ho_Chi_Minh',      // Vietnam - ICT
      65: 'Asia/Singapore',        // Singapore - SGT
      60: 'Asia/Kuala_Lumpur',     // Malaysia - MYT
      971: 'Asia/Dubai',           // UAE - GST
      966: 'Asia/Riyadh',          // Saudi Arabia - AST
      972: 'Asia/Jerusalem',       // Israel - IST
      90: 'Europe/Istanbul',       // Turkey - TRT
      
      // Oceania
      61: 'Australia/Sydney',      // Australia - AEST/AEDT
      64: 'Pacific/Auckland',      // New Zealand - NZST/NZDT
      
      // Africa
      27: 'Africa/Johannesburg',   // South Africa - SAST
      234: 'Africa/Lagos',         // Nigeria - WAT
      20: 'Africa/Cairo',          // Egypt - EET
      212: 'Africa/Casablanca',    // Morocco - WET
      
      // South America
      55: 'America/Sao_Paulo',     // Brazil - BRT/BRST
      54: 'America/Argentina/Buenos_Aires', // Argentina - ART
      56: 'America/Santiago',      // Chile - CLT/CLST
      57: 'America/Bogota',        // Colombia - COT
      51: 'America/Lima',          // Peru - PET
      58: 'America/Caracas',       // Venezuela - VET
      
      // Central America
      506: 'America/Costa_Rica',   // Costa Rica - CST
      502: 'America/Guatemala',    // Guatemala - CST
      503: 'America/El_Salvador',  // El Salvador - CST
      504: 'America/Tegucigalpa',  // Honduras - CST
      505: 'America/Managua',      // Nicaragua - CST
      507: 'America/Panama',       // Panama - EST
      
      // Caribbean
      1809: 'America/Santo_Domingo', // Dominican Republic - AST
      1876: 'America/Jamaica',     // Jamaica - EST
      1246: 'America/Barbados',    // Barbados - AST
      
      // Pacific
      679: 'Pacific/Fiji',         // Fiji - FJT
      675: 'Pacific/Port_Moresby', // Papua New Guinea - PGT
      680: 'Pacific/Palau',        // Palau - PWT
    };
    
    const timezone = countryTimezoneMap[countryId];
    if (timezone) {
      console.log(`Country ID ${countryId} mapped to timezone: ${timezone}`);
      return timezone;
    }
    
    console.warn(`No timezone mapping found for country ID: ${countryId}, using UTC`);
    return 'UTC';
  }

  /**
   * Get timezone offset in format "+5:30 GMT" by country ID
   */
  getTimezoneOffsetByCountryId(countryId: number): string {
    const timezoneName = this.getTimezoneByCountryId(countryId);
    console.log(`Getting timezone offset for country ID ${countryId}, timezone name: ${timezoneName}`);
    
    // Hardcoded mapping for accurate timezone offsets (including DST)
    const timezoneOffsetMap: { [key: string]: string } = {
      // India - No DST, always +5:30
      'Asia/Kolkata': '+5:30 GMT',
      
      // USA - DST varies by region
      'America/New_York': this.getCurrentUSOffset('America/New_York'),      // Eastern Time (EST/EDT)
      'America/Los_Angeles': this.getCurrentUSOffset('America/Los_Angeles'), // Pacific Time (PST/PDT)
      'America/Chicago': this.getCurrentUSOffset('America/Chicago'),         // Central Time (CST/CDT)
      'America/Denver': this.getCurrentUSOffset('America/Denver'),           // Mountain Time (MST/MDT)
      'America/Phoenix': '-7:00 GMT',                                       // Arizona (no DST)
      'America/Anchorage': this.getCurrentUSOffset('America/Anchorage'),     // Alaska Time (AKST/AKDT)
      'Pacific/Honolulu': '-10:00 GMT',                                     // Hawaii (no DST)
      
      // Additional US timezones for better coverage
      'America/Detroit': this.getCurrentUSOffset('America/Detroit'),         // Eastern Time (EST/EDT) - Michigan
      'America/Indiana/Indianapolis': this.getCurrentUSOffset('America/Indiana/Indianapolis'), // Eastern Time (EST/EDT)
      'America/Kentucky/Louisville': this.getCurrentUSOffset('America/Kentucky/Louisville'),   // Eastern Time (EST/EDT)
      'America/Kentucky/Monticello': this.getCurrentUSOffset('America/Kentucky/Monticello'),   // Eastern Time (EST/EDT)
      'America/Indiana/Vincennes': this.getCurrentUSOffset('America/Indiana/Vincennes'),       // Eastern Time (EST/EDT)
      'America/Indiana/Winamac': this.getCurrentUSOffset('America/Indiana/Winamac'),           // Eastern Time (EST/EDT)
      'America/Indiana/Marengo': this.getCurrentUSOffset('America/Indiana/Marengo'),           // Eastern Time (EST/EDT)
      'America/Indiana/Petersburg': this.getCurrentUSOffset('America/Indiana/Petersburg'),     // Eastern Time (EST/EDT)
      'America/Indiana/Tell_City': this.getCurrentUSOffset('America/Indiana/Tell_City'),       // Central Time (CST/CDT)
      'America/Indiana/Knox': this.getCurrentUSOffset('America/Indiana/Knox'),                 // Central Time (CST/CDT)
      'America/Menominee': this.getCurrentUSOffset('America/Menominee'),                       // Central Time (CST/CDT)
      'America/North_Dakota/Center': this.getCurrentUSOffset('America/North_Dakota/Center'),   // Central Time (CST/CDT)
      'America/North_Dakota/New_Salem': this.getCurrentUSOffset('America/North_Dakota/New_Salem'), // Central Time (CST/CDT)
      'America/North_Dakota/Beulah': this.getCurrentUSOffset('America/North_Dakota/Beulah'),   // Central Time (CST/CDT)
      
      // Canada - DST varies by region
      'America/Toronto': this.getCurrentUSOffset('America/Toronto'),         // Eastern Time (EST/EDT)
      'America/Vancouver': this.getCurrentUSOffset('America/Vancouver'),     // Pacific Time (PST/PDT)
      'America/Edmonton': this.getCurrentUSOffset('America/Edmonton'),       // Mountain Time (MST/MDT)
      'America/Winnipeg': this.getCurrentUSOffset('America/Winnipeg'),       // Central Time (CST/CDT)
      'America/Halifax': this.getCurrentUSOffset('America/Halifax'),         // Atlantic Time (AST/ADT)
      'America/St_Johns': this.getCurrentUSOffset('America/St_Johns'),       // Newfoundland Time (NST/NDT)
      
      // Additional Canadian timezones for better coverage
      'America/Montreal': this.getCurrentUSOffset('America/Montreal'),       // Eastern Time (EST/EDT) - Quebec
      'America/Ottawa': this.getCurrentUSOffset('America/Ottawa'),           // Eastern Time (EST/EDT) - Ontario
      'America/Regina': this.getCurrentUSOffset('America/Regina'),           // Central Time (CST/CDT) - Saskatchewan
      'America/Whitehorse': this.getCurrentUSOffset('America/Whitehorse'),   // Pacific Time (PST/PDT) - Yukon
      'America/Yellowknife': this.getCurrentUSOffset('America/Yellowknife'), // Mountain Time (MST/MDT) - Northwest Territories
      'America/Iqaluit': this.getCurrentUSOffset('America/Iqaluit'),         // Eastern Time (EST/EDT) - Nunavut
      
      // Asia - No DST
      'Asia/Dhaka': '+6:00 GMT',
      'Asia/Shanghai': '+8:00 GMT',
      'Asia/Tokyo': '+9:00 GMT',
      'Asia/Seoul': '+9:00 GMT',
      'Asia/Bangkok': '+7:00 GMT',
      'Asia/Ho_Chi_Minh': '+7:00 GMT',
      'Asia/Singapore': '+8:00 GMT',
      'Asia/Kuala_Lumpur': '+8:00 GMT',
      'Asia/Dubai': '+4:00 GMT',
      'Asia/Riyadh': '+3:00 GMT',
      'Asia/Jerusalem': '+2:00 GMT',
      
      // Europe - DST varies by region
      'Europe/London': this.getCurrentEUOffset('Europe/London'),             // GMT/BST
      'Europe/Berlin': this.getCurrentEUOffset('Europe/Berlin'),             // CET/CEST
      'Europe/Paris': this.getCurrentEUOffset('Europe/Paris'),               // CET/CEST
      'Europe/Rome': this.getCurrentEUOffset('Europe/Rome'),                 // CET/CEST
      'Europe/Madrid': this.getCurrentEUOffset('Europe/Madrid'),             // CET/CEST
      'Europe/Amsterdam': this.getCurrentEUOffset('Europe/Amsterdam'),       // CET/CEST
      'Europe/Stockholm': this.getCurrentEUOffset('Europe/Stockholm'),       // CET/CEST
      'Europe/Oslo': this.getCurrentEUOffset('Europe/Oslo'),                 // CET/CEST
      'Europe/Copenhagen': this.getCurrentEUOffset('Europe/Copenhagen'),     // CET/CEST
      'Europe/Helsinki': this.getCurrentEUOffset('Europe/Helsinki'),         // EET/EEST
      'Europe/Warsaw': this.getCurrentEUOffset('Europe/Warsaw'),             // CET/CEST
      'Europe/Prague': this.getCurrentEUOffset('Europe/Prague'),             // CET/CEST
      'Europe/Budapest': this.getCurrentEUOffset('Europe/Budapest'),         // CET/CEST
      'Europe/Vienna': this.getCurrentEUOffset('Europe/Vienna'),             // CET/CEST
      'Europe/Zurich': this.getCurrentEUOffset('Europe/Zurich'),             // CET/CEST
      'Europe/Brussels': this.getCurrentEUOffset('Europe/Brussels'),         // CET/CEST
      'Europe/Lisbon': this.getCurrentEUOffset('Europe/Lisbon'),             // WET/WEST
      'Europe/Dublin': this.getCurrentEUOffset('Europe/Dublin'),             // GMT/IST
      'Europe/Istanbul': '+3:00 GMT',                                       // Turkey (no DST)
      
      // Oceania - DST varies by region
      'Australia/Sydney': this.getCurrentAUOffset('Australia/Sydney'),       // AEST/AEDT
      'Pacific/Auckland': this.getCurrentAUOffset('Pacific/Auckland'),       // NZST/NZDT
      
      // Africa - No DST
      'Africa/Johannesburg': '+2:00 GMT',
      'Africa/Lagos': '+1:00 GMT',
      'Africa/Cairo': '+2:00 GMT',
      'Africa/Casablanca': '+0:00 GMT',
      
      // South America - DST varies by region
      'America/Sao_Paulo': this.getCurrentSAOffset('America/Sao_Paulo'),     // BRT/BRST
      'America/Argentina/Buenos_Aires': '-3:00 GMT',                         // Argentina (no DST)
      'America/Santiago': this.getCurrentSAOffset('America/Santiago'),       // CLT/CLST
      'America/Bogota': '-5:00 GMT',                                         // Colombia (no DST)
      'America/Lima': '-5:00 GMT',                                           // Peru (no DST)
      'America/Caracas': '-4:00 GMT',                                        // Venezuela (no DST)
      
      // Central America - No DST
      'America/Costa_Rica': '-6:00 GMT',
      'America/Guatemala': '-6:00 GMT',
      'America/El_Salvador': '-6:00 GMT',
      'America/Tegucigalpa': '-6:00 GMT',
      'America/Managua': '-6:00 GMT',
      'America/Panama': '-5:00 GMT',
      
      // Caribbean - No DST
      'America/Santo_Domingo': '-4:00 GMT',
      'America/Jamaica': '-5:00 GMT',
      'America/Barbados': '-4:00 GMT',
      
      // Pacific - No DST
      'Pacific/Fiji': '+12:00 GMT',
      'Pacific/Port_Moresby': '+10:00 GMT',
      'Pacific/Palau': '+9:00 GMT'
    };
    
    const offset = timezoneOffsetMap[timezoneName];
    if (offset) {
      console.log(`Found timezone offset: ${offset}`);
      return offset;
    }
    
    console.warn(`No timezone offset mapping found for: ${timezoneName}, using UTC`);
    return 'UTC';
  }

  /**
   * Get current US/Canada timezone offset considering DST
   */
  private getCurrentUSOffset(timezone: string): string {
    try {
      const now = new Date();
      const utc = new Date(now.toLocaleString('en-US', { timeZone: 'UTC' }));
      const target = new Date(now.toLocaleString('en-US', { timeZone: timezone }));
      
      const diffMs = target.getTime() - utc.getTime();
      const diffHours = diffMs / (1000 * 60 * 60);
      
      const sign = diffHours >= 0 ? '+' : '-';
      const absHours = Math.abs(diffHours);
      
      return `${sign}${Math.round(absHours)}:00 GMT`;
    } catch (error) {
      console.error(`Error calculating offset for ${timezone}:`, error);
      return 'UTC';
    }
  }

  /**
   * Get current European timezone offset considering DST
   */
  private getCurrentEUOffset(timezone: string): string {
    try {
      const now = new Date();
      const utc = new Date(now.toLocaleString('en-US', { timeZone: 'UTC' }));
      const target = new Date(now.toLocaleString('en-US', { timeZone: timezone }));
      
      const diffMs = target.getTime() - utc.getTime();
      const diffHours = diffMs / (1000 * 60 * 60);
      
      const sign = diffHours >= 0 ? '+' : '-';
      const absHours = Math.abs(diffHours);
      
      return `${sign}${Math.round(absHours)}:00 GMT`;
    } catch (error) {
      console.error(`Error calculating offset for ${timezone}:`, error);
      return 'UTC';
    }
  }

  /**
   * Get current Australian timezone offset considering DST
   */
  private getCurrentAUOffset(timezone: string): string {
    try {
      const now = new Date();
      const utc = new Date(now.toLocaleString('en-US', { timeZone: 'UTC' }));
      const target = new Date(now.toLocaleString('en-US', { timeZone: timezone }));
      
      const diffMs = target.getTime() - utc.getTime();
      const diffHours = diffMs / (1000 * 60 * 60);
      
      const sign = diffHours >= 0 ? '+' : '-';
      const absHours = Math.abs(diffHours);
      
      return `${sign}${Math.round(absHours)}:00 GMT`;
    } catch (error) {
      console.error(`Error calculating offset for ${timezone}:`, error);
      return 'UTC';
    }
  }

  /**
   * Get current South American timezone offset considering DST
   */
  private getCurrentSAOffset(timezone: string): string {
    try {
      const now = new Date();
      const utc = new Date(now.toLocaleString('en-US', { timeZone: 'UTC' }));
      const target = new Date(now.toLocaleString('en-US', { timeZone: timezone }));
      
      const diffMs = target.getTime() - utc.getTime();
      const diffHours = diffMs / (1000 * 60 * 60);
      
      const sign = diffHours >= 0 ? '+' : '-';
      const absHours = Math.abs(diffHours);
      
      return `${sign}${Math.round(absHours)}:00 GMT`;
    } catch (error) {
      console.error(`Error calculating offset for ${timezone}:`, error);
      return 'UTC';
    }
  }
} 