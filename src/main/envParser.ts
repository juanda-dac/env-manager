import type { EnvLine, EnvVariableLine, ParsedEnv } from '../shared/types';

/**
 * Parsea el contenido textual de un archivo .env preservando cada línea
 * (comentarios, vacías, etc.) para poder reescribirlo sin pérdidas.
 * `variables` es un Map cuyas entradas referencian las líneas originales,
 * de modo que las claves duplicadas no se pierden.
 */
export function parseEnv(content: string): ParsedEnv {
  const eolMatch = content.match(/\r\n|\n|\r/);
  const eol = eolMatch ? eolMatch[0] : '\n';

  const hasFinalNewline = /(?:\r\n|\n|\r)$/.test(content);

  // Un archivo vacío no tiene líneas (evita una línea vacía fantasma al añadir variables).
  const rawLines = content === '' ? [] : content.split(/\r\n|\n|\r/);

  if (hasFinalNewline) {
    rawLines.pop();
  }

  const lines: EnvLine[] = [];
  const variables = new Map<string, EnvVariableLine[]>();

  for (const raw of rawLines) {
    const match = raw.match(/^(\s*(?:export\s+)?[A-Za-z_][A-Za-z0-9_]*\s*=\s*)/);

    if (!match) {
      const trimmed = raw.trim();
      lines.push({
        type: trimmed.startsWith('#') ? 'comment' : trimmed === '' ? 'empty' : 'other',
        raw,
      });
      continue;
    }

    const prefix = match[1]!;
    const keyMatch = prefix.match(/(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/)!;

    const key = keyMatch[1]!;
    const remainder = raw.slice(prefix.length);

    let quote: string | null = null;
    let commentIndex = -1;

    // Encontrar comentarios sin confundirlos con # dentro de comillas.
    for (let i = 0; i < remainder.length; i++) {
      const char = remainder[i]!;

      if (quote) {
        if (char === '\\') {
          i++;
          continue;
        }

        if (char === quote) {
          quote = null;
        }

        continue;
      }

      if (char === '"' || char === "'") {
        quote = char;
        continue;
      }

      if (char === '#' && (i === 0 || /\s/.test(remainder[i - 1]!))) {
        commentIndex = i;
        break;
      }
    }

    const valueAndTrailing = commentIndex === -1 ? remainder : remainder.slice(0, commentIndex);

    const trailing = valueAndTrailing.match(/\s*$/)![0];

    const valueRaw = valueAndTrailing.slice(0, valueAndTrailing.length - trailing.length);

    const suffix = trailing + (commentIndex === -1 ? '' : remainder.slice(commentIndex));

    let value = valueRaw;
    let valueQuote: EnvVariableLine['quote'] = null;

    if (
      valueRaw.length >= 2 &&
      (valueRaw[0] === '"' || valueRaw[0] === "'") &&
      valueRaw[valueRaw.length - 1] === valueRaw[0]
    ) {
      valueQuote = valueRaw[0];
      value = unescapeQuoted(valueRaw.slice(1, -1), valueQuote);
    }

    const line: EnvVariableLine = {
      type: 'variable',
      key,
      value,
      prefix,
      valueRaw,
      suffix,
      quote: valueQuote,
    };

    lines.push(line);

    let bucket = variables.get(key);
    if (!bucket) {
      bucket = [];
      variables.set(key, bucket);
    }
    bucket.push(line);
  }

  return { lines, variables, eol, hasFinalNewline };
}

/**
 * Inversa de `encodeValue`: dentro de comillas, `\\` → `\` y `\<comilla>` → `<comilla>`.
 * Cualquier otra secuencia (p. ej. `\n`) se conserva tal cual.
 */
function unescapeQuoted(inner: string, quote: '"' | "'"): string {
  return inner.replace(quote === '"' ? /\\([\\"])/g : /\\([\\'])/g, '$1');
}
