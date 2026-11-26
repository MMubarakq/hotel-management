import { useState, useEffect } from 'react';
import API from '../api/axios';

const Rooms = () => {
  const [rooms, setRooms] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    roomNumber: '',
    type: 'single',
    price: '',
    floor: '',
    amenities: '',
    description: '',
    status: 'available',
  });

  const fetchRooms = async () => {
    try {
      const res = await API.get('/rooms');
      setRooms(res.data.rooms || res.data);
    } catch (err) {
      console.error('Failed to fetch rooms:', err);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await API.post('/rooms', {
        roomNumber: form.roomNumber,
        type: form.type,
        price: Number(form.price),
        floor: Number(form.floor),
        amenities: form.amenities
          ? form.amenities.split(',').map((a) => a.trim())
          : [],
        description: form.description,
        status: form.status,
      });
      setShowModal(false);
      setForm({
        roomNumber: '', type: 'single', price: '',
        floor: '', amenities: '', description: '', status: 'available',
      });
      fetchRooms();
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Failed to create room');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this room?')) {
      try {
        await API.delete(`/rooms/${id}`);
        fetchRooms();
      } catch (err) {
        console.error('Failed to delete room:', err);
      }
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await API.put(`/rooms/${id}`, { status });
      fetchRooms();
    } catch (err) {
      console.error('Failed to update room status:', err);
    }
  };

  const statusColors = {
    available: 'bg-green-100 text-green-800',
    occupied: 'bg-yellow-100 text-yellow-800',
    maintenance: 'bg-red-100 text-red-800',
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Rooms Management</h1>
        <button
          onClick={() => setShowModal(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md"
        >
          Add Room
        </button>
      </div>

      {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md">{error}</div>}

      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Room #</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Price/Night</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Floor</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amenities</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {rooms.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-6 py-4 text-center text-sm text-gray-500">
                  No rooms found
                </td>
              </tr>
            ) : (
              rooms.map((room) => (
                <tr key={room._id}>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{room.roomNumber}</td>
                  <td className="px-6 py-4 text-sm text-gray-500 capitalize">{room.type}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">${room.price}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{room.floor}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {room.amenities?.join(', ') || '-'}
                  </td>
                  <td className="px-6 py-4">
                    <select
                      value={room.status}
                      onChange={(e) => handleStatusChange(room._id, e.target.value)}
                      className={`text-xs font-medium px-2 py-1 rounded-md ${statusColors[room.status]}`}
                    >
                      <option value="available">Available</option>
                      <option value="occupied">Occupied</option>
                      <option value="maintenance">Maintenance</option>
                    </select>
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <button
                      onClick={() => handleDelete(room._id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-xl w-96">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Add New Room</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Room Number</label>
                <input type="text" name="roomNumber" value={form.roomNumber}
                  onChange={handleChange} required
                  className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 text-sm"/>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Type</label>
                <select name="type" value={form.type} onChange={handleChange} required
                  className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 text-sm">
                  <option value="single">Single</option>
                  <option value="double">Double</option>
                  <option value="suite">Suite</option>
                  <option value="deluxe">Deluxe</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Price per Night ($)</label>
                <input type="number" name="price" value={form.price}
                  onChange={handleChange} required min="1"
                  className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 text-sm"/>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Floor</label>
                <input type="number" name="floor" value={form.floor}
                  onChange={handleChange} required min="1"
                  className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 text-sm"/>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Amenities (comma separated)</label>
                <input type="text" name="amenities" value={form.amenities}
                  onChange={handleChange} placeholder="WiFi, TV, AC"
                  className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 text-sm"/>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Description</label>
                <input type="text" name="description" value={form.description}
                  onChange={handleChange} placeholder="Brief room description"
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
    </div>
  );
};

export default Rooms;