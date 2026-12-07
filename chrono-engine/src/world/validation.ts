/**
 * Minimal, dependency-free validation DSL for CHRONO WORLD.
 *
 * Every value that enters the world format (from the visual editor, from an AI
 * agent, from the HTTP server or from a file on disk) is checked with these
 * schemas. Each schema can also describe itself as a JSON-Schema subset, which
 * powers `GET /api/operations`, `npm run world -- ops` and the generated docs.
 */

export interface Issue {
  path: string;
  message: string;
}

export type JsonSchema = {
  type?: string;
  description?: string;
  enum?: readonly (string | number)[];
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
  pattern?: string;
  items?: JsonSchema;
  prefixItems?: JsonSchema[];
  properties?: Record<string, JsonSchema>;
  required?: string[];
  additionalProperties?: boolean;
  oneOf?: JsonSchema[];
  discriminator?: string;
};

export interface Schema<T> {
  readonly optional: boolean;
  parse(value: unknown, path: string, issues: Issue[]): T | undefined;
  describe(): JsonSchema;
  doc(description: string): Schema<T>;
}

export type Infer<S> = S extends Schema<infer T> ? T : never;

abstract class BaseSchema<T> implements Schema<T> {
  readonly optional: boolean = false;
  protected description?: string;
  abstract parse(value: unknown, path: string, issues: Issue[]): T | undefined;
  protected abstract base(): JsonSchema;
  describe(): JsonSchema {
    const out = this.base();
    if (this.description) out.description = this.description;
    return out;
  }
  doc(description: string): this {
    this.description = description;
    return this;
  }
}

const describeValue = (value: unknown): string => {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
};

class StringSchema extends BaseSchema<string> {
  constructor(private opts: { min?: number; max?: number; pattern?: RegExp } = {}) {
    super();
  }
  parse(value: unknown, path: string, issues: Issue[]): string | undefined {
    if (typeof value !== "string") {
      issues.push({ path, message: `se esperaba texto, se recibió ${describeValue(value)}` });
      return undefined;
    }
    const { min = 0, max = 10_000, pattern } = this.opts;
    if (value.length < min) issues.push({ path, message: `longitud mínima ${min}` });
    if (value.length > max) issues.push({ path, message: `longitud máxima ${max}` });
    if (pattern && !pattern.test(value))
      issues.push({ path, message: `formato inválido (patrón ${pattern.source})` });
    return value;
  }
  protected base(): JsonSchema {
    const out: JsonSchema = { type: "string" };
    if (this.opts.min) out.minLength = this.opts.min;
    if (this.opts.max !== undefined) out.maxLength = this.opts.max;
    if (this.opts.pattern) out.pattern = this.opts.pattern.source;
    return out;
  }
}

class NumberSchema extends BaseSchema<number> {
  constructor(private opts: { min?: number; max?: number; int?: boolean } = {}) {
    super();
  }
  parse(value: unknown, path: string, issues: Issue[]): number | undefined {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      issues.push({
        path,
        message: `se esperaba un número finito, se recibió ${describeValue(value)}`,
      });
      return undefined;
    }
    const { min, max, int } = this.opts;
    if (int && !Number.isInteger(value)) issues.push({ path, message: "se esperaba un entero" });
    if (min !== undefined && value < min) issues.push({ path, message: `debe ser >= ${min}` });
    if (max !== undefined && value > max) issues.push({ path, message: `debe ser <= ${max}` });
    return value;
  }
  protected base(): JsonSchema {
    const out: JsonSchema = { type: this.opts.int ? "integer" : "number" };
    if (this.opts.min !== undefined) out.minimum = this.opts.min;
    if (this.opts.max !== undefined) out.maximum = this.opts.max;
    return out;
  }
}

class BooleanSchema extends BaseSchema<boolean> {
  parse(value: unknown, path: string, issues: Issue[]): boolean | undefined {
    if (typeof value !== "boolean") {
      issues.push({ path, message: `se esperaba booleano, se recibió ${describeValue(value)}` });
      return undefined;
    }
    return value;
  }
  protected base(): JsonSchema {
    return { type: "boolean" };
  }
}

class EnumSchema<T extends string> extends BaseSchema<T> {
  constructor(private values: readonly T[]) {
    super();
  }
  parse(value: unknown, path: string, issues: Issue[]): T | undefined {
    const match = this.values.find((v) => v === value);
    if (match === undefined) {
      issues.push({
        path,
        message: `valor no permitido ${JSON.stringify(value)}; opciones: ${this.values.join(", ")}`,
      });
      return undefined;
    }
    return match;
  }
  protected base(): JsonSchema {
    return { type: "string", enum: this.values };
  }
}

class LiteralSchema<T extends string | number> extends BaseSchema<T> {
  constructor(private literal: T) {
    super();
  }
  parse(value: unknown, path: string, issues: Issue[]): T | undefined {
    if (value !== this.literal) {
      issues.push({ path, message: `se esperaba ${JSON.stringify(this.literal)}` });
      return undefined;
    }
    return this.literal;
  }
  protected base(): JsonSchema {
    return { type: typeof this.literal, enum: [this.literal] };
  }
}

class ArraySchema<T> extends BaseSchema<T[]> {
  constructor(
    private item: Schema<T>,
    private opts: { min?: number; max?: number } = {},
  ) {
    super();
  }
  parse(value: unknown, path: string, issues: Issue[]): T[] | undefined {
    if (!Array.isArray(value)) {
      issues.push({ path, message: `se esperaba una lista, se recibió ${describeValue(value)}` });
      return undefined;
    }
    const { min = 0, max = 100_000 } = this.opts;
    if (value.length < min) issues.push({ path, message: `al menos ${min} elementos` });
    if (value.length > max) issues.push({ path, message: `como máximo ${max} elementos` });
    const out: T[] = [];
    value.forEach((entry, i) => {
      const parsed = this.item.parse(entry, `${path}[${i}]`, issues);
      if (parsed !== undefined) out.push(parsed);
    });
    return out;
  }
  protected base(): JsonSchema {
    const out: JsonSchema = { type: "array", items: this.item.describe() };
    if (this.opts.min) out.minItems = this.opts.min;
    if (this.opts.max !== undefined) out.maxItems = this.opts.max;
    return out;
  }
}

class TupleSchema<T extends unknown[]> extends BaseSchema<T> {
  constructor(private items: { [K in keyof T]: Schema<T[K]> }) {
    super();
  }
  parse(value: unknown, path: string, issues: Issue[]): T | undefined {
    if (!Array.isArray(value) || value.length !== this.items.length) {
      issues.push({ path, message: `se esperaba una lista de ${this.items.length} elementos` });
      return undefined;
    }
    const before = issues.length;
    const out = this.items.map((schema, i) => schema.parse(value[i], `${path}[${i}]`, issues));
    if (issues.length > before) return undefined;
    // The mapped tuple keeps positional types; TS cannot prove it from Array#map.
    return out as T;
  }
  protected base(): JsonSchema {
    return {
      type: "array",
      prefixItems: this.items.map((s) => s.describe()),
      minItems: this.items.length,
      maxItems: this.items.length,
    };
  }
}

class OptionalSchema<T> implements Schema<T | undefined> {
  readonly optional = true;
  constructor(readonly inner: Schema<T>) {}
  parse(value: unknown, path: string, issues: Issue[]): T | undefined {
    if (value === undefined) return undefined;
    return this.inner.parse(value, path, issues);
  }
  describe(): JsonSchema {
    return this.inner.describe();
  }
  doc(description: string): OptionalSchema<T> {
    this.inner.doc(description);
    return this;
  }
}

class NullableSchema<T> extends BaseSchema<T | null> {
  constructor(private inner: Schema<T>) {
    super();
  }
  parse(value: unknown, path: string, issues: Issue[]): T | null | undefined {
    if (value === null) return null;
    return this.inner.parse(value, path, issues);
  }
  protected base(): JsonSchema {
    const inner = this.inner.describe();
    return { ...inner, type: `${inner.type ?? "any"}|null` };
  }
}

type Shape = Record<string, Schema<unknown>>;
type OptionalKeys<S extends Shape> = {
  [K in keyof S]: S[K] extends OptionalSchema<unknown> ? K : never;
}[keyof S];
type RequiredKeys<S extends Shape> = Exclude<keyof S, OptionalKeys<S>>;
type Simplify<T> = { [K in keyof T]: T[K] };
export type InferShape<S extends Shape> = Simplify<
  { [K in RequiredKeys<S>]: Infer<S[K]> } & {
    [K in OptionalKeys<S>]?: Exclude<Infer<S[K]>, undefined>;
  }
>;

class ObjectSchema<S extends Shape> extends BaseSchema<InferShape<S>> {
  constructor(
    readonly shape: S,
    private opts: { strict?: boolean } = {},
  ) {
    super();
  }
  parse(value: unknown, path: string, issues: Issue[]): InferShape<S> | undefined {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      issues.push({ path, message: `se esperaba un objeto, se recibió ${describeValue(value)}` });
      return undefined;
    }
    const record = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [key, schema] of Object.entries(this.shape)) {
      const childPath = path ? `${path}.${key}` : key;
      const raw = record[key];
      if (raw === undefined) {
        if (!schema.optional) issues.push({ path: childPath, message: "campo obligatorio" });
        continue;
      }
      const parsed = schema.parse(raw, childPath, issues);
      if (parsed !== undefined) out[key] = parsed;
    }
    if (this.opts.strict !== false) {
      for (const key of Object.keys(record)) {
        if (!(key in this.shape)) {
          issues.push({
            path: path ? `${path}.${key}` : key,
            message: `campo desconocido; campos válidos: ${Object.keys(this.shape).join(", ")}`,
          });
        }
      }
    }
    return out as InferShape<S>;
  }
  protected base(): JsonSchema {
    const properties: Record<string, JsonSchema> = {};
    const required: string[] = [];
    for (const [key, schema] of Object.entries(this.shape)) {
      properties[key] = schema.describe();
      if (!schema.optional) required.push(key);
    }
    return {
      type: "object",
      properties,
      required,
      additionalProperties: this.opts.strict === false,
    };
  }
}

class UnionSchema<T> extends BaseSchema<T> {
  constructor(
    private key: string,
    private variants: Record<string, Schema<T>>,
  ) {
    super();
  }
  parse(value: unknown, path: string, issues: Issue[]): T | undefined {
    if (typeof value !== "object" || value === null) {
      issues.push({ path, message: `se esperaba un objeto, se recibió ${describeValue(value)}` });
      return undefined;
    }
    const tag = (value as Record<string, unknown>)[this.key];
    const variant = typeof tag === "string" ? this.variants[tag] : undefined;
    if (!variant) {
      issues.push({
        path: `${path}.${this.key}`,
        message: `valor ${JSON.stringify(tag)} no reconocido; opciones: ${Object.keys(this.variants).join(", ")}`,
      });
      return undefined;
    }
    return variant.parse(value, path, issues);
  }
  protected base(): JsonSchema {
    return {
      oneOf: Object.values(this.variants).map((v) => v.describe()),
      discriminator: this.key,
    };
  }
}

const HEX = /^#[0-9a-fA-F]{6}$/;
const ID = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
export const WORLD_LIMIT = 20_000;

export const v = {
  string: (opts?: { min?: number; max?: number; pattern?: RegExp }) => new StringSchema(opts),
  number: (opts?: { min?: number; max?: number; int?: boolean }) => new NumberSchema(opts),
  int: (opts?: { min?: number; max?: number }) => new NumberSchema({ ...opts, int: true }),
  boolean: () => new BooleanSchema(),
  enum: <T extends string>(values: readonly T[]) => new EnumSchema(values),
  literal: <T extends string | number>(value: T) => new LiteralSchema(value),
  array: <T>(item: Schema<T>, opts?: { min?: number; max?: number }) => new ArraySchema(item, opts),
  object: <S extends Shape>(shape: S, opts?: { strict?: boolean }) => new ObjectSchema(shape, opts),
  optional: <T>(inner: Schema<T>) => new OptionalSchema(inner),
  nullable: <T>(inner: Schema<T>) => new NullableSchema(inner),
  union: <T>(key: string, variants: Record<string, Schema<T>>) => new UnionSchema<T>(key, variants),
  id: () =>
    new StringSchema({ pattern: ID, max: 64 }).doc(
      "Identificador: letra inicial, después letras, dígitos, _ o -",
    ),
  name: () => new StringSchema({ min: 1, max: 120 }),
  color: () => new StringSchema({ pattern: HEX }).doc("Color hexadecimal #rrggbb"),
  /** World-space vector in metres, bounded to ±WORLD_LIMIT. */
  vec3: (opts: { min?: number; max?: number } = {}) => {
    const n = () =>
      new NumberSchema({ min: opts.min ?? -WORLD_LIMIT, max: opts.max ?? WORLD_LIMIT });
    return new TupleSchema<[number, number, number]>([n(), n(), n()]).doc(
      "Vector [x, y, z] (metros; y es la altura)",
    );
  },
};

export function isValidId(value: string): boolean {
  return ID.test(value);
}

export function formatIssues(issues: Issue[]): string {
  return issues.map((i) => `  - ${i.path || "(raíz)"}: ${i.message}`).join("\n");
}
