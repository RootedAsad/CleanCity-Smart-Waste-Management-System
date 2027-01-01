import {
  ArrowRight,
  ClipboardList,
  MapPin,
  CalendarDays,
  Recycle,
  Truck,
  Users,
  Leaf,
  CheckCircle2,
  Sparkles,
  SquarePen,
} from 'lucide-react';

import Container from '../../components/ui/Container.jsx';
import Button from '../../components/ui/Button.jsx';

const services = [
  {
    icon: ClipboardList,
    number: '01',
    title: 'Waste Reporting',
    description:
      'Report overflowing bins, illegal dumping and missed waste collections in your neighbourhood.',
    link: '/citizen/report',
  },
  {
    icon: MapPin,
    number: '02',
    title: 'Collection Tracking',
    description:
      'Follow your waste collection request and stay informed about every status update.',
    link: '/tracking',
  },
  {
    icon: CalendarDays,
    number: '03',
    title: 'Collection Schedule',
    description:
      'Find collection schedules and plan ahead to keep your street clean.',
    link: '/schedule',
  },
  {
    icon: Recycle,
    number: '04',
    title: 'Recycling Resources',
    description:
      'Learn practical ways to sort waste, recycle responsibly and reduce waste.',
    link: '/resources',
  },
];

const quickLinks = [
  {
    icon: Recycle,
    title: 'Report Waste',
    description: 'Easily report waste or cleanliness issues from your area.',
    link: '/citizen/report',
  },
  {
    icon: MapPin,
    title: 'Track Collection',
    description: 'Check real-time status of waste collection in your area.',
    link: '/tracking',
  },
  {
    icon: CalendarDays,
    title: 'Collection Schedule',
    description: 'View collection schedules and plan ahead.',
    link: '/schedule',
  },
  {
    icon: Leaf,
    title: 'Cleaner City',
    description: 'Be part of a green and sustainable community.',
    link: '/services',
  },
];

const process = [
  {
    icon: SquarePen,
    title: '1. Report',
    description: 'Share a waste issue or collection request.',
  },
  {
    icon: Truck,
    title: '2. Assign',
    description: 'Your request is assigned to the collection team.',
  },
  {
    icon: MapPin,
    title: '3. Collect',
    description: 'The team collects waste from your location.',
  },
  {
    icon: CheckCircle2,
    title: '4. Track & Close',
    description: 'Track the status until the request is completed.',
  },
];

function SectionTitle({ children, description }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <h2 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
        {children}
      </h2>
      {description && (
        <p className="mt-3 text-base leading-7 text-slate-600">
          {description}
        </p>
      )}
    </div>
  );
}

export default function Home() {
  return (
    <main id="main" className="overflow-hidden bg-white">
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-gradient-to-r from-white via-[#f4faf2] to-[#e3f6df]">
        <div className="pointer-events-none absolute -bottom-28 -left-24 h-72 w-[55%] rounded-[50%] bg-emerald-100/70 blur-2xl" />

        <Container className="relative grid items-center gap-10 py-12 sm:py-16 lg:min-h-[400px] lg:grid-cols-[0.8fr_1.2fr] lg:gap-6 lg:py-0">
          {/* Left content */}
          <div className="relative z-10 max-w-xl lg:py-9">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-white px-4 py-2 text-sm font-bold text-[#14532d] shadow-sm">
              <Leaf className="h-5 w-5 fill-emerald-600 text-emerald-600" />
              CleanCity
            </div>

            <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-[#082f1b] sm:text-5xl lg:text-[2.75rem] xl:text-[3rem]">
              A Smarter Way to
              <br />
              Manage{' '}
              <span className="text-[#39a91c]">City Waste</span>
            </h1>

            <p className="mt-4 max-w-lg text-base leading-7 text-slate-600">
              Report waste, track collection in real time, and help build
              a cleaner, healthier, and greener city together.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Button to="/citizen/report" size="lg">
                <span className="mr-2 text-xl leading-none">+</span>
                Report Waste
              </Button>

              <Button to="/tracking" variant="secondary" size="lg">
                <MapPin className="mr-2 h-5 w-5" />
                Track Collection
              </Button>
            </div>

            {/* Impact statistics */}
            <div className="mt-7 grid grid-cols-3 gap-3 sm:gap-4">
              <div className="flex items-center gap-2 border-r border-emerald-200 pr-2">
                <Users className="hidden h-8 w-8 shrink-0 fill-emerald-700 text-emerald-700 sm:block" />
                <div>
                  <p className="text-lg font-extrabold leading-tight text-slate-950 sm:text-xl">
                    10,000+
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Registered Users
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 border-r border-emerald-200 pr-2">
                <Truck className="hidden h-8 w-8 shrink-0 text-emerald-700 sm:block" />
                <div>
                  <p className="text-lg font-extrabold leading-tight text-slate-950 sm:text-xl">
                    5,200+
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Collections Done
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Leaf className="hidden h-8 w-8 shrink-0 fill-emerald-700 text-emerald-700 sm:block" />
                <div>
                  <p className="text-lg font-extrabold leading-tight text-slate-950 sm:text-xl">
                    320 Tons+
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Waste Managed
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right side: truck image with curved edge + green swooshes */}
          <div className="relative -mr-4 min-w-0 sm:-mr-6 lg:-mr-[calc((100vw-100%)/2)] lg:ml-6 lg:self-stretch">
            {/* clip path that gives the image its curved left edge */}
            <svg
              width="0"
              height="0"
              className="absolute"
              aria-hidden="true"
              focusable="false"
            >
              <defs>
                <clipPath id="cc-hero-clip" clipPathUnits="objectBoundingBox">
                  <path d="M0.11,0 H1 V1 H0.05 C-0.02,0.75 -0.04,0.3 0.11,0 Z" />
                </clipPath>
              </defs>
            </svg>

            <img
              src="/images/cleancity-waste-truck.png"
              alt="CleanCity waste collection truck, sanitation worker and recycling bins"
              className="block h-[300px] w-full object-cover object-center sm:h-[390px] lg:absolute lg:inset-0 lg:h-full"
              style={{ clipPath: 'url(#cc-hero-clip)' }}
              onError={(event) => {
                console.error(
                  'Unable to load CleanCity truck image:',
                  event.currentTarget.src
                );
              }}
            />

            {/* swoosh: tapered dark-green crescent + lime lines */}
            <svg
              className="pointer-events-none absolute inset-y-0 h-full"
              style={{ left: '-10%', width: '110%' }}
              viewBox="-0.1 0 1.1 1"
              preserveAspectRatio="none"
              aria-hidden="true"
              focusable="false"
            >
              <defs>
                <linearGradient id="cc-swoosh-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6fc72b" />
                  <stop offset="45%" stopColor="#14532d" />
                  <stop offset="100%" stopColor="#2f9a2f" />
                </linearGradient>
              </defs>

              <path
                d="M0.11,0 C-0.06,0.3 -0.05,0.75 0.05,1 C-0.02,0.75 -0.04,0.3 0.11,0 Z"
                fill="url(#cc-swoosh-fill)"
              />
              <path
                d="M0.095,0 C-0.09,0.3 -0.08,0.78 0.036,1"
                fill="none"
                stroke="#9be02f"
                strokeWidth="3"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d="M0.078,0 C-0.12,0.3 -0.11,0.8 0.022,1"
                fill="none"
                stroke="#c9f08a"
                strokeWidth="2"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                opacity="0.85"
              />
            </svg>

            {/* decorative two-leaf mark */}
            <svg
              className="pointer-events-none absolute -left-12 top-[10%] hidden h-14 w-[4.5rem] -rotate-[18deg] lg:block"
              viewBox="0 0 72 52"
              aria-hidden="true"
              focusable="false"
            >
              <path d="M3 44C5 20 26 4 58 6C56 30 34 48 3 44Z" fill="#7ed321" />
              <path d="M6 42C22 30 38 20 54 10" stroke="#e8f9c8" strokeWidth="1.5" fill="none" />
              <path d="M30 48C32 33 46 23 68 26C66 40 52 50 30 48Z" fill="#4eae27" />
            </svg>
          </div>
        </Container>
      </section>

      {/* Quick links */}
      <section className="relative z-10 bg-white py-6 sm:py-7">
        <Container>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {quickLinks.map((item) => (
              <a
                key={item.title}
                href={item.link}
                className="group flex min-h-[104px] items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-emerald-300 hover:shadow-lg"
              >
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#e4f9d8] text-emerald-700 transition group-hover:bg-[#d4f5c3]">
                  <item.icon className="h-7 w-7" />
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="font-extrabold text-slate-950">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-sm leading-5 text-slate-600">
                    {item.description}
                  </p>
                </div>

                <ArrowRight className="h-5 w-5 shrink-0 text-green-800 transition group-hover:translate-x-1" />
              </a>
            ))}
          </div>
        </Container>
      </section>

      {/* How CleanCity works */}
      <section className="relative overflow-hidden bg-white py-12 sm:py-16">
        <div className="pointer-events-none absolute -bottom-16 -left-20 h-56 w-56 rounded-full bg-green-100/60 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -right-20 h-56 w-56 rounded-full bg-emerald-100/60 blur-3xl" />

        <Container className="relative">
          <SectionTitle description="A simple and effective process for a cleaner city.">
            How <span className="text-[#166534]">CleanCity</span> Works
          </SectionTitle>

          <div className="relative mt-10 grid gap-9 sm:grid-cols-2 lg:grid-cols-4">
            {process.map((item, index) => (
              <div key={item.title} className="relative text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#e1f9d5] text-emerald-700">
                  <item.icon className="h-8 w-8" />
                </div>

                <h3 className="mt-4 text-lg font-extrabold text-slate-950">
                  {item.title}
                </h3>

                <p className="mx-auto mt-2 max-w-[220px] text-sm leading-6 text-slate-600">
                  {item.description}
                </p>

                {index < process.length - 1 && (
                  <ArrowRight className="absolute -right-5 top-5 hidden h-6 w-6 text-green-700 lg:block" />
                )}
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Mission */}
      <section className="bg-[#f6faf5] py-14 sm:py-16">
        <Container>
          <SectionTitle description="Small actions can make a lasting difference.">
            A Cleaner City Starts With Us
          </SectionTitle>

          <div className="mx-auto mt-9 grid max-w-5xl gap-5 sm:grid-cols-3">
            <article className="rounded-2xl border border-emerald-100 bg-white p-6 text-center shadow-sm">
              <ClipboardList className="mx-auto h-9 w-9 text-emerald-700" />
              <h3 className="mt-4 font-bold text-slate-900">
                Easy Reporting
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Submit waste complaints and share details about your area.
              </p>
            </article>

            <article className="rounded-2xl border border-emerald-100 bg-white p-6 text-center shadow-sm">
              <MapPin className="mx-auto h-9 w-9 text-emerald-700" />
              <h3 className="mt-4 font-bold text-slate-900">
                Clear Tracking
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Follow the progress of your collection requests.
              </p>
            </article>

            <article className="rounded-2xl border border-emerald-100 bg-white p-6 text-center shadow-sm">
              <Recycle className="mx-auto h-9 w-9 text-emerald-700" />
              <h3 className="mt-4 font-bold text-slate-900">
                Sustainable Living
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Support responsible waste collection and recycling.
              </p>
            </article>
          </div>
        </Container>
      </section>

      {/* Services */}
      <section className="bg-white py-14 sm:py-16">
        <Container>
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-emerald-700">
                What we offer
              </p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
                Everything You Need for a Cleaner City
              </h2>
              <p className="mt-4 leading-7 text-slate-600">
                Simple tools for reporting waste, tracking collections and
                finding useful environmental resources.
              </p>
            </div>

            <Button to="/services" variant="secondary">
              Explore Services
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>

          <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((service) => (
              <article
                key={service.number}
                className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 transition duration-200 hover:-translate-y-1 hover:border-emerald-300 hover:shadow-xl"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <service.icon className="h-6 w-6" />
                  </div>
                  <span className="text-sm font-bold text-slate-300">
                    {service.number}
                  </span>
                </div>

                <h3 className="mt-5 text-lg font-bold text-slate-900">
                  {service.title}
                </h3>

                <p className="mt-3 flex-1 text-sm leading-7 text-slate-600">
                  {service.description}
                </p>

                <a
                  href={service.link}
                  className="mt-5 inline-flex items-center font-semibold text-emerald-700 hover:text-emerald-900"
                >
                  Learn more
                  <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                </a>
              </article>
            ))}
          </div>
        </Container>
      </section>

      {/* Call to action */}
      <section className="px-4 pb-14 sm:px-6 sm:pb-16 lg:px-8">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-[#14532d] px-6 py-12 sm:px-12 sm:py-14 lg:px-16">
          <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[40px] border-white/5" />
          <div className="pointer-events-none absolute -bottom-32 right-1/3 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl" />

          <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-sm font-medium text-emerald-100">
                <Sparkles className="h-4 w-4" />
                Join the cleaner city movement
              </div>

              <h2 className="mt-5 text-3xl font-extrabold leading-tight text-white sm:text-4xl">
                A Cleaner Neighbourhood Starts With One Action
              </h2>

              <p className="mt-4 max-w-xl leading-7 text-emerald-100">
                Report a waste issue or explore collection information for
                your community through CleanCity.
              </p>
            </div>

            <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col">
              <Button to="/register" variant="light" size="lg">
                Get Started
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>

              <Button to="/contact" variant="outlineLight" size="lg">
                Contact Our Team
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer note */}
      <section className="border-t border-slate-100 py-6">
        <Container>
          <div className="flex flex-col items-center justify-between gap-3 text-center text-sm text-slate-500 sm:flex-row sm:text-left">
            <p>
              <span className="font-bold text-emerald-800">CleanCity</span>
              {' '}· Smart Tracking for Cleaner Streets
            </p>
            <p>Building cleaner communities, one step at a time.</p>
          </div>
        </Container>
      </section>
    </main>
  );
}