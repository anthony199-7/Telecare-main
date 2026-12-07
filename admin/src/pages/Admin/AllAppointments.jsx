import { useContext, useEffect, useState } from "react";
import { AdminContext } from "../../context/AdminContext.jsx";
import axios from "axios";

//Display and Manage Appointment for Admin panel
const AllAppointments = () => {
  const { backendUrl, aToken } = useContext(AdminContext);
  const [appointments, setAppointments] = useState([]);

  const months = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const getAppointments = async () => {
    try {
      const { data } = await axios.get(backendUrl + "/api/admin/all-appointments", {
        headers: { atoken: aToken },
      });
      if (data.success) setAppointments(data.appointments.reverse());
    } catch (e) {
      console.log(e.message);
    }
  };

  const cancelAppointment = async (appointmentId) => {
    if (!confirm("Cancel this appointment?")) return;
    try {
      const { data } = await axios.post(
        backendUrl + "/api/admin/cancel-appointment",
        { appointmentId },
        { headers: { atoken: aToken } }
      );
      if (data.success) getAppointments();
      else alert(data.message);
    } catch (e) {
      alert(e.message);
    }
  };

  // age from dob string like "2000-01-15" or "Not Selected"
  const calcAge = (dob) => {
    if (!dob || dob === "Not Selected") return "—";
    const birth = new Date(dob);
    if (isNaN(birth)) return "—";
    return Math.floor((Date.now() - birth.getTime()) / (365.25 * 24 * 3600 * 1000));
  };

  useEffect(() => {
    if (aToken) getAppointments();
  }, [aToken]);

  return (
    <div className="m-5">
      <p className="text-lg font-medium">All Appointments</p>
      <div className="bg-white border rounded mt-3 text-sm max-h-[80vh] overflow-y-auto">
        <div className="hidden sm:grid grid-cols-[0.5fr_2fr_1fr_2fr_1fr_1fr_1fr] gap-2 py-3 px-4 border-b font-medium">
          <p>#</p><p>Patient</p><p>Age</p><p>Date & Time</p><p>Doctor</p><p>Fees</p><p>Action</p>
        </div>
        {appointments.map((a, i) => (
          <div key={a._id} className="grid sm:grid-cols-[0.5fr_2fr_1fr_2fr_1fr_1fr_1fr] gap-2 items-center py-3 px-4 border-b text-gray-600">
            <p>{i + 1}</p>
            <div className="flex items-center gap-2">
              <img src={a.userData.image || "https://via.placeholder.com/40"} alt="" className="w-8 h-8 rounded-full object-cover" />
              <p>{a.userData.name}</p>
            </div>
            <p>{calcAge(a.userData.dob)}</p>
            <p>{a.slotDate.split("_").reverse().join("-")} | {a.slotTime}</p>
            <div className="flex items-center gap-2">
              <img src={a.docData.image} alt="" className="w-8 h-8 rounded-full object-cover bg-gray-100" />
              <p>{a.docData.name}</p>
            </div>
            <p>${a.amount}</p>
            <div>
              {a.cancelled ? (
                <span className="text-red-500">Cancelled</span>
              ) : a.isCompleted ? (
                <span className="text-green-600">Completed</span>
              ) : (
                <button onClick={() => cancelAppointment(a._id)} className="text-red-500 border border-red-300 rounded-full px-3 py-0.5 text-xs hover:bg-red-500 hover:text-white">
                  Cancel
                </button>
              )}
            </div>
          </div>
        ))}
        {appointments.length === 0 && <p className="p-4 text-gray-500">No appointments yet.</p>}
      </div>
    </div>
  );
};

export default AllAppointments;
