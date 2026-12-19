<script setup lang="ts">
import { ChevronLeft, ChevronRight, FileUp } from '@lucide/vue';
import { MAX_QUIZ_FILE_BYTES, type QuizProblem } from '@quick-quiz/game';
import { computed, ref, useId } from 'vue';
import { loadQuiz, type LoadedQuiz } from '@/lib/loaded-quiz.ts';
import BaseButton from '../ui/BaseButton.vue';

const { quiz } = defineProps<{ quiz?: LoadedQuiz | undefined }>();

const emit = defineEmits<{
  load: [quiz: LoadedQuiz];
  /** Another Question of the Quiz, or null to write one's own. */
  move: [position: number | null];
  remove: [];
}>();

const id = useId();
const OWN = 'own';
const refused = ref<{ reason: string; problems: QuizProblem[] }>();

const problems = computed(() => refused.value?.problems ?? quiz?.problems ?? []);
const total = computed(() => quiz?.questions.length ?? 0);
const position = computed(() => quiz?.position ?? null);

function onPick(event: Event) {
  const value = (event.target as HTMLSelectElement).value;
  emit('move', value === OWN ? null : Number(value));
}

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
  <section
    class="flex flex-col gap-4 rounded-3xl bg-surface p-5 sm:px-8"
    :aria-labelledby="`${id}-heading`"
  >
    <div class="flex flex-wrap items-center gap-3">
      <div class="min-w-0 flex-1">
        <h2 :id="`${id}-heading`" class="text-lg font-display font-extrabold">Quiz</h2>
        <p class="text-fg-muted wrap-anywhere">
          {{
            quiz
              ? `${quiz.name}: ${String(quiz.asked.length)} of ${String(total)} asked`
              : 'Load a file of questions, or write them as you go.'
          }}
        </p>
      </div>
      <BaseButton v-if="quiz" variant="ghost" @click="emit('remove')">Remove quiz</BaseButton>
      <BaseButton
        as="label"
        variant="secondary"
        class="relative cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus"
      >
        <FileUp class="size-5" aria-hidden="true" />{{ quiz ? 'Load another' : 'Load a quiz' }}
        <input type="file" accept=".json,application/json" class="sr-only" @change="onFile" />
      </BaseButton>
    </div>

    <div v-if="quiz" class="flex items-center gap-2">
      <BaseButton
        variant="secondary"
        aria-label="Previous question in the quiz"
        :disabled="position === null || position === 0"
        @click="emit('move', (position ?? 0) - 1)"
      >
        <ChevronLeft class="size-6" aria-hidden="true" />
      </BaseButton>
      <label class="sr-only" :for="`${id}-pick`">Question from the quiz</label>
      <select
        :id="`${id}-pick`"
        class="min-h-11 min-w-0 flex-1 rounded-xl border-2 border-border-strong bg-surface px-3 font-bold text-fg"
        :value="position === null ? OWN : String(position)"
        @change="onPick"
      >
        <option v-for="(_, index) in quiz.questions" :key="index" :value="String(index)">
          Question {{ index + 1 }} of {{ total }}{{ quiz.asked.includes(index) ? ' (asked)' : '' }}
        </option>
        <option :value="OWN">Write my own</option>
      </select>
      <BaseButton
        variant="secondary"
        aria-label="Next question in the quiz"
        :disabled="position === null || position >= total - 1"
        @click="emit('move', (position ?? 0) + 1)"
      >
        <ChevronRight class="size-6" aria-hidden="true" />
      </BaseButton>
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
