import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import type { User } from '../types';

/** Same markup as index.php (student) and admin/index.php (admin). */
function LoginPage({ admin }: { admin?: boolean }) {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [hideIcon, setHideIcon] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const body = admin ? { username: id, password } : { email: id, password };
      const r = await api<{ user: User }>(admin ? '/auth/admin/login' : '/auth/student/login', { method: 'POST', body });
      setUser(r.user);
      navigate(admin ? '/admin/dashboard' : '/student/dashboard', { replace: true });
    } catch (err) {
      // same browser alert as the PHP version; too many tries shows the API's message instead
      const msg = (err as Error).message;
      if (/too many/i.test(msg)) alert(msg);
      else alert(admin ? 'Invalid Username/Email or password' : 'Sorry, Invalid Username/Email or Password!');
    } finally { setBusy(false); }
  }

  return (
    <div className="main-wrapper">
      <div className="auth-wrapper d-flex no-block justify-content-center align-items-center position-relative"
        style={{ background: 'url(/assets/images/big/auth-bg.jpg) no-repeat center center' }}>
        <div className="auth-box row">
          <div className="col-lg-7 col-md-5 modal-bg-img"
            style={{ backgroundImage: `url(${admin ? '/assets/images/app/login-bg-admin.jpg' : '/assets/images/app/login-bg-student.jpg'})` }} />
          <div className="col-lg-5 col-md-7 bg-white">
            <div className="p-3">
              <div className="text-center">
                {admin
                  ? <img src="/assets/images/big/login_icon.png" alt="wrapkit" />
                  : !hideIcon && <img src="/assets/images/big/icon.png" alt="wrapkit" onError={() => setHideIcon(true)} />}
              </div>
              <h2 className="mt-3 text-center">{admin ? 'ADMIN LOGIN' : 'Student Login'}</h2>
              <form className="mt-4" onSubmit={onSubmit}>
                <div className="row">
                  <div className="col-lg-12">
                    <div className="form-group">
                      <label className="text-dark" htmlFor="uname">{admin ? 'Email or Username' : 'Email'}</label>
                      <input className="form-control" id="uname" type={admin ? 'text' : 'email'} autoComplete="username"
                        placeholder={admin ? 'Email or Username' : 'Enter your email'} required value={id} onChange={(e) => setId(e.target.value)} />
                    </div>
                  </div>
                  <div className="col-lg-12">
                    <div className="form-group">
                      <label className="text-dark" htmlFor="pwd">Password</label>
                      <input className="form-control" id="pwd" type="password" autoComplete="current-password"
                        placeholder="Enter your password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                    </div>
                  </div>
                  <div className="col-lg-12 text-center">
                    <button type="submit" className={`btn btn-block ${admin ? 'btn-danger' : 'btn-dark'}`} disabled={busy}>LOGIN</button>
                  </div>
                  <div className="col-lg-12 text-center mt-5">
                    {admin ? <Link to="/" className="text-danger">Go Back</Link> : <Link to="/admin" className="text-danger">Go to Admin Panel</Link>}
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export const StudentLogin = () => <LoginPage />;
export const AdminLogin = () => <LoginPage admin />;
