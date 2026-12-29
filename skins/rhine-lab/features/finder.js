/* Native modality leaves the DSH sidebar mounted. All session data, including tool output, goes through text nodes. */
function mountFinder({ c, t, view, owner, entry, onClose, opener }) {
  const sessions = c.sessions,
    workspaces = c.workspaces,
    hooks = owner.hooks
  const dialog = document.createElement('dialog')
  dialog.className = 'rl-find'
  dialog.setAttribute('role', 'dialog')
  dialog.setAttribute('aria-modal', 'true')
  dialog.setAttribute('aria-label', t('findLabel'))
  const stop = new window.AbortController()
  const disposers = []
  const listen = (el, name, fn) => el.addEventListener(name, fn, { signal: stop.signal })
  const text = (name, cls, content) => {
    const el = document.createElement(name)
    if (cls) el.className = 'rf-' + cls
    if (content != null) el.textContent = content
    return el
  }
  const paths = {
    search: 'M17.5 10.5a7 7 0 1 0-14 0 7 7 0 0 0 14 0Zm-2 5 5.7 5.7',
    close: 'M6 6l12 12M6 18 18 6',
    folder: 'M3 7h18v13H3ZM3 7V4h7l2 3m-3 5h6',
    open: 'M3 12h18m-7-7 7 7-7 7',
    back: 'M21 12H3m7-7-7 7 7 7',
    more: 'M9 6l6 6-6 6',
    file: 'M5 3h9l5 5v13H5ZM14 3v6h5M9 13h6m-6 4h4',
    new: 'M20 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h5M9 15l1-4 8.5-8.5 3 3-8.5 8.5Z',
    add: 'M3 18V5h7l2 2h9v12H3Zm9-7v5m-2.5-2.5h5',
  }
  const svg = (name, d, box = '0 0 24 24') => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    node.setAttribute('viewBox', box)
    node.setAttribute('class', 'rf-' + name)
    node.setAttribute('aria-hidden', 'true')
    const path = document.createElementNS(node.namespaceURI, 'path')
    path.setAttribute('d', d || paths[name])
    node.append(path)
    return node
  }
  const button = (cls, label, act) => {
    const el = text('button', cls)
    el.type = 'button'
    el.setAttribute('aria-label', label)
    el.onclick = act
    return el
  }
  // A static etched copy of the actual Rhine loop.
  const ribbon = svg('ribbon', INF_PATH, '48 58 952 478')
  const loop = ribbon.firstChild
  const length = loop.getTotalLength()
  for (let i = 0; i < 134; i++) {
    const s = (i / 134) * length,
      a = loop.getPointAtLength(s),
      b = loop.getPointAtLength(s + 1)
    const fin = document.createElementNS(ribbon.namespaceURI, 'path')
    const bend = Math.sin((i * Math.PI) / 67)
    fin.setAttribute('d', 'M-5 -49h9l3 98H-6Z')
    fin.setAttribute('opacity', String(0.68 + 0.25 * bend))
    fin.setAttribute(
      'transform',
      'translate(' +
        a.x +
        ' ' +
        a.y +
        ') rotate(' +
        (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI +
        ') skewX(' +
        (10 + 12 * bend) +
        ')',
    )
    ribbon.append(fin)
  }
  loop.remove()
  const header = text('div', 'query'),
    lens = text('span', 'lens')
  lens.append(svg('search'))
  const input = text('input', 'input')
  input.type = 'text'
  input.maxLength = 500
  input.autocomplete = 'off'
  input.spellcheck = false
  input.placeholder = t('findLabel')
  input.setAttribute('role', 'combobox')
  input.setAttribute('aria-label', input.placeholder)
  input.setAttribute('aria-autocomplete', 'list')
  input.setAttribute('aria-controls', 'rl-find-list')
  input.setAttribute('aria-expanded', 'true')
  const clear = button('clear', t('findClear'), () => reset(false))
  clear.append(svg('close'))
  const esc = button('esc', t('findClose'), () => close())
  esc.append(text('kbd', '', 'Esc'))
  header.append(ribbon, lens, input, clear, esc)
  const spread = text('div', 'spread'),
    list = text('div', 'list'),
    items = text('div', 'items')
  items.id = 'rl-find-list'
  items.setAttribute('role', 'listbox')
  items.setAttribute('aria-label', t('findSessions'))
  const empty = text('div', 'empty'),
    status = text('div', 'status')
  status.setAttribute('role', 'status')
  const resetButton = button('reset', t('findReset'), () => reset(true))
  resetButton.textContent = t('findReset')
  empty.append(svg('search'), text('strong', '', t('findEmpty')), resetButton)
  const more = button('moreRows', t('findMore'), loadMore)
  const retry = button('retry', t('findRetry'), search)
  more.textContent = t('findMore')
  retry.textContent = t('findRetry')
  list.append(items, empty, status, more, retry)
  const preview = text('aside', 'preview')
  preview.setAttribute('aria-label', t('findPreview'))
  const summary = text('div', 'summary')
  summary.tabIndex = 0
  const actions = text('div', 'actions')
  const back = button('back', t('findBack'), () => readMode(false))
  back.append(svg('back'), t('findBack'))
  const go = button('go', t('findOpen'), activate)
  actions.append(back, go)
  preview.append(summary, actions)
  spread.append(list, preview)
  const footer = text('div', 'foot'),
    tabs = text('div', 'tabs')
  const modes = ['findAll', 'findSessions', 'findActions'].map((name, index) => {
    const el = button('tab', t(name), () => {
      if (mode !== index) {
        mode = index
        search()
      }
      input.focus()
    })
    el.append(text('span', '', t(name)))
    tabs.append(el)
    return el
  })
  const up = 'M10 4 16 10 14.8686 11.1314 10.8 7.0627V16H9.2V7.0627L5.1314 11.1314 4 10Z'
  const enter = 'M4 11.2 8.8 6.4 9.9314 7.5314 7.0627 10.4H14.4V4H16V12H7.0627L9.9314 14.8686 8.8 16Z'
  function key(label, d, flip) {
    const k = text('kbd')
    k.setAttribute('aria-label', t(label))
    const icon = svg('key', d, '0 0 20 20')
    if (flip) icon.firstChild.setAttribute('transform', 'rotate(180 10 10)')
    k.append(icon)
    return k
  }
  const keys = text('div', 'keys')
  keys.append(
    key('findPrevious', up),
    key('findNext', up, true),
    text('span', '', t('findSelect')),
    text('i'),
    key('findEnter', enter),
    text('span', '', t('findOpen')),
  )
  const read = button('read', t('findPreview'), () => readMode(true))
  read.append(svg('file'), t('findPreview'))
  footer.append(tabs, keys, read)
  dialog.append(header, spread, footer)

  let mode = 0,
    selected = null,
    query = '',
    rows = [],
    catalog = [],
    composition = false
  let cursor,
    stream,
    remote,
    limit,
    frame = 0,
    narrow = false,
    reading = false
  const pageSize = sessions.searchResultLimit || 20
  const current = () => rows.find(x => x.key === selected)
  function close() {
    if (stop.signal.aborted) return
    stop.abort()
    stream?.dispose()
    if (frame) window.cancelAnimationFrame(frame)
    for (const off of disposers.splice(0)) off()
    if (dialog.open) dialog.close()
    dialog.remove()
    onClose()
    if (opener?.isConnected && document.activeElement === document.body) opener.focus({ preventScroll: true })
  }
  function commands() {
    const shortcuts = c.shortcuts.catalog.getSnapshot()
    const add = hooks.directoryFlow.getSnapshot() && !hooks.workspaceShortcuts.getSnapshot().directoryBusy
    return ['session.new', ...(add ? ['workspace.add'] : [])].flatMap(id => {
      const shortcut = shortcuts.find(r => r.id === id)
      if (!shortcut?.label) return []
      const op = id === 'session.new' ? 'new' : 'add'
      const terms = [
        shortcut.label,
        ...(shortcut.aliases || []),
        ...(op === 'new' ? ['新建会话', '新对话'] : ['打开文件夹']),
      ]
      if (query && !terms.some(s => finderFold(s).includes(finderFold(query)))) return []
      return [
        {
          key: id,
          op,
          title: shortcut.label,
          workspace: shortcut.keys.join(' '),
          excerpt: t(op === 'new' ? 'findNew' : 'findAdd'),
        },
      ]
    })
  }
  function activate() {
    if (composition || stop.signal.aborted) return
    const row = current()
    if (!row) return
    if (row.op) {
      if (!commands().some(a => a.key === row.key)) return rebuild()
      close()
      if (row.op === 'new') c.uiWorkspace.startSession()
      else owner.requestAddWorkspace()
      return
    }
    // Re-check live visibility and archive state at the point of navigation.
    const live = sessions.list.getSnapshot(),
      space = workspaces.list.getSnapshot(),
      item = live.byId[row.id]
    if (
      !item ||
      item.blank ||
      !live.ids.includes(row.id) ||
      item.origin === 'subagent' ||
      item.origin === 'side' ||
      space.archivedSessionIds.includes(row.id) ||
      (view.getSnapshot().archivedFilter ?? 'default') !== 'default'
    )
      return rebuild()
    close()
    c.uiWorkspace.openSession(row.id)
  }
  // Only create text nodes for workspace names, titles and snippets (including tool output).
  function marked(el, value, spans) {
    const ranges = []
    for (const span of spans || []) {
      if (
        Number.isInteger(span.start) &&
        Number.isInteger(span.end) &&
        span.start >= 0 &&
        span.end <= value.length &&
        span.end > span.start
      )
        ranges.push(span)
    }
    if (!ranges.length && query) {
      const lower = value.toLowerCase()
      for (const word of new Set(query.toLowerCase().split(/\s+/))) {
        for (let i = 0; (i = lower.indexOf(word, i)) >= 0; i += word.length)
          ranges.push({ start: i, end: i + word.length })
      }
    }
    let pos = 0
    for (const { start, end } of ranges.sort((a, b) => a.start - b.start)) {
      if (start < pos) continue
      el.append(value.slice(pos, start), text('mark', '', value.slice(start, end)))
      pos = end
    }
    el.append(value.slice(pos))
  }
  function readMode(on) {
    reading = on && narrow && !!current() && !current().op
    dialog.classList.toggle('rf-reading', reading)
    if (reading) {
      summary.scrollTop = 0
      summary.focus({ preventScroll: true })
    } else {
      input.focus({ preventScroll: true })
      reveal()
    }
  }
  function reveal() {
    if (!cursor || reading || !dialog.open) return
    const box = list.getBoundingClientRect(),
      r = cursor.getBoundingClientRect()
    if (r.top < box.top) list.scrollTop -= Math.ceil(box.top - r.top) + 3
    else if (r.bottom > box.bottom) list.scrollTop += Math.ceil(r.bottom - box.bottom) + 3
  }
  function select(index, scroll) {
    const row = rows[index]
    cursor?.setAttribute('aria-selected', 'false')
    cursor = row?.node
    selected = row?.key ?? null
    read.hidden = !row || !!row.op
    preview.hidden = !row
    if (!row) {
      input.removeAttribute('aria-activedescendant')
      summary.replaceChildren()
      if (reading) readMode(false)
      return
    }
    cursor.setAttribute('aria-selected', 'true')
    input.setAttribute('aria-activedescendant', cursor.id)
    if (scroll) reveal()
    const heading = text('h3'),
      workspace = text('div', 'project')
    marked(heading, row.title)
    workspace.append(svg(row.op || 'folder'))
    marked(workspace, row.workspace)
    const serial = text('div', 'serial', row.op ? 'ACTION' : 'FILE NUMBER: ' + fileNo(row.id))
    summary.replaceChildren(serial, heading, workspace)
    if (row.excerpt) {
      const content = text('p')
      marked(content, row.excerpt, row.spans)
      summary.append(content)
    } else if (Number.isFinite(row.updated)) {
      summary.append(text('p', 'date', t('findUpdated') + ' · ' + new Date(row.updated).toLocaleString()))
    }
    const label = row.op ? row.title : t('findOpenSession')
    go.setAttribute('aria-label', label)
    go.replaceChildren(label, svg('open'))
    summary.scrollTop = 0
  }

  function render(keep = true) {
    if (stop.signal.aborted) return
    const last = keep ? selected : null
    const position = keep ? list.scrollTop : 0
    const previewPosition = keep ? summary.scrollTop : 0
    const cursorBox = keep && cursor && !reading && cursor.getBoundingClientRect()
    const listBox = cursorBox && list.getBoundingClientRect()
    const wasVisible = cursorBox && cursorBox.top >= listBox.top && cursorBox.bottom <= listBox.bottom
    const focusMore = more === document.activeElement
    const matched = mode === 2 ? [] : finderResults(catalog, query, remote.hits)
    const count = mode === 0 && !query ? 5 : limit
    const found = matched.slice(0, count)
    const ops = mode === 1 ? [] : commands()
    const fragment = document.createDocumentFragment()
    rows = []
    function group(label, en, entries) {
      if (!entries.length) return
      const head = text('div', 'group')
      head.setAttribute('role', 'presentation')
      head.append(
        text('strong', '', label),
        text('b', '', en),
        text('i'),
        text('span', '', String(entries.length).padStart(2, '0')),
      )
      fragment.append(head)
      entries.forEach((item, i) => {
        const index = rows.length
        const node = text('div', 'row')
        node.id = 'rl-find-option-' + index
        node.setAttribute('role', 'option')
        node.setAttribute('aria-selected', 'false')
        const lead = text('span', 'lead')
        lead.append(item.op ? svg(item.op) : text('span', 'seq', String(i + 1).padStart(2, '0')))
        const col = text('div', 'col'),
          title = text('strong')
        marked(title, item.title)
        col.append(title)
        if (item.excerpt && !item.op) {
          const line = text('small')
          marked(line, item.excerpt, item.spans)
          col.append(line)
        }
        const right = text('span', 'ws')
        right.classList.toggle('rf-hot', !!item.op)
        const code = item.op ? '' : fileNo(item.id)
        marked(right, query && code && finderFold(code).includes(finderFold(query)) ? code : item.workspace)
        node.append(lead, col, right)
        if (!item.op) {
          const inspect = button('inspect', t('findPreview') + ' · ' + item.title, e => {
            e.stopPropagation()
            select(index, false)
            readMode(true)
          })
          inspect.tabIndex = -1
          inspect.append(svg('more'))
          node.append(inspect)
        }
        rows.push({ ...item, node, key: item.op ? item.key : 'id:' + item.id })
        node.onpointermove = e => {
          if (
            e.pointerType === 'mouse' &&
            (e.movementX || e.movementY) &&
            !e.buttons &&
            !composition &&
            cursor !== node
          )
            select(index, false)
        }
        node.onmousedown = e => e.preventDefault()
        node.onclick = () => {
          select(index, false)
          activate()
        }
        fragment.append(node)
      })
    }
    if (!query) group(t('findQuick'), 'ACTIONS', ops)
    group(t(query ? 'findSessions' : 'findRecent'), query ? 'SESSIONS' : 'RECENT', found)
    if (query) group(t('findQuick'), 'ACTIONS', ops)
    items.replaceChildren(fragment)
    const messages = { loading: 'findBusy', error: 'findMeta', unavailable: 'findMeta', indexing: 'findIndexing' }
    const message = messages[remote.state]
    status.textContent = message ? t(message) : ''
    status.hidden = !message
    retry.hidden = remote.state !== 'error'
    more.hidden = (!query && mode !== 1) || (matched.length <= limit && !remote.more)
    empty.hidden = !!rows.length || remote.state === 'loading' || remote.state === 'indexing'
    list.scrollTop = position
    const existing = rows.findIndex(item => item.key === last)
    const preferred = existing >= 0 ? existing : rows.findIndex(item => !item.op)
    if (reading && existing === -1) readMode(false)
    select(Math.max(0, preferred), !!wasVisible && existing >= 0)
    if (existing >= 0) summary.scrollTop = previewPosition
    if (focusMore && more.hidden) input.focus({ preventScroll: true })
  }

  function loadMore() {
    if (more.hidden || stop.signal.aborted) return
    limit += pageSize
    if (remote.more) stream?.next()
    else render()
  }
  function search() {
    if (composition || stop.signal.aborted) return
    stream?.dispose()
    stream = null
    if (reading) readMode(false)
    limit = pageSize
    query = finderQuery(input.value)
    clear.hidden = !input.value
    header.classList.toggle('rf-long', query.length > (dialog.clientWidth < 545 ? 5 : 17))
    modes.forEach((node, i) => node.setAttribute('aria-pressed', String(i === mode)))
    const useHistory = mode !== 2 && !!query
    remote = { hits: new Map(), state: useHistory ? 'loading' : 'ready' }
    render(false)
    if (!useHistory) return
    const retryMax = Math.max(1000, hooks.searchRetryMaxMs?.getSnapshot() || 30000)
    stream = finderStream({
      sessions,
      query,
      retryMax,
      retryMs: Math.min(retryMax, Math.max(500, hooks.searchRetryMs?.getSnapshot() || 2000)),
      render(data) {
        remote = data
        render()
      },
    })
  }
  function reset(all) {
    input.value = ''
    if (all) mode = 0
    search()
    input.focus()
  }
  function rebuild() {
    if (stop.signal.aborted) return
    if (
      (view.getSnapshot().archivedFilter ?? 'default') !== 'default' ||
      !c.slots.entries('sidebar.workspaces').includes(entry)
    )
      return close()
    const live = sessions.list.getSnapshot(),
      spaces = workspaces.list.getSnapshot()
    catalog = finderCatalog(live, spaces, t('findUntitled'), t('findDefault'), t('findGroup'))
    if (remote) render()
  }
  function schedule() {
    if (!frame && !stop.signal.aborted)
      frame = window.requestAnimationFrame(() => {
        frame = 0
        try {
          rebuild()
        } catch {
          close()
        }
      })
  }
  function resize() {
    narrow = window.innerWidth < 900
    dialog.classList.toggle('rf-compact', narrow)
    if (reading && !narrow) readMode(false)
    reveal()
  }

  let outside = false
  function backdrop(e) {
    const rect = dialog.getBoundingClientRect()
    return e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom
  }
  listen(dialog, 'pointerdown', e => {
    outside = backdrop(e)
  })
  listen(dialog, 'click', e => {
    if (e.target === dialog && outside && backdrop(e)) close()
  })
  listen(dialog, 'close', close)
  listen(dialog, 'cancel', e => {
    e.preventDefault()
    if (!composition) reading ? readMode(false) : close()
  })
  listen(input, 'compositionstart', () => {
    composition = true
  })
  listen(input, 'compositionend', () => {
    composition = false
    search()
  })
  listen(input, 'input', e => {
    if (!e.isComposing) search()
  })
  listen(dialog, 'keydown', e => {
    e.stopPropagation()
    if (composition || e.isComposing || e.keyCode === 229) return
    if (e.key === 'Escape') {
      e.preventDefault()
      reading ? readMode(false) : close()
    } else if (reading && e.altKey && e.key === 'ArrowLeft') {
      e.preventDefault()
      readMode(false)
    } else if (e.target === input && narrow && e.altKey && e.key === 'ArrowRight') {
      e.preventDefault()
      readMode(true)
    } else if (e.target === input && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault()
      if (!rows.length) return
      const index = rows.findIndex(row => row.key === selected)
      const next = index + (e.key === 'ArrowDown' ? 1 : -1)
      if (next === rows.length && !more.hidden) {
        loadMore()
        if (next >= rows.length) return
      }
      select((next + rows.length) % rows.length, true)
    } else if (e.target === input && e.key === 'Enter') {
      e.preventDefault()
      if (!e.repeat) activate()
    }
  })
  listen(list, 'scroll', () => {
    if (
      !more.hidden &&
      document.activeElement !== more &&
      list.scrollTop > 0 &&
      Math.ceil(list.scrollTop + list.clientHeight) >= list.scrollHeight
    )
      loadMore()
  })
  listen(window, 'resize', resize)
  try {
    rebuild()
    for (const source of [
      sessions.list,
      workspaces.list,
      view,
      c.shortcuts.catalog,
      hooks.directoryFlow,
      hooks.workspaceShortcuts,
    ]) {
      disposers.push(source.subscribe(schedule))
    }
    disposers.push(c.slots.subscribe('sidebar.workspaces', schedule))
    document.body.append(dialog)
    dialog.showModal()
    resize()
    search()
    input.focus({ preventScroll: true })
    return { close, focus: () => input.focus({ preventScroll: true }) }
  } catch (err) {
    close()
    throw err
  }
}

/* The optional Cordis child is independent of theme loading. Older clients,
   unknown workspace providers and archive modes keep their own search. */
feature('finder', ({ ctx, t }) => {
  let disposed = false,
    panel = null
  const off = store.subscribe(() => {
    if (!store.get().finder) panel?.close()
  })
  const fiber = ctx.inject(['slots', 'sessions', 'workspaces', 'uiWorkspace', 'shortcuts'], c => {
    if (disposed || typeof c.sessions?.searchStream !== 'function' || !window.HTMLDialogElement?.prototype.showModal)
      return
    const events = new window.AbortController()
    let blocked = false,
      focusFrame = 0
    function start(opener) {
      if (disposed || blocked || !isActive() || !store.get().finder || booting()) return false
      if (panel) {
        panel.focus()
        return true
      }
      try {
        if (
          document.querySelector(
            'dialog[open],[role="dialog"][aria-modal="true"]:not([data-shortcut-modal="sidebar"]),[data-menu-popup]',
          )
        )
          return false
        const entry = c.slots
          .entries('sidebar.workspaces')
          .find(x => x.module === '@deepseek-ai/dsh-client-ui-workspace')
        // DSH 0.4 exposes the browser's shared, live viewing store here.
        // Only read its snapshot. Never change the user's archive settings.
        const view = entry?.store?.create?.()
        const owner = entry?.inject?.()
        if (
          !view?.getSnapshot ||
          !owner?.hooks?.workspaceShortcuts ||
          !owner.hooks.directoryFlow ||
          typeof owner.requestAddWorkspace !== 'function' ||
          !c.uiWorkspace.openSession ||
          (view.getSnapshot().archivedFilter ?? 'default') !== 'default'
        )
          return false
        panel = mountFinder({
          c,
          t,
          view,
          owner,
          entry,
          opener,
          onClose: () => {
            panel = null
          },
        })
        return true
      } catch {
        blocked = true
        console.warn('[rhine-os] floating search unavailable; keeping the native search')
        return false
      }
    }
    function click(e) {
      if (e.defaultPrevented || e.button !== 0 || !store.get().finder) return
      const trigger = e.target.closest?.(sel('workspace.searchButton'))
      if (!trigger || trigger.disabled || trigger.getAttribute('aria-expanded') === 'true') return
      if (start(trigger)) {
        e.stopPropagation()
        e.preventDefault()
      }
    }
    // Desktop shortcuts may arrive through the native menu without a DOM
    // keydown. Honor the host decision to focus a newly opened empty search.
    function nativeFocus(e) {
      const input = e.target
      if (panel || !store.get().finder || !input.matches?.(sel('workspace.searchInput')) || input.value) return
      // Focus can precede the React commit that mounts the clear button.
      if (focusFrame) window.cancelAnimationFrame(focusFrame)
      focusFrame = window.requestAnimationFrame(() => {
        focusFrame = 0
        if (panel || events.signal.aborted || document.activeElement !== input || input.value) return
        const parent = input.closest(sel('workspace.searchExpanded'))
        const clear = parent && $1('workspace.clearButton', parent)
        if (clear && start($1('workspace.searchButton', parent))) clear.click()
      })
    }
    document.addEventListener('click', click, { capture: true, signal: events.signal })
    document.addEventListener('focusin', nativeFocus, { capture: true, signal: events.signal })
    // Observe the already-arbitrated gesture. No global key registration,
    // fixed Ctrl+K mapping or changes to other plugins' shortcut handlers.
    const offInput = c.shortcuts.observeFixedInput?.(input => {
      if (!store.get().finder || input.type !== 'keydown' || input.gesture.defaultPrevented || !isActive()) return
      const row = c.shortcuts.catalog.getSnapshot().find(r => r.id === 'session.search')
      if (finderGesture(input, row) && start(document.activeElement)) input.consume()
    })
    return () => {
      events.abort()
      if (focusFrame) window.cancelAnimationFrame(focusFrame)
      offInput?.()
      panel?.close()
    }
  })
  return () => {
    disposed = true
    off()
    panel?.close()
    void fiber.dispose()
  }
})
