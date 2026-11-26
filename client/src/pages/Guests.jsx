import { useState, useEffect } from 'react';
import API from '../api/axios';

const Guests = () => {
  const [guests, setGuests] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [showCheckOutModal, setShowCheckOutModal] = useState(false);
  const [selectedGuest, setSelectedGuest] = useState(null);
  const [error, setError] = useState('');
  const [checkInBookingId, setCheckInBookingId] = useState('');
  const [checkOutBookingId, setCheckOutBookingId] = useState('');
  const [form, setForm] = useState({
    phone: '',
    address: '',
    idType: 'national_id',
    idNumber: '',
    nationality: ''
  });

  const fetchGuests = async () => {
    try {
      const res = await API.get('/guests');
      setGuests(res.data.guests || res.data);
    } catch (err) {
      console.error('Failed to fetch guests:', err);
    }
  };

  const fetchBookings = async () => {
    try {
      const res = await API.get('/bookings');
      setBookings(res.data.bookings || res.data);
    } catch (err) {
      console.error('Failed to fetch bookings:', err);
    }
  };

  useEffect(() => {
    fetchGuests();
    fetchBookings();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await API.post('/guests', form);
      setShowModal(false);
      setForm({ phone: '', address: '', idType: 'national_id', idNumber: '', nationality: '' });
      fetchGuests();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create guest profile');
    }
  };

  const handleCheckIn = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await API.put('/guests/checkin', { bookingId: checkInBookingId });
      setShowCheckInModal(false);
      setCheckInBookingId('');
      fetchGuests();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to check in guest');
    }
  };

  const handleCheckOut = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await API.put('/guests/checkout', { bookingId: checkOutBookingId });
      setShowCheckOutModal(false);
      setCheckOutBookingId('');
      fetchGuests();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to check out guest');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this guest?')) {
      try {
        await API.delete(`/guests/${id}`);
        fetchGuests();
      } catch (err) {
        console.error('Failed to delete guest:', err);
      }
    }
  };

  const statusColors = {
    reserved: 'bg-yellow-100 text-yellow-800',
    'checked-in': 'bg-green-100 text-green-800',
    'checked-out': 'bg-gray-100 text-gray-800',
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Guests Management</h1>
        <div className="flex gap-3">
          <button onClick={() => setShowCheckInModal(true)}
            className="bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded-md text-sm">
            Check In
          </button>
          <button onClick={() => setShowCheckOutModal(true)}
            className="bg-orange-500 hover:bg-orange-600 text-white font-medium py-2 px-4 rounded-md text-sm">
            Check Out
          </button>
          <button onClick={() => setShowModal(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md text-sm">
            Add Guest Profile
          </button>
        </div>
      </div>

      {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md">{error}</div>}

      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Phone</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID Type</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID Number</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {guests.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-6 py-4 text-center text-sm text-gray-500">
                  No guests found
                </td>
              </tr>
            ) : (
              guests.map((guest) => (
                <tr key={guest._id}>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">
                    {guest.user?.name || 'N/A'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {guest.user?.email || 'N/A'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">{guest.phone}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{guest.idType || '-'}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{guest.idNumber || '-'}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusColors[guest.status] || 'bg-gray-100 text-gray-800'}`}>
                      {guest.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <button onClick={() => handleDelete(guest._id)}
                      className="text-red-600 hover:text-red-900">
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add Guest Profile Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-xl w-96">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Add Guest Profile</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Phone</label>
                <input type="tel" name="phone" value={form.phone} onChange={handleChange} required
                  className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 text-sm"/>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Address</label>
                <input type="text" name="address" value={form.address} onChange={handleChange}
                  className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 text-sm"/>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">ID Type</label>
                <select name="idType" value={form.idType} onChange={handleChange} required
                  className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 text-sm">
                  <option value="national_id">National ID</option>
                  <option value="passport">Passport</option>
                  <option value="drivers_license">Driver's License</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">ID Number</label>
                <input type="text" name="idNumber" value={form.idNumber} onChange={handleChange} required
                  className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 text-sm"/>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Nationality</label>
                <input type="text" name="nationality" value={form.nationality} onChange={handleChange}
                  className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 text-sm"/>
              </div>
              {error && <p className="text-red-500 text-sm">{error}</p>}
              <div className="flex justify-end space-x-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)}
                  className="bg-gray-200 text-gray-800 py-2 px-4 rounded-md text-sm">Cancel</button>
                <button type="submit"
                  className="bg-indigo-600 text-white py-2 px-4 rounded-md text-sm">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Check In Modal */}
      {showCheckInModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-xl w-96">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Check In Guest</h3>
            <form onSubmit={handleCheckIn} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Select Booking</label>
                <select value={checkInBookingId} onChange={(e) => setCheckInBookingId(e.target.value)} required
                  className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 text-sm">
                  <option value="">Select booking</option>
                  {bookings
                    .filter(b => b.status === 'confirmed' || b.status === 'pending')
                    .map(b => (
                      <option key={b._id} value={b._id}>
                        {b.guest?.name} - Room {b.room?.roomNumber} ({new Date(b.checkIn).toLocaleDateString()})
                      </option>
                    ))}
                </select>
              </div>
              {error && <p className="text-red-500 text-sm">{error}</p>}
              <div className="flex justify-end space-x-3 pt-2">
                <button type="button" onClick={() => setShowCheckInModal(false)}
                  className="bg-gray-200 text-gray-800 py-2 px-4 rounded-md text-sm">Cancel</button>
                <button type="submit"
                  className="bg-green-600 text-white py-2 px-4 rounded-md text-sm">Check In</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Check Out Modal */}
      {showCheckOutModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-xl w-96">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Check Out Guest</h3>
            <form onSubmit={handleCheckOut} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Select Booking</label>
                <select value={checkOutBookingId} onChange={(e) => setCheckOutBookingId(e.target.value)} required
                  className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 text-sm">
                  <option value="">Select booking</option>
                  {bookings
                    .filter(b => b.status === 'checked-in')
                    .map(b => (
                      <option key={b._id} value={b._id}>
                        {b.guest?.name} - Room {b.room?.roomNumber}
                      </option>
                    ))}
                </select>
              </div>
              {error && <p className="text-red-500 text-sm">{error}</p>}
              <div className="flex justify-end space-x-3 pt-2">
                <button type="button" onClick={() => setShowCheckOutModal(false)}
                  className="bg-gray-200 text-gray-800 py-2 px-4 rounded-md text-sm">Cancel</button>
                <button type="submit"
                  className="bg-orange-500 text-white py-2 px-4 rounded-md text-sm">Check Out</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Guests;