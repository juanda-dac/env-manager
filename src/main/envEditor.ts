import type { EnvVariableLine, ParsedEnv } from '../shared/types';

type Quote = EnvVariableLine['quote'];

/** Escapa `\` y la comilla usada; es la inversa de `unescapeQuoted` del parser. */
export function encodeValue(value: string, quote: Quote): string {
  value = String(value);

  if (quote) {
    return quote + value.replace(/\\/g, '\\\\').replace(new RegExp(quote, 'g'), '\\' + quote) + quote;
  }

  if (/[\s#'"]/.test(value)) {
    return '"' + value.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
  }

  return value;
}

/** Devuelve el valor efectivo (la última definición) de una variable. */
export function getEnv(parsed: ParsedEnv, key: string): string | undefined {
  const matches = parsed.variables.get(key);
  if (!matches || matches.length === 0) return undefined;
  return matches[matches.length - 1]!.value;
}

/** Modifica la última definición de `key` o, si no existe, la añade al final. */
export function setEnv(parsed: ParsedEnv, key: string, value: string): void {
  const matches = parsed.variables.get(key);

  if (matches && matches.length > 0) {
    const line = matches[matches.length - 1]!;

    line.value = String(value);
    line.valueRaw = encodeValue(value, line.quote);

    if (!line.quote && line.valueRaw.startsWith('"')) {
      line.quote = '"';
    }
    return;
  }

  const line: EnvVariableLine = {
    type: 'variable',
    key,
    value: String(value),
    prefix: `${key}=`,
    valueRaw: encodeValue(value, null),
    suffix: '',
    quote: null,
  };
  if (line.valueRaw.startsWith('"')) line.quote = '"';

  let bucket = parsed.variables.get(key);
  if (!bucket) {
    bucket = [];
    parsed.variables.set(key, bucket);
  }
  bucket.push(line);
  parsed.lines.push(line);
}

/** Elimina todas las definiciones de `key`. Devuelve false si no existía. */
export function deleteEnv(parsed: ParsedEnv, key: string): boolean {
  const matches = parsed.variables.get(key);
  if (!matches) return false;

  const targets = new Set<unknown>(matches);
  parsed.lines = parsed.lines.filter((line) => !targets.has(line));
  parsed.variables.delete(key);
  return true;
}

export function serializeEnv(parsed: ParsedEnv): string {
  const content = parsed.lines
    .map((line) => (line.type !== 'variable' ? line.raw : line.prefix + line.valueRaw + line.suffix))
    .join(parsed.eol);

  return parsed.hasFinalNewline && parsed.lines.length ? content + parsed.eol : content;
}
