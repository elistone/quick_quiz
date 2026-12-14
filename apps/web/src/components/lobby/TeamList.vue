<script setup lang="ts">
import type { LobbyTeam } from '@quick-quiz/game';

const { teams, highlightTeamId } = defineProps<{
  teams: LobbyTeam[];
  /** The viewer's own Team, shown as "you". */
  highlightTeamId?: string | undefined;
}>();
</script>

<template>
  <section class="flex flex-col gap-3" aria-labelledby="team-list-heading">
    <h2 id="team-list-heading" class="text-lg font-semibold">
      Teams <span class="text-fg-muted">({{ teams.length }})</span>
    </h2>
    <p
      v-if="teams.length === 0"
      class="rounded-2xl border border-dashed border-border p-6 text-center text-fg-muted"
    >
      Waiting for teams to join…
    </p>
    <ul v-else class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" aria-live="polite">
      <li
        v-for="team in teams"
        :key="team.id"
        class="flex items-center gap-3 rounded-2xl border border-border px-4 py-3"
        :class="team.connected ? 'bg-surface' : 'border-dashed bg-surface-sunken'"
      >
        <span
          class="size-2.5 shrink-0 rounded-full"
          :class="team.connected ? 'bg-success' : 'bg-fg-muted'"
          aria-hidden="true"
        />
        <span class="truncate font-semibold">{{ team.name }}</span>
        <span v-if="team.id === highlightTeamId" class="text-sm text-fg-muted">(you)</span>
        <span v-if="!team.connected" class="ml-auto text-sm text-fg-muted">away</span>
      </li>
    </ul>
  </section>
</template>
