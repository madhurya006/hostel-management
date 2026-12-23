import { useState } from 'react';
import { alertError, api } from '../../api';
import { PageTitle } from '../../components/ui';
import { useApi } from '../../hooks';

const empty = { type: 'enquiry', category: 'househelp', description: '' };

export default function StudentEnquiryComplaint() {
  const me = useApi<{ reg_no: string }>('/student/profile');
  const [f, setF] = useState(empty);
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      // an enquiry has no complaint type, so it is filed under "other"
      await api('/student/tickets', { method: 'POST', body: { ...f, category: f.type === 'complaint' ? f.category : 'other' } });
      alert('Enquiry/Complaint submitted successfully!');
      setF(empty);
    } catch (err) { alertError(err); }
  }

  return (
    <>
      <PageTitle title="Enquiry/Complaint Form" />
      <div className="container-fluid">
        <div className="card">
          <div className="card-body">
            <form onSubmit={onSubmit} onReset={() => setF(empty)}>
              <div className="form-group">
                <label htmlFor="type">Type:</label>
                <select id="type" className="form-control" required value={f.type} onChange={set('type')}>
                  <option value="enquiry">Enquiry</option>
                  <option value="complaint">Complaint</option>
                </select>
              </div>
              <div className="form-group" id="regNoField">
                <label htmlFor="regNo">Registration Number:</label>
                <input type="text" id="regNo" className="form-control" value={me.data?.reg_no ?? ''} readOnly />
              </div>
              {f.type === 'complaint' && (
                <div className="form-group" id="complaintTypeField">
                  <label htmlFor="complaintType">Complaint Type:</label>
                  <select id="complaintType" className="form-control" required value={f.category} onChange={set('category')}>
                    <option value="househelp">House Help</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="food">Food</option>
                    <option value="staff">Staff</option>
                    <option value="room_related">Room Related</option>
                  </select>
                </div>
              )}
              <div className="form-group">
                <label htmlFor="description">Description:</label>
                <textarea id="description" className="form-control" rows={4} required value={f.description} onChange={set('description')} />
              </div>
              <button type="submit" className="btn btn-primary">Submit</button>{' '}
              <button type="reset" className="btn btn-secondary">Reset</button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
