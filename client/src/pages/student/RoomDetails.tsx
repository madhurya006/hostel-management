import { Loading, PageTitle } from '../../components/ui';
import { useApi } from '../../hooks';
import type { Booking } from '../../types';
import { PersonRows, RegisteredRow, RoomRows, type Person } from '../BookingRows';

export default function StudentRoomDetails() {
  const booking = useApi<{ booking: Booking | null }>('/student/booking');
  const me = useApi<Person>('/student/profile');
  const b = booking.data?.booking;
  return (
    <>
      <PageTitle title="Details About My Booked Room" />
      <div className="container-fluid">
        <div className="row">
          <div className="col-12">
            <div className="card">
              <div className="card-body">
                <div className="table-responsive">
                  {booking.loading || me.loading ? <Loading /> : (
                    <table id="zctb" className="table table-striped table-bordered no-wrap">
                      <tbody>
                        {b && me.data && (
                          <>
                            <RegisteredRow when={b.created_at} />
                            <RoomRows b={b} />
                            <PersonRows s={me.data} b={b} />
                          </>
                        )}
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
