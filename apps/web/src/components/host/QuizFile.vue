<script setup lang="ts">
import { FileUp } from '@lucide/vue';
import { MAX_QUIZ_FILE_BYTES, type QuizProblem } from '@quick-quiz/game';
import { computed, ref, useId } from 'vue';
import { loadQuiz, type LoadedQuiz } from '@/lib/loaded-quiz.ts';
import BaseButton from '../ui/BaseButton.vue';

const { quiz } = defineProps<{ quiz?: LoadedQuiz | undefined }>();

const emit = defineEmits<{
  load: [quiz: LoadedQuiz];
  remove: [];
}>();

const id = useId();
const refused = ref<{ reason: string; problems: QuizProblem[] }>();

const problems = computed(() => refused.value?.problems ?? quiz?.problems ?? []);

async function onFile(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = ''; // So choosing the same file again, once fixed, counts as a change.
  if (!file) return;
  refused.value = undefined;
  if (file.size > MAX_QUIZ_FILE_BYTES) {
    refused.value = { reason: 'That file is too big to be a quiz (over 1 MB).', problems: [] };
    return;
  }
  let contents: string;
  try {
    contents = await file.text();
  } catch {
    refused.value = { reason: 'That file couldn’t be read. Try again.', problems: [] };
    return;
  }
  const result = loadQuiz(file.name, contents);
  if (result.ok) emit('load', result.quiz);
  else refused.value = result;
}
</script>

<template>
  <section class="flex flex-col gap-3" :aria-labelledby="`${id}-heading`">
    <h3 :id="`${id}-heading`" class="text-lg font-display font-extrabold">Quiz</h3>
    <p class="text-fg-muted wrap-anywhere">
      {{
        quiz
          ? `${quiz.name} is loaded. Pick its questions beside the question you’re writing.`
          : 'Load a file of questions, or write them as you go.'
      }}
    </p>
    <div class="flex flex-wrap gap-2">
      <BaseButton
        as="label"
        variant="secondary"
        class="relative cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus"
      >
        <FileUp class="size-5" aria-hidden="true" />{{ quiz ? 'Load another' : 'Load a quiz' }}
        <input type="file" accept=".json,application/json" class="sr-only" @change="onFile" />
      </BaseButton>
      <BaseButton v-if="quiz" variant="ghost" @click="emit('remove')">Remove quiz</BaseButton>
    </div>

    <p v-if="refused" role="alert" class="font-bold text-danger">{{ refused.reason }}</p>
    <details v-if="problems.length > 0" class="rounded-2xl bg-surface-sunken p-4" open>
      <summary class="cursor-pointer font-bold">
        {{ problems.length }}
        {{ problems.length === 1 ? 'question was' : 'questions were' }} skipped
      </summary>
      <ul class="mt-2 flex max-h-48 flex-col gap-1 overflow-y-auto" tabindex="0">
        <li v-for="problem in problems" :key="problem.number">
          <span class="font-bold">Question {{ problem.number }} in the file:</span>
          {{ problem.reason }}
        </li>
      </ul>
    </details>
  </section>
</template>
