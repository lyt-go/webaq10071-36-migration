<template>
  <section class="cred-panel" data-testid="release-credential-panel" aria-label="版本资格凭据报告">
    <header class="cred-head">
      <div>
        <h3 class="cred-title">版本资格凭据 · r3 发布留存</h3>
        <p class="cred-sub">
          报告编号 <code data-testid="cred-report-id">{{ report.reportId }}</code>
          ｜ 本次发布 <strong>r3</strong> ｜ 生成时刻
          <span data-testid="cred-generated-at">{{ formatTime(report.generatedAt) }}</span>
          ｜ 完整制品保留上限 {{ report.capacity }} 套
        </p>
      </div>
      <div class="cred-actions">
        <button class="btn primary" type="button" data-testid="download-qualification-json" @click="downloadJson">
          导出凭据报告 JSON
        </button>
        <button class="btn" type="button" data-testid="download-qualification-md" @click="downloadMd">
          导出复核报告 Markdown
        </button>
        <RouterLink class="btn" to="/releases" data-testid="goto-rollback-workbench">
          前往工作台办理 r2 回退
        </RouterLink>
      </div>
    </header>

    <div class="cred-conflict" data-testid="credential-conflict">
      <strong>保留冲突：</strong>{{ report.conflict.description }}
      <div class="cred-retention">
        <span class="ret-chip ok">保留完整制品：{{ report.retention.retainedReleaseIds.join('、') }}</span>
        <span class="ret-chip bad">淘汰：{{ report.retention.evictedReleaseIds.join('、') }}</span>
        <span class="ret-chip neutral">跨版本加载记录：{{ report.loadSequence.crossVersionLoadCount }} 条</span>
      </div>
    </div>

    <div class="cred-cards" data-testid="credential-cards">
      <article
        v-for="cred in report.credentials"
        :key="cred.releaseId"
        class="cred-card"
        :class="cred.canHandle ? 'is-ok' : 'is-bad'"
        :data-testid="`credential-${cred.releaseId}`"
        :data-release="cred.releaseId"
      >
        <div class="cred-card-head">
          <strong>{{ cred.releaseId }} 版本资格凭据</strong>
          <span class="cred-verdict" :class="cred.canHandle ? 'tag-ok' : 'tag-bad'">
            {{ cred.canHandle ? '可办理' : '不可办理' }}
          </span>
        </div>
        <dl class="cred-kv">
          <dt>凭据编号</dt><dd><code>{{ cred.credentialId }}</code></dd>
          <dt>版本目录</dt><dd><a :href="cred.versionDir + '/'" target="_self">{{ cred.versionDir }}/</a></dd>
          <dt>版本角色</dt><dd>{{ cred.role }}</dd>
          <dt>完整制品</dt><dd>{{ cred.artifactComplete ? '完整在位' : '已淘汰 / 不完整' }}（{{ cred.artifactRetained ? '占保留位' : '不占保留位' }}）</dd>
          <dt>回退资格</dt><dd>{{ cred.rollbackEligible ? '可作为回退版本' : '不适用 / 无资格' }}</dd>
          <dt>等待访问完成</dt><dd>{{ cred.waitingAccessCompletable ? '可以完成' : '不能完成' }}</dd>
          <dt>凭据状态</dt><dd>{{ cred.qualification }}</dd>
          <dt>结论</dt><dd>{{ cred.conclusion }}</dd>
          <dt>原因</dt><dd>{{ cred.reason }}</dd>
          <dt v-if="cred.rollbackPerformed">回退办理</dt>
          <dd v-if="cred.rollbackPerformed" data-testid="r2-rollback-record">
            已办理（{{ formatTime(cred.rollbackAt) }}）
          </dd>
        </dl>
      </article>
    </div>

    <h4 class="cred-section-title">两个结果实际哪一个可以办理</h4>
    <div class="outcome-grid">
      <article
        v-for="outcome in report.outcomes"
        :key="outcome.id"
        class="outcome-card"
        :class="outcome.canHandle ? 'outcome-ok' : 'outcome-bad'"
        :data-testid="`outcome-${outcome.targetReleaseId}`"
      >
        <header>
          <strong>{{ outcome.title }}</strong>
          <span class="cred-verdict" :class="outcome.canHandle ? 'tag-ok' : 'tag-bad'">
            {{ outcome.handleVerdict }}
          </span>
        </header>
        <p data-testid="outcome-actual">{{ outcome.actualResult }}</p>
        <p class="outcome-reason">原因：{{ outcome.reason }}</p>
        <div class="outcome-links">
          <RouterLink
            v-if="outcome.continueReviewEntry"
            class="link"
            :to="outcome.continueReviewEntry"
            data-testid="outcome-continue-review"
          >继续复核 r1 原剖面 →</RouterLink>
          <a
            v-if="outcome.oldAtlasUrl"
            class="link"
            :href="outcome.oldAtlasUrl"
            data-testid="outcome-old-atlas"
          >回到旧图册 {{ outcome.targetReleaseId }} →</a>
          <RouterLink v-if="outcome.workbenchEntry" class="link" :to="outcome.workbenchEntry">
            到工作台办理 →
          </RouterLink>
        </div>
      </article>
    </div>

    <h4 class="cred-section-title">访问登记区分：旧打开 vs 新访问</h4>
    <div class="access-distinction" data-testid="credential-access-groups">
      <div class="access-group old" data-testid="group-old-opens">
        <strong>旧打开（发布切换前已存在）：{{ report.accessDistinction.oldOpenCount }} 条</strong>
        <ul>
          <li v-for="access in report.accessDistinction.oldOpens" :key="access.id">
            <code>{{ access.id }}</code> · {{ access.releaseId }} ·
            {{ formatTime(access.openedAt) }} · 剖面状态：{{ profileStateLabel(access.profileState) }}
          </li>
          <li v-if="!report.accessDistinction.oldOpens.length">暂无旧打开记录</li>
        </ul>
      </div>
      <div class="access-group new" data-testid="group-new-accesses">
        <strong>新访问（发布切换后打开图册）：{{ report.accessDistinction.newAccessCount }} 条</strong>
        <ul>
          <li v-for="access in report.accessDistinction.newAccesses" :key="access.id">
            <code>{{ access.id }}</code> · {{ access.releaseId }} ·
            {{ formatTime(access.openedAt) }} · 剖面状态：{{ profileStateLabel(access.profileState) }}
          </li>
          <li v-if="!report.accessDistinction.newAccesses.length">
            暂无新访问；打开 <a href="/releases/r3/">r3 图册</a> 后自动登记
          </li>
        </ul>
      </div>
    </div>
    <p class="cred-rule">{{ report.accessDistinction.rule }}</p>

    <div class="load-metric-line" data-testid="cred-load-metric">
      图册加载序列记录共 {{ report.loadSequence.totalLoadRecords }} 条，
      其中<strong>跨版本加载记录为 {{ report.loadSequence.crossVersionLoadCount }} 条</strong>；
      分版本：
      <span v-for="item in report.loadSequence.byRelease" :key="item.releaseId" class="ret-chip neutral">
        {{ item.releaseId }}：{{ item.count }}
      </span>
      ｜ 两处加载序列入口均可核对原已保存数据：
      <RouterLink class="link" :to="report.timelineBookmark.workbenchEntry" data-testid="cred-timeline-entry-sidebar">
        工作台「加载序列」
      </RouterLink>
      、
      <a class="link" :href="report.timelineBookmark.atlasBookmarkEntry" data-testid="cred-timeline-entry-bookmark">
        图册「加载序列书签」
      </a>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
  buildQualificationReport,
  downloadQualificationJson,
  downloadQualificationMarkdown,
  releaseState,
  type ProfileState,
} from '@/release/release-service'

// releaseState 是模块级响应式单例：在工作台办理回退后回到本页，报告立即反映新状态。
const report = computed(() => buildQualificationReport(releaseState))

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

function downloadJson(): void {
  downloadQualificationJson()
}

function downloadMd(): void {
  downloadQualificationMarkdown()
}
</script>

<style scoped>
.cred-panel {
  background: #fff;
  border: 1px solid var(--border, #cfdbd5);
  border-radius: 12px;
  padding: 18px 20px;
  margin: 16px 0 20px;
}
.cred-head { display: flex; justify-content: space-between; gap: 16px; align-items: flex-start; flex-wrap: wrap; }
.cred-title { margin: 0 0 6px; font-size: 20px; color: #163e32; }
.cred-sub { margin: 0; font-size: 12.5px; color: var(--muted, #50665e); line-height: 1.8; }
.cred-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.cred-actions .btn { text-decoration: none; display: inline-flex; align-items: center; }
.cred-conflict {
  margin-top: 14px;
  background: #fef3e2;
  border: 1px solid #d9a441;
  border-radius: 10px;
  padding: 12px 14px;
  font-size: 13.5px;
  line-height: 1.8;
  color: #6b3d00;
}
.cred-retention { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.ret-chip { border-radius: 999px; padding: 2px 10px; font-size: 12px; border: 1px solid var(--border, #cfdbd5); background: #e6ede7; color: #344e40; }
.ret-chip.ok { background: #e6f4ea; border-color: #7fb98f; color: #1b5e21; }
.ret-chip.bad { background: #fdecec; border-color: #e09a9a; color: #9b2c2c; }
.cred-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px; margin-top: 14px; }
.cred-card { border: 1px solid var(--border, #cfdbd5); border-radius: 10px; padding: 14px; background: #fbfdfb; }
.cred-card.is-ok { border-top: 4px solid #2f8f5b; }
.cred-card.is-bad { border-top: 4px solid #c0392b; }
.cred-card-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 8px; }
.cred-verdict { border-radius: 999px; padding: 2px 10px; font-size: 12px; font-weight: 700; white-space: nowrap; }
.tag-ok { background: #c6f6d5; color: #1b5e21; }
.tag-bad { background: #fed7d7; color: #9b2c2c; }
.cred-kv { display: grid; grid-template-columns: 88px 1fr; gap: 4px 10px; margin: 0; font-size: 12.5px; line-height: 1.6; }
.cred-kv dt { color: var(--muted, #50665e); }
.cred-kv dd { margin: 0; }
.cred-section-title { margin: 20px 0 10px; font-size: 16px; color: #163e32; }
.outcome-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 12px; }
.outcome-card { border-radius: 10px; padding: 14px; border: 1px solid; }
.outcome-ok { background: #f1f9f3; border-color: #7fb98f; }
.outcome-bad { background: #fdf3f2; border-color: #e09a9a; }
.outcome-card header { display: flex; justify-content: space-between; gap: 8px; align-items: center; }
.outcome-card p { font-size: 13px; line-height: 1.7; margin: 8px 0; }
.outcome-reason { color: var(--muted, #50665e); }
.outcome-links { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 6px; }
.access-distinction { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 12px; }
.access-group { border-radius: 10px; padding: 12px 14px; border: 1px solid var(--border, #cfdbd5); font-size: 13px; }
.access-group.old { background: #fff7ed; border-color: #e3b778; }
.access-group.new { background: #eef4ff; border-color: #9bb8e8; }
.access-group ul { margin: 8px 0 0; padding-left: 18px; line-height: 1.9; }
.cred-rule { font-size: 12.5px; color: var(--muted, #50665e); margin: 10px 0 0; }
.load-metric-line { margin-top: 14px; font-size: 13px; line-height: 2; }
</style>
