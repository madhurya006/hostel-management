import { useState } from 'react';
import { api, ApiError } from '../api';
import { FieldCard, Notice, PageTitle, ts } from '../components/ui';
import { useApi } from '../hooks';

const empty = { current: '', next: '', confirm: '' };

/** student/acc-setting.php and admin/acc-setting.php: three password cards, message shown as an "Info" alert. */
export default function AccSetting({ admin }: { admin?: boolean }) {
  const profile = useApi<{ updated_at: string }>(admin ? '/admin/profile' : '/student/profile');
  const [f, setF] = useState(empty);
  const [msg, setMsg] = useState<string | null>(null);
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (f.next !== f.confirm) { alert(admin ? 'Password and Confirm Password does not match' : 'New Password and Confirmation Password does not match'); return; }
    try {
      await api(admin ? '/admin/password' : '/student/password', { method: 'PUT', body: { current_password: f.current, new_password: f.next } });
      setMsg(admin ? 'Password has been changed' : 'Password has been updated !!');
      setF(empty);
      profile.reload();
    } catch (err) {
      const wrong = err instanceof ApiError && err.fields.current_password;
      setMsg(wrong ? (admin ? 'Current Password does not match' : 'Old Password does not match !!') : (err as Error).message);
    }
  }

  const cards = (
    <div className="row">
      <FieldCard title="Current Password"><input type="password" className="form-control" value={f.current} onChange={set('current')} required autoComplete="current-password" /></FieldCard>
      <FieldCard title="New Password"><input type="password" className="form-control" value={f.next} onChange={set('next')} required autoComplete="new-password" /></FieldCard>
      <FieldCard title="Confirm Password"><input type="password" className="form-control" value={f.confirm} onChange={set('confirm')} required autoComplete="new-password" /></FieldCard>
      {admin && <h6 className="card-subtitle"><code>Last Updated On: </code> {ts(profile.data?.updated_at)} </h6>}
    </div>
  );

  if (admin) {
    return (
      <>
        <PageTitle title="Change Password">
          {msg && <Notice onClose={() => setMsg(null)}>{msg}</Notice>}
        </PageTitle>
        <div className="container-fluid">
          <form onSubmit={onSubmit} onReset={() => setF(empty)}>
            {cards}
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

  return (
    <div className="container-fluid">
      <div className="col-7 align-self-center">
        <h4 className="page-title text-truncate text-dark font-weight-medium mb-1">Account Settings - Change Password</h4>
      </div>
      <div className="row">
        <div className="col-md-6">
          <div className="card">
            <div className="card-body">
              <h6 className="card-subtitle">Last Updated On: <code>{ts(profile.data?.updated_at)}</code> </h6>
            </div>
          </div>
        </div>
      </div>
      {msg && <Notice kind="primary" label="Info: " onClose={() => setMsg(null)}>{msg}</Notice>}
      <form id="change-pwd" onSubmit={onSubmit} onReset={() => setF(empty)}>
        {cards}
        <div className="form-actions">
          <div className="text-center">
            <button type="submit" className="btn btn-success">Submit</button>{' '}
            <button type="reset" className="btn btn-dark">Reset</button>
          </div>
        </div>
      </form>
    </div>
  );
}
