/**
 * 版本目录发布保留 / 回退 / 访问登记领域服务（Vue 工作台侧）。
 *
 * 与静态图册页 `public/releases/shared/release-store.js` 共用同一个
 * localStorage 键 `release-desk:v1` 和同一份数据契约，保证：
 * - 在 /releases 工作台办理 r2 回退后，再打开 /releases/r1 旧图册读到一致状态；
 * - /export 导出报告里的版本资格凭据随动作实时更新；
 * - 图册页登记的「旧打开 / 新访问」与跨版本加载计数在工作台可核对。
 */
import { reactive } from 'vue'

export const RELEASE_STORAGE_KEY = 'release-desk:v1'
export const CAPACITY = 2
export const RELEASE_IDS = ['r1', 'r2', 'r3'] as const
export type ReleaseId = (typeof RELEASE_IDS)[number]
export const BOOKMARK_CODE = 'TIME-0001'

export type BundleState = 'complete' | 'evicted' | 'staged'
export type AccessKind = 'old-open' | 'new-access'
export type ProfileState = 'waiting' | 'loading' | 'rendered' | 'unavailable' | 'reviewed'

export interface ProfileSegment {
  name: string
  start: number
  finish: number
}

export interface ReleaseProfile {
  routeName: string
  recordCode: string
  sourceReleaseId: ReleaseId
  availability: 'live-artifact' | 'archived-record-only'
  segments: ProfileSegment[]
}

export interface QualificationCredential {
  credentialId: string
  issuedAt: string
  artifactComplete: boolean
  rollbackEligible: boolean
  waitingAccessCompletable: boolean
  qualification: string
  canHandle: boolean
  conclusion: string
  reason: string
}

export interface RollbackRecord {
  status: 'none' | 'done'
  at: string | null
  operator: string | null
  credentialId?: string
  message?: string | null
}

export interface ReleaseRecord {
  id: ReleaseId
  label: string
  role: 'original' | 'previous' | 'current'
  roleLabel: string
  dir: string
  atlasUrl: string
  deskUrl: string
  workbenchUrl: string
  releasedAt: string | null
  bundle: BundleState
  completeArtifact: boolean
  artifactRetained: boolean
  retainedSlot?: number
  evictedAt?: string | null
  evictionReason?: string
  profile: ReleaseProfile
  bookmarkCode: string
  credential: QualificationCredential
  rollback: RollbackRecord
  completionAttempts: number
}

export interface AtlasAccess {
  id: string
  releaseId: ReleaseId
  kind: AccessKind
  openedAt: string
  lastSeenAt?: string
  pageUrl: string
  title: string
  profileState: ProfileState
  recordLost: boolean
  note: string
  visits?: number
}

export interface AtlasLoadRecord {
  id: string
  releaseId: ReleaseId
  path: string
  loadedAt: string
  crossVersion: boolean
  successful: boolean
  note?: string
}

export interface ReleaseEvent {
  at: string
  type: string
  message: string
}

export interface ReleaseState {
  schemaVersion: number
  scenario: string
  capacity: number
  currentReleaseId: ReleaseId
  phase: 'pre-r3' | 'released-r3'
  seededAt: string
  publishedAt: string | null
  timelineBookmark: {
    bookmarkCode: string
    workbenchEntry: string
    atlasBookmarkEntry: string
  }
  releases: Record<ReleaseId, ReleaseRecord>
  accesses: AtlasAccess[]
  loads: AtlasLoadRecord[]
  events: ReleaseEvent[]
  nextAccessSeq: number
  nextLoadSeq: number
}

export interface ActionResult {
  ok: boolean
  message: string
  code?: string
  alreadyDone?: boolean
  changed?: boolean
  report?: QualificationReport
  [key: string]: unknown
}

export interface CredentialView {
  releaseId: ReleaseId
  versionDir: string
  role: string
  credentialId: string
  issuedAt: string
  artifactComplete: boolean
  artifactRetained: boolean
  rollbackEligible: boolean
  waitingAccessCompletable: boolean
  qualification: string
  canHandle: boolean
  conclusion: string
  reason: string
  rollbackPerformed: boolean
  rollbackAt: string | null
}

export interface OutcomeView {
  id: string
  title: string
  targetReleaseId: ReleaseId
  kind: string
  canHandle: boolean
  handleVerdict: string
  actualResult: string
  reason: string
  originalRecordAvailable?: boolean
  originalRecordCode?: string
  continueReviewEntry?: string
  oldAtlasUrl?: string
  performed?: boolean
  performedAt?: string | null
  workbenchEntry?: string
}

export interface QualificationReport {
  reportId: string
  title: string
  generatedAt: string
  release: ReleaseId
  releasedAt: string | null
  capacity: number
  retention: { maxCompleteArtifacts: number; retainedReleaseIds: ReleaseId[]; evictedReleaseIds: ReleaseId[] }
  conflict: {
    type: string
    description: string
    waitingAccessId: string | null
    waitingReleaseId: ReleaseId
    rollbackReleaseId: ReleaseId
  }
  credentials: CredentialView[]
  outcomes: OutcomeView[]
  accessDistinction: {
    rule: string
    oldOpens: AtlasAccess[]
    newAccesses: AtlasAccess[]
    oldOpenCount: number
    newAccessCount: number
  }
  loadSequence: {
    totalLoadRecords: number
    crossVersionLoadCount: number
    crossVersionLoads: AtlasLoadRecord[]
    byRelease: { releaseId: ReleaseId; count: number }[]
  }
  timelineBookmark: ReleaseState['timelineBookmark']
}

const ORIGINAL_SEGMENTS_R1: ProfileSegment[] = [
  { name: '北坡', start: 116, finish: 238 },
  { name: '山脊', start: 238, finish: 351 },
  { name: '东谷', start: 351, finish: 127 },
]

function isoOffset(minutesAgo: number): string {
  return new Date(Date.now() - minutesAgo * 60_000).toISOString()
}

export function seedReleaseState(): ReleaseState {
  const reportIssuedAt = isoOffset(8)
  return {
    schemaVersion: 1,
    scenario: 'release-retention-rollback',
    capacity: CAPACITY,
    currentReleaseId: 'r3',
    phase: 'released-r3',
    seededAt: new Date().toISOString(),
    publishedAt: reportIssuedAt,
    timelineBookmark: {
      bookmarkCode: BOOKMARK_CODE,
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
        releasedAt: isoOffset(3 * 24 * 60),
        bundle: 'evicted',
        completeArtifact: false,
        artifactRetained: false,
        evictedAt: reportIssuedAt,
        evictionReason:
          '站点最多同时保留两套完整制品；r3 发布后保留 r2 与 r3，最旧的 r1 完整制品超出容量被淘汰。',
        profile: {
          routeName: '北岭步道 · 三段观察路线',
          recordCode: 'PROFILE-R1-BEILING-3SEG',
          sourceReleaseId: 'r1',
          availability: 'archived-record-only',
          segments: ORIGINAL_SEGMENTS_R1.map((s) => ({ ...s })),
        },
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
        releasedAt: isoOffset(26 * 60),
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
        kind: 'old-open',
        openedAt: isoOffset(37),
        lastSeenAt: isoOffset(37),
        pageUrl: '/releases/r1/desk.html',
        title: 'r1 路线图册已打开',
        profileState: 'waiting',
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
        loadedAt: isoOffset(37),
        crossVersion: false,
        successful: true,
        note: 'r1 图册自身的加载序列记录，只归属 r1 版本目录',
      },
    ],
    events: [
      { at: isoOffset(3 * 24 * 60), type: 'release', message: 'r1 作为原生产页面发布到版本目录 /releases/r1。' },
      { at: isoOffset(26 * 60), type: 'release', message: 'r2 发布到 /releases/r2，成为 r3 之前可供退回的上一个版本。' },
      { at: isoOffset(37), type: 'atlas-open', message: 'r1 图册被打开（ACCESS-R1-OLD-001），沿线剖面进入等待。' },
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
}

function readStoredState(): ReleaseState {
  const fallback = seedReleaseState()
  if (typeof window === 'undefined' || !window.localStorage) return fallback
  const raw = window.localStorage.getItem(RELEASE_STORAGE_KEY)
  if (!raw) {
    window.localStorage.setItem(RELEASE_STORAGE_KEY, JSON.stringify(fallback))
    return fallback
  }
  try {
    const parsed = JSON.parse(raw) as ReleaseState
    if (!parsed?.releases?.r1 || !parsed.releases.r2 || !parsed.releases.r3) {
      window.localStorage.setItem(RELEASE_STORAGE_KEY, JSON.stringify(fallback))
      return fallback
    }
    return parsed
  } catch {
    window.localStorage.setItem(RELEASE_STORAGE_KEY, JSON.stringify(fallback))
    return fallback
  }
}

// 模块级单例响应式状态：/releases 控制台与 /export 凭据面板共享。
export const releaseState = reactive<ReleaseState>(readStoredState())

function persist(): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(RELEASE_STORAGE_KEY, JSON.stringify(releaseState))
  }
}

function appendEvent(type: string, message: string): void {
  releaseState.events.push({ at: new Date().toISOString(), type, message })
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== RELEASE_STORAGE_KEY || !event.newValue) return
    try {
      const parsed = JSON.parse(event.newValue) as ReleaseState
      Object.assign(releaseState, parsed)
    } catch {
      /* ignore malformed cross-tab payload */
    }
  })
}

// ========== 派生报告 ==========

export function accessGroups(state: ReleaseState = releaseState) {
  return {
    oldOpens: state.accesses.filter((a) => a.kind === 'old-open'),
    newAccesses: state.accesses.filter((a) => a.kind === 'new-access'),
  }
}

export function crossVersionLoadCount(state: ReleaseState = releaseState): number {
  return state.loads.filter((load) => load.crossVersion === true).length
}

export function publisherVerdicts(state: ReleaseState = releaseState) {
  const r1 = state.releases.r1
  const r2 = state.releases.r2
  const r1Waiting = state.accesses.find((a) => a.kind === 'old-open' && a.releaseId === 'r1')
  return {
    r1WaitingCompletion: {
      releaseId: 'r1' as ReleaseId,
      accessId: r1Waiting?.id ?? null,
      canComplete: r1.completeArtifact && r1.bundle === 'complete',
      label:
        r1.completeArtifact
          ? '等待中的 r1 打开仍可完成剖面加载'
          : '等待中的 r1 打开不能完成：r1 完整制品已淘汰',
      detail: r1.credential.reason,
      recordStillAvailable: true,
      reviewEntry: '/releases/review/r1',
      atlasUrl: r1.atlasUrl,
    },
    r2Rollback: {
      releaseId: 'r2' as ReleaseId,
      completeArtifact: r2.completeArtifact && r2.bundle === 'complete',
      rollbackEligible: r2.credential.rollbackEligible,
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

export function buildQualificationReport(state: ReleaseState = releaseState): QualificationReport {
  const groups = accessGroups(state)
  const credentialOf = (id: ReleaseId): CredentialView => {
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
        reason: state.releases.r1.evictionReason ?? '',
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
            ? `r2 回退已实际办理（${state.releases.r2.rollback.operator ?? '发布复核人'}，${state.releases.r2.rollback.at ?? ''}）`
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
      crossVersionLoads: state.loads.filter((load) => load.crossVersion === true),
      byRelease: RELEASE_IDS.map((id) => ({ releaseId: id, count: state.loads.filter((l) => l.releaseId === id).length })),
    },
    timelineBookmark: state.timelineBookmark,
  }
}

export function reportToMarkdown(report: QualificationReport): string {
  const lines: string[] = []
  lines.push(`# ${report.title}（${report.reportId}）`)
  lines.push('')
  lines.push(`- 本次发布：${report.release}；生成时刻：${report.generatedAt}`)
  lines.push(
    `- 完整制品保留上限：${report.capacity} 套；保留：${report.retention.retainedReleaseIds.join('、')}；淘汰：${report.retention.evictedReleaseIds.join('、')}`,
  )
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
  lines.push(
    `- 旧打开 ${report.accessDistinction.oldOpenCount} 条：${report.accessDistinction.oldOpens.map((a) => a.id).join('、') || '无'}`,
  )
  lines.push(
    `- 新访问 ${report.accessDistinction.newAccessCount} 条：${report.accessDistinction.newAccesses.map((a) => a.id).join('、') || '无'}`,
  )
  lines.push('')
  lines.push(
    `## 跨版本加载记录：${report.loadSequence.crossVersionLoadCount} 条（共 ${report.loadSequence.totalLoadRecords} 条图册加载记录）`,
  )
  lines.push(`- 加载序列书签入口：${report.timelineBookmark.workbenchEntry} 与 ${report.timelineBookmark.atlasBookmarkEntry}`)
  return lines.join('\n')
}

function triggerDownload(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}

export function downloadQualificationJson(): QualificationReport {
  const report = buildQualificationReport()
  triggerDownload(
    `version-qualification-report-${report.reportId}.json`,
    JSON.stringify(report, null, 2),
    'application/json',
  )
  return report
}

export function downloadQualificationMarkdown(): QualificationReport {
  const report = buildQualificationReport()
  triggerDownload(
    `version-qualification-report-${report.reportId}.md`,
    reportToMarkdown(report),
    'text/markdown',
  )
  return report
}

// ========== 动作 ==========

export function publishR3(operator = '发布人'): ActionResult {
  const r3 = releaseState.releases.r3
  const already = releaseState.phase === 'released-r3' && r3.bundle === 'complete'
  if (!already) {
    releaseState.phase = 'released-r3'
    releaseState.currentReleaseId = 'r3'
    releaseState.publishedAt = new Date().toISOString()
    for (const id of RELEASE_IDS) {
      const rel = releaseState.releases[id]
      if (id === 'r3' || id === 'r2') {
        rel.bundle = 'complete'
        rel.completeArtifact = true
        rel.artifactRetained = true
      } else {
        rel.bundle = 'evicted'
        rel.completeArtifact = false
        rel.artifactRetained = false
        rel.evictedAt = releaseState.publishedAt
      }
    }
    appendEvent('release', `${operator}发布 r3；保留 r2、r3 两套完整制品，r1 因容量上限淘汰。`)
  } else {
    appendEvent('release', `${operator}再次确认 r3 已发布；保留策略维持 r2、r3 两套完整制品。`)
  }
  persist()
  return {
    ok: true,
    changed: !already,
    message: already
      ? 'r3 已是当前发布：版本目录下 r3 工作台与图册均可办理，站点保留 r2、r3 两套完整制品。'
      : 'r3 已发布：新版工作台与图册已在 /releases/r3 可办理；容量策略生效，r1 完整制品淘汰、r2 完整制品保留。',
    report: buildQualificationReport(),
  }
}

export function rollbackR2(operator = '发布复核人'): ActionResult {
  const r2 = releaseState.releases.r2
  if (!r2.completeArtifact || r2.bundle !== 'complete' || !r2.credential.rollbackEligible) {
    appendEvent('rollback-failed', 'r2 回退办理被拒绝：r2 完整制品或回退资格不存在。')
    persist()
    return {
      ok: false,
      code: 'R2_ARTIFACT_MISSING',
      message: 'r2 没有可回退的完整制品，回退不能办理。',
      report: buildQualificationReport(),
    }
  }
  if (r2.rollback.status === 'done') {
    return {
      ok: true,
      alreadyDone: true,
      message: `r2 回退此前已办理（${r2.rollback.operator ?? operator}，凭据 ${r2.credential.credentialId}），无需重复办理。`,
      report: buildQualificationReport(),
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
  appendEvent('rollback', `${operator}在工作台真正办理 r2 回退成功（凭据 ${r2.credential.credentialId}）。`)
  persist()
  return {
    ok: true,
    message: `r2 回退已办理完成：r2 仍有完整制品，回退资格凭据 ${r2.credential.credentialId} 有效，回退结果已写入导出报告。`,
    report: buildQualificationReport(),
  }
}

export function attemptR1Completion(operator = '发布复核人'): ActionResult {
  const r1 = releaseState.releases.r1
  r1.completionAttempts += 1
  const canComplete = r1.completeArtifact && r1.bundle === 'complete'
  const message = canComplete
    ? 'r1 制品在位，等待中的剖面可以继续加载。'
    : 'r1 等待中的剖面无法完成：站点最多保留两套完整制品，r3 发布后保留 r2、r3，r1 完整制品已被淘汰；这与可回退的 r2 发生保留冲突。原剖面记录仍可通过「继续复核」查询。'
  appendEvent(
    'r1-complete-attempt',
    `${operator}尝试完成 r1 等待中的剖面：${canComplete ? '成功' : '被容量保留冲突拒绝'}（第 ${r1.completionAttempts} 次尝试）。`,
  )
  persist()
  return {
    ok: false,
    code: canComplete ? undefined : 'RETENTION_CAPACITY_CONFLICT',
    canComplete,
    message,
    reason: r1.evictionReason,
    reviewEntry: '/releases/review/r1',
    report: buildQualificationReport(),
  }
}

export function continueReviewR1(operator = '发布复核人'): ActionResult & { profile?: ReleaseProfile; access?: AtlasAccess | null } {
  const access =
    releaseState.accesses.find((a) => a.id === 'ACCESS-R1-OLD-001') ??
    releaseState.accesses.find((a) => a.kind === 'old-open') ??
    null
  if (access) {
    access.profileState = 'reviewed'
    access.lastSeenAt = new Date().toISOString()
  }
  appendEvent('review-continue', `${operator}通过「继续复核」读取 r1 原剖面记录 ${releaseState.releases.r1.profile.recordCode}。`)
  persist()
  return {
    ok: true,
    message: '已从留存登记中读出 r1 原剖面；该记录不依赖已淘汰的 r1 在线制品。',
    access: access ? { ...access } : null,
    profile: JSON.parse(JSON.stringify(releaseState.releases.r1.profile)) as ReleaseProfile,
  }
}

export function resetReleaseScenario(phase: 'post-r3' | 'pre-r3' = 'post-r3'): ReleaseState {
  const fresh = seedReleaseState()
  if (phase === 'pre-r3') {
    fresh.phase = 'pre-r3'
    fresh.currentReleaseId = 'r2'
    fresh.publishedAt = null
    fresh.releases.r3.bundle = 'staged'
    fresh.releases.r3.completeArtifact = false
    fresh.releases.r3.artifactRetained = false
    fresh.releases.r1.bundle = 'complete'
    fresh.releases.r1.completeArtifact = true
    fresh.releases.r1.artifactRetained = true
    fresh.releases.r1.evictedAt = null
    fresh.releases.r1.credential.artifactComplete = true
    fresh.releases.r1.credential.qualification = '资格有效：完整制品在位'
    fresh.releases.r1.credential.canHandle = true
    fresh.releases.r1.credential.conclusion = 'r1 完整制品仍在保留容量内，等待中的剖面尚有可能完成。'
    fresh.releases.r1.credential.reason = 'r3 尚未发布，保留的两套为 r1、r2。'
    fresh.events.push({ at: new Date().toISOString(), type: 'reset', message: '演练重置：回到 r3 发布前（r1、r2 各占一套完整制品）。' })
  }
  Object.assign(releaseState, fresh)
  persist()
  return releaseState
}

/** 供自动化核对 / 调试使用的全局句柄。 */
if (typeof window !== 'undefined') {
  ;(window as unknown as { __RELEASE_DESK__?: unknown }).__RELEASE_DESK__ = {
    KEY: RELEASE_STORAGE_KEY,
    CAPACITY,
    RELEASE_IDS,
    BOOKMARK_CODE,
    getState: () => JSON.parse(JSON.stringify(releaseState)) as ReleaseState,
    publishR3,
    rollbackR2,
    attemptR1Completion,
    continueReviewR1,
    resetScenario: resetReleaseScenario,
    buildQualificationReport,
    downloadQualificationJson,
  }
}
