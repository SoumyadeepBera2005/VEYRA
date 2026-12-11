import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarClock,
  Pill,
  PlusCircle,
  History,
  Settings,
  User,
  LogOut,
  Menu,
  X,
  Bell,
  Check,
  Clock,
  VolumeX,
  Stethoscope,
  FolderLock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useReminderNotifier } from '../hooks/useReminderNotifier';
import api from '../services/api';
import { formatTimeStr } from '../utils/formatters';
import { stopAlarmLoop } from '../utils/alarmSound';
import UpdatePromptModal from '../components/UpdatePromptModal';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/schedule', label: 'Schedule', icon: CalendarClock },
  { to: '/medicines', label: 'Medicines', icon: Pill },
  { to: '/medicines/add', label: 'Add Medicine', icon: PlusCircle },
  { to: '/history', label: 'History', icon: History },
  { to: '/appointments', label: 'Doctor Visits', icon: Stethoscope },
  { to: '/locker', label: 'Doc Locker', icon: FolderLock },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/profile', label: 'Profile', icon: User },
];

const MOBILE_BOTTOM_NAV = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/schedule', label: 'Schedule', icon: CalendarClock },
  { to: '/medicines/add', label: 'Add', icon: PlusCircle },
  { to: '/medicines', label: 'Medicines', icon: Pill },
  { to: '/history', label: 'History', icon: History },
];

export default function AppLayout() {
  const { user, settings, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { dueBanner, setDueBanner, snoozeDose, dismissAlarm } = useReminderNotifier(
    Boolean(user && settings?.notification_enabled)
  );

  const handleLogout = () => {
    stopAlarmLoop();
    logout();
    navigate('/login');
  };

  const handleBannerAction = async (status) => {
    if (!dueBanner) return;
    stopAlarmLoop();
    try {
      await api.post('/logs', {
        medicine_id: dueBanner.medicine_id,
        scheduled_at: dueBanner.scheduled_at,
        status,
      });
      setDueBanner(null);
      window.dispatchEvent(new CustomEvent('meditrack:refresh'));
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0F172A] overflow-x-hidden">
      <UpdatePromptModal />
      {/* Desktop / Tablet Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-4 py-3 flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center justify-center flex-1 min-w-0">
            <img
              src="/veyra-logo.jpg"
              alt="VEYRA — Better Care, Every Day."
              className="w-full max-w-[190px] h-auto object-contain"
            />
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors min-h-[44px] ${
                  isActive
                    ? 'bg-blue-50 text-[#2563EB]'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-[#0F172A]'
                }`
              }
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-100">
          <div className="flex items-center gap-3 mb-3 px-2">
            <div className="w-9 h-9 rounded-full bg-blue-100 text-[#2563EB] flex items-center justify-center font-semibold text-sm shrink-0">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">{user?.name}</p>
              <p className="text-xs text-slate-500 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition-colors min-h-[44px]"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Backdrop for tablet/mobile drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64 pb-20 md:pb-6">
        {/* Mobile & Tablet Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 flex items-center justify-between lg:hidden">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 min-w-[44px] min-h-[44px] flex items-center justify-center"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <img
              src="/veyra-logo.jpg"
              alt="VEYRA"
              className="h-12 w-auto object-contain"
            />
          </div>
          <div className="flex items-center gap-1">
            <NavLink
              to="/settings"
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 min-w-[44px] min-h-[44px] flex items-center justify-center"
              aria-label="Settings"
            >
              <Settings className="w-5 h-5" />
            </NavLink>
            <NavLink
              to="/profile"
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 min-w-[44px] min-h-[44px] flex items-center justify-center"
              aria-label="Profile"
            >
              <User className="w-5 h-5" />
            </NavLink>
          </div>
        </header>

        {/* Full-Screen / Prominent Alarm Ringing Modal */}
        {dueBanner && (
          <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl border-2 border-[#2563EB] shadow-2xl max-w-sm w-full p-6 text-center space-y-5">
              <div className="w-16 h-16 rounded-2xl bg-[#2563EB] text-white flex items-center justify-center mx-auto animate-bounce shadow-lg">
                <Bell className="w-8 h-8" />
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                  Medicine Alarm
                </p>
                <h2 className="text-xl font-bold text-[#0F172A] mt-1">
                  {dueBanner.medicine_name}
                </h2>
                <p className="text-sm font-medium text-slate-600 mt-1">
                  {dueBanner.dosage}
                  {dueBanner.instructions ? ` • ${dueBanner.instructions}` : ''}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Scheduled for {formatTimeStr(dueBanner.reminder_time, settings?.time_format)}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleBannerAction('TAKEN')}
                  className="col-span-2 py-3 px-4 rounded-xl bg-[#16A34A] text-white text-sm font-bold flex items-center justify-center gap-2 hover:bg-green-700 min-h-[48px]"
                >
                  <Check className="w-5 h-5" /> Mark as Taken
                </button>
                <button
                  type="button"
                  onClick={() => snoozeDose(dueBanner.occurrence_key, 10)}
                  className="py-2.5 px-3 rounded-xl bg-blue-50 border border-blue-200 text-[#2563EB] text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-blue-100 min-h-[44px]"
                >
                  <Clock className="w-4 h-4" /> Snooze 10m
                </button>
                <button
                  type="button"
                  onClick={() => handleBannerAction('SKIPPED')}
                  className="py-2.5 px-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold hover:bg-amber-100 min-h-[44px]"
                >
                  Skip Dose
                </button>
                <button
                  type="button"
                  onClick={() => dismissAlarm(dueBanner.occurrence_key)}
                  className="col-span-2 py-2.5 px-3 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-slate-200 min-h-[44px]"
                >
                  <VolumeX className="w-4 h-4" /> Stop Ringtone
                </button>
              </div>
            </div>
          </div>
        )}

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-5 lg:px-8 lg:py-7">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation (< 768px) */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 flex items-center justify-around px-1 py-1 md:hidden">
        {MOBILE_BOTTOM_NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center py-1.5 px-2 rounded-xl text-[11px] font-medium min-w-[52px] min-h-[44px] ${
                isActive ? 'text-[#2563EB]' : 'text-slate-500'
              }`
            }
          >
            <Icon className="w-5 h-5 mb-0.5" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
