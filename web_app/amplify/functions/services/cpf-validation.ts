export function isValidCpf(value: string): boolean {
    if (typeof value !== 'string') {
        return false;
    }

    // Digits only, exactly 11.
    const digits = value.replace(/\D/g, '');
    if (digits.length !== 11) {
        return false;
    }

    // Reject known invalid sequences (all identical digits pass the check-digit math).
    if (/^(\d)\1{10}$/.test(digits)) {
        return false;
    }

    const calcCheckDigit = (length: number): number => {
        let sum = 0;
        for (let i = 0; i < length; i++) {
            sum += parseInt(digits[i], 10) * (length + 1 - i);
        }
        const remainder = (sum * 10) % 11;
        return remainder === 10 ? 0 : remainder;
    };

    const firstCheck = calcCheckDigit(9);
    const secondCheck = calcCheckDigit(10);

    return firstCheck === parseInt(digits[9], 10) && secondCheck === parseInt(digits[10], 10);
}
