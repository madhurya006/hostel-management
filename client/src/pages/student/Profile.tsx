import { useEffect, useState } from 'react';
import { alertError, api } from '../../api';
import { useAuth } from '../../auth';
import { FieldCard, PageTitle, ts } from '../../components/ui';
import { useApi } from '../../hooks';
import type { User } from '../../types';

interface Profile { reg_no: string; first_name: string; middle_name: string; last_name: string; gender: string; contact_no: string; email: string; created_at: string; updated_at: string }

export default function StudentProfile() {
  const { setUser } = useAuth();
  const { data, reload } = useApi<Profile>('/student/profile');
  const [f, setF] = useState<Profile | null>(null);
  useEffect(() => { if (data) setF(data); }, [data]);
  const set = (k: keyof Profile) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((v) => v && { ...v, [k]: e.target.value });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!f) return;
    try {
      const r = await api<{ user: User }>('/student/profile', { method: 'PUT', body: {
        first_name: f.first_name, middle_name: f.middle_name, last_name: f.last_name, gender: f.gender, contact_no: f.contact_no } });
      setUser(r.user);
      alert('Profile updated Succssfully');
      reload();
    } catch (err) { alertError(err); }
  }

  return (
    <>
      <PageTitle title="My Profile" />
      <div className="container-fluid">
        {f && (
          <>
            <div className="row">
              <FieldCard col="col-md-6" title="Last Updated On"><input type="text" value={ts(f.updated_at)} className="form-control" readOnly /></FieldCard>
              <FieldCard col="col-md-6" title="Registration Number"><input type="text" className="form-control" value={f.reg_no} readOnly /></FieldCard>
            </div>
            <form name="registration" onSubmit={onSubmit}>
              <div className="row">
                <FieldCard title="First Name"><input type="text" className="form-control" value={f.first_name} onChange={set('first_name')} required /></FieldCard>
                <FieldCard title="Middle Name"><input type="text" className="form-control" value={f.middle_name} onChange={set('middle_name')} /></FieldCard>
                <FieldCard title="Last Name"><input type="text" className="form-control" value={f.last_name} onChange={set('last_name')} required /></FieldCard>
                <FieldCard title="Gender" group="form-group mb-4">
                  <select className="custom-select mr-sm-2" value={f.gender} onChange={set('gender')}>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Others</option>
                  </select>
                </FieldCard>
                <FieldCard title="Email Address"><input type="email" className="form-control" value={f.email} readOnly /></FieldCard>
                <FieldCard title="Contact Number"><input type="text" maxLength={10} className="form-control" value={f.contact_no} onChange={set('contact_no')} required /></FieldCard>
              </div>
              <div className="form-actions">
                <div className="text-center">
                  <button type="submit" className="btn btn-success">Make Changes</button>
                </div>
              </div>
            </form>
          </>
        )}
      </div>
    </>
  );
}
