import { parseDdd } from '../mobile_app/services/ddd-geo';

// Dashboard geography (decision 7): map +55<DDD> to the state (UF) and DDD calling area.
describe('parseDdd', () => {
    it('maps well-known DDDs to the correct state (UF)', () => {
        expect(parseDdd('+5511999887766').uf).toBe('SP');
        expect(parseDdd('+5521988887777').uf).toBe('RJ');
        expect(parseDdd('+5531987654321').uf).toBe('MG');
        expect(parseDdd('+5571988887777').uf).toBe('BA');
        expect(parseDdd('+5561988887777').uf).toBe('DF');
        expect(parseDdd('+5548988887777').uf).toBe('SC');
    });

    it('returns the DDD and a non-empty calling area for a known code', () => {
        const result = parseDdd('+5535988884172');
        expect(result.ddd).toBe('35');
        expect(result.uf).toBe('MG');
        expect(typeof result.callingArea).toBe('string');
        expect(result.callingArea!.length).toBeGreaterThan(0);
    });

    it('returns {} (unknown) for a non-Brazilian prefix', () => {
        expect(parseDdd('+14155552671')).toEqual({});
    });

    it('returns {} (unknown) for an unassigned DDD', () => {
        // 20 is not an assigned Brazilian DDD.
        expect(parseDdd('+5520988887777')).toEqual({});
    });

    it('returns {} (unknown) for a malformed or empty input', () => {
        expect(parseDdd('')).toEqual({});
        expect(parseDdd('5511999887766')).toEqual({});
        expect(parseDdd('not-a-phone')).toEqual({});
    });

    it('never throws for unexpected input types', () => {
        expect(() => parseDdd(undefined as unknown as string)).not.toThrow();
        expect(parseDdd(undefined as unknown as string)).toEqual({});
    });
});
