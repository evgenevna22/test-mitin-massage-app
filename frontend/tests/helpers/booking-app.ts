import { defineComponent, h } from 'vue';
import { mount } from '@vue/test-utils';
import { createRouter, createWebHistory, RouterView } from 'vue-router';
import BookingLayout from '@/pages/client/ui/booking-flow/BookingLayout.vue';
import MassageTypePage from '@/pages/client/ui/booking-flow/MassageTypePage.vue';
import SchedulePage from '@/pages/client/ui/booking-flow/SchedulePage.vue';
import ReviewPage from '@/pages/client/ui/booking-flow/ReviewPage.vue';
import SuccessPage from '@/pages/client/ui/booking-flow/SuccessPage.vue';
import type { BookingForm } from '@/pages/client/model/booking-form';
import { createAppPlugins, settle } from './mount';

const BOOKING_FORM_STORAGE_KEY = 'mitin-massage.booking-form';

const ClientHomeStub = defineComponent({
  name: 'ClientHomeStub',
  render: () => h('main', 'Главная клиента'),
});

// The same booking routes as in app/router, without the role guard that calls the API.
const createBookingRouter = () =>
  createRouter({
    history: createWebHistory(),
    routes: [
      { path: '/client', name: 'ClientHome', component: ClientHomeStub },
      {
        // The app also names this parent route, which only makes Vue Router warn; nothing uses the name.
        path: '/client/booking',
        component: BookingLayout,
        children: [
          { path: '', redirect: { name: 'ClientBookingMassageType' } },
          {
            path: 'massage-type',
            name: 'ClientBookingMassageType',
            component: MassageTypePage,
          },
          {
            path: 'schedule',
            name: 'ClientBookingSchedule',
            component: SchedulePage,
          },
          {
            path: 'review',
            name: 'ClientBookingReview',
            component: ReviewPage,
          },
          {
            path: 'success',
            name: 'ClientBookingSuccess',
            component: SuccessPage,
          },
        ],
      },
    ],
  });

/** Mounts the booking flow on the given path, as the client opens it in the Mini App. */
export const mountBookingApp = async (path: string) => {
  const router = createBookingRouter();
  await router.push(path);
  await router.isReady();

  const wrapper = mount(
    defineComponent({ render: () => h(RouterView) }),
    {
      global: { plugins: [...createAppPlugins(), router] },
    }
  );

  await settle();

  return { wrapper, router };
};

export const seedBookingForm = (form: Partial<BookingForm>) => {
  sessionStorage.setItem(
    BOOKING_FORM_STORAGE_KEY,
    JSON.stringify({
      slotId: '',
      date: '',
      time: '',
      userName: '',
      massageType: '',
      ...form,
    })
  );
};

export const readBookingForm = (): Partial<BookingForm> | null => {
  const value = sessionStorage.getItem(BOOKING_FORM_STORAGE_KEY);
  return value ? JSON.parse(value) : null;
};
