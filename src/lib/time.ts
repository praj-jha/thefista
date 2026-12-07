// "13:30" → "1:30 pm". Formatted by hand so server and client output match.
export function timeLabel(time = '09:00') {
  const [h, m] = time.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}
