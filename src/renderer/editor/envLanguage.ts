import { parseEnv } from '../../shared/envParser.js';
import type { EnvKeySuggestion } from '../../shared/types';
import { el } from '../dom.js';
import { autocomplete } from './features.js';
import type { EditorFeature } from './textEditor.js';

const PREFIX_PARTS = /^(\s*)(export\s+)?([A-Za-z_][A-Za-z0-9_]*)(\s*=\s*)$/;
const KEY_BEFORE_CARET = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)?$/;

function token(className: string, text: string): Node {
  return text ? el('span', { class: className, text }) : document.createTextNode('');
}

/** Resalta un .env con las mismas reglas que el parser que lo lee y escribe. */
export function highlightEnv(text: string): Node {
  const parsed = parseEnv(text);
  const fragment = document.createDocumentFragment();

  parsed.lines.forEach((line, index) => {
    if (index > 0) fragment.append('\n');

    if (line.type === 'comment') {
      fragment.append(token('tok-comment', line.raw));
    } else if (line.type !== 'variable') {
      fragment.append(line.raw);
    } else {
      const [, indent = '', exportKw = '', key = '', equals = ''] = line.prefix.match(PREFIX_PARTS) ?? [];
      const commentAt = line.suffix.indexOf('#');
      const trailing = commentAt === -1 ? line.suffix : line.suffix.slice(0, commentAt);
      const comment = commentAt === -1 ? '' : line.suffix.slice(commentAt);

      fragment.append(
        indent,
        token('tok-keyword', exportKw),
        token('tok-key', key),
        token('tok-operator', equals),
        token('tok-value', line.valueRaw),
        trailing,
        token('tok-comment', comment),
      );
    }
  });

  if (parsed.hasFinalNewline) fragment.append('\n');
  return fragment;
}

/**
 * Sugiere claves mientras se escribe el nombre de una variable al inicio de
 * una línea. Omite las que ya están definidas en el archivo.
 */
export function envKeyAutocomplete(suggestions: EnvKeySuggestion[]): EditorFeature {
  return autocomplete({
    context(editor) {
      const { start, end } = editor.selection;
      if (start !== end) return null;

      const text = editor.value;
      const lineStart = text.lastIndexOf('\n', end - 1) + 1;
      const lineEnd = text.indexOf('\n', end);
      const before = text.slice(lineStart, end);
      const after = text.slice(end, lineEnd === -1 ? text.length : lineEnd);

      const match = before.match(KEY_BEFORE_CARET);
      if (!match || after.trim() !== '') return null;

      const prefix = match[1] ?? '';
      return { from: end - prefix.length, prefix };
    },
    options({ prefix }, editor) {
      const defined = parseEnv(editor.value).variables;
      const needle = prefix.toUpperCase();
      return suggestions
        .filter(({ key }) => key.toUpperCase().startsWith(needle) && !defined.has(key))
        .map(({ key, source }) => ({ label: key, detail: source }));
    },
    apply: ({ label }) => `${label}=`,
  });
}
