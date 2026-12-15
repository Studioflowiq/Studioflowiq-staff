// Generated from lib/member-care.ts by scripts/sync-native-member-care.mjs.
const dayMs = 86400000;
function epoch(day) { return /^\d{4}-\d{2}-\d{2}$/.test(day || '') ? Date.parse(day + 'T12:00:00Z') : NaN; }
export function memberCare(state, today) {
    const now = epoch(today), classes = new Map(state.records.filter(r => r.kind === 'class').map(r => [r.id, r]));
    return state.records.filter(r => r.kind === 'member' && r.status !== 'Cancelled').map(member => {
        const bookings = state.bookings.filter(b => b.memberId === member.id);
        const attended = bookings.filter(b => b.status === 'Checked in' && classes.has(b.classId) && epoch(classes.get(b.classId).date) <= now);
        const last = attended.map(b => classes.get(b.classId).date).sort().at(-1) || '';
        const daysSince = last ? Math.floor((now - epoch(last)) / dayMs) : null;
        const daysJoined = Number.isFinite(epoch(member.joined)) ? Math.floor((now - epoch(member.joined)) / dayMs) : null;
        const next = bookings.filter(b => b.status === 'Booked' && classes.has(b.classId) && epoch(classes.get(b.classId).date) >= now).map(b => classes.get(b.classId).date).sort()[0] || '';
        const visits30 = attended.filter(b => now - epoch(classes.get(b.classId).date) < 30 * dayMs).length;
        const fees = bookings.reduce((s, b) => s + Math.max(0, (Number(b.lateFeeCents) || 0) - (Number(b.feePaidCents) || 0)), 0);
        const reason = member.status === 'Lead' ? 'First visit' : member.status === 'Paused' ? 'Paused membership' : daysSince !== null && daysSince >= 30 ? '30+ days away' : daysSince !== null && daysSince >= 14 ? '14+ days away' : !last && daysJoined !== null && daysJoined >= 7 ? 'No recorded visit' : !member.plan ? 'Plan missing' : fees > 0 ? 'Fees to review' : 'On track';
        return { member, last, daysSince, next, visits30, fees, reason, hasConsent: member.consent === true };
    });
}
export function classDemand(state, today) { return state.records.filter(r => r.kind === 'class' && r.status === 'Scheduled' && r.date >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).map(cls => { const bs = state.bookings.filter(b => b.classId === cls.id); const reserved = bs.filter(b => ['Booked', 'Checked in'].includes(b.status)).length; return { cls, reserved, waitlist: bs.filter(b => b.status === 'Waitlist').length, fill: cls.capacity > 0 ? Math.round(reserved / cls.capacity * 100) : 0 }; }); }
export function safeCell(v) { return '"' + String(v ?? '').replace(/^[=+@\-\t\r]/, "'$&").replaceAll('"', '""') + '"'; }
