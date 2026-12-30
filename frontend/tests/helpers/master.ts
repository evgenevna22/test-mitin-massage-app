import { vi } from 'vitest';
import type { SlotDTO } from '@/pages/master/model/slot';

export const createMasterSlotsApiMock = () => ({
  MasterSlotsApi: {
    createSlots: vi.fn(),
    deleteSlot: vi.fn(),
    createManualBooking: vi.fn(),
    rescheduleSlot: vi.fn(),
    getDetailedSlotsForMonth: vi.fn(),
    getCalendarOccupancyForMonth: vi.fn(),
    getUpcomingSlots: vi.fn(),
  },
});

export const createSlot = (overrides: Partial<SlotDTO> = {}): SlotDTO => ({
  id: '111_2027-03-12_20:30',
  masterId: '111',
  date: '2027-03-12',
  time: '20:30',
  status: 'free',
  isConfirmed: false,
  is90MinuteMassage: false,
  comment: null,
  massageType: '',
  userId: null,
  userName: null,
  userNickname: null,
  ...overrides,
});
