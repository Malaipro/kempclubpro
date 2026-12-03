import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { attendanceLabel, attendanceStatus, canSelfMark, eventsInActivityPeriod, fullWeekStreak, trainingTotals, weekProgress, ownClubEvents, clubEventStatus, type ResidentEvent } from './residentCheckins';

const ev = (p: Partial<ResidentEvent>): ResidentEvent => ({
  schedule_id: Math.random().toString(36), title: 'BJJ', theme: null, start_time: '2026-11-02T16:00:00Z',
  club_kind: 'training_bjj', week_start: '2026-11-02', registered: true, attended: false,
  self_marked_at: null, attended_marked_at: null, ...p,
});
const ok = { attended: true, attended_marked_at: '2026-11-08T10:00:00Z' };
const fullWeek = (w: string) => [
  ev({ week_start: w, club_kind: 'training_bjj', ...ok }),
  ev({ week_start: w, club_kind: 'training_ofp', ...ok }),
  ev({ week_start: w, club_kind: 'training_kick', ...ok }),
];

describe('статусы отметки', () => {
  it('attended=false по умолчанию без решения основателя — «Не отмечался», не «Не был»', () => {
    assert.equal(attendanceStatus(ev({ attended: false })), 'none');
  });
  it('«Я был» без решения — ожидает', () => {
    assert.equal(attendanceStatus(ev({ self_marked_at: '2026-11-02T18:00:00Z' })), 'pending');
  });
  it('решение основателя: подтверждено / не был', () => {
    assert.equal(attendanceStatus(ev(ok)), 'confirmed');
    assert.equal(attendanceStatus(ev({ attended: false, attended_marked_at: '2026-11-08T10:00:00Z' })), 'absent');
  });
  it('«Я был» только для записанного, после начала и не позже 7 дней', () => {
    const now = new Date('2026-11-03T10:00:00Z');
    assert.equal(canSelfMark(ev({}), now), true);
    assert.equal(canSelfMark(ev({ registered: false }), now), false);
    assert.equal(canSelfMark(ev({ start_time: '2026-11-04T10:00:00Z' }), now), false);
    assert.equal(canSelfMark(ev({ start_time: '2026-10-20T10:00:00Z' }), now), false);
    assert.equal(canSelfMark(ev({ self_marked_at: '2026-11-02T18:00:00Z' }), now), false);
  });
  it('бесплатная активная клубная тренировка — без предварительной записи', () => {
    const event = ev({ registered: false, booking_mode: 'free', schedule_type: 'club', is_active: true });
    assert.equal(canSelfMark(event, new Date(event.start_time)), true);
    assert.equal(canSelfMark(event, new Date('2026-11-09T16:00:00Z')), true);
    assert.equal(canSelfMark(event, new Date('2026-11-09T16:00:00.001Z')), false);
    assert.equal(canSelfMark(event, new Date('2026-11-02T15:59:59Z')), false);
  });
  it('платные, неактивные, интенсив и прочие события не обходят запись', () => {
    const base = ev({ registered: false, booking_mode: 'free', schedule_type: 'club', is_active: true });
    const now = new Date('2026-11-03T10:00:00Z');
    for (const patch of [{ booking_mode: 'paid' as const }, { is_active: false }, { schedule_type: 'intensive' as const }, { club_kind: 'lecture' }, { booking_mode: undefined }]) {
      assert.equal(canSelfMark({ ...base, ...patch }, now), false);
    }
  });
  it('заявка и решение основателя скрывают повторную кнопку', () => {
    const base = ev({ registered: false, booking_mode: 'free', schedule_type: 'club', is_active: true });
    const now = new Date('2026-11-03T10:00:00Z');
    assert.equal(canSelfMark({ ...base, self_marked_at: now.toISOString() }, now), false);
    assert.equal(canSelfMark({ ...base, ...ok }, now), false);
    assert.equal(canSelfMark({ ...base, attended_marked_at: now.toISOString() }, now), false);
  });
});

describe('цель недели', () => {
  it('показывает все тренировки вида и позволяет отметить вторую при зачтённом виде', () => {
    const first = ev(ok);
    const second = ev({ registered: false, booking_mode: 'free', schedule_type: 'club', is_active: true,
      start_time: '2026-11-03T16:00:00Z' });
    const result = weekProgress([second, first], '2026-11-02');
    assert.deepEqual(result.slots[0].planned, [first, second]);
    assert.equal(result.done, 1);
    assert.equal(canSelfMark(second, new Date('2026-11-09T12:00:00Z')), true);
    assert.equal(canSelfMark({ ...second, registered: true, is_active: false }, new Date('2026-11-09T12:00:00Z')), false);
  });
  it('три подтверждённые плановые тренировки дают 3/3', () => {
    { const p = weekProgress(fullWeek('2026-11-02'), '2026-11-02'); assert.equal(p.done, 3); assert.equal(p.full, true); }
  });
  it('ожидающие и непроверенные не засчитываются', () => {
    const w = [ev({ ...ok }), ev({ club_kind: 'training_ofp', self_marked_at: 'x' }), ev({ club_kind: 'training_kick' })];
    assert.equal(weekProgress(w, '2026-11-02').done, 1);
  });
  it('две БЖЖ не заменяют ОФП', () => {
    assert.equal(weekProgress([ev(ok), ev(ok), ev({ club_kind: 'training_kick', ...ok })], '2026-11-02').done, 2);
  });
  it('незаведённое в календаре ОФП помечается и не даёт 3/3', () => {
    const p = weekProgress([ev(ok), ev({ club_kind: 'training_kick', ...ok })], '2026-11-02');
    assert.deepEqual(p.missing, ['training_ofp']);
    assert.equal(p.full, false);
  });
  it('перенесённое занятие считается в неделю зачёта, а не в неделю даты', () => {
    const moved = ev({ club_kind: 'training_kick', start_time: '2026-11-10T16:00:00Z', week_start: '2026-11-02', ...ok });
    assert.equal(weekProgress([ev(ok), ev({ club_kind: 'training_ofp', ...ok }), moved], '2026-11-02').full, true);
    assert.equal(weekProgress([moved], '2026-11-09').done, 0);
  });
});

describe('серии и итоги', () => {
  it('в отдельных мероприятиях нет тренировок; только записи и брони', () => {
    const registered = ev({ schedule_id: 'lecture', club_kind: 'lecture', booking_status: 'registered' });
    const hold = ev({ schedule_id: 'hold', club_kind: 'excursion', registered: false, booking_id: 'booking', booking_status: 'hold' });
    assert.deepEqual(ownClubEvents([ev({}), registered, hold, ev({ club_kind: 'lecture', registered: false })]), [registered, hold]);
    assert.equal(clubEventStatus(registered), 'Вы записаны');
    assert.equal(clubEventStatus(hold), 'Место удерживается');
    assert.equal(clubEventStatus({ ...hold, booking_status: 'pending_review' }), 'Оплата на проверке');
  });
  it('самоотметка оставляет 0/3, подтверждение основателем даёт 1/3', () => {
    const pending = ev({ self_marked_at: '2026-11-02T18:00:00Z' });
    assert.equal(weekProgress([pending], '2026-11-02').done, 0);
    assert.equal(weekProgress([{ ...pending, ...ok }], '2026-11-02').done, 1);
  });
  it('серия считает подряд полные недели и рвётся на неполной', () => {
    const events = [...fullWeek('2026-10-12'), ...fullWeek('2026-10-26'), ...fullWeek('2026-11-02')];
    assert.equal(fullWeekStreak(events, '2026-11-09'), 2);
    assert.equal(fullWeekStreak(events, '2026-11-02'), 2);
  });
  it('итоги по направлениям — только подтверждённые', () => {
    assert.deepEqual(trainingTotals([...fullWeek('2026-11-02'), ev({ self_marked_at: 'x' })]), { training_bjj: 1, training_ofp: 1, training_kick: 1, total: 3 });
  });
});

describe('период клубной активности', () => {
  it('фильтрует по фактической дате, сохраняя исходную неделю зачёта', () => {
    const week_start = '2026-11-30';
    const previous = ev({ week_start, start_time: '2026-11-30T20:59:59Z', ...ok });
    const current = ev({ week_start, start_time: '2026-11-30T21:00:00Z', ...ok });
    const scoped = eventsInActivityPeriod([previous, current], '2026-12-01T00:00:00+03:00');
    assert.deepEqual(scoped, [current]);
    assert.equal(weekProgress(scoped, week_start).done, 1);
  });

  it('показывает «Предстоит» до старта и «Отменено» для отменённого занятия', () => {
    const now = new Date('2026-11-02T15:59:59Z');
    assert.equal(attendanceLabel(ev({}), now), 'Предстоит');
    assert.equal(attendanceLabel(ev({ is_active: false, ...ok }), now), 'Отменено');
    assert.equal(attendanceLabel(ev({}), new Date('2026-11-10T16:00:01Z')), 'Не отмечался');
  });
});
