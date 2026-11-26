import { useState, useEffect } from 'react';
import API from '../api/axios';

const Billing = () => {
  const [invoices, setInvoices] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    bookingId: '',
    paymentMethod: 'cash',
    tax: 0,
    amountPaid: 0,
    notes: ''
  });
  const [payForm, setPayForm] = useState({
    amountPaid: '',
    paymentMethod: 'cash'
  });

  const fetchInvoices = async () => {
    try {
      const res = await API.get('/billing');
      setInvoices(res.data.invoices || res.data);
    } catch (err) {
      console.error('Failed to fetch invoices:', err);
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
    fetchInvoices();
    fetchBookings();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handlePayChange = (e) => {
    setPayForm({ ...payForm, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await API.post('/billing', {
        bookingId: form.bookingId,
        paymentMethod: form.paymentMethod,
        tax: Number(form.tax),
        amountPaid: Number(form.amountPaid),
        notes: form.notes
      });
      setShowCreateModal(false);
      setForm({ bookingId: '', paymentMethod: 'cash', tax: 0, amountPaid: 0, notes: '' });
      fetchInvoices();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create invoice');
    }
  };

  const handlePayment = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await API.put(`/billing/${selectedInvoice._id}/pay`, {
        amountPaid: Number(payForm.amountPaid),
        paymentMethod: payForm.paymentMethod
      });
      setShowPayModal(false);
      setPayForm({ amountPaid: '', paymentMethod: 'cash' });
      fetchInvoices();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to process payment');
    }
  };

  const statusColors = {
    unpaid: 'bg-red-100 text-red-800',
    paid: 'bg-green-100 text-green-800',
    partial: 'bg-yellow-100 text-yellow-800',
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Billing Management</h1>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md"
        >
          Create Invoice
        </button>
      </div>

      {error && <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md">{error}</div>}

      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Invoice #</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Guest</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Paid</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Balance</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {invoices.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-6 py-4 text-center text-sm text-gray-500">No invoices found</td>
              </tr>
            ) : (
              invoices.map((invoice) => (
                <tr key={invoice._id}>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{invoice.invoiceNumber}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{invoice.guest?.name || 'N/A'}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">${invoice.totalAmount}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">${invoice.amountPaid}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">${invoice.balance}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusColors[invoice.paymentStatus]}`}>
                      {invoice.paymentStatus}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm">
                    {invoice.paymentStatus !== 'paid' && (
                      <button
                        onClick={() => { setSelectedInvoice(invoice); setShowPayModal(true); }}
                        className="text-indigo-600 hover:text-indigo-900"
                      >
                        Record Payment
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create Invoice Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-xl w-96">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Create Invoice</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Booking</label>
                <select name="bookingId" value={form.bookingId} onChange={handleChange} required
                  className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 text-sm">
                  <option value="">Select booking</option>
                  {bookings.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.guest?.name} - Room {b.room?.roomNumber}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Payment Method</label>
                <select name="paymentMethod" value={form.paymentMethod} onChange={handleChange}
                  className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 text-sm">
                  <option value="cash">Cash</option>
                  <option value="bank_transfer">Bank Transfer</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Tax (%)</label>
                <input type="number" name="tax" value={form.tax} onChange={handleChange} min="0"
                  className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 text-sm"/>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Initial Payment ($)</label>
                <input type="number" name="amountPaid" value={form.amountPaid} onChange={handleChange} min="0"
                  className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 text-sm"/>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Notes</label>
                <input type="text" name="notes" value={form.notes} onChange={handleChange}
                  className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 text-sm"/>
              </div>
              {error && <p className="text-red-500 text-sm">{error}</p>}
              <div className="flex justify-end space-x-3 pt-2">
                <button type="button" onClick={() => setShowCreateModal(false)}
                  className="bg-gray-200 text-gray-800 py-2 px-4 rounded-md text-sm">Cancel</button>
                <button type="submit"
                  className="bg-indigo-600 text-white py-2 px-4 rounded-md text-sm">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pay Modal */}
      {showPayModal && selectedInvoice && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-xl w-96">
            <h3 className="text-lg font-medium text-gray-900 mb-2">Record Payment</h3>
            <p className="text-sm text-gray-500 mb-4">Balance: ${selectedInvoice.balance}</p>
            <form onSubmit={handlePayment} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Amount Paid ($)</label>
                <input type="number" name="amountPaid" value={payForm.amountPaid} onChange={handlePayChange}
                  required min="1"
                  className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 text-sm"/>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Payment Method</label>
                <select name="paymentMethod" value={payForm.paymentMethod} onChange={handlePayChange}
                  className="mt-1 block w-full border border-gray-300 rounded-md py-2 px-3 text-sm">
                  <option value="cash">Cash</option>
                  <option value="bank_transfer">Bank Transfer</option>
                </select>
              </div>
              {error && <p className="text-red-500 text-sm">{error}</p>}
              <div className="flex justify-end space-x-3 pt-2">
                <button type="button" onClick={() => setShowPayModal(false)}
                  className="bg-gray-200 text-gray-800 py-2 px-4 rounded-md text-sm">Cancel</button>
                <button type="submit"
                  className="bg-green-600 text-white py-2 px-4 rounded-md text-sm">Record Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Billing;