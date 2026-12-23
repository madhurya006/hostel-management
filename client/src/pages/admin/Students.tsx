import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { alertError, api } from '../../api';
import { DataTable, FieldCard, Loading, PageTitle } from '../../components/ui';
import { useApi } from '../../hooks';
import type { Booking, StudentRow } from '../../types';
import { PersonRows, RegisteredRow, RoomRows, type Person } from '../BookingRows';

const fullName = (s: { first_name: string; middle_name: string; last_name: string }) => `${s.first_name} ${s.middle_name} ${s.last_name}`;
const delIcon = (title: string, onClick: () => void) => (
  <a href="#" title={title} onClick={(e) => { e.preventDefault(); onClick(); }}><i className="icon-close" style={{ color: 'red' }} /></a>
);

/** register-student.php */
export function RegisterStudent() {
  const blank = { reg_no: '', first_name: '', middle_name: '', last_name: '', gender: '', contact_no: '', email: '', password: '', cpassword: '' };
  const [f, setF] = useState(blank);
  const set = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (f.password !== f.cpassword) { alert('Password and Confirm Password does not match'); return; }
    if (!f.gender) { alert('Please choose a gender'); return; }
    const { cpassword: _c, ...body } = f;
    try {
      await api('/admin/students', { method: 'POST', body });
      alert('Student has been Registered!');
      setF(blank);
    } catch (err) { alertError(err); }
  }

  return (
    <>
      <PageTitle title="Student Registration Form" />
      <div className="container-fluid">
        <form name="registration" onSubmit={onSubmit} onReset={() => setF(blank)}>
          <div className="row">
            <FieldCard title="Registration Number"><input type="text" placeholder="Enter Registration Number" className="form-control" value={f.reg_no} onChange={set('reg_no')} required /></FieldCard>
            <FieldCard title="First Name"><input type="text" placeholder="Enter First Name" className="form-control" value={f.first_name} onChange={set('first_name')} required /></FieldCard>
            <FieldCard title="Middle Name"><input type="text" placeholder="Enter Middle Name" className="form-control" value={f.middle_name} onChange={set('middle_name')} /></FieldCard>
            <FieldCard title="Last Name"><input type="text" placeholder="Enter Middle Name" className="form-control" value={f.last_name} onChange={set('last_name')} required /></FieldCard>
            <FieldCard title="Gender" group="form-group mb-4">
              <select className="custom-select mr-sm-2" value={f.gender} onChange={set('gender')} required>
                <option value="">Choose...</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Others</option>
              </select>
            </FieldCard>
            <FieldCard title="Contact Number"><input type="number" placeholder="Your Contact" className="form-control" value={f.contact_no} onChange={set('contact_no')} required /></FieldCard>
            <FieldCard title="Email ID"><input type="email" placeholder="Your Email" className="form-control" value={f.email} onChange={set('email')} required /></FieldCard>
            <FieldCard title="Password"><input type="password" placeholder="Enter Password" className="form-control" value={f.password} onChange={set('password')} required autoComplete="new-password" /></FieldCard>
            <FieldCard title="Confirm Password"><input type="password" placeholder="Enter Confirmation Password" className="form-control" value={f.cpassword} onChange={set('cpassword')} required autoComplete="new-password" /></FieldCard>
          </div>
          <div className="form-actions">
            <div className="text-center">
              <button type="submit" className="btn btn-success">Register</button>{' '}
              <button type="reset" className="btn btn-danger">Reset</button>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}

function ListPage({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <>
      <PageTitle title={title} />
      <div className="container-fluid">
        <div className="row">
          <div className="col-12">
            <div className="card">
              <div className="card-body">
                <h6 className="card-subtitle">{subtitle}</h6>
                <div className="table-responsive">{children}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/** view-students-acc.php: every student account */
export function ViewStudentsAcc() {
  const { data, reload } = useApi<StudentRow[]>('/admin/students');
  async function del(id: number) {
    if (!confirm('Do you want to delete')) return;
    try { await api(`/admin/students/${id}`, { method: 'DELETE' }); alert('Record has been deleted'); reload(); } catch (e) { alertError(e); }
  }
  const rows = [...(data ?? [])].reverse(); // oldest first, like the PHP table
  return (
    <ListPage title="Student's Account" subtitle="Displaying all the registered student's account.">
      <DataTable headers={['#', 'Reg. No.', "Student's Name", 'Gender', 'Contact', 'Email', '']}
        rows={rows.map((s, i) => ({ key: s.id, cells: [i + 1, s.reg_no, fullName(s), s.gender, s.contact_no, s.email, delIcon('Delete Record', () => del(s.id))] }))} />
    </ListPage>
  );
}

/** manage-students.php: students who have a hostel booking */
export function ManageStudents() {
  const { data, reload } = useApi<StudentRow[]>('/admin/students');
  async function del(bookingId: number) {
    if (!confirm('Do you want to delete')) return;
    try { await api(`/admin/bookings/${bookingId}`, { method: 'DELETE' }); alert('Record has been deleted'); reload(); } catch (e) { alertError(e); }
  }
  const rows = [...(data ?? [])].reverse().filter((s) => s.booking_id);
  return (
    <ListPage title="Hostel Student Management" subtitle="Displaying all the registered students list.">
      <DataTable headers={['#', 'Reg. No.', "Student's Name", 'Room No.', 'Seater', 'Staying From', 'Contact', 'Actions']}
        rows={rows.map((s, i) => ({
          key: s.id,
          cells: [i + 1, s.reg_no, fullName(s), s.room_no ?? '', s.seater ?? '', s.stay_from ?? '', s.contact_no, (
            <>
              <Link to={`/admin/students-profile/${s.id}`} title="View Full Details"><i className="icon-size-fullscreen" /></Link>&nbsp;&nbsp;
              {delIcon('Delete Record', () => del(s.booking_id!))}
            </>
          )],
        }))} />
    </ListPage>
  );
}

/** students-profile.php */
export function StudentFullDetails() {
  const { id } = useParams();
  const { data, loading } = useApi<Person & { created_at: string; booking: Booking | null }>(`/admin/students/${id}`);
  return (
    <>
      <PageTitle title="Full Details" />
      <div className="container-fluid">
        <div className="row">
          <div className="col-12">
            <div className="card">
              <div className="card-body">
                <div className="table-responsive">
                  {loading || !data ? <Loading /> : (
                    <table id="zctb" className="table table-striped table-bordered no-wrap">
                      <tbody>
                        <RegisteredRow when={data.booking?.created_at ?? data.created_at} />
                        <PersonRows s={data} b={data.booking} />
                        {data.booking && <RoomRows b={data.booking} />}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

