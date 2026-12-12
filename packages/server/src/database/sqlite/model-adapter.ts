import * as crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import type { SQLiteTableWithColumns } from 'drizzle-orm/sqlite-core';
import type { VanBlogDrizzleDb } from './client';

export interface TableMapping {
  name: string;
  table: SQLiteTableWithColumns<any>;
  jsonFields: string[];
  dateFields: string[];
  booleanFields: string[];
  numberFields: string[];
  defaults: () => Record<string, any>;
  /** Whether the schema defines its own `id` field (if false, `doc.id` returns `doc._id`). */
  hasNumericId: boolean;
}

function generateObjectIdHex(): string {
  return crypto.randomBytes(12).toString('hex');
}

function getByPath(obj: any, path: string): any {
  if (!obj || typeof obj !== 'object') return undefined;
  if (Object.prototype.hasOwnProperty.call(obj, path)) {
    return obj[path];
  }
  const parts = path.split('.');
  let cur: any = obj;
  for (const part of parts) {
    if (cur == null) return undefined;
    if (Array.isArray(cur)) {
      const idx = Number(part);
      if (!Number.isNaN(idx)) {
        cur = cur[idx];
      } else {
        cur = cur.map((item) => item?.[part]);
      }
    } else {
      cur = cur[part];
    }
  }
  return cur;
}

function setByPath(obj: Record<string, any>, path: string, value: any): void {
  const parts = path.split('.');
  let cur: Record<string, any> = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i];
    if (cur[key] == null || typeof cur[key] !== 'object') {
      cur[key] = {};
    }
    cur = cur[key];
  }
  cur[parts[parts.length - 1]] = value;
}

function unsetByPath(obj: Record<string, any>, path: string): void {
  const parts = path.split('.');
  let cur: Record<string, any> = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i];
    if (cur[key] == null || typeof cur[key] !== 'object') return;
    cur = cur[key];
  }
  delete cur[parts[parts.length - 1]];
}

function normalizeComparable(val: any): any {
  if (val instanceof Date) return val.getTime();
  return val;
}

function valuesEqual(a: any, b: any): boolean {
  if (a === b) return true;
  if (a instanceof Date || b instanceof Date) {
    const ta = a instanceof Date ? a.getTime() : new Date(a).getTime();
    const tb = b instanceof Date ? b.getTime() : new Date(b).getTime();
    return !Number.isNaN(ta) && ta === tb;
  }
  if (a != null && b != null && typeof a === 'object' && typeof b === 'object') {
    return JSON.stringify(a) === JSON.stringify(b);
  }
  return false;
}

function matchCondition(fieldVal: any, cond: any): boolean {
  if (cond instanceof RegExp) {
    if (Array.isArray(fieldVal)) {
      return fieldVal.some((item) => typeof item === 'string' && cond.test(item));
    }
    return typeof fieldVal === 'string' && cond.test(fieldVal);
  }

  if (cond !== null && typeof cond === 'object' && !(cond instanceof Date) && !Array.isArray(cond)) {
    const keys = Object.keys(cond);
    const hasOperator = keys.some((k) => k.startsWith('$'));
    if (hasOperator) {
      for (const op of keys) {
        const expected = cond[op];
        switch (op) {
          case '$eq':
            if (Array.isArray(fieldVal)) {
              if (!fieldVal.some((v) => valuesEqual(v, expected)) && !valuesEqual(fieldVal, expected))
                return false;
            } else if (!valuesEqual(fieldVal, expected)) {
              return false;
            }
            break;
          case '$ne':
            if (Array.isArray(fieldVal)) {
              if (fieldVal.some((v) => valuesEqual(v, expected))) return false;
            } else if (valuesEqual(fieldVal, expected)) {
              return false;
            }
            break;
          case '$gt':
            if (fieldVal == null || !(normalizeComparable(fieldVal) > normalizeComparable(expected)))
              return false;
            break;
          case '$gte':
            if (fieldVal == null || !(normalizeComparable(fieldVal) >= normalizeComparable(expected)))
              return false;
            break;
          case '$lt':
            if (fieldVal == null || !(normalizeComparable(fieldVal) < normalizeComparable(expected)))
              return false;
            break;
          case '$lte':
            if (fieldVal == null || !(normalizeComparable(fieldVal) <= normalizeComparable(expected)))
              return false;
            break;
          case '$in': {
            const list = Array.isArray(expected) ? expected : [];
            if (Array.isArray(fieldVal)) {
              if (!fieldVal.some((v) => list.some((e) => (e instanceof RegExp ? e.test(String(v)) : valuesEqual(v, e)))))
                return false;
            } else {
              if (!list.some((e) => (e instanceof RegExp ? e.test(String(fieldVal)) : valuesEqual(fieldVal, e))))
                return false;
            }
            break;
          }
          case '$nin': {
            const list = Array.isArray(expected) ? expected : [];
            if (Array.isArray(fieldVal)) {
              if (fieldVal.some((v) => list.some((e) => valuesEqual(v, e)))) return false;
            } else {
              if (list.some((e) => valuesEqual(fieldVal, e))) return false;
            }
            break;
          }
          case '$exists': {
            const exists = fieldVal !== undefined;
            if (Boolean(expected) !== exists) return false;
            break;
          }
          case '$regex': {
            const flags = typeof cond.$options === 'string' ? cond.$options : '';
            const re = expected instanceof RegExp ? expected : new RegExp(String(expected), flags);
            if (Array.isArray(fieldVal)) {
              if (!fieldVal.some((v) => typeof v === 'string' && re.test(v))) return false;
            } else if (typeof fieldVal !== 'string' || !re.test(fieldVal)) {
              return false;
            }
            break;
          }
          case '$options':
            break;
          case '$not':
            if (matchCondition(fieldVal, expected)) return false;
            break;
          case '$all': {
            const req = Array.isArray(expected) ? expected : [];
            if (!Array.isArray(fieldVal)) return false;
            if (!req.every((r) => fieldVal.some((v) => valuesEqual(v, r)))) return false;
            break;
          }
          default:
            break;
        }
      }
      return true;
    }
  }

  // MongoDB semantics: `{ tags: 'js' }` matches when `tags` is an array containing `'js'`.
  if (Array.isArray(fieldVal) && !Array.isArray(cond)) {
    return fieldVal.some((v) => valuesEqual(v, cond));
  }
  if (cond === null || cond === undefined) {
    return fieldVal === null || fieldVal === undefined;
  }
  return valuesEqual(fieldVal, cond);
}

export function matchesFilter(doc: Record<string, any>, filter?: Record<string, any>): boolean {
  if (!filter || typeof filter !== 'object') return true;
  for (const [key, value] of Object.entries(filter)) {
    if (key === '$and') {
      if (!Array.isArray(value) || !value.every((sub) => matchesFilter(doc, sub))) return false;
      continue;
    }
    if (key === '$or') {
      if (!Array.isArray(value) || !value.some((sub) => matchesFilter(doc, sub))) return false;
      continue;
    }
    if (key === '$nor') {
      if (!Array.isArray(value) || value.some((sub) => matchesFilter(doc, sub))) return false;
      continue;
    }
    const fieldVal = getByPath(doc, key);
    if (!matchCondition(fieldVal, value)) {
      return false;
    }
  }
  return true;
}

function applyProjection(doc: Record<string, any>, projection?: any): Record<string, any> {
  if (!projection) return doc;
  const spec: Record<string, number> = {};
  if (typeof projection === 'string') {
    for (const token of projection.trim().split(/\s+/)) {
      if (!token) continue;
      if (token.startsWith('-')) {
        spec[token.slice(1)] = 0;
      } else if (token.startsWith('+')) {
        spec[token.slice(1)] = 1;
      } else {
        spec[token] = 1;
      }
    }
  } else if (typeof projection === 'object') {
    for (const [k, v] of Object.entries(projection)) {
      if (v !== undefined) {
        spec[k] = v ? 1 : 0;
      }
    }
  }
  const keys = Object.keys(spec);
  if (!keys.length) return doc;

  const hasInclusion = keys.some((k) => k !== '_id' && spec[k] === 1);
  if (hasInclusion) {
    const out: Record<string, any> = {};
    if (spec._id !== 0 && doc._id !== undefined) {
      out._id = doc._id;
    }
    for (const k of keys) {
      if (spec[k] === 1 && doc[k] !== undefined) {
        out[k] = doc[k];
      }
    }
    return out;
  }

  const out: Record<string, any> = { ...doc };
  for (const k of keys) {
    if (spec[k] === 0) {
      delete out[k];
    }
  }
  return out;
}

function applySort(docs: Record<string, any>[], sortSpec?: any): Record<string, any>[] {
  if (!sortSpec) return docs;
  const entries: Array<[string, number]> = [];
  if (typeof sortSpec === 'string') {
    for (const token of sortSpec.trim().split(/\s+/)) {
      if (!token) continue;
      if (token.startsWith('-')) entries.push([token.slice(1), -1]);
      else entries.push([token, 1]);
    }
  } else if (typeof sortSpec === 'object') {
    for (const [k, v] of Object.entries(sortSpec)) {
      const dir = v === -1 || v === 'desc' || v === 'descending' ? -1 : 1;
      entries.push([k, dir]);
    }
  }
  if (!entries.length) return docs;

  return [...docs].sort((a, b) => {
    for (const [field, dir] of entries) {
      const av = normalizeComparable(getByPath(a, field));
      const bv = normalizeComparable(getByPath(b, field));
      if (av === bv) continue;
      if (av == null) return 1 * dir;
      if (bv == null) return -1 * dir;
      if (av < bv) return -1 * dir;
      if (av > bv) return 1 * dir;
    }
    return 0;
  });
}

function applyUpdate(doc: Record<string, any>, update: Record<string, any>): Record<string, any> {
  const next: Record<string, any> = { ...doc };
  if (!update || typeof update !== 'object') return next;

  const hasOperator = Object.keys(update).some((k) => k.startsWith('$'));
  if (!hasOperator) {
    for (const [k, v] of Object.entries(update)) {
      if (k === '_id' || k === '__v') continue;
      if (v === undefined) continue;
      if (k.includes('.')) {
        setByPath(next, k, v);
      } else {
        next[k] = v;
      }
    }
    return next;
  }

  for (const [op, payload] of Object.entries(update)) {
    if (!payload || typeof payload !== 'object') continue;
    switch (op) {
      case '$set':
        for (const [k, v] of Object.entries(payload)) {
          if (k === '_id') continue;
          if (k.includes('.')) setByPath(next, k, v);
          else next[k] = v;
        }
        break;
      case '$unset':
        for (const k of Object.keys(payload)) {
          if (k.includes('.')) unsetByPath(next, k);
          else delete next[k];
        }
        break;
      case '$inc':
        for (const [k, delta] of Object.entries(payload)) {
          const cur = Number(getByPath(next, k) || 0);
          const val = cur + Number(delta || 0);
          if (k.includes('.')) setByPath(next, k, val);
          else next[k] = val;
        }
        break;
      case '$push':
        for (const [k, item] of Object.entries(payload)) {
          const cur = Array.isArray(getByPath(next, k)) ? [...getByPath(next, k)] : [];
          if (item && typeof item === 'object' && Array.isArray((item as any).$each)) {
            cur.push(...(item as any).$each);
          } else {
            cur.push(item);
          }
          if (k.includes('.')) setByPath(next, k, cur);
          else next[k] = cur;
        }
        break;
      case '$addToSet':
        for (const [k, item] of Object.entries(payload)) {
          const cur = Array.isArray(getByPath(next, k)) ? [...getByPath(next, k)] : [];
          if (!cur.some((v) => valuesEqual(v, item))) {
            cur.push(item);
          }
          if (k.includes('.')) setByPath(next, k, cur);
          else next[k] = cur;
        }
        break;
      case '$pull':
        for (const [k, item] of Object.entries(payload)) {
          const cur = Array.isArray(getByPath(next, k)) ? getByPath(next, k) : [];
          const filtered = cur.filter((v: any) => !matchCondition(v, item));
          if (k.includes('.')) setByPath(next, k, filtered);
          else next[k] = filtered;
        }
        break;
      default:
        break;
    }
  }
  return next;
}

class SqliteQuery<T> implements PromiseLike<T> {
  private sortSpec: any;
  private skipVal?: number;
  private limitVal?: number;
  private projectionSpec: any;
  private isLean = false;

  constructor(
    private readonly executor: (opts: {
      sort?: any;
      skip?: number;
      limit?: number;
      projection?: any;
      lean?: boolean;
    }) => Promise<T>,
    initialProjection?: any,
  ) {
    this.projectionSpec = initialProjection;
  }

  sort(spec: any): this {
    this.sortSpec = spec;
    return this;
  }

  skip(n: number): this {
    this.skipVal = Math.max(0, Math.floor(Number(n) || 0));
    return this;
  }

  limit(n: number): this {
    const num = Math.floor(Number(n) || 0);
    this.limitVal = num > 0 ? num : undefined;
    return this;
  }

  select(projection: any): this {
    this.projectionSpec = projection;
    return this;
  }

  lean(): this {
    this.isLean = true;
    return this;
  }

  exec(): Promise<T> {
    return this.executor({
      sort: this.sortSpec,
      skip: this.skipVal,
      limit: this.limitVal,
      projection: this.projectionSpec,
      lean: this.isLean,
    });
  }

  then<TResult1 = T, TResult2 = never>(
    onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return this.exec().then(onfulfilled, onrejected);
  }

  catch<TResult = never>(
    onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | null,
  ): Promise<T | TResult> {
    return this.exec().catch(onrejected);
  }
}

export function createSqliteModel(db: VanBlogDrizzleDb, mapping: TableMapping): any {
  const columnKeys = new Set(Object.keys(mapping.table));
  const jsonSet = new Set(mapping.jsonFields);
  const dateSet = new Set(mapping.dateFields);
  const boolSet = new Set(mapping.booleanFields);
  const numSet = new Set(mapping.numberFields);

  const serialize = (input: Record<string, any>): Record<string, any> => {
    const merged: Record<string, any> = {
      ...mapping.defaults(),
      ...input,
    };
    if (!merged._id) {
      merged._id = generateObjectIdHex();
    } else {
      merged._id = String(merged._id);
    }

    const row: Record<string, any> = {};
    const extra: Record<string, any> = {};

    for (const [k, rawVal] of Object.entries(merged)) {
      if (k === '__v' || k === 'save' || k === 'toObject' || k === 'toJSON' || k === '_doc') {
        continue;
      }
      if (!columnKeys.has(k)) {
        if (rawVal !== undefined) {
          extra[k] = rawVal;
        }
        continue;
      }
      if (rawVal === undefined) {
        continue;
      }
      if (jsonSet.has(k)) {
        row[k] = JSON.stringify(rawVal ?? null);
      } else if (dateSet.has(k)) {
        if (rawVal == null) {
          row[k] = null;
        } else if (rawVal instanceof Date) {
          row[k] = rawVal.toISOString();
        } else {
          const parsed = new Date(rawVal);
          row[k] = Number.isNaN(parsed.getTime()) ? String(rawVal) : parsed.toISOString();
        }
      } else if (boolSet.has(k)) {
        row[k] = Boolean(rawVal);
      } else if (numSet.has(k)) {
        row[k] = rawVal == null ? null : Number(rawVal);
      } else {
        row[k] = rawVal;
      }
    }

    if (columnKeys.has('extra')) {
      row.extra = JSON.stringify(extra);
    }
    return row;
  };

  const deserialize = (row: Record<string, any>): Record<string, any> => {
    const doc: Record<string, any> = {};
    let extraObj: Record<string, any> = {};

    for (const [k, val] of Object.entries(row)) {
      if (k === 'extra') {
        if (typeof val === 'string' && val.trim()) {
          try {
            extraObj = JSON.parse(val);
          } catch {
            extraObj = {};
          }
        }
        continue;
      }
      if (jsonSet.has(k)) {
        if (typeof val === 'string') {
          try {
            doc[k] = JSON.parse(val);
          } catch {
            doc[k] = val;
          }
        } else {
          doc[k] = val;
        }
      } else if (dateSet.has(k)) {
        if (val == null || val === '') {
          doc[k] = undefined;
        } else {
          const parsed = new Date(val);
          doc[k] = Number.isNaN(parsed.getTime()) ? val : parsed;
        }
      } else if (boolSet.has(k)) {
        doc[k] = Boolean(val);
      } else {
        doc[k] = val === null ? undefined : val;
      }
    }

    return { ...extraObj, ...doc };
  };

  const wrapDocument = (rawDoc: Record<string, any>, isProjected = false): any => {
    const doc: Record<string, any> = { ...rawDoc };
    Object.defineProperty(doc, '_doc', {
      value: doc,
      enumerable: false,
      configurable: true,
    });
    if (!mapping.hasNumericId && doc._id !== undefined && !Object.prototype.hasOwnProperty.call(doc, 'id')) {
      Object.defineProperty(doc, 'id', {
        get() {
          return this._id;
        },
        enumerable: false,
        configurable: true,
      });
    }
    Object.defineProperty(doc, 'toObject', {
      value: () => ({ ...doc }),
      enumerable: false,
      configurable: true,
    });
    Object.defineProperty(doc, 'toJSON', {
      value: () => ({ ...doc }),
      enumerable: false,
      configurable: true,
    });
    Object.defineProperty(doc, 'save', {
      value: async () => {
        if (isProjected) {
          return doc;
        }
        const row = serialize(doc);
        const existing = db
          .select()
          .from(mapping.table)
          .where(eq((mapping.table as any)._id, row._id))
          .all();
        if (existing.length > 0) {
          db.update(mapping.table)
            .set(row)
            .where(eq((mapping.table as any)._id, row._id))
            .run();
        } else {
          db.insert(mapping.table).values(row).run();
        }
        const refreshed = deserialize(row);
        Object.assign(doc, refreshed);
        return doc;
      },
      enumerable: false,
      configurable: true,
    });
    return doc;
  };

  const loadAll = (): Record<string, any>[] => {
    const rows = db.select().from(mapping.table).all();
    return rows.map((r) => deserialize(r));
  };

  function SqliteModelConstructor(this: any, initialDoc: Record<string, any> = {}) {
    const normalized = deserialize(serialize(initialDoc));
    const wrapped = wrapDocument(normalized);
    return wrapped;
  }

  SqliteModelConstructor.modelName = mapping.name;

  SqliteModelConstructor.create = async (docOrDocs: any) => {
    if (Array.isArray(docOrDocs)) {
      const results = [];
      for (const item of docOrDocs) {
        const row = serialize(item || {});
        db.insert(mapping.table).values(row).run();
        results.push(wrapDocument(deserialize(row)));
      }
      return results;
    }
    const row = serialize(docOrDocs || {});
    db.insert(mapping.table).values(row).run();
    return wrapDocument(deserialize(row));
  };

  SqliteModelConstructor.insertMany = async (docs: any[]) => {
    return SqliteModelConstructor.create(docs || []);
  };

  SqliteModelConstructor.find = (filter?: Record<string, any>, projection?: any) => {
    return new SqliteQuery<any[]>(async (opts) => {
      let docs = loadAll().filter((d) => matchesFilter(d, filter));
      docs = applySort(docs, opts.sort);
      if (opts.skip) {
        docs = docs.slice(opts.skip);
      }
      if (opts.limit !== undefined) {
        docs = docs.slice(0, opts.limit);
      }
      const proj = opts.projection ?? projection;
      return docs.map((d) => {
        const projected = applyProjection(d, proj);
        return opts.lean ? projected : wrapDocument(projected, Boolean(proj));
      });
    }, projection);
  };

  SqliteModelConstructor.findOne = (filter?: Record<string, any>, projection?: any) => {
    return new SqliteQuery<any>(async (opts) => {
      let docs = loadAll().filter((d) => matchesFilter(d, filter));
      docs = applySort(docs, opts.sort);
      const found = docs[0];
      if (!found) return null;
      const proj = opts.projection ?? projection;
      const projected = applyProjection(found, proj);
      return opts.lean ? projected : wrapDocument(projected, Boolean(proj));
    }, projection);
  };

  SqliteModelConstructor.findById = (id: any, projection?: any) => {
    return SqliteModelConstructor.findOne({ _id: String(id) }, projection);
  };

  SqliteModelConstructor.countDocuments = (filter?: Record<string, any>) => {
    return new SqliteQuery<number>(async () => {
      return loadAll().filter((d) => matchesFilter(d, filter)).length;
    });
  };

  SqliteModelConstructor.count = SqliteModelConstructor.countDocuments;

  SqliteModelConstructor.updateOne = (
    filter: Record<string, any>,
    update: Record<string, any>,
    options?: { upsert?: boolean },
  ) => {
    return new SqliteQuery<any>(async () => {
      const match = loadAll().find((d) => matchesFilter(d, filter));
      if (!match) {
        if (options?.upsert) {
          const base = { ...filter };
          for (const k of Object.keys(base)) {
            if (k.startsWith('$')) delete base[k];
          }
          const created = applyUpdate(base, update);
          const row = serialize(created);
          db.insert(mapping.table).values(row).run();
          return { acknowledged: true, matchedCount: 0, modifiedCount: 0, upsertedCount: 1 };
        }
        return { acknowledged: true, matchedCount: 0, modifiedCount: 0 };
      }
      const updated = applyUpdate(match, update);
      const row = serialize(updated);
      db.update(mapping.table)
        .set(row)
        .where(eq((mapping.table as any)._id, match._id))
        .run();
      return { acknowledged: true, matchedCount: 1, modifiedCount: 1 };
    });
  };

  SqliteModelConstructor.updateMany = (
    filter: Record<string, any>,
    update: Record<string, any>,
  ) => {
    return new SqliteQuery<any>(async () => {
      const matches = loadAll().filter((d) => matchesFilter(d, filter));
      for (const match of matches) {
        const updated = applyUpdate(match, update);
        const row = serialize(updated);
        db.update(mapping.table)
          .set(row)
          .where(eq((mapping.table as any)._id, match._id))
          .run();
      }
      return { acknowledged: true, matchedCount: matches.length, modifiedCount: matches.length };
    });
  };

  SqliteModelConstructor.findOneAndUpdate = (
    filter: Record<string, any>,
    update: Record<string, any>,
    options?: { new?: boolean; upsert?: boolean },
  ) => {
    return new SqliteQuery<any>(async () => {
      const match = loadAll().find((d) => matchesFilter(d, filter));
      if (!match) {
        if (options?.upsert) {
          const base = { ...filter };
          for (const k of Object.keys(base)) {
            if (k.startsWith('$')) delete base[k];
          }
          const created = applyUpdate(base, update);
          const row = serialize(created);
          db.insert(mapping.table).values(row).run();
          return wrapDocument(deserialize(row));
        }
        return null;
      }
      const updated = applyUpdate(match, update);
      const row = serialize(updated);
      db.update(mapping.table)
        .set(row)
        .where(eq((mapping.table as any)._id, match._id))
        .run();
      return wrapDocument(options?.new ? deserialize(row) : match);
    });
  };

  SqliteModelConstructor.deleteOne = (filter: Record<string, any>) => {
    return new SqliteQuery<any>(async () => {
      const match = loadAll().find((d) => matchesFilter(d, filter));
      if (!match) return { acknowledged: true, deletedCount: 0 };
      db.delete(mapping.table)
        .where(eq((mapping.table as any)._id, match._id))
        .run();
      return { acknowledged: true, deletedCount: 1 };
    });
  };

  SqliteModelConstructor.deleteMany = (filter?: Record<string, any>) => {
    return new SqliteQuery<any>(async () => {
      const matches = loadAll().filter((d) => matchesFilter(d, filter));
      for (const match of matches) {
        db.delete(mapping.table)
          .where(eq((mapping.table as any)._id, match._id))
          .run();
      }
      return { acknowledged: true, deletedCount: matches.length };
    });
  };

  SqliteModelConstructor.distinct = (field: string, filter?: Record<string, any>) => {
    return new SqliteQuery<any[]>(async () => {
      const docs = loadAll().filter((d) => matchesFilter(d, filter));
      const set = new Set<any>();
      for (const d of docs) {
        const val = getByPath(d, field);
        if (Array.isArray(val)) {
          val.forEach((v) => set.add(v));
        } else if (val !== undefined) {
          set.add(val);
        }
      }
      return Array.from(set);
    });
  };

  return SqliteModelConstructor;
}
