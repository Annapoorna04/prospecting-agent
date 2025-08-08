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
} 