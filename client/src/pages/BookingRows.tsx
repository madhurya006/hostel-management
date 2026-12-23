import type { Booking } from '../types';
import { ts } from '../components/ui';

export interface Person { reg_no: string; first_name: string; middle_name: string; last_name: string; email: string; contact_no: string; gender: string }

/** Rows of the "Full Details" / "Details About My Booked Room" table, same order as the PHP pages. */
export function RoomRows({ b }: { b: Booking }) {
  const food = b.food ? 211 : 0; // the PHP pages added $211 a month for food
  return (
    <>
      <tr>
        <td><b>Room no :</b></td><td>{b.room_no}</td>
        <td><b>Starting Date :</b></td><td>{b.stay_from}</td>
        <td><b>Seater :</b></td><td>{b.seater}</td>
      </tr>
      <tr>
        <td><b>Duration:</b></td><td>{b.duration_months} Months</td>
        <td><b>Food Status:</b></td><td>{b.food ? 'Required' : 'Not Required'} </td>
        <td><b>Fees Per Month :</b></td><td>${b.fees_per_month}</td>
      </tr>
      <tr>
        <td colSpan={6}><b>Total Fees ({b.duration_months} months) : ${(b.fees_per_month + food) * b.duration_months}</b></td>
      </tr>
    </>
  );
}

export function PersonRows({ s, b }: { s: Person; b: Booking | null }) {
  return (
    <>
      <tr>
        <td><b>Registration Number :</b></td><td>{s.reg_no}</td>
        <td><b>Full Name :</b></td><td>{s.first_name} {s.middle_name} {s.last_name}</td>
        <td><b>Email Address:</b></td><td>{s.email}</td>
      </tr>
      <tr>
        <td><b>Contact Number :</b></td><td>{s.contact_no}</td>
        <td><b>Gender :</b></td><td>{s.gender}</td>
        <td><b>Selected Course :</b></td><td>{b?.course_full ?? ''}</td>
      </tr>
      {b && (
        <>
          <tr>
            <td><b>Emergency Contact No. :</b></td><td>{b.emergency_contact}</td>
            <td><b>Guardian Name :</b></td><td>{b.guardian_name}</td>
            <td><b>Guardian Relation :</b></td><td>{b.guardian_relation}</td>
          </tr>
          <tr>
            <td><b>Guardian Contact No. :</b></td><td colSpan={6}>{b.guardian_contact}</td>
          </tr>
          <tr>
            <td><b>Current Address:</b></td>
            <td colSpan={2}>{b.corr_address}<br />{b.corr_city}, {b.corr_pincode}<br />{b.corr_state}</td>
            <td><b>Permanent Address:</b></td>
            <td colSpan={2}>{b.perm_address}<br />{b.perm_city}, {b.perm_pincode}<br /></td>
          </tr>
        </>
      )}
    </>
  );
}

export const RegisteredRow = ({ when }: { when?: string }) => (
  <tr><td colSpan={3}><b>Date & Time of Registration: {ts(when)}</b></td></tr>
);
