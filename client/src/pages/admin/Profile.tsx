import { useEffect, useState } from 'react';
import { alertError, api } from '../../api';
import { FieldCard, PageTitle, ts } from '../../components/ui';
import { useApi } from '../../hooks';

interface P { username: string; email: string; created_at: string; updated_at: string }

export default function AdminProfile() {
  const { data, reload } = useApi<P>('/admin/profile');
  const [email, setEmail] = useState('');
  useEffect(() => { if (data) setEmail(data.email); }, [data]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api('/admin/profile', { method: 'PUT', body: { email } });
      alert('Email id has been successfully updated');
      reload();
    } catch (err) { alertError(err); }
  }

  return (
    <>
      <PageTitle title="My Profile">
        <h6 className="card-subtitle"><code>You cannot make changes in username and registered date!</code> </h6>
      </PageTitle>
      <div className="container-fluid">
        <form onSubmit={onSubmit} onReset={() => setEmail(data?.email ?? '')}>
          {data && (
            <div className="row">
              <FieldCard title="Username"><input type="text" value={data.username} disabled className="form-control" /></FieldCard>
              <FieldCard title="Email ID"><input type="email" className="form-control" value={email} onChange={(e) => setEmail(e.target.value)} required /></FieldCard>
              <FieldCard title="Registered Account On"><input type="text" className="form-control" value={ts(data.created_at)} disabled /></FieldCard>
              <h6 className="card-subtitle"><code>Last Updated On: </code> {ts(data.updated_at)} </h6>
            </div>
          )}
          <div className="form-actions">
            <div className="text-center">
              <button type="submit" className="btn btn-success">Make Changes</button>{' '}
              <button type="reset" className="btn btn-danger">Reset</button>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}
