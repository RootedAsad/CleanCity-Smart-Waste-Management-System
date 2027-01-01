// Single source of truth for public navigation (used by Navbar, mobile menu and Footer).
export const mainNav = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  {
    label: 'Services',
    to: '/services',
    children: [
      { label: 'Waste Reporting', to: '/services#reporting', desc: 'Report missed or illegal waste' },
      { label: 'Collection Tracking', to: '/tracking', desc: 'Follow request status' },
      { label: 'Recycling Information', to: '/services#recycling', desc: 'Sort and recycle correctly' },
    ],
  },
  { label: 'Tracking', to: '/tracking' },
  { label: 'Schedule', to: '/schedule' },
  {
    label: 'Resources',
    to: '/resources',
    children: [
      { label: 'FAQs', to: '/resources#faqs', desc: 'Answers to common questions' },
      { label: 'Waste Management Guidelines', to: '/resources#guidelines', desc: 'Sorting and disposal tips' },
      { label: 'Announcements', to: '/resources#announcements', desc: 'Community notices' },
    ],
  },
  { label: 'Contact', to: '/contact' },
];

export const authNav = [
  { label: 'Login', to: '/login' },
  { label: 'Register', to: '/register' },
];

export const dashboardLinks = [
  { label: 'Citizen Dashboard', to: '/citizen' },
  { label: 'Admin Dashboard', to: '/admin' },
  { label: 'Staff Dashboard', to: '/staff' },
];
