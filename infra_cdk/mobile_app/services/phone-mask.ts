// Masking rule: keep the '+55' country code, the 2-digit DDD and the last 2 digits; replace
// everything in between with a fixed '*****' token (e.g. '+5535988884172' -> '+5535*****72').
// For any input that does not match the expected Brazilian E.164 shape, return a fully-masked
// fallback ('+55*****') rather than leaking partial data. The function is pure and never throws.

const FULLY_MASKED_FALLBACK = '+55*****';

// +55, a 2-digit DDD, then at least 2 subscriber digits (so there is a "middle" to mask plus
// the trailing 2 that are kept). Brazilian mobile numbers are 9 subscriber digits, landlines 8.
const BR_E164 = /^\+55(\d{2})(\d+)(\d{2})$/;

export function maskPhone(e164: string): string {
    if (typeof e164 !== 'string') {
        return FULLY_MASKED_FALLBACK;
    }

    const match = BR_E164.exec(e164.trim());
    if (!match) {
        return FULLY_MASKED_FALLBACK;
    }

    const ddd = match[1];
    // match[2] (the middle subscriber digits) is intentionally discarded.
    const last2 = match[3];

    return `+55${ddd}*****${last2}`;
}
