import { useContext, useEffect, useState } from "react";
import { DoctorContext } from "../../context/DoctorContext.jsx";
import axios from "axios";

//  Create Dashboard page for Doctor panel
const DoctorDashboard = () => {
  const { backendUrl, dToken } = useContext(DoctorContext);
  const [dashData, setDashData] = useState(null);

  const getDashboard = async () => {
    try {
      const { data } = await axios.get(backendUrl + "/api/doctor/dashboard", {
        headers: { dtoken: dToken },
      });
      if (data.success) setDashData(data.dashData);
    } catch (e) {
      console.log(e.message);
    }
  };

  useEffect(() => {
    if (dToken) getDashboard();
  }, [dToken]);

  if (!dashData) return <div className="m-5">Loading dashboard...</div>;

  return (
    <div className="m-5">
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white border rounded p-4 flex items-center gap-3">
          <p className="text-3xl">💰</p>
          <div><p className="text-xl font-semibold">${dashData.earnings}</p><p className="text-sm text-gray-500">Earnings</p></div>
        </div>
        <div className="bg-white border rounded p-4 flex items-center gap-3">
          <p className="text-3xl">📅</p>
          <div><p className="text-xl font-semibold">{dashData.appointments}</p><p className="text-sm text-gray-500">Appointments</p></div>
        </div>
        <div className="bg-white border rounded p-4 flex items-center gap-3">
          <p className="text-3xl">🧑‍🤝‍🧑</p>
          <div><p className="text-xl font-semibold">{dashData.patients}</p><p className="text-sm text-gray-500">Patients</p></div>
        </div>
      </div>

      <div className="bg-white border rounded mt-5">
        <p className="font-medium p-4 border-b">Latest Bookings</p>
        {dashData.latestAppointments.map((a) => (
          <div key={a._id} className="flex items-center gap-3 p-3 border-b text-sm">
            <img src={a.userData.image || "https://via.placeholder.com/40"} alt="" className="w-10 h-10 rounded-full object-cover" />
            <div>
              <p className="font-medium">{a.userData.name}</p>
              <p className="text-gray-500">Booking on {a.slotDate.replaceAll("_", "/")} {a.slotTime}</p>
            </div>
            <span className={`ml-auto text-xs px-2 py-0.5 rounded-full border ${a.cancelled ? "text-red-500 border-red-300" : a.isCompleted ? "text-green-600 border-green-300" : "text-blue-600 border-blue-300"}`}>
              {a.cancelled ? "Cancelled" : a.isCompleted ? "Completed" : "Pending"}
            </span>
          </div>
        ))}
        {dashData.latestAppointments.length === 0 && <p className="p-4 text-gray-500 text-sm">No bookings yet.</p>}
      </div>
    </div>
  );
};

export default DoctorDashboard;
