import { maskPhone } from '../mobile_app/services/phone-mask';

describe('maskPhone', () => {
    it('produces the exact +5535*****72 shape for the canonical example', () => {
        expect(maskPhone('+5535988884172')).toBe('+5535*****72');
    });

    it('keeps +55, the DDD and the last 2 digits for a mobile number', () => {
        expect(maskPhone('+5511999887766')).toBe('+5511*****66');
    });

    it('masks an 8-digit landline keeping +55, DDD and last 2', () => {
        expect(maskPhone('+553533334444')).toBe('+5535*****44');
    });

    it('never emits a full E.164 (the middle digits are always replaced)', () => {
        const raw = '+5535988884172';
        const masked = maskPhone(raw);
        expect(masked).not.toBe(raw);
        expect(masked).toContain('*****');
        // The removed middle digits must not survive anywhere in the output.
        expect(masked).not.toContain('8888');
        // Only the last 2 subscriber digits are kept; the 3rd-from-last must be gone.
        expect(masked).not.toContain('4172');
    });

    it('returns the fully-masked fallback for a non-Brazilian prefix', () => {
        expect(maskPhone('+14155552671')).toBe('+55*****');
    });

    it('returns the fully-masked fallback for a too-short number', () => {
        expect(maskPhone('+5535')).toBe('+55*****');
    });

    it('returns the fully-masked fallback for an empty or malformed input', () => {
        expect(maskPhone('')).toBe('+55*****');
        expect(maskPhone('not-a-phone')).toBe('+55*****');
    });

    it('never throws for unexpected input types', () => {
        // Simulate a non-string sneaking through at runtime.
        expect(() => maskPhone(undefined as unknown as string)).not.toThrow();
        expect(maskPhone(undefined as unknown as string)).toBe('+55*****');
    });
});
