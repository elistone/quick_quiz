<script setup lang="ts">
import { Label } from 'reka-ui';
import { computed, useId } from 'vue';

defineOptions({ inheritAttrs: false });

const model = defineModel<string>({ required: true });

const {
  label,
  labelHidden,
  hint,
  error,
  id: idProp,
} = defineProps<{
  label: string;
  /** For screen readers only, when something beside the field already names it. */
  labelHidden?: boolean;
  hint?: string | undefined;
  /** Shown under the field and announced to screen readers. */
  error?: string | undefined;
  id?: string | undefined;
}>();

const generatedId = useId();
const id = computed(() => idProp ?? generatedId);
const hintId = computed(() => `${id.value}-hint`);
const errorId = computed(() => `${id.value}-error`);
const describedBy = computed(
  () =>
    [hint ? hintId.value : '', error ? errorId.value : ''].filter(Boolean).join(' ') || undefined,
);
</script>

<template>
  <div class="flex flex-col gap-1.5">
    <Label :for="id" :class="labelHidden ? 'sr-only' : 'font-bold'">{{ label }}</Label>
    <input
      :id="id"
      v-model="model"
      v-bind="$attrs"
      :aria-invalid="error ? true : undefined"
      :aria-describedby="describedBy"
      class="min-h-12 rounded-xl border-2 bg-surface px-4 text-lg text-fg placeholder:text-fg-muted"
      :class="error ? 'border-danger' : 'border-border-strong'"
    />
    <p v-if="hint" :id="hintId" class="text-sm text-fg-muted">{{ hint }}</p>
    <p v-if="error" :id="errorId" class="text-sm font-medium text-danger" role="alert">
      {{ error }}
    </p>
  </div>
</template>
