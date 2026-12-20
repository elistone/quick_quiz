<script setup lang="ts">
import { EyeOff, Music, Settings, Volume2, VolumeX } from '@lucide/vue';
import { MAX_POINTS, MAX_TIMER_SECONDS, MIN_TIMER_SECONDS } from '@quick-quiz/game';
import { computed } from 'vue';
import { hideAnswers } from '@/lib/hide-answers.ts';
import type { LoadedQuiz } from '@/lib/loaded-quiz.ts';
import { settingsErrors, type DraftSettings } from '@/lib/question-draft.ts';
import { musicOn, muted, soundOn } from '@/lib/sounds.ts';
import BaseButton from '../ui/BaseButton.vue';
import ConfirmDialog from '../ui/ConfirmDialog.vue';
import NumberStepper from '../ui/NumberStepper.vue';
import SidePanel from '../ui/SidePanel.vue';
import SwitchRow from '../ui/SwitchRow.vue';
import QuizFile from './QuizFile.vue';

const open = defineModel<boolean>('open', { default: false });
/** For the next Question; undefined when no Game is running, which leaves only this screen's own. */
const settings = defineModel<DraftSettings | undefined>('settings');
const { quiz } = defineProps<{ quiz?: LoadedQuiz | undefined }>();
const emit = defineEmits<{ load: [quiz: LoadedQuiz]; remove: []; end: [] }>();

const errors = computed(() => (settings.value ? settingsErrors(settings.value) : {}));

function change(next: Partial<DraftSettings>) {
  if (settings.value) settings.value = { ...settings.value, ...next };
}
</script>

<template>
  <SidePanel v-model:open="open" title="Settings">
    <template #trigger>
      <BaseButton variant="secondary" aria-label="Settings">
        <Settings class="size-5" aria-hidden="true" /><span class="hidden sm:inline">Settings</span>
      </BaseButton>
    </template>

    <div class="flex flex-col gap-5 p-5 [&>*+*]:border-t-2 [&>*+*]:border-border [&>*+*]:pt-5">
      <section
        v-if="settings"
        class="flex flex-col gap-3"
        aria-labelledby="settings-question-heading"
      >
        <div>
          <h3 id="settings-question-heading" class="text-lg font-display font-extrabold">
            Next question
          </h3>
          <p class="text-sm text-fg-muted">
            Used for every question you send from now on, until you change them.
          </p>
        </div>
        <NumberStepper
          :model-value="settings.points"
          label="Points"
          :min="0"
          :max="MAX_POINTS"
          :error="errors.points"
          @update:model-value="(points) => change({ points })"
        />
        <NumberStepper
          :model-value="settings.fastestBonus"
          label="Fastest Bonus"
          hint="0 turns it off."
          :min="0"
          :max="MAX_POINTS"
          :error="errors.fastestBonus"
          @update:model-value="(fastestBonus) => change({ fastestBonus })"
        />
        <NumberStepper
          :model-value="settings.timerSeconds"
          label="Timer (seconds)"
          :hint="`${String(MIN_TIMER_SECONDS)} to ${String(MAX_TIMER_SECONDS)}.`"
          :min="MIN_TIMER_SECONDS"
          :max="MAX_TIMER_SECONDS"
          :step="5"
          :error="errors.timerSeconds"
          @update:model-value="(timerSeconds) => change({ timerSeconds })"
        />
        <SwitchRow
          :model-value="settings.evilMode"
          label="😈 Evil Mode"
          hint="Wrong answers lose the Points."
          @update:model-value="(evilMode) => change({ evilMode })"
        />
      </section>

      <QuizFile
        v-if="settings"
        :quiz="quiz"
        @load="(loaded) => emit('load', loaded)"
        @remove="emit('remove')"
      />

      <section class="flex flex-col gap-1" aria-labelledby="settings-screen-heading">
        <h3 id="settings-screen-heading" class="text-lg font-display font-extrabold">
          This screen
        </h3>
        <SwitchRow
          v-model="hideAnswers"
          label="Hide answers"
          hint="Until the reveal, for when the room can see this screen."
          :icon="EyeOff"
        />
        <SwitchRow v-model="soundOn" label="Sound" :icon="muted ? VolumeX : Volume2" />
        <SwitchRow
          v-model="musicOn"
          label="Thinking music"
          hint="While a question is open."
          :icon="Music"
          :disabled="muted"
        />
      </section>

      <section v-if="settings" class="flex flex-col gap-3" aria-labelledby="settings-game-heading">
        <h3 id="settings-game-heading" class="text-lg font-display font-extrabold">Game</h3>
        <ConfirmDialog
          title="End this game?"
          description="Everyone sees the final leaderboard, and nobody can rejoin the game."
          confirm-label="End game"
          @confirm="emit('end')"
        >
          <template #trigger>
            <BaseButton variant="danger" block>End game</BaseButton>
          </template>
        </ConfirmDialog>
      </section>
    </div>
  </SidePanel>
</template>
