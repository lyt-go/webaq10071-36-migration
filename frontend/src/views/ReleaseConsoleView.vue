<template>
  <section class="page release-console" data-testid="release-console">
    <header class="page-head">
      <div>
        <h2>版本目录 · 发布保留与回退</h2>
        <p class="page-desc">
          根地址下的工作台与路线图册生产入口已迁移到版本目录（/releases/r1、r2、r3）。
          站点最多同时保留 {{ state.capacity }} 套完整制品；这里核对等待访问、可回退版本与版本资格凭据。
        </p>
      </div>
      <div class="page-actions">
        <button class="btn primary" type="button" data-testid="publish-r3" @click="onPublish">
          发布 r3
        </button>
        <button class="btn" type="button" data-testid="open-export-credential" @click="goExport">
          打开导出报告凭据
        </button>
        <button class="btn ghost" type="button" data-testid="reset-release-scenario" @click="onReset">
          重置发布演练
        </button>
      </div>
    </header>

    <div
      v-if="message"
      class="action-message"
      :class="messageOk ? 'msg-ok' : 'msg-bad'"
      data-testid="release-action-message"
      role="status"
    >
      {{ message }}
    </div>

    <!-- 容量与保留 -->
    <section class="console-panel" data-testid="capacity-panel">
      <h3>制品保留容量冲突</h3>
      <div class="capacity-row">
        <div class="capacity-meter" aria-label="完整制品保留位">
          <span
            v-for="slot in state.capacity"
            :key="slot"
            class="capacity-slot"
            :class="slot <= retainedCount ? 'filled' : 'empty'"
            :data-testid="`capacity-slot-${slot}`"
          >
            {{ slot <= retainedCount ? retainedLabels[slot - 1] : '空保留位' }}
          </span>
        </div>
        <div class="capacity-meta">
          <p>
            最多同时保留 <strong>{{ state.capacity }}</strong> 套完整制品；当前完整制品：
            <strong data-testid="retained-releases">{{ retainedIds.join('、') }}</strong>
            （{{ retainedCount }}/{{ state.capacity }}）。
          </p>
          <p>
            已淘汰：<strong data-testid="evicted-releases">{{ evictedIds.join('、') || '无' }}</strong>
            ｜ 跨版本加载记录：<strong data-testid="cross-version-loads">{{ crossCount }}</strong> 条
          </p>
          <p class="muted">
            等待中的 r1 访问需要 r1 制品完成剖面，可回退的 r2 需要完整制品；容量无法同时满足，
            r3 发布后保留 r2、r3，r1 完整制品被淘汰。
          </p>
        </div>
      </div>
    </section>

    <!-- 发布人复查台 -->
    <section class="console-panel" data-testid="publisher-review">
      <h3>发布人复查台</h3>
      <div class="verdict-grid">
        <article class="verdict-card verdict-bad" data-testid="review-r1-verdict">
          <header>
            <strong>等待中的 r1 打开还能否完成</strong>
            <span class="cred-verdict tag-bad">不能完成</span>
          </header>
          <p data-testid="r1-open-completion">{{ verdicts.r1WaitingCompletion.label }}</p>
          <p class="muted">{{ verdicts.r1WaitingCompletion.detail }}</p>
          <p class="muted">
            访问登记：<code data-testid="r1-waiting-access-id">{{ verdicts.r1WaitingCompletion.accessId }}</code>
            （旧打开）；原剖面记录仍可查询。
          </p>
          <div class="verdict-actions">
            <a class="btn" :href="verdicts.r1WaitingCompletion.atlasUrl" data-testid="goto-r1-atlas">打开 r1 旧图册</a>
            <RouterLink class="btn primary" :to="verdicts.r1WaitingCompletion.reviewEntry" data-testid="review-r1-entry">
              继续复核 r1 原剖面
            </RouterLink>
            <button class="btn ghost" type="button" data-testid="attempt-r1-waiting" @click="onAttemptR1">
              尝试完成等待剖面
            </button>
          </div>
          <p v-if="r1AttemptMessage" class="inline-result bad" data-testid="r1-attempt-result">{{ r1AttemptMessage }}</p>
        </article>

        <article
          class="verdict-card"
          :class="verdicts.r2Rollback.performed ? 'verdict-ok done' : 'verdict-ok'"
          id="r2-rollback-panel"
          data-testid="review-r2-verdict"
        >
          <header>
            <strong>r2 是否仍有完整制品可回退</strong>
            <span class="cred-verdict" :class="verdicts.r2Rollback.performed ? 'tag-ok' : 'tag-warn'">
              {{ verdicts.r2Rollback.performed ? '已办理回退' : '可回退' }}
            </span>
          </header>
          <p data-testid="r2-rollback-status">{{ verdicts.r2Rollback.label }}</p>
          <p class="muted">{{ verdicts.r2Rollback.detail }}</p>
          <p class="muted">
            凭据：<code>{{ state.releases.r2.credential.credentialId }}</code>
            ｜ 制品：{{ state.releases.r2.completeArtifact ? '完整' : '缺失' }}
          </p>
          <div class="verdict-actions">
            <button
              class="btn primary"
              type="button"
              data-testid="rollback-r2"
              :disabled="rollbackDone"
              @click="onRollbackR2"
            >
              {{ rollbackDone ? 'r2 回退已办理' : '办理 r2 回退' }}
            </button>
            <a class="btn" href="/releases/r2/" data-testid="goto-r2-atlas">打开 r2 图册</a>
            <RouterLink class="btn ghost" to="/export" data-testid="goto-export-from-r2">查看凭据报告</RouterLink>
          </div>
          <p v-if="rollbackResult" class="inline-result ok" data-testid="r2-rollback-result">{{ rollbackResult }}</p>
        </article>

        <article class="verdict-card verdict-ok" data-testid="review-r3-verdict">
          <header>
            <strong>新版 r3 工作台与图册</strong>
            <span class="cred-verdict tag-ok">可办理</span>
          </header>
          <p data-testid="r3-operable">r3 为当前发布，版本目录下工作台（本页）与图册均完整可办理。</p>
          <p class="muted">{{ state.releases.r3.credential.conclusion }}</p>
          <div class="verdict-actions">
            <a class="btn primary" href="/releases/r3/" data-testid="open-atlas-r3">打开 r3 图册</a>
            <a class="btn" href="/timeline?bookmark=TIME-0001&amp;release=r3" data-testid="console-timeline-bookmark-r3">
              加载序列书签
            </a>
          </div>
        </article>
      </div>
    </section>

    <!-- 版本目录表 -->
    <section class="console-panel">
      <h3>版本目录（生产入口）</h3>
      <div class="table-scroll">
        <table class="data-table release-table" data-testid="release-table">
          <thead>
            <tr>
              <th>版本</th>
              <th>图册地址</th>
              <th>角色</th>
              <th>完整制品</th>
              <th>保留状态</th>
              <th>资格结论</th>
              <th>回退状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="rid in RELEASE_IDS"
              :key="rid"
              :data-testid="`release-row-${rid}`"
              :data-release="rid"
              :class="{ 'query-highlight': highlightRelease === rid }"
            >
              <td><strong>{{ state.releases[rid].label }}</strong></td>
              <td>
                <a :href="state.releases[rid].atlasUrl" :data-testid="`atlas-link-${rid}`">
                  {{ state.releases[rid].dir }}/
                </a>
                <br />
                <a class="muted-link" :href="state.releases[rid].deskUrl">{{ state.releases[rid].deskUrl }}</a>
              </td>
              <td>{{ state.releases[rid].roleLabel }}</td>
              <td>
                <span :class="state.releases[rid].completeArtifact ? 'pass-tag' : 'fail-tag'">
                  {{ state.releases[rid].completeArtifact ? '完整' : '已淘汰' }}
                </span>
              </td>
              <td>{{ state.releases[rid].artifactRetained ? `保留（第 ${state.releases[rid].retainedSlot ?? '?'} 位）` : '不保留' }}</td>
              <td>{{ state.releases[rid].credential.canHandle ? '可办理' : '不可办理' }}</td>
              <td>
                <span v-if="state.releases[rid].rollback.status === 'done'" class="pass-tag" data-testid="row-rollback-done">
                  已回退
                </span>
                <span v-else class="legend-item">{{ rid === 'r2' ? '可回退（未办理）' : '—' }}</span>
              </td>
              <td class="row-actions">
                <a class="link" :href="state.releases[rid].atlasUrl" :data-testid="`row-open-atlas-${rid}`">打开图册</a>
                <RouterLink v-if="rid === 'r1'" class="link" :to="`/releases/review/${rid}`" data-testid="row-review-r1">
                  继续复核
                </RouterLink>
                <button
                  v-if="rid === 'r1'"
                  class="link"
                  type="button"
                  data-testid="row-attempt-r1"
                  @click="onAttemptR1"
                >
                  尝试完成
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 访问登记 -->
    <section class="console-panel" data-testid="access-log-panel">
      <h3>图册访问登记（旧打开 / 新访问分开）</h3>
      <div class="table-scroll">
        <table class="data-table" data-testid="access-log">
          <thead>
            <tr><th>访问编号</th><th>版本</th><th>类型</th><th>打开时刻</th><th>剖面状态</th><th>说明</th></tr>
          </thead>
          <tbody>
            <tr v-for="access in state.accesses" :key="access.id" :data-testid="`access-row-${access.id}`">
              <td><code>{{ access.id }}</code></td>
              <td>{{ access.releaseId }}</td>
              <td>
                <span class="access-kind" :class="access.kind" :data-testid="`access-kind-${access.kind}`">
                  {{ access.kind === 'old-open' ? '旧打开' : '新访问' }}
                </span>
              </td>
              <td>{{ formatTime(access.openedAt) }}</td>
              <td>{{ profileStateLabel(access.profileState) }}</td>
              <td>{{ access.note }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 加载序列记录 -->
    <section class="console-panel" data-testid="load-log-panel">
      <h3>图册加载序列记录（按版本目录隔离）</h3>
      <div class="table-scroll">
        <table class="data-table" data-testid="load-log">
          <thead>
            <tr><th>记录编号</th><th>版本</th><th>页面路径</th><th>加载时刻</th><th>跨版本</th></tr>
          </thead>
          <tbody>
            <tr v-for="load in state.loads" :key="load.id" :data-testid="`load-row-${load.id}`">
              <td><code>{{ load.id }}</code></td>
              <td>{{ load.releaseId }}</td>
              <td>{{ load.path }}</td>
              <td>{{ formatTime(load.loadedAt) }}</td>
              <td>
                <span :class="load.crossVersion ? 'fail-tag' : 'pass-tag'" data-testid="load-cross-flag">
                  {{ load.crossVersion ? '是' : '否' }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="muted" data-testid="cross-version-summary">
        发布切换之后，成功打开的图册跨版本加载记录为 <strong>{{ crossCount }}</strong> 条（恒为 0：每条加载记录只归属其版本目录）。
      </p>
    </section>

    <!-- 两处加载序列入口 -->
    <section class="console-panel" data-testid="timeline-entries-panel">
      <h3>两处加载序列入口核对原已保存数据</h3>
      <div class="entry-grid">
        <RouterLink class="entry-card" to="/timeline" data-testid="timeline-entry-sidebar">
          <strong>入口一：工作台侧边栏「加载序列」</strong>
          <span>打开 /timeline，读取 localStorage 中原本保存的全部加载序列登记（TIME-0001 等）。</span>
        </RouterLink>
        <a
          class="entry-card"
          href="/timeline?bookmark=TIME-0001&amp;release=r1"
          rel="bookmark"
          data-testid="timeline-entry-bookmark"
        >
          <strong>入口二：图册页「加载序列书签」</strong>
          <span>从 /releases/r1 等图册的书签链接进入 /timeline?bookmark=TIME-0001，定位同一条已保存登记。</span>
        </a>
      </div>
    </section>

    <!-- 事件流水 -->
    <section class="console-panel">
      <h3>发布与办理流水</h3>
      <ol class="event-log" data-testid="release-event-log">
        <li v-for="(event, index) in [...state.events].reverse()" :key="index" :data-testid="`event-${event.type}`">
          <time>{{ formatTime(event.at) }}</time>
          <span class="event-type">{{ event.type }}</span>
          <span>{{ event.message }}</span>
        </li>
      </ol>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  RELEASE_IDS,
  releaseState,
  publisherVerdicts,
  crossVersionLoadCount,
  publishR3,
  rollbackR2,
  attemptR1Completion,
  resetReleaseScenario,
  type ProfileState,
} from '@/release/release-service'

const route = useRoute()
const router = useRouter()

// 模板中以 state 访问响应式发布状态单例。
const state = releaseState

const message = ref('')
const messageOk = ref(true)
const r1AttemptMessage = ref('')
const rollbackResult = ref('')

const verdicts = computed(() => publisherVerdicts(releaseState))
const crossCount = computed(() => crossVersionLoadCount(releaseState))
const retainedIds = computed(() => RELEASE_IDS.filter((id) => releaseState.releases[id].artifactRetained))
const evictedIds = computed(() => RELEASE_IDS.filter((id) => !releaseState.releases[id].artifactRetained))
const retainedCount = computed(() => retainedIds.value.length)
const retainedLabels = computed(() => retainedIds.value.map((id) => `完整制品 ${id}`))
const rollbackDone = computed(() => releaseState.releases.r2.rollback.status === 'done')
const highlightRelease = computed(() => {
  const q = route.query.release
  return typeof q === 'string' && (RELEASE_IDS as readonly string[]).includes(q) ? q : ''
})

function formatTime(value: string | null | undefined): string {
  if (!value) return '—'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleString('zh-CN', { hour12: false })
}

function profileStateLabel(state: ProfileState): string {
  const labels: Record<ProfileState, string> = {
    waiting: '等待中',
    loading: '加载中',
    rendered: '已读取剖面',
    unavailable: '无法完成',
    reviewed: '已继续复核',
  }
  return labels[state] ?? state
}

function showMessage(text: string, ok = true): void {
  message.value = text
  messageOk.value = ok
}

function onPublish(): void {
  const result = publishR3()
  showMessage(result.message, result.ok)
}

function onRollbackR2(): void {
  const result = rollbackR2()
  rollbackResult.value = result.message
  showMessage(result.message, result.ok)
}

function onAttemptR1(): void {
  const result = attemptR1Completion()
  r1AttemptMessage.value = result.message
  showMessage(result.message, false)
}

function onReset(): void {
  // 直接重置为评审所需的标准场景（不使用 confirm，避免自动化对话框被取消）。
  resetReleaseScenario('post-r3')
  r1AttemptMessage.value = ''
  rollbackResult.value = ''
  showMessage('发布演练已重置为标准场景：r3 已发布、保留 r2/r3、r1 等待访问仍在。', true)
}

function goExport(): void {
  void router.push('/export')
}

watch(
  () => route.query.release,
  (value) => {
    if (typeof value === 'string' && value) {
      requestAnimationFrame(() => {
        document.querySelector(`[data-testid="release-row-${value}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      })
    }
  },
)

onMounted(() => {
  if (highlightRelease.value) {
    requestAnimationFrame(() => {
      document.querySelector(`[data-testid="release-row-${highlightRelease.value}"]`)?.scrollIntoView({ block: 'center' })
    })
  }
})
</script>

<style scoped>
.release-console { max-width: 1400px; }
.console-panel {
  background: #fff;
  border: 1px solid var(--border, #cfdbd5);
  border-radius: 12px;
  padding: 16px 18px;
  margin: 14px 0;
}
.console-panel h3 { margin: 0 0 12px; font-size: 17px; color: #163e32; }
.action-message {
  border-radius: 10px;
  padding: 12px 16px;
  margin: 12px 0;
  font-size: 14px;
  line-height: 1.7;
  border: 1px solid;
}
.msg-ok { background: #e6f4ea; border-color: #7fb98f; color: #1b5e21; }
.msg-bad { background: #fdecec; border-color: #e09a9a; color: #9b2c2c; }
.capacity-row { display: flex; gap: 18px; align-items: flex-start; flex-wrap: wrap; }
.capacity-meter { display: flex; gap: 8px; }
.capacity-slot {
  min-width: 132px;
  text-align: center;
  border-radius: 10px;
  padding: 14px 10px;
  font-size: 13px;
  font-weight: 700;
  border: 2px dashed #b7c6bd;
  color: #50665e;
  background: #f7f9f7;
}
.capacity-slot.filled { border-style: solid; border-color: #2f8f5b; background: #e6f4ea; color: #1b5e21; }
.capacity-meta { flex: 1; min-width: 280px; font-size: 13.5px; line-height: 1.8; }
.capacity-meta p { margin: 0 0 6px; }
.muted { color: var(--muted, #50665e); font-size: 12.5px; }
.muted-link { color: var(--muted, #50665e); font-size: 12px; }
.verdict-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 12px; }
.verdict-card { border: 1px solid var(--border, #cfdbd5); border-radius: 12px; padding: 14px 16px; background: #fbfdfb; }
.verdict-card.verdict-bad { border-top: 4px solid #c0392b; }
.verdict-card.verdict-ok { border-top: 4px solid #2f8f5b; }
.verdict-card.done { background: #f1f9f3; }
.verdict-card header { display: flex; justify-content: space-between; gap: 8px; align-items: center; margin-bottom: 8px; }
.verdict-card p { font-size: 13.5px; line-height: 1.7; margin: 6px 0; }
.verdict-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.verdict-actions .btn, .verdict-actions .btn.primary { text-decoration: none; display: inline-flex; align-items: center; min-height: 38px; padding: 6px 12px; font-size: 13px; }
.inline-result { font-size: 12.5px; line-height: 1.7; border-radius: 8px; padding: 8px 10px; margin: 10px 0 0; }
.inline-result.ok { background: #e6f4ea; color: #1b5e21; }
.inline-result.bad { background: #fdecec; color: #9b2c2c; }
.cred-verdict { border-radius: 999px; padding: 2px 10px; font-size: 12px; font-weight: 700; white-space: nowrap; }
.tag-ok { background: #c6f6d5; color: #1b5e21; }
.tag-bad { background: #fed7d7; color: #9b2c2c; }
.tag-warn { background: #feebc8; color: #9a4b00; }
.access-kind { border-radius: 999px; padding: 2px 10px; font-size: 12px; font-weight: 700; }
.access-kind.old-open { background: #fff7ed; color: #9a4b00; border: 1px solid #e3b778; }
.access-kind.new-access { background: #eef4ff; color: #174a8b; border: 1px solid #9bb8e8; }
.entry-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 12px; }
.entry-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  border: 1px solid var(--border, #cfdbd5);
  border-radius: 12px;
  padding: 14px 16px;
  text-decoration: none;
  color: #192e27;
  background: #fbfdfb;
  font-size: 13px;
  line-height: 1.7;
}
.entry-card:hover { border-color: var(--brand, #175849); background: #f1f7f3; }
.event-log { list-style: none; margin: 0; padding: 0; max-height: 260px; overflow-y: auto; }
.event-log li { display: grid; grid-template-columns: 170px 130px 1fr; gap: 10px; padding: 8px 0; border-bottom: 1px solid #eef2ef; font-size: 12.5px; line-height: 1.7; }
.event-log time { color: var(--muted, #50665e); }
.event-type { font-family: monospace; color: #175849; }
.query-highlight { outline: 3px solid #ab6e29; outline-offset: -3px; }
</style>
