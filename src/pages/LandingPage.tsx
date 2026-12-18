import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  Globe,
  MapPin,
  ShieldCheck,
  Store,
  Users,
} from 'lucide-react';
import { useParkwise } from '../context/ParkwiseContext';
import { LANGUAGE_LABELS, t } from '../i18n/translations';
import { LanguageCode } from '../types/parkwise';
import { ParkwiseLogo } from '../components/AppShell';
import { AvailabilityIndicator } from '../components/StatusIndicators';

const PILOT_AREAS = [
  {
    name: 'Sitabuldi',
    roads: 'Sitabuldi Main Road · Variety Square · Jhansi Rani Square',
    summary:
      'High-density retail lanes where side pockets along Tekdi Road and Modi Lanes reduce main-road circling.',
    image: '/src/assets/images/pilot_sitabuldi_1797603189725.jpg',
  },
  {
    name: 'Dharampeth',
    roads: 'Dharampeth Shopping Street · WHC Road · North Ambazari Rd',
    summary:
      'Tree-lined commercial and residential lanes requiring strict driveway clearance and clear curb bays.',
    image: '/src/assets/images/pilot_dharampeth_1797603189900.jpg',
  },
  {
    name: 'Sadar',
    roads: 'Residency Road · Mount Road · Mangalwari Complex',
    summary:
      'Heritage boulevards and evening dining pockets with dedicated two-wheeler and car side-street bays.',
    image: '/src/assets/images/pilot_sadar_1797603189985.jpg',
  },
];

const FAQS = [
  {
    q: 'Does PARKWISE reserve or guarantee a parking space?',
    a: 'No. Availability on PARKWISE is an indicative, conservative estimate based on field surveys, active driver check-ins, and recent issue reports. Always obey official municipal signs and local traffic police instructions.',
  },
  {
    q: 'Who decides whether a side lane is legally approved for parking?',
    a: 'Only authorized PARKWISE Administrators can mark a zone as APPROVED after reviewing authority verification evidence. Residents, merchants, drivers, and field verifiers cannot approve legal parking zones.',
  },
  {
    q: 'Why does a zone sometimes show UNKNOWN?',
    a: 'If the most recent verified field observation is older than 4 hours, or if there is insufficient reliable evidence, PARKWISE deliberately shows UNKNOWN rather than guessing availability.',
  },
  {
    q: 'What is the difference between Demo Mode and Production Mode?',
    a: 'Demo Mode displays clearly labeled [DEMO] sample Nagpur zones so you can explore every workflow. Production Mode connects exclusively to real authority-verified records entered by administrators.',
  },
];

export function LandingPage() {
  const { language, setLanguage, effectiveRole, productionMode } = useParkwise();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [legalDialog, setLegalDialog] = useState<'about' | 'privacy' | 'terms' | 'contact' | null>(null);

  return (
    <div className="min-h-screen bg-[#FFF9F4] text-[#242424] flex flex-col">
      {/* Top Bar Contract: Brand wordmark — 4 single-line links — 1 primary CTA */}
      <header className="sticky top-0 z-30 bg-[#FFF9F4]/95 backdrop-blur-sm border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <Link to="/" className="whitespace-nowrap shrink-0">
            <ParkwiseLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-700">
            <a href="#how-it-works" className="hover:text-[#C95712] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              {t(language, 'navHowItWorks')}
            </a>
            <a href="#pilot-areas" className="hover:text-[#C95712] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              {t(language, 'navPilotAreas')}
            </a>
            <a href="#safety" className="hover:text-[#C95712] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              {t(language, 'navSafety')}
            </a>
            <a href="#faq" className="hover:text-[#C95712] hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              {t(language, 'navFaq')}
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/driver"
              className="px-4 py-2 rounded-xl bg-[#F47A20] text-white text-sm font-semibold hover:bg-[#C95712] transition-colors whitespace-nowrap shrink-0"
            >
              {t(language, 'navFindParking')}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-12 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
              <p className="text-xs font-semibold tracking-wide text-[#C95712]">
                Nagpur Pilot · Sitabuldi · Dharampeth · Sadar
              </p>
              <h1 className="font-display text-4xl sm:text-5xl text-[#242424] leading-[1.12] tracking-tight [text-wrap:balance]">
                {t(language, 'heroHeadline')}
              </h1>
              <p className="text-base text-stone-700 leading-relaxed max-w-xl">
                <span className="font-semibold text-[#242424]">{t(language, 'brandTagline')}</span>{' '}
                {t(language, 'heroSubheadline')}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/driver"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#F47A20] text-white text-sm font-semibold hover:bg-[#C95712] transition-colors whitespace-nowrap"
                >
                  {t(language, 'heroPrimaryCta')}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-stone-300 bg-white text-sm font-semibold text-[#242424] hover:bg-stone-50 transition-colors whitespace-nowrap"
                >
                  {t(language, 'heroSecondaryCta')}
                </a>
                <Link
                  to={effectiveRole === 'guest' ? '/login' : '/driver'}
                  className="text-sm font-semibold text-[#C95712] hover:underline px-2 whitespace-nowrap"
                >
                  {effectiveRole === 'guest' ? t(language, 'navLogin') : 'Open Dashboard'}
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-stone-200 bg-[#FFF1E5] relative">
                <img
                  src="/src/assets/images/hero_nagpur_street_1797603188482.jpg"
                  alt="Organized side-lane parking under neem trees in Nagpur"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/75 via-black/35 to-transparent text-white">
                  <p className="text-xs font-medium">
                    Authority-approved side-lane bays keep main commercial arteries moving smoothly.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Prominent Disclaimer Bar */}
          <div className="mt-8 p-4 rounded-xl bg-white border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-stone-700">
            <p className="leading-relaxed">
              <span className="font-semibold text-[#C95712]">Important Notice:</span>{' '}
              {t(language, 'disclaimerBanner')}
            </p>
            <span className="font-mono text-[11px] text-stone-500 whitespace-nowrap shrink-0">
              {productionMode ? 'Mode: Production' : 'Mode: Demo Preview [DEMO]'}
            </span>
          </div>
        </section>

        {/* How PARKWISE Works */}
        <section id="how-it-works" className="bg-white border-y border-stone-200 py-14">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-10">
              <h2 className="font-display text-2xl sm:text-3xl text-[#242424]">How PARKWISE Works</h2>
              <p className="text-sm text-stone-600 mt-2">
                A transparent chain from municipal authority verification to driver check-in—without fabricated live guarantees.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-2xl bg-[#FFF9F4] border border-stone-200 space-y-2">
                <p className="font-mono text-xs font-semibold text-[#C95712]">01. Authority Verification</p>
                <h3 className="font-display text-lg text-[#242424]">Verified Side-Lane Bays</h3>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Field verifiers document curb markings, signage, and entrance instructions. Only Administrators can approve zones after authority verification.
                </p>
              </div>
              <div className="p-6 rounded-2xl bg-[#FFF9F4] border border-stone-200 space-y-2">
                <p className="font-mono text-xs font-semibold text-[#C95712]">02. Conservative Signals</p>
                <h3 className="font-display text-lg text-[#242424]">Evidence-Based Status</h3>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Availability combines verified capacity, active driver sessions, and recent blockage reports. Stale data older than 4 hours reverts to UNKNOWN.
                </p>
              </div>
              <div className="p-6 rounded-2xl bg-[#FFF9F4] border border-stone-200 space-y-2">
                <p className="font-mono text-xs font-semibold text-[#C95712]">03. Guided Arrival</p>
                <h3 className="font-display text-lg text-[#242424]">Check In &amp; Walk</h3>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Follow entrance instructions to the exact side lane, tap “I Parked Here” to track your stay with a 30-minute reminder, and walk 2–4 minutes to your destination.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Explore Pilot Areas */}
        <section id="pilot-areas" className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl text-[#242424]">Explore Nagpur Pilot Areas</h2>
              <p className="text-sm text-stone-600 mt-1">
                Focused side-lane discovery across three busy Nagpur commercial hubs.
              </p>
            </div>
            <Link
              to="/driver"
              className="text-sm font-semibold text-[#C95712] hover:underline inline-flex items-center gap-1"
            >
              View all zones <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PILOT_AREAS.map((area) => (
              <div
                key={area.name}
                className="bg-white border border-stone-200 rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-[#FFF1E5] overflow-hidden">
                  <img
                    src={area.image}
                    alt={`${area.name} Nagpur streetscape`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <h3 className="font-display text-xl text-[#242424]">{area.name}</h3>
                    <p className="text-xs text-stone-500 mt-1">{area.roads}</p>
                    <p className="text-sm text-stone-600 mt-2.5 leading-relaxed">{area.summary}</p>
                  </div>
                  <Link
                    to={`/driver?area=${area.name}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#C95712] hover:underline"
                  >
                    <MapPin className="w-4 h-4" />
                    Search {area.name} parking
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Parking Availability Explained */}
        <section className="bg-white border-y border-stone-200 py-14">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <h2 className="font-display text-2xl sm:text-3xl text-[#242424]">
              Parking Availability Explained
            </h2>
            <p className="text-sm text-stone-600 mt-2 max-w-2xl">
              Every zone displays one of four explicit availability states. Unknown observations are never presented as available.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-8">
              <div className="p-5 rounded-2xl bg-[#FFF9F4] border border-stone-200 space-y-3">
                <AvailabilityIndicator status="LIKELY AVAILABLE" />
                <p className="text-xs text-stone-600 leading-relaxed">
                  Verified within 4 hours with comfortable estimated capacity remaining after active and stale sessions.
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-[#FFF9F4] border border-stone-200 space-y-3">
                <AvailabilityIndicator status="LIMITED" />
                <p className="text-xs text-stone-600 leading-relaxed">
                  Few bays estimated free or conflicting driver feedback received; check nearby alternate lanes too.
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-[#FFF9F4] border border-stone-200 space-y-3">
                <AvailabilityIndicator status="REPORTED FULL" />
                <p className="text-xs text-stone-600 leading-relaxed">
                  Recent driver occupancy or blockage reports indicate no spaces or restricted access.
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-[#FFF9F4] border border-stone-200 space-y-3">
                <AvailabilityIndicator status="UNKNOWN" />
                <p className="text-xs text-stone-600 leading-relaxed">
                  Last verification is older than 4 hours or insufficient evidence is available. Treated conservatively.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Benefits for Drivers & Resident/Merchant Participation */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 p-6 sm:p-8 rounded-2xl bg-white border border-stone-200 space-y-4">
              <h2 className="font-display text-2xl text-[#242424]">Designed for Nagpur Drivers</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-sm">
                <div>
                  <h3 className="font-semibold text-[#242424]">Car &amp; Two-Wheeler Filtering</h3>
                  <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                    Separate two-wheeler-only inner pockets from mixed car bays before entering narrow lanes.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-[#242424]">Clear Entrance Guidance</h3>
                  <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                    Exact turn-off notes from main intersections like Variety Square and Zenda Chowk.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-[#242424]">30-Minute Stay Reminders</h3>
                  <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                    Log your parked stay and confirm when you leave—or let unanswered reminders mark sessions stale safely.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-[#242424]">English, Hindi &amp; Marathi</h3>
                  <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                    Switch seamlessly across all three languages across dashboards and signage pages.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 p-6 sm:p-8 rounded-2xl bg-[#FFF1E5] border border-[#F47A20]/25 space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <h2 className="font-display text-2xl text-[#242424]">Residents &amp; Local Merchants</h2>
                <p className="text-sm text-stone-700 leading-relaxed">
                  Side-lane parking works only when neighborhood access stays clear. Residents can report blocked gates, and merchants can submit delivery schedules for Administrator review.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/resident"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-stone-300 text-xs font-semibold text-[#242424] hover:bg-stone-50"
                >
                  <Users className="w-4 h-4 text-[#F47A20]" /> Resident Portal
                </Link>
                <Link
                  to="/merchant"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-stone-300 text-xs font-semibold text-[#242424] hover:bg-stone-50"
                >
                  <Store className="w-4 h-4 text-[#F47A20]" /> Merchant Portal
                </Link>
              </div>
            </div>
          </div>

          {/* Safety, Verification & Transparency */}
          <div id="safety" className="p-6 sm:p-8 rounded-2xl bg-white border border-stone-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#C95712]">
                <ShieldCheck className="w-4 h-4" /> Safety, Verification &amp; Transparency
              </div>
              <h2 className="font-display text-2xl text-[#242424]">
                Strict Separation Between Evidence &amp; Legal Approval
              </h2>
              <p className="text-sm text-stone-600 leading-relaxed">
                Field verifiers inspect capacity and signage on the ground, while only authorized Administrators can approve zones after authority verification. Every approval, suspension, and moderation decision is recorded in an immutable audit trail.
              </p>
            </div>
            <Link
              to="/login"
              className="px-5 py-2.5 rounded-xl border border-stone-300 text-sm font-semibold text-[#242424] hover:bg-stone-50 whitespace-nowrap shrink-0"
            >
              Portal Sign In
            </Link>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="bg-white border-t border-stone-200 py-14">
          <div className="max-w-3xl mx-auto px-4 sm:px-6">
            <h2 className="font-display text-2xl sm:text-3xl text-[#242424] mb-6">
              Frequently Asked Questions
            </h2>
            <div className="divide-y divide-stone-200 border-y border-stone-200">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="py-4">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full flex items-center justify-between gap-4 text-left font-semibold text-sm sm:text-base text-[#242424]"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-stone-500 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2.5 text-sm text-stone-600 leading-relaxed">{item.a}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="bg-[#FFF9F4] border-t border-stone-200 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-xs text-stone-600">
          <div className="space-y-1">
            <ParkwiseLogo size="sm" />
            <p className="text-stone-500">
              {t(language, 'brandTagline')} · Nagpur Pilot (Sitabuldi, Dharampeth, Sadar)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <button type="button" onClick={() => setLegalDialog('about')} className="hover:text-[#C95712]">
              About
            </button>
            <button type="button" onClick={() => setLegalDialog('privacy')} className="hover:text-[#C95712]">
              Privacy
            </button>
            <button type="button" onClick={() => setLegalDialog('terms')} className="hover:text-[#C95712]">
              Terms
            </button>
            <button type="button" onClick={() => setLegalDialog('contact')} className="hover:text-[#C95712]">
              Contact
            </button>
            <label className="inline-flex items-center gap-1.5 text-stone-700">
              <Globe className="w-3.5 h-3.5 text-[#F47A20]" />
              <select
                aria-label="Footer language selector"
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="bg-transparent font-medium focus:outline-none cursor-pointer"
              >
                {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((code) => (
                  <option key={code} value={code}>
                    {LANGUAGE_LABELS[code]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </footer>

      {legalDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-md w-full bg-white rounded-2xl border border-stone-200 p-6 space-y-3">
            <h3 className="font-display text-lg text-[#242424] capitalize">{legalDialog} — PARKWISE</h3>
            <p className="text-sm text-stone-600 leading-relaxed">
              {legalDialog === 'about' &&
                'PARKWISE helps Nagpur drivers locate authority-verified side-lane parking near Sitabuldi, Dharampeth, and Sadar while keeping neighborhood access respectful.'}
              {legalDialog === 'privacy' &&
                'User email and phone details are isolated in private user records accessible only to the account owner and authorized administrators. Public QR pages never expose user or session records.'}
              {legalDialog === 'terms' &&
                'Availability on PARKWISE is indicative only and never reserves a bay or overrides official municipal signage or traffic police directives.'}
              {legalDialog === 'contact' &&
                'Nagpur Civic Mobility Pilot Desk · Sitabuldi / Dharampeth / Sadar · Use the Resident, Merchant, or Driver Report portals for zone-specific feedback.'}
            </p>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setLegalDialog(null)}
                className="px-4 py-2 rounded-xl bg-[#F47A20] text-white text-xs font-semibold hover:bg-[#C95712]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
