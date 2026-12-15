export function safeJsonParse<T>(input: string | null | undefined, context: string): T {
    if (!input) {
        throw new Error(`Missing JSON input for ${context}`);
    }
    try {
        return JSON.parse(input) as T;
    } catch {
        throw new Error(`Invalid JSON for ${context}`);
    }
}
