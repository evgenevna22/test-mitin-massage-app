<template>
  <header class="booking-step-header">
    <div class="booking-step-header__top">
      <Button
        v-if="backRouteName"
        class="booking-step-header__back"
        icon="pi pi-arrow-left"
        aria-label="Назад"
        text
        @click="handleBack"
      />
      <p class="booking-step-header__eyebrow">
        ЗАПИСЬ · {{ formatStep(step) }} / {{ formatStep(BOOKING_STEPS_COUNT) }}
      </p>
    </div>
    <h1>{{ title }}</h1>
    <p class="booking-step-header__subtitle">{{ subtitle }}</p>
  </header>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';

// Three form steps plus the success screen, as in the design.
const BOOKING_STEPS_COUNT = 4;

const props = defineProps<{
  step: number;
  title: string;
  subtitle: string;
  backRouteName?: string;
}>();

const router = useRouter();

const formatStep = (value: number) => String(value).padStart(2, '0');

const handleBack = async () => {
  if (props.backRouteName) {
    await router.push({ name: props.backRouteName });
  }
};
</script>

<style lang="scss" scoped>
.booking-step-header {
  margin-bottom: 20px;
  padding-bottom: 14px;
  border-bottom: 1px solid rgb(255 255 255 / 14%);
}

.booking-step-header__top {
  display: flex;
  min-height: 24px;
  align-items: center;
  gap: 4px;
}

.booking-step-header__back {
  width: 28px;
  height: 28px;
  margin-left: -8px;
  color: #fff;
}

.booking-step-header__eyebrow {
  color: var(--color-client-orange);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.booking-step-header h1 {
  margin-top: 4px;
  color: #fff;
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.15;
  text-transform: uppercase;
}

.booking-step-header__subtitle {
  margin-top: 4px;
  color: rgb(255 255 255 / 62%);
  font-size: 12px;
}
</style>
