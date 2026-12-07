import { useContext, useEffect, useState } from "react";
import { DoctorContext } from "../../context/DoctorContext.jsx";
import axios from "axios";

//  Display and manage appointments in Doctor panel
const DoctorAppointments = () => {
  const { backendUrl, dToken } = useContext(DoctorContext);
  const [appointments, setAppointments] = useState([]);

  const getAppointments = async () => {
    try {
      const { data } = await axios.get(backendUrl + "/api/doctor/appointments", {
        headers: { dtoken: dToken },
      });
      if (data.success) setAppointments(data.appointments.reverse());
    } catch (e) {
      console.log(e.message);
    }
  };

  const calcAge = (dob) => {
    if (!dob || dob === "Not Selected") return "—";
    const b = new Date(dob);
    if (isNaN(b)) return "—";
    return Math.floor((Date.now() - b.getTime()) / (365.25 * 24 * 3600 * 1000));
  };

  const action = async (appointmentId, type) => {
    try {
      const url =
        type === "complete"
          ? "/api/doctor/complete-appointment"
          : "/api/doctor/cancel-appointment";
      const { data } = await axios.post(
        backendUrl + url,
        { appointmentId },
        { headers: { dtoken: dToken } }
      );
      if (data.success) getAppointments();
      else alert(data.message);
    } catch (e) {
      alert(e.message);
    }
  };

  useEffect(() => {
    if (dToken) getAppointments();
  }, [dToken]);

  return (
    <div className="m-5">
      <p className="text-lg font-medium">All Appointments</p>
      <div className="bg-white border rounded mt-3 text-sm max-h-[80vh] overflow-y-auto">
        <div className="hidden sm:grid grid-cols-[0.5fr_2fr_1fr_1fr_2fr_1fr_1fr] gap-2 py-3 px-4 border-b font-medium">
          <p>#</p><p>Patient</p><p>Payment</p><p>Age</p><p>Date & Time</p><p>Fees</p><p>Action</p>
        </div>
        {appointments.map((a, i) => (
          <div key={a._id} className="grid sm:grid-cols-[0.5fr_2fr_1fr_1fr_2fr_1fr_1fr] gap-2 items-center py-3 px-4 border-b text-gray-600">
            <p>{i + 1}</p>
            <div className="flex items-center gap-2">
              <img src={a.userData.image || "https://via.placeholder.com/40"} alt="" className="w-8 h-8 rounded-full object-cover" />
              <p>{a.userData.name}</p>
            </div>
            <p className="text-xs border rounded-full px-2 py-0.5 w-fit">{a.payment ? "Online" : "CASH"}</p>
            <p>{calcAge(a.userData.dob)}</p>
            <p>{a.slotDate.split("_").reverse().join("-")} | {a.slotTime}</p>
            <p>${a.amount}</p>
            <div>
              {a.cancelled ? (
                <span className="text-red-500">Cancelled</span>
              ) : a.isCompleted ? (
                <span className="text-green-600">Completed</span>
              ) : (
                <div className="flex gap-2">
                  <button onClick={() => action(a._id, "cancel")} title="Cancel" className="w-7 h-7 rounded-full border border-red-300 text-red-500 hover:bg-red-500 hover:text-white">✕</button>
                  <button onClick={() => action(a._id, "complete")} title="Complete" className="w-7 h-7 rounded-full border border-green-300 text-green-600 hover:bg-green-600 hover:text-white">✓</button>
                </div>
              )}
            </div>
          </div>
        ))}
        {appointments.length === 0 && <p className="p-4 text-gray-500">No appointments yet.</p>}
      </div>
    </div>
  );
};

export default DoctorAppointments;
