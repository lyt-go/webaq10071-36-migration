/**
 * 版本目录图册页控制器：所有 /releases/rN/index.html | desk.html 共用。
 * 版本号取自 <html data-release="rN">。
 */
import { releaseDesk } from './release-store.js'

const releaseId = document.documentElement.dataset.release
const openBtn = document.querySelector('#open')
const profileBox = document.querySelector('#profile')
const banner = document.querySelector('[data-testid="access-banner"]')
const continueBtn = document.querySelector('#continue-review')

function text(slot, value) {
  const node = document.querySelector(`[data-slot="${slot}"]`)
  if (node) node.textContent = value
}

function renderSegments(container, segments, { archived = false } = {}) {
  const wrap = document.createElement('div')
  wrap.className = archived ? 'archived-record' : ''
  wrap.setAttribute('data-testid', archived ? 'archived-profile' : 'live-profile')
  if (archived) {
    const heading = document.createElement('h2')
    heading.textContent = '原剖面记录（来自留存登记，不依赖已淘汰的在线制品）'
    const meta = document.createElement('p')
    meta.className = 'record-meta'
    meta.setAttribute('data-testid', 'archived-record-meta')
    meta.textContent = `记录编号 ${segments.recordCode ?? 'PROFILE-R1'} ｜ 来源发布 r1 ｜ 三段路线原始数据逐字留存`
    wrap.append(heading, meta)
  }
  const list = document.createElement('ol')
  list.setAttribute('data-testid', archived ? 'archived-segment-list' : 'segment-list')
  for (const segment of segments) {
    const row = document.createElement('li')
    row.setAttribute('data-testid', `segment-${segment.name}`)
    row.textContent = `${segment.name}：${segment.start} 至 ${segment.finish} 米`
    list.append(row)
  }
  wrap.append(list)
  container.replaceChildren(wrap)
  return wrap
}

function setBanner(kind, html) {
  if (!banner) return
  banner.className = `access-banner ${kind}`
  banner.innerHTML = html
}

function paintInitial({ recordOpen = true } = {}) {
  const state = releaseDesk.getState()
  const rel = state.releases[releaseId]
  if (!rel) {
    if (profileBox) profileBox.innerHTML = '<p class="profile-blocked">未知发布版本。</p>'
    return
  }

  text('release-label', rel.label)
  text('provenance-release', rel.label)
  text('provenance-dir', rel.dir)
  text('credential-id', rel.credential.credentialId)
  text('route-name', rel.profile.routeName)

  const roleBadge = document.querySelector('[data-slot="role-badge"]')
  if (roleBadge) {
    roleBadge.textContent = `${rel.label} · ${rel.roleLabel}`
    roleBadge.className = `badge ${rel.role === 'current' ? 'current' : rel.role === 'previous' ? 'previous' : 'evicted'}`
  }
  const artifactBadge = document.querySelector('[data-slot="artifact-badge"]')
  if (artifactBadge) {
    artifactBadge.textContent = rel.completeArtifact ? '完整制品在位（保留容量内）' : '完整制品已淘汰（超出两套上限）'
    artifactBadge.className = `badge ${rel.completeArtifact ? 'current' : 'evicted'}`
  }

  // 登记本次图册打开（加载记录只归属当前版本，crossVersion 恒为 false）。
  // 仅首次绘制时登记；跨标签页刷新只更新展示，不重复登记访问。
  let accessId = `ACCESS-${releaseId.toUpperCase()}-...`
  if (recordOpen) {
    const opening = releaseDesk.recordAtlasOpen(releaseId, { path: location.pathname })
    accessId = opening.access?.id ?? opening.load.id
  } else {
    const groups = releaseDesk.accessGroups(state)
    const known = releaseId === 'r1' ? groups.oldOpens[0] : [...groups.newAccesses].reverse()[0]
    if (known) accessId = known.id
  }

  if (releaseId === 'r1') {
    setBanner(
      'waiting',
      `<strong>r1 图册已经打开，剖面还在等待。</strong><br>访问登记 ${accessId}；r1 完整制品已不在“最多两套完整制品”的保留位内（r3 发布后保留 r2、r3）。直接查看剖面将得不到任何路线，但原记录可通过「继续复核原剖面」读取。`,
    )
  } else if (releaseId === 'r2') {
    setBanner(
      'ok',
      `<strong>r2 是可供发布员退回的上一个版本。</strong><br>访问登记 ${accessId}；r2 完整制品在位，版本资格凭据 ${rel.credential.credentialId} 有效，点击按钮即可读取沿线剖面。`,
    )
  } else {
    setBanner(
      'ok',
      `<strong>r3 是本次新发布的当前版本。</strong><br>本次打开登记为新访问 ${accessId}，加载序列只记录在 /releases/r3 下；工作台与图册均可办理。`,
    )
  }

  // 版本目录信息表
  const metaBox = document.querySelector('[data-slot="release-meta"]')
  if (metaBox) {
    metaBox.innerHTML = `
      <dl class="kv-list">
        <dt>版本目录</dt><dd><code>${rel.dir}</code>（图册：<a href="${rel.deskUrl}">desk.html</a>）</dd>
        <dt>工作台入口</dt><dd><a href="${rel.workbenchUrl}">版本目录工作台 · ${rel.label}</a></dd>
        <dt>版本资格凭据</dt><dd><code>${rel.credential.credentialId}</code> — ${rel.credential.qualification}</dd>
        <dt>保留状态</dt><dd>${rel.artifactRetained ? '保留中（两套完整制品之一）' : '已淘汰，仅留存访问与原剖面记录'}</dd>
        <dt>加载序列书签</dt><dd><a rel="bookmark" href="/timeline?bookmark=${releaseDesk.BOOKMARK_CODE}&release=${releaseId}">前往加载序列核对已保存登记（${releaseDesk.BOOKMARK_CODE}）</a></dd>
      </dl>`
  }
}

async function handleOpen() {
  if (!openBtn || !profileBox) return
  openBtn.disabled = true
  const originalText = openBtn.textContent
  openBtn.textContent = '剖面加载中…'
  profileBox.replaceChildren()
  const loading = document.createElement('p')
  loading.className = 'profile-loading'
  loading.setAttribute('data-testid', 'profile-loading')
  loading.textContent = '正在按版本目录核对制品与剖面数据…'
  profileBox.append(loading)

  await new Promise((resolve) => setTimeout(resolve, 260))

  const state = releaseDesk.getState()
  const rel = state.releases[releaseId]

  if (rel.bundle === 'complete' && rel.completeArtifact) {
    renderSegments(profileBox, rel.profile.segments)
    releaseDesk.markProfileResult(releaseId, 'rendered')
    setBanner('ok', `<strong>${rel.label} 沿线剖面已读取。</strong>剖面来自发布 ${rel.label}（${rel.dir}），共 ${rel.profile.segments.length} 段路线。`)
  } else {
    // r1：在线制品已被容量策略淘汰 —— 页面能打开，但点击后没有任何路线。
    releaseDesk.markProfileResult(releaseId, 'unavailable')
    profileBox.replaceChildren()
    const blocked = document.createElement('div')
    blocked.className = 'profile-blocked'
    blocked.setAttribute('data-testid', 'profile-blocked')
    blocked.innerHTML = `
      <strong>点击后没有任何路线：等待中的 r1 剖面无法完成</strong>
      制品避不开容量冲突：站点最多同时保留两套完整制品，r3 发布后保留 r2、r3，r1 完整制品已淘汰，
      与等待中的 r1 访问发生保留冲突。此处不会渲染任何路线；失去的一条访问仍可查询原记录，
      请点击「继续复核原剖面」（或前往 <a href="/releases/review/r1">工作台复核页</a>）读取原剖面。`
    profileBox.append(blocked)
    setBanner(
      'blocked',
      '<strong>r1 打开仍在等待，但已确认无法凭在线制品完成。</strong>报告将分别说明：r1 等待访问不可办理（仅可查原记录），r2 回退可以办理。',
    )
    if (continueBtn) {
      continueBtn.hidden = false
      continueBtn.focus()
    }
  }
  openBtn.disabled = false
  openBtn.textContent = originalText
}

function handleContinueReview() {
  if (releaseId !== 'r1') return
  const result = releaseDesk.continueReviewR1()
  if (!profileBox || !result.ok) return
  renderSegments(profileBox, result.profile.segments, { archived: true })
  setBanner(
    'ok',
    `<strong>已继续复核：r1 原剖面读取成功。</strong>原记录编号 ${result.profile.recordCode}；该数据来自留存登记，与已淘汰的 r1 在线制品无关。完整凭据见 <a href="/export">导出报告</a>，回退办理见 <a href="/releases">版本目录工作台</a>。`,
  )
  const archived = profileBox.querySelector('[data-testid="archived-profile"]')
  archived?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

paintInitial()
if (openBtn) openBtn.addEventListener('click', handleOpen)
if (continueBtn) continueBtn.addEventListener('click', handleContinueReview)

// 其它标签页办理回退 / 重置后，只刷新本页展示，不重复登记打开。
window.addEventListener('storage', (event) => {
  if (event.key === releaseDesk.KEY) paintInitial({ recordOpen: false })
})
