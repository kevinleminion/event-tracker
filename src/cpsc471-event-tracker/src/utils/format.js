// Spring/Oracle may send times as "18:00:00"; the UI wants "18:00".
export const formatTime = (t) => (t ? t.slice(0, 5) : '');

// "2026-11-20, 18:00–20:00"
export const formatSlot = (d) =>
  `${d.calendarDate}, ${formatTime(d.startTime)}–${formatTime(d.endTime)}`;
