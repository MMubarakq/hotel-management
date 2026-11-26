import { useState, useEffect } from 'react';
import API from '../api/axios';
import { useAuth } from '../context/AuthContext';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalRooms: 0,
    availableRooms: 0,
    totalBookings: 0,
    activeGuests: 0,
    revenue: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [roomsRes, bookingsRes, guestsRes, invoicesRes] = await Promise.all([
          API.get('/rooms'),
          API.get('/bookings'),
          API.get('/guests'),
          API.get('/billing'),
        ]);

        const rooms = roomsRes.data.rooms || roomsRes.data;
        const invoices = invoicesRes.data.invoices || invoicesRes.data;

        setStats({
          totalRooms: roomsRes.data.pagination?.total || rooms.length,
          availableRooms: rooms.filter(r => r.status === 'available').length,
          totalBookings: bookingsRes.data.pagination?.total || 0,
          activeGuests: guestsRes.data.pagination?.total || 0,
          revenue: invoices.reduce((sum, inv) => sum + (inv.amountPaid || 0), 0),
        });
      } catch (err) {
        console.error('Failed to fetch stats:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const statCards = [
    {
      label: 'Total Rooms',
      value: stats.totalRooms,
      sub: `${stats.availableRooms} available`,
      color: 'bg-indigo-500',
      icon: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
      )
    },
    {
      label: 'Total Bookings',
      value: stats.totalBookings,
      sub: 'All time',
      color: 'bg-green-500',
      icon: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      )
    },
    {
      label: 'Total Guests',
      value: stats.activeGuests,
      sub: 'Registered',
      color: 'bg-yellow-500',
      icon: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
      )
    },
    {
      label: 'Total Revenue',
      value: `$${stats.revenue.toLocaleString()}`,
      sub: 'Amount collected',
      color: 'bg-red-500',
      icon: (
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      )
    },
  ];

  if (loading) return <div className="text-center py-10 text-gray-500">Loading dashboard...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Dashboard</h1>
      <p className="text-gray-600 mb-8">Welcome back, {user?.name}! 👋</p>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => (
          <div key={card.label} className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className={`flex-shrink-0 ${card.color} rounded-md p-3`}>
                  <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    {card.icon}
                  </svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dt className="text-sm font-medium text-gray-500 truncate">{card.label}</dt>
                  <dd className="text-2xl font-bold text-gray-900">{card.value}</dd>
                  <dd className="text-xs text-gray-400 mt-1">{card.sub}</dd>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick info */}
      <div className="mt-8 bg-white shadow rounded-lg p-6">
        <h2 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { label: 'Add Room', href: '/rooms' },
            { label: 'New Booking', href: '/bookings' },
            { label: 'Check In Guest', href: '/guests' },
            { label: 'Create Invoice', href: '/billing' },
          ].map((action) => (
            <a key={action.label} href={action.href}
              className="text-center py-3 px-4 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-medium rounded-lg text-sm transition">
              {action.label}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;