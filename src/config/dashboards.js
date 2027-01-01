import { LayoutDashboard, FilePlus2, ListChecks, MapPinned, CalendarDays, Bell, UserCog, ClipboardList, Users, CalendarCog, UserCheck, BarChart3, Sparkles, Settings, Truck, History, Clock } from 'lucide-react';

export const dashboards = {
  citizen: {
    title: 'Citizen Dashboard', base: '/citizen', user: 'Citizen',
    nav: [
      { label: 'Overview', to: '', icon: LayoutDashboard },
      { label: 'Report Waste', to: 'report', icon: FilePlus2 },
      { label: 'My Requests', to: 'requests', icon: ListChecks },
      { label: 'Track Status', to: 'track', icon: MapPinned },
      { label: 'Schedule', to: 'schedule', icon: CalendarDays },
      { label: 'Notifications', to: 'notifications', icon: Bell },
      { label: 'Profile Settings', to: 'profile', icon: UserCog },
    ],
  },
  admin: {
    title: 'Admin Dashboard', base: '/admin', user: 'Administrator',
    nav: [
      { label: 'Overview', to: '', icon: LayoutDashboard },
      { label: 'Waste Reports', to: 'reports', icon: ClipboardList },
      { label: 'Users', to: 'users', icon: Users },
      { label: 'Schedules', to: 'schedules', icon: CalendarCog },
      { label: 'Staff Assignment', to: 'assignment', icon: UserCheck },
      { label: 'Team Management', to: 'teams', icon: Users },
      { label: 'Reports & Charts', to: 'analytics', icon: BarChart3 },
      { label: 'AI Insights', to: 'insights', icon: Sparkles },
      { label: 'Settings', to: 'settings', icon: Settings },
    ],
  },
  staff: {
    title: 'Collection Staff Dashboard', base: '/staff', user: 'Collection Staff',
    nav: [
      { label: 'Assigned Collections', to: '', icon: Truck },
      { label: 'Collection Details', to: 'details', icon: MapPinned },
      { label: 'My Team', to: 'team', icon: Users },
      { label: 'History', to: 'history', icon: History },
      { label: 'Daily Schedule', to: 'schedule', icon: Clock },
    ],
  },
};
