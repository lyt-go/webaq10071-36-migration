/**
 * 版本目录（/releases/r1 | r2 | r3）共享状态层 —— 路线图册静态页面使用。
 *
 * 数据契约与 Vue 工作台侧 `src/release/release-service.ts` 保持一致：
 * 同一个 localStorage 键 `release-desk:v1`，同一份发布保留 / 访问登记 /
 * 版本资格凭据结构。静态图册页与 Vue 工作台（/releases、/export）因此可以
 * 跨页面、跨标签页核对同一批数据。
 *
 * 业务场景：
 * - 站点最多同时保留 CAPACITY=2 套完整制品；
 * - r1 图册曾被打开、剖面一直等待（旧打开 ACCESS-R1-OLD-001）；
 * - r2 是可供发布员退回的上一个版本，完整制品在位；
 * - r3 发布后保留 r2、r3 两套完整制品，r1 完整制品因容量冲突被淘汰；
 * - r1 等待中的访问无法继续完成，但原剖面记录保留，可走「继续复核」；
 * - r2 回退可以在工作台真正办理。
 */

export const RELEASE_STORAGE_KEY = 'release-desk:v1'
export const TIMELINE_STORAGE_KEY = 'load-timeline:entries'
export const CAPACITY = 2
export const RELEASE_IDS = ['r1', 'r2', 'r3']

export const BOOKMARK_CODE = 'TIME-0001'

// 原生产页面（根地址 /desk.html 迁移前）里的三段剖面数据，逐字保留。
const ORIGINAL_SEGMENTS_R1 = [
  { name: '北坡', start: 116, finish: 238 },
  { name: '山脊', start: 238, finish: 351 },
  { name: '东谷', start: 351, finish: 127 },
]

function iso(offsetMs = 0) {
  return new Date(Date.now() + offsetMs).toISOString()
}

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function seedState() {
  const now = Date.now()
  const at = (minutesAgo) => new Date(now - minutesAgo * 60_000).toISOString()
  const reportIssuedAt = at(8)

  const r1Profile = {
    routeName: '北岭步道 · 三段观察路线',
    recordCode: 'PROFILE-R1-BEILING-3SEG',
    sourceReleaseId: 'r1',
    // 在线制品已淘汰，只剩留存的原剖面记录
    availability: 'archived-record-only',
    segments: clone(ORIGINAL_SEGMENTS_R1),
  }

  const state = {
    schemaVersion: 1,
    scenario: 'release-retention-rollback',
    capacity: CAPACITY,
    currentReleaseId: 'r3',
    phase: 'released-r3',
    seededAt: new Date(now).toISOString(),
    publishedAt: reportIssuedAt,
    timelineBookmark: {
      bookmarkCode: BOOKMARK_CODE,
      // 两处加载序列入口：Vue 工作台侧边栏 /timeline 与图册页书签链接
      workbenchEntry: '/timeline',
      atlasBookmarkEntry: `/timeline?bookmark=${BOOKMARK_CODE}&release=r1`,
    },
    releases: {
      r1: {
        id: 'r1',
        label: 'r1',
        role: 'original',
        roleLabel: '最早的原生产版本',
        dir: '/releases/r1',
        atlasUrl: '/releases/r1/',
        deskUrl: '/releases/r1/desk.html',
        workbenchUrl: '/releases?release=r1',
        releasedAt: at(3 * 24 * 60),
        bundle: 'evicted', // complete | evicted | staged
        completeArtifact: false,
        artifactRetained: false,
        evictedAt: reportIssuedAt,
        evictionReason:
          '站点最多同时保留两套完整制品；r3 发布后保留 r2 与 r3，最旧的 r1 完整制品超出容量被淘汰。',
        profile: r1Profile,
        bookmarkCode: BOOKMARK_CODE,
        credential: {
          credentialId: 'VQ-R1-ORIGINAL',
          issuedAt: reportIssuedAt,
          artifactComplete: false,
          rollbackEligible: false,
          waitingAccessCompletable: false,
          qualification: '资格失效：完整制品已淘汰',
          canHandle: false,
          conclusion: 'r1 等待中的打开无法完成剖面加载；原剖面记录仍可查询并继续复核。',
          reason: '等待中的 r1 访问与可回退的 r2 版本发生两套保留位冲突，r3 发布后 r1 制品被淘汰。',
        },
        rollback: { status: 'none', at: null, operator: null, message: null },
        completionAttempts: 0,
      },
      r2: {
        id: 'r2',
        label: 'r2',
        role: 'previous',
        roleLabel: '可供发布员退回的上一个版本',
        dir: '/releases/r2',
        atlasUrl: '/releases/r2/',
        deskUrl: '/releases/r2/desk.html',
        workbenchUrl: '/releases?release=r2',
        releasedAt: at(26 * 60),
        bundle: 'complete',
        completeArtifact: true,
        artifactRetained: true,
        retainedSlot: 1,
        profile: {
          routeName: '北岭步道 · 三段观察路线（r2 复测）',
          recordCode: 'PROFILE-R2-BEILING-3SEG',
          sourceReleaseId: 'r2',
          availability: 'live-artifact',
          segments: [
            { name: '北坡', start: 118, finish: 240 },
            { name: '山脊', start: 240, finish: 352 },
            { name: '东谷', start: 352, finish: 129 },
          ],
        },
        bookmarkCode: BOOKMARK_CODE,
        credential: {
          credentialId: 'VQ-R2-PREVIOUS',
          issuedAt: reportIssuedAt,
          artifactComplete: true,
          rollbackEligible: true,
          waitingAccessCompletable: true,
          qualification: '资格有效：完整制品在位',
          canHandle: true,
          conclusion: 'r2 仍有完整制品，是可办理回退的上一个版本。',
          reason: '容量上限两套，r3 发布后保留的两套为 r2、r3；r2 制品未被淘汰。',
        },
        rollback: { status: 'none', at: null, operator: null, message: null },
        completionAttempts: 0,
      },
      r3: {
        id: 'r3',
        label: 'r3',
        role: 'current',
        roleLabel: '本次新发布版本（当前）',
        dir: '/releases/r3',
        atlasUrl: '/releases/r3/',
        deskUrl: '/releases/r3/desk.html',
        workbenchUrl: '/releases?release=r3',
        releasedAt: reportIssuedAt,
        bundle: 'complete',
        completeArtifact: true,
        artifactRetained: true,
        retainedSlot: 2,
        profile: {
          routeName: '北岭步道 · 三段观察路线（r3 发布）',
          recordCode: 'PROFILE-R3-BEILING-3SEG',
          sourceReleaseId: 'r3',
          availability: 'live-artifact',
          segments: [
            { name: '北坡', start: 120, finish: 242 },
            { name: '山脊', start: 242, finish: 355 },
            { name: '东谷', start: 355, finish: 130 },
          ],
        },
        bookmarkCode: BOOKMARK_CODE,
        credential: {
          credentialId: 'VQ-R3-CURRENT',
          issuedAt: reportIssuedAt,
          artifactComplete: true,
          rollbackEligible: false,
          waitingAccessCompletable: true,
          qualification: '当前发布有效',
          canHandle: true,
          conclusion: 'r3 工作台与图册入口均在版本目录下，可正常办理。',
          reason: 'r3 是本次发布的新版本，占据第二套完整制品保留位。',
        },
        rollback: { status: 'none', at: null, operator: null, message: null },
        completionAttempts: 0,
      },
    },
    accesses: [
      {
        id: 'ACCESS-R1-OLD-001',
        releaseId: 'r1',
        kind: 'old-open', // old-open = 发布切换前已存在的旧打开；new-access = 切换后的新访问
        openedAt: at(37),
        lastSeenAt: at(37),
        pageUrl: '/releases/r1/desk.html',
        title: 'r1 路线图册已打开',
        profileState: 'waiting', // waiting | rendered | unavailable | reviewed
        recordLost: true,
        note: 'r1 图册已经打开但剖面还在等待；该访问对应的 r1 完整制品在 r3 发布后被容量策略淘汰。',
        visits: 1,
      },
    ],
    loads: [
      {
        id: 'LOAD-R1-0001',
        releaseId: 'r1',
        path: '/releases/r1/desk.html',
        loadedAt: at(37),
        crossVersion: false,
        successful: true,
        note: 'r1 图册自身的加载序列记录，只归属 r1 版本目录',
      },
    ],
    events: [
      { at: at(3 * 24 * 60), type: 'release', message: 'r1 作为原生产页面发布到版本目录 /releases/r1。' },
      { at: at(26 * 60), type: 'release', message: 'r2 发布到 /releases/r2，成为 r3 之前可供退回的上一个版本。' },
      { at: at(37), type: 'atlas-open', message: 'r1 图册被打开（ACCESS-R1-OLD-001），沿线剖面进入等待。' },
      {
        at: reportIssuedAt,
        type: 'release',
        message:
          'r3 发布：站点最多保留两套完整制品，保留 r2、r3；r1 完整制品被淘汰，等待中的 r1 访问与可回退的 r2 发生保留冲突。',
      },
    ],
    nextAccessSeq: 2,
    nextLoadSeq: 2,
  }
  return state
}

let cache = null

function storageAvailable() {
  return typeof window !== 'undefined' && !!window.localStorage
}

function readState() {
  if (cache) return cache
  const fallback = seedState()
  if (!storageAvailable()) {
    cache = fallback
    return cache
  }
  const raw = window.localStorage.getItem(RELEASE_STORAGE_KEY)
  if (!raw) {
    window.localStorage.setItem(RELEASE_STORAGE_KEY, JSON.stringify(fallback))
    cache = fallback
    return cache
  }
  try {
    const parsed = JSON.parse(raw)
    // 最小完整性校验：缺少关键字段时重新播种，避免旧结构把页面带崩。
    if (!parsed || !parsed.releases || !parsed.releases.r1 || !parsed.releases.r2 || !parsed.releases.r3) {
      window.localStorage.setItem(RELEASE_STORAGE_KEY, JSON.stringify(fallback))
      cache = fallback
      return cache
    }
    cache = parsed
    return cache
  } catch {
    window.localStorage.setItem(RELEASE_STORAGE_KEY, JSON.stringify(fallback))
    cache = fallback
    return cache
  }
}

function persist() {
  if (!cache) return
  if (storageAvailable()) {
    window.localStorage.setItem(RELEASE_STORAGE_KEY, JSON.stringify(cache))
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('release-desk:changed', { detail: clone(cache) }))
  }
}

function addEvent(type, message) {
  readState().events.push({ at: new Date().toISOString(), type, message })
}

function nextAccessId(state, releaseId) {
  const seq = state.nextAccessSeq ?? state.accesses.length + 1
  state.nextAccessSeq = seq + 1
  return `ACCESS-${releaseId.toUpperCase()}-NEW-${String(seq).padStart(3, '0')}`
}

function nextLoadId(state, releaseId) {
  const seq = state.nextLoadSeq ?? state.loads.length + 1
  state.nextLoadSeq = seq + 1
  return `LOAD-${releaseId.toUpperCase()}-${String(seq).padStart(4, '0')}`
}

// ========== 查询 / 派生 ==========

function getState() {
  return clone(readState())
}

function getRelease(releaseId) {
  return clone(readState().releases[releaseId])
}

function crossVersionLoadCount(state = readState()) {
  return state.loads.filter((load) => load.crossVersion === true).length
}

function accessGroups(state = readState()) {
  return {
    oldOpens: state.accesses.filter((a) => a.kind === 'old-open'),
    newAccesses: state.accesses.filter((a) => a.kind === 'new-access'),
  }
}

/** 发布人复查台所需的两个结论。 */
function publisherVerdicts(state = readState()) {
  const r1 = state.releases.r1
  const r2 = state.releases.r2
  const r1Waiting = state.accesses.find((a) => a.kind === 'old-open' && a.releaseId === 'r1')
  return {
    r1WaitingCompletion: {
      releaseId: 'r1',
      accessId: r1Waiting?.id ?? null,
      canComplete: r1.completeArtifact === true && r1.bundle === 'complete',
      label:
        r1.completeArtifact === true
          ? '等待中的 r1 打开仍可完成剖面加载'
          : '等待中的 r1 打开不能完成：r1 完整制品已淘汰',
      detail: r1.credential.reason,
      recordStillAvailable: true,
      reviewEntry: '/releases/review/r1',
      atlasUrl: r1.atlasUrl,
    },
    r2Rollback: {
      releaseId: 'r2',
      completeArtifact: r2.completeArtifact === true && r2.bundle === 'complete',
      rollbackEligible: r2.credential.rollbackEligible === true,
      performed: r2.rollback.status === 'done',
      label:
        r2.rollback.status === 'done'
          ? 'r2 完整制品在位，回退已在工作台办理'
          : 'r2 仍有完整制品，可办理回退',
      detail: r2.credential.reason,
      rollbackUrl: '/releases',
    },
  }
}

/** 版本资格凭据报告（页面展示与 JSON / Markdown 导出共用）。 */
function buildQualificationReport(stateInput) {
  const state = stateInput ? stateInput : readState()
  const groups = accessGroups(state)
  const verdicts = publisherVerdicts(state)
  const credentialOf = (id) => {
    const r = state.releases[id]
    return {
      releaseId: id,
      versionDir: r.dir,
      role: r.roleLabel,
      credentialId: r.credential.credentialId,
      issuedAt: r.credential.issuedAt,
      artifactComplete: r.credential.artifactComplete,
      artifactRetained: r.artifactRetained,
      rollbackEligible: r.credential.rollbackEligible,
      waitingAccessCompletable: r.credential.waitingAccessCompletable,
      qualification: r.credential.qualification,
      canHandle: r.credential.canHandle,
      conclusion: r.credential.conclusion,
      reason: r.credential.reason,
      rollbackPerformed: r.rollback.status === 'done',
      rollbackAt: r.rollback.at,
    }
  }

  return {
    reportId: 'VQ-RELEASE-R3',
    title: '发布版本资格凭据报告',
    generatedAt: new Date().toISOString(),
    release: 'r3',
    releasedAt: state.publishedAt,
    capacity: state.capacity,
    retention: {
      maxCompleteArtifacts: state.capacity,
      retainedReleaseIds: RELEASE_IDS.filter((id) => state.releases[id].artifactRetained),
      evictedReleaseIds: RELEASE_IDS.filter((id) => !state.releases[id].artifactRetained),
    },
    conflict: {
      type: 'RETENTION_CAPACITY_CONFLICT',
      description:
        '制品避不开容量冲突：等待中的 r1 访问需要 r1 制品完成剖面，可回退的 r2 需要保留完整制品；站点最多两套完整制品，r3 发布后保留 r2、r3，r1 被淘汰。',
      waitingAccessId: groups.oldOpens[0]?.id ?? null,
      waitingReleaseId: 'r1',
      rollbackReleaseId: 'r2',
    },
    credentials: [credentialOf('r1'), credentialOf('r2'), credentialOf('r3')],
    outcomes: [
      {
        id: 'r1-waiting-access',
        title: '结果一：等待中的 r1 打开（旧打开）',
        targetReleaseId: 'r1',
        kind: 'old-open',
        canHandle: false,
        handleVerdict: '不可办理',
        actualResult: 'r1 等待中的剖面无法继续完成（完整制品已随容量策略淘汰）',
        reason: state.releases.r1.evictionReason,
        originalRecordAvailable: true,
        originalRecordCode: state.releases.r1.profile.recordCode,
        continueReviewEntry: '/releases/review/r1',
        oldAtlasUrl: '/releases/r1/',
      },
      {
        id: 'r2-rollback',
        title: '结果二：r2 回退（可回退版本）',
        targetReleaseId: 'r2',
        kind: 'rollback',
        canHandle: true,
        handleVerdict: state.releases.r2.rollback.status === 'done' ? '可办理·已办理' : '可办理',
        actualResult:
          state.releases.r2.rollback.status === 'done'
            ? `r2 回退已实际办理（${state.releases.r2.rollback.operator ?? '发布复核人'}，${state.releases.r2.rollback.at}）`
            : 'r2 完整制品在位，回退可以在工作台真正办理',
        reason: state.releases.r2.credential.reason,
        performed: state.releases.r2.rollback.status === 'done',
        performedAt: state.releases.r2.rollback.at,
        workbenchEntry: '/releases',
      },
    ],
    accessDistinction: {
      rule: '旧打开（发布切换前已存在的 r1 等待访问）与新访问（切换后打开 r3 等图册产生的访问）分开登记、分开报告，继续办理后也不合并。',
      oldOpens: groups.oldOpens,
      newAccesses: groups.newAccesses,
      oldOpenCount: groups.oldOpens.length,
      newAccessCount: groups.newAccesses.length,
    },
    loadSequence: {
      totalLoadRecords: state.loads.length,
      crossVersionLoadCount: crossVersionLoadCount(state),
      crossVersionLoads: state.loads.filter((l) => l.crossVersion === true),
      byRelease: RELEASE_IDS.map((id) => ({
        releaseId: id,
        count: state.loads.filter((l) => l.releaseId === id).length,
      })),
    },
    timelineBookmark: state.timelineBookmark,
    publisherVerdicts: verdicts,
  }
}

function reportToMarkdown(report) {
  const lines = []
  lines.push(`# ${report.title}（${report.reportId}）`)
  lines.push('')
  lines.push(`- 本次发布：${report.release}；生成时刻：${report.generatedAt}`)
  lines.push(`- 完整制品保留上限：${report.capacity} 套；保留：${report.retention.retainedReleaseIds.join('、')}；淘汰：${report.retention.evictedReleaseIds.join('、')}`)
  lines.push(`- 保留冲突：${report.conflict.description}`)
  lines.push('')
  lines.push('## 版本资格凭据')
  for (const c of report.credentials) {
    lines.push(
      `- **${c.releaseId}**（${c.credentialId}）：${c.qualification}；完整制品=${c.artifactComplete ? '是' : '否'}，可回退=${c.rollbackEligible ? '是' : '否'}；结论：${c.conclusion}`,
    )
  }
  lines.push('')
  lines.push('## 两个结果分别能否办理')
  for (const o of report.outcomes) {
    lines.push(`- **${o.title}**：${o.handleVerdict}。${o.actualResult}。原因：${o.reason}`)
  }
  lines.push('')
  lines.push('## 访问区分：旧打开 / 新访问')
  lines.push(`- 旧打开 ${report.accessDistinction.oldOpenCount} 条：${report.accessDistinction.oldOpens.map((a) => a.id).join('、') || '无'}`)
  lines.push(`- 新访问 ${report.accessDistinction.newAccessCount} 条：${report.accessDistinction.newAccesses.map((a) => a.id).join('、') || '无'}`)
  lines.push('')
  lines.push(`## 跨版本加载记录：${report.loadSequence.crossVersionLoadCount} 条（共 ${report.loadSequence.totalLoadRecords} 条图册加载记录）`)
  lines.push(`- 加载序列书签入口：${report.timelineBookmark.workbenchEntry} 与 ${report.timelineBookmark.atlasBookmarkEntry}`)
  return lines.join('\n')
}

// ========== 动作（静态图册页与 Vue 服务共用同一套语义） ==========

/** 发布 r3。播种态已是发布后；重复调用幂等，只补一条确认事件。 */
function publishR3(operator = '发布人') {
  const state = readState()
  const r3 = state.releases.r3
  const already = state.phase === 'released-r3' && r3.bundle === 'complete'
  if (!already) {
    state.phase = 'released-r3'
    state.currentReleaseId = 'r3'
    state.publishedAt = new Date().toISOString()
    for (const id of RELEASE_IDS) {
      const rel = state.releases[id]
      if (id === 'r3' || id === 'r2') {
        rel.bundle = 'complete'
        rel.completeArtifact = true
        rel.artifactRetained = true
      } else if (id === 'r1') {
        rel.bundle = 'evicted'
        rel.completeArtifact = false
        rel.artifactRetained = false
        rel.evictedAt = state.publishedAt
      }
    }
    addEvent('release', `${operator}发布 r3；保留 r2、r3 两套完整制品，r1 因容量上限淘汰。`)
  } else {
    addEvent('release', `${operator}再次确认 r3 已发布；保留策略维持 r2、r3 两套完整制品。`)
  }
  persist()
  return {
    ok: true,
    changed: !already,
    message: already
      ? 'r3 已是当前发布：版本目录下 r3 工作台与图册均可办理，站点保留 r2、r3 两套完整制品。'
      : 'r3 已发布：新版工作台与图册已在 /releases/r3 可办理；容量策略生效，r1 完整制品淘汰、r2 完整制品保留。',
    report: buildQualificationReport(state),
  }
}

/** 在工作台真正办理 r2 回退（成功路径）。 */
function rollbackR2(operator = '发布复核人') {
  const state = readState()
  const r2 = state.releases.r2
  if (!r2.completeArtifact || r2.bundle !== 'complete' || !r2.credential.rollbackEligible) {
    addEvent('rollback-failed', 'r2 回退办理被拒绝：r2 完整制品或回退资格不存在。')
    persist()
    return {
      ok: false,
      code: 'R2_ARTIFACT_MISSING',
      message: 'r2 没有可回退的完整制品，回退不能办理。',
      report: buildQualificationReport(state),
    }
  }
  if (r2.rollback.status === 'done') {
    return {
      ok: true,
      alreadyDone: true,
      message: `r2 回退此前已办理（${r2.rollback.operator ?? operator}，凭据 ${r2.credential.credentialId}），无需重复办理。`,
      report: buildQualificationReport(state),
    }
  }
  const at = new Date().toISOString()
  r2.rollback = {
    status: 'done',
    at,
    operator,
    credentialId: r2.credential.credentialId,
    message: 'r2 回退手续已在工作台办理：r2 完整制品在位，版本资格凭据有效。',
  }
  addEvent('rollback', `${operator}在工作台真正办理 r2 回退成功（凭据 ${r2.credential.credentialId}）。`)
  persist()
  return {
    ok: true,
    message: `r2 回退已办理完成：r2 仍有完整制品，回退资格凭据 ${r2.credential.credentialId} 有效，回退结果已写入导出报告。`,
    rollback: clone(r2.rollback),
    report: buildQualificationReport(state),
  }
}

/** 尝试完成 r1 等待中的剖面（必然被保留冲突拒绝，但留下尝试记录与解释）。 */
function attemptR1Completion(operator = '发布复核人') {
  const state = readState()
  const r1 = state.releases.r1
  r1.completionAttempts = (r1.completionAttempts ?? 0) + 1
  const canComplete = r1.completeArtifact && r1.bundle === 'complete'
  const result = {
    ok: false,
    code: canComplete ? null : 'RETENTION_CAPACITY_CONFLICT',
    canComplete,
    targetReleaseId: 'r1',
    message: canComplete
      ? 'r1 制品在位，等待中的剖面可以继续加载。'
      : 'r1 等待中的剖面无法完成：站点最多保留两套完整制品，r3 发布后保留 r2、r3，r1 完整制品已被淘汰；这与可回退的 r2 发生保留冲突。原剖面记录仍可通过「继续复核」查询。',
    reason: r1.evictionReason,
    reviewEntry: '/releases/review/r1',
  }
  addEvent(
    'r1-complete-attempt',
    `${operator}尝试完成 r1 等待中的剖面：${canComplete ? '成功' : '被容量保留冲突拒绝'}（第 ${r1.completionAttempts} 次尝试）。`,
  )
  persist()
  return { ...result, report: buildQualificationReport(state) }
}

/** 继续复核 r1：把失去制品的旧访问转到原记录复核，并返回原剖面数据。 */
function continueReviewR1(operator = '发布复核人') {
  const state = readState()
  const access = state.accesses.find((a) => a.id === 'ACCESS-R1-OLD-001') ?? state.accesses.find((a) => a.kind === 'old-open')
  if (access) {
    access.profileState = 'reviewed'
    access.lastSeenAt = new Date().toISOString()
  }
  addEvent('review-continue', `${operator}通过「继续复核」读取 r1 原剖面记录 ${state.releases.r1.profile.recordCode}。`)
  persist()
  return {
    ok: true,
    releaseId: 'r1',
    access: access ? clone(access) : null,
    profile: clone(state.releases.r1.profile),
    message: '已从留存登记中读出 r1 原剖面；该记录不依赖已淘汰的 r1 在线制品。',
  }
}

/**
 * 图册页打开时登记一次加载：
 * - 每次打开都写一条只归属当前版本的 load 记录（crossVersion 永远为 false）；
 * - r1 页面的回访归并到唯一一条旧打开 ACCESS-R1-OLD-001；
 * - r2/r3 打开产生 kind=new-access 的新访问。
 */
function recordAtlasOpen(releaseId, meta = {}) {
  const state = readState()
  const rel = state.releases[releaseId]
  if (!rel) throw new Error(`未知发布版本：${releaseId}`)
  const loadedAt = new Date().toISOString()
  const path = meta.path || rel.atlasUrl
  const load = {
    id: nextLoadId(state, releaseId),
    releaseId,
    path,
    loadedAt,
    crossVersion: false,
    successful: true,
    note: `${releaseId} 图册加载序列记录，仅归属 /releases/${releaseId}`,
  }
  state.loads.push(load)

  let access = null
  if (releaseId === 'r1') {
    access = state.accesses.find((a) => a.id === 'ACCESS-R1-OLD-001')
    if (access) {
      access.lastSeenAt = loadedAt
      access.visits = (access.visits ?? 1) + 1
      if (access.profileState === 'waiting') access.profileState = 'waiting'
    }
  } else {
    access = {
      id: nextAccessId(state, releaseId),
      releaseId,
      kind: 'new-access',
      openedAt: loadedAt,
      lastSeenAt: loadedAt,
      pageUrl: path,
      title: `${releaseId} 路线图册打开（发布切换后的新访问）`,
      profileState: 'loading',
      recordLost: false,
      note: `发布切换后打开 ${releaseId} 图册登记的新访问，与 r1 旧打开分开记录。`,
      visits: 1,
    }
    state.accesses.push(access)
  }
  persist()
  return { load: clone(load), access: access ? clone(access) : null }
}

/** 图册剖面按钮的结果回写。 */
function markProfileResult(releaseId, result) {
  const state = readState()
  if (releaseId === 'r1') {
    const access = state.accesses.find((a) => a.id === 'ACCESS-R1-OLD-001')
    if (access) access.profileState = result === 'rendered' ? 'rendered' : result === 'reviewed' ? 'reviewed' : 'unavailable'
  } else {
    const newest = [...state.accesses].reverse().find((a) => a.releaseId === releaseId && a.kind === 'new-access')
    if (newest) newest.profileState = result === 'rendered' ? 'rendered' : 'unavailable'
  }
  persist()
  return getState()
}

function resetScenario(phase = 'post-r3') {
  cache = seedState()
  if (phase === 'pre-r3') {
    // 供演练：回到 r3 尚未发布、r1/r2 各占一套完整制品的瞬间。
    const s = cache
    s.phase = 'pre-r3'
    s.currentReleaseId = 'r2'
    s.publishedAt = null
    s.releases.r3.bundle = 'staged'
    s.releases.r3.completeArtifact = false
    s.releases.r3.artifactRetained = false
    s.releases.r1.bundle = 'complete'
    s.releases.r1.completeArtifact = true
    s.releases.r1.artifactRetained = true
    s.releases.r1.evictedAt = null
    s.releases.r1.credential.artifactComplete = true
    s.releases.r1.credential.qualification = '资格有效：完整制品在位'
    s.releases.r1.credential.canHandle = true
    s.releases.r1.credential.conclusion = 'r1 完整制品仍在保留容量内，等待中的剖面尚有可能完成。'
    s.releases.r1.credential.reason = 'r3 尚未发布，保留的两套为 r1、r2。'
    s.events.push({ at: new Date().toISOString(), type: 'reset', message: '演练重置：回到 r3 发布前（r1、r2 各占一套完整制品）。' })
  }
  persist()
  return clone(cache)
}

function downloadJsonReport() {
  const report = buildQualificationReport()
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `version-qualification-report-${report.reportId}.json`
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
  return report
}

const releaseDesk = {
  KEY: RELEASE_STORAGE_KEY,
  TIMELINE_KEY: TIMELINE_STORAGE_KEY,
  CAPACITY,
  RELEASE_IDS,
  BOOKMARK_CODE,
  getState,
  getRelease,
  seedState,
  resetScenario,
  publishR3,
  rollbackR2,
  attemptR1Completion,
  continueReviewR1,
  recordAtlasOpen,
  markProfileResult,
  buildQualificationReport,
  reportToMarkdown,
  publisherVerdicts,
  accessGroups,
  crossVersionLoadCount,
  downloadJsonReport,
}

export { releaseDesk as default, releaseDesk }

if (typeof window !== 'undefined') {
  window.__RELEASE_DESK__ = releaseDesk
  // 跨标签页 / 跨页面同步：其它文档写入后刷新本页缓存。
  window.addEventListener('storage', (event) => {
    if (event.key === RELEASE_STORAGE_KEY) cache = null
  })
}
