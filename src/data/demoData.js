export const WASTE_TYPES = [
  'Household waste',
  'Recyclables',
  'Organic waste',
  'Construction debris',
  'Hazardous waste',
  'Illegal dumping'
];

export const faqs = [
  {
    q: 'How does waste reporting work?',
    a: 'Authenticated citizens can submit a complaint with a description, waste type and location. The complaint is stored in the CleanCity database.'
  },
  {
    q: 'Can I track a complaint?',
    a: 'Use the public tracking page with a valid complaint ID. Tracking shows database-backed status information when available.'
  },
  {
    q: 'What waste types are supported?',
    a: 'Household, recyclable, organic, construction, hazardous waste and illegal dumping are supported.'
  },
  {
    q: 'Are staff assignments and notifications live?',
    a: 'Complaint assignment and status workflow are available when configured. Notifications are not yet connected to a database-backed service.'
  }
];

export const guidelines = [
  { title: 'Separate recyclables', body: 'Keep clean paper, plastic, glass and metal apart from food waste.' },
  { title: 'Bag organic waste', body: 'Wrap kitchen and garden waste to reduce smell and pests.' },
  { title: 'Handle hazards safely', body: 'Never mix chemicals, batteries or medical waste with household bins.' },
  { title: 'Use set-out times', body: 'Place bins out on the approved collection schedule, not earlier.' }
];
