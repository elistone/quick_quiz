<script setup lang="ts">
import { Minus, Plus } from '@lucide/vue';
import { Label } from 'reka-ui';
import { computed, useId } from 'vue';
import BaseButton from './BaseButton.vue';

/** What was typed, so it can be half-finished; the buttons always leave a number in range. */
const model = defineModel<string>({ required: true });
const {
  label,
  hint,
  error,
  min,
  max,
  step = 1,
} = defineProps<{
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  min: number;
  max: number;
  step?: number;
}>();

const id = useId();
const value = computed(() => {
  const raw = model.value.trim();
  return /^\d+$/.test(raw) ? Number(raw) : undefined;
});
const describedBy = computed(
  () =>
    [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined,
);

function change(by: number) {
  const next = value.value === undefined ? min : value.value + by;
  model.value = String(Math.min(max, Math.max(min, next)));
}
</script>

<template>
  <div class="flex flex-col gap-1">
    <div class="flex items-center gap-3">
      <div class="flex-1">
        <Label :for="id" class="font-bold">{{ label }}</Label>
        <p v-if="hint" :id="`${id}-hint`" class="text-sm text-fg-muted">{{ hint }}</p>
      </div>
      <div class="flex items-center gap-1">
        <BaseButton
          variant="ghost"
          class="px-2.5"
          :aria-label="`Decrease ${label}`"
          :disabled="value !== undefined && value <= min"
          @click="change(-step)"
        >
          <Minus class="size-5" aria-hidden="true" />
        </BaseButton>
        <input
          :id="id"
          v-model="model"
          inputmode="numeric"
          autocomplete="off"
          :aria-invalid="error ? true : undefined"
          :aria-describedby="describedBy"
          class="min-h-11 w-18 rounded-xl border-2 bg-surface text-center text-lg font-bold text-fg"
          :class="error ? 'border-danger' : 'border-border-strong'"
        />
        <BaseButton
          variant="ghost"
          class="px-2.5"
          :aria-label="`Increase ${label}`"
          :disabled="value !== undefined && value >= max"
          @click="change(step)"
        >
          <Plus class="size-5" aria-hidden="true" />
        </BaseButton>
      </div>
    </div>
    <p v-if="error" :id="`${id}-error`" role="alert" class="text-sm font-medium text-danger">
      {{ error }}
    </p>
  </div>
</template>
