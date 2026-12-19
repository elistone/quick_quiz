<script setup lang="ts">
import { Check, UserX } from '@lucide/vue';
import type { LeaderboardEntry } from '@quick-quiz/game';
import { computed } from 'vue';
import BaseButton from '../ui/BaseButton.vue';
import ConfirmDialog from '../ui/ConfirmDialog.vue';
import ScoreAdjustDialog from './ScoreAdjustDialog.vue';

const { teams, answeredTeamIds } = defineProps<{
  /** Ranked. */
  teams: LeaderboardEntry[];
  /** Who has answered the Question in play; undefined when there isn't one. */
  answeredTeamIds?: string[] | undefined;
}>();

const emit = defineEmits<{ adjust: [teamId: string, delta: number]; remove: [teamId: string] }>();

const answered = computed(() => new Set(answeredTeamIds));
</script>

<template>
  <section class="flex flex-col gap-3" aria-labelledby="host-teams-heading">
    <h2 id="host-teams-heading" class="text-lg font-semibold">
      Teams <span class="text-fg-muted">({{ teams.length }})</span>
    </h2>
    <p
      v-if="teams.length === 0"
      class="rounded-2xl border border-dashed border-border p-6 text-center text-fg-muted"
    >
      Waiting for teams to join…
    </p>
    <ul v-else class="flex flex-col gap-2">
      <li
        v-for="team in teams"
        :key="team.id"
        class="flex items-center gap-3 rounded-2xl border border-border py-2 pr-2 pl-4"
        :class="team.connected ? 'bg-surface' : 'border-dashed bg-surface-sunken'"
      >
        <span
          class="size-2.5 shrink-0 rounded-full"
          :class="team.connected ? 'bg-success' : 'bg-fg-muted'"
          aria-hidden="true"
        />
        <span class="min-w-0 flex-1">
          <span class="block truncate font-semibold">{{ team.name }}</span>
          <span class="flex flex-wrap gap-x-2 text-sm">
            <span
              v-if="answeredTeamIds && answered.has(team.id)"
              class="flex items-center gap-1 font-semibold text-success"
            >
              <Check class="size-4" aria-hidden="true" />Answered
            </span>
            <span v-else-if="answeredTeamIds" class="text-fg-muted">Thinking…</span>
            <span v-if="!team.connected" class="text-fg-muted">away</span>
          </span>
        </span>
        <span class="w-10 text-right font-mono font-bold tabular-nums">
          {{ team.score }}<span class="sr-only"> points</span>
        </span>
        <ScoreAdjustDialog
          :team-name="team.name"
          :score="team.score"
          @apply="(delta) => emit('adjust', team.id, delta)"
        />
        <ConfirmDialog
          :title="`Remove ${team.name}?`"
          description="Their score is lost. They can join again, starting from 0."
          confirm-label="Remove team"
          @confirm="emit('remove', team.id)"
        >
          <template #trigger>
            <BaseButton
              variant="ghost"
              class="min-h-9 px-2"
              :aria-label="`Remove ${team.name}`"
              title="Remove team"
            >
              <UserX class="size-4" aria-hidden="true" />
            </BaseButton>
          </template>
        </ConfirmDialog>
      </li>
    </ul>
  </section>
</template>
