<template>
  <main class="booking-step">
    <BookingStepHeader
      :step="1"
      title="Выбери массаж"
      subtitle="Подбери формат, который подходит тебе."
    />

    <div class="massage-list" role="radiogroup" aria-label="Вид массажа">
      <label
        v-for="option in MASSAGE_OPTIONS"
        :key="option.value"
        class="massage-card"
        :class="{ 'massage-card--selected': massageType === option.value }"
      >
        <span class="massage-card__icon" aria-hidden="true">
          <i class="pi pi-sparkles" />
        </span>
        <span class="massage-card__text">
          <span class="massage-card__name">{{ option.value }}</span>
          <span class="massage-card__duration">{{ option.durationLabel }}</span>
        </span>
        <span class="massage-card__price">{{ option.priceLabel }}</span>
        <input
          v-model="massageType"
          class="massage-card__radio"
          type="radio"
          name="massage-type"
          :value="option.value"
        />
      </label>
    </div>

    <div class="booking-step__actions">
      <Button
        class="booking-step__primary"
        label="Дальше"
        :disabled="!massageType"
        @click="handleContinue"
      />
    </div>
  </main>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import BookingStepHeader from './BookingStepHeader.vue';
import { MASSAGE_OPTIONS, getMassageOption } from '../../model/booking-options';
import { useBookingFormStorage } from '../../model/use-booking-form-storage';

const router = useRouter();
const { getBookingForm, updateBookingForm } = useBookingFormStorage();

const storedMassageType = getBookingForm().massageType;
const massageType = ref(
  getMassageOption(storedMassageType) ? storedMassageType : ''
);

const handleContinue = async () => {
  if (!massageType.value) {
    return;
  }

  updateBookingForm({ massageType: massageType.value });
  await router.push({ name: 'ClientBookingSchedule' });
};
</script>

<style lang="scss" scoped>
.massage-list {
  display: grid;
  gap: 8px;
}

.massage-card {
  display: grid;
  grid-template-columns: 32px 1fr auto auto;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: rgb(255 255 255 / 7%);
  cursor: pointer;
}

.massage-card--selected {
  border-color: var(--color-client-orange);
  background: rgb(255 142 0 / 10%);
}

.massage-card__icon {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border-radius: 8px;
  background: rgb(255 255 255 / 10%);
  color: rgb(255 255 255 / 70%);
}

.massage-card__text {
  display: grid;
  min-width: 0;
}

.massage-card__name {
  font-size: 12px;
  font-weight: 700;
}

.massage-card__duration {
  color: rgb(255 255 255 / 55%);
  font-size: 10px;
}

.massage-card__price {
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
}

.massage-card__radio {
  width: 16px;
  height: 16px;
  margin: 0;
  accent-color: var(--color-client-orange);
}
</style>
