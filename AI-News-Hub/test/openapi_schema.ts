/* Small JSON Schema checker for the subset that Doc/llm-lab-integration/openapi.json uses.
   It exists so that every test-environment answer is checked against the published contract. */
type Json = any;
export class SchemaChecker {
  doc: Json;
  constructor(doc: Json) { this.doc = doc; }
  deref(node: Json): Json {
    let cur = node;
    for (let i = 0; i < 20 && cur?.$ref; i++) cur = cur.$ref.slice(2).split('/').reduce((n: Json, k: string) => n?.[k.replaceAll('~1', '/')], this.doc);
    if (cur?.$ref) throw new Error('ref loop');
    return cur;
  }
  responseSchema(path: string, method: string, status: number): Json {
    const r = this.doc.paths[path]?.[method.toLowerCase()]?.responses?.[String(status)];
    if (!r) throw new Error(`openapi has no ${method} ${path} ${status}`);
    return this.deref(r)?.content?.['application/json']?.schema ?? null;
  }
  errors(schema: Json, value: Json, at = '$'): string[] {
    const s = this.deref(schema), out: string[] = [];
    if (!s) return out;
    const typeOf = (v: Json) => v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v;
    if (s.type) {
      const types: string[] = [s.type].flat(), t = typeOf(value);
      if (!types.includes(t) && !(t === 'integer' && types.includes('number'))) out.push(`${at}: type ${t}, expected ${types.join('|')}`);
    }
    if ('const' in s && value !== s.const) out.push(`${at}: expected const ${JSON.stringify(s.const)}`);
    if (s.enum && !s.enum.includes(value)) out.push(`${at}: ${JSON.stringify(value)} not in enum`);
    if (typeof value === 'string') {
      if (s.pattern && !new RegExp(s.pattern, 'u').test(value)) out.push(`${at}: "${value}" does not match ${s.pattern}`);
      if (s.minLength !== undefined && value.length < s.minLength) out.push(`${at}: shorter than ${s.minLength}`);
      if (s.maxLength !== undefined && value.length > s.maxLength) out.push(`${at}: longer than ${s.maxLength}`);
    }
    if (typeof value === 'number') {
      if (s.minimum !== undefined && value < s.minimum) out.push(`${at}: below ${s.minimum}`);
      if (s.maximum !== undefined && value > s.maximum) out.push(`${at}: above ${s.maximum}`);
    }
    if (Array.isArray(value)) {
      if (s.minItems !== undefined && value.length < s.minItems) out.push(`${at}: fewer than ${s.minItems} items`);
      if (s.uniqueItems && new Set(value.map(v => JSON.stringify(v))).size !== value.length) out.push(`${at}: items not unique`);
      if (s.items) value.forEach((v, i) => out.push(...this.errors(s.items, v, `${at}[${i}]`)));
    }
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      for (const k of s.required ?? []) if (!(k in value)) out.push(`${at}: missing ${k}`);
      for (const [k, sub] of Object.entries<Json>(s.properties ?? {})) if (k in value) out.push(...this.errors(sub, value[k], `${at}.${k}`));
      if (s.additionalProperties === false) for (const k of Object.keys(value)) if (!(k in (s.properties ?? {}))) out.push(`${at}: unexpected ${k}`);
    }
    if (s.allOf) for (const sub of s.allOf) out.push(...this.errors(sub, value, at));
    if (s.anyOf && !s.anyOf.some((sub: Json) => this.errors(sub, value, at).length === 0)) out.push(`${at}: matches none of anyOf`);
    if (s.oneOf) { const n = s.oneOf.filter((sub: Json) => this.errors(sub, value, at).length === 0).length; if (n !== 1) out.push(`${at}: matches ${n} of oneOf`); }
    if (s.if) out.push(...this.errors(this.errors(s.if, value, at).length === 0 ? s.then : s.else, value, at));
    return out;
  }
  assertValid(schema: Json, value: Json, label: string): void {
    const e = this.errors(schema, value);
    if (e.length) throw new Error(`${label}: ${e.slice(0, 8).join('; ')}`);
  }
}
