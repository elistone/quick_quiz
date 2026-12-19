<script setup lang="ts">
import { Check, UserX } from '@lucide/vue';
import type { LeaderboardEntry } from '@quick-quiz/game';
import { computed } from 'vue';
import BaseButton from '../ui/BaseButton.vue';
import ConfirmDialog from '../ui/ConfirmDialog.vue';
import TeamBadge from '../ui/TeamBadge.vue';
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
    <h2 id="host-teams-heading" class="text-lg font-display font-extrabold">
      Teams <span class="text-fg-muted">({{ teams.length }})</span>
    </h2>
    <p
      v-if="teams.length === 0"
      class="rounded-2xl border border-dashed border-border p-6 text-center text-fg-muted"
    >
      Waiting for teams to join…
    </p>
    <TransitionGroup v-else tag="ul" name="rank" class="flex flex-col gap-2">
      <li
        v-for="team in teams"
        :key="team.id"
        class="flex flex-wrap items-center gap-x-3 rounded-2xl border-2 p-2"
        :class="
          team.connected ? 'border-transparent bg-surface' : 'border-dashed border-border-strong'
        "
      >
        <TeamBadge :name="team.name" />
        <span class="min-w-0 flex-1">
          <span class="block font-bold wrap-anywhere">{{ team.name }}</span>
          <span class="flex flex-wrap gap-x-2 text-sm">
            <span
              v-if="answeredTeamIds && answered.has(team.id)"
              class="flex animate-pop items-center gap-1 font-semibold text-success"
            >
              <Check class="size-4" aria-hidden="true" />Answered
            </span>
            <span v-else-if="answeredTeamIds" class="text-fg-muted">Thinking…</span>
            <span v-if="!team.connected" class="text-fg-muted">away</span>
          </span>
        </span>
        <span class="text-right text-xl font-display font-black tabular-nums">
          {{ team.score }}<span class="sr-only"> points</span>
        </span>
        <span class="ml-auto flex">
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
                size="sm"
                :aria-label="`Remove ${team.name}`"
                title="Remove team"
              >
                <UserX class="size-4" aria-hidden="true" />
              </BaseButton>
            </template>
          </ConfirmDialog>
        </span>
      </li>
    </TransitionGroup>
  </section>
</template>
