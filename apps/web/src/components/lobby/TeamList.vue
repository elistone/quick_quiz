<script setup lang="ts">
import type { LobbyTeam } from '@quick-quiz/game';
import TeamBadge from '../ui/TeamBadge.vue';

const { teams, highlightTeamId } = defineProps<{
  teams: LobbyTeam[];
  /** The viewer's own Team, shown as "you". */
  highlightTeamId?: string | undefined;
}>();
</script>

<template>
  <section class="flex flex-col gap-3" aria-labelledby="team-list-heading">
    <h2 id="team-list-heading" class="text-center font-display font-extrabold">
      {{ teams.length === 1 ? '1 team is here' : `${String(teams.length)} teams are here` }}
    </h2>
    <ul class="flex flex-wrap justify-center gap-x-1 gap-y-4" aria-live="polite">
      <li
        v-for="team in teams"
        :key="team.id"
        class="flex w-22 animate-pop flex-col items-center gap-1.5 text-center"
      >
        <TeamBadge
          :name="team.name"
          size="lg"
          :class="
            team.connected ? '' : 'outline-3 outline-offset-2 outline-border-strong outline-dashed'
          "
        />
        <span class="line-clamp-3 w-full text-sm leading-tight font-bold wrap-anywhere">{{
          team.name
        }}</span>
        <span v-if="team.id === highlightTeamId" class="text-sm text-fg-muted">(you)</span>
        <span v-if="!team.connected" class="text-sm text-fg-muted">away</span>
      </li>
    </ul>
  </section>
</template>
