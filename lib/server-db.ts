import postgres from 'postgres'

export type JsonDbShape = {
  profiles: Record<string, unknown>
  posts: unknown[]
  reports: unknown[]
  listings: unknown[]
  orderIntents: unknown[]
  messages: unknown[]
}

const initialDb: JsonDbShape = {
  profiles: {},
  posts: [],
  reports: [],
  listings: [],
  orderIntents: [],
  messages: [],
}

let localDb: JsonDbShape = cloneInitialDb()
let sqlClient: postgres.Sql | undefined
let schemaReady: Promise<void> | undefined

function cloneInitialDb(): JsonDbShape {
  return JSON.parse(JSON.stringify(initialDb))
}

function getSqlClient() {
  if (!process.env.DATABASE_URL) return undefined
  sqlClient ??= postgres(process.env.DATABASE_URL, {
    max: 3,
    idle_timeout: 20,
    connect_timeout: 10,
    ssl: process.env.DATABASE_URL.includes('localhost') ? false : 'require',
  })
  return sqlClient
}

async function ensurePostgresSchema(sql: postgres.Sql) {
  schemaReady ??= sql`
    create table if not exists vedakrishi_store (
      kind text not null,
      id text not null,
      data jsonb not null,
      updated_at timestamptz not null default now(),
      primary key (kind, id)
    )
  `.then(() => undefined)
  await schemaReady
}

export async function readCollection<T>(kind: keyof JsonDbShape): Promise<T[]> {
  const sql = getSqlClient()
  if (!sql) {
    if (kind === 'profiles') return Object.values(localDb.profiles) as T[]
    return localDb[kind] as T[]
  }

  await ensurePostgresSchema(sql)
  const rows = await sql<{ data: T }[]>`
    select data from vedakrishi_store
    where kind = ${kind}
    order by updated_at desc
    limit 50
  `
  return rows.map((row) => row.data)
}

export async function upsertItem<T>(kind: keyof JsonDbShape, id: string, data: T) {
  const sql = getSqlClient()
  if (!sql) {
    if (kind === 'profiles') localDb.profiles[id] = data
    else {
      const collection = localDb[kind] as Array<T & { id?: string }>
      const index = collection.findIndex((item) => item.id === id)
      if (index >= 0) collection[index] = data as T & { id?: string }
      else collection.unshift(data as T & { id?: string })
    }
    return data
  }

  await ensurePostgresSchema(sql)
  await sql`
    insert into vedakrishi_store (kind, id, data, updated_at)
    values (${kind}, ${id}, ${sql.json(data as postgres.JSONValue)}, now())
    on conflict (kind, id)
    do update set data = excluded.data, updated_at = now()
  `
  return data
}

export async function getItem<T>(kind: keyof JsonDbShape, id: string) {
  const sql = getSqlClient()
  if (!sql) {
    if (kind === 'profiles') return localDb.profiles[id] as T | undefined
    return (localDb[kind] as Array<T & { id?: string }>).find((item) => item.id === id)
  }

  await ensurePostgresSchema(sql)
  const rows = await sql<{ data: T }[]>`
    select data from vedakrishi_store
    where kind = ${kind} and id = ${id}
    limit 1
  `
  return rows[0]?.data
}

export async function resetPersistentStoreForTests() {
  const sql = getSqlClient()
  if (!sql) {
    localDb = cloneInitialDb()
    return
  }

  await ensurePostgresSchema(sql)
  await sql`delete from vedakrishi_store`
}
