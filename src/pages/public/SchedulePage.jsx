import Container, { PageHeader } from '../../components/ui/Container.jsx';
import { Alert, EmptyState } from '../../components/ui/Feedback.jsx';

export default function SchedulePage() {
  return (
    <>
      <PageHeader title="Collection Schedule" subtitle="Published collection schedules." />
      <Container className="py-12">
        <Alert type="info" title="Schedule service unavailable">No approved schedule records or schedule API are currently available.</Alert>
        <div className="mt-6"><EmptyState title="No published schedules" text="Check back when collection schedules are configured." /></div>
      </Container>
    </>
  );
}
