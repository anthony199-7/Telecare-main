import { useContext, useEffect, useState } from "react";
import { AppContext } from "../context/AppContext.jsx";
import axios from "axios";
import { useNavigate } from "react-router-dom";

// Video 04:04:44 + 10:56:03 list, 11:13:58 cancel, 11:34:13 Stripe pay
const MyAppointments = () => {
  const { backendUrl, token, currencySymbol } = useContext(AppContext);
  const [appointments, setAppointments] = useState([]);
  const navigate = useNavigate();

  const months = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const slotDateFormat = (slotDate) => {
    const [d, m, y] = slotDate.split("_");
    return `${d} ${months[Number(m)]} ${y}`;
  };

  const getAppointments = async () => {
    try {
      const { data } = await axios.get(backendUrl + "/api/user/appointments", {
        headers: { token },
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
        backendUrl + "/api/user/cancel-appointment",
        { appointmentId },
        { headers: { token } }
      );
      if (data.success) getAppointments();
      else alert(data.message);
    } catch (e) {
      alert(e.response?.data?.message || e.message);
    }
  };

  const payStripe = async (appointmentId) => {
    try {
      const { data } = await axios.post(
        backendUrl + "/api/user/payment-stripe",
        { appointmentId },
        { headers: { token } }
      );
      if (data.success) {
        window.location.replace(data.session_url); // Stripe checkout
      } else alert(data.message);
    } catch (e) {
      alert(e.response?.data?.message || e.message);
    }
  };

  useEffect(() => {
    if (token) getAppointments();
  }, [token]);

  if (!token) {
    return (
      <div className="py-10 text-center">
        <p>Please login to view appointments.</p>
        <button onClick={() => navigate("/login")} className="bg-blue-600 text-white px-8 py-2 rounded-full mt-3">
          Login
        </button>
      </div>
    );
  }

  return (
    <div>
      <p className="text-lg font-medium mt-4 border-b pb-2">My appointments</p>
      <div className="mt-4 space-y-4">
        {appointments.map((a) => (
          <div key={a._id} className="grid sm:grid-cols-[1fr_2fr] gap-4 border rounded-lg p-3">
            <img src={a.docData.image} alt="" className="w-36 h-36 object-cover bg-blue-50 rounded" />
            <div className="text-sm">
              <p className="font-semibold text-base">{a.docData.name}</p>
              <p className="text-gray-500">{a.docData.speciality}</p>
              <p className="mt-1 font-medium">Address:</p>
              <p className="text-gray-500">{a.docData.address?.line1}</p>
              <p className="text-gray-500">{a.docData.address?.line2}</p>
              <p className="mt-1">
                <span className="font-medium">Date & Time:</span> {slotDateFormat(a.slotDate)} | {a.slotTime}
              </p>
              <p className="mt-1 font-medium">Amount: {currencySymbol}{a.amount}</p>
            </div>
            <div className="flex flex-col justify-end gap-2 sm:items-end">
              {!a.cancelled && !a.payment && !a.isCompleted && (
                <>
                  <button onClick={() => payStripe(a._id)} className="border border-blue-500 text-blue-600 px-8 py-1.5 rounded-full text-sm hover:bg-blue-600 hover:text-white transition">
                    Pay Online
                  </button>
                  <button onClick={() => cancelAppointment(a._id)} className="border border-red-400 text-red-500 px-8 py-1.5 rounded-full text-sm hover:bg-red-500 hover:text-white transition">
                    Cancel appointment
                  </button>
                </>
              )}
              {!a.cancelled && a.payment && !a.isCompleted && (
                <button className="border border-green-500 text-green-600 px-8 py-1.5 rounded-full text-sm">Paid</button>
              )}
              {a.isCompleted && (
                <button className="border border-green-600 text-green-700 px-8 py-1.5 rounded-full text-sm">Completed</button>
              )}
              {a.cancelled && (
                <button className="border border-red-400 text-red-500 px-8 py-1.5 rounded-full text-sm">Cancelled</button>
              )}
            </div>
          </div>
        ))}
        {appointments.length === 0 && (
          <p className="text-gray-500">No appointments yet. Book from All Doctors page.</p>
        )}
      </div>
    </div>
  );
};

export default MyAppointments;
