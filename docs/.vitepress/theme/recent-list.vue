<template>
  <div v-if="items.length">
    <ul role="list" class="recent-list">
      <li v-for="it in items" :key="it.link">
        <a :href="withBase(it.link)">{{ it.title }}</a>
        <time class="recent-time" :datetime="it.updatedAt">{{ format(it.updatedAt) }}</time>
      </li>
    </ul>
  </div>
  <div v-else>暂无更新记录</div>
</template>

<script setup lang="ts">
import { withBase } from 'vitepress'
import recent from '../recent.json'

type Item = { title: string; link: string; updatedAt: string }
const items: Item[] = (recent?.items ?? []) as Item[]

function format(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
</script>

<style scoped>
.recent-list {
  list-style: none;
  padding: 0;
  margin: 8px 0 0;
}

.recent-list li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  padding: 8px 0;
  border-bottom: 1px dashed var(--vp-c-divider);
}

.recent-list li:last-child {
  border-bottom: none;
}

.recent-time {
  color: var(--vp-c-text-2);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
</style>
