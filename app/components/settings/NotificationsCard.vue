<template>
  <section class="surface notify-card">
    <h2><span class="icon sky"><Bell :size="18" aria-hidden="true" /></span> {{ t('Meldingen') }}</h2>
    <p class="muted small">{{ t('Een seintje als je maand bijna om is, en eentje als je maandverhaal klaarstaat.') }}</p>

    <p v-if="support === 'installeren'" class="note">
      {{ t('Op iPhone en iPad krijg je meldingen alleen vanuit Kuza op je beginscherm. Zet Kuza daar eerst (Deel → Zet op beginscherm) en open de app van daaruit.') }}
    </p>
    <p v-else-if="support === 'niet'" class="note">{{ t('Deze browser kan geen meldingen tonen.') }}</p>

    <template v-else>
      <p v-if="permission === 'denied'" class="note">
        {{ t('Meldingen staan uit voor Kuza. Zet ze aan in de instellingen van je toestel of browser.') }}
      </p>
      <button v-else-if="permission === 'default'" type="button" class="btn tactile btn-sm sky allow" @click="allow">
        <Bell :size="15" aria-hidden="true" /> {{ t('Meldingen toestaan') }}
      </button>
      <p v-else class="ok small"><Check :size="15" aria-hidden="true" /> {{ t('Meldingen staan aan op dit toestel.') }}</p>

      <!-- Tijdelijk: om te zien hoe de meldingen eruitzien. -->
      <div class="test">
        <p class="field-label">{{ t('Testen (tijdelijk)') }}</p>
        <div class="test-buttons">
          <button type="button" class="btn tactile btn-sm subtle" @click="test('maand-bijna-om')">
            {{ t('Maand bijna om') }}
          </button>
          <button type="button" class="btn tactile btn-sm subtle" @click="showPrompt">
            {{ t('Vraag om meldingen tonen') }}
          </button>
        </div>
        <p v-if="error" class="note">{{ error }}</p>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Bell, Check } from '@lucide/vue'
import { useBudgetStore } from '~/stores/budget'
import { t } from '~/utils/i18n'
import {
  askNotificationPermission, enableNotifications, notificationFor, notificationSupport, resetNotifyChoice, showNotification,
  type NotificationKind, type NotificationSupport,
} from '~/utils/notifications'

const store = useBudgetStore()
const support = ref<NotificationSupport>('ok')
const permission = ref<NotificationPermission>('default')
const error = ref('')

onMounted(() => {
  support.value = notificationSupport()
  if ('Notification' in window) permission.value = Notification.permission
})

function storage(): Storage | undefined {
  try {
    return window.localStorage
  }
  catch {
    return undefined
  }
}

/** Ook als je eerder "nee" zei, zet je het hier alsnog aan; dan komt meteen het welkom. */
async function allow() {
  permission.value = await enableNotifications(storage())
}

/** Tijdelijk: vergeet de keuze en toon de vraag meteen, zoals na het installeren. */
const forcePrompt = useNotifyPrompt()

function showPrompt() {
  resetNotifyChoice(storage())
  forcePrompt.value = true
}

async function test(kind: NotificationKind) {
  error.value = ''
  if (permission.value !== 'granted') permission.value = await askNotificationPermission()
  if (permission.value !== 'granted') return

  try {
    await showNotification(notificationFor(kind, store.today.slice(0, 7)))
  }
  catch {
    error.value = t('Die melding lukte niet. Probeer de app eens opnieuw te openen.')
  }
}
</script>

<style scoped lang="scss">
@use "~/assets/scss/form";

.notify-card { display: grid; gap: .9rem; align-content: start; }

h2 { display: flex; align-items: center; gap: .6rem; font-size: 1.1rem; }

.icon { @include icon-tile(2rem); }

.small { font-size: .82rem; line-height: 1.4; }

.note {
  padding: .6rem .75rem;
  font-size: .82rem;
  line-height: 1.4;
  border-radius: .7rem;
  background: var(--surface-soft);
}

.ok { display: flex; align-items: center; gap: .4rem; font-weight: 700; color: var(--ink-soft); }

.allow { justify-self: start; }

.test { display: grid; gap: .5rem; padding-top: .8rem; border-top: 1px dashed var(--line); }

.test-buttons { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; }

.test-buttons .btn { white-space: nowrap; }
</style>
