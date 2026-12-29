/* Finder data stays in the client and lives only while the search dialog is open.
   A host hit is never authority to show a session absent from the current catalog. */
function finderFold(value) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
}

function finderQuery(raw) {
  const value = raw
    .replaceAll('\0', '')
    .slice(0, 500)
    .replace(/[\uD800-\uDBFF]$/, '')
  return value.trim()
}

function finderCatalog(list, spaces, untitled, defaultLabel, ungrouped) {
  const labels = new Map()
  for (const space of spaces.items) {
    const label = space.title === 'default-workspace' ? defaultLabel : space.title
    for (const id of space.sessionIds) if (!labels.has(id)) labels.set(id, label)
  }
  const archived = new Set(spaces.archivedSessionIds)
  const items = []
  for (const id of list.ids) {
    const row = list.byId[id]
    if (!row || row.id !== id || row.blank || archived.has(id) || row.origin === 'subagent' || row.origin === 'side')
      continue
    const title = row.title?.trim().replace(/^(?:#{1,6}|>|[-*+])\s+/, '') || ''
    const workspace = labels.get(id) || row.cwd?.split(/[\\/]/).filter(Boolean).pop() || ungrouped
    const fields = [title, workspace, row.id, fileNo(id)].map(finderFold)
    items.push({ id, title: title || untitled, workspace, updated: row.updatedAt, fields })
  }
  return items.sort((a, b) => b.updated - a.updated || a.id.localeCompare(b.id))
}

function finderRank(item, terms) {
  let rank = 0
  for (const term of terms) {
    const exact = item.fields.findIndex(s => s.includes(term))
    if (exact !== -1) {
      rank = Math.max(rank, exact === 0 && item.fields[0].startsWith(term) ? 0 : 1)
      continue
    }
    // Allow a short abbreviation in a title or workspace, never a fuzzy ID.
    if (
      term.length < 2 ||
      !item.fields.slice(0, 2).some(field => {
        let i = 0
        for (const ch of term) {
          const at = field.indexOf(ch, i)
          if (at < 0) return false
          i = at + ch.length
        }
        return true
      })
    )
      return -1
    rank = 3
  }
  return rank
}

function finderResults(catalog, query, hits) {
  if (!query) return catalog
  const terms = finderFold(query).split(/\s+/).filter(Boolean)
  const remote = new Map([...hits.keys()].map((id, i) => [id, i]))
  const tiers = [[], [], [], []]
  for (const item of catalog) {
    const match = hits.get(item.id)
    const rank = terms.length ? finderRank(item, terms) : -1
    if (!match && rank < 0) continue
    const tier = match && (rank < 0 || rank === 3) ? 2 : rank
    const excerpt = match?.field !== 'title' ? match?.snippet : ''
    tiers[tier].push(
      match
        ? {
            ...item,
            title: item.fields[0] ? item.title : match.title || item.title,
            excerpt: excerpt || '',
            spans: excerpt ? match.highlights : undefined,
          }
        : item,
    )
  }
  tiers[2].sort((a, b) => remote.get(a.id) - remote.get(b.id))
  return tiers.flat()
}

/* An individual query owns its timer, request and continuation window.
   No previously completed page can reintroduce results after cancellation. */
function finderStream({ sessions, query, retryMs, retryMax, render }) {
  const abort = new window.AbortController()
  const signal = abort.signal
  let timer,
    busy = false,
    more = false,
    previous = new Map(),
    delay = retryMs
  let hits = new Map()
  const emit = state => {
    if (!signal.aborted) render({ hits, state, more: more && !busy })
  }
  async function load(refresh) {
    if (signal.aborted || busy) return
    busy = true
    more = false
    emit('loading')
    const request = { query, archived: 'exclude' }
    if (previous.size) Object.assign(request, { expanded: true, seen: [...previous.keys()] })
    if (previous.size || refresh) request.continuation = true
    const next = new Map(previous)
    try {
      for await (const frame of sessions.searchStream(request, signal)) {
        if (signal.aborted) return
        if (frame.type === 'matches') {
          for (const item of frame.items) next.set(item.sessionId, item)
          if (!refresh) {
            hits = next
            emit('loading')
          }
          continue
        }
        if (frame.type !== 'done') continue
        busy = false
        hits = next
        more = !!frame.hasMore && hits.size > previous.size
        const indexing =
          frame.available && frame.complete === false && (!frame.progress || frame.progress.state === 'indexing')
        if (indexing) {
          timer = window.setTimeout(() => load(true), delay)
          delay = Math.min(retryMax, delay * 2)
        }
        emit(!frame.available ? 'unavailable' : indexing ? 'indexing' : 'ready')
        return
      }
    } catch {
      // The catalog remains usable when a remote or its history index is offline.
    }
    busy = false
    emit('error')
  }
  timer = window.setTimeout(() => load(false), 150)
  return {
    next() {
      if (!more || busy || signal.aborted) return
      window.clearTimeout(timer)
      previous = hits
      delay = retryMs
      load(false)
    },
    dispose() {
      window.clearTimeout(timer)
      abort.abort()
    },
  }
}

function finderGesture(input, row) {
  if (input.type !== 'keydown' || !row?.binding || row.conflicts?.length || row.issue) return false
  const { gesture: g, context: c } = input
  const b = row.binding
  return (
    !c.modal &&
    (c.region === 'editable' || c.region === 'page') &&
    !g.defaultPrevented &&
    !g.composing &&
    !g.repeat &&
    !g.secondCode &&
    !b.secondCode &&
    g.code === b.code &&
    ['control', 'alt', 'shift', 'meta'].every(m => !!g[m] === b.modifiers.includes(m))
  )
}
