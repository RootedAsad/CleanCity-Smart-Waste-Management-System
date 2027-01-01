import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import Container, { PageHeader } from '../../components/ui/Container.jsx';
import { SectionHeading } from '../../components/ui/Cards.jsx';
import { faqs, guidelines } from '../../data/demoData.js';

function Faq({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="card">
      <h3><button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between gap-3 p-4 text-left font-semibold">
        {q}<ChevronDown className={`h-5 w-5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button></h3>
      {open && <p className="px-4 pb-4 text-sm">{a}</p>}
    </div>
  );
}

export default function ResourcesPage() {
  return (
    <>
      <PageHeader title="Resources and FAQs" subtitle="Guidance, answers and community notices." />
      <Container className="space-y-16 py-12">
        <section id="faqs" className="scroll-mt-24"><SectionHeading title="Frequently Asked Questions" /><div className="mx-auto max-w-3xl space-y-3">{faqs.map((f) => <Faq key={f.q} {...f} />)}</div></section>
        <section id="guidelines" className="scroll-mt-24"><SectionHeading title="Waste Management Guidelines" />
          <div className="grid gap-4 sm:grid-cols-2">{guidelines.map((g) => <div key={g.title} className="card p-5"><h3 className="font-semibold">{g.title}</h3><p className="mt-1 text-sm">{g.body}</p></div>)}</div></section>
      </Container>
    </>
  );
}
