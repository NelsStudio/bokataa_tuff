import { useEffect, useState } from 'react';
import { useStore } from '../store/store';
import { useUiStore } from '../store/ui';
import { Modal } from './ui';
import { Icon } from './Icon';
import { CountryFlag } from './CountryFlag';

export function WaitlistModal() {
  const open = useUiStore((s) => s.waitlistOpen);
  const close = useUiStore((s) => s.closeWaitlist);
  const waitlistCountry = useUiStore((s) => s.waitlistCountry);
  const countries = useStore((s) => s.countries);
  const joinWaitlist = useStore((s) => s.joinWaitlist);
  const waitlist = useStore((s) => s.waitlist);

  const [country, setCountry] = useState('SA');
  const [type, setType] = useState<'customer' | 'vendor'>('customer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [note, setNote] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const target = countries.find((c) => c.code === country) ?? countries[1];

  useEffect(() => {
    if (open && waitlistCountry) setCountry(waitlistCountry);
  }, [open, waitlistCountry]);
  const signups = waitlist.filter((w) => w.country === country).length;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !city.trim()) {
      setError('Name, email and city are required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');
    joinWaitlist({
      type,
      name: name.trim(),
      email: email.trim(),
      city: city.trim(),
      note: note.trim() || (type === 'vendor' ? 'Early vendor registration' : 'Launch-day early access'),
      country,
    });
    setDone(true);
  }

  function reset() {
    setDone(false);
    setName('');
    setEmail('');
    setCity('');
    setNote('');
    setError('');
    setType('customer');
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        close();
        reset();
      }}
      width="max-w-lg"
      title={
        <span className="flex items-center gap-2">
          <CountryFlag code={target.code} className="h-5 w-8" /> {target.name} early access
        </span>
      }
      subtitle="Notify me & early vendor pre-registration"
    >
      {done ? (
        <div className="p-6 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-mint text-forest">
            <Icon name="check" className="h-7 w-7" />
          </div>
          <h3 className="mt-4 font-display text-lg font-bold text-ink">You are on the {target.name} list</h3>
          <p className="mx-auto mt-2 max-w-sm text-sm text-body">
            {type === 'vendor'
              ? 'Our country expansion team will contact you with the origin verification pack and launch commission terms.'
              : 'We will email you the moment the storefront opens, with launch-day pricing and the first drops.'}
          </p>
          <div className="mx-auto mt-4 max-w-xs rounded-lg border border-line bg-alabaster p-3 text-left text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Reference</span>
              <span className="font-mono text-ink">WL-{target.code}-{String(signups).padStart(3, '0')}</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span className="text-slate-500">Waitlist size</span>
              <span className="font-semibold text-ink">{signups} signups</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span className="text-slate-500">Email</span>
              <span className="truncate pl-3 text-ink">{email}</span>
            </div>
          </div>
          <p className="mt-3 text-[11px] text-slate-500">
            A welcome email is already waiting in the notification bell and the Admin Outbox Inspector.
          </p>
          <button
            onClick={() => {
              close();
              reset();
            }}
            className="btn-primary mt-5"
          >
            Back to the market
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4 p-5">
          <div className="flex rounded-lg border border-line bg-alabaster p-1">
            {(['customer', 'vendor'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`flex-1 rounded-md px-3 py-2 text-xs font-semibold transition ${
                  type === t ? 'bg-white text-forest shadow-sm ring-1 ring-line' : 'text-body'
                }`}
              >
                {t === 'customer' ? 'I want to shop' : 'I want to sell'}
              </button>
            ))}
          </div>

          {type === 'vendor' && (
            <div className="rounded-lg border border-emerald-100 bg-mint/60 p-3 text-[11px] leading-relaxed text-forest">
              Early vendors get origin verification support, a locked 8% launch commission for 6 months and a featured
              placement on the country launch page.
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Full name</label>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Layla Al-Harbi" />
            </div>
            <div>
              <label className="label">Email</label>
              <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            <div>
              <label className="label">City</label>
              <input className="input" value={city} onChange={(e) => setCity(e.target.value)} placeholder={target.regions[0]} />
            </div>
            <div>
              <label className="label">Country</label>
              <select className="input" value={country} onChange={(e) => setCountry(e.target.value)}>
                {countries
                  .filter((c) => c.status !== 'LIVE')
                  .map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.name}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div>
            <label className="label">{type === 'vendor' ? 'What do you produce?' : 'What are you hoping to buy?'}</label>
            <textarea
              className="input min-h-[74px]"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                type === 'vendor'
                  ? 'e.g. Al-Ahsa Khalas date farm, 4,000 trees, own cold store'
                  : target.comingSoonCategories.slice(0, 3).join(', ')
              }
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              <Icon name="alert" className="h-4 w-4" /> {error}
            </div>
          )}

          <p className="text-[11px] leading-relaxed text-slate-500">
            We store this in the Bokataa expansion database and email you a welcome note. No spam, no card details.
          </p>

          <button type="submit" className="btn-primary w-full">
            <Icon name="bell" className="h-4 w-4" />
            {type === 'vendor' ? 'Register as early vendor' : 'Notify me at launch'}
          </button>
        </form>
      )}
    </Modal>
  );
}
