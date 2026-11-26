<!-- OWNER: Task G (Phase 0 placeholder shell) -->
<script setup lang="ts"></script>

<template>
  <v-app>
    <v-app-bar density="compact" color="primary">
      <v-app-bar-title>Scorable</v-app-bar-title>
    </v-app-bar>
    <v-main>
      <div class="layout">
        <section class="board-region">Board goes here</section>
        <aside class="side-region">Scoreboard goes here</aside>
      </div>
    </v-main>
  </v-app>
</template>

<style scoped>
.layout { display: flex; gap: 16px; padding: 16px; }
.board-region { flex: 1 1 auto; min-width: 0; }
.side-region { flex: 0 0 260px; }
</style>
