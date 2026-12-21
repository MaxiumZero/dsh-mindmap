/**
 * dsh-mindmap — Web client half.
 *
 * Theme tokens, node/panel/minimap/control CSS, and several interaction
 * patterns are adapted from dsh-thoughtdag (ThoughtDAG), MIT License,
 * Copyright (c) 2026 Xia Chen. See THIRD-PARTY-NOTICES.md and README credits.
 */
window.__ModuleLoader__.load({
  id: 'dsh-mindmap',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useRef, useMemo, useCallback } = React
    let ReactDOM = null
    try { ReactDOM = require('react-dom') } catch { /* dropdowns fall back to inline rendering */ }

    const API = '/mindmap/api'
    const PANEL_ID = 'dsh-mindmap'
    const TAB_KIND = 'mindmap'
    const NS = 'dsh-mindmap'
    const NODE_W = 520
    const NODE_H = 160
    const NODE_MIN_W = 320
    const NODE_MIN_H = 120
    const NODE_MAX_W = 2400
    const NODE_MAX_H = 2000
    const COL = 600
    const ROW = 204

    const STRINGS = {
      zh: {
        panel: '思维导图', tab: '思维导图', tabDesc: '当前会话的思维导图',
        library: '导图库', newMap: '新导图', newFolder: '新建文件夹', newSubfolder: '新建子文件夹',
        rename: '重命名', remove: '删除', close: '关闭', save: '保存', cancel: '取消', create: '创建', confirm: '确定',
        untitledMap: '未命名导图', untitledFolder: '未命名文件夹', folderName: '文件夹名字', mapName: '导图名字',
        parentFolder: '父文件夹', rootFolder: '根目录', emptyLibrary: '还没有导图。新建一张开始。', emptyMap: '这张导图还是空的。',
        selectMainline: '选择主线会话', mainline: '主线', virtual: '虚拟分支', imported: '导入', material: '素材',
        noMainline: '未绑定主线', mainlineSession: '主线会话', bindMainline: '选择主线会话', mainlineBound: '主线已绑定',
        backToMainline: '回到主线', fitAll: '适应全图', zoomIn: '放大', zoomOut: '缩小', fullscreen: '全屏', exitFullscreen: '退出全屏',
        newBranch: '新虚拟分支', branchFromNode: '从这里开虚拟分支', branchFromHistory: '以这段导入历史为起点',
        addContext: '作为上下文', removeContext: '移出上下文', context: '上下文',
        askMainPlaceholder: '向主线提问…', askThreadPlaceholder: '继续这个分支…', askAfterNode: '在这个节点后提问…', send: '发送', sending: '生成中…',
        target: '目标', model: '模型', defaultModel: '默认模型', nodeInfo: '节点信息', details: '详细信息', nodeId: '节点 ID', pin: '固定到画布', unpin: '取消固定',
        userRole: '用户', assistantRole: '助手', noteRole: '笔记', fileRole: '文件', imageRole: '图片',
        compacted: '已压缩', mainlineNote: '主线节点来自真实会话日志，只读。',
        importHistory: '引入会话历史', selectSession: '选择会话', importSelected: '导入所选', selectVisible: '全选可见',
        clearSelection: '清空', showCompactedOriginals: '显示已压缩的原件', noSessions: '没有可用的会话。',
        noMessages: '这个会话没有可导入的用户/助手消息。', searchSessions: '搜索会话',
        createMapForSession: '为当前会话创建导图', openInPanel: '在导图面板中打开', mapForSessionName: '导图名字（可留空）',
        noMapBound: '这个会话还没有导图。', blankSession: '空白会话',
        noTarget: '先选择主线或新建一个虚拟分支。', noModels: '没有可用模型。', noThread: '还没有虚拟分支',
        noticeSentMain: '已发送到主线，等待回答…', importDone: '已导入会话历史', noticeContextAdded: '已加入上下文',
        noticeContextRemoved: '已移出上下文', createdBranch: '已创建虚拟分支', deleteMapConfirm: '删除这张导图？',
        deleteFolderConfirm: '删除这个文件夹？里面的导图和子文件夹会移到上一级。', deleteThreadConfirm: '删除这个分支？',
        emptyHint: '选择主线会话，或新建一个虚拟分支 / 引入一段会话历史。', contextTrayEmpty: '未添加上下文',
        otherNode: '其他', blocks: '内容块', source: '来源', tokenCount: '≈ {n} tok', contextCount: '上下文 {n}',
        loading: '加载中…', error: '出错了：', retry: '重试', selectFolder: '选择文件夹', noMaps: '暂无导图',
        openMap: '打开导图', closeDialog: '关闭', unbindMainline: '移除主线绑定', historyEmpty: '没有消息',
        agentNoMap: '这张导图还没有绑定主线。', hideCompacted: '隐藏已压缩', refresh: '刷新', branchCount: '{n} 个分支',
        noConversation: '没有可继续的会话。', newMapHint: '新建后会进入导图，之后可以在导图里选择主线会话。',
        askHint: 'Enter 换行，Ctrl+Enter 发送。', generating: '正在生成', generatingFor: '正在生成：{name}',
        sessionTitle: '会话', workspace: '工作区', noSelection: '未选择', noContext: '没有上下文',
        addMaterial: '添加素材', materialKind: '素材类型', materialNote: '笔记', materialTextFile: '文本文件', materialImage: '图片',
        materialTitle: '标题', materialText: '内容', chooseFile: '选择文件', materialAdded: '已添加素材',
        edgeRewired: '已重连',
        edgeDisconnect: '断开连线',
        edgeRemoveHint: '断开这条线',
        edgeRemovedContext: '已断开上下文连线',
        edgeRemovedChain: '已断开并拆分为新分支',
        edgeSplitConfirm: '断开这条线会把分支在这里拆开：后面的内容会变成一条新的虚拟分支。确认断开？',
        edgeContextAdded: '已连为上下文',
        edgeContextExists: '已经是上下文了',
        minimapHint: '缩略图：拖动或点击定位，滚轮缩放',
        collapseNode: '收起内容', expandNode: '展开内容', downstreamNode: '下游', unsentDraft: '未发送',
        locatorHint: '单击定位 · 双击打开', locatorRailTitle: '主线定位条', createdAt: '创建于', updatedAt: '最后修改',
        materialHint: '素材是只读节点，可作上下文或虚拟分支起点。图片只用于显示，上下文里是文字占位。',
        materialImageOnly: '图片只支持 png / jpeg / webp / gif。',
      },
      en: {
        panel: 'Mind map', tab: 'Mind map', tabDesc: 'The mind map for this session',
        library: 'Map library', newMap: 'New map', newFolder: 'New folder', newSubfolder: 'New subfolder',
        rename: 'Rename', remove: 'Remove', close: 'Close', save: 'Save', cancel: 'Cancel', create: 'Create', confirm: 'Confirm',
        untitledMap: 'Untitled map', untitledFolder: 'Untitled folder', folderName: 'Folder name', mapName: 'Map name',
        parentFolder: 'Parent folder', rootFolder: 'Root', emptyLibrary: 'No maps yet. Create one to start.', emptyMap: 'This map is empty.',
        selectMainline: 'Choose mainline session', mainline: 'Mainline', virtual: 'Virtual branch', imported: 'Imported', material: 'Material',
        noMainline: 'No mainline bound', mainlineSession: 'Mainline session', bindMainline: 'Choose mainline session', mainlineBound: 'Mainline bound',
        backToMainline: 'Back to mainline', fitAll: 'Fit all', zoomIn: 'Zoom in', zoomOut: 'Zoom out', fullscreen: 'Fullscreen', exitFullscreen: 'Exit fullscreen',
        newBranch: 'New virtual branch', branchFromNode: 'Branch from here', branchFromHistory: 'Start from this imported history',
        addContext: 'Use as context', removeContext: 'Remove from context', context: 'Context',
        askMainPlaceholder: 'Ask the mainline…', askThreadPlaceholder: 'Continue this branch…', askAfterNode: 'Ask after this node…', send: 'Send', sending: 'Generating…',
        target: 'Target', model: 'Model', defaultModel: 'Default model', nodeInfo: 'Node details', details: 'Details', nodeId: 'Node ID', pin: 'Pin to canvas', unpin: 'Unpin',
        userRole: 'User', assistantRole: 'Assistant', noteRole: 'Note', fileRole: 'File', imageRole: 'Image',
        compacted: 'Compacted', mainlineNote: 'Mainline nodes come from the real session log and are read-only.',
        importHistory: 'Import session history', selectSession: 'Choose a session', importSelected: 'Import selected', selectVisible: 'Select visible',
        clearSelection: 'Clear', showCompactedOriginals: 'Show compacted originals', noSessions: 'No sessions available.',
        noMessages: 'This session has no user/assistant messages to import.', searchSessions: 'Search sessions',
        createMapForSession: 'Create a map for this session', openInPanel: 'Open in the map panel', mapForSessionName: 'Map name (optional)',
        noMapBound: 'This session has no mind map yet.', blankSession: 'Blank session',
        noTarget: 'Choose the mainline or create a virtual branch first.', noModels: 'No models available.', noThread: 'No virtual branches yet',
        noticeSentMain: 'Sent to the mainline; waiting for the answer…', importDone: 'Session history imported', noticeContextAdded: 'Added to context',
        noticeContextRemoved: 'Removed from context', createdBranch: 'Virtual branch created', deleteMapConfirm: 'Delete this map?',
        deleteFolderConfirm: 'Delete this folder? Its maps and subfolders move up one level.', deleteThreadConfirm: 'Delete this branch?',
        emptyHint: 'Choose a mainline session, create a virtual branch, or import a session history.', contextTrayEmpty: 'No context added',
        otherNode: 'Other', blocks: 'Blocks', source: 'Source', tokenCount: '≈ {n} tok', contextCount: 'Context {n}',
        loading: 'Loading…', error: 'Error: ', retry: 'Retry', selectFolder: 'Choose folder', noMaps: 'No maps yet',
        openMap: 'Open map', closeDialog: 'Close', unbindMainline: 'Unbind mainline', historyEmpty: 'No messages',
        agentNoMap: 'This map has no mainline session yet.', hideCompacted: 'Hide compacted', refresh: 'Refresh', branchCount: '{n} branches',
        noConversation: 'No conversation to continue.', newMapHint: 'A new map opens here; choose a mainline session inside the map later.',
        askHint: 'Enter for a new line, Ctrl+Enter to send.', generating: 'Generating', generatingFor: 'Generating: {name}',
        sessionTitle: 'Session', workspace: 'Workspace', noSelection: 'Not selected', noContext: 'No context',
        addMaterial: 'Add material', materialKind: 'Material type', materialNote: 'Note', materialTextFile: 'Text file', materialImage: 'Image',
        materialTitle: 'Title', materialText: 'Content', chooseFile: 'Choose file', materialAdded: 'Material added',
        edgeRewired: 'Connection moved',
        edgeDisconnect: 'Disconnect',
        edgeRemoveHint: 'Disconnect this line',
        edgeRemovedContext: 'Context link removed',
        edgeRemovedChain: 'Disconnected and split into a new branch',
        edgeSplitConfirm: 'Disconnecting here splits the branch: everything after this point becomes a new virtual branch. Disconnect?',
        edgeContextAdded: 'Linked as context',
        edgeContextExists: 'Already linked as context',
        minimapHint: 'Minimap: drag or click to move, wheel to zoom',
        collapseNode: 'Collapse content', expandNode: 'Expand content', downstreamNode: 'Downstream', unsentDraft: 'Unsent',
        locatorHint: 'Click to locate · double-click to open', locatorRailTitle: 'Mainline locator', createdAt: 'Created', updatedAt: 'Last modified',
        materialHint: 'Materials are read-only nodes usable as context or a branch start. Images are display-only; their context is a text placeholder.',
        materialImageOnly: 'Images must be png / jpeg / webp / gif.',
      },
    }

    function clamp(value, min, max) { return Math.min(max, Math.max(min, value)) }
    function pad2(value) { return String(value).padStart(2, '0') }
    function formatStamp(value) {
      if (!value) return ''
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return ''
      return `${date.getFullYear()}/${pad2(date.getMonth() + 1)}/${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`
    }
    function formatMonthDay(value) {
      if (!value) return ''
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return ''
      return `${date.getMonth() + 1}/${date.getDate()}`
    }
    function clearSelection() {
      try {
        const selection = typeof window !== 'undefined' && window.getSelection ? window.getSelection() : null
        if (selection && typeof selection.removeAllRanges === 'function') selection.removeAllRanges()
      } catch { /* ignore */ }
    }
    function formatTokens(n) {
      const v = Number(n) || 0
      if (v >= 1000000) return `${(v / 1000000).toFixed(1).replace(/\.0$/, '')}m`
      if (v >= 1000) return `${(v / 1000).toFixed(1).replace(/\.0$/, '')}k`
      return String(v)
    }
    function shortId(id) { return typeof id === 'string' ? id.slice(0, 8) : '' }
    function kindKey(kind) { return kind === 'main' ? 'mainline' : kind === 'virtual' ? 'virtual' : kind === 'imported' ? 'imported' : 'material' }
    function roleKey(role) {
      if (role === 'assistant') return 'assistantRole'
      if (role === 'user') return 'userRole'
      if (role === 'note') return 'noteRole'
      if (role === 'file') return 'fileRole'
      if (role === 'image') return 'imageRole'
      return 'otherNode'
    }
    function errorText(error) { return error instanceof Error ? error.message : String(error) }
    function dateText(value) {
      if (!value) return ''
      try { return new Date(value).toLocaleString() } catch { return '' }
    }

    async function api(path, options = {}) {
      const headers = { ...(options.headers || {}) }
      if (options.body !== undefined && !headers['content-type']) headers['content-type'] = 'application/json'
      const response = await fetch(API + path, { credentials: 'same-origin', ...options, headers })
      const raw = await response.text()
      let data = null
      try { data = raw ? JSON.parse(raw) : null } catch { data = raw }
      if (!response.ok) {
        const error = new Error((data && typeof data === 'object' && data.error) || `HTTP ${response.status}`)
        error.status = response.status
        error.details = data && typeof data === 'object' ? data.details : undefined
        throw error
      }
      return data
    }

    async function postNdjson(path, body, onEvent, signal) {
      const response = await fetch(API + path, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body ?? {}),
        signal,
      })
      if (!response.ok) {
        let message = `HTTP ${response.status}`
        try { const data = await response.json(); if (data && data.error) message = data.error } catch { /* text */ }
        throw new Error(message)
      }
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      const handleLine = line => {
        const trimmed = line.trim()
        if (!trimmed) return
        try { onEvent(JSON.parse(trimmed)) } catch { /* malformed line */ }
      }
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        let index
        while ((index = buffer.indexOf('\n')) >= 0) {
          handleLine(buffer.slice(0, index))
          buffer = buffer.slice(index + 1)
        }
      }
      buffer += decoder.decode()
      if (buffer.trim()) handleLine(buffer)
    }

    function computeLayout(map, overrides = {}, sizeOf) {
      const positions = {}
      const edges = []
      const threads = Object.values(map?.threads ?? {})
      const sorted = kind => threads.filter(thread => thread.kind === kind).sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0))
      const heightOf = id => {
        const size = sizeOf ? sizeOf(id) : null
        const h = Number(size?.h)
        return Number.isFinite(h) ? h : NODE_H
      }
      const rowGap = ROW - NODE_H
      // main first, then imported / materials (possible prefixes), then virtual branches in creation order
      const ordered = [...sorted('main'), ...sorted('imported'), ...sorted('materials'), ...sorted('virtual')]
      // Top-to-bottom: each thread is a column, its nodes stack downward.
      let column = 0
      for (const thread of ordered) {
        const chain = Array.isArray(thread.chain) ? thread.chain : []
        const owned = chain.filter(id => map.nodes?.[id]?.threadId === thread.id)
        if (owned.length === 0) continue
        let y = 0
        if (thread.kind === 'virtual') {
          let maxBottom = -Infinity
          for (const id of chain) {
            const p = positions[id]
            if (p) maxBottom = Math.max(maxBottom, p.y + heightOf(id))
          }
          if (Number.isFinite(maxBottom)) y = maxBottom + rowGap
        }
        for (const id of owned) {
          positions[id] = { x: column * COL, y }
          y += heightOf(id) + rowGap
        }
        column += 1
      }
      let fallbackY = 0
      for (const node of Object.values(map?.nodes ?? {})) {
        if (positions[node.id]) continue
        positions[node.id] = { x: column * COL, y: fallbackY }
        fallbackY += heightOf(node.id) + rowGap
      }
      if (fallbackY > 0) column += 1
      // Hand-placed nodes override the automatic grid (a stored position or an
      // in-flight drag); edges and the minimap follow the final positions.
      for (const node of Object.values(map?.nodes ?? {})) {
        const local = overrides[node.id]
        const stored = node.position
        const manual = local ?? (stored && Number.isFinite(stored.x) && Number.isFinite(stored.y) ? stored : null)
        if (manual) positions[node.id] = { x: manual.x, y: manual.y }
      }
      for (const thread of threads) {
        if (thread.kind === 'materials') continue
        const chain = Array.isArray(thread.chain) ? thread.chain : []
        for (let i = 1; i < chain.length; i += 1) {
          const to = chain[i]
          if (map.nodes?.[to]?.threadId !== thread.id) continue
          const from = chain[i - 1]
          if (positions[from] && positions[to]) edges.push({ type: 'chain', threadId: thread.id, from, to, kind: thread.kind })
        }
      }
      for (const node of Object.values(map?.nodes ?? {})) {
        for (const from of node.contextIds ?? []) {
          if (positions[from] && positions[node.id]) edges.push({ type: 'context', threadId: null, from, to: node.id, kind: 'context' })
        }
      }
      return { positions, edges, lanes: column }
    }

    function edgeKey(edge) {
      return `${edge.type}:${edge.threadId ?? ''}:${edge.from}:${edge.to}`
    }

    function boundsOf(positions, ids, sizeOf) {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
      for (const id of ids) {
        const p = positions[id]
        if (!p) continue
        const size = sizeOf ? sizeOf(id) : null
        minX = Math.min(minX, p.x)
        minY = Math.min(minY, p.y)
        maxX = Math.max(maxX, p.x + (size?.w ?? NODE_W))
        maxY = Math.max(maxY, p.y + (size?.h ?? NODE_H))
      }
      return Number.isFinite(minX) ? { minX, minY, maxX, maxY } : null
    }

    function borderPointToward(cx, cy, w, h, px, py) {
      const dx = px - cx
      const dy = py - cy
      const halfW = w / 2
      const halfH = h / 2
      if (dx === 0 && dy === 0) return { x: cx, y: cy - halfH, side: 'top' }
      const tx = dx === 0 ? Infinity : halfW / Math.abs(dx)
      const ty = dy === 0 ? Infinity : halfH / Math.abs(dy)
      if (tx <= ty) {
        const side = dx >= 0 ? 'right' : 'left'
        return { x: cx + (dx >= 0 ? halfW : -halfW), y: cy + dy * tx, side }
      }
      const side = dy >= 0 ? 'bottom' : 'top'
      return { x: cx + dx * ty, y: cy + (dy >= 0 ? halfH : -halfH), side }
    }

    function unitVector(x, y) {
      const m = Math.hypot(x, y)
      if (m === 0) return { ux: 0, uy: -1 }
      return { ux: x / m, uy: y / m }
    }

    /**
     * Anchor every edge to its two nodes' borders. Each anchor lands on the side
     * facing the other node (nearest side); when several edges share a side they
     * spread along that side, ordered by the other node so lines do not cross.
     * A node fed from above keeps every connection point on its top edge, even
     * when it has no outgoing edges. Each anchor carries a unit outward direction
     * for the bezier control points.
     */
    function computeEdgeAnchors(positions, edges, sizeOf) {
      const anchors = new Map()
      const incident = new Map()
      for (const edge of edges) {
        if (!incident.has(edge.from)) incident.set(edge.from, [])
        if (!incident.has(edge.to)) incident.set(edge.to, [])
        incident.get(edge.from).push(edge)
        incident.get(edge.to).push(edge)
      }
      const SIDES = ['top', 'right', 'bottom', 'left']
      for (const [nodeId, list] of incident) {
        const p = positions[nodeId]
        if (!p) continue
        const size = sizeOf ? sizeOf(nodeId) : { w: NODE_W, h: NODE_H }
        const w = size?.w ?? NODE_W
        const h = size?.h ?? NODE_H
        const cx = p.x + w / 2
        const cy = p.y + h / 2
        const halfW = w / 2
        const halfH = h / 2
        const bySide = { top: [], right: [], bottom: [], left: [] }
        for (const edge of list) {
          const otherId = edge.from === nodeId ? edge.to : edge.from
          const op = positions[otherId]
          if (!op) continue
          const os = sizeOf ? sizeOf(otherId) : { w: NODE_W, h: NODE_H }
          const ox = op.x + (os?.w ?? NODE_W) / 2
          const oy = op.y + (os?.h ?? NODE_H) / 2
          const ideal = borderPointToward(cx, cy, w, h, ox, oy)
          bySide[ideal.side].push({ edge, ox, oy })
        }
        for (const side of SIDES) {
          const group = bySide[side]
          if (group.length === 0) continue
          const vertical = side === 'top' || side === 'bottom'
          group.sort((a, b) => (vertical ? a.ox - b.ox : a.oy - b.oy))
          const span = vertical ? w : h
          const start = vertical ? cx - halfW : cy - halfH
          group.forEach((item, i) => {
            const along = start + (i + 0.5) * span / group.length
            let pt
            if (side === 'top') pt = { x: along, y: cy - halfH }
            else if (side === 'bottom') pt = { x: along, y: cy + halfH }
            else if (side === 'left') pt = { x: cx - halfW, y: along }
            else pt = { x: cx + halfW, y: along }
            const u = unitVector(pt.x - cx, pt.y - cy)
            const entry = anchors.get(edgeKey(item.edge)) || {}
            if (item.edge.from === nodeId) entry.source = { x: pt.x, y: pt.y, ux: u.ux, uy: u.uy }
            else entry.target = { x: pt.x, y: pt.y, ux: u.ux, uy: u.uy }
            anchors.set(edgeKey(item.edge), entry)
          })
        }
      }
      return anchors
    }

    function edgePath(source, target) {
      // Soft bezier between two border anchors. Control points mainly follow the
      // chord between the anchors so a slightly offset top/bottom (or left/right)
      // pair is a near-straight diagonal; a small outward component keeps the
      // tangent perpendicular to each border without forcing a kink near the
      // endpoints. Adjacent sides (a corner turn) get a larger outward bow.
      const dx = target.x - source.x
      const dy = target.y - source.y
      const dist = Math.max(1, Math.hypot(dx, dy))
      const dot = source.ux * target.ux + source.uy * target.uy
      const chord = clamp(dist * 0.36, 12, 140)
      let outward
      if (dot < -0.5) {
        // Facing sides: almost straight; curvature only from the small offset.
        const perp = Math.abs(dx * target.uy - dy * target.ux)
        outward = clamp(perp * 0.12, 0, 18)
      } else {
        // Adjacent sides: honour the perpendicular exits with a corner bow.
        outward = clamp(dist * 0.22, 24, 90)
      }
      const c1x = source.x + (dx / dist) * chord + source.ux * outward
      const c1y = source.y + (dy / dist) * chord + source.uy * outward
      const c2x = target.x - (dx / dist) * chord + target.ux * outward
      const c2y = target.y - (dy / dist) * chord + target.uy * outward
      return `M ${source.x} ${source.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${target.x} ${target.y}`
    }

    function svgCharWidth(ch, fontSize) {
      if (ch === '\t') return fontSize * 2
      if (/\s/.test(ch)) return fontSize * 0.34
      return /[\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFF60\uFFE0-\uFFE6]/.test(ch)
        ? fontSize
        : fontSize * 0.58
    }

    function svgTextWidth(text, fontSize) {
      let width = 0
      for (const ch of String(text ?? '')) width += svgCharWidth(ch, fontSize)
      return width
    }

    /** Rough text wrap for SVG <text> (no DOM measuring); keeps whole lines only. */
    function wrapNodeText(text, maxWidth, fontSize, maxLines) {
      const chars = Array.from(String(text ?? '').replace(/\r\n?/g, '\n'))
      const lines = []
      let line = ''
      let width = 0
      let truncated = false
      let i = 0
      while (i < chars.length) {
        const ch = chars[i]
        if (ch === '\n') {
          if (lines.length + 1 >= maxLines) { truncated = i + 1 < chars.length; break }
          lines.push(line); line = ''; width = 0; i += 1; continue
        }
        const w = svgCharWidth(ch, fontSize)
        if (width + w > maxWidth && line.length > 0) {
          if (lines.length + 1 >= maxLines) { truncated = true; break }
          lines.push(line); line = ''; width = 0; continue
        }
        line += ch; width += w; i += 1
      }
      if (truncated) {
        const suffix = '…'
        while (line.length > 0 && width + svgCharWidth(suffix, fontSize) > maxWidth) {
          const charsInLine = Array.from(line)
          const removed = charsInLine.pop()
          line = charsInLine.join('')
          width -= svgCharWidth(removed, fontSize)
        }
        line += suffix
      }
      if (line.length > 0 || lines.length === 0) lines.push(line)
      return lines.slice(0, Math.max(1, maxLines))
    }

    function describeBlocks(blocks) {
      if (!Array.isArray(blocks)) return ''
      const counts = {}
      for (const block of blocks) {
        const type = block?.type ?? 'unknown'
        counts[type] = (counts[type] ?? 0) + 1
      }
      return Object.entries(counts).map(([type, count]) => `${type}×${count}`).join(', ')
    }

    function flattenFolders(folders) {
      const byId = new Map(folders.map(folder => [folder.id, folder]))
      const pathOf = folder => {
        const parts = []
        let cursor = folder
        const seen = new Set()
        while (cursor && !seen.has(cursor.id)) {
          seen.add(cursor.id)
          parts.unshift(cursor.name)
          cursor = cursor.parentId ? byId.get(cursor.parentId) : null
        }
        return parts.join(' / ')
      }
      return folders
        .map(folder => ({ id: folder.id, name: folder.name, parentId: folder.parentId, label: pathOf(folder) }))
        .sort((a, b) => a.label.localeCompare(b.label))
    }

    function MapGlyph({ size = 18 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
        style: { display: 'block', flex: 'none' },
      },
        h('circle', { cx: 5.5, cy: 6, r: 2 }),
        h('circle', { cx: 5.5, cy: 18, r: 2 }),
        h('circle', { cx: 12, cy: 12, r: 2.2 }),
        h('circle', { cx: 18.5, cy: 7, r: 2 }),
        h('circle', { cx: 18.5, cy: 17, r: 2 }),
        h('path', { d: 'M7.4 7.2 9.9 10.6 M7.4 16.8 9.9 13.5 M14 11.1 16.6 8 M14 12.9 16.6 16' }),
      )
    }

    const GLYPHS = {
      back: ['M12 19V5', 'M5 12l7-7 7 7'],
      fit: ['M4 9V4h5', 'M20 9V4h-5', 'M4 15v5h5', 'M20 15v5h-5'],
      minus: ['M5 12h14'],
      plus: ['M12 5v14', 'M5 12h14'],
      history: ['M3 12a9 9 0 1 0 3-6.7', 'M3 4v5h5'],
      branch: ['M6 3v6a3 3 0 0 0 3 3h6a3 3 0 0 1 3 3v6', 'M6 3v12'],
      open: ['M14 4h6v6', 'M20 4l-9 9', 'M10 5H5v14h14v-5'],
      fullscreen: ['M4 9V4h5', 'M20 9V4h-5', 'M4 15v5h5', 'M20 15v5h-5'],
      collapse: ['M9 4v5H4', 'M15 4v5h5', 'M9 20v-5H4', 'M15 20v-5h5'],
      close: ['M6 6l12 12', 'M18 6L6 18'],
      chevronDown: ['M6 9l6 6 6-6'],
      check: ['M20 6L9 17l-5-5'],
      send: ['M21 3L3 11l7 2 2 7 9-17z', 'M10 13L21 3'],
      model: ['M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z', 'M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z'],
      clock: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 7v5l3 2'],
      pin: ['M9 3h6', 'M10 3v7l-2 2v1h8v-1l-2-2V3', 'M12 13v8'],
      user: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4.5 21a7.5 7.5 0 0 1 15 0'],
      bot: ['M12 3v3', 'M5 8h14v10H5z', 'M3 12h2', 'M19 12h2', 'M9 12h.01', 'M15 12h.01', 'M9 16h6'],
      note: ['M6 3h9l3 3v15H6z', 'M15 3v4h3', 'M9 10h5', 'M9 14h5', 'M9 18h4'],
      file: ['M7 3h7l4 4v14H7z', 'M14 3v4h4', 'M10 12h5', 'M10 16h5'],
      image: ['M4 5h16v14H4z', 'M8 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z', 'M4 17l5-5 4 4 2-2 5 5'],
    }
    function Glyph({ name, size = 14 }) {
      const paths = GLYPHS[name] || []
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
        style: { display: 'block', flex: 'none' },
      }, paths.map((d, index) => h('path', { key: index, d })))
    }

    function PanelIcon({ size = 18 }) { return h(MapGlyph, { size }) }
    function GuideIcon() { return h(MapGlyph, { size: 16 }) }

    // ThoughtDAG model-picker style dropdown: a compact card trigger and a
    // portaled card menu grouped by provider, hover-wash rows and an accent check.
    function MenuSelect({ value, options, onChange, disabled, title, className, placeholder, icon, menuWidth = 300, ariaLabel }) {
      const [open, setOpen] = useState(false)
      const [menuStyle, setMenuStyle] = useState(null)
      const buttonRef = useRef(null)
      const menuRef = useRef(null)
      const selected = options.find(option => option.value === value)
      const label = selected ? selected.label : (placeholder || '')
      const grouped = useMemo(() => {
        const groups = []
        const map = new Map()
        for (const option of options) {
          const key = option.group || ''
          if (!map.has(key)) {
            const items = []
            map.set(key, items)
            groups.push({ key, items })
          }
          map.get(key).push(option)
        }
        return groups
      }, [options])
      useEffect(() => {
        if (!open) return undefined
        const onDown = event => {
          if (buttonRef.current && buttonRef.current.contains(event.target)) return
          if (menuRef.current && menuRef.current.contains(event.target)) return
          setOpen(false)
        }
        const onKey = event => {
          if (event.key === 'Escape') { event.stopPropagation(); setOpen(false) }
        }
        const close = () => setOpen(false)
        document.addEventListener('pointerdown', onDown, true)
        document.addEventListener('keydown', onKey, true)
        window.addEventListener('resize', close)
        window.addEventListener('scroll', close, true)
        return () => {
          document.removeEventListener('pointerdown', onDown, true)
          document.removeEventListener('keydown', onKey, true)
          window.removeEventListener('resize', close)
          window.removeEventListener('scroll', close, true)
        }
      }, [open])
      function toggleOpen(event) {
        if (disabled) return
        event.stopPropagation()
        if (open) { setOpen(false); return }
        const rect = event.currentTarget.getBoundingClientRect()
        const width = Math.max(180, Math.min(menuWidth, window.innerWidth - 16))
        const below = window.innerHeight - rect.bottom - 8
        const above = rect.top - 8
        const openUp = below < 180 && above > below
        const heightCap = Math.max(120, Math.min(320, openUp ? above : below))
        const style = {
          position: 'fixed', zIndex: 4000, width, maxHeight: heightCap,
          left: clamp(rect.left, 8, Math.max(8, window.innerWidth - width - 8)),
        }
        if (openUp) style.bottom = Math.max(8, window.innerHeight - rect.top + 6)
        else style.top = rect.bottom + 6
        setMenuStyle(style)
        setOpen(true)
      }
      const menu = open && menuStyle ? h('div', {
        ref: menuRef, className: 'dsm-menu', style: menuStyle, role: 'listbox',
        onPointerDown: event => event.stopPropagation(),
        onClick: event => event.stopPropagation(),
      }, grouped.map(group => h('div', { key: group.key || 'items', className: 'dsm-menu-groupwrap' },
        group.key ? h('div', { className: 'dsm-menu-group' }, group.key) : null,
        group.items.map(option => h('button', {
          key: option.value, type: 'button', role: 'option', 'aria-selected': option.value === value,
          className: `dsm-menu-item${option.value === value ? ' is-active' : ''}`,
          title: option.title || option.label,
          onClick: () => { onChange(option.value); setOpen(false) },
        },
          h('span', { className: 'dsm-menu-check' }, option.value === value ? h(Glyph, { name: 'check', size: 14 }) : null),
          h('span', { className: 'dsm-menu-item-label' }, option.label),
          option.hint ? h('span', { className: 'dsm-menu-item-hint' }, option.hint) : null,
        )),
      ))) : null
      return h('div', { className: `dsm-menu-select${className ? ` ${className}` : ''}` },
        h('button', {
          ref: buttonRef, type: 'button', className: 'dsm-select-trigger', disabled,
          title: title || ariaLabel || label, 'aria-label': ariaLabel || title || label,
          'aria-haspopup': 'listbox', 'aria-expanded': open,
          onClick: toggleOpen,
          onPointerDown: event => event.stopPropagation(),
        },
          icon ? h(Glyph, { name: icon, size: 15 }) : null,
          h('span', { className: 'dsm-select-label' }, label),
          h(Glyph, { name: 'chevronDown', size: 13 }),
        ),
        menu ? (ReactDOM && ReactDOM.createPortal ? ReactDOM.createPortal(menu, document.body) : menu) : null,
      )
    }

    const CSS = `
      /* ThoughtDAG palette, copied from its theme tokens; follows DSH dark mode. */
      .dsm-root, .dsm-session-view, .dsm-map, .dsm-menu, .dsm-locator-card {
        --dsw-alias-bg-base:#faf9f7; --dsw-alias-bg-layer-1:#ffffff; --dsw-alias-bg-layer-2:#f5f3f0;
        --dsw-alias-card-fill:#ffffff; --dsw-alias-card-fill-hover:#f5f3f0;
        --dsw-alias-border-l1:#e8e5e0; --dsw-alias-border-l2:#e8e5e0; --dsw-alias-border-l3:#d4cfc7;
        --dsw-alias-label-primary:#1a1a1a; --dsw-alias-label-secondary:#6b6560; --dsw-alias-label-tertiary:#968c77;
        --dsw-alias-state-business-primary:#6b5ce7; --dsw-alias-state-done-primary:#64748b; --dsw-alias-state-warn-primary:#e08a3c; --dsw-alias-state-error-primary:#dc2626;
        --dsw-alias-interactive-bg-hover:#f5f3f0; --dsw-alias-button-primary-fill:#6b5ce7; --dsw-alias-label-primary-foreground:#ffffff; --dsw-alias-button-floating-fill:#ffffff;
        --dsm-surface:#faf9f7; --dsm-card:#ffffff; --dsm-wash:#f5f3f0; --dsm-line:#e8e5e0; --dsm-line-strong:#d4cfc7;
        --dsm-ink:#1a1a1a; --dsm-ink-muted:#6b6560; --dsm-ink-faint:#968c77;
        --dsm-accent:#6b5ce7; --dsm-accent-strong:#5a4bd6; --dsm-warm:#e08a3c; --dsm-trace:#f59e0b; --dsm-watch:#dc2626;
        --dsm-note:#d97706; --dsm-file:#64748b;
        --dsm-canvas-dot:#e8e5e0; --dsm-dot-ordinary:#b9b3ab;
        --dsm-font-sans:"Inter Variable",-apple-system,"PingFang SC","Hiragino Sans GB","Segoe UI",sans-serif;
        --dsm-font-mono:"JetBrains Mono Variable","SF Mono","PingFang SC",monospace;
        font-family:var(--dsm-font-sans);
      }
      body[data-ds-dark-theme] .dsm-root, body[data-ds-dark-theme] .dsm-session-view, body[data-ds-dark-theme] .dsm-map, body[data-ds-dark-theme] .dsm-menu, body[data-ds-dark-theme] .dsm-locator-card {
        --dsw-alias-bg-base:#211e18; --dsw-alias-bg-layer-1:#322d25; --dsw-alias-bg-layer-2:#3b352b;
        --dsw-alias-card-fill:#322d25; --dsw-alias-card-fill-hover:#3b352b;
        --dsw-alias-border-l1:#4c4536; --dsw-alias-border-l2:#4c4536; --dsw-alias-border-l3:#5e5645;
        --dsw-alias-label-primary:#ede7da; --dsw-alias-label-secondary:#b5ab97; --dsw-alias-label-tertiary:#948a73;
        --dsw-alias-state-business-primary:#a79ff4; --dsw-alias-state-done-primary:#94a3b8; --dsw-alias-state-warn-primary:#e3a45e; --dsw-alias-state-error-primary:#e0796f;
        --dsw-alias-interactive-bg-hover:#3b352b; --dsw-alias-button-primary-fill:#a79ff4; --dsw-alias-label-primary-foreground:#211e18; --dsw-alias-button-floating-fill:#322d25;
        --dsm-surface:#211e18; --dsm-card:#322d25; --dsm-wash:#3b352b; --dsm-line:#4c4536; --dsm-line-strong:#5e5645;
        --dsm-ink:#ede7da; --dsm-ink-muted:#b5ab97; --dsm-ink-faint:#948a73;
        --dsm-accent:#a79ff4; --dsm-accent-strong:#b9b2f7; --dsm-warm:#e3a45e; --dsm-trace:#d9a83e; --dsm-watch:#e0796f;
        --dsm-note:#e2b558; --dsm-file:#94a3b8;
        --dsm-canvas-dot:#423b2e; --dsm-dot-ordinary:#6e6759;
      }
      .dsm-root { display:flex; height:100%; min-height:0; color:var(--dsw-alias-label-primary); background:var(--dsw-alias-bg-base); font-size:14px; }
      .dsm-library { width:250px; flex:none; min-height:0; display:flex; flex-direction:column; border-right:.5px solid var(--dsw-alias-border-l1); background:var(--dsw-alias-bg-layer-1); }
      .dsm-lib-head { display:flex; align-items:center; gap:6px; padding:10px 12px; border-bottom:.5px solid var(--dsw-alias-border-l1); font-weight:600; }
      .dsm-lib-head .dsm-grow { flex:1; min-width:0; }
      .dsm-lib-body { flex:1; min-height:0; overflow:auto; padding:6px; }
      .dsm-lib-empty { padding:14px 10px; color:var(--dsw-alias-label-tertiary); font-size:14px; line-height:1.6; }
      .dsm-tree-children { margin-left:14px; padding-left:6px; border-left:1px dashed var(--dsw-alias-border-l2); }
      .dsm-tree-row { display:flex; align-items:center; gap:5px; min-height:28px; padding:3px 6px; border-radius:6px; cursor:pointer; user-select:none; box-sizing:border-box; }
      .dsm-tree-row:hover { background:var(--dsw-alias-interactive-bg-hover); }
      .dsm-tree-row.is-selected { background:var(--dsw-alias-state-business-tertiary); }
      .dsm-tree-caret { width:16px; flex:none; text-align:center; color:var(--dsw-alias-label-tertiary); font-size:14px; }
      .dsm-tree-ic { flex:none; display:flex; color:var(--dsw-alias-label-tertiary); }
      .dsm-tree-name { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .dsm-row-actions { display:flex; gap:2px; opacity:0; transition:opacity .12s; flex:none; }
      .dsm-tree-row:hover .dsm-row-actions, .dsm-tree-row:focus-within .dsm-row-actions { opacity:1; }
      .dsm-mini { border:none; background:transparent; color:var(--dsw-alias-label-tertiary); cursor:pointer; font:inherit; font-size:14px; padding:2px 5px; border-radius:4px; line-height:16px; }
      .dsm-mini:hover { color:var(--dsw-alias-label-primary); background:var(--dsw-alias-interactive-bg-hover); }
      .dsm-main { flex:1; min-width:0; min-height:0; display:flex; flex-direction:column; }
      .dsm-empty-main { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:10px; color:var(--dsw-alias-label-secondary); padding:24px; text-align:center; }
      .dsm-session-view { display:flex; flex-direction:column; flex:1 1 auto; min-height:0; height:100%; width:100%; position:relative; box-sizing:border-box; }
      .dsm-conv-view { display:flex; flex-direction:column; flex:1 1 auto; min-height:0; height:100%; width:100%; box-sizing:border-box; }
      .dsm-map { flex:1; min-height:0; display:flex; flex-direction:column; position:relative; user-select:none; -webkit-user-select:none; }
      .dsm-textarea, .dsm-input, .dsm-inline-input, .dsm-inspector-text, .dsm-inspector-meta, .dsm-modal { user-select:text; -webkit-user-select:text; }
      .dsm-canvas { flex:1; min-height:0; position:relative; overflow:hidden; cursor:grab; background-color:var(--dsw-alias-bg-base); touch-action:none; }
      .dsm-canvas.is-panning { cursor:grabbing; }
      .dsm-edges { position:absolute; left:0; top:0; pointer-events:none; }
      .dsm-canvas-bg { pointer-events:none; }
      .dsm-dot { fill:var(--dsm-canvas-dot); opacity:1; }
      .dsm-world { transform-origin:0 0; }
      .dsm-world.is-smooth { transition:transform .32s cubic-bezier(.2,.75,.2,1); }
      .dsm-edge { fill:none; stroke:var(--dsm-accent); stroke-width:2; stroke-linecap:round; stroke-linejoin:round; transition:opacity .25s ease, stroke-width .2s ease, stroke .2s ease; }
      .dsm-edge-hit { fill:none; stroke:transparent; stroke-width:20; pointer-events:stroke; cursor:pointer; }
      .dsm-edge.is-selected { stroke:var(--dsm-ink-muted); stroke-width:2.4; }
      .dsm-edge.is-focus-path { stroke:var(--dsm-accent); stroke-width:calc(3.5px * var(--dsm-u, 1)); opacity:1; }
      .dsm-edge.is-focus-down { stroke-width:calc(2.5px * var(--dsm-u, 1)); opacity:.85; }
      .dsm-edge.is-focus-ref { opacity:.9; }
      .dsm-edge.is-focus-dim { opacity:.2; }
      .dsm-edges-overlay { pointer-events:none; }
      .dsm-edge-overlay { fill:none; stroke:var(--dsm-accent); stroke-width:2; opacity:.14; pointer-events:none; }
      .dsm-focus-flow { fill:none; stroke:rgba(255,255,255,.9); stroke-width:calc(1.6px * var(--dsm-u, 1)); stroke-linecap:round; stroke-dasharray:calc(5px * var(--dsm-u, 1)) calc(26px * var(--dsm-u, 1)); pointer-events:none; animation:dsm-focus-flow 1.1s linear infinite; }
      @keyframes dsm-focus-flow { to { stroke-dashoffset:calc(-31px * var(--dsm-u, 1)); } }
      .dsm-edge-handle { fill:var(--dsm-accent); stroke:var(--dsm-card); stroke-width:1.5; pointer-events:none; }
      .dsm-edge-handle-hit { fill:transparent; pointer-events:all; cursor:crosshair; }
      .dsm-edge-disconnect { cursor:pointer; }
      .dsm-edge-disconnect-hit { fill:transparent; pointer-events:all; }
      .dsm-edge-disconnect-bg { fill:var(--dsm-watch); stroke:var(--dsm-card); stroke-width:2; pointer-events:none; }
      .dsm-edge-disconnect-x { fill:none; stroke:#fff; stroke-width:2; stroke-linecap:round; pointer-events:none; }
      .dsm-edge-ghost { stroke:var(--dsm-accent); stroke-width:2; stroke-dasharray:8 4; fill:none; pointer-events:none; animation:dsm-dashdraw .5s linear infinite; }
      .dsm-connect-ghost { stroke:var(--dsm-accent); stroke-width:2; stroke-dasharray:8 4; fill:none; pointer-events:none; animation:dsm-dashdraw .5s linear infinite; }
      .dsm-handle { fill:var(--dsm-accent); stroke:var(--dsm-card); pointer-events:none; }
      .dsm-handle.is-free { fill:var(--dsm-card); }
      .dsm-handle-hit { fill:transparent; pointer-events:all; cursor:crosshair; }
      .dsm-handle-hit.is-target { cursor:default; }
      @keyframes dsm-dashdraw { 0% { stroke-dashoffset:10; } 100% { stroke-dashoffset:0; } }
      .dsm-snode { cursor:pointer; pointer-events:all; transition:opacity .25s ease; }
      .dsm-snode.is-focus-dim { opacity:.3; }
      .dsm-snode.is-focus-down .dsm-snode-card { stroke-dasharray:5 4; }
      /* .thought-node / animate-fade-in / selected-glow copied from ThoughtDAG */
      .dsm-snode-inner { transform-origin:center; transition:transform .2s ease, filter .2s ease; filter:drop-shadow(0 1px 3px #00000012) drop-shadow(0 1px 2px #0000000d); animation:dsm-snode-in .3s ease-out both; }
      .dsm-snode:hover .dsm-snode-inner { transform:translateY(-1px); filter:drop-shadow(0 4px 14px #00000017) drop-shadow(0 2px 4px #0000000d); }
      .dsm-snode.is-selected .dsm-snode-inner { transform:translateY(-1px); }
      .dsm-snode-ring { fill:none; stroke:var(--dsm-accent); stroke-width:2; opacity:0; transition:opacity .16s ease; pointer-events:none; }
      .dsm-snode:hover .dsm-snode-ring { opacity:.2; }
      .dsm-snode.is-selected .dsm-snode-ring { opacity:.5; animation:dsm-selected-glow 2s ease-in-out infinite; }
      @keyframes dsm-selected-glow { 0%,100% { opacity:.32; } 50% { opacity:.68; } }
      .dsm-snode-card { fill:var(--dsm-card); stroke:var(--dsm-line); stroke-width:1; pointer-events:all; }
      .dsm-snode.role-user .dsm-snode-card { stroke:color-mix(in srgb, var(--dsm-warm) 45%, var(--dsm-line)); }
      .dsm-snode.is-root .dsm-snode-card { stroke:#7e71e6; }
      .dsm-snode:hover .dsm-snode-card { stroke:var(--dsm-line-strong); }
      .dsm-snode.is-selected .dsm-snode-card { stroke:var(--dsm-accent); stroke-width:2; }
      .dsm-snode.is-compacted .dsm-snode-card { opacity:.86; }
      .dsm-snode:focus-visible .dsm-snode-card { stroke:var(--dsm-accent); stroke-width:2; }
      .dsm-snode-toggle { cursor:pointer; pointer-events:all; }
      .dsm-snode-toggle-bg { fill:transparent; stroke:none; pointer-events:all; transition:fill .15s ease; }
      .dsm-snode-toggle:hover .dsm-snode-toggle-bg { fill:var(--dsm-wash); }
      .dsm-snode.is-collapsed .dsm-snode-toggle-bg { fill:color-mix(in srgb, var(--dsm-accent) 10%, transparent); }
      .dsm-snode-toggle-icon { fill:none; stroke:var(--dsm-ink-faint); stroke-width:1.75px; stroke-linecap:round; stroke-linejoin:round; pointer-events:none; vector-effect:non-scaling-stroke; }
      .dsm-snode.is-collapsed .dsm-snode-toggle-icon { stroke:var(--dsm-accent); }
      .dsm-snode-tile { fill:var(--dsm-wash); stroke:var(--dsm-line); stroke-width:.7; pointer-events:none; }
      .dsm-snode-icon { fill:none; stroke:var(--dsm-ink-muted); stroke-width:1.5; stroke-linecap:round; stroke-linejoin:round; pointer-events:none; }
      .dsm-snode-header-line { stroke:var(--dsm-line); stroke-width:.7; pointer-events:none; }
      .dsm-snode-answer-bg { fill:var(--dsm-surface); pointer-events:none; }
      .dsm-snode-text { pointer-events:none; }
      .dsm-snode-text.is-question { fill:var(--dsm-ink); font-weight:600; }
      .dsm-snode-text.is-answer { fill:var(--dsm-ink-muted); font-weight:400; }
      .dsm-snode-token { fill:var(--dsm-ink-faint); pointer-events:none; font-family:var(--dsm-font-mono); }
      .dsm-snode-pill { pointer-events:none; }
      .dsm-snode-pill-bg { fill:var(--dsm-wash); stroke:none; }
      .dsm-snode-pill-text { fill:var(--dsm-ink-muted); }
      .dsm-snode-pill.role-user .dsm-snode-pill-text { fill:var(--dsm-warm); }
      .dsm-snode-pill.role-user .dsm-snode-pill-bg { fill:color-mix(in srgb, var(--dsm-warm) 10%, transparent); }
      .dsm-snode-pill.role-note .dsm-snode-pill-text { fill:var(--dsm-note); }
      .dsm-snode-pill.role-note .dsm-snode-pill-bg { fill:color-mix(in srgb, var(--dsm-note) 10%, transparent); }
      .dsm-snode-pill.role-file .dsm-snode-pill-text { fill:var(--dsm-file); }
      .dsm-snode-pill.is-warn .dsm-snode-pill-text { fill:var(--dsm-note); }
      .dsm-snode-pill.is-warn .dsm-snode-pill-bg { fill:color-mix(in srgb, var(--dsm-warm) 14%, transparent); }
      .dsm-snode-pill.is-model .dsm-snode-pill-text { fill:var(--dsm-ink-muted); font-family:var(--dsm-font-mono); }
      .dsm-snode-accent { fill:transparent; }
      .dsm-snode-accent.role-user { fill:var(--dsm-warm); }
      .dsm-snode-accent.is-root { fill:var(--dsm-accent); }
      .dsm-snode-focus-pill-bg { fill:var(--dsm-card); stroke:var(--dsm-line); stroke-width:1; pointer-events:none; }
      .dsm-snode-focus-pill-text { fill:color-mix(in srgb, var(--dsm-accent) 80%, transparent); pointer-events:none; }
      .dsm-snode-focus-pill.is-draft .dsm-snode-focus-pill-text { fill:var(--dsm-warm); }
      .dsm-snode-focus-pill-dot { fill:var(--dsm-warm); pointer-events:none; }
      .dsm-snode-badge-bg { fill:var(--dsm-accent); stroke:var(--dsm-card); stroke-width:1.4; }
      .dsm-snode-badge.role-user .dsm-snode-badge-bg { fill:var(--dsm-warm); }
      .dsm-snode-badge.role-assistant .dsm-snode-badge-bg { fill:var(--dsm-accent); }
      .dsm-snode-badge.kind-material.role-note .dsm-snode-badge-bg { fill:var(--dsm-note); }
      .dsm-snode-badge.kind-material.role-file .dsm-snode-badge-bg,
      .dsm-snode-badge.kind-material.role-image .dsm-snode-badge-bg { fill:var(--dsm-file); }
      .dsm-snode-badge.kind-imported .dsm-snode-badge-bg { fill:var(--dsm-file); }
      .dsm-snode-badge-icon { fill:none; stroke:var(--dsw-alias-label-primary-foreground); stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
      .dsm-snode-resizer { opacity:0; transition:opacity .15s ease; cursor:nwse-resize; pointer-events:all; }
      .dsm-snode:hover .dsm-snode-resizer, .dsm-snode.is-selected .dsm-snode-resizer { opacity:1; }
      .dsm-snode-resizer-bg { fill:var(--dsm-wash); stroke:var(--dsm-line); stroke-width:1; }
      .dsm-snode-resizer-icon { fill:none; stroke:var(--dsm-ink-faint); stroke-width:1.4; stroke-linecap:round; }
      @keyframes dsm-snode-in { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
      .dsm-edge-main { stroke:var(--dsm-accent); }
      .dsm-edge-imported { stroke:var(--dsm-file); }
      .dsm-edge-virtual { stroke:var(--dsm-warm); }
      .dsm-edge-context { stroke:var(--dsm-accent); stroke-dasharray:8 4; animation:dsm-dashdraw .5s linear infinite; }
      .dsm-badge { flex:none; font-size:14px; line-height:20px; padding:0 8px; border-radius:999px; border:.5px solid var(--dsw-alias-border-l2); color:var(--dsw-alias-label-secondary); background:var(--dsw-alias-bg-layer-2); white-space:nowrap; }
      .dsm-badge-main { color:var(--dsw-alias-state-business-primary); border-color:color-mix(in srgb, var(--dsw-alias-state-business-primary) 45%, transparent); }
      .dsm-badge-imported { color:var(--dsw-alias-state-done-primary); }
      .dsm-badge-material { color:var(--dsw-alias-state-warn-primary); }
      .dsm-badge-warn { color:var(--dsw-alias-state-warn-primary); border-color:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 40%, transparent); }
      .dsm-token { margin-left:auto; flex:none; font-size:14px; color:var(--dsw-alias-label-tertiary); white-space:nowrap; }
      .dsm-node-text { font-size:14px; line-height:1.45; color:var(--dsw-alias-label-secondary); display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; white-space:pre-wrap; word-break:break-word; }
      .dsm-node-imgwrap { display:flex; align-items:center; gap:8px; height:48px; }
      .dsm-node-img { width:58px; height:48px; object-fit:cover; border-radius:6px; flex:none; border:.5px solid var(--dsw-alias-border-l1); }
      .dsm-node-imgname { font-size:14px; color:var(--dsw-alias-label-secondary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .dsm-node-foot { position:absolute; right:10px; bottom:6px; font-size:14px; color:var(--dsw-alias-label-tertiary); }
      .dsm-overlay { z-index:6; }
      .dsm-toolbar { position:absolute; top:10px; left:10px; right:10px; display:flex; flex-wrap:wrap; align-items:center; gap:8px 10px; padding:8px 12px; border-radius:14px; border:1px solid var(--dsm-line); background:var(--dsm-card); box-shadow:0 1px 2px #0000000a, 0 2px 8px #0000000a; }
      .dsm-toolbar .dsm-grow { flex:1; min-width:4px; }
      .dsm-toolbar-lead { display:flex; align-items:center; gap:8px; min-width:0; }
      .dsm-toolbar-group { display:flex; align-items:center; gap:2px; }
      .dsm-toolbar-title { font-weight:650; font-size:15px; white-space:nowrap; max-width:220px; overflow:hidden; text-overflow:ellipsis; letter-spacing:.01em; }
      .dsm-toolbar-meta { font-size:14px; color:var(--dsw-alias-label-tertiary); white-space:nowrap; }
      .dsm-status-pill { display:inline-flex; align-items:center; gap:6px; font-size:14px; color:var(--dsw-alias-label-secondary); padding:3px 9px; border-radius:999px; background:color-mix(in srgb, var(--dsw-alias-bg-layer-2) 80%, transparent); white-space:nowrap; }
      .dsm-status-dot { width:6px; height:6px; border-radius:50%; background:var(--dsm-accent); display:inline-block; box-shadow:0 0 0 3px color-mix(in srgb, var(--dsm-accent) 18%, transparent); }
      .dsm-btn { border:1px solid transparent; background:transparent; color:var(--dsw-alias-label-secondary); border-radius:9px; padding:6px 10px; font:inherit; font-size:14px; line-height:20px; cursor:pointer; white-space:nowrap; display:inline-flex; align-items:center; gap:5px; transition:background-color .16s ease, border-color .16s ease, color .16s ease, transform .12s ease; }
      .dsm-btn:hover { background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-primary); }
      .dsm-btn:active { transform:scale(.96); }
      .dsm-btn:focus-visible { outline:none; border-color:var(--dsw-alias-state-business-primary); }
      .dsm-btn:disabled { opacity:.45; cursor:default; }
      .dsm-btn.primary { background:var(--dsw-alias-button-primary-fill); color:var(--dsw-alias-label-primary-foreground); border-color:transparent; }
      .dsm-btn.primary:hover { background:var(--dsw-alias-button-primary-fill); filter:brightness(1.07); color:var(--dsw-alias-label-primary-foreground); }
      .dsm-btn.small { padding:4px 8px; font-size:14px; }
      .dsm-composer { position:absolute; left:10px; right:10px; bottom:10px; display:flex; flex-direction:column; gap:7px; padding:10px 12px; border-radius:14px; border:1px solid var(--dsm-line); background:var(--dsm-card); box-shadow:0 1px 2px #0000000a, 0 2px 8px #0000000a; pointer-events:auto; }
      .dsm-context-chips { display:flex; flex-wrap:wrap; gap:4px; }
      .dsm-chip { display:inline-flex; align-items:center; gap:4px; border:1px solid transparent; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-secondary); border-radius:999px; padding:2px 8px; font-size:14px; max-width:240px; }
      .dsm-chip-label { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .dsm-composer-row { display:flex; gap:6px; align-items:flex-end; }
      .dsm-composer-row .dsm-textarea { flex:1; min-width:0; }
      .dsm-textarea { resize:none; min-height:34px; max-height:120px; padding:8px 10px; border-radius:10px; border:1px solid color-mix(in srgb, var(--dsw-alias-border-l2) 55%, transparent); background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); font:inherit; font-size:15px; outline:none; box-sizing:border-box; transition:border-color .15s ease, box-shadow .15s ease; }
      .dsm-textarea:focus { border-color:var(--dsw-alias-state-business-primary); box-shadow:0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-business-primary) 16%, transparent); }
      .dsm-composer-meta { display:flex; align-items:center; flex-wrap:wrap; gap:6px; font-size:14px; color:var(--dsw-alias-label-tertiary); }
      .dsm-select { background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); border:1px solid transparent; border-radius:8px; padding:5px 9px; font:inherit; font-size:14px; max-width:220px; cursor:pointer; transition:border-color .15s ease; }
      .dsm-select:hover, .dsm-select:focus { border-color:var(--dsw-alias-border-l3); outline:none; }
      .dsm-stream-box { border:.5px solid var(--dsw-alias-border-l1); border-radius:8px; padding:6px 8px; background:var(--dsw-alias-bg-layer-2); font-size:14px; color:var(--dsw-alias-label-secondary); white-space:pre-wrap; max-height:120px; overflow:auto; }
      /* ThoughtDAG model-picker style dropdown trigger + portaled card menu. */
      .dsm-menu-select { position:relative; display:inline-flex; min-width:0; max-width:100%; }
      .dsm-menu-select.is-full { display:flex; width:100%; }
      .dsm-menu-select.is-full .dsm-select-trigger { width:100%; max-width:none; justify-content:flex-start; height:34px; }
      .dsm-select-trigger { display:inline-flex; align-items:center; gap:6px; height:32px; max-width:190px; padding:0 10px; border-radius:10px; border:1px solid var(--dsm-line); background:var(--dsm-card); color:var(--dsm-ink-muted); font:inherit; font-size:14px; font-weight:500; line-height:1.2; box-shadow:0 1px 2px #0000000a; cursor:pointer; transition:background-color .15s ease, border-color .15s ease, color .15s ease; }
      .dsm-select-trigger:hover { background:var(--dsm-wash); border-color:var(--dsm-line-strong); }
      .dsm-select-trigger[aria-expanded="true"] { background:color-mix(in srgb, var(--dsm-accent) 10%, transparent); color:var(--dsm-accent); border-color:color-mix(in srgb, var(--dsm-accent) 35%, var(--dsm-line)); }
      .dsm-select-trigger:disabled { opacity:.45; cursor:default; }
      .dsm-toolbar-model .dsm-select-trigger { max-width:240px; }
      .dsm-select-label { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; min-width:0; }
      .dsm-menu { background:var(--dsm-card); border:1px solid var(--dsm-line); border-radius:12px; box-shadow:0 12px 40px rgba(0,0,0,.16), 0 2px 8px rgba(0,0,0,.06); padding:6px 0; overflow-y:auto; box-sizing:border-box; overscroll-behavior:contain; font-family:var(--dsm-font-sans); color:var(--dsm-ink); user-select:none; -webkit-user-select:none; }
      .dsm-menu-group { padding:8px 12px 4px; font-size:14px; line-height:1.3; color:var(--dsm-ink-faint); font-weight:600; letter-spacing:.03em; }
      .dsm-menu-item { display:flex; align-items:center; gap:6px; width:100%; border:none; background:transparent; color:var(--dsm-ink); text-align:left; font:inherit; font-size:14px; line-height:1.35; padding:7px 12px; cursor:pointer; transition:background-color .12s ease, color .12s ease; }
      .dsm-menu-item:hover { background:var(--dsm-wash); }
      .dsm-menu-item.is-active { color:var(--dsm-accent); font-weight:600; }
      .dsm-menu-check { width:16px; flex:none; display:flex; align-items:center; justify-content:center; color:var(--dsm-accent); }
      .dsm-menu-item-label { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; min-width:0; flex:1; }
      .dsm-menu-item-hint { flex:none; font-size:14px; color:var(--dsm-ink-faint); }
      .dsm-menu-groupwrap + .dsm-menu-groupwrap { margin-top:2px; }
      /* Inline ask box that lives inside its anchor node (ThoughtDAG follow-up). */
      .dsm-inline-ask { position:absolute; z-index:30; display:flex; flex-direction:column; gap:4px; padding:2px 4px 4px; box-sizing:border-box; background:var(--dsm-card); border-radius:10px; box-shadow:0 4px 14px rgba(0,0,0,.08); pointer-events:auto; }
      .dsm-inline-row { display:flex; align-items:flex-end; gap:6px; min-width:0; }
      .dsm-inline-chips { display:flex; flex-wrap:wrap; gap:4px; max-height:52px; overflow:auto; padding:0 2px; }
      .dsm-inline-stream { font-size:14px; color:var(--dsm-ink-muted); background:var(--dsm-wash); border-radius:8px; padding:4px 8px; max-height:64px; overflow:auto; white-space:pre-wrap; }
      .dsm-inline-input { flex:1; min-width:0; resize:none; border:1px solid var(--dsm-line); background:var(--dsm-wash); color:var(--dsm-ink); border-radius:10px; padding:5px 10px; font:inherit; font-size:14px; line-height:1.4; outline:none; height:32px; min-height:32px; box-sizing:border-box; }
      .dsm-inline-input::placeholder { color:var(--dsm-ink-faint); }
      .dsm-inline-input:focus { border-color:var(--dsm-accent); box-shadow:0 0 0 2px color-mix(in srgb, var(--dsm-accent) 18%, transparent); }
      .dsm-inline-send { width:32px; height:32px; flex:none; border:none; border-radius:10px; background:var(--dsm-accent); color:var(--dsw-alias-label-primary-foreground); display:flex; align-items:center; justify-content:center; cursor:pointer; transition:background-color .15s ease, transform .1s ease, opacity .15s ease; }
      .dsm-inline-send:hover:not(:disabled) { background:var(--dsm-accent-strong); }
      .dsm-inline-send:active:not(:disabled) { transform:scale(.95); }
      .dsm-inline-send:disabled { opacity:.35; cursor:default; }
      .dsm-inline-ask .dsm-select-trigger { height:32px; max-width:120px; padding:0 8px; border-color:transparent; background:var(--dsm-wash); box-shadow:none; }
      .dsm-inline-ask .dsm-select-trigger:hover { background:var(--dsm-line); }
      .dsm-locator { position:absolute; left:14px; top:50%; transform:translateY(-50%); z-index:5; display:flex; flex-direction:column; align-items:center; gap:4px; pointer-events:auto; user-select:none; -webkit-user-select:none; }
      .dsm-locator-head { display:flex; flex-direction:column; align-items:center; gap:3px; color:var(--dsm-ink-faint); }
      .dsm-locator-date { font-family:var(--dsm-font-mono); font-size:14px; line-height:1; color:var(--dsm-ink-muted); }
      .dsm-locator-bars { display:flex; flex-direction:column; gap:5px; align-items:flex-start; max-height:260px; overflow-y:auto; overflow-x:visible; padding:2px 2px 2px 0; scrollbar-width:thin; }
      .dsm-locator-bar { display:flex; align-items:center; height:14px; padding:0; border:none; background:transparent; cursor:pointer; opacity:.55; transition:opacity .15s ease, transform .15s ease; }
      .dsm-locator-bar.is-visible { opacity:1; }
      .dsm-locator-bar:hover { opacity:1; transform:translateX(2px); }
      .dsm-locator-bar.is-selected .dsm-locator-seg { box-shadow:0 0 0 2px color-mix(in srgb, var(--dsm-accent) 30%, transparent); }
      .dsm-locator-seg { display:block; height:3px; border-radius:999px; background:var(--dsm-file); pointer-events:none; }
      .dsm-locator-bar.role-user .dsm-locator-seg { background:var(--dsm-warm); }
      .dsm-locator-bar.role-assistant .dsm-locator-seg { background:var(--dsm-accent); }
      .dsm-locator-bar.is-compacted .dsm-locator-seg { opacity:.45; }
      .dsm-locator-card { position:fixed; z-index:4000; width:300px; max-width:calc(100vw - 24px); padding:12px 14px; border-radius:12px; border:1px solid var(--dsm-line); background:var(--dsm-card); color:var(--dsm-ink); box-shadow:0 8px 28px rgba(0,0,0,.14), 0 2px 8px rgba(0,0,0,.06); pointer-events:none; box-sizing:border-box; font-family:var(--dsm-font-sans); }
      .dsm-locator-card-title { color:var(--dsm-accent); font-size:14px; font-weight:600; line-height:1.45; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .dsm-locator-card-meta { margin-top:6px; color:var(--dsm-ink-faint); font-size:14px; line-height:1.45; }
      .dsm-locator-card-hint { margin-top:8px; color:var(--dsm-ink-faint); font-size:14px; line-height:1.4; }
      .dsm-inspector { position:absolute; width:300px; overflow:auto; display:flex; flex-direction:column; gap:8px; padding:12px; border-radius:14px; border:1px solid var(--dsm-line); background:var(--dsm-card); box-shadow:0 1px 2px #0000000a, 0 8px 24px #00000014; pointer-events:auto; z-index:50; box-sizing:border-box; }
      .dsm-inspector.is-pinned { z-index:45; }
      .dsm-inspector-head { display:flex; align-items:center; gap:6px; cursor:grab; user-select:none; -webkit-user-select:none; }
      .dsm-inspector-head:active { cursor:grabbing; }
      .dsm-inspector-head .dsm-grow { flex:1; min-width:0; font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .dsm-pin-btn { flex:none; width:28px; height:28px; display:inline-flex; align-items:center; justify-content:center; border:1px solid transparent; border-radius:8px; background:transparent; color:var(--dsm-ink-faint); cursor:pointer; transition:background-color .15s ease, color .15s ease; }
      .dsm-pin-btn:hover { background:var(--dsm-wash); color:var(--dsm-ink); }
      .dsm-pin-btn.is-active { color:var(--dsm-accent); background:color-mix(in srgb, var(--dsm-accent) 10%, transparent); }
      .dsm-info-toggle { display:inline-flex; align-items:center; align-self:flex-start; gap:4px; border:none; background:transparent; color:var(--dsm-ink-muted); font:inherit; font-size:14px; padding:2px 0; cursor:pointer; }
      .dsm-info-toggle:hover { color:var(--dsm-ink); }
      .dsm-info-toggle svg { transition:transform .15s ease; transform:rotate(-90deg); }
      .dsm-info-toggle.is-open svg { transform:rotate(0deg); }
      .dsm-info-details { display:flex; flex-direction:column; gap:5px; padding:8px 10px; border:1px solid var(--dsm-line); border-radius:10px; background:var(--dsm-wash); color:var(--dsm-ink-muted); font-size:14px; line-height:1.45; word-break:break-word; }
      .dsm-info-details > div { min-width:0; overflow-wrap:anywhere; }
      .dsm-inspector-text { white-space:pre-wrap; word-break:break-word; font-size:15px; line-height:1.5; background:var(--dsw-alias-bg-layer-2); border-radius:8px; padding:7px 8px; max-height:210px; overflow:auto; }
      .dsm-inspector-meta { display:flex; flex-wrap:wrap; gap:4px; align-items:center; font-size:14px; color:var(--dsw-alias-label-tertiary); }
      .dsm-actions { display:flex; flex-wrap:wrap; gap:5px; }
      .dsm-hint { font-size:14px; color:var(--dsw-alias-label-tertiary); line-height:1.5; }
      .dsm-minimap { position:absolute; right:14px; bottom:14px; width:200px; height:140px; border-radius:12px; border:1px solid var(--dsm-line); background:var(--dsm-card); overflow:hidden; cursor:grab; z-index:5; touch-action:none; box-shadow:0 1px 3px #00000014; transform-origin:100% 100%; transition:transform .18s, box-shadow .18s; }
      .dsm-minimap:hover { transform:scale(1.85); box-shadow:0 8px 28px #00000029; z-index:9; }
      .dsm-minimap:active { cursor:grabbing; }
      .dsm-minimap svg { display:block; width:100%; height:100%; }
      .dsm-controls { position:absolute; left:15px; bottom:15px; z-index:6; display:flex; flex-direction:column; border-radius:12px; overflow:hidden; background:var(--dsm-card); border:1px solid var(--dsm-line); box-shadow:0 1px 3px #00000014; }
      .dsm-ctrl-btn { width:26px; height:26px; display:flex; align-items:center; justify-content:center; padding:0; background:var(--dsm-card); color:var(--dsm-ink-muted); border:none; border-bottom:1px solid var(--dsm-line); cursor:pointer; transition:background-color .15s ease, color .15s ease; }
      .dsm-ctrl-btn:last-child { border-bottom:none; }
      .dsm-ctrl-btn:hover { background:var(--dsm-wash); color:var(--dsm-ink); }
      .dsm-ctrl-btn:active { background:var(--dsm-wash); }
      .dsm-mm-node { fill:var(--dsm-dot-ordinary); opacity:1; }
      .dsm-mm-main { fill:var(--dsm-accent); }
      .dsm-mm-imported { fill:var(--dsm-dot-ordinary); }
      .dsm-mm-material { fill:#64748b; }
      .dsm-mm-note { fill:#d97706; }
      .dsm-mm-file { fill:#64748b; }
      .dsm-mm-virtual { fill:var(--dsm-warm); }
      .dsm-mm-mask { fill:color-mix(in srgb, var(--dsw-alias-bg-base) 70%, transparent); pointer-events:none; }
      .dsm-bottom-texture { position:absolute; left:0; right:0; bottom:0; height:46px; pointer-events:none; z-index:2; opacity:.65; background-image:radial-gradient(circle at 1px 1px, color-mix(in srgb, var(--dsw-alias-label-tertiary) 26%, transparent) 1px, transparent 0); background-size:12px 7px; -webkit-mask-image:linear-gradient(to top, rgba(0,0,0,.85), transparent); mask-image:linear-gradient(to top, rgba(0,0,0,.85), transparent); }
      .dsm-empty { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); max-width:360px; display:flex; flex-direction:column; gap:8px; align-items:center; text-align:center; color:var(--dsw-alias-label-secondary); z-index:3; pointer-events:auto; padding:16px; }
      .dsm-toast { position:absolute; left:50%; top:58px; transform:translateX(-50%); z-index:20; border-radius:8px; border:.5px solid var(--dsw-alias-border-l1); background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); padding:6px 10px; box-shadow:0 6px 18px color-mix(in srgb, var(--dsw-alias-label-primary) 12%, transparent); font-size:14px; max-width:80%; pointer-events:none; }
      .dsm-toast.error { color:var(--dsw-alias-state-error-primary); }
      .dsm-status { padding:14px; color:var(--dsw-alias-label-secondary); }
      .dsm-modal-mask { position:fixed; inset:0; z-index:1000; display:flex; align-items:center; justify-content:center; background:var(--dsw-alias-bg-mask-1, color-mix(in srgb, var(--dsw-alias-bg-base) 50%, transparent)); }
      .dsm-modal { width:min(620px, calc(100vw - 32px)); max-height:min(82vh, 760px); display:flex; flex-direction:column; overflow:hidden; border-radius:14px; border:1px solid var(--dsm-line); background:var(--dsm-card); color:var(--dsw-alias-label-primary); box-shadow:0 1px 2px #0000000a, 0 12px 40px #0000001f; }
      .dsm-modal-head { display:flex; align-items:center; gap:8px; padding:11px 14px; border-bottom:.5px solid var(--dsw-alias-border-l1); font-weight:600; }
      .dsm-modal-head .dsm-grow { flex:1; }
      .dsm-modal-body { padding:12px 14px; overflow:auto; display:flex; flex-direction:column; gap:8px; font-size:15px; }
      .dsm-modal-foot { display:flex; justify-content:flex-end; gap:6px; padding:10px 14px; border-top:.5px solid var(--dsw-alias-border-l1); }
      .dsm-input { width:100%; box-sizing:border-box; padding:6px 8px; border-radius:6px; border:.5px solid var(--dsw-alias-border-l2); background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); font:inherit; font-size:15px; }
      .dsm-field { display:flex; flex-direction:column; gap:4px; font-size:14px; color:var(--dsw-alias-label-secondary); }
      .dsm-session-list, .dsm-msg-list { border:.5px solid var(--dsw-alias-border-l1); border-radius:8px; overflow:auto; }
      .dsm-session-list { max-height:210px; }
      .dsm-msg-list { max-height:240px; padding:4px; display:flex; flex-direction:column; gap:1px; }
      .dsm-list-row { display:flex; align-items:center; gap:8px; padding:6px 8px; border-radius:6px; cursor:pointer; border:.5px solid transparent; }
      .dsm-list-row:hover { background:var(--dsw-alias-interactive-bg-hover); }
      .dsm-list-row.is-active { background:var(--dsw-alias-state-business-tertiary); border-color:var(--dsw-alias-border-l2); }
      .dsm-list-main { flex:1; min-width:0; display:flex; flex-direction:column; gap:1px; }
      .dsm-list-title { font-size:14px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .dsm-list-sub { font-size:14px; color:var(--dsw-alias-label-tertiary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .dsm-msg-row { display:flex; align-items:flex-start; gap:6px; padding:4px 5px; border-radius:5px; cursor:pointer; }
      .dsm-msg-row:hover { background:var(--dsw-alias-interactive-bg-hover); }
      .dsm-msg-row input { margin-top:2px; }
      .dsm-msg-role { flex:none; font-size:14px; color:var(--dsw-alias-label-tertiary); width:26px; padding-top:2px; }
      .dsm-msg-text { flex:1; min-width:0; font-size:14px; line-height:1.45; color:var(--dsw-alias-label-secondary); display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; white-space:pre-wrap; word-break:break-word; }
      .dsm-msg-meta { flex:none; font-size:14px; color:var(--dsw-alias-label-tertiary); white-space:nowrap; padding-top:2px; }
      .dsm-rowbar { display:flex; align-items:center; gap:6px; flex-wrap:wrap; font-size:14px; color:var(--dsw-alias-label-tertiary); }
      .dsm-newmap-btn { display:inline-flex; align-items:center; gap:4px; border:.5px solid var(--dsw-alias-border-l2); background:var(--dsw-alias-button-floating-fill); color:var(--dsw-alias-label-primary); border-radius:6px; padding:4px 8px; font:inherit; font-size:14px; line-height:17px; cursor:pointer; margin-left:6px; white-space:nowrap; }
      .dsm-newmap-btn:hover { background:var(--dsw-alias-card-fill-hover); }
    `

    return {
      inject: ['slots', 'locale', 'layout', 'sidebarRightTabs', 'sidebarRight'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, STRINGS), 'mindmap: dictionaries')
        const T = ctx.locale.bind(NS)

        // The HOC in the sidebar asks the panel to open its new-map dialog.
        let openNewMapDialog = null
        let pendingNewMap = false
        let lastSelectedMapId = null
        function requestNewMap() {
          if (typeof openNewMapDialog === 'function') openNewMapDialog()
          else pendingNewMap = true
          try { ctx.layout.selectPanel(PANEL_ID) } catch { /* panel unavailable */ }
        }
        // The right-sidebar tab asks the global panel to show one map.
        let openMapInPanel = null
        let pendingMapSelection = null
        function requestOpenMap(mapId) {
          if (!mapId) return
          lastSelectedMapId = mapId
          if (typeof openMapInPanel === 'function') openMapInPanel(mapId)
          else pendingMapSelection = mapId
          try { ctx.layout.selectPanel(PANEL_ID) } catch { /* panel unavailable */ }
        }

        ctx.effect(() => {
          const style = document.createElement('style')
          style.dataset.plugin = 'dsh-mindmap'
          style.textContent = CSS
          document.head.appendChild(style)
          return () => { style.remove() }
        }, 'mindmap: styles')

        function useMapData(mapId) {
          const [data, setData] = useState(null)
          const [error, setError] = useState(null)
          const [loading, setLoading] = useState(true)
          const [nonce, setNonce] = useState(0)
          const refresh = useCallback(() => setNonce(value => value + 1), [])
          useEffect(() => {
            if (!mapId) { setData(null); setLoading(false); return undefined }
            let cancelled = false
            let timer = null
            let inFlight = false
            let rev = null
            const load = async () => {
              if (inFlight) return
              inFlight = true
              try {
                const suffix = rev !== null ? `?rev=${encodeURIComponent(rev)}` : ''
                const value = await api(`/maps/${encodeURIComponent(mapId)}${suffix}`)
                if (cancelled) return
                if (value && value.unchanged) { setError(null); return }
                rev = value?.updatedAt ?? null
                setData(value)
                setError(null)
              } catch (err) {
                if (!cancelled) setError(errorText(err))
              } finally {
                inFlight = false
                if (!cancelled) setLoading(false)
              }
            }
            const onVisible = () => { if (document.visibilityState !== 'hidden') void load() }
            load()
            timer = setInterval(() => { if (document.visibilityState !== 'hidden') void load() }, 1500)
            document.addEventListener('visibilitychange', onVisible)
            return () => {
              cancelled = true
              clearInterval(timer)
              document.removeEventListener('visibilitychange', onVisible)
            }
          }, [mapId, nonce])
          return { data, setData, error, loading, refresh }
        }

        function Btn({ children, onClick, title, disabled, primary, small, className, type }) {
          return h('button', {
            type: type || 'button',
            className: `dsm-btn${primary ? ' primary' : ''}${small ? ' small' : ''}${className ? ` ${className}` : ''}`,
            onClick, title, disabled, 'aria-label': title,
          }, children)
        }

        function Spinner({ label }) {
          return h('div', { className: 'dsm-status' }, label || T('loading'))
        }

        function Modal({ title, onClose, children, footer, width }) {
          useEffect(() => {
            const onKey = event => { if (event.key === 'Escape') onClose?.() }
            window.addEventListener('keydown', onKey)
            return () => window.removeEventListener('keydown', onKey)
          }, [onClose])
          return h('div', {
            className: 'dsm-modal-mask',
            onMouseDown: event => { if (event.target === event.currentTarget) onClose?.() },
          }, h('div', { className: 'dsm-modal', style: width ? { width } : undefined, role: 'dialog', 'aria-modal': true },
            h('div', { className: 'dsm-modal-head' }, h('span', { className: 'dsm-grow' }, title), h('button', { type: 'button', className: 'dsm-btn small', onClick: onClose, 'aria-label': T('close') }, '×')),
            h('div', { className: 'dsm-modal-body' }, children),
            footer ? h('div', { className: 'dsm-modal-foot' }, footer) : null,
          ))
        }

        function NameDialog({ title, label, initialValue = '', folders, folderLabel, initialFolderId = null, hint, onSubmit, onClose }) {
          const [name, setName] = useState(initialValue)
          const [folderId, setFolderId] = useState(initialFolderId ?? '')
          const [busy, setBusy] = useState(false)
          const [error, setError] = useState(null)
          const options = folders ? flattenFolders(folders) : []
          async function submit() {
            if (busy) return
            setBusy(true)
            setError(null)
            try {
              await onSubmit(name.trim(), folderId || null)
              onClose?.()
            } catch (err) {
              setError(errorText(err))
            } finally {
              setBusy(false)
            }
          }
          return h(Modal, {
            title,
            onClose,
            footer: [
              h(Btn, { key: 'cancel', onClick: onClose, disabled: busy }, T('cancel')),
              h(Btn, { key: 'ok', primary: true, onClick: submit, disabled: busy, type: 'submit' }, busy ? T('loading') : T('save')),
            ],
          },
            h('label', { className: 'dsm-field' }, label, h('input', { className: 'dsm-input', value: name, onChange: event => setName(event.target.value), autoFocus: true, onKeyDown: event => { if (event.key === 'Enter') submit() } })),
            folders ? h('div', { className: 'dsm-field' }, folderLabel || T('selectFolder'), h(MenuSelect, {
              className: 'is-full',
              value: folderId,
              title: folderLabel || T('selectFolder'),
              options: [{ value: '', label: T('rootFolder') }, ...options.map(option => ({ value: option.id, label: option.label }))],
              onChange: setFolderId,
            })) : null,
            hint ? h('div', { className: 'dsm-hint' }, hint) : null,
            error ? h('div', { className: 'dsm-hint', style: { color: 'var(--dsw-alias-state-error-primary)' } }, `${T('error')}${error}`) : null,
          )
        }

        function ConfirmDialog({ title, message, onConfirm, onClose }) {
          const [busy, setBusy] = useState(false)
          const [error, setError] = useState(null)
          async function run() {
            if (busy) return
            setBusy(true)
            try { await onConfirm(); onClose?.() } catch (err) { setError(errorText(err)) } finally { setBusy(false) }
          }
          return h(Modal, {
            title,
            onClose,
            footer: [
              h(Btn, { key: 'cancel', onClick: onClose, disabled: busy }, T('cancel')),
              h(Btn, { key: 'ok', primary: true, onClick: run, disabled: busy }, busy ? T('loading') : T('confirm')),
            ],
          },
            h('div', { className: 'dsm-hint' }, message),
            error ? h('div', { className: 'dsm-hint', style: { color: 'var(--dsw-alias-state-error-primary)' } }, error) : null,
          )
        }

        function MaterialDialog({ mapId, onClose, onDone }) {
          const [kind, setKind] = useState('note')
          const [name, setName] = useState('')
          const [text, setText] = useState('')
          const [file, setFile] = useState(null)
          const [busy, setBusy] = useState(false)
          const [error, setError] = useState(null)
          const canSave = kind === 'note' ? text.trim().length > 0 : Boolean(file)
          function changeKind(value) {
            setKind(value)
            setFile(null)
            setError(null)
          }
          async function pickFile(event) {
            const chosen = event.target.files && event.target.files[0]
            setError(null)
            if (!chosen) { setFile(null); return }
            try {
              if (kind === 'image') {
                if (!/^image\/(png|jpeg|webp|gif)$/i.test(chosen.type || '')) throw new Error(T('materialImageOnly'))
                const dataUrl = await new Promise((resolve, reject) => {
                  const reader = new FileReader()
                  reader.onload = () => resolve(String(reader.result))
                  reader.onerror = () => reject(reader.error || new Error('read failed'))
                  reader.readAsDataURL(chosen)
                })
                setFile({ name: chosen.name, mime: chosen.type || null, size: chosen.size, dataUrl })
              } else {
                const content = (await chosen.text()).slice(0, 200000)
                setFile({ name: chosen.name, mime: chosen.type || null, size: chosen.size, text: content })
              }
            } catch (err) {
              setFile(null)
              setError(errorText(err))
            }
          }
          async function submit() {
            if (busy || !canSave) return
            setBusy(true)
            setError(null)
            try {
              const title = name.trim()
              let body
              if (kind === 'note') body = { kind: 'note', name: title || T('materialNote'), text }
              else if (kind === 'file') body = { kind: 'file', name: title || file.name, text: file.text || '', mime: file.mime, size: file.size }
              else body = { kind: 'image', name: title || file.name, dataUrl: file.dataUrl }
              await api(`/maps/${encodeURIComponent(mapId)}/materials`, { method: 'POST', body: JSON.stringify(body) })
              onDone?.()
              onClose?.()
            } catch (err) {
              setError(errorText(err))
            } finally {
              setBusy(false)
            }
          }
          return h(Modal, {
            title: T('addMaterial'),
            onClose,
            footer: [
              h(Btn, { key: 'cancel', onClick: onClose, disabled: busy }, T('cancel')),
              h(Btn, { key: 'save', primary: true, onClick: submit, disabled: busy || !canSave }, busy ? T('loading') : T('save')),
            ],
          },
            h('div', { className: 'dsm-field' }, T('materialKind'),
              h(MenuSelect, {
                className: 'is-full',
                value: kind,
                title: T('materialKind'),
                options: [
                  { value: 'note', label: T('materialNote') },
                  { value: 'file', label: T('materialTextFile') },
                  { value: 'image', label: T('materialImage') },
                ],
                onChange: changeKind,
              }),
            ),
            h('label', { className: 'dsm-field' }, T('materialTitle'),
              h('input', { className: 'dsm-input', value: name, onChange: event => setName(event.target.value), autoFocus: true }),
            ),
            kind === 'note'
              ? h('label', { className: 'dsm-field' }, T('materialText'),
                  h('textarea', { className: 'dsm-input', rows: 6, value: text, onChange: event => setText(event.target.value), style: { resize: 'vertical', minHeight: 110 } }),
                )
              : h('label', { className: 'dsm-field' }, T('chooseFile'),
                  h('input', { type: 'file', accept: kind === 'image' ? 'image/png,image/jpeg,image/webp,image/gif' : 'text/*,.txt,.md,.json,.csv,.log,.yaml,.yml,.xml,.html,.js,.ts,.py,.css', onChange: pickFile }),
                ),
            file && kind !== 'note' ? h('div', { className: 'dsm-hint' }, `${file.name} · ${file.mime || ''} · ${file.size} bytes`) : null,
            h('div', { className: 'dsm-hint' }, T('materialHint')),
            error ? h('div', { className: 'dsm-hint', style: { color: 'var(--dsw-alias-state-error-primary)' } }, `${T('error')}${error}`) : null,
          )
        }

        function SessionPickerDialog({ title, onPick, onClose }) {
          const [sessions, setSessions] = useState(null)
          const [query, setQuery] = useState('')
          const [error, setError] = useState(null)
          const [busy, setBusy] = useState(null)
          useEffect(() => {
            let cancelled = false
            api('/sessions').then(value => { if (!cancelled) setSessions(value.items || []) }).catch(err => { if (!cancelled) setError(errorText(err)) })
            return () => { cancelled = true }
          }, [])
          const filtered = (sessions || []).filter(item => {
            const q = query.trim().toLowerCase()
            if (!q) return true
            return String(item.title || '').toLowerCase().includes(q) || String(item.cwd || '').toLowerCase().includes(q) || String(item.id).toLowerCase().includes(q)
          })
          async function pick(session) {
            if (busy) return
            setBusy(session.id)
            setError(null)
            try { await onPick(session); onClose?.() } catch (err) { setError(errorText(err)) } finally { setBusy(null) }
          }
          return h(Modal, { title, onClose, footer: h(Btn, { onClick: onClose }, T('close')) },
            h('input', { className: 'dsm-input', placeholder: T('searchSessions'), value: query, onChange: event => setQuery(event.target.value), autoFocus: true }),
            error ? h('div', { className: 'dsm-hint', style: { color: 'var(--dsw-alias-state-error-primary)' } }, error) : null,
            h('div', { className: 'dsm-session-list' },
              sessions === null ? h(Spinner) : filtered.length === 0 ? h('div', { className: 'dsm-status' }, T('noSessions')) : filtered.map(session => h('div', {
                key: session.id,
                className: `dsm-list-row${busy === session.id ? ' is-active' : ''}`,
                onClick: () => pick(session),
                role: 'button', tabIndex: 0,
                onKeyDown: event => { if (event.key === 'Enter') pick(session) },
              },
                h('div', { className: 'dsm-list-main' },
                  h('span', { className: 'dsm-list-title' }, session.title || session.id),
                  h('span', { className: 'dsm-list-sub' }, `${session.cwd || ''}  ·  ${shortId(session.id)}`),
                ),
                session.blank ? h('span', { className: 'dsm-badge' }, T('blankSession')) : null,
              )),
            ),
          )
        }

        async function submitImport(mapId, sessionId, seqs) {
          return api(`/maps/${encodeURIComponent(mapId)}/import`, { method: 'POST', body: JSON.stringify({ sessionId, seqs }) })
        }

        function ImportDialog({ mapId, onClose, onDone }) {
          const [sessions, setSessions] = useState(null)
          const [sessionId, setSessionId] = useState(null)
          const [messages, setMessages] = useState(null)
          const [checked, setChecked] = useState(new Set())
          const [includeCompacted, setIncludeCompacted] = useState(false)
          const [query, setQuery] = useState('')
          const [loadingMessages, setLoadingMessages] = useState(false)
          const [error, setError] = useState(null)
          const [busy, setBusy] = useState(false)
          useEffect(() => {
            let cancelled = false
            api('/sessions').then(value => { if (!cancelled) setSessions(value.items || []) }).catch(err => { if (!cancelled) setError(errorText(err)) })
            return () => { cancelled = true }
          }, [])
          const filteredSessions = (sessions || []).filter(item => {
            const q = query.trim().toLowerCase()
            if (!q) return true
            return String(item.title || '').toLowerCase().includes(q) || String(item.cwd || '').toLowerCase().includes(q) || String(item.id).toLowerCase().includes(q)
          })
          async function chooseSession(id) {
            setSessionId(id)
            setMessages(null)
            setChecked(new Set())
            setError(null)
            setLoadingMessages(true)
            try {
              const value = await api(`/sessions/${encodeURIComponent(id)}/messages`)
              setMessages(value.messages || [])
              setChecked(new Set((value.messages || []).filter(item => !item.compacted).map(item => item.seq)))
            } catch (err) {
              setError(errorText(err))
            } finally {
              setLoadingMessages(false)
            }
          }
          const listed = (messages || []).filter(item => includeCompacted || !item.compacted)
          const canImport = sessionId && checked.size > 0 && !busy
          function toggle(seq) {
            setChecked(prev => {
              const next = new Set(prev)
              if (next.has(seq)) next.delete(seq)
              else next.add(seq)
              return next
            })
          }
          function selectVisible() {
            setChecked(new Set(listed.map(item => item.seq)))
          }
          async function doImport() {
            if (!canImport) return
            setBusy(true)
            setError(null)
            try {
              const seqs = (messages || []).filter(item => checked.has(item.seq) && (includeCompacted || !item.compacted)).map(item => item.seq)
              if (seqs.length === 0) throw new Error(T('noMessages'))
              await submitImport(mapId, sessionId, seqs)
              onDone?.()
              onClose?.()
            } catch (err) {
              setError(errorText(err))
            } finally {
              setBusy(false)
            }
          }
          const footer = [
            h(Btn, { key: 'cancel', onClick: onClose, disabled: busy }, T('cancel')),
            h(Btn, { key: 'import', primary: true, onClick: doImport, disabled: !canImport }, busy ? T('loading') : T('importSelected')),
          ]
          const sessionRows = filteredSessions.map(session => h('div', {
            key: session.id,
            className: `dsm-list-row${sessionId === session.id ? ' is-active' : ''}`,
            onClick: () => chooseSession(session.id),
            role: 'button',
            tabIndex: 0,
          },
            h('div', { className: 'dsm-list-main' },
              h('span', { className: 'dsm-list-title' }, session.title || session.id),
              h('span', { className: 'dsm-list-sub' }, `${session.cwd || ''}  ·  ${shortId(session.id)}`),
            ),
          ))
          let sessionListBody
          if (sessions === null) sessionListBody = h(Spinner)
          else if (filteredSessions.length === 0) sessionListBody = h('div', { className: 'dsm-status' }, T('noSessions'))
          else sessionListBody = sessionRows
          const sessionList = h('div', { className: 'dsm-session-list' }, sessionListBody)

          const messageRows = listed.map(item => h('label', {
            key: item.seq,
            className: 'dsm-msg-row',
          },
            h('input', { type: 'checkbox', checked: checked.has(item.seq), onChange: () => toggle(item.seq) }),
            h('span', { className: 'dsm-msg-role' }, item.role === 'assistant' ? T('assistantRole') : T('userRole')),
            h('span', { className: 'dsm-msg-text' }, item.preview || T('historyEmpty')),
            h('span', { className: 'dsm-msg-meta' }, `${item.compacted ? `${T('compacted')} · ` : ''}≈ ${formatTokens(item.tokens)} tok · #${item.seq}`),
          ))
          let messageList = null
          if (sessionId) {
            let messageBody
            if (loadingMessages) messageBody = h(Spinner)
            else if (listed.length === 0) messageBody = h('div', { className: 'dsm-status' }, T('noMessages'))
            else messageBody = messageRows
            messageList = h('div', { className: 'dsm-msg-list' }, messageBody)
          }

          const listToolbar = sessionId ? h('div', { className: 'dsm-rowbar' },
            h('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '4px' } },
              h('input', { type: 'checkbox', checked: includeCompacted, onChange: event => setIncludeCompacted(event.target.checked) }),
              T('showCompactedOriginals'),
            ),
            h(Btn, { small: true, onClick: selectVisible }, T('selectVisible')),
            h(Btn, { small: true, onClick: () => setChecked(new Set()) }, T('clearSelection')),
            h('span', { className: 'dsm-grow' }),
            h('span', null, `${checked.size}`),
          ) : null

          return h(Modal, {
            title: T('importHistory'), onClose, width: '720px',
            footer,
          },
            error ? h('div', { className: 'dsm-hint', style: { color: 'var(--dsw-alias-state-error-primary)' } }, error) : null,
            h('div', { className: 'dsm-field' }, T('selectSession')),
            h('input', { className: 'dsm-input', placeholder: T('searchSessions'), value: query, onChange: event => setQuery(event.target.value) }),
            sessionList,
            listToolbar,
            messageList,
          )
        }

        function MapView({ mapId, compact, fullscreen, toggleFullscreen, onLibraryChange, onOpenPanel, hideComposer }) {
          const { data: map, error: mapError, loading, refresh } = useMapData(mapId)
          const dotsId = useMemo(() => `dsm-dots-${Math.random().toString(36).slice(2, 9)}`, [])
          const [selectedId, setSelectedId] = useState(null)
          const [details, setDetails] = useState({})
          const [pinnedCards, setPinnedCards] = useState([])
          const [inspectorOffset, setInspectorOffset] = useState(null)
          const [expandedInfo, setExpandedInfo] = useState({})
          const [contextIds, setContextIds] = useState([])
          const [target, setTarget] = useState(null)
          // No bottom composer anymore: the ask box lives inside its anchor node.
          const bottomPad = 28
          const [drafts, setDrafts] = useState(() => {
            try {
              const raw = window.localStorage.getItem(`dsh-mindmap:drafts:${mapId}`)
              const parsed = raw ? JSON.parse(raw) : null
              return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
            } catch { return {} }
          })
          const text = selectedId ? (drafts[selectedId] || '') : ''
          const [streaming, setStreaming] = useState(false)
          const [mainBusy, setMainBusy] = useState(false)
          const [streamText, setStreamText] = useState('')
          const [notice, setNotice] = useState(null)
          const [dialog, setDialog] = useState(null)
          const [models, setModels] = useState([])
          const [modelId, setModelId] = useState('')
          const [view, setView] = useState({ x: 40, y: 64, scale: 1 })
          const [size, setSize] = useState({ w: 0, h: 0 })
          const [toolbarH, setToolbarH] = useState(0)
          const [panning, setPanning] = useState(false)
          const [nodePositions, setNodePositions] = useState({})
          const [resizeOverrides, setResizeOverrides] = useState({})
          const [selectedEdgeKey, setSelectedEdgeKey] = useState(null)
          const [collapsedOverrides, setCollapsedOverrides] = useState({})
          const [edgeDrag, setEdgeDrag] = useState(null)
          const [connectDrag, setConnectDrag] = useState(null)
          const [smooth, setSmooth] = useState(false)
          const [locatorHover, setLocatorHover] = useState(null)
          const containerRef = useRef(null)
          const toolbarRef = useRef(null)
          const fittedRef = useRef(null)
          const touchedRef = useRef(false)
          const noticeTimer = useRef(null)
          const dragRef = useRef(null)
          const nodeDragRef = useRef(null)
          const justDraggedRef = useRef(null)
          const minimapDragRef = useRef(null)
          const minimapRef = useRef(null)
          const smoothTimer = useRef(null)
          const abortRef = useRef(null)
          const connectRef = useRef(null)
          const askInputRef = useRef(null)
          const resizeRef = useRef(null)
          const inspectorRef = useRef(null)
          const inspectorDragRef = useRef(null)
          const pinDragRef = useRef(null)
          const detailLoadingRef = useRef(new Set())

          function resolveNodeSize(id) {
            const override = resizeOverrides[id]
            if (override && Number.isFinite(override.w) && Number.isFinite(override.h)) return override
            const stored = map?.nodes?.[id]?.dims
            if (stored && Number.isFinite(stored.w) && Number.isFinite(stored.h)) {
              return { w: clamp(stored.w, NODE_MIN_W, NODE_MAX_W), h: clamp(stored.h, NODE_MIN_H, NODE_MAX_H) }
            }
            return { w: NODE_W, h: NODE_H }
          }

          // Keep drafts per node: typing in one node's ask box must not follow
          // you to another node, and a draft stays when you leave.
          function setText(value) {
            if (!selectedId) return
            setDrafts(prev => {
              if ((prev[selectedId] || '') === value) return prev
              const next = { ...prev }
              if (value) next[selectedId] = value
              else delete next[selectedId]
              return next
            })
          }
          function clearDraft(nodeId) {
            if (!nodeId) return
            setDrafts(prev => {
              if (!Object.prototype.hasOwnProperty.call(prev, nodeId)) return prev
              const next = { ...prev }
              delete next[nodeId]
              return next
            })
          }

          useEffect(() => {
            const input = askInputRef.current
            if (!input) return
            input.style.height = 'auto'
            input.style.height = `${input.scrollHeight + 2}px`
          }, [text, selectedId, smooth, view.scale])

          // Drafts survive leaving the map / reloading the page.
          useEffect(() => {
            try {
              const key = `dsh-mindmap:drafts:${mapId}`
              const clean = {}
              for (const [id, value] of Object.entries(drafts)) {
                if (typeof value === 'string' && value.trim()) clean[id] = value
              }
              if (Object.keys(clean).length > 0) window.localStorage.setItem(key, JSON.stringify(clean))
              else window.localStorage.removeItem(key)
            } catch { /* ignore storage failures */ }
          }, [drafts, mapId])

          const notify = useCallback((message, tone = 'info') => {
            setNotice({ text: message, tone })
            if (noticeTimer.current) clearTimeout(noticeTimer.current)
            noticeTimer.current = setTimeout(() => setNotice(null), 5000)
          }, [])

          function animateView(duration = 320) {
            setSmooth(true)
            if (smoothTimer.current) clearTimeout(smoothTimer.current)
            smoothTimer.current = setTimeout(() => { smoothTimer.current = null; setSmooth(false) }, duration)
          }

          function stopSmooth() {
            if (smoothTimer.current) { clearTimeout(smoothTimer.current); smoothTimer.current = null }
            setSmooth(false)
          }

          useEffect(() => () => {
            if (noticeTimer.current) clearTimeout(noticeTimer.current)
            if (smoothTimer.current) clearTimeout(smoothTimer.current)
            if (abortRef.current) abortRef.current.abort()
          }, [])

          useEffect(() => {
            let cancelled = false
            api('/models').then(value => {
              if (cancelled) return
              const list = value.models || []
              setModels(list)
              const def = value.default
              if (def) setModelId(`${def.provider}/${def.model}`)
              else if (list.length > 0) setModelId(`${list[0].provider}/${list[0].model}`)
            }).catch(() => {})
            return () => { cancelled = true }
          }, [])

          useEffect(() => {
            if (!map) return
            setTarget(prev => {
              if (prev?.kind === 'main' && map.mainlineSessionId) return prev
              if (prev?.kind === 'thread' && map.threads?.[prev.threadId]?.kind === 'virtual') return prev
              if (map.mainlineSessionId) return { kind: 'main' }
              const first = Object.values(map.threads || {}).find(thread => thread.kind === 'virtual')
              return first ? { kind: 'thread', threadId: first.id } : null
            })
            setContextIds(prev => prev.filter(id => Boolean(map.nodes?.[id])))
            setSelectedId(prev => (prev && map.nodes?.[prev] ? prev : null))
          }, [map])

          const ensureDetail = useCallback(nodeId => {
            if (!nodeId || details[nodeId] || detailLoadingRef.current.has(nodeId)) return
            detailLoadingRef.current.add(nodeId)
            api(`/maps/${encodeURIComponent(mapId)}/nodes/${encodeURIComponent(nodeId)}`)
              .then(value => { setDetails(prev => ({ ...prev, [nodeId]: value })) })
              .catch(() => {})
              .finally(() => { detailLoadingRef.current.delete(nodeId) })
          }, [details, mapId])
          useEffect(() => {
            if (selectedId && map) ensureDetail(selectedId)
          }, [selectedId, map && map.id, ensureDetail])
          useEffect(() => {
            if (!map) return
            for (const card of pinnedCards) ensureDetail(card.nodeId)
          }, [pinnedCards, map && map.id, ensureDetail])

          const layout = useMemo(() => (map ? computeLayout(map, nodePositions, resolveNodeSize) : { positions: {}, edges: [], lanes: 0 }), [map, nodePositions, resizeOverrides])
          const anchors = useMemo(() => computeEdgeAnchors(layout.positions, layout.edges, resolveNodeSize), [layout, resizeOverrides])
          const handlesByNode = useMemo(() => {
            const byNode = new Map()
            for (const edge of layout.edges) {
              const a = anchors.get(edgeKey(edge))
              if (!a) continue
              const add = (nid, slot, pt) => {
                let rec = byNode.get(nid)
                if (!rec) { rec = { incoming: [], outgoing: [] }; byNode.set(nid, rec) }
                rec[slot].push({ x: pt.x, y: pt.y, edge })
              }
              if (a.source) add(edge.from, 'outgoing', a.source)
              if (a.target) add(edge.to, 'incoming', a.target)
            }
            return byNode
          }, [layout, anchors])
          const nodeCount = map ? Object.keys(map.nodes || {}).length : 0
          // Minimap node rectangles live in world coordinates inside a scaled
          // group, so panning only updates one transform instead of rebuilding
          // every tiny rect for large maps.
          const minimapNodes = useMemo(() => {
            if (!map) return []
            const list = []
            for (const id of Object.keys(layout.positions)) {
              const node = map.nodes?.[id]
              const p = layout.positions[id]
              if (!node || !p) continue
              const size = resolveNodeSize(id)
              const kindClass = node.kind === 'main' ? ' dsm-mm-main' : node.kind === 'imported' ? ' dsm-mm-imported' : node.kind === 'material' ? (node.role === 'note' ? ' dsm-mm-note' : ' dsm-mm-file') : node.kind === 'virtual' ? ' dsm-mm-virtual' : ''
              list.push(h('rect', { key: id, className: `dsm-mm-node${kindClass}`, x: p.x, y: p.y, width: Math.max(1, size.w), height: Math.max(1, size.h), rx: 3 }))
            }
            return list
          }, [map, layout, resizeOverrides])
          // Active inspector placement: measured once per selection and docked
          // next to its node; after that it follows the node with the same offset.
          useEffect(() => {
            if (!selectedId || !map?.nodes?.[selectedId]) {
              setInspectorOffset(prev => (prev ? null : prev))
              return
            }
            if (inspectorOffset?.nodeId === selectedId && inspectorOffset.manual) return
            const el = inspectorRef.current
            if (!el) return
            const offset = computeInspectorOffset(selectedId, el.offsetWidth, el.offsetHeight)
            setInspectorOffset(prev => {
              if (prev?.nodeId === selectedId && prev.manual) return prev
              if (prev?.nodeId === selectedId && prev.x === offset.x && prev.y === offset.y) return prev
              return { nodeId: selectedId, x: offset.x, y: offset.y, manual: false }
            })
          }, [selectedId, inspectorOffset, map && map.id, layout, view.scale, size.w, size.h, toolbarH])

          useEffect(() => {
            if (!map) return
            setNodePositions(prev => {
              let changed = false
              const next = {}
              for (const [id, position] of Object.entries(prev)) {
                const stored = map.nodes?.[id]?.position
                if (!map.nodes?.[id] || (stored && stored.x === position.x && stored.y === position.y)) { changed = true; continue }
                next[id] = position
              }
              return changed ? next : prev
            })
          }, [map])

          useEffect(() => {
            const element = containerRef.current
            if (!element) return undefined
            const update = () => {
              const rect = element.getBoundingClientRect()
              setSize({ w: rect.width, h: rect.height })
            }
            update()
            const observer = new ResizeObserver(update)
            observer.observe(element)
            return () => observer.disconnect()
          }, [map && map.id])

          useEffect(() => {
            const element = toolbarRef.current
            if (!element) return undefined
            const update = () => setToolbarH(Math.ceil(element.getBoundingClientRect().height))
            update()
            const observer = new ResizeObserver(update)
            observer.observe(element)
            return () => observer.disconnect()
          }, [map && map.id])

          function fitTo(ids, minScale = 0.12) {
            if (!size.w || !size.h) return
            const bounds = boundsOf(layout.positions, ids, resolveNodeSize)
            if (!bounds) return
            const pad = compact ? 34 : 64
            const top = toolbarH + 14
            const bottom = bottomPad
            const availW = Math.max(80, size.w - pad * 2)
            const availH = Math.max(80, size.h - top - bottom)
            const bw = Math.max(1, bounds.maxX - bounds.minX)
            const bh = Math.max(1, bounds.maxY - bounds.minY)
            const scale = clamp(Math.min(availW / bw, availH / bh), minScale, compact ? 1.1 : 1.35)
            const fitsW = bw * scale <= availW
            const fitsH = bh * scale <= availH
            touchedRef.current = false
            animateView()
            setView({
              scale,
              x: (fitsW ? pad + (availW - bw * scale) / 2 : pad) - bounds.minX * scale,
              y: (fitsH ? top + (availH - bh * scale) / 2 : top) - bounds.minY * scale,
            })
          }

          useEffect(() => {
            if (!map || !size.w || !size.h || !toolbarH) return
            const ids = Object.keys(layout.positions)
            if (fittedRef.current !== map.id) {
              fittedRef.current = map.id
              touchedRef.current = false
              if (ids.length > 0) fitTo(ids, 0.22)
              else setView({ x: 40, y: 64, scale: 1 })
              return
            }
            if (touchedRef.current) return
            if (ids.length > 0) fitTo(ids, 0.12)
          }, [map && map.id, size.w, size.h, toolbarH])

          useEffect(() => {
            const element = containerRef.current
            if (!element) return undefined
            const onWheel = event => {
              if (event.target && event.target.closest && event.target.closest('.dsm-inline-ask, .dsm-menu')) return
              event.preventDefault()
              stopSmooth()
              touchedRef.current = true
              const rect = element.getBoundingClientRect()
              const mx = event.clientX - rect.left
              const my = event.clientY - rect.top
              if (event.shiftKey && !event.ctrlKey && !event.metaKey) {
                // Shift + wheel pans horizontally (deltaX when present, else deltaY).
                const horizontal = event.deltaX || event.deltaY
                setView(prev => ({ ...prev, x: prev.x - horizontal }))
                return
              }
              if (!event.deltaY && event.deltaX) {
                // Horizontal trackpad scroll pans instead of zooming nowhere.
                setView(prev => ({ ...prev, x: prev.x - event.deltaX }))
                return
              }
              // Plain wheel (and Ctrl/Meta + wheel) zooms around the pointer.
              setView(prev => {
                const factor = Math.exp(-event.deltaY * 0.0015)
                const scale = clamp(prev.scale * factor, 0.2, 2.5)
                const wx = (mx - prev.x) / prev.scale
                const wy = (my - prev.y) / prev.scale
                return { scale, x: mx - wx * scale, y: my - wy * scale }
              })
            }
            element.addEventListener('wheel', onWheel, { passive: false })
            return () => element.removeEventListener('wheel', onWheel)
          }, [mapId, map && map.id])

          function onPointerDown(event) {
            if (event.button !== 0) return
            if (event.target.closest && event.target.closest('.dsm-overlay, .dsm-node, .dsm-minimap')) return
            if (event.target.closest && event.target.closest('button, input, textarea, select, a, label')) return
            event.preventDefault()
            clearSelection()
            setSelectedId(null)
            setSelectedEdgeKey(null)
            stopSmooth()
            touchedRef.current = true
            dragRef.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, viewX: view.x, viewY: view.y }
            setPanning(true)
            if (event.currentTarget.setPointerCapture) event.currentTarget.setPointerCapture(event.pointerId)
          }

          function onPointerMove(event) {
            const drag = dragRef.current
            if (!drag || drag.pointerId !== event.pointerId) return
            setView(prev => ({ ...prev, x: drag.viewX + (event.clientX - drag.startX), y: drag.viewY + (event.clientY - drag.startY) }))
          }

          function onPointerUp(event) {
            if (dragRef.current?.pointerId === event.pointerId) {
              dragRef.current = null
              setPanning(false)
            }
          }

          function clientToWorld(clientX, clientY) {
            const rect = containerRef.current?.getBoundingClientRect()
            if (!rect) return { x: 0, y: 0 }
            return { x: (clientX - rect.left - view.x) / view.scale, y: (clientY - rect.top - view.y) / view.scale }
          }

          function onNodePointerDown(event, nodeId) {
            event.stopPropagation()
            if (event.button !== 0) return
            event.preventDefault()
            clearSelection()
            // Select on press so dragging also lights up the incoming path.
            setSelectedId(nodeId)
            setSelectedEdgeKey(null)
            const p = layout.positions[nodeId]
            if (!p) return
            nodeDragRef.current = {
              pointerId: event.pointerId,
              nodeId,
              startX: event.clientX,
              startY: event.clientY,
              originX: p.x,
              originY: p.y,
              scale: view.scale,
              moved: false,
            }
            try { event.currentTarget.setPointerCapture?.(event.pointerId) } catch { /* ignore */ }
          }

          function onNodePointerMove(event, nodeId) {
            const drag = nodeDragRef.current
            if (!drag || drag.pointerId !== event.pointerId || drag.nodeId !== nodeId) return
            const dx = event.clientX - drag.startX
            const dy = event.clientY - drag.startY
            if (!drag.moved && Math.hypot(dx, dy) < 4) return
            drag.moved = true
            event.stopPropagation()
            setNodePositions(prev => ({
              ...prev,
              [nodeId]: { x: Math.round(drag.originX + dx / drag.scale), y: Math.round(drag.originY + dy / drag.scale) },
            }))
          }

          function onNodePointerUp(event, nodeId) {
            const drag = nodeDragRef.current
            if (!drag || drag.pointerId !== event.pointerId || drag.nodeId !== nodeId) return
            nodeDragRef.current = null
            try { event.currentTarget.releasePointerCapture?.(event.pointerId) } catch { /* ignore */ }
            if (!drag.moved) return
            event.stopPropagation()
            justDraggedRef.current = { nodeId, at: Date.now() }
            const x = Math.round(drag.originX + (event.clientX - drag.startX) / drag.scale)
            const y = Math.round(drag.originY + (event.clientY - drag.startY) / drag.scale)
            setNodePositions(prev => ({ ...prev, [nodeId]: { x, y } }))
            api(`/maps/${encodeURIComponent(mapId)}/nodes/${encodeURIComponent(nodeId)}/position`, {
              method: 'PATCH',
              body: JSON.stringify({ x, y }),
            }).then(() => { refresh() }).catch(err => {
              setNodePositions(prev => { const next = { ...prev }; delete next[nodeId]; return next })
              notify(`${T('error')}${errorText(err)}`, 'error')
            })
          }

          function startEdgeDrag(event, edge, end) {
            event.stopPropagation()
            event.preventDefault()
            clearSelection()
            const from = layout.positions[edge.from]
            const to = layout.positions[edge.to]
            if (!from || !to) return
            const fromSize = resolveNodeSize(edge.from)
            const toSize = resolveNodeSize(edge.to)
            const key = edgeKey(edge)
            const pointerId = event.pointerId
            const anchor = anchors.get(key)
            const fixed = end === 'source'
              ? (anchor?.target || { x: to.x + toSize.w / 2, y: to.y })
              : (anchor?.source || { x: from.x + fromSize.w / 2, y: from.y + fromSize.h })
            const startWorld = clientToWorld(event.clientX, event.clientY)
            setSelectedEdgeKey(key)
            setEdgeDrag({ key, end, fixedX: fixed.x, fixedY: fixed.y, x: startWorld.x, y: startWorld.y })
            const move = ev => {
              if (ev.pointerId !== pointerId) return
              const p = clientToWorld(ev.clientX, ev.clientY)
              setEdgeDrag(prev => (prev ? { ...prev, x: p.x, y: p.y } : prev))
            }
            const finish = ev => {
              if (ev.pointerId !== pointerId) return
              window.removeEventListener('pointermove', move)
              window.removeEventListener('pointerup', finish)
              window.removeEventListener('pointercancel', finish)
              setEdgeDrag(null)
              const element = document.elementFromPoint(ev.clientX, ev.clientY)
              const nodeElement = element && element.closest ? element.closest('[data-node-id]') : null
              const dropId = nodeElement ? nodeElement.getAttribute('data-node-id') : null
              if (!dropId || dropId === edge.from || dropId === edge.to) return
              api(`/maps/${encodeURIComponent(mapId)}/rewire`, {
                method: 'POST',
                body: JSON.stringify({ kind: edge.type, threadId: edge.threadId, end, from: edge.from, to: edge.to, nodeId: dropId }),
              }).then(() => { refresh(); notify(T('edgeRewired')) })
                .catch(err => notify(`${T('error')}${errorText(err)}`, 'error'))
            }
            window.addEventListener('pointermove', move)
            window.addEventListener('pointerup', finish)
            window.addEventListener('pointercancel', finish)
          }

          function zoomAt(clientX, clientY, factor, animated = true) {
            const rect = containerRef.current?.getBoundingClientRect()
            if (!rect) return
            const mx = clientX - rect.left
            const my = clientY - rect.top
            touchedRef.current = true
            if (animated) animateView()
            else stopSmooth()
            setView(prev => {
              const scale = clamp(prev.scale * factor, 0.2, 2.5)
              const wx = (mx - prev.x) / prev.scale
              const wy = (my - prev.y) / prev.scale
              return { scale, x: mx - wx * scale, y: my - wy * scale }
            })
          }

          function zoomBy(factor) {
            const rect = containerRef.current?.getBoundingClientRect()
            if (rect) zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, factor, true)
          }

          function centerOnNode(nodeId, zoomIn = false) {
            const p = layout.positions[nodeId]
            if (!p) return
            const nodeSize = resolveNodeSize(nodeId)
            touchedRef.current = true
            animateView()
            setView(prev => {
              const scale = zoomIn ? clamp(Math.max(prev.scale, 0.85), 0.2, 1.5) : prev.scale
              return { scale, x: size.w / 2 - (p.x + nodeSize.w / 2) * scale, y: size.h / 2 - (p.y + nodeSize.h / 2) * scale }
            })
          }

          function focusNode(nodeId) {
            const p = layout.positions[nodeId]
            if (!p) return
            const nodeSize = resolveNodeSize(nodeId)
            touchedRef.current = true
            animateView()
            const scale = clamp(Math.max(view.scale, 0.85), 0.2, 1.5)
            setView({ scale, x: size.w / 2 - (p.x + nodeSize.w / 2) * scale, y: size.h / 2 - (p.y + nodeSize.h / 2) * scale })
          }

          function onCanvasDoubleClick(event) {
            if (event.target.closest && event.target.closest('.dsm-overlay, .dsm-snode, .dsm-minimap')) return
            if (event.target.closest && event.target.closest('button, input, textarea, select, a, label')) return
            zoomAt(event.clientX, event.clientY, 1.35, true)
          }

          function onNodeResizePointerDown(event, nodeId) {
            if (event.button !== 0) return
            event.stopPropagation()
            event.preventDefault()
            const current = resolveNodeSize(nodeId)
            resizeRef.current = {
              pointerId: event.pointerId,
              nodeId,
              startX: event.clientX,
              startY: event.clientY,
              startW: current.w,
              startH: current.h,
              w: current.w,
              h: current.h,
            }
            setSelectedId(nodeId)
            setSelectedEdgeKey(null)
            try { event.currentTarget.setPointerCapture?.(event.pointerId) } catch { /* ignore */ }
          }

          function onNodeResizePointerMove(event) {
            const drag = resizeRef.current
            if (!drag || drag.pointerId !== event.pointerId) return
            event.stopPropagation()
            const w = clamp(drag.startW + (event.clientX - drag.startX) / view.scale, NODE_MIN_W, NODE_MAX_W)
            const h = clamp(drag.startH + (event.clientY - drag.startY) / view.scale, NODE_MIN_H, NODE_MAX_H)
            drag.w = w
            drag.h = h
            setResizeOverrides(prev => ({ ...prev, [drag.nodeId]: { w: Math.round(w), h: Math.round(h) } }))
          }

          function onNodeResizePointerUp(event) {
            const drag = resizeRef.current
            if (!drag || drag.pointerId !== event.pointerId) return
            event.stopPropagation()
            resizeRef.current = null
            try { event.currentTarget.releasePointerCapture?.(event.pointerId) } catch { /* ignore */ }
            const w = Math.round(clamp(drag.w, NODE_MIN_W, NODE_MAX_W))
            const h = Math.round(clamp(drag.h, NODE_MIN_H, NODE_MAX_H))
            setResizeOverrides(prev => ({ ...prev, [drag.nodeId]: { w, h } }))
            api(`/maps/${encodeURIComponent(mapId)}/nodes/${encodeURIComponent(drag.nodeId)}/size`, {
              method: 'PATCH',
              body: JSON.stringify({ w, h }),
            }).then(() => { refresh() }).catch(err => {
              setResizeOverrides(prev => {
                const next = { ...prev }
                delete next[drag.nodeId]
                return next
              })
              notify(`${T('error')}${errorText(err)}`, 'error')
            })
          }

          function toggleCollapsed(nodeId) {
            const node = map?.nodes?.[nodeId]
            if (!node) return
            const current = Object.prototype.hasOwnProperty.call(collapsedOverrides, nodeId)
              ? collapsedOverrides[nodeId] === true
              : node.collapsed === true
            const next = !current
            setCollapsedOverrides(prev => ({ ...prev, [nodeId]: next }))
            api(`/maps/${encodeURIComponent(mapId)}/nodes/${encodeURIComponent(nodeId)}/state`, {
              method: 'PATCH',
              body: JSON.stringify({ collapsed: next }),
            }).then(() => { refresh() }).catch(err => {
              setCollapsedOverrides(prev => { const copy = { ...prev }; delete copy[nodeId]; return copy })
              notify(`${T('error')}${errorText(err)}`, 'error')
            })
          }

          // ThoughtDAG source handle: drag from the bottom dot to a node to make
          // a dashed context link, or to empty canvas to continue as a branch.
          function prefixForNode(nodeId) {
            const node = map?.nodes?.[nodeId]
            if (!node) return []
            if (node.kind === 'material') return [nodeId]
            const thread = map?.threads?.[node.threadId]
            const chain = Array.isArray(thread?.chain) ? thread.chain : []
            const index = chain.indexOf(nodeId)
            return index >= 0 ? chain.slice(0, index + 1) : [nodeId]
          }

          function onHandlePointerDown(event, nodeId, dir = 'source') {
            if (event.button !== 0) return
            event.stopPropagation()
            event.preventDefault()
            clearSelection()
            if (!layout.positions[nodeId]) return
            connectRef.current = { pointerId: event.pointerId, nodeId, startX: event.clientX, startY: event.clientY, moved: false, dir }
            try { event.currentTarget.setPointerCapture?.(event.pointerId) } catch { /* ignore */ }
            const world = clientToWorld(event.clientX, event.clientY)
            setConnectDrag({ sourceId: nodeId, dir, x: world.x, y: world.y })
          }

          function onHandlePointerMove(event) {
            const drag = connectRef.current
            if (!drag || drag.pointerId !== event.pointerId) return
            event.stopPropagation()
            if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 8) drag.moved = true
            const world = clientToWorld(event.clientX, event.clientY)
            setConnectDrag({ sourceId: drag.nodeId, dir: drag.dir, x: world.x, y: world.y })
          }

          function onHandlePointerUp(event) {
            const drag = connectRef.current
            if (!drag || drag.pointerId !== event.pointerId) return
            event.stopPropagation()
            connectRef.current = null
            setConnectDrag(null)
            try { event.currentTarget.releasePointerCapture?.(event.pointerId) } catch { /* ignore */ }
            if (!drag.moved) return
            const element = document.elementFromPoint(event.clientX, event.clientY)
            if (!element) return
            if (element.closest('.dsm-toolbar, .dsm-composer, .dsm-inspector, .dsm-modal, .dsm-minimap, .dsm-controls, .dsm-toast')) return
            const nodeElement = element.closest('[data-node-id]')
            const targetId = nodeElement ? nodeElement.getAttribute('data-node-id') : null
            if (targetId) {
              if (targetId === drag.nodeId) return
              const selfNode = map?.nodes?.[drag.nodeId]
              const targetNode = map?.nodes?.[targetId]
              if (!selfNode || !targetNode) return
              if (drag.dir === 'target') {
                // "splice after": this node comes after the drop target.
                if ((selfNode.contextIds ?? []).includes(targetId)) { notify(T('edgeContextExists')); return }
                api(`/maps/${encodeURIComponent(mapId)}/nodes/${encodeURIComponent(drag.nodeId)}/context`, {
                  method: 'POST',
                  body: JSON.stringify({ sourceId: targetId }),
                }).then(() => {
                  refresh()
                  onLibraryChange?.()
                  notify(T('edgeContextAdded'))
                }).catch(err => notify(`${T('error')}${errorText(err)}`, 'error'))
                return
              }
              // source handle: this node becomes the drop target's context.
              if ((targetNode.contextIds ?? []).includes(drag.nodeId)) { notify(T('edgeContextExists')); return }
              api(`/maps/${encodeURIComponent(mapId)}/nodes/${encodeURIComponent(targetId)}/context`, {
                method: 'POST',
                body: JSON.stringify({ sourceId: drag.nodeId }),
              }).then(() => {
                refresh()
                onLibraryChange?.()
                notify(T('edgeContextAdded'))
              }).catch(err => notify(`${T('error')}${errorText(err)}`, 'error'))
              return
            }
            // released on empty canvas: continue from this node as a virtual branch
            if (drag.dir === 'source') createBranch(prefixForNode(drag.nodeId))
          }

          function backToMainline() {
            if (!map) return
            const chain = map.threads?.main?.chain || []
            if (chain.length === 0) { notify(T('agentNoMap'), 'error'); return }
            if (map.mainlineSessionId) setTarget({ kind: 'main' })
            fitTo(chain, 0.2)
            touchedRef.current = true
          }

          async function createBranch(prefixNodeIds) {
            try {
              const model = models.find(item => `${item.provider}/${item.model}` === modelId)
              const payload = { prefixNodeIds: prefixNodeIds || [] }
              if (model) payload.model = { provider: model.provider, model: model.model }
              const result = await api(`/maps/${encodeURIComponent(mapId)}/threads`, { method: 'POST', body: JSON.stringify(payload) })
              refresh()
              onLibraryChange?.()
              const createdId = result?.thread?.id || null
              if (createdId) setTarget({ kind: 'thread', threadId: createdId })
              const prefix = Array.isArray(prefixNodeIds) ? [...new Set(prefixNodeIds)].filter(id => map.nodes?.[id]) : []
              if (prefix.length > 0) setSelectedId(prefix[prefix.length - 1])
              notify(T('createdBranch'))
              return createdId
            } catch (err) {
              notify(`${T('error')}${errorText(err)}`, 'error')
              return null
            }
          }

          function toggleContext(nodeId) {
            setContextIds(prev => {
              if (prev.includes(nodeId)) {
                notify(T('noticeContextRemoved'))
                return prev.filter(id => id !== nodeId)
              }
              notify(T('noticeContextAdded'))
              return [...prev, nodeId]
            })
          }

          async function performDisconnect(edge) {
            try {
              const result = await api(`/maps/${encodeURIComponent(mapId)}/edges/remove`, {
                method: 'POST',
                body: JSON.stringify({ kind: edge.type, threadId: edge.threadId, from: edge.from, to: edge.to }),
              })
              setSelectedEdgeKey(null)
              refresh()
              notify(result?.removed === 'chain' ? T('edgeRemovedChain') : T('edgeRemovedContext'))
            } catch (err) {
              notify(`${T('error')}${errorText(err)}`, 'error')
            }
          }

          function disconnectEdge(edge) {
            if (!map || !edge) return
            if (edge.type === 'chain') setDialog({ type: 'deleteEdge', edge })
            else void performDisconnect(edge)
          }

          const selectedNode = selectedId && map ? map.nodes?.[selectedId] : null
          const focus = useMemo(() => {
            if (!selectedId || !map?.nodes?.[selectedId]) return null
            const node = map.nodes[selectedId]
            const thread = map.threads?.[node.threadId]
            const chain = Array.isArray(thread?.chain) ? thread.chain : []
            const idx = chain.indexOf(selectedId)
            const ancestors = idx > 0 ? chain.slice(0, idx) : []
            const ancestorsSet = new Set(ancestors)
            const nodeRoles = new Map()
            nodeRoles.set(selectedId, 'target')
            for (const id of ancestors) if (map.nodes[id]) nodeRoles.set(id, 'ctx')
            const edgeKeys = new Set(layout.edges.map(edgeKey))
            const pathEdgeKeys = new Set()
            for (let i = 1; i <= idx; i += 1) {
              const from = chain[i - 1]
              const to = chain[i]
              if (!map.nodes[from] || !map.nodes[to]) continue
              const key = `chain:${node.threadId}:${from}:${to}`
              if (edgeKeys.has(key)) pathEdgeKeys.add(key)
            }
            const downEdgeKeys = new Set()
            const refEdgeKeys = new Set()
            for (const edge of layout.edges) {
              const key = edgeKey(edge)
              if (edge.type === 'chain' && edge.from === selectedId) {
                downEdgeKeys.add(key)
                if (map.nodes[edge.to]) nodeRoles.set(edge.to, 'down')
              } else if (edge.type === 'context' && (edge.to === selectedId || ancestorsSet.has(edge.to))) {
                refEdgeKeys.add(key)
                if (map.nodes[edge.from]) nodeRoles.set(edge.from, 'ctx')
              }
            }
            return { pathEdgeKeys, downEdgeKeys, refEdgeKeys, nodeRoles }
          }, [selectedId, map, layout])

          function threadTailNodeId(threadId) {
            const thread = map?.threads?.[threadId]
            const chain = Array.isArray(thread?.chain) ? thread.chain : []
            for (let i = chain.length - 1; i >= 0; i -= 1) {
              if (map?.nodes?.[chain[i]]) return chain[i]
            }
            return null
          }

          // The inline ask box lives inside the selected node; selecting a node
          // says exactly which node the question follows.
          const askAnchorId = selectedNode ? selectedId : null
          const askAnchorNode = askAnchorId ? map?.nodes?.[askAnchorId] : null

          function planAskForAnchor(nodeId) {
            const node = map?.nodes?.[nodeId]
            if (!node) return null
            // A freshly created branch's chain tail is the origin node; while the
            // target is that branch, asking from its origin continues the branch.
            if (target?.kind === 'thread' && map.threads?.[target.threadId]) {
              const targetThread = map.threads[target.threadId]
              const targetChain = Array.isArray(targetThread.chain) ? targetThread.chain : []
              if (targetChain.length > 0 && targetChain[targetChain.length - 1] === nodeId) {
                return { kind: 'thread', threadId: target.threadId }
              }
            }
            const thread = map.threads?.[node.threadId]
            const chain = Array.isArray(thread?.chain) ? thread.chain : []
            const tail = chain.length > 0 ? chain[chain.length - 1] : null
            if (tail === nodeId) {
              if (node.kind === 'main' && map.mainlineSessionId) return { kind: 'main' }
              if (node.kind === 'virtual' && thread?.kind === 'virtual') return { kind: 'thread', threadId: node.threadId }
            }
            return { kind: 'branch', prefix: prefixForNode(nodeId) }
          }

          async function sendFromAnchor() {
            if (!map || streaming || mainBusy) return
            const question = text.trim()
            if (!question) return
            const sourceNodeId = askAnchorId
            const plan = planAskForAnchor(askAnchorId)
            if (!plan) { notify(T('noTarget'), 'error'); return }
            setNotice(null)
            if (plan.kind === 'main') {
              setMainBusy(true)
              try {
                await api(`/maps/${encodeURIComponent(mapId)}/main/ask`, { method: 'POST', body: JSON.stringify({ text: question, contextIds }) })
                clearDraft(sourceNodeId)
                setContextIds([])
                setSelectedId(null)
                setSelectedEdgeKey(null)
                setTarget({ kind: 'main' })
                notify(T('noticeSentMain'))
                setTimeout(() => refresh(), 700)
              } catch (err) {
                notify(`${T('error')}${errorText(err)}`, 'error')
              } finally {
                setMainBusy(false)
              }
              return
            }
            let threadId = plan.kind === 'thread' ? plan.threadId : null
            if (plan.kind === 'branch') {
              threadId = await createBranch(plan.prefix || [])
              if (!threadId) return
            }
            if (!threadId) return
            setTarget({ kind: 'thread', threadId })
            setSelectedId(null)
            setSelectedEdgeKey(null)
            setStreaming(true)
            setStreamText('')
            const controller = new AbortController()
            abortRef.current = controller
            let failed = false
            try {
              await postNdjson(`/maps/${encodeURIComponent(mapId)}/threads/${encodeURIComponent(threadId)}/ask`, { text: question, contextIds }, event => {
                if (event.type === 'delta' && event.text) setStreamText(prev => prev + event.text)
                else if (event.type === 'error') { failed = true; notify(`${T('error')}${event.error || ''}`, 'error') }
              }, controller.signal)
              if (!failed) {
                clearDraft(sourceNodeId)
                setContextIds([])
              }
              refresh()
            } catch (err) {
              notify(`${T('error')}${errorText(err)}`, 'error')
              refresh()
            } finally {
              setStreaming(false)
              setStreamText('')
              abortRef.current = null
            }
          }

          function openImport() { setDialog({ type: 'import' }) }
          function openMainline() { setDialog({ type: 'mainline' }) }
          function openMaterial() { setDialog({ type: 'material' }) }

          const mmW = 200
          const mmH = 140
          const visibleWorld = size.w > 0 ? { x: -view.x / view.scale, y: -view.y / view.scale, w: size.w / view.scale, h: size.h / view.scale } : { x: 0, y: 0, w: 1, h: 1 }
          const nodeBounds = boundsOf(layout.positions, Object.keys(layout.positions), resolveNodeSize)
          // React Flow MiniMap parity: fit the union of node bounds and the
          // current viewport. Panning away grows the union, so small nodes and
          // the viewport box shrink and surrounding nodes stay visible.
          const union = nodeBounds
            ? {
                minX: Math.min(nodeBounds.minX, visibleWorld.x),
                minY: Math.min(nodeBounds.minY, visibleWorld.y),
                maxX: Math.max(nodeBounds.maxX, visibleWorld.x + visibleWorld.w),
                maxY: Math.max(nodeBounds.maxY, visibleWorld.y + visibleWorld.h),
              }
            : { minX: visibleWorld.x, minY: visibleWorld.y, maxX: visibleWorld.x + visibleWorld.w, maxY: visibleWorld.y + visibleWorld.h }
          const unionW = Math.max(1, union.maxX - union.minX)
          const unionH = Math.max(1, union.maxY - union.minY)
          const mmScale = Math.min(mmW / unionW, mmH / unionH)
          const mmOffsetWorld = 5 / mmScale
          const mmBaseX = union.minX - (mmW - unionW * mmScale) / (2 * mmScale) - mmOffsetWorld
          const mmBaseY = union.minY - (mmH - unionH * mmScale) / (2 * mmScale) - mmOffsetWorld
          const toMini = p => ({ x: (p.x - mmBaseX) * mmScale, y: (p.y - mmBaseY) * mmScale })
          const viewRect = {
            x: (visibleWorld.x - mmBaseX) * mmScale,
            y: (visibleWorld.y - mmBaseY) * mmScale,
            width: visibleWorld.w * mmScale,
            height: visibleWorld.h * mmScale,
          }
          const mmViewX = clamp(viewRect.x, 0, mmW)
          const mmViewY = clamp(viewRect.y, 0, mmH)
          const mmViewW = Math.max(0, Math.min(mmW, viewRect.x + viewRect.width) - mmViewX)
          const mmViewH = Math.max(0, Math.min(mmH, viewRect.y + viewRect.height) - mmViewY)
          const mmMask = `M0 0 H${mmW} V${mmH} H0 Z M${mmViewX} ${mmViewY} h${mmViewW} v${mmViewH} h${-mmViewW} Z`
          function pointMinimap(event) {
            touchedRef.current = true
            const rect = event.currentTarget.getBoundingClientRect()
            // The minimap is CSS-scaled on hover (1.85x), so convert the client
            // point from the rendered box back into the 200x140 viewBox.
            const sx = rect.width > 0 ? mmW / rect.width : 1
            const sy = rect.height > 0 ? mmH / rect.height : 1
            const localX = clamp((event.clientX - rect.left) * sx, 0, mmW)
            const localY = clamp((event.clientY - rect.top) * sy, 0, mmH)
            const worldX = mmBaseX + localX / mmScale
            const worldY = mmBaseY + localY / mmScale
            setView(prev => ({ ...prev, x: size.w / 2 - worldX * prev.scale, y: size.h / 2 - worldY * prev.scale }))
          }

          function onMinimapPointerDown(event) {
            if (event.button !== 0) return
            event.stopPropagation()
            event.preventDefault()
            clearSelection()
            stopSmooth()
            minimapDragRef.current = { pointerId: event.pointerId }
            if (event.currentTarget.setPointerCapture) event.currentTarget.setPointerCapture(event.pointerId)
            pointMinimap(event)
          }

          function onMinimapPointerMove(event) {
            if (minimapDragRef.current?.pointerId !== event.pointerId) return
            event.stopPropagation()
            pointMinimap(event)
          }

          function onMinimapPointerUp(event) {
            if (minimapDragRef.current?.pointerId !== event.pointerId) return
            minimapDragRef.current = null
            try { event.currentTarget.releasePointerCapture?.(event.pointerId) } catch { /* already released */ }
          }

          useEffect(() => {
            const element = minimapRef.current
            if (!element) return undefined
            const onWheel = event => {
              event.preventDefault()
              event.stopPropagation()
              stopSmooth()
              touchedRef.current = true
              const rect = containerRef.current?.getBoundingClientRect()
              const cx = rect ? rect.width / 2 : size.w / 2
              const cy = rect ? rect.height / 2 : size.h / 2
              setView(prev => {
                const scale = clamp(prev.scale * Math.exp(-event.deltaY * 0.0015), 0.2, 2.5)
                const wx = (cx - prev.x) / prev.scale
                const wy = (cy - prev.y) / prev.scale
                return { scale, x: cx - wx * scale, y: cy - wy * scale }
              })
            }
            element.addEventListener('wheel', onWheel, { passive: false })
            return () => element.removeEventListener('wheel', onWheel)
          }, [mapId, map && map.id])

          function nodeScreenRect(nodeId) {
            const p = layout.positions[nodeId]
            if (!p) return null
            const s = resolveNodeSize(nodeId)
            const left = view.x + p.x * view.scale
            const top = view.y + p.y * view.scale
            return { left, top, right: left + s.w * view.scale, bottom: top + s.h * view.scale, w: s.w * view.scale, h: s.h * view.scale }
          }

          function computeInspectorOffset(nodeId, cardW, cardH) {
            const nodeRect = nodeScreenRect(nodeId)
            if (!nodeRect) return { x: 0, y: 0 }
            const scale = view.scale || 1
            const world = offset => ({ x: offset.x / scale, y: offset.y / scale })
            const canvasW = size.w || 1000
            const canvasH = size.h || 1000
            const gap = 12
            const others = Object.keys(layout.positions)
              .filter(id => id !== nodeId)
              .map(id => nodeScreenRect(id))
              .filter(Boolean)
            const topLimit = Math.max(8, (toolbarH || 0) + 12)
            const candidates = [
              { x: nodeRect.w + gap, y: 0 },
              { x: -(cardW + gap), y: 0 },
              { x: 0, y: nodeRect.h + gap },
              { x: 0, y: -(cardH + gap) },
              { x: nodeRect.w + gap, y: nodeRect.h + gap },
              { x: -(cardW + gap), y: nodeRect.h + gap },
              { x: nodeRect.w + gap, y: -(cardH + gap) },
              { x: -(cardW + gap), y: -(cardH + gap) },
            ]
            const boxes = candidates.map(off => ({
              left: nodeRect.left + off.x,
              top: nodeRect.top + off.y,
              right: nodeRect.left + off.x + cardW,
              bottom: nodeRect.top + off.y + cardH,
            }))
            const inside = rect => rect.left >= 8 && rect.top >= topLimit && rect.right <= canvasW - 8 && rect.bottom <= canvasH - 8
            const overlapArea = rect => others.reduce((sum, other) => {
              const ow = Math.min(rect.right, other.right) - Math.max(rect.left, other.left)
              const oh = Math.min(rect.bottom, other.bottom) - Math.max(rect.top, other.top)
              return ow > 0 && oh > 0 ? sum + ow * oh : sum
            }, 0)
            const clean = boxes.findIndex((rect, index) => inside(rect) && overlapArea(rect) === 0)
            if (clean >= 0) return world(candidates[clean])
            let best = -1
            let bestArea = Infinity
            boxes.forEach((rect, index) => {
              if (!inside(rect)) return
              const area = overlapArea(rect)
              if (area < bestArea) { bestArea = area; best = index }
            })
            if (best >= 0) return world(candidates[best])
            // No empty spot: prefer the right side and let it cover neighbours.
            return world({
              x: clamp(nodeRect.w + gap, 8 - nodeRect.left, Math.max(8 - nodeRect.left, canvasW - 8 - nodeRect.left - cardW)),
              y: clamp(0, topLimit - nodeRect.top, Math.max(topLimit - nodeRect.top, canvasH - 8 - nodeRect.top - cardH)),
            })
          }

          function onInspectorHeadPointerDown(event) {
            if (event.button !== 0) return
            if (event.target.closest && event.target.closest('button')) return
            if (!selectedId || !inspectorOffset || inspectorOffset.nodeId !== selectedId) return
            event.stopPropagation()
            event.preventDefault()
            inspectorDragRef.current = {
              pointerId: event.pointerId, nodeId: selectedId,
              startX: event.clientX, startY: event.clientY,
              startOffsetX: inspectorOffset.x, startOffsetY: inspectorOffset.y,
            }
            try { event.currentTarget.setPointerCapture?.(event.pointerId) } catch { /* ignore */ }
          }

          function onInspectorHeadPointerMove(event) {
            const drag = inspectorDragRef.current
            if (!drag || drag.pointerId !== event.pointerId) return
            event.stopPropagation()
            setInspectorOffset({
              nodeId: drag.nodeId,
              x: drag.startOffsetX + (event.clientX - drag.startX) / view.scale,
              y: drag.startOffsetY + (event.clientY - drag.startY) / view.scale,
              manual: true,
            })
          }

          function onInspectorHeadPointerUp(event) {
            const drag = inspectorDragRef.current
            if (!drag || drag.pointerId !== event.pointerId) return
            event.stopPropagation()
            inspectorDragRef.current = null
            try { event.currentTarget.releasePointerCapture?.(event.pointerId) } catch { /* ignore */ }
          }

          function onPinHeadPointerDown(event, nodeId) {
            if (event.button !== 0) return
            if (event.target.closest && event.target.closest('button')) return
            const card = pinnedCards.find(item => item.nodeId === nodeId)
            if (!card) return
            event.stopPropagation()
            event.preventDefault()
            pinDragRef.current = {
              pointerId: event.pointerId, nodeId, startX: event.clientX, startY: event.clientY,
              startWorldX: card.x, startWorldY: card.y,
            }
            try { event.currentTarget.setPointerCapture?.(event.pointerId) } catch { /* ignore */ }
          }

          function onPinHeadPointerMove(event) {
            const drag = pinDragRef.current
            if (!drag || drag.pointerId !== event.pointerId) return
            event.stopPropagation()
            const dx = (event.clientX - drag.startX) / view.scale
            const dy = (event.clientY - drag.startY) / view.scale
            setPinnedCards(prev => prev.map(card => card.nodeId === drag.nodeId
              ? { ...card, x: drag.startWorldX + dx, y: drag.startWorldY + dy }
              : card))
          }

          function onPinHeadPointerUp(event) {
            const drag = pinDragRef.current
            if (!drag || drag.pointerId !== event.pointerId) return
            event.stopPropagation()
            pinDragRef.current = null
            try { event.currentTarget.releasePointerCapture?.(event.pointerId) } catch { /* ignore */ }
          }

          function pinInspector() {
            if (!selectedId || !map?.nodes?.[selectedId]) return
            const nodePos = layout.positions[selectedId]
            const offset = inspectorOffset?.nodeId === selectedId ? inspectorOffset : null
            if (!nodePos || !offset) return
            ensureDetail(selectedId)
            setPinnedCards(prev => [...prev.filter(card => card.nodeId !== selectedId), { nodeId: selectedId, x: nodePos.x + offset.x, y: nodePos.y + offset.y }])
            setSelectedId(null)
            setSelectedEdgeKey(null)
          }

          function unpinCard(nodeId) {
            setPinnedCards(prev => prev.filter(card => card.nodeId !== nodeId))
          }

          function toggleInfo(nodeId) {
            setExpandedInfo(prev => ({ ...prev, [nodeId]: !prev[nodeId] }))
          }

          function renderNodeInfo(nodeId, options = {}) {
            const node = map?.nodes?.[nodeId]
            if (!node) return null
            const pinned = options.pinned === true
            const card = options.card || null
            const info = details[nodeId]
            const fullText = info && info.id === nodeId ? info.text : node.text
            const blocks = info && info.id === nodeId ? info.blocks : null
            const inContext = contextIds.includes(nodeId)
            const open = Boolean(expandedInfo[nodeId])
            let style = null
            let headerProps = { className: 'dsm-inspector-head' }
            if (pinned) {
              const left = view.x + card.x * view.scale
              const top = view.y + card.y * view.scale
              style = { left, top, maxHeight: Math.max(160, size.h - top - 8) }
              headerProps = { ...headerProps, onPointerDown: event => onPinHeadPointerDown(event, nodeId), onPointerMove: onPinHeadPointerMove, onPointerUp: onPinHeadPointerUp, onPointerCancel: onPinHeadPointerUp }
            } else {
              const nodePos = layout.positions[nodeId]
              const offset = inspectorOffset?.nodeId === nodeId ? inspectorOffset : null
              const left = nodePos && offset ? view.x + (nodePos.x + offset.x) * view.scale : 0
              const top = nodePos && offset ? view.y + (nodePos.y + offset.y) * view.scale : 0
              style = { left, top, maxHeight: Math.max(160, size.h - top - 8), visibility: offset ? 'visible' : 'hidden' }
              headerProps = { ...headerProps, onPointerDown: onInspectorHeadPointerDown, onPointerMove: onInspectorHeadPointerMove, onPointerUp: onInspectorHeadPointerUp, onPointerCancel: onInspectorHeadPointerUp }
            }
            const isPinned = pinnedCards.some(item => item.nodeId === nodeId)
            return h('div', {
              key: pinned ? `pin-${nodeId}` : undefined,
              className: `dsm-inspector dsm-overlay${pinned ? ' is-pinned' : ''}`,
              ref: pinned ? undefined : inspectorRef,
              style,
              onPointerDown: event => event.stopPropagation(),
            },
              h('div', headerProps,
                h('span', { className: 'dsm-grow' }, T('nodeInfo')),
                h('button', {
                  type: 'button', className: `dsm-pin-btn${pinned || isPinned ? ' is-active' : ''}`,
                  title: pinned || isPinned ? T('unpin') : T('pin'), 'aria-pressed': pinned || isPinned,
                  onClick: pinned || isPinned ? () => unpinCard(nodeId) : pinInspector,
                }, h(Glyph, { name: 'pin', size: 15 })),
                pinned ? null : h('button', {
                  type: 'button', className: 'dsm-btn small',
                  onClick: () => setSelectedId(null),
                  'aria-label': T('close'),
                }, '×'),
              ),
              h('div', { className: 'dsm-inspector-meta' },
                h('span', { className: `dsm-badge dsm-badge-${node.kind}` }, T(kindKey(node.kind))),
                h('span', { className: 'dsm-badge' }, T(roleKey(node.role))),
                h('span', null, T('tokenCount', { n: formatTokens(node.tokens) })),
                node.compacted ? h('span', { className: 'dsm-badge dsm-badge-warn' }, T('compacted')) : null,
              ),
              h('div', { className: 'dsm-inspector-text' }, fullText || '…'),
              node.kind === 'main' ? h('div', { className: 'dsm-hint' }, T('mainlineNote')) : null,
              h('button', {
                type: 'button', className: `dsm-info-toggle${open ? ' is-open' : ''}`,
                onClick: () => toggleInfo(nodeId), 'aria-expanded': open,
              },
                h(Glyph, { name: 'chevronDown', size: 14 }),
                h('span', null, T('details')),
              ),
              open ? h('div', { className: 'dsm-info-details' },
                h('div', null, `${T('nodeId')}: ${node.id}`),
                node.source ? h('div', null, `${T('source')}: ${node.source.sessionId || ''}${node.source.seq !== undefined && node.source.seq !== null ? ` #${node.source.seq}` : ''}`) : null,
                blocks && blocks.length > 0 ? h('div', null, `${T('blocks')}: ${describeBlocks(blocks)}`) : null,
                node.createdAt ? h('div', null, `${T('createdAt')} ${formatStamp(node.createdAt)}`) : null,
                node.updatedAt ? h('div', null, `${T('updatedAt')} ${formatStamp(node.updatedAt)}`) : null,
              ) : null,
              node.contextIds?.length ? h('div', { className: 'dsm-inspector-meta' }, h('span', null, `${T('context')}:`), node.contextIds.map(id => h('span', { key: id, className: 'dsm-chip' }, h('span', { className: 'dsm-chip-label' }, map.nodes?.[id] ? (map.nodes[id].text || id).slice(0, 40) : id)))) : null,
              h('div', { className: 'dsm-actions' },
                h(Btn, { small: true, onClick: () => toggleContext(nodeId) }, h(Glyph, { name: inContext ? 'minus' : 'plus' }), inContext ? T('removeContext') : T('addContext')),
                h(Btn, { small: true, onClick: () => createBranch([nodeId]) }, h(Glyph, { name: 'branch' }), T('branchFromNode')),
                node.kind === 'imported' && map.threads?.[node.threadId] ? h(Btn, { small: true, onClick: () => createBranch(map.threads[node.threadId].chain || []) }, T('branchFromHistory')) : null,
              ),
            )
          }

          function renderInspector() {
            if (!selectedNode) return null
            return renderNodeInfo(selectedNode.id)
          }

          function renderPinnedCards() {
            return pinnedCards.map(card => renderNodeInfo(card.nodeId, { pinned: true, card })).filter(Boolean)
          }

          if (loading && !map) return h('div', { className: 'dsm-map' }, h(Spinner))
          if (mapError && !map) return h('div', { className: 'dsm-map' }, h('div', { className: 'dsm-status' }, `${T('error')}${mapError}`))
          if (!map) return h('div', { className: 'dsm-map' }, h(Spinner))

          // ThoughtDAG node focus: selecting one node emphasizes the ancestor
          // path, direct children and context sources, and dims the rest.
          // Viewport culling + low-zoom LOD keep large maps responsive. Edges are
          // skipped when both endpoints are safely outside the visible world;
          // hit paths are unnecessary when the whole map is too small to click.
          const cullPad = 140 / view.scale
          const cullLeft = visibleWorld.x - cullPad
          const cullTop = visibleWorld.y - cullPad
          const cullRight = visibleWorld.x + visibleWorld.w + cullPad
          const cullBottom = visibleWorld.y + visibleWorld.h + cullPad
          const edgeHitPaths = view.scale >= 0.32 || nodeCount < 120
          const edges = []
          const edgeOverlay = []
          for (const edge of layout.edges) {
            const from = layout.positions[edge.from]
            const to = layout.positions[edge.to]
            if (!from || !to) continue
            const fromSize = resolveNodeSize(edge.from)
            const toSize = resolveNodeSize(edge.to)
            if (nodeCount >= 120) {
              const bothAbove = from.y + fromSize.h < cullTop && to.y + toSize.h < cullTop
              const bothBelow = from.y > cullBottom && to.y > cullBottom
              const bothLeft = from.x + fromSize.w < cullLeft && to.x + toSize.w < cullLeft
              const bothRight = from.x > cullRight && to.x > cullRight
              if (bothAbove || bothBelow || bothLeft || bothRight) continue
            }
            let cls = 'dsm-edge '
            if (edge.type === 'context') cls += 'dsm-edge-context'
            else if (edge.kind === 'main') cls += 'dsm-edge-main'
            else if (edge.kind === 'imported') cls += 'dsm-edge-imported'
            else if (edge.kind === 'virtual') cls += 'dsm-edge-virtual'
            const key = edgeKey(edge)
            const anchor = anchors.get(key)
            if (!anchor || !anchor.source || !anchor.target) continue
            const d = edgePath(anchor.source, anchor.target)
            if (selectedEdgeKey === key) cls += ' is-selected'
            const focusRole = focus
              ? (focus.pathEdgeKeys.has(key) ? 'path' : focus.downEdgeKeys.has(key) ? 'down' : focus.refEdgeKeys.has(key) ? 'ref' : 'dim')
              : null
            if (focusRole) cls += ` is-focus-${focusRole}`
            const markerColor = focusRole === 'path' || focusRole === 'ref'
              ? 'accent'
              : edge.type === 'context'
                ? null
                : edge.kind === 'virtual' ? 'warm' : edge.kind === 'imported' ? 'file' : 'accent'
            edges.push(h('g', { key },
              edgeHitPaths ? h('path', {
                className: 'dsm-edge-hit', d, 'data-edge-key': key,
                onPointerDown: event => event.stopPropagation(),
                onClick: event => { event.stopPropagation(); setSelectedId(null); setSelectedEdgeKey(prev => (prev === key ? null : key)) },
              }) : null,
              h('path', {
                className: cls, d,
                ...(markerColor ? { markerEnd: `url(#${dotsId}-arrow-${markerColor})` } : {}),
              }),
              focusRole === 'path' || focusRole === 'ref' ? h('path', { key: 'flow', className: 'dsm-focus-flow', d }) : null,
            ))
            edgeOverlay.push(h('path', { key: `ov-${key}`, className: 'dsm-edge-overlay', d }))
          }
          const nodeIds = Object.keys(layout.positions)
          const selectedEdge = layout.edges.find(edge => edgeKey(edge) === selectedEdgeKey) || null
          const selectedFrom = selectedEdge ? layout.positions[selectedEdge.from] : null
          const selectedTo = selectedEdge ? layout.positions[selectedEdge.to] : null

          // ThoughtDAG-style cards with semantic zoom: content 19px (~14pt) and
          // header meta 14px keep their on-screen size; header meta hides when
          // the node is too small on screen and comes back when zoomed in.
          const px = 1 / view.scale
          const metaFont = 14 * px
          const metaPillH = 20 * px
          const metaY = 10 * px
          const metaPadX = 6 * px
          const metaGap = 4 * px
          const metaHeaderPx = 40
          const metaHeaderH = metaHeaderPx * px
          const metaBtnX = 26 * px
          const metaBtnY = 8 * px
          const metaBtnSize = 24 * px
          const metaBtnCx = 38 * px
          const metaBtnCy = 20 * px
          const metaTokenX = 58 * px
          // ThoughtDAG handles: accent dot + 2px card border, larger hit area.
          const handleD = clamp(14 * view.scale, 7, 14)
          const handleR = handleD / 2 / view.scale
          const handleHitR = Math.max(18, handleD * 1.6) / 2 / view.scale
          const handleStroke = Math.max(1, 2 * view.scale) / view.scale
          // ThoughtDAG map-badge: a 34px icon tile hanging off the top-left
          // corner, showing what kind of node this is (bot/user/note/file/...).
          const badgeScale = (34 * px) / 24
          const badgeX = -14 * px
          const badgeY = -14 * px
          const nodeElements = nodeIds.map(id => {
            const node = map.nodes[id]
            const position = layout.positions[id]
            if (!node || !position) return null
            const { w, h: nodeH } = resolveNodeSize(id)
            // Nodes far outside the viewport are not mounted at all. A selected
            // node stays mounted so focus/inspector state remains consistent.
            if (nodeCount >= 120 && selectedId !== id) {
              const nodePad = 90 / view.scale
              if (position.x + w < visibleWorld.x - nodePad || position.x > visibleWorld.x + visibleWorld.w + nodePad || position.y + nodeH < visibleWorld.y - nodePad || position.y > visibleWorld.y + visibleWorld.h + nodePad) return null
            }
            const nodeScreenH = nodeH * view.scale
            // Low-zoom LOD only kicks in for genuinely large maps; small maps
            // keep their text even in a narrow side panel.
            const renderDetail = nodeCount < 120 || nodeScreenH >= 64
            const showMeta = nodeScreenH >= 90
            const contentTopPx = showMeta ? 54 : 8 * clamp(view.scale / 0.45, 0.3, 1)
            const contentBottomPx = showMeta ? 8 : 8 * clamp(view.scale / 0.45, 0.3, 1)
            const contentFontPx = clamp((nodeScreenH - contentTopPx - contentBottomPx) / 1.4, 14, 19)
            const contentFont = contentFontPx * px
            const contentLine = contentFont * 1.4
            const kindLabel = T(kindKey(node.kind))
            const boxed = node.role === 'assistant'
            const collapsed = Object.prototype.hasOwnProperty.call(collapsedOverrides, id)
              ? collapsedOverrides[id] === true
              : node.collapsed === true
            const materialIcon = node.kind === 'material' && (node.role === 'note' || node.role === 'file')
            const isRoot = node.kind === 'main' && map.threads?.main?.chain?.[0] === id
            const focusRole = focus ? (focus.nodeRoles.get(id) || 'dim') : null
            const hasDraft = Boolean(drafts[id] && drafts[id].trim())
            const badgeGlyph = node.kind === 'material'
              ? (node.role === 'note' ? 'note' : node.role === 'image' ? 'image' : 'file')
              : node.kind === 'imported' ? 'history' : node.role === 'user' ? 'user' : 'bot'
            const threadModel = node.kind === 'virtual' ? map.threads?.[node.threadId]?.model : null
            const modelName = threadModel?.model ? String(threadModel.model).split('/').pop().split(':').pop() : ''
            const tokenLabel = `${formatTokens(node.tokens)} tok`
            const tokenWidth = svgTextWidth(tokenLabel, metaFont)
            const maxPillRight = w - 14 * px
            const pills = []
            let pillX = metaTokenX + tokenWidth + 10 * px
            const addPill = (label, cls) => {
              const width = svgTextWidth(label, metaFont) + metaPadX * 2
              if (pillX + width > maxPillRight) return
              pills.push(h('g', { key: `pill-${cls}-${pillX}`, className: `dsm-snode-pill ${cls}` },
                h('rect', { x: pillX, y: metaY, width, height: metaPillH, rx: 6 * px, className: 'dsm-snode-pill-bg' }),
                h('text', { x: pillX + metaPadX, y: metaY + 15 * px, fontSize: metaFont, className: 'dsm-snode-pill-text' }, label),
              ))
              pillX += width + metaGap
            }
            if (showMeta) {
              addPill(kindLabel, 'is-kind')
              if (node.compacted) addPill(T('compacted'), 'is-warn')
              if (modelName) addPill(modelName.length > 22 ? `${modelName.slice(0, 21)}…` : modelName, 'is-model')
            }
            const areaY = contentTopPx * px
            const areaH = nodeH - (contentTopPx + contentBottomPx) * px
            let tileWorld = 0
            let imageBox = null
            let area
            if (node.role === 'image' && node.imageDataUrl) {
              const imgW = Math.min(96, Math.max(40, w * view.scale * 0.34)) * px
              const imgH = Math.min(64 * px, Math.max(1, areaH))
              imageBox = { x: 18 * px, y: areaY, w: imgW, h: imgH }
              const textX = 18 * px + imgW + 12 * px
              area = { x: textX, y: areaY, w: w - textX - 18 * px, h: areaH }
            } else if (materialIcon) {
              tileWorld = Math.max(1, Math.min(40 * px, areaH))
              const tileX = 18 * px
              const textX = tileX + tileWorld + 12 * px
              area = { x: textX, y: areaY, w: w - textX - 18 * px, h: areaH }
            } else if (boxed) {
              area = { x: 24 * px, y: areaY, w: w - 48 * px, h: areaH }
            } else {
              area = { x: 18 * px, y: areaY, w: w - 36 * px, h: areaH }
            }
            const maxLines = collapsed ? 1 : Math.max(1, Math.floor(area.h / contentLine))
            const content = []
            if (renderDetail) {
              if (imageBox) {
                content.push(h('image', { key: 'img', x: imageBox.x, y: imageBox.y, width: imageBox.w, height: imageBox.h, rx: 8 * px, href: node.imageDataUrl, preserveAspectRatio: 'xMidYMid slice' }))
              }
              if (materialIcon) {
                const iconScale = tileWorld / 42
                content.push(h('g', { key: 'material-icon', transform: `translate(${18 * px}, ${areaY}) scale(${iconScale})` },
                  h('rect', { className: 'dsm-snode-tile', x: 0, y: 0, width: 42, height: 42, rx: 10 }),
                  h('path', {
                    className: 'dsm-snode-icon',
                    d: node.role === 'note'
                      ? 'M10 11 H32 M10 18 H32 M10 25 H24'
                      : 'M11 8 H25 L31 14 V32 H11 Z M25 8 V14 H31 M15 20 H27 M15 26 H24',
                  }),
                ))
              }
              const textSource = node.role === 'image' && node.imageDataUrl ? (node.title || node.text || '') : (node.text || '…')
              const lines = wrapNodeText(textSource, area.w, contentFont, maxLines)
              for (let i = 0; i < lines.length; i += 1) {
                content.push(h('text', {
                  key: `line-${i}`, x: area.x, y: area.y + contentFont + i * contentLine, fontSize: contentFont,
                  className: `dsm-snode-text ${boxed ? 'is-answer' : 'is-question'}`,
                }, lines[i]))
              }
            }
            return h('g', {
              key: id,
              className: `dsm-snode kind-${node.kind} role-${node.role}${isRoot ? ' is-root' : ''}${selectedId === id ? ' is-selected' : ''}${node.compacted ? ' is-compacted' : ''}${collapsed ? ' is-collapsed' : ''}${focusRole ? ` is-focus-${focusRole}` : ''}`,
              transform: `translate(${position.x}, ${position.y})`,
              'data-node-id': id,
              role: 'button', tabIndex: 0,
              onClick: event => {
                event.stopPropagation()
                const justDragged = justDraggedRef.current
                if (justDragged && justDragged.nodeId === id && Date.now() - justDragged.at < 400) {
                  justDraggedRef.current = null
                  return
                }
                setSelectedId(id)
                setSelectedEdgeKey(null)
              },
              onDoubleClick: event => { event.stopPropagation(); focusNode(id) },
              onPointerDown: event => onNodePointerDown(event, id),
              onPointerMove: event => onNodePointerMove(event, id),
              onPointerUp: event => onNodePointerUp(event, id),
              onPointerCancel: event => onNodePointerUp(event, id),
              onKeyDown: event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedId(id) } },
            },
              h('g', { className: 'dsm-snode-inner' },
                renderDetail || selectedId === id ? h('rect', { className: 'dsm-snode-ring', x: -4, y: -4, width: w + 8, height: nodeH + 8, rx: 16 }) : null,
                h('rect', { className: 'dsm-snode-card', x: 0, y: 0, width: w, height: nodeH, rx: 12 }),
                renderDetail ? h('rect', { className: `dsm-snode-accent role-${node.role}${isRoot ? ' is-root' : ''}`, x: 0.5, y: 0.5, width: 3.5, height: nodeH - 1, rx: 1.75 }) : null,
                showMeta ? h('line', { key: 'header-line', className: 'dsm-snode-header-line', x1: 1, y1: metaHeaderH + 0.5 * px, x2: w - 1, y2: metaHeaderH + 0.5 * px }) : null,
                showMeta ? h('g', {
                  key: 'toggle',
                  className: 'dsm-snode-toggle',
                  onPointerDown: event => event.stopPropagation(),
                  onClick: event => { event.stopPropagation(); toggleCollapsed(id) },
                },
                  h('title', { key: 'title' }, collapsed ? T('expandNode') : T('collapseNode')),
                  h('rect', { key: 'bg', className: 'dsm-snode-toggle-bg', x: metaBtnX, y: metaBtnY, width: metaBtnSize, height: metaBtnSize, rx: 7 * px }),
                  h('path', {
                    key: 'icon',
                    className: 'dsm-snode-toggle-icon',
                    d: collapsed
                      ? `M${metaBtnCx - 2.5 * px} ${metaBtnCy - 4 * px} L${metaBtnCx + 1.5 * px} ${metaBtnCy} L${metaBtnCx - 2.5 * px} ${metaBtnCy + 4 * px}`
                      : `M${metaBtnCx - 4 * px} ${metaBtnCy - 2 * px} L${metaBtnCx} ${metaBtnCy + 2 * px} L${metaBtnCx + 4 * px} ${metaBtnCy - 2 * px}`,
                  }),
                ) : null,
                ...pills,
                showMeta ? h('text', { key: 'token', x: metaTokenX, y: metaY + 15 * px, fontSize: metaFont, className: 'dsm-snode-token' }, tokenLabel) : null,
                renderDetail && boxed ? h('rect', { key: 'answer-bg', className: 'dsm-snode-answer-bg', x: 12 * px, y: areaY - 5 * px, width: w - 24 * px, height: nodeH - areaY, rx: 12 * px }) : null,
                ...content,
                ...(() => {
                  const pillsAbove = []
                  if (focusRole === 'down') pillsAbove.push({ kind: 'focus', label: T('downstreamNode') })
                  if (hasDraft) pillsAbove.push({ kind: 'draft', label: T('unsentDraft') })
                  return pillsAbove.map((pill, index) => {
                    const fontPx = 14 * px
                    const pillH = 20 * px
                    const dot = pill.kind === 'draft' ? 7 * px : 0
                    const pillW = svgTextWidth(pill.label, fontPx) + 16 * px + dot
                    const x = w - pillW - 16 * px
                    const y = -10 * px - index * 24 * px
                    return h('g', { key: `top-pill-${pill.kind}`, className: `dsm-snode-focus-pill${pill.kind === 'draft' ? ' is-draft' : ''}` },
                      h('rect', { className: 'dsm-snode-focus-pill-bg', x, y, width: pillW, height: pillH, rx: 10 * px }),
                      dot ? h('circle', { className: 'dsm-snode-focus-pill-dot', cx: x + 8 * px + 3.5 * px, cy: y + pillH / 2, r: 2.5 * px }) : null,
                      h('text', { className: 'dsm-snode-focus-pill-text', x: x + 8 * px + dot, y: y + pillH * 0.74, fontSize: fontPx }, pill.label),
                    )
                  })
                })(),
                showMeta ? h('g', { key: 'badge', className: `dsm-snode-badge kind-${node.kind} role-${node.role}`, transform: `translate(${badgeX}, ${badgeY}) scale(${badgeScale})` },
                  h('rect', { className: 'dsm-snode-badge-bg', x: 0, y: 0, width: 24, height: 24, rx: 7 }),
                  ...(GLYPHS[badgeGlyph] || []).map((d, index) => h('path', { key: index, d, className: 'dsm-snode-badge-icon' })),
                ) : null,
                // Connection points: one handle per existing edge (distributed around
                // the border), plus a free target (top) and source (bottom) handle to
                // start new links. Target drag = "spliced after"; source drag = context.
                renderDetail ? h('g', { key: 'handles', className: 'dsm-snode-handles' },
                  ...((handlesByNode.get(id)?.incoming || []).map(item => {
                    const cx = item.x - position.x
                    const cy = item.y - position.y
                    return h('g', { key: `in-${edgeKey(item.edge)}` },
                      h('circle', {
                        className: 'dsm-handle-hit is-target', 'data-handle': 'target', cx, cy, r: handleHitR,
                        onPointerDown: event => startEdgeDrag(event, item.edge, 'target'),
                        onClick: event => event.stopPropagation(),
                      }),
                      h('circle', { className: 'dsm-handle', cx, cy, r: handleR, strokeWidth: handleStroke }),
                    )
                  })),
                  ...((handlesByNode.get(id)?.outgoing || []).map(item => {
                    const cx = item.x - position.x
                    const cy = item.y - position.y
                    return h('g', { key: `out-${edgeKey(item.edge)}` },
                      h('circle', {
                        className: 'dsm-handle-hit', 'data-handle': 'source', cx, cy, r: handleHitR,
                        onPointerDown: event => startEdgeDrag(event, item.edge, 'source'),
                        onClick: event => event.stopPropagation(),
                      }),
                      h('circle', { className: 'dsm-handle', cx, cy, r: handleR, strokeWidth: handleStroke }),
                    )
                  })),
                  h('g', { key: 'free-target' },
                    h('circle', {
                      className: 'dsm-handle-hit is-target is-free', 'data-handle': 'target', cx: w / 2, cy: 0, r: handleHitR,
                      onPointerDown: event => onHandlePointerDown(event, id, 'target'),
                      onPointerMove: onHandlePointerMove,
                      onPointerUp: onHandlePointerUp,
                      onPointerCancel: onHandlePointerUp,
                      onClick: event => event.stopPropagation(),
                    }),
                    h('circle', { className: 'dsm-handle is-free', cx: w / 2, cy: 0, r: handleR, strokeWidth: handleStroke }),
                  ),
                  h('g', { key: 'free-source' },
                    h('circle', {
                      className: 'dsm-handle-hit', 'data-handle': 'source', cx: w / 2, cy: nodeH, r: handleHitR,
                      onPointerDown: event => onHandlePointerDown(event, id, 'source'),
                      onPointerMove: onHandlePointerMove,
                      onPointerUp: onHandlePointerUp,
                      onPointerCancel: onHandlePointerUp,
                      onClick: event => event.stopPropagation(),
                    }),
                    h('circle', { className: 'dsm-handle', cx: w / 2, cy: nodeH, r: handleR, strokeWidth: handleStroke }),
                  ),
                ) : null,
                renderDetail ? h('g', {
                  key: 'resizer', className: 'dsm-snode-resizer', 'data-resizer': 'true',
                  onPointerDown: event => onNodeResizePointerDown(event, id),
                  onPointerMove: onNodeResizePointerMove,
                  onPointerUp: onNodeResizePointerUp,
                  onPointerCancel: onNodeResizePointerUp,
                  onClick: event => event.stopPropagation(),
                },
                  h('rect', { className: 'dsm-snode-resizer-bg', x: w - 6 * px, y: nodeH - 6 * px, width: 18 * px, height: 18 * px, rx: 5 * px }),
                  h('path', { className: 'dsm-snode-resizer-icon', d: `M${w - 2 * px} ${nodeH + 8 * px} L${w + 8 * px} ${nodeH - 2 * px} M${w - 2 * px} ${nodeH + 2 * px} L${w + 2 * px} ${nodeH - 2 * px}` }),
                ) : null,
              ),
            )
          })

          const bgPad = Math.max(visibleWorld.w, visibleWorld.h) * 1.5
          const svgChildren = [h('rect', {
            key: 'canvas-bg', className: 'dsm-canvas-bg',
            x: visibleWorld.x - bgPad, y: visibleWorld.y - bgPad,
            width: visibleWorld.w + bgPad * 2, height: visibleWorld.h + bgPad * 2,
            fill: `url(#${dotsId})`,
          }), ...edges, ...nodeElements,
            edgeOverlay.length > 0 ? h('g', { key: 'edges-overlay', className: 'dsm-edges-overlay' }, edgeOverlay) : null]
          if (connectDrag) {
            const sp = layout.positions[connectDrag.sourceId]
            if (sp) {
              const sourceSize = resolveNodeSize(connectDrag.sourceId)
              const sx = sp.x + sourceSize.w / 2
              const sy = connectDrag.dir === 'target' ? sp.y : sp.y + sourceSize.h
              const bend = Math.max(40, Math.min(160, Math.abs(connectDrag.y - sy) / 1.5))
              svgChildren.push(h('path', {
                key: 'connect-ghost', className: 'dsm-connect-ghost',
                d: `M ${sx} ${sy} C ${sx} ${sy + (connectDrag.dir === 'target' ? -bend : bend)}, ${connectDrag.x} ${connectDrag.y - bend}, ${connectDrag.x} ${connectDrag.y}`,
              }))
            }
          }
          if (selectedEdge && selectedFrom && selectedTo) {
            const selectedAnchor = anchors.get(edgeKey(selectedEdge))
            const sa = selectedAnchor?.source || { x: selectedFrom.x + resolveNodeSize(selectedEdge.from).w / 2, y: selectedFrom.y + resolveNodeSize(selectedEdge.from).h }
            const ta = selectedAnchor?.target || { x: selectedTo.x + resolveNodeSize(selectedEdge.to).w / 2, y: selectedTo.y }
            // A "disconnect" button at the edge midpoint.
            const midX = (sa.x + ta.x) / 2
            const midY = (sa.y + ta.y) / 2
            const ddR = 12 / view.scale
            const ddHit = 20 / view.scale
            svgChildren.push(
              h('g', {
                key: 'edge-disconnect',
                className: 'dsm-edge-disconnect',
                transform: `translate(${midX} ${midY})`,
                onPointerDown: event => event.stopPropagation(),
                onClick: event => { event.stopPropagation(); disconnectEdge(selectedEdge) },
              },
                h('title', { key: 'title' }, T('edgeRemoveHint')),
                h('circle', { key: 'hit', className: 'dsm-edge-disconnect-hit', r: ddHit }),
                h('circle', { key: 'bg', className: 'dsm-edge-disconnect-bg', r: ddR }),
                h('path', { key: 'x', className: 'dsm-edge-disconnect-x', d: `M${-ddR * 0.4} ${-ddR * 0.4} L${ddR * 0.4} ${ddR * 0.4} M${ddR * 0.4} ${-ddR * 0.4} L${-ddR * 0.4} ${ddR * 0.4}` }),
              ),
            )
          }
          if (edgeDrag) {
            svgChildren.push(h('line', {
              key: 'edge-ghost', className: 'dsm-edge-ghost',
              x1: edgeDrag.fixedX, y1: edgeDrag.fixedY, x2: edgeDrag.x, y2: edgeDrag.y,
            }))
          }
          // Ask box embedded in the selected node (the question follows it).
          const inlineAsk = (() => {
            if (!askAnchorNode || !askAnchorId || smooth) return null
            const anchorPosition = layout.positions[askAnchorId]
            if (!anchorPosition) return null
            const anchorSize = resolveNodeSize(askAnchorId)
            const nodeScreenH = anchorSize.h * view.scale
            const showMeta = nodeScreenH >= 90
            if (!showMeta) return null
            const width = anchorSize.w * view.scale - 20
            if (width < 120) return null
            const plan = planAskForAnchor(askAnchorId)
            return h('div', {
              className: 'dsm-inline-ask dsm-overlay',
              style: {
                left: view.x + anchorPosition.x * view.scale + 10,
                top: view.y + anchorPosition.y * view.scale + metaHeaderPx + 1,
                width,
                minHeight: Math.max(24, nodeScreenH - metaHeaderPx - 6),
              },
              onPointerDown: event => event.stopPropagation(),
              onClick: event => event.stopPropagation(),
              onDoubleClick: event => event.stopPropagation(),
            },
              contextIds.length ? h('div', { className: 'dsm-inline-chips' }, contextIds.map(id => h('span', { key: id, className: 'dsm-chip' },
                h('span', { className: 'dsm-chip-label' }, map.nodes?.[id] ? (map.nodes[id].text || id).slice(0, 42) : id),
                h('button', { type: 'button', className: 'dsm-mini', onClick: () => toggleContext(id), title: T('removeContext') }, '×'),
              ))) : null,
              streaming && streamText ? h('div', { className: 'dsm-inline-stream' }, streamText) : null,
              h('div', { className: 'dsm-inline-row' },
                h('textarea', {
                  ref: askInputRef,
                  className: 'dsm-inline-input',
                  rows: 1,
                  value: text,
                  disabled: streaming || mainBusy,
                  placeholder: T('askAfterNode'),
                  title: T('askHint'),
                  onChange: event => setText(event.target.value),
                  onKeyDown: event => { if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); void sendFromAnchor() } },
                }),
                h('button', {
                  type: 'button', className: 'dsm-inline-send',
                  disabled: streaming || mainBusy || !text.trim() || !plan,
                  title: streaming || mainBusy ? T('sending') : T('send'),
                  'aria-label': T('send'),
                  onClick: () => { void sendFromAnchor() },
                }, h(Glyph, { name: 'send', size: 17 })),
              ),
            )
          })()
          // Mainline locator rail (ThoughtDAG-style): one bar per mainline node,
          // colored by role, with a card on hover and click/double-click jumps.
          const mainlineNodes = (() => {
            const chain = Array.isArray(map.threads?.main?.chain) ? map.threads.main.chain : []
            return chain
              .map(id => ({ id, node: map.nodes?.[id], pos: layout.positions[id] }))
              .filter(item => item.node && item.pos)
          })()
          const locatorLast = mainlineNodes[mainlineNodes.length - 1]
          const locatorLabel = locatorLast
            ? (formatMonthDay(locatorLast.node.createdAt) || String(mainlineNodes.length))
            : ''
          const locatorHoverNode = locatorHover ? map.nodes?.[locatorHover.id] : null
          const locatorCard = locatorHoverNode ? (() => {
            const node = locatorHoverNode
            const preview = String(node.text || '').replace(/\s+/g, ' ').trim()
            const title = preview.length > 84 ? `${preview.slice(0, 84)}…` : preview
            const meta = `${T('mainline')} · ${T(roleKey(node.role))} · #${node.seq ?? '?'} · ${formatTokens(node.tokens)} tok`
            return h('div', { className: 'dsm-locator-card', style: { left: locatorHover.x, top: locatorHover.y } },
              h('div', { className: 'dsm-locator-card-title' }, title),
              h('div', { className: 'dsm-locator-card-meta' }, meta),
              node.contextIds?.length ? h('div', { className: 'dsm-locator-card-meta' }, `${T('context')} ${node.contextIds.length}`) : null,
              node.compacted ? h('div', { className: 'dsm-locator-card-meta' }, T('compacted')) : null,
              node.createdAt ? h('div', { className: 'dsm-locator-card-meta' }, `${T('createdAt')} ${formatStamp(node.createdAt)}`) : null,
              node.updatedAt ? h('div', { className: 'dsm-locator-card-meta' }, `${T('updatedAt')} ${formatStamp(node.updatedAt)}`) : null,
              h('div', { className: 'dsm-locator-card-hint' }, T('locatorHint')),
            )
          })() : null
          const locatorCardElement = locatorCard
            ? (ReactDOM && ReactDOM.createPortal ? ReactDOM.createPortal(locatorCard, document.body) : locatorCard)
            : null
          return h('div', { className: 'dsm-map', onDragStart: event => event.preventDefault() },
            h('div', {
              ref: containerRef,
              className: `dsm-canvas${panning ? ' is-panning' : ''}`,
              onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp,
              onDoubleClick: onCanvasDoubleClick,
            },
              h('svg', {
                className: 'dsm-edges',
                style: { '--dsm-u': String(1 / view.scale) },
                width: Math.max(1, size.w),
                height: Math.max(1, size.h),
                viewBox: `0 0 ${Math.max(1, size.w)} ${Math.max(1, size.h)}`,
                'aria-hidden': true,
              },
                h('defs', { key: 'defs' },
                  h('pattern', { id: dotsId, width: 24, height: 24, patternUnits: 'userSpaceOnUse' },
                    h('circle', { className: 'dsm-dot', cx: 12, cy: 12, r: 1.15 }),
                  ),
                  ...['accent', 'warm', 'file'].map(color => h('marker', {
                    key: `arrow-${color}`, id: `${dotsId}-arrow-${color}`,
                    viewBox: '-10 -10 20 20', markerWidth: 18, markerHeight: 18, markerUnits: 'strokeWidth',
                    orient: 'auto-start-reverse', refX: 0, refY: 0,
                  },
                    h('polyline', {
                      points: '-5,-4 0,0 -5,4 -5,-4',
                      fill: `var(--dsm-${color})`, stroke: `var(--dsm-${color})`, strokeWidth: 1,
                      strokeLinecap: 'round', strokeLinejoin: 'round',
                    }),
                  )),
                ),
                h('g', { className: `dsm-world${smooth ? ' is-smooth' : ''}`, style: { transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`, transformOrigin: '0 0' } }, svgChildren),
              ),
              inlineAsk,
              mainlineNodes.length > 0 ? h('div', { className: 'dsm-locator dsm-overlay', title: T('locatorRailTitle'), onPointerDown: event => event.stopPropagation() },
                h('div', { className: 'dsm-locator-head' },
                  h(Glyph, { name: 'clock', size: 15 }),
                  h('span', { className: 'dsm-locator-date' }, locatorLabel),
                ),
                h('div', { className: 'dsm-locator-bars' },
                  mainlineNodes.map(({ id, node, pos }) => {
                    const nsize = resolveNodeSize(id)
                    const visible = pos.x < visibleWorld.x + visibleWorld.w && pos.x + nsize.w > visibleWorld.x && pos.y < visibleWorld.y + visibleWorld.h && pos.y + nsize.h > visibleWorld.y
                    const width = 16 + Math.min(34, Math.round(Math.sqrt(Math.max(0, node.tokens || 0)) * 2.4))
                    return h('button', {
                      key: id, type: 'button', 'aria-label': T('locatorRailTitle'),
                      className: `dsm-locator-bar role-${node.role}${visible ? ' is-visible' : ''}${selectedId === id ? ' is-selected' : ''}${node.compacted ? ' is-compacted' : ''}`,
                      title: T('locatorHint'),
                      onClick: event => { event.stopPropagation(); centerOnNode(id) },
                      onDoubleClick: event => {
                        event.stopPropagation()
                        setSelectedId(id)
                        setSelectedEdgeKey(null)
                        centerOnNode(id, true)
                      },
                      onPointerEnter: event => {
                        const rect = event.currentTarget.getBoundingClientRect()
                        setLocatorHover({
                          id,
                          x: Math.min(window.innerWidth - 316, rect.right + 12),
                          y: Math.max(8, Math.min(window.innerHeight - 170, rect.top - 6)),
                        })
                      },
                      onPointerLeave: () => setLocatorHover(prev => (prev && prev.id === id ? null : prev)),
                    }, h('span', { className: 'dsm-locator-seg', style: { width: `${width}px` } }))
                  }),
                ),
              ) : null,
              locatorCardElement,
              h('div', { className: 'dsm-bottom-texture', 'aria-hidden': true }),
              h('div', { ref: toolbarRef, className: 'dsm-toolbar dsm-overlay', onPointerDown: event => event.stopPropagation() },
                h('div', { className: 'dsm-toolbar-lead' },
                  h('span', { className: 'dsm-toolbar-title' }, map.name),
                  map.mainlineSessionId
                    ? h('span', { className: 'dsm-status-pill', title: T('mainlineBound') }, h('span', { className: 'dsm-status-dot' }), `${T('mainline')} · ${shortId(map.mainlineSessionId)}`)
                    : h('span', { className: 'dsm-toolbar-meta' }, T('noMainline')),
                ),
                h('span', { className: 'dsm-grow' }),
                models.length > 0 ? h('div', { className: 'dsm-toolbar-group' },
                  h(MenuSelect, {
                    className: 'dsm-toolbar-model',
                    value: modelId,
                    options: models.map(item => ({
                      value: `${item.provider}/${item.model}`,
                      label: item.label || item.model,
                      group: item.group || item.provider,
                    })),
                    onChange: setModelId,
                    disabled: streaming || mainBusy,
                    title: T('model'),
                    icon: 'model',
                    placeholder: T('model'),
                  }),
                ) : null,
                h('div', { className: 'dsm-toolbar-group' },
                  map.mainlineSessionId
                    ? null
                    : h(Btn, { small: true, onClick: openMainline, title: T('selectMainline') }, h(Glyph, { name: 'back' }), T('selectMainline')),
                  h(Btn, { small: true, onClick: openImport, title: T('importHistory') }, h(Glyph, { name: 'history' }), T('importHistory')),
                  h(Btn, { small: true, onClick: openMaterial, title: T('addMaterial') }, h(Glyph, { name: 'plus' }), T('addMaterial')),
                  h(Btn, { small: true, onClick: () => {
                    const fallback = target?.kind === 'thread' ? threadTailNodeId(target.threadId) : threadTailNodeId('main')
                    createBranch(selectedNode ? [selectedNode.id] : (fallback ? [fallback] : []))
                  }, title: T('newBranch') }, h(Glyph, { name: 'branch' }), T('newBranch')),
                  onOpenPanel ? h(Btn, { small: true, onClick: onOpenPanel, title: T('openInPanel') }, h(Glyph, { name: 'open' })) : null,
                  toggleFullscreen ? h(Btn, { small: true, onClick: event => toggleFullscreen(event.currentTarget), title: fullscreen ? T('exitFullscreen') : T('fullscreen') }, h(Glyph, { name: fullscreen ? 'collapse' : 'fullscreen' })) : null,
                ),
              ),
              nodeCount === 0 ? h('div', { className: 'dsm-empty dsm-overlay' },
                h('strong', null, T('emptyMap')),
                h('span', { className: 'dsm-hint' }, T('emptyHint')),
                h('div', { className: 'dsm-actions' },
                  h(Btn, { small: true, onClick: openMainline }, T('selectMainline')),
                  h(Btn, { small: true, onClick: openImport }, T('importHistory')),
                ),
              ) : null,
              ...renderPinnedCards(),
              renderInspector(),
              h('div', { ref: minimapRef, className: 'dsm-minimap dsm-overlay', onPointerDown: onMinimapPointerDown, onPointerMove: onMinimapPointerMove, onPointerUp: onMinimapPointerUp, onPointerCancel: onMinimapPointerUp, title: T('minimapHint') },
                h('svg', { width: mmW, height: mmH, viewBox: `0 0 ${mmW} ${mmH}`, 'aria-hidden': true },
                  h('g', {
                    className: 'dsm-mm-world',
                    transform: `translate(${-mmBaseX * mmScale} ${-mmBaseY * mmScale}) scale(${mmScale})`,
                  }, minimapNodes),
                  h('path', { className: 'dsm-mm-mask', d: mmMask, fillRule: 'evenodd' }),
                ),
              ),
              h('div', { className: 'dsm-controls dsm-overlay', onPointerDown: event => event.stopPropagation() },
                h('button', { type: 'button', className: 'dsm-ctrl-btn', title: T('zoomIn'), onClick: () => zoomBy(1.18) }, h(Glyph, { name: 'plus', size: 15 })),
                h('button', { type: 'button', className: 'dsm-ctrl-btn', title: T('zoomOut'), onClick: () => zoomBy(0.85) }, h(Glyph, { name: 'minus', size: 15 })),
                h('button', { type: 'button', className: 'dsm-ctrl-btn', title: T('fitAll'), onClick: () => fitTo(nodeIds) }, h(Glyph, { name: 'fit', size: 15 })),
                h('button', { type: 'button', className: 'dsm-ctrl-btn', title: T('backToMainline'), onClick: backToMainline }, h(Glyph, { name: 'back', size: 15 })),
              ),
              notice ? h('div', { className: `dsm-toast dsm-overlay${notice.tone === 'error' ? ' error' : ''}`, style: { top: toolbarH + 12 } }, notice.text) : null,
            ),
            dialog?.type === 'import' ? h(ImportDialog, {
              mapId,
              onClose: () => setDialog(null),
              onDone: () => { refresh(); onLibraryChange?.(); notify(T('importDone')) },
            }) : null,
            dialog?.type === 'material' ? h(MaterialDialog, {
              mapId,
              onClose: () => setDialog(null),
              onDone: () => { refresh(); notify(T('materialAdded')) },
            }) : null,
            dialog?.type === 'mainline' ? h(SessionPickerDialog, {
              title: T('selectMainline'),
              onClose: () => setDialog(null),
              onPick: async session => {
                await api(`/maps/${encodeURIComponent(mapId)}`, { method: 'PATCH', body: JSON.stringify({ mainlineSessionId: session.id }) })
                refresh()
                onLibraryChange?.()
                notify(T('mainlineBound'))
              },
            }) : null,
            dialog?.type === 'deleteEdge' ? h(ConfirmDialog, {
              title: T('edgeDisconnect'),
              message: T('edgeSplitConfirm'),
              onConfirm: async () => { await performDisconnect(dialog.edge) },
              onClose: () => setDialog(null),
            }) : null,
          )
        }

        // ── main panel: library tree + canvas ─────────────────────────────
        function MindMapPanel() {
          const [library, setLibrary] = useState(null)
          const [loading, setLoading] = useState(true)
          const [error, setError] = useState(null)
          const [selectedMapId, setSelectedMapId] = useState(lastSelectedMapId)
          const [expanded, setExpanded] = useState({})
          const [dialog, setDialog] = useState(null)
          const libraryLoadingRef = useRef(false)
          const libraryQueuedRef = useRef(false)

          const loadLibrary = useCallback(async () => {
            if (libraryLoadingRef.current) { libraryQueuedRef.current = true; return null }
            libraryLoadingRef.current = true
            try {
              const value = await api('/library')
              setLibrary(prev => {
                try { return JSON.stringify(prev) === JSON.stringify(value) ? prev : value } catch { return value }
              })
              setError(null)
              return value
            } catch (err) {
              setError(errorText(err))
              return null
            } finally {
              libraryLoadingRef.current = false
              setLoading(false)
              if (libraryQueuedRef.current) {
                libraryQueuedRef.current = false
                void loadLibrary()
              }
            }
          }, [])

          useEffect(() => {
            void loadLibrary()
            const timer = setInterval(() => { if (document.visibilityState !== 'hidden') void loadLibrary() }, 5000)
            const onVisible = () => { if (document.visibilityState !== 'hidden') void loadLibrary() }
            document.addEventListener('visibilitychange', onVisible)
            return () => {
              clearInterval(timer)
              document.removeEventListener('visibilitychange', onVisible)
            }
          }, [loadLibrary])

          useEffect(() => {
            const opener = () => setDialog({ type: 'newMap' })
            openNewMapDialog = opener
            if (pendingNewMap) { pendingNewMap = false; opener() }
            return () => { if (openNewMapDialog === opener) openNewMapDialog = null }
          }, [])

          useEffect(() => {
            const opener = id => { selectMap(id); void loadLibrary() }
            openMapInPanel = opener
            if (pendingMapSelection) {
              const id = pendingMapSelection
              pendingMapSelection = null
              opener(id)
            }
            return () => { if (openMapInPanel === opener) openMapInPanel = null }
          }, [loadLibrary])

          useEffect(() => {
            if (!library || !selectedMapId) return
            const chain = []
            let map = library.maps?.find(item => item.id === selectedMapId)
            let folderId = map?.folderId ?? null
            const folderById = new Map((library.folders || []).map(folder => [folder.id, folder]))
            while (folderId && !chain.includes(folderId) && chain.length < 64) {
              chain.push(folderId)
              folderId = folderById.get(folderId)?.parentId ?? null
            }
            if (chain.length > 0) {
              setExpanded(prev => {
                let changed = false
                const next = { ...prev }
                for (const id of chain) {
                  if (!next[id]) { next[id] = true; changed = true }
                }
                return changed ? next : prev
              })
            }
          }, [library, selectedMapId])

          function selectMap(id) {
            lastSelectedMapId = id
            setSelectedMapId(id)
          }

          const folders = library?.folders || []
          const mapsMeta = library?.maps || []
          const folderById = new Map(folders.map(folder => [folder.id, folder]))
          const mapsByFolder = new Map()
          for (const meta of mapsMeta) {
            const key = meta.folderId ?? ''
            if (!mapsByFolder.has(key)) mapsByFolder.set(key, [])
            mapsByFolder.get(key).push(meta)
          }
          for (const list of mapsByFolder.values()) list.sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0))
          const childFolders = new Map()
          for (const folder of folders) {
            const key = folder.parentId ?? ''
            if (!childFolders.has(key)) childFolders.set(key, [])
            childFolders.get(key).push(folder)
          }
          for (const list of childFolders.values()) list.sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0))

          function renderFolder(folder, depth) {
            const open = expanded[folder.id] === true
            const children = childFolders.get(folder.id) || []
            const mapsHere = mapsByFolder.get(folder.id) || []
            return h('div', { key: folder.id },
              h('div', { className: 'dsm-tree-row', style: { paddingLeft: 4 + depth * 12 }, onClick: () => setExpanded(prev => ({ ...prev, [folder.id]: !open })) },
                h('span', { className: 'dsm-tree-caret' }, open ? '▾' : '▸'),
                h('span', { className: 'dsm-tree-ic' }, h('svg', { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6 }, h('path', { d: 'M3 7.5a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' }))),
                h('span', { className: 'dsm-tree-name' }, folder.name),
                h('span', { className: 'dsm-row-actions', onClick: event => event.stopPropagation() },
                  h('button', { type: 'button', className: 'dsm-mini', title: T('newSubfolder'), onClick: () => setDialog({ type: 'newFolder', parentId: folder.id }) }, '＋'),
                  h('button', { type: 'button', className: 'dsm-mini', title: T('rename'), onClick: () => setDialog({ type: 'renameFolder', folder }) }, '✎'),
                  h('button', { type: 'button', className: 'dsm-mini', title: T('remove'), onClick: () => setDialog({ type: 'deleteFolder', folder }) }, '×'),
                ),
              ),
              open ? h('div', { className: 'dsm-tree-children' },
                children.map(child => renderFolder(child, 0)),
                mapsHere.map(meta => renderMapRow(meta)),
              ) : null,
            )
          }

          function renderMapRow(meta) {
            return h('div', {
              key: meta.id,
              className: `dsm-tree-row${selectedMapId === meta.id ? ' is-selected' : ''}`,
              onClick: () => selectMap(meta.id),
              role: 'button', tabIndex: 0,
              onKeyDown: event => { if (event.key === 'Enter') selectMap(meta.id) },
            },
              h('span', { className: 'dsm-tree-caret' }, ''),
              h('span', { className: 'dsm-tree-ic' }, h(MapGlyph, { size: 14 })),
              h('span', { className: 'dsm-tree-name' }, meta.name),
              meta.mainlineSessionId ? h('span', { className: 'dsm-list-sub', title: meta.mainlineSessionId }, shortId(meta.mainlineSessionId)) : null,
              h('span', { className: 'dsm-row-actions', onClick: event => event.stopPropagation() },
                h('button', { type: 'button', className: 'dsm-mini', title: T('rename'), onClick: () => setDialog({ type: 'renameMap', meta }) }, '✎'),
                h('button', { type: 'button', className: 'dsm-mini', title: T('remove'), onClick: () => setDialog({ type: 'deleteMap', meta }) }, '×'),
              ),
            )
          }

          async function refreshAll() {
            await loadLibrary()
          }

          async function createFolder(name, parentId) {
            await api('/folders', { method: 'POST', body: JSON.stringify({ name: name || T('untitledFolder'), parentId }) })
            if (parentId) setExpanded(prev => ({ ...prev, [parentId]: true }))
            await refreshAll()
          }
          async function createMap(name, folderId) {
            const created = await api('/maps', { method: 'POST', body: JSON.stringify({ name: name || T('untitledMap'), folderId }) })
            selectMap(created.id)
            await refreshAll()
          }
          async function renameFolder(folder, name) {
            await api(`/folders/${encodeURIComponent(folder.id)}`, { method: 'PATCH', body: JSON.stringify({ name }) })
            await refreshAll()
          }
          async function renameMap(meta, name) {
            await api(`/maps/${encodeURIComponent(meta.id)}`, { method: 'PATCH', body: JSON.stringify({ name }) })
            await refreshAll()
          }
          async function removeFolder(folder) {
            await api(`/folders/${encodeURIComponent(folder.id)}`, { method: 'DELETE' })
            await refreshAll()
          }
          async function removeMap(meta) {
            await api(`/maps/${encodeURIComponent(meta.id)}`, { method: 'DELETE' })
            if (selectedMapId === meta.id) { selectMap(null); }
            await refreshAll()
          }

          const selectedMeta = selectedMapId ? mapsMeta.find(item => item.id === selectedMapId) : null
          const rootFolders = childFolders.get('') || []
          const rootMaps = mapsByFolder.get('') || []

          return h('div', { className: 'dsm-root' },
            h('div', { className: 'dsm-library' },
              h('div', { className: 'dsm-lib-head' },
                h(MapGlyph, { size: 16 }),
                h('span', { className: 'dsm-grow' }, T('library')),
                h(Btn, { small: true, onClick: () => setDialog({ type: 'newFolder', parentId: null }), title: T('newFolder') }, '＋'),
                h(Btn, { small: true, onClick: () => setDialog({ type: 'newMap' }), title: T('newMap') }, T('newMap')),
              ),
              h('div', { className: 'dsm-lib-body' },
                loading ? h(Spinner) : error ? h('div', { className: 'dsm-lib-empty' }, `${T('error')}${error}`) : (!library || (folders.length === 0 && mapsMeta.length === 0))
                  ? h('div', { className: 'dsm-lib-empty' }, T('emptyLibrary'))
                  : h(React.Fragment, null,
                    rootFolders.map(folder => renderFolder(folder, 0)),
                    rootMaps.map(meta => renderMapRow(meta)),
                  ),
              ),
            ),
            h('div', { className: 'dsm-main' },
              selectedMeta
                ? h(MapView, { key: selectedMeta.id, mapId: selectedMeta.id, onLibraryChange: refreshAll })
                : h('div', { className: 'dsm-empty-main' },
                    h(MapGlyph, { size: 36 }),
                    h('div', { className: 'dsm-hint' }, T('emptyLibrary')),
                    h('div', { className: 'dsm-actions' },
                      h(Btn, { small: true, onClick: () => setDialog({ type: 'newFolder', parentId: null }) }, T('newFolder')),
                      h(Btn, { small: true, primary: true, onClick: () => setDialog({ type: 'newMap' }) }, T('newMap')),
                    ),
                  ),
            ),
            dialog?.type === 'newFolder' ? h(NameDialog, {
              title: T('newFolder'),
              label: T('folderName'),
              folders,
              folderLabel: T('parentFolder'),
              initialFolderId: dialog.parentId ?? null,
              onSubmit: async (name, folderId) => { await createFolder(name || T('untitledFolder'), folderId) },
              onClose: () => setDialog(null),
            }) : null,
            dialog?.type === 'newMap' ? h(NameDialog, {
              title: T('newMap'),
              label: T('mapName'),
              folders,
              folderLabel: T('selectFolder'),
              hint: T('newMapHint'),
              onSubmit: async (name, folderId) => { await createMap(name || T('untitledMap'), folderId) },
              onClose: () => setDialog(null),
            }) : null,
            dialog?.type === 'renameFolder' ? h(NameDialog, {
              title: T('rename'),
              label: T('folderName'),
              initialValue: dialog.folder.name,
              onSubmit: async name => { await renameFolder(dialog.folder, name || dialog.folder.name) },
              onClose: () => setDialog(null),
            }) : null,
            dialog?.type === 'renameMap' ? h(NameDialog, {
              title: T('rename'),
              label: T('mapName'),
              initialValue: dialog.meta.name,
              onSubmit: async name => { await renameMap(dialog.meta, name || dialog.meta.name) },
              onClose: () => setDialog(null),
            }) : null,
            dialog?.type === 'deleteFolder' ? h(ConfirmDialog, {
              title: T('remove'),
              message: T('deleteFolderConfirm'),
              onConfirm: async () => { await removeFolder(dialog.folder) },
              onClose: () => setDialog(null),
            }) : null,
            dialog?.type === 'deleteMap' ? h(ConfirmDialog, {
              title: T('remove'),
              message: T('deleteMapConfirm'),
              onConfirm: async () => { await removeMap(dialog.meta) },
              onClose: () => setDialog(null),
            }) : null,
          )
        }

        function TabTitle() {
          return h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '5px' } }, h(MapGlyph, { size: 14 }), T('tab'))
        }

        /** Resolve the current session's map and render its canvas (tab/panel/view). */
        function SessionMapView({ sessionId, compact, fullscreen, toggleFullscreen, hideComposer, openPanel }) {
          const [mapId, setMapId] = useState(null)
          const [loading, setLoading] = useState(true)
          const [error, setError] = useState(null)
          const [name, setName] = useState('')
          const reload = useCallback(async () => {
            if (!sessionId) { setLoading(false); return }
            try {
              const value = await api(`/maps/by-session/${encodeURIComponent(sessionId)}`)
              setMapId(value.mapId ?? null)
              setError(null)
            } catch (err) {
              setError(errorText(err))
            } finally {
              setLoading(false)
            }
          }, [sessionId])
          useEffect(() => { void reload() }, [reload])
          async function create() {
            try {
              const created = await api('/maps', { method: 'POST', body: JSON.stringify({ name: name.trim() || T('untitledMap'), mainlineSessionId: sessionId }) })
              setMapId(created.id)
              setError(null)
            } catch (err) {
              setError(errorText(err))
            }
          }
          if (loading) return h('div', { className: 'dsm-session-view' }, h(Spinner))
          if (error) {
            return h('div', { className: 'dsm-session-view' },
              h('div', { className: 'dsm-status' }, `${T('error')}${error}`),
              h(Btn, { small: true, onClick: () => { setLoading(true); void reload() } }, T('retry')),
            )
          }
          if (!mapId) {
            return h('div', { className: 'dsm-session-view' },
              h('div', { className: 'dsm-empty-main' },
                h(MapGlyph, { size: 32 }),
                h('div', { className: 'dsm-hint' }, T('noMapBound')),
                h('input', { className: 'dsm-input', placeholder: T('mapForSessionName'), value: name, onChange: event => setName(event.target.value), style: { maxWidth: 240 } }),
                h(Btn, { primary: true, onClick: create }, T('createMapForSession')),
              ),
            )
          }
          return h(MapView, {
            key: mapId,
            mapId,
            compact,
            fullscreen,
            toggleFullscreen,
            hideComposer,
            onOpenPanel: openPanel ? () => requestOpenMap(mapId) : undefined,
          })
        }

        function MindMapTab(props) {
          const tabInfo = typeof props.useTabInfo === 'function' ? props.useTabInfo() : null
          const fullscreen = tabInfo?.sidebar?.fullscreen === true
          return h(SessionMapView, {
            sessionId: props.sessionId,
            compact: true,
            fullscreen,
            openPanel: true,
            toggleFullscreen: element => {
              try {
                const target = ctx.sidebarRight?.commandTarget(element ?? null)
                if (target) ctx.sidebarRight.toggleFullscreen(target)
              } catch { /* ignore */ }
            },
          })
        }

        /** Conversation-view tab next to Chat / Trajectory; shows this session's map. */
        function MindMapConversationView(props) {
          const rootRef = useRef(null)
          const sessionId = props.sessionId
          useEffect(() => {
            const root = rootRef.current
            if (!root) return undefined
            const scroller = root.closest('[data-conversation-scroll]')
            const seat = scroller ? scroller.querySelector('[data-composer-seat]') : null
            if (!seat) return undefined
            const previous = seat.style.display
            seat.style.display = 'none'
            return () => { seat.style.display = previous }
          }, [sessionId])
          return h('div', { ref: rootRef, className: 'dsm-conv-view' },
            h(SessionMapView, {
              sessionId,
              compact: false,
              hideComposer: false,
              openPanel: false,
            }),
          )
        }

        function NewMapAction(props) {
          const wide = props.wide !== false
          return h(React.Fragment, null,
            props.children,
            h('button', {
              type: 'button',
              className: 'dsm-newmap-btn',
              onClick: requestNewMap,
              title: T('newMap'),
              'aria-label': T('newMap'),
            }, h(MapGlyph, { size: 14 }), wide ? T('newMap') : null),
          )
        }

        // ── registrations ────────────────────────────────────────────────
        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID, locale: NS, inject: () => ({}) }, MindMapPanel))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: PANEL_ID, order: 28, locale: NS, label: () => T('panel'),
        }, PanelIcon))
        ctx.effect(() => ctx.sidebarRightTabs.register({
          id: 'dsh-mindmap',
          kind: TAB_KIND,
          keepMounted: true,
          title: () => T('tab'),
          guide: [{
            id: 'mindmap',
            order: 36,
            title: () => T('tab'),
            description: () => T('tabDesc'),
            icon: GuideIcon,
          }],
        }), 'mindmap: right sidebar tab type')
        ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab', key: 'dsh-mindmap', locale: NS,
        }, MindMapTab))
        ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab.title', key: 'dsh-mindmap',
        }, TabTitle))
        ctx.slots.inject('sidebar.session.action', () => ctx.slots.register({
          name: 'sidebar.session.action', id: 'dsh-mindmap', locale: NS,
        }, NewMapAction))

        // Conversation view tab next to Chat / Trajectory: switches the main
        // session view to this session's mind map.
        ctx.slots.inject('conversation.view', () => ctx.slots.register({
          name: 'conversation.view',
          id: 'mindmap',
          order: 20,
          label: () => T('tab'),
          locale: NS,
        }, MindMapConversationView))
      },
    }
  },
})
