<template>
  <main class="booking-step">
    <BookingStepHeader
      :step="2"
      title="Дата и время"
      subtitle="Выбери день и свободное окно"
      back-route-name="ClientBookingMassageType"
    />

    <section class="booking-step__panel calendar" aria-label="Календарь">
      <div class="calendar__header">
        <p class="calendar__title">{{ monthTitle }}</p>
        <div class="calendar__nav">
          <button
            type="button"
            aria-label="Предыдущий месяц"
            :disabled="!canGoToPreviousMonth"
            @click="handleChangeMonth(-1)"
          >
            <i class="pi pi-chevron-left" />
          </button>
          <button
            type="button"
            aria-label="Следующий месяц"
            @click="handleChangeMonth(1)"
          >
            <i class="pi pi-chevron-right" />
          </button>
        </div>
      </div>

      <div class="calendar__grid">
        <span
          v-for="weekday in WEEKDAYS"
          :key="weekday"
          class="calendar__weekday"
        >
          {{ weekday }}
        </span>
        <span
          v-for="index in leadingEmptyDays"
          :key="`empty-${index}`"
          aria-hidden="true"
        />
        <button
          v-for="day in monthDays"
          :key="day.date"
          type="button"
          class="calendar__day"
          :class="{
            'calendar__day--available': day.isAvailable,
            'calendar__day--selected': day.date === selectedDate,
          }"
          :disabled="!day.isAvailable"
          @click="handleSelectDate(day.date)"
        >
          {{ day.day }}
        </button>
      </div>
    </section>

    <SkeletonProgress v-if="isLoading" />

    <p v-else-if="hasLoadingError" class="booking-step__empty">
      Не получилось загрузить свободное время. Попробуй ещё раз чуть позже.
    </p>

    <p v-else-if="!availableDates.size" class="booking-step__empty">
      В этом месяце свободных окон нет. Посмотри следующий месяц.
    </p>

    <section v-else-if="selectedDate" class="booking-step__section slots">
      <p class="booking-step__label">Свободное время</p>
      <p class="booking-step__hint">{{ formatBookingDate(selectedDate) }}</p>
      <div class="slots__times">
        <button
          v-for="slot in slotsForSelectedDate"
          :key="slot.id"
          type="button"
          class="slots__time"
          :class="{ 'slots__time--selected': slot.id === selectedSlotId }"
          @click="handleSelectSlot(slot.id)"
        >
          {{ slot.time }}
        </button>
      </div>
    </section>

    <label
      class="booking-step__panel extension"
      :class="{ 'extension--disabled': !canExtendSession }"
    >
      <input
        v-model="is90MinuteMassage"
        type="checkbox"
        :disabled="!canExtendSession"
      />
      <span>
        Продлить время массажа до 90 минут?
        <small v-if="!canExtendSession">
          Можно только на сеанс в {{ NINETY_MINUTE_SLOT_TIME }}.
        </small>
      </span>
    </label>

    <div class="booking-step__actions">
      <Button
        class="booking-step__primary"
        label="Дальше"
        :disabled="!selectedSlot"
        @click="handleContinue"
      />
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { transformDate } from '@shared/lib';
import { SkeletonProgress } from '@/shared/ui';
import BookingStepHeader from './BookingStepHeader.vue';
import { ClientSlotsApi } from '../../api/client-slots';
import type { ClientSlotDTO } from '../../model';
import {
  NINETY_MINUTE_SLOT_TIME,
  formatBookingDate,
} from '../../model/booking-options';
import { useBookingFormStorage } from '../../model/use-booking-form-storage';
import { useBookingMaster } from './use-booking-master';

const WEEKDAYS = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];

const router = useRouter();
const { getBookingForm, updateBookingForm } = useBookingFormStorage();
const { ensureBookingMaster } = useBookingMaster();
const bookingForm = getBookingForm();

const today = new Date();
const visibleMonth = ref(new Date(today.getFullYear(), today.getMonth(), 1));
const freeSlots = ref<ClientSlotDTO[]>([]);
const isLoading = ref(true);
const hasLoadingError = ref(false);
const masterId = ref('');
const selectedDate = ref('');
const selectedSlotId = ref('');
const is90MinuteMassage = ref(Boolean(bookingForm.is90MinuteMassage));

const monthTitle = computed(() =>
  new Intl.DateTimeFormat('ru', { month: 'long', year: 'numeric' })
    .format(visibleMonth.value)
    .replace(' г.', '')
);

const canGoToPreviousMonth = computed(
  () =>
    visibleMonth.value.getFullYear() > today.getFullYear() ||
    visibleMonth.value.getMonth() > today.getMonth()
);

// Monday-first calendar: Sunday (0) becomes the last column.
const leadingEmptyDays = computed(() => (visibleMonth.value.getDay() + 6) % 7);

const availableDates = computed(
  () => new Set(freeSlots.value.map((slot) => slot.date))
);

const monthDays = computed(() => {
  const year = visibleMonth.value.getFullYear();
  const month = visibleMonth.value.getMonth();
  const daysCount = new Date(year, month + 1, 0).getDate();

  return Array.from({ length: daysCount }, (_, index) => {
    const date = transformDate(new Date(year, month, index + 1));

    return {
      date,
      day: index + 1,
      isAvailable: availableDates.value.has(date),
    };
  });
});

const slotsForSelectedDate = computed(() =>
  freeSlots.value
    .filter((slot) => slot.date === selectedDate.value)
    .sort((left, right) => left.time.localeCompare(right.time))
);

const selectedSlot = computed(
  () => freeSlots.value.find((slot) => slot.id === selectedSlotId.value) ?? null
);

const canExtendSession = computed(
  () => selectedSlot.value?.time === NINETY_MINUTE_SLOT_TIME
);

watch(canExtendSession, (canExtend) => {
  if (!canExtend) {
    is90MinuteMassage.value = false;
  }
});

const isUpcomingSlot = (slot: ClientSlotDTO, now: Date) => {
  const todayKey = transformDate(now);

  if (slot.date !== todayKey) {
    return slot.date > todayKey;
  }

  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;

  return slot.time > currentTime;
};

const loadMonth = async () => {
  if (!masterId.value) {
    return;
  }

  isLoading.value = true;
  hasLoadingError.value = false;

  try {
    const slots = await ClientSlotsApi.getAppointments(
      masterId.value,
      visibleMonth.value.getFullYear(),
      String(visibleMonth.value.getMonth() + 1).padStart(2, '0')
    );
    const now = new Date();

    freeSlots.value = (slots ?? []).filter(
      (slot) => slot.status === 'free' && isUpcomingSlot(slot, now)
    );
  } catch (error) {
    console.error(error);
    freeSlots.value = [];
    hasLoadingError.value = true;
  } finally {
    isLoading.value = false;
  }
};

const selectFirstAvailableDate = () => {
  const [firstDate] = [...availableDates.value].sort();
  selectedDate.value = firstDate ?? '';
};

const handleChangeMonth = async (offset: number) => {
  visibleMonth.value = new Date(
    visibleMonth.value.getFullYear(),
    visibleMonth.value.getMonth() + offset,
    1
  );
  selectedSlotId.value = '';
  await loadMonth();
  selectFirstAvailableDate();
};

const handleSelectDate = (date: string) => {
  selectedDate.value = date;

  if (selectedSlot.value?.date !== date) {
    selectedSlotId.value = '';
  }
};

const handleSelectSlot = (slotId: string) => {
  selectedSlotId.value = slotId;
};

const handleContinue = async () => {
  const slot = selectedSlot.value;

  if (!slot) {
    return;
  }

  updateBookingForm({
    slotId: slot.id,
    date: slot.date,
    time: slot.time,
    is90MinuteMassage: canExtendSession.value && is90MinuteMassage.value,
  });

  await router.push({ name: 'ClientBookingReview' });
};

onMounted(async () => {
  if (!bookingForm.massageType) {
    await router.replace({ name: 'ClientBookingMassageType' });
    return;
  }

  // A slot chosen on the home screen opens the calendar on its month.
  if (bookingForm.date) {
    const [year, month] = bookingForm.date.split('-').map(Number);
    visibleMonth.value = new Date(year, month - 1, 1);
  }

  try {
    masterId.value = await ensureBookingMaster(bookingForm.slotId);
  } catch (error) {
    console.error(error);
    hasLoadingError.value = true;
    isLoading.value = false;
    return;
  }

  await loadMonth();

  const preselectedSlot = freeSlots.value.find(
    (slot) => slot.id === bookingForm.slotId
  );

  if (preselectedSlot) {
    selectedDate.value = preselectedSlot.date;
    selectedSlotId.value = preselectedSlot.id;
    return;
  }

  selectFirstAvailableDate();
});
</script>

<style lang="scss" scoped>
.calendar {
  margin-bottom: 18px;
}

.calendar__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.calendar__title {
  font-size: 12px;
  font-weight: 800;
  text-transform: uppercase;
}

.calendar__nav {
  display: flex;
  gap: 4px;
}

.calendar__nav button {
  display: grid;
  width: 28px;
  height: 28px;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--color-client-orange);
}

.calendar__nav button:disabled {
  opacity: 0.3;
}

.calendar__nav .pi {
  font-size: 11px;
}

.calendar__grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 4px;
  text-align: center;
}

.calendar__weekday {
  color: rgb(255 255 255 / 50%);
  font-size: 9px;
  text-transform: uppercase;
}

.calendar__day {
  width: 30px;
  height: 30px;
  justify-self: center;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: rgb(255 255 255 / 28%);
  font-size: 11px;
}

.calendar__day--available {
  color: #fff;
}

.calendar__day--selected {
  background: var(--color-client-orange);
  color: #fff;
  font-weight: 700;
}

.slots__times {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.slots__time {
  min-height: 34px;
  border: 0;
  border-radius: 999px;
  background: rgb(255 255 255 / 8%);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
}

.slots__time--selected {
  background: var(--color-client-orange);
}

.extension {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  min-height: 52px;
  font-size: 11px;
  cursor: pointer;
}

.extension input {
  width: 16px;
  height: 16px;
  margin: 2px 0 0;
  accent-color: var(--color-client-orange);
}

.extension small {
  display: block;
  margin-top: 2px;
  color: rgb(255 255 255 / 45%);
  font-size: 10px;
}

.extension--disabled {
  cursor: default;
  opacity: 0.6;
}
</style>
