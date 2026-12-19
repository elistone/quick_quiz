<script setup lang="ts">
import { markTapped } from '@/lib/move.ts';
import BaseButton from '../ui/BaseButton.vue';

const { disabled } = defineProps<{
  /** True while an answer is on its way. */
  disabled?: boolean;
}>();

const emit = defineEmits<{ answer: [letter: string] }>();

/** The legacy layout: Q and V share a button, as do X and Z. */
const rows = [
  ['A', 'B', 'C', 'D'],
  ['E', 'F', 'G', 'H'],
  ['I', 'J', 'K', 'L'],
  ['M', 'N', 'O', 'P'],
  ['R', 'S', 'T', 'U'],
  ['QV', 'W', 'Y', 'XZ'],
];

function press(key: string, event: MouseEvent) {
  markTapped(event.currentTarget);
  emit('answer', key.charAt(0));
}

const label = (key: string) => (key.length === 2 ? `${key[0] ?? ''}/${key[1] ?? ''}` : key);
</script>

<template>
  <div class="mt-auto grid grid-cols-4 gap-2" role="group" aria-label="Answer pad">
    <template v-for="(row, index) in rows" :key="row.join('')">
      <BaseButton
        v-for="key in row"
        :key="key"
        size="key"
        variant="key"
        :disabled="disabled"
        class="animate-rise data-tapped:disabled:opacity-100"
        :style="{ animationDelay: `${String(index * 35)}ms` }"
        @click="press(key, $event)"
      >
        {{ label(key) }}
      </BaseButton>
    </template>
  </div>
</template>
