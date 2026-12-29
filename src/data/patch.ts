import type { Workspace } from './model.ts'

type Kind = Exclude<keyof Workspace, 'version' | 'revision' | 'alerts' | 'wheels' | 'threads' | 'rewards'>
type Entry = Workspace[Kind][number]
type Change = { kind: Kind; before?: Entry; after?: Entry }
const key = (row: Entry) => ('id' in row ? row.id : row.from + '/' + row.to)

// Every edited row includes its previously visible value for server comparison.
// Invitations and memberships can change in the same transaction as a new plan.
export function changesFor(previous: Workspace, next: Workspace, user: string): Change[] {
  const changes: Change[] = []
  const order: Kind[] = ['profiles', 'links', 'interests', 'events', 'buckets', 'rooms', 'drops', 'circles']
  for (const kind of order) {
    const rows = (db: Workspace): Entry[] =>
      kind === 'interests' ? db.interests.filter((item) => item.from === user) : db[kind]
    const original = new Map(rows(previous).map((row) => [key(row), row]))
    const revised = new Map(rows(next).map((row) => [key(row), row]))
    for (const [id, before] of original) {
      const after = revised.get(id)
      if (JSON.stringify(before) !== JSON.stringify(after)) changes.push({ kind, before, after })
    }
    for (const [id, after] of revised) if (!original.has(id)) changes.push({ kind, after })
  }
  return changes
}
