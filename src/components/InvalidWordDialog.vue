<script setup lang="ts">
defineProps<{ modelValue: boolean; invalidWords: string[]; dictionaryUnavailable: boolean }>()
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  override: []
  fix: []
}>()

function fix() {
  emit('fix')
  emit('update:modelValue', false)
}
function override() {
  emit('override')
  emit('update:modelValue', false)
}
</script>

<template>
  <v-dialog :model-value="modelValue" persistent max-width="440" @update:model-value="emit('update:modelValue', $event)">
    <v-card>
      <v-card-title class="d-flex align-center ga-2 pt-4">
        <v-icon color="warning" icon="mdi-alert-circle-outline" />
        {{ dictionaryUnavailable ? 'Word list unavailable' : 'Word not found' }}
      </v-card-title>
      <v-card-text>
        <p v-if="dictionaryUnavailable">
          The word list couldn't be loaded, so these words can't be checked. You can still score the
          play if you're sure the words are valid.
        </p>
        <template v-else>
          <p class="mb-2">Not in the word list:</p>
          <div class="d-flex flex-wrap ga-2">
            <v-chip v-for="w in invalidWords" :key="w" color="error" label class="font-weight-bold">{{ w }}</v-chip>
          </div>
        </template>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn @click="fix">Fix word</v-btn>
        <v-btn color="warning" variant="flat" @click="override">Override &amp; score</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
