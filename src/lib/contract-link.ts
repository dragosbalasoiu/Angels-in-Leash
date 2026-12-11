/** Public signing link for a contract token (browser only). */
export function contractLink(token: string): string {
  return `${window.location.origin}/contract/${token}`;
}
