import Container from '../../components/ui/Container.jsx';
import Button from '../../components/ui/Button.jsx';

export default function NotFound() {
  return (
    <Container className="py-24 text-center">
      <p className="text-5xl font-extrabold text-brand">404</p>
      <h1 className="mt-3 text-2xl font-bold">Page not found</h1>
      <p className="mt-2">The page you are looking for does not exist.</p>
      <div className="mt-6"><Button to="/">Back to home</Button></div>
    </Container>
  );
}
