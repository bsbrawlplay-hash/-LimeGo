import { groupRpc } from './cloud'

// This projection never contains individual ballots. The scores have the same
// order as the deck and exist only after the final participant submits.
export type GroupRound = {
  id: string
  owner: string
  members: string[]
  deck: string[]
  voted: string[]
  start?: number
  end?: number
  created: number
  totals?: { interested: number; points: number }[]
}

export async function listSessions(): Promise<GroupRound[]> {
  return groupRpc<GroupRound[]>('list')
}

export async function openSession(
  members: string[],
  deck: string[],
  start?: number,
  end?: number,
): Promise<string> {
  return groupRpc<string>('open', {
    people: members,
    cards: deck,
    start_ms: start ?? null,
    end_ms: end ?? null,
  })
}

export async function castSession(id: string, votes: number[]): Promise<void> {
  await groupRpc<void>('cast', { sid: id, choices: votes })
}

export async function closeSession(id: string): Promise<void> {
  await groupRpc<void>('close', { sid: id })
}
