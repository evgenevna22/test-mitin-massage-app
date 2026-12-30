<template>
  <main class="booking-step success">
    <div class="success__hero">
      <span class="success__check" aria-hidden="true">
        <i class="pi pi-check" />
      </span>
      <h1>Ты записан</h1>
      <p>
        Ждём тебя на массаже.<br />
        Детали уже отправлены в Telegram.
      </p>
    </div>

    <section v-if="booking" class="booking-summary">
      <p class="booking-summary__title">
        {{ booking.massageType }} · {{ booking.durationInMinutes }} мин
      </p>
      <p class="booking-summary__when">
        {{ formatBookingDay(booking.date) }} · {{ booking.time }}
      </p>
      <p class="booking-summary__master">Мастер Митя</p>
    </section>

    <div class="booking-step__actions">
      <Button
        v-if="booking"
        class="booking-step__primary"
        label="Добавить в календарь"
        @click="handleAddToCalendar"
      />
      <Button
        class="booking-step__secondary"
        label="На главную"
        @click="handleGoHome"
      />
    </div>
  </main>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';
import { formatBookingDay } from '../../model/booking-options';
import { isBookingSuccessState } from './booking-success-state';

const STUDIO_TIME_ZONE = 'Europe/Belgrade';
const STUDIO_ADDRESS = 'Koče Popovića 8';

const router = useRouter();

const historyBooking: unknown = window.history.state?.booking;
const booking = isBookingSuccessState(historyBooking) ? historyBooking : null;

// Google Calendar takes local wall-clock times together with the studio's time zone.
const formatCalendarTime = (timestamp: number) =>
  new Date(timestamp)
    .toISOString()
    .slice(0, 16)
    .replace(/[-:]/g, '')
    .concat('00');

const buildCalendarUrl = () => {
  if (!booking) {
    return '';
  }

  const [year, month, day] = booking.date.split('-').map(Number);
  const [hour, minute] = booking.time.split(':').map(Number);
  const start = Date.UTC(year, month - 1, day, hour, minute);
  const end = start + booking.durationInMinutes * 60 * 1000;

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `Mitin Massage: ${booking.massageType}`,
    dates: `${formatCalendarTime(start)}/${formatCalendarTime(end)}`,
    ctz: STUDIO_TIME_ZONE,
    location: STUDIO_ADDRESS,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

const handleAddToCalendar = () => {
  const url = buildCalendarUrl();

  if (!url) {
    return;
  }

  // Inside Telegram, links must be opened through the Mini App API to leave the webview.
  const telegramWebApp = window.Telegram?.WebApp;

  if (telegramWebApp?.openLink) {
    telegramWebApp.openLink(url);
    return;
  }

  window.open(url, '_blank', 'noopener');
};

const handleGoHome = async () => {
  await router.replace({ name: 'ClientHome' });
};
</script>

<style lang="scss" scoped>
.success {
  text-align: center;
}

.success__hero {
  display: grid;
  justify-items: center;
  gap: 8px;
  padding: 32px 0 34px;
}

.success__check {
  display: grid;
  width: 56px;
  height: 56px;
  margin-bottom: 14px;
  place-items: center;
  border-radius: 50%;
  background: #1aa046;
  color: #fff;
}

.success__check .pi {
  font-size: 22px;
  font-weight: 800;
}

.success__hero h1 {
  font-size: 26px;
  font-weight: 800;
  text-transform: uppercase;
}

.success__hero p {
  color: rgb(255 255 255 / 80%);
  font-size: 12px;
  line-height: 1.4;
}
</style>
