<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'

const MIN_LENGTH = 4
const MAX_LENGTH = 64
const AMBIGUOUS_CHARS = new Set(['0', 'O', '1', 'l', 'I'])

const CHARSETS = {
  uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lowercase: 'abcdefghijklmnopqrstuvwxyz',
  numbers: '0123456789',
  symbols: '!@#$%^&*()_+~`|}{[]:;?><,./-='
} as const

const uid = useId()
const outputId = `${uid}-output`
const lengthId = `${uid}-length`
const strengthId = `${uid}-strength`
const uppercaseId = `${uid}-upper`
const lowercaseId = `${uid}-lower`
const numbersId = `${uid}-numbers`
const symbolsId = `${uid}-symbols`
const ambiguousId = `${uid}-ambiguous`
const errorHintId = `${uid}-error`

const length = ref(16)
const useUppercase = ref(true)
const useLowercase = ref(true)
const useNumbers = ref(true)
const useSymbols = ref(false)
const excludeAmbiguous = ref(false)
const password = ref('')
const copied = ref(false)
const liveStatus = ref('')

let copyTimer: ReturnType<typeof setTimeout> | undefined

function getSecureRandomInt(max: number): number {
  if (max <= 1) return 0
  if (typeof crypto === 'undefined' || typeof crypto.getRandomValues !== 'function') {
    throw new Error('Crypto API is unavailable in this environment')
  }
  const buf = new Uint32Array(1)
  const limit = Math.floor(0x100000000 / max) * max
  let value: number
  do {
    crypto.getRandomValues(buf)
    value = buf[0]
  } while (value >= limit)
  return value % max
}

function filterPool(chars: string): string {
  if (!excludeAmbiguous.value) return chars
  return Array.from(chars)
    .filter((ch) => !AMBIGUOUS_CHARS.has(ch))
    .join('')
}

const activePools = computed(() => {
  const pools: string[] = []
  if (useUppercase.value) pools.push(filterPool(CHARSETS.uppercase))
  if (useLowercase.value) pools.push(filterPool(CHARSETS.lowercase))
  if (useNumbers.value) pools.push(filterPool(CHARSETS.numbers))
  if (useSymbols.value) pools.push(filterPool(CHARSETS.symbols))
  return pools.filter((pool) => pool.length > 0)
})

const hasSelection = computed(() => activePools.value.length > 0)

const combinedPool = computed(() => activePools.value.join(''))

const entropyBits = computed(() => {
  const poolSize = combinedPool.value.length
  if (!hasSelection.value || poolSize <= 1) return 0
  return Math.round(length.value * Math.log2(poolSize))
})

const strengthInfo = computed(() => {
  const bits = entropyBits.value
  if (bits === 0) {
    return { label: '不可用', score: 0, level: 'none' }
  }
  if (bits < 40) {
    return { label: '弱', score: 25, level: 'weak' }
  }
  if (bits < 64) {
    return { label: '中', score: 50, level: 'fair' }
  }
  if (bits < 90) {
    return { label: '强', score: 75, level: 'strong' }
  }
  return { label: '极强', score: 100, level: 'very-strong' }
})

const rangeProgress = computed(() => {
  const pct = ((length.value - MIN_LENGTH) / (MAX_LENGTH - MIN_LENGTH)) * 100
  return `${Math.min(100, Math.max(0, pct))}%`
})

function shuffleChars(chars: string[]): string[] {
  for (let i = chars.length - 1; i > 0; i--) {
    const j = getSecureRandomInt(i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars
}

function generatePassword() {
  const pools = activePools.value
  const allChars = combinedPool.value

  if (!pools.length || !allChars.length) {
    password.value = ''
    copied.value = false
    liveStatus.value = '请至少选择一种字符类型'
    return
  }

  if (typeof crypto === 'undefined' || typeof crypto.getRandomValues !== 'function') {
    password.value = ''
    return
  }

  const targetLength = Number(length.value)
  const chars: string[] = []

  if (targetLength >= pools.length) {
    for (const pool of pools) {
      chars.push(pool[getSecureRandomInt(pool.length)])
    }
    for (let i = chars.length; i < targetLength; i++) {
      chars.push(allChars[getSecureRandomInt(allChars.length)])
    }
  } else {
    for (let i = 0; i < targetLength; i++) {
      chars.push(allChars[getSecureRandomInt(allChars.length)])
    }
  }

  password.value = shuffleChars(chars).join('')
  copied.value = false
  liveStatus.value = ''
}

function scheduleResetCopied() {
  if (copyTimer) clearTimeout(copyTimer)
  copied.value = true
  liveStatus.value = '已复制到剪贴板'
  copyTimer = setTimeout(() => {
    copied.value = false
    copyTimer = undefined
  }, 2000)
}

async function copyToClipboard() {
  if (!password.value) return
  try {
    await navigator.clipboard.writeText(password.value)
    scheduleResetCopied()
  } catch {
    const textarea = document.createElement('textarea')
    textarea.value = password.value
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(textarea)
    if (ok) {
      scheduleResetCopied()
    } else {
      liveStatus.value = '复制失败，请手动复制'
    }
  }
}

watch(
  [length, useUppercase, useLowercase, useNumbers, useSymbols, excludeAmbiguous],
  () => {
    generatePassword()
  }
)

onMounted(() => {
  generatePassword()
})

onBeforeUnmount(() => {
  if (copyTimer) {
    clearTimeout(copyTimer)
    copyTimer = undefined
  }
})
</script>

<template>
  <div class="password-generator">
    <div class="output-group">
      <label :for="outputId" class="visually-hidden">生成的密码</label>
      <div class="output-container">
        <input
          :id="outputId"
          type="text"
          :value="password"
          readonly
          class="password-output"
          :aria-describedby="!hasSelection ? errorHintId : undefined"
          placeholder="请至少选择一种字符类型"
        />
        <button
          type="button"
          @click="copyToClipboard"
          class="copy-btn"
          :class="{ copied }"
          :disabled="!password"
        >
          {{ copied ? '已复制!' : '复制' }}
        </button>
      </div>
    </div>

    <div class="strength-row" v-if="hasSelection">
      <label :for="strengthId" class="strength-label">
        <span>密码强度：<strong :data-level="strengthInfo.level">{{ strengthInfo.label }}</strong></span>
        <span class="entropy-text">约 {{ entropyBits }} bits</span>
      </label>
      <progress
        :id="strengthId"
        class="strength-progress"
        :data-level="strengthInfo.level"
        max="100"
        :value="strengthInfo.score"
      >
        {{ strengthInfo.score }}%
      </progress>
    </div>

    <p v-else :id="errorHintId" class="warning-hint">
      请至少勾选一种字符类型以生成密码。
    </p>

    <div class="controls">
      <div class="control-group length-control">
        <label :for="lengthId">
          <span>密码长度</span>
          <span class="length-value">{{ length }}</span>
        </label>
        <input
          :id="lengthId"
          type="range"
          v-model.number="length"
          :min="MIN_LENGTH"
          :max="MAX_LENGTH"
          :style="{ '--progress': rangeProgress }"
        />
      </div>

      <fieldset class="options">
        <legend class="visually-hidden">字符类型选项</legend>

        <label :for="uppercaseId" class="checkbox-label">
          <input :id="uppercaseId" type="checkbox" class="checkbox-input" v-model="useUppercase" />
          <span>包含大写字母 (A-Z)</span>
        </label>

        <label :for="lowercaseId" class="checkbox-label">
          <input :id="lowercaseId" type="checkbox" class="checkbox-input" v-model="useLowercase" />
          <span>包含小写字母 (a-z)</span>
        </label>

        <label :for="numbersId" class="checkbox-label">
          <input :id="numbersId" type="checkbox" class="checkbox-input" v-model="useNumbers" />
          <span>包含数字 (0-9)</span>
        </label>

        <label :for="symbolsId" class="checkbox-label">
          <input :id="symbolsId" type="checkbox" class="checkbox-input" v-model="useSymbols" />
          <span>包含特殊符号 (!@#$)</span>
        </label>

        <label :for="ambiguousId" class="checkbox-label">
          <input :id="ambiguousId" type="checkbox" class="checkbox-input" v-model="excludeAmbiguous" />
          <span>排除易混淆字符 (0, O, 1, l, I)</span>
        </label>
      </fieldset>

      <button
        type="button"
        @click="generatePassword"
        class="generate-btn"
        :disabled="!hasSelection"
      >
        重新生成密码
      </button>
    </div>

    <div class="visually-hidden" aria-live="polite" aria-atomic="true">
      {{ liveStatus }}
    </div>
  </div>
</template>

<style scoped>
.password-generator {
  max-width: 520px;
  margin: 20px 0;
  padding: 24px;
  background-color: var(--vp-c-bg-soft);
  border-radius: 12px;
  border: 1px solid var(--vp-c-divider);
  color-scheme: light dark;
  accent-color: var(--vp-c-brand-1);
}

.visually-hidden:where(:not(:focus-within, :active)) {
  position: absolute !important;
  clip-path: inset(50%) !important;
  overflow: hidden !important;
  width: 1px !important;
  height: 1px !important;
  margin: -1px !important;
  padding: 0 !important;
  border: 0 !important;
  white-space: nowrap !important;
}

.output-container {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
}

.password-output {
  flex: 1;
  min-width: 0;
  padding: 10px 14px;
  font-size: 1.1rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
  background-color: var(--vp-c-bg-alt);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  color: var(--vp-c-text-1);
  width: 100%;
}

.password-output:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.copy-btn {
  min-height: 40px;
  padding: 0 20px;
  background-color: var(--vp-c-brand-1);
  color: var(--vp-button-brand-text);
  border: none;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s ease, opacity 0.2s ease;
  white-space: nowrap;
}

.copy-btn:hover:not(:disabled) {
  background-color: var(--vp-c-brand-2);
}

.copy-btn.copied {
  background-color: var(--vp-c-success-1, #10b981);
  color: #ffffff;
}

.copy-btn:focus-visible,
.generate-btn:focus-visible,
.control-group input[type="range"]:focus-visible,
.checkbox-input:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.copy-btn:disabled,
.generate-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.strength-row {
  margin-bottom: 20px;
}

.strength-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
  font-size: 0.9rem;
  color: var(--vp-c-text-2);
}

.strength-label strong[data-level="weak"] {
  color: var(--vp-c-danger-1, #ef4444);
}

.strength-label strong[data-level="fair"] {
  color: var(--vp-c-warning-1, #f59e0b);
}

.strength-label strong[data-level="strong"],
.strength-label strong[data-level="very-strong"] {
  color: var(--vp-c-success-1, #10b981);
}

.entropy-text {
  font-size: 0.85rem;
  font-variant-numeric: tabular-nums;
}

.strength-progress {
  display: block;
  width: 100%;
  height: 8px;
  border-radius: 4px;
}

.warning-hint {
  margin: 0 0 20px;
  padding: 10px 12px;
  border-radius: 8px;
  font-size: 0.9rem;
  color: var(--vp-c-danger-1, #ef4444);
  background-color: var(--vp-c-danger-soft, rgba(239, 68, 68, 0.12));
}

.controls {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.control-group label {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
  color: var(--vp-c-text-2);
  font-weight: 500;
}

.length-value {
  font-variant-numeric: tabular-nums;
  color: var(--vp-c-text-1);
  font-weight: 600;
}

.control-group input[type="range"] {
  width: 100%;
  min-height: 24px;
  cursor: pointer;
}

.options {
  border: 0;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 28px;
  color: var(--vp-c-text-2);
  cursor: pointer;
  font-size: 0.95rem;
  user-select: none;
}

.checkbox-input {
  width: 18px;
  height: 18px;
  margin: 0;
  cursor: pointer;
  flex-shrink: 0;
}

.generate-btn {
  width: 100%;
  min-height: 44px;
  padding: 12px 16px;
  background-color: var(--vp-c-brand-1);
  color: var(--vp-button-brand-text);
  border: none;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s ease, opacity 0.2s ease;
  margin-top: 4px;
}

.generate-btn:hover:not(:disabled) {
  background-color: var(--vp-c-brand-2);
}

@supports not (accent-color: auto) {
  .checkbox-input {
    position: absolute !important;
    clip-path: inset(50%) !important;
    overflow: hidden !important;
    width: 1px !important;
    height: 1px !important;
    margin: -1px !important;
    padding: 0 !important;
    border: 0 !important;
    white-space: nowrap !important;
  }

  .checkbox-label {
    position: relative;
    padding-left: 28px;
  }

  .checkbox-input + span::before {
    content: "";
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
    width: 18px;
    height: 18px;
    border: 2px solid var(--vp-c-divider);
    background: var(--vp-c-bg);
    border-radius: 4px;
    box-sizing: border-box;
  }

  .checkbox-input:focus-visible + span::before {
    outline: 2px solid var(--vp-c-brand-1);
    outline-offset: 2px;
  }

  .checkbox-input:checked + span::before {
    background-color: var(--vp-c-brand-1);
    border-color: var(--vp-c-brand-1);
  }

  .checkbox-input:checked + span::after {
    content: "✓";
    position: absolute;
    left: 4px;
    top: 50%;
    transform: translateY(-50%);
    color: #ffffff;
    font-weight: 700;
    font-size: 12px;
    line-height: 1;
  }

  .control-group input[type="range"] {
    -webkit-appearance: none;
    appearance: none;
    background: transparent;
  }

  .control-group input[type="range"]::-webkit-slider-runnable-track {
    width: 100%;
    height: 8px;
    background: linear-gradient(
      to right,
      var(--vp-c-brand-1) var(--progress, 0%),
      var(--vp-c-divider) var(--progress, 0%)
    );
    border-radius: 4px;
  }

  .control-group input[type="range"]::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    height: 16px;
    width: 16px;
    border-radius: 50%;
    background: var(--vp-c-brand-1);
    cursor: pointer;
    margin-top: -4px;
  }

  .control-group input[type="range"]::-moz-range-track {
    width: 100%;
    height: 8px;
    background: var(--vp-c-divider);
    border-radius: 4px;
  }

  .control-group input[type="range"]::-moz-range-progress {
    background-color: var(--vp-c-brand-1);
    height: 8px;
    border-radius: 4px;
  }

  .control-group input[type="range"]::-moz-range-thumb {
    height: 16px;
    width: 16px;
    border: none;
    border-radius: 50%;
    background: var(--vp-c-brand-1);
    cursor: pointer;
  }

  .strength-progress {
    -webkit-appearance: none;
    -moz-appearance: none;
    appearance: none;
    border: none;
    background: var(--vp-c-divider);
  }

  .strength-progress::-webkit-progress-bar {
    background-color: var(--vp-c-divider);
    border-radius: 4px;
  }

  .strength-progress::-webkit-progress-value {
    background-color: var(--vp-c-brand-1);
    border-radius: 4px;
  }

  .strength-progress::-moz-progress-bar {
    background-color: var(--vp-c-brand-1);
    border-radius: 4px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .copy-btn,
  .generate-btn {
    transition: none;
  }
}
</style>
