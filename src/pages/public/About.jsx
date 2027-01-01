import { Target, Eye, ShieldCheck, Recycle, Users2, GraduationCap } from 'lucide-react';
import Container, { PageHeader } from '../../components/ui/Container.jsx';
import { SectionHeading, FeatureCard } from '../../components/ui/Cards.jsx';
import Button from '../../components/ui/Button.jsx';

export default function About() {
  return (
    <>
      <PageHeader title="About CleanCity" subtitle="CleanCity: A Waste Management and Collection Tracking System, a Final Year Project built to make waste reporting and collection easier to follow." />
      <Container className="grid gap-5 py-14 md:grid-cols-2">
        <FeatureCard icon={Target} title="Our Mission" text="Give citizens, administrators and collection staff one shared place to report waste, assign work and follow each request through to closure." />
        <FeatureCard icon={Eye} title="Our Vision" text="Cleaner streets through transparent collection workflows and well-informed communities. Smart Tracking for Cleaner Streets." />
      </Container>
      <section className="bg-white py-14">
        <Container>
          <SectionHeading title="What We Value" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <FeatureCard icon={Recycle} title="Sustainability" text="Recycling and correct sorting are first-class parts of the experience." />
            <FeatureCard icon={Users2} title="Accessibility" text="Clear contrast, keyboard support and responsive layouts for every device." />
            <FeatureCard icon={GraduationCap} title="Learning" text="Clean code that students can read, extend and connect to a backend." />
          </div>
        </Container>
      </section>
      <Container className="py-14">
        <SectionHeading title="Project Scope" subtitle="Step 1 delivers the complete frontend foundation. A backend, database, authentication, real-time tracking and AI features are planned for later steps." />
        <div className="text-center"><Button to="/contact" variant="secondary">Get in touch</Button></div>
      </Container>
    </>
  );
}
