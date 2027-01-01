import { Trash2, MapPinned, Recycle, Check } from 'lucide-react';
import Container, { PageHeader } from '../../components/ui/Container.jsx';
import Button from '../../components/ui/Button.jsx';
import { WASTE_TYPES } from '../../data/demoData.js';

const Block = ({ id, icon: Icon, title, text, points, cta }) => (
  <section id={id} className="scroll-mt-24 card p-6 sm:p-8">
    <span className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-brand-light text-brand-dark"><Icon className="h-6 w-6" aria-hidden="true" /></span>
    <h2 className="text-xl font-bold sm:text-2xl">{title}</h2>
    <p className="mt-2 max-w-2xl">{text}</p>
    <ul className="mt-4 grid gap-2 sm:grid-cols-2">
      {points.map((p) => <li key={p} className="flex items-start gap-2 text-sm"><Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />{p}</li>)}
    </ul>
    {cta && <div className="mt-6">{cta}</div>}
  </section>
);

export default function Services() {
  return (
    <>
      <PageHeader title="Waste Management Services" subtitle="Reporting, tracking and recycling information in one place." />
      <Container className="space-y-6 py-12">
        <Block id="reporting" icon={Trash2} title="Waste Reporting" text="Tell us about waste that needs attention. The report form collects the details a crew needs."
        points={WASTE_TYPES} cta={<Button to="/citizen/report">Open report form</Button>} />
        <Block id="tracking" icon={MapPinned} title="Collection Tracking" text="Tracked complaints show their saved status as the backend workflow progresses."
          points={['Reported', 'Assigned', 'In Progress', 'Collected', 'Closed']} cta={<Button to="/tracking" variant="secondary">Go to tracking</Button>} />
        <Block id="recycling" icon={Recycle} title="Recycling Information" text="Sorting waste correctly keeps recyclables out of landfill."
          points={['Rinse plastic, metal and glass containers', 'Flatten cardboard and keep it dry', 'Keep food waste out of recycling', 'Take batteries and electronics to drop-off points']}
          cta={<Button to="/resources#guidelines" variant="secondary">Read guidelines</Button>} />
      </Container>
    </>
  );
}
