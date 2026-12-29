<template>
  <div
    class="booking-layout"
    :class="{ 'booking-layout--success': isSuccessStep }"
  >
    <header class="booking-layout__header">
      <Button
        class="booking-layout__close"
        icon="pi pi-times"
        aria-label="Закрыть запись"
        rounded
        text
        @click="handleCloseBooking"
      />
    </header>

    <RouterView />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useBookingFormStorage } from '../../model/use-booking-form-storage';

const route = useRoute();
const router = useRouter();
const { clearBookingForm } = useBookingFormStorage();

const isSuccessStep = computed(() => route.name === 'ClientBookingSuccess');

const handleCloseBooking = async () => {
  clearBookingForm();
  await router.replace({ name: 'ClientHome' });
};
</script>

<style lang="scss" scoped>
.booking-layout {
  min-height: 100svh;
  background:
    radial-gradient(
      120% 26% at 70% 0%,
      rgb(255 142 0 / 92%) 0%,
      rgb(255 142 0 / 45%) 38%,
      transparent 72%
    ),
    var(--color-client-background);
  color: #fff;
}

.booking-layout--success {
  background:
    radial-gradient(
      90% 48% at 50% 24%,
      rgb(26 160 70 / 85%) 0%,
      rgb(26 160 70 / 35%) 45%,
      transparent 75%
    ),
    var(--color-client-background);
}

.booking-layout__header {
  display: flex;
  justify-content: flex-end;
  padding: 8px 12px 0;
}

.booking-layout__close {
  color: #fff;
}
</style>

<style lang="scss">
/* Shared by the booking step pages rendered inside this layout. */
.booking-step {
  display: flex;
  min-height: calc(100svh - 48px);
  flex-direction: column;
  padding: 0 16px calc(20px + env(safe-area-inset-bottom, 0px));
  color: #fff;
}

.booking-step__section {
  display: grid;
  gap: 10px;
  margin-bottom: 18px;
}

.booking-step__label {
  color: #fff;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.booking-step__hint {
  margin-top: -6px;
  color: rgb(255 255 255 / 55%);
  font-size: 10px;
  text-transform: uppercase;
}

.booking-step__panel {
  padding: 14px;
  border-radius: 14px;
  background: rgb(255 255 255 / 6%);
}

.booking-step__empty {
  padding: 18px 16px;
  border: 1px dashed rgb(255 255 255 / 18%);
  border-radius: 14px;
  color: rgb(255 255 255 / 55%);
  font-size: 13px;
  line-height: 1.5;
}

.booking-step__actions {
  display: grid;
  gap: 10px;
  margin-top: auto;
  padding-top: 16px;
}

.booking-step__primary,
.booking-step__secondary {
  min-height: 46px;
  justify-content: center;
  border: 0;
  border-radius: 999px;
  color: #fff;
  font-size: 13px;
  font-weight: 800;
  text-transform: uppercase;
}

.booking-step__primary {
  background: var(--color-client-blue);
}

.booking-step__secondary {
  background: rgb(255 255 255 / 8%);
}

.booking-summary {
  display: grid;
  gap: 8px;
  padding: 14px;
  border-radius: 14px;
  background: rgb(255 255 255 / 7%);
  text-align: left;
}

.booking-summary__title {
  font-size: 12px;
  font-weight: 800;
  text-transform: uppercase;
}

.booking-summary__when {
  color: var(--color-client-orange);
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
}

.booking-summary__master {
  color: rgb(255 255 255 / 70%);
  font-size: 10px;
  text-transform: uppercase;
}
</style>
