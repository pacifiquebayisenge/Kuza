<template>
  <!-- Rustige layout voor inloggen en wachtwoorden: geen menu, geen knoppen bovenaan. -->
  <div class="auth-shell">
    <main id="inhoud" class="auth-main">
      <slot />
    </main>
    <ConfirmDialog />
  </div>
</template>

<style scoped lang="scss">
.auth-shell {
  min-height: 100dvh;
  background:
    radial-gradient(60rem 30rem at 10% -10%, color-mix(in srgb, var(--lavender) 55%, transparent), transparent 70%),
    radial-gradient(50rem 30rem at 100% 110%, color-mix(in srgb, var(--mint) 50%, transparent), transparent 70%);
}

.auth-main {
  display: grid;
  align-content: center;
  min-height: 100dvh;
  padding: calc(1.5rem + env(safe-area-inset-top)) 1rem calc(1.5rem + env(safe-area-inset-bottom));
}
</style>
