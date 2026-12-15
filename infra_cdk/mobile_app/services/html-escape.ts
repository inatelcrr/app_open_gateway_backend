/**
 * Escape a value for insertion into an HTML text/attribute context.
 * Use ONLY when the value lands in HTML markup (element text or a quoted attribute).
 * It does NOT make a value safe inside a <script> block — use jsStringLiteral there.
 */
export function escapeHtml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Serialize a value as a JavaScript string/number literal for insertion inside a
 * <script> block. JSON.stringify is the correct encoder for that context: it quotes
 * the value and escapes characters (including `"`, `\`, `<`, line terminators) so the
 * value cannot break out of the literal and inject code.
 *
 * The template must reference this WITHOUT surrounding quotes, e.g.:
 *   const PHONE_NUMBER = {{PHONE_NUMBER}};   // not "{{PHONE_NUMBER}}"
 */
export function jsStringLiteral(value: string): string {
    // Escape `<` as well so a payload like `</script>` cannot terminate the block.
    return JSON.stringify(value).replace(/</g, '\\u003c');
}
