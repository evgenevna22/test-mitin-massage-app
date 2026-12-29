<template>
  <main class="booking-step">
    <BookingStepHeader
      :step="3"
      title="Проверь запись"
      subtitle="Остался последний шаг"
      back-route-name="ClientBookingSchedule"
    />

    <section class="booking-summary review-summary">
      <p class="booking-summary__title">
        {{ bookingForm.massageType }} · {{ sessionDuration }} мин
      </p>
      <p class="booking-summary__when">
        {{ formatBookingDate(bookingForm.date) }} · {{ bookingForm.time }}
      </p>
      <p class="booking-summary__master">Мастер {{ MASTER_NAME }}</p>
    </section>

    <div class="booking-step__section">
      <label class="booking-step__label" for="booking-telegram">
        Telegram user name*
      </label>
      <InputText
        id="booking-telegram"
        class="review-input"
        :model-value="bookingForm.userName"
        disabled
      />
    </div>

    <div class="booking-step__section">
      <label class="booking-step__label" for="booking-comment">
        Комментарий
      </label>
      <Textarea
        id="booking-comment"
        v-model="comment"
        class="review-input review-input--comment"
        auto-resize
        rows="4"
        maxlength="500"
        placeholder="Напиши, если есть пожелания или важная информация"
      />
    </div>

    <p v-if="bookingForm.is90MinuteMassage" class="review-extension">
      Продлено до 90 минут
    </p>

    <div class="booking-step__actions">
      <Button
        class="booking-step__primary"
        label="Записаться"
        :loading="isSubmitting"
        :disabled="!isReady"
        @click="handleConfirm"
      />
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useTelegramMiniApp } from '@/shared/api';
import BookingStepHeader from './BookingStepHeader.vue';
import {
  formatBookingDate,
  getSessionDuration,
} from '../../model/booking-options';
import { useBookingFormStorage } from '../../model/use-booking-form-storage';
import { useBookingSubmission } from '../../model/use-booking-submission';
import type { BookingSuccessState } from './booking-success-state';

// The API lists masters as "Master 1", "Master 2"; the design names the studio's master.
const MASTER_NAME = 'Митя';

const router = useRouter();
const { getBookingForm, updateBookingForm } = useBookingFormStorage();
const { handleSubmitBooking, isSubmitting } = useBookingSubmission();
const { user } = useTelegramMiniApp();

const getTelegramName = () => {
  if (user?.username) {
    return `@${user.username}`;
  }

  return [user?.first_name, user?.last_name].filter(Boolean).join(' ');
};

const bookingForm = ref(
  updateBookingForm({
    userName: getBookingForm().userName || getTelegramName(),
  })
);
const comment = ref(bookingForm.value.comment ?? '');

const sessionDuration = computed(() =>
  getSessionDuration(
    bookingForm.value.massageType,
    bookingForm.value.is90MinuteMassage
  )
);

const isReady = computed(
  () =>
    Boolean(bookingForm.value.slotId) &&
    Boolean(bookingForm.value.massageType) &&
    Boolean(bookingForm.value.userName)
);

watch(comment, (value) => {
  bookingForm.value = updateBookingForm({ comment: value });
});

const handleConfirm = async () => {
  const bookedForm = bookingForm.value;
  const isBooked = await handleSubmitBooking();

  if (!isBooked) {
    return;
  }

  const successState: BookingSuccessState = {
    massageType: bookedForm.massageType,
    date: bookedForm.date,
    time: bookedForm.time,
    durationInMinutes: sessionDuration.value,
  };

  await router.replace({
    name: 'ClientBookingSuccess',
    state: { booking: successState },
  });
};

onMounted(async () => {
  if (!bookingForm.value.massageType) {
    await router.replace({ name: 'ClientBookingMassageType' });
    return;
  }

  if (!bookingForm.value.slotId) {
    await router.replace({ name: 'ClientBookingSchedule' });
  }
});
</script>

<style lang="scss" scoped>
.review-summary {
  margin-bottom: 22px;
}

.review-input {
  width: 100%;
  border: 0;
  border-radius: 10px;
  background: rgb(255 255 255 / 7%);
  color: #fff;
  font-family: inherit;
  font-size: 13px;
}

.review-input:disabled {
  opacity: 1;
  color: rgb(255 255 255 / 80%);
}

.review-input--comment {
  min-height: 92px;
  padding: 12px;
  resize: vertical;
}

.review-input--comment::placeholder {
  color: rgb(255 255 255 / 40%);
}

.review-extension {
  font-size: 11px;
}
</style>
