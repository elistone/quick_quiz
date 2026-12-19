<script setup lang="ts">
import { MAX_SCORE_ADJUSTMENT } from '@quick-quiz/game';
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
} from 'reka-ui';
import { computed, ref, watch } from 'vue';
import BaseButton from '../ui/BaseButton.vue';
import TextField from '../ui/TextField.vue';

const { teamName, score } = defineProps<{ teamName: string; score: number }>();
const emit = defineEmits<{ apply: [delta: number] }>();

const open = ref(false);
const amount = ref('');
const error = ref<string>();

watch(open, (isOpen) => {
  if (isOpen) {
    amount.value = '';
    error.value = undefined;
  }
});

watch(amount, () => {
  error.value = undefined;
});

/** A whole number other than 0, with an optional sign; a typographic minus counts too. */
const delta = computed(() => {
  const raw = amount.value.trim().replace('−', '-');
  if (!/^[+-]?\d{1,4}$/.test(raw)) return undefined;
  const value = Number(raw);
  return value !== 0 && Math.abs(value) <= MAX_SCORE_ADJUSTMENT ? value : undefined;
});

function apply() {
  if (delta.value === undefined) {
    error.value = `Enter a whole number from −${String(MAX_SCORE_ADJUSTMENT)} to ${String(MAX_SCORE_ADJUSTMENT)}, not 0.`;
    return;
  }
  emit('apply', delta.value);
  open.value = false;
}
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogTrigger as-child>
      <BaseButton variant="ghost" size="sm">
        Adjust<span class="sr-only"> {{ teamName }}’s score</span>
      </BaseButton>
    </DialogTrigger>
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 bg-black/60" />
      <DialogContent
        class="fixed top-1/2 left-1/2 flex w-[min(28rem,calc(100vw-2rem))] -translate-1/2 flex-col gap-4 rounded-3xl bg-surface p-6 text-fg shadow-xl"
      >
        <DialogTitle class="text-2xl font-extrabold tracking-tight"
          >Adjust {{ teamName }}’s score</DialogTitle
        >
        <DialogDescription class="text-fg-muted">
          Their score is {{ score }}. Add points, or use a minus sign to take them away.
        </DialogDescription>
        <form class="flex flex-col gap-4" novalidate @submit.prevent="apply">
          <TextField
            v-model="amount"
            label="Points to add"
            :hint="delta === undefined ? undefined : `New score: ${String(score + delta)}`"
            :error="error"
            inputmode="text"
            autocomplete="off"
            placeholder="e.g. 2 or -2"
          />
          <div class="flex justify-end gap-3">
            <DialogClose as-child>
              <BaseButton variant="secondary">Cancel</BaseButton>
            </DialogClose>
            <BaseButton type="submit">Apply</BaseButton>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
