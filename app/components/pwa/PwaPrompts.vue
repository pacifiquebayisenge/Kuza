<template>
  <ChangelogModal v-model:open="newsOpen" />
  <div v-if="visible" class="pwa-prompts" role="status" aria-live="polite">
    <!-- Nieuwe versie beschikbaar -->
    <div v-if="versionActive" class="prompt-card sky">
      <span class="prompt-icon"><RefreshCw :size="20" aria-hidden="true" /></span>
      <div class="prompt-text">
        <p class="prompt-title">{{ t('Nieuwe versie van Kuza') }}</p>
        <p class="prompt-body">{{ t('Vernieuw om de laatste verbeteringen te krijgen. Je gegevens blijven bewaard.') }}</p>
      </div>
      <div class="prompt-actions">
        <button type="button" class="btn tactile btn-sm subtle" @click="pwa.cancelPrompt()">{{ t('Later') }}</button>
        <button type="button" class="btn tactile btn-sm mint" @click="pwa.updateServiceWorker(true)">{{ t('Vernieuwen') }}</button>
      </div>
    </div>

    <!-- Klaar voor offline gebruik -->
    <div v-else-if="offlineActive" class="prompt-card mint">
      <span class="prompt-icon"><WifiOff :size="20" aria-hidden="true" /></span>
      <div class="prompt-text">
        <p class="prompt-title">{{ t('Kuza werkt nu ook offline') }}</p>
        <p class="prompt-body">{{ t('Je kunt de app openen zonder internetverbinding.') }}</p>
      </div>
      <div class="prompt-actions">
        <button type="button" class="btn tactile btn-sm subtle" @click="pwa.cancelPrompt()">{{ t('Oké') }}</button>
      </div>
    </div>

    <!-- Meldingen aanzetten, enkel in de geïnstalleerde app -->
    <div v-else-if="notifyActive" class="prompt-card sky">
      <span class="prompt-icon"><Bell :size="20" aria-hidden="true" /></span>
      <div class="prompt-text">
        <p class="prompt-title">{{ t('Mag Kuza je af en toe een seintje geven?') }}</p>
        <p class="prompt-body">{{ t('Bijvoorbeeld als je maand bijna om is of je maandverhaal klaarstaat. Je kunt dit altijd aanpassen bij Instellingen.') }}</p>
      </div>
      <div class="prompt-actions">
        <button type="button" class="btn tactile btn-sm subtle" @click="notifyNo">{{ t('Nee') }}</button>
        <button type="button" class="btn tactile btn-sm subtle" @click="notifyLater">{{ t('Later') }}</button>
        <button type="button" class="btn tactile btn-sm mint" :disabled="asking" @click="notifyYes">
          <Bell :size="15" aria-hidden="true" /> {{ t('Ja, graag') }}
        </button>
      </div>
    </div>

    <!-- Wat is er nieuw: even opduiken na een update -->
    <div v-else-if="newsActive" class="prompt-card butter">
      <span class="prompt-icon"><Sparkles :size="20" aria-hidden="true" /></span>
      <div class="prompt-text">
        <p class="prompt-title">{{ t('Kuza is bijgewerkt ✨') }}</p>
        <p class="prompt-body">{{ t(latest.title) }}</p>
      </div>
      <div class="prompt-actions">
        <button type="button" class="btn tactile btn-sm subtle" @click="closeNews">{{ t('Later') }}</button>
        <button type="button" class="btn tactile btn-sm mint" @click="openNews">{{ t('Bekijken') }}</button>
      </div>
    </div>

    <!-- Installatievoorstel -->
    <div v-else-if="installActive" class="prompt-card lavender">
      <span class="prompt-icon"><img src="/kuza-mark-64.png" alt="" width="32" height="32"></span>
      <div class="prompt-text">
        <p class="prompt-title">{{ t('Installeer Kuza') }}</p>
        <p class="prompt-body">{{ t('Open je budget met één tik vanaf je beginscherm, ook zonder internet.') }}</p>
      </div>
      <div class="prompt-actions">
        <button type="button" class="btn tactile btn-sm subtle" @click="postpone">{{ t('Later') }}</button>
        <button type="button" class="btn tactile btn-sm mint" @click="pwa?.install()">
          <Download :size="15" aria-hidden="true" /> {{ t('Installeren') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { t } from '~/utils/i18n'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Bell, Download, RefreshCw, Sparkles, WifiOff } from '@lucide/vue'
import { changelog, markSeen, newsDue } from '~/utils/changelog'
import { installPostponed, isStandalone, rememberInstallLater } from '~/utils/install'
import {
  enableNotifications, notificationSupport, notifyPromptDue, rememberNotifyChoice, rememberNotifyLater,
} from '~/utils/notifications'

const { $pwa: pwa } = useNuxtApp()

const route = useRoute()

/** "Later" verbergt de vraag 12 uur, ook als je Kuza intussen sluit. */
const later = ref(import.meta.client ? installPostponed(safeStorage()) : false)

function safeStorage(): Storage | undefined {
  try {
    return window.localStorage
  }
  catch {
    return undefined
  }
}

function postpone() {
  rememberInstallLater(safeStorage())
  later.value = true
}

// Op Instellingen staat al een kaart om te installeren, en de vraag zou er knoppen bedekken.
const showInstall = computed(() => Boolean(pwa?.showInstallPrompt && !pwa.isPWAInstalled && !later.value && route.path !== '/instellingen'))

/** Vraag om meldingen: in de geïnstalleerde app, tot je ja of nee zegt; "Later" = 4 uur. */
const notifyDue = ref(false)
const asking = ref(false)
let notifyTimer: ReturnType<typeof setInterval> | undefined

function checkNotify() {
  const standalone = isStandalone(window.matchMedia.bind(window), (navigator as Navigator & { standalone?: boolean }).standalone)
  const permission = 'Notification' in window ? Notification.permission : 'denied'

  notifyDue.value = standalone && notificationSupport() === 'ok' && notifyPromptDue(safeStorage(), permission)
}

function closeNotify() {
  checkNotify()
}

function notifyNo() {
  rememberNotifyChoice(safeStorage(), 'nee')
  closeNotify()
}

function notifyLater() {
  rememberNotifyLater(safeStorage())
  closeNotify()
}

async function notifyYes() {
  asking.value = true

  try {
    await enableNotifications(safeStorage())
  }
  finally {
    asking.value = false
    closeNotify()
  }
}

onMounted(() => {
  news.value = newsDue(version)

  // Na 4 uur "Later" komt de vraag terug, ook als de app al die tijd openstaat.
  checkNotify()
  notifyTimer = setInterval(checkNotify, 60 * 1000)
})

onBeforeUnmount(() => clearInterval(notifyTimer))

/** "Wat is er nieuw?" na een update: één keer, tot je het bekijkt of op Later tikt. */
const version = useRuntimeConfig().public.appVersion
const latest = changelog[0]!
const news = ref(false)
const newsOpen = ref(false)

function closeNews() {
  markSeen(version)
  news.value = false
}

function openNews() {
  closeNews()
  newsOpen.value = true
}

// Alles gaat door de wachtrij: er staat er altijd maar één tegelijk, in vaste volgorde.
const versionActive = usePop('versie', computed(() => Boolean(pwa?.needRefresh))).isActive
const offlineActive = usePop('offline', computed(() => Boolean(pwa?.offlineReady && !pwa?.needRefresh))).isActive
const newsActive = usePop('nieuw', news).isActive
const notifyActive = usePop('meldingen', notifyDue).isActive
const installActive = usePop('installeren', showInstall).isActive

const visible = computed(() => versionActive.value || offlineActive.value || newsActive.value || notifyActive.value || installActive.value)
</script>

<style scoped lang="scss">
.pwa-prompts {
  position: fixed;
  right: 1rem;
  // Boven de knop om een uitgave te noteren.
  bottom: calc(6rem + env(safe-area-inset-bottom));
  z-index: 55;
  width: min(26rem, calc(100vw - 2rem));

  @include narrow { right: .75rem; bottom: calc(5.75rem + env(safe-area-inset-bottom)); left: .75rem; width: auto; }
}

.prompt-card {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: .6rem .8rem;
  padding: .9rem;
  border: 1px solid var(--edge);
  border-radius: 1.1rem;
  background: var(--surface);
  box-shadow: 0 5px 0 var(--edge), 0 18px 40px var(--shadow);
  animation: rise .3s ease;
}

.prompt-icon {
  @include icon-tile(2.6rem);
  overflow: hidden;

  img { width: 100%; height: 100%; }
}

.prompt-title { font-weight: 800; }

.prompt-body { color: var(--ink-soft); font-size: .84rem; }

.prompt-actions {
  display: flex;
  grid-column: 1 / -1;
  justify-content: flex-end;
  gap: .5rem;
}

@keyframes rise {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: none; }
}
</style>
