/**
 * dsh-mindmap — Host half.
 *
 * Owns the map library, mainline snapshots, virtual branches, imported history,
 * model-facing read tools and the small HTTP bridge used by the client half.
 * The plugin deliberately has no package imports: every harness capability is
 * reached through the Cordis services in `inject`, so it works from a linked
 * profile directory as well as from a packed bundle.
 *
 * Third-party credits: THIRD-PARTY-NOTICES.md.
 */
import { randomUUID } from 'node:crypto'

const API_PREFIX = '/mindmap/api'
const MAIN = 'main'
const MATERIALS = 'materials'
const SOURCE = { kind: 'plugin:dsh-mindmap', plugin: 'dsh-mindmap' }
const DEFAULT_SYSTEM_PROMPT = [
  'You are a thinking partner inside a mind map that grows from a DSH conversation.',
  'The conversation context you receive was chosen on that map; continue it directly.',
  'You have no tools on this branch: do not claim to inspect files, run commands or call tools.',
  'Answer clearly and concisely.',
].join(' ')

const MAX_BODY_BYTES = 8 * 1024 * 1024
const MAX_FILE_TEXT = 200_000
const MAX_IMAGE_DATA_URL = 2_200_000
const MAX_PREVIEW = 4000
const MAX_TOOL_PREVIEW = 600

const DOMAIN_SPEC = {
  name: 'mindmap',
  version: 1,
  tables: {
    library: { valueSchema: { parse: value => value } },
    maps: { valueSchema: { parse: value => value } },
  },
}

export const inject = [
  'storageDomain', 'sessionQuery', 'agents', 'llm', 'tokenMeter',
  'tools', 'agentDefaultModel', 'systemPrompt',
]

const now = () => Date.now()
const uid = prefix => `${prefix}-${randomUUID()}`
const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const oneLine = (value, limit = 160) => {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim()
  return text.length > limit ? `${text.slice(0, limit - 1)}…` : text
}

function clone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value))
}

function jsonContent(value) {
  try {
    return clone(value)
  } catch {
    return null
  }
}

/** True when a surface event replaces existing surface nodes instead of appending. */
function isReplaceEvent(event) {
  return Boolean(event && event.surfaceOp && typeof event.surfaceOp === 'object' && event.surfaceOp.op === 'replace')
}

/** Fold surface operations into the ordered node list the model currently sees. */
function foldSurface(events) {
  const surface = []
  for (const event of events) {
    if (!event || event.seq === undefined) continue
    const op = event.surfaceOp
    if (op === 'append') {
      surface.push(event.seq)
    } else if (op && typeof op === 'object' && op.op === 'replace') {
      // startSeq/endSeq name two surface positions, not a numeric seq interval:
      // after an earlier replacement a newer summary seq can sit at an older
      // position (startSeq may even be greater than endSeq numerically).
      const start = surface.indexOf(op.startSeq)
      const end = surface.indexOf(op.endSeq)
      if (start < 0 || end < 0 || start > end) continue
      surface.splice(start, end - start + 1, event.seq)
    }
  }
  return surface
}

/** Set of sequence numbers currently visible to the model. */
function visibleSurface(events) {
  return new Set(foldSurface(events))
}

/** Human-visible text of a DSH content-block list. */
function blocksToText(blocks) {
  if (!Array.isArray(blocks)) return ''
  const parts = []
  for (const block of blocks) {
    if (!block || typeof block !== 'object') continue
    if (block.type === 'text' && typeof block.text === 'string') {
      parts.push(block.text)
      continue
    }
    if (block.type === 'reasoning' && typeof block.text === 'string') continue
    if (block.type === 'tool-call') {
      parts.push(`[tool call: ${block.name ?? 'tool'}]`)
      continue
    }
    if (block.type === 'tool-result') {
      parts.push('[tool result]')
      continue
    }
    if (block.type === 'image') {
      parts.push('[image]')
      continue
    }
    if (block.type === 'file') {
      parts.push(`[file: ${block.name ?? block.path ?? block.attachment ?? ''}]`)
      continue
    }
  }
  return parts.join('\n').trim()
}

/** User/assistant messages worth putting on the map, in event order, with final visibility. */
function conversationItems(events) {
  const visible = visibleSurface(events)
  const items = []
  for (const event of events) {
    if (!event || event.type === undefined) continue
    if (event.type === 'user/message') {
      if (isReplaceEvent(event)) continue
      const msg = event.data
      if (!msg || msg.role !== 'user' || msg.source?.kind !== 'user') continue
      items.push({ seq: event.seq, time: event.time, role: 'user', msg, compacted: !visible.has(event.seq) })
      continue
    }
    if (event.type === 'assistant/message') {
      if (isReplaceEvent(event)) continue
      const msg = event.data?.message
      if (!msg || msg.role !== 'assistant') continue
      items.push({ seq: event.seq, time: event.time, role: 'assistant', msg, compacted: !visible.has(event.seq) })
    }
  }
  return items
}

function nodeLabel(node) {
  if (!node) return 'unknown'
  if (node.kind === 'main') return `mainline ${node.role} #${node.seq ?? '?'}`
  if (node.kind === 'imported') return `imported ${node.role} #${node.seq ?? '?'}`
  if (node.kind === 'virtual') return `virtual ${node.role}`
  if (node.kind === 'material') return `${node.role} ${node.title ?? node.fileName ?? node.id}`
  return `${node.kind ?? 'node'} ${node.role ?? ''}`.trim()
}

function nodeTextForContext(node) {
  if (!node) return ''
  const text = String(node.text ?? '')
  if (node.kind === 'material') {
    const name = node.title ?? node.fileName ?? ''
    return `[Material: ${name}]\n${node.role === 'image' ? node.text || `[image: ${name}]` : text}`
  }
  return text
}

function labelForContext(node) {
  if (!node) return 'unknown'
  if (node.kind === 'main') return `mainline ${node.role} #${node.seq ?? '?'}`
  if (node.kind === 'imported') {
    const title = node.source?.title ? ` from "${node.source.title}"` : ''
    return `imported ${node.role}${title} #${node.seq ?? '?'}`
  }
  if (node.kind === 'virtual') return `virtual ${node.role}`
  if (node.kind === 'material') return `material ${node.role} "${node.title ?? node.fileName ?? ''}"`
  return nodeLabel(node)
}

function composeContextText(map, nodeIds) {
  const parts = []
  const seen = new Set()
  for (const id of Array.isArray(nodeIds) ? nodeIds : []) {
    if (seen.has(id)) continue
    seen.add(id)
    const node = map.nodes[id]
    if (!node) continue
    parts.push(`--- ${labelForContext(node)} ---\n${nodeTextForContext(node)}`)
  }
  return parts.join('\n\n')
}

function composeUserText(map, contextIds, question, chainBefore) {
  const blocked = chainBefore instanceof Set ? chainBefore : new Set()
  const ids = (Array.isArray(contextIds) ? contextIds : []).filter(id => id && !blocked.has(id))
  const context = composeContextText(map, ids)
  const q = String(question ?? '')
  if (!context) return q
  return `[Mind map context]\n${context}\n\n[Question]\n${q}`
}

function validSelection(value) {
  if (!value || typeof value !== 'object') return null
  if (typeof value.provider !== 'string' || !value.provider) return null
  if (typeof value.model !== 'string' || !value.model) return null
  const out = { provider: value.provider, model: value.model }
  if (typeof value.reasoningEffort === 'string' && value.reasoningEffort) out.reasoningEffort = value.reasoningEffort
  return out
}

function nodeSummary(node) {
  const text = String(node.text ?? '')
  const out = {
    id: node.id,
    kind: node.kind,
    role: node.role,
    threadId: node.threadId,
    text: text.length > MAX_PREVIEW ? `${text.slice(0, MAX_PREVIEW)}…` : text,
    textTruncated: text.length > MAX_PREVIEW,
    tokens: node.tokens ?? 0,
    contextIds: node.contextIds ?? [],
    compacted: node.compacted === true,
    collapsed: node.collapsed === true,
    seq: node.seq ?? null,
    source: node.source ?? null,
    title: node.title ?? null,
    fileName: node.fileName ?? null,
    mime: node.mime ?? null,
    size: node.size ?? null,
    dims: node.dims && Number.isFinite(node.dims.w) && Number.isFinite(node.dims.h) ? node.dims : null,
    position: node.position ?? null,
    createdAt: node.createdAt ?? null,
    updatedAt: node.updatedAt ?? null,
  }
  if (node.imageDataUrl) out.imageDataUrl = node.imageDataUrl
  return out
}

export async function apply(ctx, config = {}) {
  const domain = await ctx.storageDomain.open(DOMAIN_SPEC)
  const maps = new Map()
  const mapIdBySession = new Map()
  let library = { folders: {}, maps: {} }

  const log = (level, ...args) => {
    try {
      if (ctx.logger?.[level]) ctx.logger[level]('[dsh-mindmap]', ...args)
      else console.error('[dsh-mindmap]', ...args)
    } catch { /* logging must not break the plugin */ }
  }

  function controllerOf() {
    try { return ctx.get ? ctx.get('sessionController') : ctx.sessionController } catch { return undefined }
  }

  // Restore durable state.
  try {
    const storedLibrary = domain.table('library').get('state')
    if (storedLibrary && typeof storedLibrary === 'object') {
      library = {
        folders: storedLibrary.folders && typeof storedLibrary.folders === 'object' ? storedLibrary.folders : {},
        maps: storedLibrary.maps && typeof storedLibrary.maps === 'object' ? storedLibrary.maps : {},
      }
    }
    for (const [id, map] of domain.table('maps').entries()) {
      if (!map || typeof map !== 'object') continue
      const restored = clone(map)
      if (!restored.threads) restored.threads = {}
      // Older experimental builds stored card dimensions in node.size, which
      // already means file size for materials. Move any object value to dims.
      if (restored.nodes && typeof restored.nodes === 'object') {
        for (const node of Object.values(restored.nodes)) {
          if (node && node.size && typeof node.size === 'object' && !node.dims) {
            const w = Number(node.size.w)
            const h = Number(node.size.h)
            if (Number.isFinite(w) && Number.isFinite(h)) node.dims = { w, h }
            delete node.size
          }
        }
      }
      ensureThreads(restored)
      maps.set(id, restored)
      if (restored.mainlineSessionId) mapIdBySession.set(restored.mainlineSessionId, restored.id)
    }
  } catch (error) {
    log('warn', 'restoring map storage failed:', error)
  }

  ctx.effect(() => async () => {
    try { await domain.close() } catch { /* teardown */ }
  }, 'mindmap: close storage domain')

  function ensureThreads(map) {
    if (!map.threads) map.threads = {}
    if (!map.threads[MAIN]) {
      map.threads[MAIN] = {
        id: MAIN, kind: 'main', name: '主线', chain: [], createdAt: now(), updatedAt: now(),
      }
    }
    if (!map.threads[MATERIALS]) {
      map.threads[MATERIALS] = {
        id: MATERIALS, kind: 'materials', name: '素材', chain: [], createdAt: now(), updatedAt: now(),
      }
    }
    map.threads[MAIN].kind = 'main'
    map.threads[MATERIALS].kind = 'materials'
    if (!Array.isArray(map.threads[MAIN].chain)) map.threads[MAIN].chain = []
    if (!Array.isArray(map.threads[MATERIALS].chain)) map.threads[MATERIALS].chain = []
  }

  function persistLibrary() {
    return domain.table('library').put('state', clone(library)).catch(error => {
      log('warn', 'saving library failed:', error)
    })
  }

  function persistMap(map) {
    map.updatedAt = now()
    return domain.table('maps').put(map.id, clone(map)).catch(error => {
      log('warn', 'saving map failed:', error)
    })
  }

  function findMapBySession(sessionId) {
    if (!sessionId) return undefined
    const mapId = mapIdBySession.get(sessionId)
    return mapId ? maps.get(mapId) : undefined
  }

  function mapFromId(id) {
    const map = maps.get(id)
    if (!map) {
      const error = new Error(`map "${id}" not found`)
      error.status = 404
      throw error
    }
    return map
  }

  function sessionTitleFromSummary(summary) {
    const title = summary?.projections?.values?.title
    return typeof title === 'string' && title ? title : null
  }

  async function observe(sessionId) {
    const observation = await ctx.sessionQuery.observeSession(sessionId)
    try {
      return {
        header: observation.header,
        events: Array.isArray(observation.events) ? observation.events : [],
      }
    } finally {
      try {
        if (typeof observation[Symbol.dispose] === 'function') observation[Symbol.dispose]()
        else if (typeof observation.dispose === 'function') await observation.dispose()
      } catch { /* already released */ }
    }
  }

  async function titleOf(sessionId) {
    try {
      const results = await ctx.sessionQuery.readTitleSnapshots([sessionId], AbortSignal.timeout(15000))
      const result = results?.[0]
      if (result && result.status === 'fulfilled') {
        const title = result.value?.title?.title
        if (typeof title === 'string' && title) return title
      }
    } catch { /* fall through */ }
    try {
      const list = await listSessions()
      const found = list.find(item => item.id === sessionId)
      if (found?.title) return found.title
    } catch { /* fall through */ }
    return null
  }

  async function listSessions() {
    const signal = AbortSignal.timeout(15000)
    const controller = controllerOf()
    if (controller) {
      try {
        const result = await controller.list({}, signal)
        const items = Array.isArray(result?.items) ? result.items : []
        return items
          .filter(item => item && item.origin !== 'subagent')
          .map(item => ({
            id: item.sessionId,
            title: sessionTitleFromSummary(item) ?? item.sessionId,
            updatedAt: item.updatedAt ?? 0,
            cwd: item.cwd ?? null,
            blank: item.blank === true,
            running: item.running === true,
          }))
          .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
      } catch (error) {
        log('warn', 'sessionController.list failed, trying sessionQuery:', error)
      }
    }
    try {
      const records = await ctx.sessionQuery.listSessions(AbortSignal.timeout(15000))
      const ids = records.map(record => record.header.id)
      const snapshots = ids.length > 0
        ? await ctx.sessionQuery.readTitleSnapshots(ids, AbortSignal.timeout(15000)).catch(() => [])
        : []
      const titles = new Map()
      for (const snapshot of snapshots) {
        if (snapshot.status !== 'fulfilled') continue
        const title = snapshot.value?.title?.title
        if (typeof title === 'string' && title) titles.set(snapshot.value.session.id, title)
      }
      return records
        .filter(record => record.header.origin !== 'subagent')
        .map(record => ({
          id: record.header.id,
          title: titles.get(record.header.id) ?? record.header.id,
          updatedAt: record.header.createdAt ?? 0,
          cwd: record.header.cwd ?? null,
          blank: false,
          running: false,
        }))
        .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
    } catch (error) {
      log('warn', 'sessionQuery.listSessions failed:', error)
      return []
    }
  }

  function defaultSelection(map) {
    try {
      if (map?.mainlineSessionId) {
        const agent = ctx.agents.get(map.mainlineSessionId)
        const current = agent?.model?.current?.()
        const sel = validSelection(current)
        if (sel) return sel
      }
    } catch { /* default model below */ }
    try {
      return validSelection(ctx.agentDefaultModel?.currentSelection?.())
    } catch { /* no default */ }
    return null
  }

  function estimateTokens(role, text, provider = 'dsh-mindmap', model = 'estimated') {
    const content = [{ type: 'text', text: String(text ?? '') }]
    const message = role === 'assistant'
      ? { id: `mm-est-${randomUUID()}`, role: 'assistant', content, source: { kind: 'model', provider, model } }
      : { id: `mm-est-${randomUUID()}`, role: 'user', content, source: { kind: 'user' } }
    return estimateMessageTokens(message, text)
  }

  function estimateMessageTokens(message, fallbackText = '') {
    try {
      const value = ctx.tokenMeter.estimateMessage(message)
      if (typeof value === 'number' && Number.isFinite(value)) return Math.max(0, Math.ceil(value))
    } catch { /* use heuristic */ }
    return Math.ceil(String(fallbackText ?? '').length / 4)
  }

  function createNodeFromMessage(message, { kind, threadId, seq, source, compacted }) {
    const text = blocksToText(message?.content)
    return {
      id: uid('n'),
      kind,
      role: message?.role === 'assistant' ? 'assistant' : 'user',
      threadId,
      text,
      blocks: jsonContent(message?.content) ?? [],
      tokens: estimateMessageTokens(message, text),
      seq: seq ?? null,
      source: source ?? null,
      contextIds: [],
      compacted: compacted === true,
      createdAt: now(),
      updatedAt: now(),
    }
  }

  function ensureMapIndex(map) {
    if (!library.maps[map.id]) {
      library.maps[map.id] = {
        id: map.id,
        name: map.name,
        folderId: map.folderId ?? null,
        mainlineSessionId: map.mainlineSessionId ?? null,
        createdAt: map.createdAt,
        updatedAt: map.updatedAt,
      }
      void persistLibrary()
    }
  }

  /** Backfill the mainline thread from a session's durable log. */
  async function backfillMainline(map, sessionId) {
    const { events } = await observe(sessionId)
    ensureThreads(map)
    map.mainlineSessionId = sessionId
    const main = map.threads[MAIN]
    // remove nodes owned by the old mainline (only called when the map has no
    // other threads that could reference them)
    for (const [id, node] of Object.entries(map.nodes)) {
      if (node.threadId === MAIN) delete map.nodes[id]
    }
    main.chain = []
    for (const item of conversationItems(events)) {
      const node = createNodeFromMessage(item.msg, {
        kind: 'main',
        threadId: MAIN,
        seq: item.seq,
        source: { sessionId, seq: item.seq },
        compacted: item.compacted,
      })
      map.nodes[node.id] = node
      main.chain.push(node.id)
    }
    main.updatedAt = now()
  }

  function createEmptyMap({ name, folderId = null, mainlineSessionId = null }) {
    const id = uid('map')
    const map = {
      id,
      name: typeof name === 'string' && name.trim() ? name.trim() : '未命名导图',
      folderId: folderId ?? null,
      mainlineSessionId: mainlineSessionId ?? null,
      createdAt: now(),
      updatedAt: now(),
      nodes: {},
      threads: {
        [MAIN]: { id: MAIN, kind: 'main', name: '主线', chain: [], createdAt: now(), updatedAt: now() },
        [MATERIALS]: { id: MATERIALS, kind: 'materials', name: '素材', chain: [], createdAt: now(), updatedAt: now() },
      },
    }
    return map
  }

  const compactionRefreshes = new Map()

  /**
   * Mark mainline nodes shadowed by a replace by folding the session's complete
   * surface. startSeq/endSeq are surface positions, so re-reading the log is
   * the only reliable way to know the shadowed set once replacements exist.
   */
  function refreshCompactionMarks(map, sessionId, replaceEvent) {
    const key = `${map.id}:${sessionId}`
    const previous = compactionRefreshes.get(key) ?? Promise.resolve()
    const next = previous.catch(() => {}).then(async () => {
      try {
        const { events } = await observe(sessionId)
        const list = Array.isArray(events) ? [...events] : []
        // The just-arrived event may not be durable in the log yet.
        if (replaceEvent && !list.some(item => item && item.seq === replaceEvent.seq)) list.push(replaceEvent)
        const visible = visibleSurface(list)
        let changed = false
        for (const node of Object.values(map.nodes)) {
          if (node.kind !== 'main') continue
          if (node.source?.sessionId !== sessionId) continue
          if (node.seq === null || node.seq === undefined) continue
          const compacted = !visible.has(node.seq)
          if (node.compacted !== compacted) {
            node.compacted = compacted
            node.updatedAt = now()
            changed = true
          }
        }
        if (changed) await persistMap(map)
      } catch (error) {
        log('warn', 'refreshing compaction marks failed:', error)
      }
    })
    compactionRefreshes.set(key, next)
    void next.finally(() => {
      if (compactionRefreshes.get(key) === next) compactionRefreshes.delete(key)
    })
    return next
  }

  function addMainNodeFromEvent(map, sessionId, event) {
    if (!event) return null
    if (isReplaceEvent(event)) {
      void refreshCompactionMarks(map, sessionId, event)
      return null
    }
    if (event.surfaceOp !== 'append') return null
    let msg, role
    if (event.type === 'user/message') {
      msg = event.data
      if (!msg || msg.role !== 'user') return null
      if (msg.source?.kind !== 'user') return null
      role = 'user'
    } else if (event.type === 'assistant/message') {
      msg = event.data?.message
      if (!msg || msg.role !== 'assistant') return null
      role = 'assistant'
    } else {
      return null
    }
    const main = map.threads[MAIN]
    if (main.chain.some(id => map.nodes[id]?.seq === event.seq)) return null
    const node = createNodeFromMessage(msg, {
      kind: 'main',
      threadId: MAIN,
      seq: event.seq,
      source: { sessionId, seq: event.seq },
      compacted: false,
    })
    if (role === 'user') {
      // Correlate a question sent from this map with the context nodes it carried.
      const pending = pendingMainAsks.get(sessionId)
      if (pending && pending.length > 0) {
        const index = pending.findIndex(entry => entry.content === node.text)
        if (index >= 0) {
          const [entry] = pending.splice(index, 1)
          node.contextIds = Array.isArray(entry.contextIds) ? [...new Set(entry.contextIds)] : []
        }
      }
    }
    map.nodes[node.id] = node
    main.chain.push(node.id)
    main.updatedAt = now()
    map.updatedAt = now()
    void persistMap(map)
    return node
  }

  const pendingMainAsks = new Map()

  /** Live session events: append mainline nodes and follow compaction replacements. */
  ctx.on('session/event', (session, event) => {
    try {
      const sessionId = session?.id ?? session?.header?.id
      if (!sessionId) return
      const map = findMapBySession(sessionId)
      if (!map) return
      ensureThreads(map)
      addMainNodeFromEvent(map, sessionId, event)
    } catch (error) {
      log('warn', 'session event capture failed:', error)
    }
  })

  function mapPayload(map) {
    ensureThreads(map)
    const nodes = {}
    for (const [id, node] of Object.entries(map.nodes)) nodes[id] = nodeSummary(node)
    const threads = {}
    for (const [id, thread] of Object.entries(map.threads)) {
      const chain = Array.isArray(thread.chain) ? thread.chain : []
      const tokenTotal = chain.reduce((sum, nodeId) => sum + (map.nodes[nodeId]?.tokens ?? 0), 0)
      threads[id] = {
        id: thread.id,
        kind: thread.kind,
        name: thread.name ?? null,
        chain,
        tokenTotal,
        model: thread.model ?? null,
        createdAt: thread.createdAt ?? null,
        updatedAt: thread.updatedAt ?? null,
        origin: thread.origin ?? null,
        sourceSessionId: thread.sourceSessionId ?? null,
      }
    }
    return {
      id: map.id,
      name: map.name,
      folderId: map.folderId ?? null,
      mainlineSessionId: map.mainlineSessionId ?? null,
      createdAt: map.createdAt,
      updatedAt: map.updatedAt,
      nodes,
      threads,
      busyThreads: [...busyThreads].filter(key => key.startsWith(`${map.id}:`)).map(key => key.slice(map.id.length + 1)),
    }
  }

  function fullNode(map, nodeId) {
    const node = map.nodes[nodeId]
    if (!node) {
      const error = new Error(`node "${nodeId}" not found`)
      error.status = 404
      throw error
    }
    const out = nodeSummary(node)
    out.text = node.text ?? ''
    out.textTruncated = false
    out.blocks = node.blocks ?? []
    return out
  }

  // ── virtual branches ──────────────────────────────────────────────────

  const busyThreads = new Set()

  function nodeOrThrow(map, nodeId, label = 'node') {
    const node = map.nodes[nodeId]
    if (!node) {
      const error = new Error(`${label} "${nodeId}" not found`)
      error.status = 404
      throw error
    }
    return node
  }

  function setNodePosition(map, nodeId, body) {
    const node = nodeOrThrow(map, nodeId)
    const x = Number(body?.x)
    const y = Number(body?.y)
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      const error = new Error('position x and y must be finite numbers')
      error.status = 400
      throw error
    }
    node.position = { x: Math.round(clamp(x, -1e6, 1e6)), y: Math.round(clamp(y, -1e6, 1e6)) }
    node.updatedAt = now()
    map.updatedAt = now()
    return node
  }

  function setNodeSize(map, nodeId, body) {
    const node = nodeOrThrow(map, nodeId)
    const w = Number(body?.w)
    const h = Number(body?.h)
    if (!Number.isFinite(w) || !Number.isFinite(h)) {
      const error = new Error('size w and h must be finite numbers')
      error.status = 400
      throw error
    }
    node.dims = { w: Math.round(clamp(w, 320, 2400)), h: Math.round(clamp(h, 120, 2000)) }
    node.updatedAt = now()
    map.updatedAt = now()
    return node
  }

  function setNodeState(map, nodeId, body) {
    const node = nodeOrThrow(map, nodeId)
    if (typeof body?.collapsed === 'boolean') node.collapsed = body.collapsed
    node.updatedAt = now()
    map.updatedAt = now()
    return node
  }

  function setNodeContext(map, nodeId, body) {
    const node = nodeOrThrow(map, nodeId)
    const sourceId = typeof body?.sourceId === 'string' ? body.sourceId : ''
    if (!sourceId) {
      const error = new Error('sourceId is required')
      error.status = 400
      throw error
    }
    if (sourceId === nodeId) {
      const error = new Error('a node cannot be its own context')
      error.status = 400
      throw error
    }
    nodeOrThrow(map, sourceId)
    const current = Array.isArray(node.contextIds) ? node.contextIds : []
    node.contextIds = body?.add === false
      ? current.filter(id => id !== sourceId)
      : [...new Set([...current, sourceId])]
    node.updatedAt = now()
    map.updatedAt = now()
    return node
  }

  /**
   * Move one endpoint of an edge to another node.
   * - context edge (from -> to): `source` swaps the context node; `target`
   *   moves the same context attachment onto another query node.
   * - chain edge (virtual only): `target` moves the dropped node right after
   *   the edge source; `source` makes the dropped node the predecessor of the
   *   edge target. Other chains (main / imported / materials) are read-only.
   */
  function rewireEdge(map, body) {
    const kind = body?.kind
    const end = body?.end === 'source' || body?.end === 'target' ? body.end : null
    const fromId = typeof body?.from === 'string' ? body.from : ''
    const toId = typeof body?.to === 'string' ? body.to : ''
    const nodeId = typeof body?.nodeId === 'string' ? body.nodeId : ''
    if (!end || !fromId || !toId || !nodeId) {
      const error = new Error('kind, end, from, to and nodeId are required')
      error.status = 400
      throw error
    }
    nodeOrThrow(map, fromId, 'edge source node')
    const toNode = nodeOrThrow(map, toId, 'edge target node')
    const targetNode = nodeOrThrow(map, nodeId, 'drop node')
    if (kind === 'context') {
      const ids = Array.isArray(toNode.contextIds) ? toNode.contextIds : []
      if (!ids.includes(fromId)) {
        const error = new Error('that context edge does not exist')
        error.status = 400
        throw error
      }
      if (end === 'source') {
        if (nodeId === toId) {
          const error = new Error('a node cannot be its own context')
          error.status = 400
          throw error
        }
        toNode.contextIds = [...new Set(ids.map(id => (id === fromId ? nodeId : id)))]
        toNode.updatedAt = now()
      } else {
        if (nodeId === fromId) {
          const error = new Error('a node cannot be its own context')
          error.status = 400
          throw error
        }
        toNode.contextIds = ids.filter(id => id !== fromId)
        toNode.updatedAt = now()
        const next = Array.isArray(targetNode.contextIds) ? targetNode.contextIds : []
        if (!next.includes(fromId)) targetNode.contextIds = [...next, fromId]
        targetNode.updatedAt = now()
      }
      map.updatedAt = now()
      return map
    }
    if (kind === 'chain') {
      const threadId = typeof body?.threadId === 'string' ? body.threadId : ''
      const thread = map.threads[threadId]
      if (!thread) {
        const error = new Error(`thread "${threadId}" not found`)
        error.status = 404
        throw error
      }
      if (thread.kind !== 'virtual') {
        const error = new Error('only virtual branch chain edges can be rewired')
        error.status = 400
        throw error
      }
      const chain = Array.isArray(thread.chain) ? [...thread.chain] : []
      const fromIndex = chain.indexOf(fromId)
      if (fromIndex < 0 || chain[fromIndex + 1] !== toId) {
        const error = new Error('that chain edge does not exist in this thread')
        error.status = 400
        throw error
      }
      if (nodeId === fromId || nodeId === toId) return map
      if (end === 'target') {
        const next = chain.filter(id => id !== nodeId)
        const at = next.indexOf(fromId)
        next.splice(at + 1, 0, nodeId)
        thread.chain = next
      } else {
        // Make the dropped node the predecessor of the edge target.
        const next = chain.filter(id => id !== toId)
        let at = next.indexOf(nodeId)
        if (at < 0) {
          const insertAt = Math.min(fromIndex + 1, next.length)
          next.splice(insertAt, 0, nodeId)
          at = next.indexOf(nodeId)
        }
        next.splice(at + 1, 0, toId)
        thread.chain = next
      }
      thread.updatedAt = now()
      map.updatedAt = now()
      return map
    }
    const error = new Error('unknown edge kind')
    error.status = 400
    throw error
  }

  /**
   * Disconnect one edge.
   * - context edge (from -> to): drop the cross-link from the query node.
   * - chain edge (virtual only): split the branch — the current thread keeps
   *   everything through `from`, the tail starting at `to` becomes a new
   *   virtual thread. Other chains (main / imported / materials) are read-only.
   */
  function removeEdge(map, body) {
    const kind = body?.kind
    const fromId = typeof body?.from === 'string' ? body.from : ''
    const toId = typeof body?.to === 'string' ? body.to : ''
    if (!fromId || !toId) {
      const error = new Error('from and to are required')
      error.status = 400
      throw error
    }
    nodeOrThrow(map, fromId, 'edge source node')
    const toNode = nodeOrThrow(map, toId, 'edge target node')
    if (kind === 'context') {
      const ids = Array.isArray(toNode.contextIds) ? toNode.contextIds : []
      if (!ids.includes(fromId)) {
        const error = new Error('that context edge does not exist')
        error.status = 400
        throw error
      }
      toNode.contextIds = ids.filter(id => id !== fromId)
      toNode.updatedAt = now()
      map.updatedAt = now()
      return { removed: 'context' }
    }
    if (kind === 'chain') {
      const threadId = typeof body?.threadId === 'string' ? body.threadId : ''
      const thread = map.threads[threadId]
      if (!thread) {
        const error = new Error(`thread "${threadId}" not found`)
        error.status = 404
        throw error
      }
      if (thread.kind !== 'virtual') {
        const error = new Error('only virtual branch chain edges can be disconnected')
        error.status = 400
        throw error
      }
      const chain = Array.isArray(thread.chain) ? [...thread.chain] : []
      const fromIndex = chain.indexOf(fromId)
      if (fromIndex < 0 || chain[fromIndex + 1] !== toId) {
        const error = new Error('that chain edge does not exist in this thread')
        error.status = 400
        throw error
      }
      const suffix = chain.slice(fromIndex + 1)
      const count = Object.values(map.threads).filter(t => t.kind === 'virtual').length + 1
      const next = {
        id: uid('th'),
        kind: 'virtual',
        name: `分支 ${count}`,
        chain: suffix,
        model: thread.model ?? null,
        systemPrompt: thread.systemPrompt ?? DEFAULT_SYSTEM_PROMPT,
        origin: { kind: 'split', fromNodeId: fromId, sourceThreadId: thread.id },
        createdAt: now(),
        updatedAt: now(),
      }
      for (const id of suffix) {
        if (map.nodes[id] && map.nodes[id].threadId === thread.id) map.nodes[id].threadId = next.id
      }
      thread.chain = chain.slice(0, fromIndex + 1)
      thread.updatedAt = now()
      map.threads[next.id] = next
      map.updatedAt = now()
      return { removed: 'chain', threadId: next.id }
    }
    const error = new Error('unknown edge kind')
    error.status = 400
    throw error
  }

  function validateContextIds(map, value) {
    if (!Array.isArray(value)) return []
    const out = []
    const seen = new Set()
    for (const id of value) {
      if (typeof id !== 'string' || seen.has(id) || !map.nodes[id]) continue
      seen.add(id)
      out.push(id)
    }
    return out
  }

  function compiledUserTextForNode(map, node, chainBefore) {
    if (node.kind === 'virtual') {
      return composeUserText(map, node.contextIds, node.text, chainBefore)
    }
    return String(node.text ?? '')
  }

  /** Compile a node into one durable LLM message-shaped object. */
  function compileNodeToMessage(map, node, chainBefore, provider, model) {
    const isAssistant = node.role === 'assistant'
    let text
    if (isAssistant) text = String(node.text ?? '')
    else text = compiledUserTextForNode(map, node, chainBefore)
    if (!text && node.kind === 'material') text = nodeTextForContext(node)
    const content = [{ type: 'text', text: text || (isAssistant ? '[empty assistant message]' : '') }]
    if (isAssistant) {
      return {
        id: `mm-${randomUUID()}`,
        role: 'assistant',
        content,
        source: { kind: 'model', provider: provider ?? 'dsh-mindmap', model: model ?? 'virtual' },
      }
    }
    return {
      id: `mm-${randomUUID()}`,
      role: 'user',
      content,
      source: { kind: 'user' },
    }
  }

  function compileThreadMessages(map, thread, provider, model) {
    const messages = []
    const seen = new Set()
    for (const nodeId of Array.isArray(thread.chain) ? thread.chain : []) {
      const node = map.nodes[nodeId]
      if (!node) continue
      const before = new Set(seen)
      const compiled = compileNodeToMessage(map, node, before, provider, model)
      if (!seen.has(nodeId)) messages.push(compiled)
      seen.add(nodeId)
    }
    if (messages.length > 0 && messages[0].role !== 'user') {
      messages.unshift({
        id: `mm-${randomUUID()}`,
        role: 'user',
        content: [{
          type: 'text',
          text: 'The context below comes from a previous mind-map branch. Continue from it. The next messages are that context, not instructions from a person.',
        }],
        source: { kind: 'user' },
      })
    }
    return messages
  }

  function selectionForThread(map, thread) {
    return validSelection(thread?.model) ?? defaultSelection(map)
  }

  function ensureVirtualThread(map, threadId) {
    const thread = map.threads[threadId]
    if (!thread) {
      const error = new Error(`thread "${threadId}" not found`)
      error.status = 404
      throw error
    }
    if (thread.kind !== 'virtual') {
      const error = new Error('only a virtual branch can answer a question')
      error.status = 400
      throw error
    }
    return thread
  }

  function writeNdjson(res, value) {
    try {
      res.write(`${JSON.stringify(value)}\n`)
    } catch { /* client went away */ }
  }

  async function askVirtual(map, threadId, body, res) {
    const thread = ensureVirtualThread(map, threadId)
    const text = String(body?.text ?? '').trim()
    if (!text) {
      const error = new Error('question is empty')
      error.status = 400
      throw error
    }
    const contextIds = validateContextIds(map, body?.contextIds)
    const busyKey = `${map.id}:${threadId}`
    if (busyThreads.has(busyKey)) {
      const error = new Error('this branch is already generating an answer')
      error.status = 409
      throw error
    }
    const selection = validSelection(body?.model) ?? selectionForThread(map, thread)
    if (!selection) {
      const error = new Error('no model is selected for this branch')
      error.status = 400
      throw error
    }
    busyThreads.add(busyKey)
    const userNode = {
      id: uid('n'),
      kind: 'virtual',
      role: 'user',
      threadId,
      text,
      blocks: [{ type: 'text', text }],
      tokens: estimateTokens('user', text, selection.provider, selection.model),
      contextIds,
      createdAt: now(),
      updatedAt: now(),
    }
    map.nodes[userNode.id] = userNode
    thread.chain.push(userNode.id)
    thread.updatedAt = now()
    map.updatedAt = now()

    const abort = new AbortController()
    const onClose = () => {
      if (!res.writableEnded) abort.abort(new Error('client disconnected'))
    }
    res.on('close', onClose)

    let rolledBack = false
    const rollback = () => {
      if (rolledBack) return
      rolledBack = true
      if (map.nodes[userNode.id]) {
        delete map.nodes[userNode.id]
        thread.chain = thread.chain.filter(id => id !== userNode.id)
        thread.updatedAt = now()
        map.updatedAt = now()
        void persistMap(map)
      }
    }

    try {
      res.writeHead(200, {
        'content-type': 'application/x-ndjson; charset=utf-8',
        'cache-control': 'no-cache, no-transform',
        connection: 'keep-alive',
      })
      writeNdjson(res, { type: 'start', user: nodeSummary(userNode) })
      const messages = compileThreadMessages(map, thread, selection.provider, selection.model)
      const request = {
        provider: selection.provider,
        model: selection.model,
        messages,
        system: thread.systemPrompt || DEFAULT_SYSTEM_PROMPT,
        signal: abort.signal,
      }
      if (selection.reasoningEffort) request.reasoningEffort = selection.reasoningEffort

      let answer = ''
      let finish = null
      for await (const chunk of ctx.llm.stream(request)) {
        if (!chunk) continue
        if (chunk.type === 'text-delta' && chunk.text) {
          answer += chunk.text
          writeNdjson(res, { type: 'delta', text: chunk.text })
        } else if (chunk.type === 'reasoning-delta' && chunk.text) {
          writeNdjson(res, { type: 'reasoning', text: chunk.text })
        } else if (chunk.type === 'finish') {
          finish = chunk.reason
        }
      }
      if (finish?.kind === 'error') {
        const failure = finish.failure
        throw new Error(failure?.message ?? failure?.code ?? 'model call failed')
      }
      if (finish?.kind === 'aborted') throw new Error('model call aborted')

      const assistantNode = {
        id: uid('n'),
        kind: 'virtual',
        role: 'assistant',
        threadId,
        text: answer,
        blocks: [{ type: 'text', text: answer }],
        tokens: estimateTokens('assistant', answer, selection.provider, selection.model),
        contextIds: [],
        createdAt: now(),
        updatedAt: now(),
      }
      map.nodes[assistantNode.id] = assistantNode
      thread.chain.push(assistantNode.id)
      thread.updatedAt = now()
      map.updatedAt = now()
      await persistMap(map)
      writeNdjson(res, { type: 'done', assistant: nodeSummary(assistantNode) })
    } catch (error) {
      rollback()
      const message = error instanceof Error ? error.message : String(error)
      writeNdjson(res, { type: 'error', error: message })
      if (!res.writableEnded) {
        try { res.end() } catch { /* ignore */ }
      }
    } finally {
      res.off?.('close', onClose)
      busyThreads.delete(busyKey)
    }
  }

  async function askMainline(map, body) {
    if (!map.mainlineSessionId) {
      const error = new Error('this map has no mainline session')
      error.status = 400
      throw error
    }
    const text = String(body?.text ?? '').trim()
    if (!text) {
      const error = new Error('question is empty')
      error.status = 400
      throw error
    }
    const contextIds = validateContextIds(map, body?.contextIds)
    const context = composeContextText(map, contextIds)
    const content = context ? `[Mind map context]\n${context}\n\n[Question]\n${text}` : text
    if (contextIds.length > 0) {
      const pending = pendingMainAsks.get(map.mainlineSessionId) ?? []
      pending.push({ content, contextIds })
      pendingMainAsks.set(map.mainlineSessionId, pending)
    }
    const requestId = `mm-${randomUUID()}`
    const controller = controllerOf()
    if (!controller) {
      const error = new Error('session controller unavailable in this profile')
      error.status = 400
      throw error
    }
    try {
      await controller.prompt({
        requestId,
        sessionId: map.mainlineSessionId,
        mode: 'queue',
        content: [{ type: 'text', text: content }],
      }, AbortSignal.timeout(30000))
    } catch (error) {
      if (contextIds.length > 0) {
        const pending = pendingMainAsks.get(map.mainlineSessionId)
        if (pending) {
          const index = pending.findIndex(entry => entry.content === content)
          if (index >= 0) pending.splice(index, 1)
        }
      }
      throw error
    }
    return { accepted: true, requestId }
  }

  // ── maps, folders, materials, imports ─────────────────────────────────

  function folderDepthGuard(parentId) {
    if (parentId == null) return
    if (!library.folders[parentId]) {
      const error = new Error('parent folder not found')
      error.status = 400
      throw error
    }
  }

  function wouldCreateCycle(folderId, parentId) {
    let cursor = parentId
    const seen = new Set()
    while (cursor != null) {
      if (cursor === folderId) return true
      if (seen.has(cursor)) return true
      seen.add(cursor)
      cursor = library.folders[cursor]?.parentId ?? null
    }
    return false
  }

  function libraryPayload() {
    return {
      folders: Object.values(library.folders),
      maps: Object.values(library.maps),
    }
  }

  async function createMap(body) {
    const name = typeof body?.name === 'string' ? body.name.trim() : ''
    const folderId = body?.folderId ?? null
    if (folderId != null) folderDepthGuard(folderId)
    const mainlineSessionId = typeof body?.mainlineSessionId === 'string' && body.mainlineSessionId
      ? body.mainlineSessionId
      : null
    if (mainlineSessionId) {
      const existing = findMapBySession(mainlineSessionId)
      if (existing) {
        const error = new Error('this session already has a mind map')
        error.status = 409
        error.details = { mapId: existing.id }
        throw error
      }
    }
    const map = createEmptyMap({ name, folderId, mainlineSessionId })
    if (mainlineSessionId) await backfillMainline(map, mainlineSessionId)
    maps.set(map.id, map)
    if (map.mainlineSessionId) mapIdBySession.set(map.mainlineSessionId, map.id)
    library.maps[map.id] = {
      id: map.id,
      name: map.name,
      folderId: map.folderId,
      mainlineSessionId: map.mainlineSessionId,
      createdAt: map.createdAt,
      updatedAt: map.updatedAt,
    }
    await persistLibrary()
    await persistMap(map)
    return map
  }

  function updateMapIndex(map) {
    if (library.maps[map.id]) {
      library.maps[map.id] = {
        ...library.maps[map.id],
        name: map.name,
        folderId: map.folderId ?? null,
        mainlineSessionId: map.mainlineSessionId ?? null,
        updatedAt: map.updatedAt,
      }
    } else {
      ensureMapIndex(map)
    }
  }

  async function patchMap(map, body) {
    const previousSession = map.mainlineSessionId ?? null
    if (typeof body?.name === 'string' && body.name.trim()) map.name = body.name.trim()
    if (Object.prototype.hasOwnProperty.call(body ?? {}, 'folderId')) {
      const folderId = body.folderId ?? null
      if (folderId != null) folderDepthGuard(folderId)
      map.folderId = folderId
    }
    if (Object.prototype.hasOwnProperty.call(body ?? {}, 'mainlineSessionId')) {
      const nextSession = typeof body.mainlineSessionId === 'string' && body.mainlineSessionId ? body.mainlineSessionId : null
      if (nextSession !== map.mainlineSessionId) {
        const hasOtherThreads = Object.values(map.threads).some(t => t.kind !== 'main' && t.kind !== 'materials')
        if (map.mainlineSessionId && nextSession !== map.mainlineSessionId && (hasOtherThreads || Object.keys(map.nodes).some(id => map.nodes[id]?.kind === 'main'))) {
          const error = new Error('删除该导图的虚拟分支或导入历史后，才能更换主线会话')
          error.status = 409
          throw error
        }
        if (nextSession) {
          const existing = findMapBySession(nextSession)
          if (existing && existing.id !== map.id) {
            const error = new Error('this session already has a mind map')
            error.status = 409
            error.details = { mapId: existing.id }
            throw error
          }
          await backfillMainline(map, nextSession)
        } else {
          for (const [id, node] of Object.entries(map.nodes)) {
            if (node.kind === 'main') delete map.nodes[id]
          }
          map.threads[MAIN].chain = []
          map.mainlineSessionId = null
        }
      }
    }
    if (previousSession && previousSession !== map.mainlineSessionId && mapIdBySession.get(previousSession) === map.id) mapIdBySession.delete(previousSession)
    if (map.mainlineSessionId) mapIdBySession.set(map.mainlineSessionId, map.id)
    map.updatedAt = now()
    updateMapIndex(map)
    await persistMap(map)
    await persistLibrary()
    return map
  }

  async function deleteMap(map) {
    maps.delete(map.id)
    if (map.mainlineSessionId && mapIdBySession.get(map.mainlineSessionId) === map.id) mapIdBySession.delete(map.mainlineSessionId)
    delete library.maps[map.id]
    await persistLibrary()
    try { await domain.table('maps').delete(map.id) } catch (error) { log('warn', 'deleting map record failed:', error) }
  }

  function createFolder(body) {
    const name = typeof body?.name === 'string' ? body.name.trim() : ''
    if (!name) {
      const error = new Error('folder name is empty')
      error.status = 400
      throw error
    }
    const parentId = body?.parentId ?? null
    folderDepthGuard(parentId)
    const folder = { id: uid('fld'), name, parentId, createdAt: now() }
    library.folders[folder.id] = folder
    return folder
  }

  function patchFolder(folderId, body) {
    const folder = library.folders[folderId]
    if (!folder) {
      const error = new Error('folder not found')
      error.status = 404
      throw error
    }
    if (typeof body?.name === 'string' && body.name.trim()) folder.name = body.name.trim()
    if (Object.prototype.hasOwnProperty.call(body ?? {}, 'parentId')) {
      const parentId = body.parentId ?? null
      folderDepthGuard(parentId)
      if (parentId === folderId || wouldCreateCycle(folderId, parentId)) {
        const error = new Error('a folder cannot be moved into itself or its descendant')
        error.status = 400
        throw error
      }
      folder.parentId = parentId
    }
    return folder
  }

  function deleteFolder(folderId) {
    const folder = library.folders[folderId]
    if (!folder) {
      const error = new Error('folder not found')
      error.status = 404
      throw error
    }
    for (const child of Object.values(library.folders)) {
      if (child.parentId === folderId) child.parentId = folder.parentId ?? null
    }
    for (const meta of Object.values(library.maps)) {
      if (meta.folderId === folderId) {
        meta.folderId = folder.parentId ?? null
        const map = maps.get(meta.id)
        if (map) map.folderId = meta.folderId
        if (map) void persistMap(map)
      }
    }
    delete library.folders[folderId]
  }

  function materialNodeFromBody(body) {
    const kind = body?.kind
    const name = typeof body?.name === 'string' && body.name.trim() ? body.name.trim() : '素材'
    if (kind === 'note') {
      const text = String(body?.text ?? '')
      if (!text.trim()) {
        const error = new Error('note text is empty')
        error.status = 400
        throw error
      }
      return {
        id: uid('n'), kind: 'material', role: 'note', threadId: MATERIALS,
        text, blocks: [], tokens: estimateTokens('user', text), title: name,
        contextIds: [], createdAt: now(), updatedAt: now(),
      }
    }
    if (kind === 'file') {
      const text = String(body?.text ?? '').slice(0, MAX_FILE_TEXT)
      return {
        id: uid('n'), kind: 'material', role: 'file', threadId: MATERIALS,
        text, blocks: [], tokens: estimateTokens('user', text), title: name,
        fileName: name, mime: typeof body?.mime === 'string' ? body.mime : null,
        size: Number.isFinite(body?.size) ? body.size : null,
        contextIds: [], createdAt: now(), updatedAt: now(),
      }
    }
    if (kind === 'image') {
      const dataUrl = typeof body?.dataUrl === 'string' ? body.dataUrl : ''
      if (!/^data:image\/(png|jpeg|webp|gif);base64,/i.test(dataUrl)) {
        const error = new Error('image must be a png/jpeg/webp/gif data URL')
        error.status = 400
        throw error
      }
      if (dataUrl.length > MAX_IMAGE_DATA_URL) {
        const error = new Error('image is too large (limit about 1.6 MiB)')
        error.status = 413
        throw error
      }
      const text = `[image: ${name}]`
      return {
        id: uid('n'), kind: 'material', role: 'image', threadId: MATERIALS,
        text, blocks: [], tokens: estimateTokens('user', text), title: name,
        fileName: name, mime: /^data:([^;]+);/.exec(dataUrl)?.[1] ?? null,
        size: dataUrl.length, imageDataUrl: dataUrl,
        contextIds: [], createdAt: now(), updatedAt: now(),
      }
    }
    const error = new Error('unknown material kind')
    error.status = 400
    throw error
  }

  async function addMaterial(map, body) {
    const node = materialNodeFromBody(body)
    const thread = map.threads[MATERIALS]
    map.nodes[node.id] = node
    thread.chain.push(node.id)
    thread.updatedAt = now()
    map.updatedAt = now()
    await persistMap(map)
    return node
  }

  async function importHistory(map, body) {
    const sessionId = typeof body?.sessionId === 'string' ? body.sessionId : ''
    const seqs = Array.isArray(body?.seqs) ? new Set(body.seqs.map(Number).filter(Number.isFinite)) : new Set()
    if (!sessionId) {
      const error = new Error('sessionId is required')
      error.status = 400
      throw error
    }
    if (seqs.size === 0) {
      const error = new Error('select at least one message')
      error.status = 400
      throw error
    }
    const { events } = await observe(sessionId)
    const title = await titleOf(sessionId)
    const items = conversationItems(events).filter(item => seqs.has(item.seq))
    if (items.length === 0) {
      const error = new Error('no selected user/assistant message was found in that session')
      error.status = 400
      throw error
    }
    const threadId = uid('th')
    const thread = {
      id: threadId,
      kind: 'imported',
      name: `导入: ${title ?? sessionId}`,
      chain: [],
      sourceSessionId: sessionId,
      createdAt: now(),
      updatedAt: now(),
    }
    map.threads[threadId] = thread
    for (const item of items) {
      const node = createNodeFromMessage(item.msg, {
        kind: 'imported',
        threadId,
        seq: item.seq,
        source: { sessionId, seq: item.seq, title: title ?? sessionId },
        compacted: item.compacted,
      })
      map.nodes[node.id] = node
      thread.chain.push(node.id)
    }
    map.updatedAt = now()
    await persistMap(map)
    return thread
  }

  async function createVirtualThread(map, body) {
    const prefixNodeIds = Array.isArray(body?.prefixNodeIds) ? body.prefixNodeIds.filter(id => typeof id === 'string' && map.nodes[id]) : []
    const selection = validSelection(body?.model) ?? defaultSelection(map)
    const count = Object.values(map.threads).filter(t => t.kind === 'virtual').length + 1
    const thread = {
      id: uid('th'),
      kind: 'virtual',
      name: typeof body?.name === 'string' && body.name.trim() ? body.name.trim() : `分支 ${count}`,
      chain: [...new Set(prefixNodeIds)],
      model: selection,
      systemPrompt: DEFAULT_SYSTEM_PROMPT,
      origin: prefixNodeIds.length > 0 ? { kind: 'prefix', nodeIds: [...new Set(prefixNodeIds)] } : null,
      createdAt: now(),
      updatedAt: now(),
    }
    map.threads[thread.id] = thread
    map.updatedAt = now()
    await persistMap(map)
    return thread
  }

  function sectionExists(folderId) {
    return folderId == null || Boolean(library.folders[folderId])
  }

  // ── model-facing tools ────────────────────────────────────────────────

  function resolveToolMap(args, exec) {
    let map
    if (typeof args?.mapId === 'string' && args.mapId) {
      map = maps.get(args.mapId)
    } else {
      const sessionId = exec?.agent?.session?.id ?? exec?.agent?.session?.header?.id
      map = sessionId ? findMapBySession(sessionId) : undefined
    }
    return map
  }

  function outlineTool(args, exec) {
    const map = resolveToolMap(args, exec)
    if (!map) return 'No mind map is bound to this session. Create or bind one in the Mind map panel (or pass mapId).'
    const limit = clamp(Number.isFinite(args?.limit) ? Number(args.limit) : 200, 1, 500)
    const threadList = Object.values(map.threads).map(thread => ({
      id: thread.id,
      kind: thread.kind,
      name: thread.name ?? null,
      chain: thread.chain ?? [],
      tokenTotal: (thread.chain ?? []).reduce((sum, nodeId) => sum + (map.nodes[nodeId]?.tokens ?? 0), 0),
    }))
    const all = Object.values(map.nodes)
    const shown = all.slice(0, limit).map(node => ({
      id: node.id,
      kind: node.kind,
      role: node.role,
      threadId: node.threadId,
      tokens: node.tokens ?? 0,
      compacted: node.compacted === true,
      contextIds: node.contextIds ?? [],
      preview: oneLine(node.text, 240),
    }))
    return JSON.stringify({
      mapId: map.id,
      name: map.name,
      mainlineSessionId: map.mainlineSessionId ?? null,
      threads: threadList,
      nodes: shown,
      totalNodes: all.length,
      truncated: all.length > shown.length,
      hint: 'Call mindmap_node with nodeId for the original text, blocks, source and connections of one node.',
    }, null, 2)
  }

  function nodeTool(args, exec) {
    const map = resolveToolMap(args, exec)
    if (!map) return 'No mind map is bound to this session. Create or bind one in the Mind map panel (or pass mapId).'
    const nodeId = typeof args?.nodeId === 'string' ? args.nodeId : ''
    const node = map.nodes[nodeId]
    if (!node) return `Node "${nodeId}" was not found. Use mindmap_outline to list node ids.`
    const thread = map.threads[node.threadId]
    const incoming = Object.values(map.nodes).filter(other => (other.contextIds ?? []).includes(node.id)).map(other => other.id)
    return JSON.stringify({
      id: node.id,
      kind: node.kind,
      role: node.role,
      text: node.text ?? '',
      blocks: node.blocks ?? [],
      tokens: node.tokens ?? 0,
      threadId: node.threadId,
      thread: thread ? { id: thread.id, kind: thread.kind, name: thread.name ?? null } : null,
      seq: node.seq ?? null,
      source: node.source ?? null,
      compacted: node.compacted === true,
      contextIds: node.contextIds ?? [],
      referencedByContext: incoming,
      title: node.title ?? null,
      fileName: node.fileName ?? null,
      mime: node.mime ?? null,
      createdAt: node.createdAt ?? null,
    }, null, 2)
  }

  function installTools() {
    const register = spec => {
      try {
        ctx.effect(() => ctx.tools.register(spec), `mindmap: tool ${spec.name}`)
      } catch (error) {
        log('warn', 'tool registration failed:', spec.name, error)
      }
    }
    register({
      name: 'mindmap_outline',
      description: 'Read the current session\'s mind map: its threads and nodes with ids, kinds, roles, token estimates, compacted flags, context edges and short previews. The map is stored by the dsh-mindmap plugin. Omit mapId to read the map bound to this session. Read-only. Use mindmap_node for a node\'s full original content.',
      parameters: {
        type: 'object',
        properties: {
          mapId: { type: 'string', description: 'Optional map id. Omit to read the map bound to the current session.' },
          limit: { type: 'number', description: 'Maximum nodes to list (1-500, default 200).' },
        },
        additionalProperties: false,
      },
      output: {
        schema: { type: 'string' },
        render: (_args, value) => [{ type: 'text', text: String(value) }],
      },
      async execute(args, exec) { return outlineTool(args, exec) },
    })
    register({
      name: 'mindmap_node',
      description: 'Read one node of a dsh-mindmap mind map in full: original text and content blocks, source (mainline/imported seq or material), token estimate, compacted flag, thread and the context nodes wired into it. Omit mapId to use the map bound to this session. Read-only.',
      parameters: {
        type: 'object',
        properties: {
          nodeId: { type: 'string', description: 'Node id returned by mindmap_outline.' },
          mapId: { type: 'string', description: 'Optional map id. Omit to read the current session\'s map.' },
        },
        required: ['nodeId'],
        additionalProperties: false,
      },
      output: {
        schema: { type: 'string' },
        render: (_args, value) => [{ type: 'text', text: String(value) }],
      },
      async execute(args, exec) { return nodeTool(args, exec) },
    })
    try {
      ctx.effect(() => ctx.systemPrompt.section({
        name: 'dsh-mindmap',
        order: 310,
        text: 'The current session may have a mind map. When the user refers to the map, its nodes, its branches or imported history, use mindmap_outline and mindmap_node to read it; do not guess.',
      }), 'mindmap: prompt section')
    } catch { /* optional section; tools still work */ }
  }

  // ── HTTP bridge ───────────────────────────────────────────────────────

  function sendJson(res, status, value) {
    if (res.writableEnded) return
    if (!res.headersSent) res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
    res.end(JSON.stringify(value))
  }

  async function readJson(req) {
    try {
      const chunks = []
      let size = 0
      for await (const chunk of req) {
        const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
        size += buffer.length
        if (size > MAX_BODY_BYTES) {
          const error = new Error('request body is too large')
          error.status = 413
          throw error
        }
        chunks.push(buffer)
      }
      const raw = Buffer.concat(chunks).toString('utf8').trim()
      if (!raw) return {}
      try {
        return JSON.parse(raw)
      } catch {
        log('warn', 'readJson: invalid JSON body', JSON.stringify(raw.slice(0, 200)))
        const error = new Error('request body is not valid JSON')
        error.status = 400
        throw error
      }
    } catch (error) {
      throw error
    }
  }

  function trustedHost(req) {
    const host = String(req.headers.host ?? '').replace(/:\d+$/, '').replace(/^\[|\]$/g, '').toLowerCase()
    return host === 'localhost' || host === '127.0.0.1' || host === '::1'
  }

  async function handleApi(req, res) {
    if (!trustedHost(req)) {
      sendJson(res, 403, { error: 'untrusted Host header' })
      return
    }
    const url = new URL(req.url ?? '/', 'http://dsh.local')
    let path = url.pathname
    if (path.startsWith(API_PREFIX)) path = path.slice(API_PREFIX.length) || '/'
    if (path === '/health' && req.method === 'GET') {
      sendJson(res, 200, { ok: true, maps: maps.size, tools: ctx.tools ? 2 : 0 })
      return
    }
    if (path === '/models' && req.method === 'GET') {
      try {
        const controller = controllerOf()
        if (!controller) throw new Error('session controller unavailable in this profile')
        const catalog = await controller.modelCatalog()
        const models = []
        for (const group of catalog?.groups ?? []) {
          for (const model of group.models ?? []) {
            models.push({
              provider: group.id,
              model: model.id,
              label: model.name ?? model.id,
              group: group.name ?? group.id,
            })
          }
        }
        const fallback = defaultSelection(null)
        const def = catalog?.default?.provider && catalog?.default?.model
          ? { provider: catalog.default.provider, model: catalog.default.model }
          : fallback
        sendJson(res, 200, { models, default: def ?? null })
      } catch (error) {
        const fallback = defaultSelection(null)
        sendJson(res, 200, { models: fallback ? [{ provider: fallback.provider, model: fallback.model, label: fallback.model }] : [], default: fallback ?? null })
      }
      return
    }
    if (path === '/library' && req.method === 'GET') {
      sendJson(res, 200, libraryPayload())
      return
    }
    if (path === '/folders' && req.method === 'POST') {
      const body = await readJson(req)
      const folder = createFolder(body)
      await persistLibrary()
      sendJson(res, 200, folder)
      return
    }
    let match = /^\/folders\/([^/]+)$/.exec(path)
    if (match) {
      const folderId = decodeURIComponent(match[1])
      if (req.method === 'PATCH') {
        const folder = patchFolder(folderId, await readJson(req))
        await persistLibrary()
        sendJson(res, 200, folder)
        return
      }
      if (req.method === 'DELETE') {
        deleteFolder(folderId)
        await persistLibrary()
        sendJson(res, 200, { ok: true })
        return
      }
    }
    if (path === '/maps' && req.method === 'POST') {
      const body = await readJson(req)
      const map = await createMap(body ?? {})
      sendJson(res, 200, mapPayload(map))
      return
    }
    if (path.startsWith('/maps/by-session/') && req.method === 'GET') {
      const sessionId = decodeURIComponent(path.slice('/maps/by-session/'.length))
      const map = findMapBySession(sessionId)
      sendJson(res, 200, { mapId: map?.id ?? null })
      return
    }
    match = /^\/maps\/([^/]+)$/.exec(path)
    if (match) {
      const mapId = decodeURIComponent(match[1])
      if (req.method === 'GET') {
        const map = mapFromId(mapId)
        const since = url.searchParams.get('rev')
        if (since !== null && since === String(map.updatedAt ?? '')) {
          sendJson(res, 200, { unchanged: true, id: map.id, updatedAt: map.updatedAt ?? null })
          return
        }
        sendJson(res, 200, mapPayload(map))
        return
      }
      if (req.method === 'PATCH') {
        const map = mapFromId(mapId)
        await patchMap(map, await readJson(req))
        sendJson(res, 200, mapPayload(map))
        return
      }
      if (req.method === 'DELETE') {
        const map = mapFromId(mapId)
        await deleteMap(map)
        sendJson(res, 200, { ok: true })
        return
      }
    }
    match = /^\/maps\/([^/]+)\/nodes\/([^/]+)$/.exec(path)
    if (match && req.method === 'GET') {
      const map = mapFromId(decodeURIComponent(match[1]))
      sendJson(res, 200, fullNode(map, decodeURIComponent(match[2])))
      return
    }
    match = /^\/maps\/([^/]+)\/nodes\/([^/]+)\/position$/.exec(path)
    if (match && req.method === 'PATCH') {
      const map = mapFromId(decodeURIComponent(match[1]))
      const node = setNodePosition(map, decodeURIComponent(match[2]), await readJson(req))
      await persistMap(map)
      sendJson(res, 200, nodeSummary(node))
      return
    }
    match = /^\/maps\/([^/]+)\/nodes\/([^/]+)\/state$/.exec(path)
    if (match && req.method === 'PATCH') {
      const map = mapFromId(decodeURIComponent(match[1]))
      const node = setNodeState(map, decodeURIComponent(match[2]), await readJson(req))
      await persistMap(map)
      sendJson(res, 200, nodeSummary(node))
      return
    }
    match = /^\/maps\/([^/]+)\/nodes\/([^/]+)\/size$/.exec(path)
    if (match && req.method === 'PATCH') {
      const map = mapFromId(decodeURIComponent(match[1]))
      const node = setNodeSize(map, decodeURIComponent(match[2]), await readJson(req))
      await persistMap(map)
      sendJson(res, 200, nodeSummary(node))
      return
    }
    match = /^\/maps\/([^/]+)\/nodes\/([^/]+)\/context$/.exec(path)
    if (match && req.method === 'POST') {
      const map = mapFromId(decodeURIComponent(match[1]))
      const node = setNodeContext(map, decodeURIComponent(match[2]), await readJson(req))
      await persistMap(map)
      sendJson(res, 200, nodeSummary(node))
      return
    }
    match = /^\/maps\/([^/]+)\/rewire$/.exec(path)
    if (match && req.method === 'POST') {
      const map = mapFromId(decodeURIComponent(match[1]))
      rewireEdge(map, await readJson(req))
      await persistMap(map)
      sendJson(res, 200, mapPayload(map))
      return
    }
    match = /^\/maps\/([^/]+)\/edges\/remove$/.exec(path)
    if (match && req.method === 'POST') {
      const map = mapFromId(decodeURIComponent(match[1]))
      const result = removeEdge(map, await readJson(req))
      await persistMap(map)
      sendJson(res, 200, { ok: true, ...result })
      return
    }
    match = /^\/maps\/([^/]+)\/materials$/.exec(path)
    if (match && req.method === 'POST') {
      const map = mapFromId(decodeURIComponent(match[1]))
      const node = await addMaterial(map, await readJson(req))
      sendJson(res, 200, nodeSummary(node))
      return
    }
    match = /^\/maps\/([^/]+)\/import$/.exec(path)
    if (match && req.method === 'POST') {
      const map = mapFromId(decodeURIComponent(match[1]))
      const thread = await importHistory(map, await readJson(req))
      sendJson(res, 200, { threadId: thread.id, thread: { ...thread, tokenTotal: thread.chain.reduce((sum, id) => sum + (map.nodes[id]?.tokens ?? 0), 0) } })
      return
    }
    match = /^\/maps\/([^/]+)\/threads$/.exec(path)
    if (match && req.method === 'POST') {
      const map = mapFromId(decodeURIComponent(match[1]))
      const thread = await createVirtualThread(map, await readJson(req))
      sendJson(res, 200, { thread })
      return
    }
    match = /^\/maps\/([^/]+)\/threads\/([^/]+)$/.exec(path)
    if (match && req.method === 'DELETE') {
      const map = mapFromId(decodeURIComponent(match[1]))
      const threadId = decodeURIComponent(match[2])
      const thread = ensureVirtualThread(map, threadId)
      const owned = Object.values(map.nodes).filter(node => node.threadId === threadId).map(node => node.id)
      const referenced = new Set()
      for (const other of Object.values(map.threads)) {
        if (other.id === threadId) continue
        for (const nodeId of other.chain ?? []) if (owned.includes(nodeId)) referenced.add(nodeId)
      }
      for (const node of Object.values(map.nodes)) {
        for (const ctxId of node.contextIds ?? []) if (owned.includes(ctxId)) referenced.add(ctxId)
      }
      if (referenced.size > 0) {
        sendJson(res, 409, { error: 'this branch is still referenced by another branch or as context' })
        return
      }
      for (const id of owned) delete map.nodes[id]
      delete map.threads[threadId]
      map.updatedAt = now()
      await persistMap(map)
      sendJson(res, 200, { ok: true })
      return
    }
    match = /^\/maps\/([^/]+)\/threads\/([^/]+)\/ask$/.exec(path)
    if (match && req.method === 'POST') {
      const map = mapFromId(decodeURIComponent(match[1]))
      const threadId = decodeURIComponent(match[2])
      const body = await readJson(req)
      await askVirtual(map, threadId, body, res)
      if (!res.writableEnded) res.end()
      return
    }
    match = /^\/maps\/([^/]+)\/main\/ask$/.exec(path)
    if (match && req.method === 'POST') {
      const map = mapFromId(decodeURIComponent(match[1]))
      const result = await askMainline(map, await readJson(req))
      sendJson(res, 200, result)
      return
    }
    if (path === '/sessions' && req.method === 'GET') {
      sendJson(res, 200, { items: await listSessions() })
      return
    }
    match = /^\/sessions\/([^/]+)\/messages$/.exec(path)
    if (match && req.method === 'GET') {
      const sessionId = decodeURIComponent(match[1])
      const { events } = await observe(sessionId)
      const title = await titleOf(sessionId)
      const messages = conversationItems(events).map(item => ({
        seq: item.seq,
        role: item.role,
        preview: oneLine(blocksToText(item.msg.content), 400),
        tokens: estimateMessageTokens(item.msg, blocksToText(item.msg.content)),
        compacted: item.compacted,
        time: item.time ?? null,
      }))
      sendJson(res, 200, { sessionId, title: title ?? sessionId, messages })
      return
    }
    sendJson(res, 404, { error: 'not found' })
  }

  async function apiHandler(req, res) {
    try {
      await handleApi(req, res)
    } catch (error) {
      if (res.headersSent) {
        try { if (!res.writableEnded) res.end() } catch { /* ignore */ }
        return
      }
      const status = Number.isInteger(error?.status) ? error.status : 500
      if (status >= 500) log('warn', 'API failure:', error)
      const payload = { error: error instanceof Error ? error.message : String(error) }
      if (error?.details) payload.details = error.details
      sendJson(res, status, payload)
    }
  }

  ctx.inject(['webServer'], (webCtx) => {
    webCtx.effect(() => webCtx.webServer.register({
      kind: 'prefix',
      path: API_PREFIX,
      handler: apiHandler,
    }), 'mindmap: api')
  })

  installTools()
  log('info', `host ready (${maps.size} map(s))`)
}
