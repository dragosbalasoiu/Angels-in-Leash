/** "Nume alint (Nume oficial)", or just the official name. */
export function dogDisplayName(dog: {
  name: string;
  callName?: string | null;
}): string {
  const call = dog.callName?.trim();
  if (!call || call === dog.name) return dog.name;
  return `${call} (${dog.name})`;
}
