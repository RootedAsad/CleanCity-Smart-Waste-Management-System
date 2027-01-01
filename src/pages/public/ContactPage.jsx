import { Mail, Phone, MapPin } from 'lucide-react';
import Container, { PageHeader } from '../../components/ui/Container.jsx';
import ContactForm from '../../components/forms/ContactForm.jsx';

const info = [
  { icon: Mail, label: 'Email', value: 'Contact method not configured' },
  { icon: Phone, label: 'Phone', value: 'Contact number not configured' },
  { icon: MapPin, label: 'Location', value: 'Location not configured' },
];

export default function ContactPage() {
  return (
    <>
      <PageHeader title="Contact CleanCity" subtitle="Contact information and submission status." />
      <Container className="grid gap-8 py-12 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2"><h2 className="mb-4 text-lg font-semibold">Send a message</h2><ContactForm /></div>
        <aside className="space-y-4">
          {info.map(({ icon: I, label, value }) => (
            <div key={label} className="card flex items-center gap-3 p-4"><I className="h-5 w-5 text-brand" aria-hidden="true" /><div><p className="text-xs text-slate-500">{label}</p><p className="text-sm font-medium text-heading">{value}</p></div></div>
          ))}
        </aside>
      </Container>
    </>
  );
}
