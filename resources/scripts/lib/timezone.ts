const LEGACY_IANA_TIMEZONE_ALIASES: Record<string, string> = {
    'africa/asmera': 'Africa/Asmara',
    'africa/timbuktu': 'Africa/Bamako',
    'america/buenos_aires': 'America/Argentina/Buenos_Aires',
    'america/catamarca': 'America/Argentina/Catamarca',
    'america/cordoba': 'America/Argentina/Cordoba',
    'america/godthab': 'America/Nuuk',
    'america/indianapolis': 'America/Indiana/Indianapolis',
    'america/jujuy': 'America/Argentina/Jujuy',
    'america/louisville': 'America/Kentucky/Louisville',
    'america/mendoza': 'America/Argentina/Mendoza',
    'america/montreal': 'America/Toronto',
    'asia/ashkhabad': 'Asia/Ashgabat',
    'asia/calcutta': 'Asia/Kolkata',
    'asia/chongqing': 'Asia/Shanghai',
    'asia/chungking': 'Asia/Shanghai',
    'asia/dacca': 'Asia/Dhaka',
    'asia/harbin': 'Asia/Shanghai',
    'asia/istanbul': 'Europe/Istanbul',
    'asia/kashgar': 'Asia/Urumqi',
    'asia/katmandu': 'Asia/Kathmandu',
    'asia/macao': 'Asia/Macau',
    'asia/rangoon': 'Asia/Yangon',
    'asia/saigon': 'Asia/Ho_Chi_Minh',
    'asia/tel_aviv': 'Asia/Jerusalem',
    'asia/thimbu': 'Asia/Thimphu',
    'asia/ujung_pandang': 'Asia/Makassar',
    'asia/ulan_bator': 'Asia/Ulaanbaatar',
    'atlantic/faeroe': 'Atlantic/Faroe',
    'etc/gmt': 'UTC',
    'etc/utc': 'UTC',
    'europe/kiev': 'Europe/Kyiv',
    'europe/uzhgorod': 'Europe/Kyiv',
    'europe/zaporozhye': 'Europe/Kyiv',
    gmt: 'UTC',
    'pacific/ponape': 'Pacific/Pohnpei',
    'pacific/samoa': 'Pacific/Pago_Pago',
    'pacific/truk': 'Pacific/Chuuk',
    'us/alaska': 'America/Anchorage',
    'us/central': 'America/Chicago',
    'us/eastern': 'America/New_York',
    'us/hawaii': 'Pacific/Honolulu',
    'us/mountain': 'America/Denver',
    'us/pacific': 'America/Los_Angeles',
}

/**
 * Normalize legacy IANA timezone aliases (e.g. Chromium's "Asia/Calcutta" on
 * Windows) to canonical modern IANA names ("Asia/Kolkata") accepted by Debian 12+
 * and Ubuntu 24.04+ PHP without `tzdata-legacy`.
 */
export const normalizeIanaTimezone = (raw?: string | null): string => {
    const trimmed = (raw ?? '').trim()
    if (!trimmed) return 'UTC'

    const mapped = LEGACY_IANA_TIMEZONE_ALIASES[trimmed.toLowerCase()]
    return mapped ?? trimmed
}

export const getBrowserTimezone = (): string => {
    try {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
        return normalizeIanaTimezone(tz)
    } catch {
        return 'UTC'
    }
}
