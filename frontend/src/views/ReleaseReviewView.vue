<template>
  <section class="page review-page" data-testid="release-review" :data-release="releaseId">
    <header class="page-head">
      <div>
        <p class="review-crumb"><RouterLink to="/releases">版本目录</RouterLink> / 继续复核 / {{ releaseId }}</p>
        <h2>继续复核 · {{ releaseId }} 原剖面记录</h2>
        <p class="page-desc">
          旧发布的在线制品已因两套完整制品容量上限被淘汰时，失去的一条访问仍可查询原记录；
          本页读取留存登记中的原始剖面，不依赖已淘汰的版本制品。
        </p>
      </div>
      <div class="page-actions">
        <RouterLink class="btn" to="/releases">返回版本目录</RouterLink>
        <a class="btn primary" :href="release?.atlasUrl ?? '/releases/r1/'" data-testid="review-open-old-atlas">
          回到 {{ releaseId }} 旧图册
        </a>
      </div>
    </header>

    <div v-if="!release" class="console-panel">
      <p class="error-text" data-testid="review-not-found">没有找到发布版本 {{ releaseId }} 的登记。</p>
      <RouterLink class="btn primary" to="/releases">回到版本目录</RouterLink>
    </div>

    <template v-else>
      <!-- 失去的访问记录 -->
      <section class="console-panel" data-testid="lost-access-card">
        <h3>失去制品的一条访问</h3>
        <dl class="review-kv">
          <dt>访问编号</dt><dd><code data-testid="lost-access-id">{{ access?.id ?? 'ACCESS-R1-OLD-001' }}</code></dd>
          <dt>类型</dt><dd><span class="access-kind old-open">旧打开</span>（发布切换前已存在）</dd>
          <dt>打开时刻</dt><dd>{{ formatTime(access?.openedAt ?? release.releasedAt) }}</dd>
          <dt>图册地址</dt><dd><code>{{ access?.pageUrl ?? release.deskUrl }}</code></dd>
          <dt>剖面状态</dt><dd data-testid="lost-access-state">{{ profileStateLabel(access?.profileState ?? 'reviewed') }}</dd>
          <dt>说明</dt><dd>{{ access?.note ?? 'r1 图册已经打开但剖面还在等待，r1 制品在 r3 发布后被容量策略淘汰。' }}</dd>
        </dl>
      </section>

      <!-- 版本资格凭据摘要 -->
      <section class="console-panel" :class="release.credential.canHandle ? 'panel-ok' : 'panel-bad'" data-testid="review-credential">
        <h3>版本资格凭据 {{ release.credential.credentialId }}</h3>
        <p>
          <span class="cred-verdict" :class="release.credential.canHandle ? 'tag-ok' : 'tag-bad'">
            {{ release.credential.canHandle ? '可办理' : '不可办理（在线继续）' }}
          </span>
          {{ release.credential.conclusion }}
        </p>
        <p class="muted">原因：{{ release.credential.reason }}</p>
        <p>
          <RouterLink class="link" to="/export" data-testid="review-goto-export">
            打开导出报告读取完整版本资格凭据 →
          </RouterLink>
        </p>
      </section>

      <!-- 原剖面 -->
      <section class="console-panel archived-panel" data-testid="archived-profile-panel">
        <h3 data-testid="archived-profile-title">
          原剖面：{{ release.profile.routeName }}
          <span class="archive-tag">留存登记 {{ release.profile.recordCode }}</span>
        </h3>
        <p class="muted">
          来源发布：<strong data-testid="archived-profile-source">{{ release.profile.sourceReleaseId }}</strong>
          （{{ release.dir }}）｜数据为迁移时逐字保存的三段路线，点击旧图册「查看沿线剖面」在制品淘汰后不会再显示这些路线。
        </p>
        <div data-testid="archived-profile">
          <ol class="archived-segments" data-testid="archived-segment-list">
            <li v-for="segment in release.profile.segments" :key="segment.name" :data-testid="`archived-segment-${segment.name}`">
              {{ segment.name }}：{{ segment.start }} 至 {{ segment.finish }} 米
            </li>
          </ol>
        </div>
        <div class="review-next">
          <a
            class="btn"
            :href="`/timeline?bookmark=${BOOKMARK_CODE}&release=${releaseId}`"
            rel="bookmark"
            data-testid="review-timeline-bookmark"
          >
            用加载序列书签核对原已保存登记（{{ BOOKMARK_CODE }}）
          </a>
          <RouterLink class="btn primary" to="/releases" data-testid="review-back-console">
            回到工作台办理 / 复查
          </RouterLink>
        </div>
      </section>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  BOOKMARK_CODE,
  continueReviewR1,
  releaseState,
  type AtlasAccess,
  type ProfileState,
  type ReleaseRecord,
} from '@/release/release-service'

const props = defineProps<{ releaseId: string }>()
const access = ref<AtlasAccess | null>(null)

const release = computed<ReleaseRecord | undefined>(
  () => releaseState.releases[props.releaseId as keyof typeof releaseState.releases],
)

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

onMounted(() => {
  // 进入复核页即登记「继续办理」：把 r1 旧访问置为已复核，并留下事件。
  if (props.releaseId === 'r1') {
    const result = continueReviewR1('发布复核人')
    access.value = result.access ?? null
  } else {
    access.value = releaseState.accesses.find((a) => a.releaseId === props.releaseId) ?? null
  }
})
</script>

<style scoped>
.review-crumb { font-size: 13px; color: var(--muted, #50665e); margin: 0 0 6px; }
.console-panel {
  background: #fff;
  border: 1px solid var(--border, #cfdbd5);
  border-radius: 12px;
  padding: 16px 18px;
  margin: 14px 0;
}
.console-panel h3 { margin: 0 0 12px; font-size: 17px; color: #163e32; }
.panel-bad { border-top: 4px solid #c0392b; }
.panel-ok { border-top: 4px solid #2f8f5b; }
.review-kv { display: grid; grid-template-columns: 130px 1fr; gap: 8px 14px; margin: 0; font-size: 13.5px; line-height: 1.7; }
.review-kv dt { color: var(--muted, #50665e); }
.review-kv dd { margin: 0; }
.muted { color: var(--muted, #50665e); font-size: 12.5px; line-height: 1.8; }
.cred-verdict { border-radius: 999px; padding: 2px 10px; font-size: 12px; font-weight: 700; margin-right: 8px; }
.tag-ok { background: #c6f6d5; color: #1b5e21; }
.tag-bad { background: #fed7d7; color: #9b2c2c; }
.access-kind { border-radius: 999px; padding: 2px 10px; font-size: 12px; font-weight: 700; background: #fff7ed; color: #9a4b00; border: 1px solid #e3b778; }
.archived-panel { border-left: 5px solid #ab6e29; background: #fffdf7; }
.archived-profile-title { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.archive-tag { font-size: 12px; font-weight: 600; background: #f3e6d2; color: #7a4a12; border-radius: 999px; padding: 2px 10px; }
.archived-segments { list-style: none; margin: 12px 0 0; padding: 0; display: grid; gap: 10px; }
.archived-segments li {
  background: #fff;
  border: 1px solid var(--border, #cfdbd5);
  border-left: 5px solid #ab6e29;
  border-radius: 10px;
  padding: 12px 16px;
  font-size: 15px;
}
.review-next { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; }
.review-next .btn { text-decoration: none; display: inline-flex; align-items: center; }
</style>
