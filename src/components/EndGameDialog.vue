<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { BagState, Player } from '../engine/types'
import { letterValue } from '../engine/constants'

const props = defineProps<{
  modelValue: boolean
  players: Player[]
  bag: BagState
  reason: 'manual' | 'wentOut' | 'scoreless'
  suggestedWentOutId: string | null
  validate: (racks: Record<string, string>, wentOutId: string | null) => string | null
}>()
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  confirm: [racks: Record<string, string> | null, wentOutId: string | null]
}>()

const wentOutId = ref<string | null>(null)
const racks = ref<Record<string, string>>({})

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      wentOutId.value = props.suggestedWentOutId
      racks.value = {}
    }
  },
  { immediate: true },
)

const nameOf = (id: string | null) => props.players.find((p) => p.id === id)?.name ?? ''

const reasonText = computed(() => {
  if (props.reason === 'wentOut') return `${nameOf(props.suggestedWentOutId) || 'A player'} has played out their last tile.`
  if (props.reason === 'scoreless') return 'Six scoreless turns in a row.'
  return 'Ending the game early.'
})

const items = computed(() => [
  { title: 'Nobody', value: null as string | null },
  ...props.players.map((p) => ({ title: p.name, value: p.id as string | null })),
])

const others = computed(() => props.players.filter((p) => p.id !== wentOutId.value))

/** Racks passed to validate/confirm: only players still holding tiles. */
const activeRacks = computed(() => {
  const out: Record<string, string> = {}
  for (const p of others.value) out[p.id] = (racks.value[p.id] ?? '').trim()
  return out
})

const error = computed(() => props.validate(activeRacks.value, wentOutId.value))

function setRack(id: string, v: string) {
  racks.value[id] = v.toUpperCase().replace(/[^A-Z?]/g, '')
}
function value(rack: string | undefined) {
  let n = 0
  for (const ch of rack ?? '') n += ch === '?' ? 0 : letterValue(ch)
  return n
}
const close = () => emit('update:modelValue', false)
function confirm() {
  if (error.value) return
  emit('confirm', { ...activeRacks.value }, wentOutId.value)
  close()
}
function skip() {
  emit('confirm', null, null)
  close()
}
</script>

<template>
  <v-dialog :model-value="modelValue" persistent max-width="520" @update:model-value="emit('update:modelValue', $event)">
    <v-card>
      <v-card-title class="pt-4">End game</v-card-title>
      <v-card-subtitle class="text-wrap">{{ reasonText }}</v-card-subtitle>
      <v-card-text class="pt-4">
        <v-select
          v-model="wentOutId"
          :items="items"
          label="Who went out?"
          variant="outlined"
          density="comfortable"
          hint="The player who used all their tiles once the bag was empty"
          persistent-hint
          class="mb-4"
        />
        <p class="text-body-2 mb-3">Enter each player's remaining tiles (use ? for a blank).</p>
        <v-text-field
          v-for="p in others"
          :key="p.id"
          :model-value="racks[p.id] ?? ''"
          :label="`${p.name}'s remaining tiles`"
          variant="outlined"
          density="comfortable"
          autocomplete="off"
          :hint="`Tracked rack: ${bag.racks[p.id] ?? 0} tiles · entered: ${(racks[p.id] ?? '').length} · ${value(racks[p.id])} points`"
          persistent-hint
          class="mb-3"
          @update:model-value="setRack(p.id, $event)"
        />
        <v-alert v-if="error" type="error" variant="tonal" density="compact" class="mt-2" role="alert">{{ error }}</v-alert>
      </v-card-text>
      <v-card-actions class="flex-wrap">
        <v-btn @click="close">Cancel</v-btn>
        <v-spacer />
        <v-btn @click="skip">Finish without rack adjustment</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!!error" @click="confirm">Apply &amp; finish</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
