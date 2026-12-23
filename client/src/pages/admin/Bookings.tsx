import { useMemo, useState } from 'react';
import { alertError, api } from '../../api';
import { FieldCard, Notice, PageTitle } from '../../components/ui';
import { useApi } from '../../hooks';
import type { Meta, StudentRow } from '../../types';

const MONTHS = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
const blank = {
  room_id: '', stay_from: '', duration_months: '', food: '0', reg_no: '', emergency_contact: '', course_id: '',
  guardian_name: '', guardian_relation: '', guardian_contact: '',
  corr_address: '', corr_city: '', corr_pincode: '', same: false, perm_address: '', perm_city: '', perm_pincode: '',
};

/** bookings.php ("Book Hostel"). The student is looked up by registration number and must be registered first. */
export default function Bookings() {
  const meta = useApi<Meta>('/meta');
  const students = useApi<StudentRow[]>('/admin/students');
  const [f, setF] = useState(blank);
  const set = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value });

  const student = useMemo(() => students.data?.find((s) => s.reg_no.toLowerCase() === f.reg_no.trim().toLowerCase()), [students.data, f.reg_no]);
  const room = meta.data?.rooms.find((r) => String(r.id) === f.room_id);
  const foodFee = f.food === '1' ? meta.data?.food_fee_per_month ?? 0 : 0;
  const total = room && f.duration_months ? (room.fees_per_month + foodFee) * Number(f.duration_months) : '';

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!student) { alert('No registered student has this registration number. Use Register Student first.'); return; }
    const perm = f.same ? { perm_address: f.corr_address, perm_city: f.corr_city, perm_pincode: f.corr_pincode }
      : { perm_address: f.perm_address, perm_city: f.perm_city, perm_pincode: f.perm_pincode };
    try {
      await api('/admin/bookings', { method: 'POST', body: {
        student_id: student.id, room_id: Number(f.room_id), course_id: Number(f.course_id), food: f.food === '1',
        stay_from: f.stay_from, duration_months: Number(f.duration_months), emergency_contact: f.emergency_contact,
        guardian_name: f.guardian_name, guardian_relation: f.guardian_relation, guardian_contact: f.guardian_contact,
        corr_address: f.corr_address, corr_city: f.corr_city, corr_pincode: f.corr_pincode, ...perm,
      } });
      alert('Success: Booked!');
      setF(blank);
      students.reload(); meta.reload();
    } catch (err) { alertError(err); }
  }

  const text = (k: keyof typeof blank, placeholder: string, type = 'text', required = true) => (
    <input type={type} placeholder={placeholder} className="form-control" value={String(f[k])} onChange={set(k)} required={required} />
  );
  const shown = (v: string | undefined) => <input type="text" className="form-control" value={v ?? ''} readOnly placeholder="Filled from the registration number" />;

  return (
    <>
      <PageTitle title="Hostel Bookings" />
      <div className="container-fluid">
        <form onSubmit={onSubmit} onReset={(e) => { e.preventDefault(); setF(blank); }}>
          {student?.booking_id && (
            <Notice kind="primary" label="Info: ">You have already booked a hostel!</Notice>
          )}
          <div className="row">
            <FieldCard title="Room Number" group="form-group mb-4">
              <select className="custom-select mr-sm-2" id="room" value={f.room_id} onChange={set('room_id')} required>
                <option value="">Select...</option>
                {meta.data?.rooms.map((r) => <option key={r.id} value={r.id}> {r.room_no}</option>)}
              </select>
              {room && (
                <span id="room-availability-status" style={{ fontSize: 12 }}>
                  <span style={{ color: 'red' }}>{room.occupied > 0 ? `${room.occupied}. Seats already full.` : 'All Seats are Available'}</span>
                </span>
              )}
            </FieldCard>
            <FieldCard title="Start Date">{text('stay_from', '', 'date')}</FieldCard>
            <FieldCard title="Seater"><input type="text" id="seater" placeholder="Enter Seater No." className="form-control" value={room?.seater ?? ''} readOnly required /></FieldCard>
            <FieldCard title="Total Duration" group="form-group mb-4">
              <select className="custom-select mr-sm-2" id="duration" value={f.duration_months} onChange={set('duration_months')} required>
                <option value="">Choose...</option>
                {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m} Month</option>)}
              </select>
            </FieldCard>
            <div className="col-sm-12 col-md-6 col-lg-4">
              <div className="card">
                <div className="card-body">
                  <h4 className="card-title">Food Status</h4>
                  <div className="custom-control custom-radio">
                    <input type="radio" id="customRadio1" value="1" name="foodstatus" className="custom-control-input" checked={f.food === '1'} onChange={set('food')} />
                    <label className="custom-control-label" htmlFor="customRadio1">Required <code>Rs 2000 Per Month</code></label>
                  </div>
                  <div className="custom-control custom-radio">
                    <input type="radio" id="customRadio2" value="0" name="foodstatus" className="custom-control-input" checked={f.food === '0'} onChange={set('food')} />
                    <label className="custom-control-label" htmlFor="customRadio2">Not Required</label>
                  </div>
                </div>
              </div>
            </div>
            <FieldCard title="Total Fees Per Month"><input type="text" id="fpm" placeholder="Your total fees" className="form-control" value={room?.fees_per_month ?? ''} readOnly /></FieldCard>
            <FieldCard title="Total Amount"><input type="text" id="ta" placeholder="Total Amount here.." className="form-control" value={total} readOnly required /></FieldCard>
          </div>

          <h4 className="card-title mt-5">Student's Personal Information</h4>
          <div className="row">
            <FieldCard title="Registration Number" error={f.reg_no && students.data && !student ? 'Not registered yet. Use Register Student first.' : undefined}>
              {text('reg_no', 'Enter registration number')}
            </FieldCard>
            <FieldCard title="First Name">{shown(student?.first_name)}</FieldCard>
            <FieldCard title="Middle Name">{shown(student?.middle_name)}</FieldCard>
            <FieldCard title="Last Name">{shown(student?.last_name)}</FieldCard>
            <FieldCard title="Email">{shown(student?.email)}</FieldCard>
            <FieldCard title="Gender">{shown(student?.gender)}</FieldCard>
            <FieldCard title="Contact Number">{shown(student?.contact_no)}</FieldCard>
            <FieldCard title="Emergency Contact Number">{text('emergency_contact', 'Enter emergency contact number', 'number')}</FieldCard>
            <FieldCard title="Preferred Course" group="form-group mb-4">
              <select className="custom-select mr-sm-2" id="course" value={f.course_id} onChange={set('course_id')} required>
                <option value="">Please Select...</option>
                {meta.data?.courses.map((c) => <option key={c.id} value={c.id}>{c.full_name}&nbsp;&nbsp;({c.short_name})</option>)}
              </select>
            </FieldCard>
          </div>

          <h4 className="card-title mt-5">Guardian's Information</h4>
          <div className="row">
            <FieldCard title="Guardian Name">{text('guardian_name', "Enter Guardian's Name")}</FieldCard>
            <FieldCard title="Relation">{text('guardian_relation', "Student's Relation with Guardian")}</FieldCard>
            <FieldCard title="Contact Number">{text('guardian_contact', "Enter Guardian's Contact No.")}</FieldCard>
          </div>

          <h4 className="card-title mt-5">Current Address Information</h4>
          <div className="row">
            <FieldCard title="Address">{text('corr_address', 'Enter Address')}</FieldCard>
            <FieldCard title="City">{text('corr_city', 'Enter City Name')}</FieldCard>
            <FieldCard title="Postal Code">{text('corr_pincode', 'Enter Postal Code')}</FieldCard>
          </div>

          <h4 className="card-title mt-5">Permanent Address Information</h4>
          <div className="row">
            <div className="col-md-6">
              <div className="card">
                <div className="card-body">
                  <h6 className="card-subtitle"><code>Ignore this CHECK BOX if you have different permanent address</code> </h6>
                  <fieldset className="checkbox">
                    <label>
                      <input type="checkbox" checked={f.same} onChange={set('same')} /> My permanent address is same as above!
                    </label>
                  </fieldset>
                </div>
              </div>
            </div>
          </div>

          <h5 className="card-title mt-5">Please fill up the form "ONLY IF" you've different permanent address!</h5>
          <div className="row">
            <FieldCard title="Address">{f.same ? shown(f.corr_address) : text('perm_address', 'Enter Address')}</FieldCard>
            <FieldCard title="City">{f.same ? shown(f.corr_city) : text('perm_city', 'Enter City Name')}</FieldCard>
            <FieldCard title="Postal Code">{f.same ? shown(f.corr_pincode) : text('perm_pincode', 'Enter Postal Code')}</FieldCard>
          </div>

          <div className="form-actions">
            <div className="text-center">
              <button type="submit" className="btn btn-success">Submit</button>{' '}
              <button type="reset" className="btn btn-dark">Reset</button>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}
