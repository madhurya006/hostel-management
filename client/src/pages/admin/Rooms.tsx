import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { alertError, api } from '../../api';
import { DataTable, FieldCard, PageTitle, ts } from '../../components/ui';
import { useApi } from '../../hooks';
import type { Room } from '../../types';

export function ManageRooms() {
  const { data, reload } = useApi<Room[]>('/admin/rooms');
  async function del(id: number) {
    if (!confirm('Do you want to delete')) return;
    try { await api(`/admin/rooms/${id}`, { method: 'DELETE' }); alert('Record has been deleted'); reload(); } catch (e) { alertError(e); }
  }
  return (
    <>
      <PageTitle title="Rooms Management" />
      <div className="container-fluid">
        <div className="row">
          <div className="col-12">
            <div className="card">
              <div className="card-body">
                <Link to="/admin/add-rooms"><button type="button" className="btn btn-block btn-md btn-success">Add New Room Details</button></Link>
                <hr />
                <div className="table-responsive">
                  <DataTable headers={['#', 'Room No.', 'Seater', 'Fees Per Month', 'Published On', 'Actions']}
                    rows={(data ?? []).map((r, i) => ({
                      key: r.id,
                      sort: [i + 1, r.room_no, r.seater, r.fees_per_month],
                      cells: [i + 1, r.room_no, r.seater, `$${r.fees_per_month}`, ts(r.created_at), (
                        <>
                          <Link to={`/admin/edit-room/${r.id}`} title="Edit"><i className="icon-note" /></Link>&nbsp;&nbsp;
                          <a href="#" title="Delete" onClick={(e) => { e.preventDefault(); del(r.id); }}><i className="icon-close" style={{ color: 'red' }} /></a>
                        </>
                      )],
                    }))} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

const SEATERS = ['Single Seater', 'Two Seater', 'Three Seater', 'Four Seater', 'Five Seater'];

/** add-rooms.php (no id) and edit-room.php (with id). */
export function RoomForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const existing = useApi<Room>(id ? `/admin/rooms/${id}` : null);
  const blank = { room_no: '', seater: '', fees_per_month: '' };
  const [f, setF] = useState(blank);
  const initial = existing.data ? { room_no: String(existing.data.room_no), seater: String(existing.data.seater), fees_per_month: String(existing.data.fees_per_month) } : blank;
  useEffect(() => { if (existing.data) setF(initial); }, [existing.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const body = { room_no: Number(f.room_no), seater: Number(f.seater), fees_per_month: Number(f.fees_per_month) };
    try {
      if (id) {
        await api(`/admin/rooms/${id}`, { method: 'PUT', body });
        alert('Room details has been updated');
        navigate('/admin/manage-rooms');
      } else {
        await api('/admin/rooms', { method: 'POST', body });
        alert('Room has been added');
        setF(blank);
      }
    } catch (err) {
      if ((err as Error).message.includes('already exists')) alert('Room already exist!'); else alertError(err);
    }
  }

  return (
    <>
      <PageTitle title={id ? 'Edit Room Details' : 'Add Rooms'} />
      <div className="container-fluid">
        <form onSubmit={onSubmit} onReset={(e) => { e.preventDefault(); setF(initial); }}>
          <div className="row">
            <FieldCard title="Room Number">
              {id ? <input type="text" value={f.room_no} className="form-control" disabled />
                : <input type="text" placeholder="Enter Room Number" className="form-control" value={f.room_no} onChange={set('room_no')} required />}
            </FieldCard>
            <FieldCard title="Seater" group="form-group mb-4">
              <select className="custom-select mr-sm-2" value={f.seater} onChange={set('seater')} required>
                {!id && <option value="">Select Seater...</option>}
                {SEATERS.map((s, i) => <option key={s} value={i + 1}>{s}</option>)}
              </select>
            </FieldCard>
            <FieldCard title="Total Fees">
              <input type="number" placeholder={id ? undefined : 'Enter Total Fees'} className="form-control" value={f.fees_per_month} onChange={set('fees_per_month')} required />
            </FieldCard>
          </div>
          <div className="form-actions">
            <div className="text-center">
              <button type="submit" className="btn btn-success">{id ? 'Update' : 'Insert'}</button>{' '}
              <button type="reset" className="btn btn-danger">Reset</button>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}
