import { useCallback, useContext, useEffect, useState } from "react";
import { AdminContext } from "../../context/AdminContext.jsx";
import axios from "axios";

//Create Dashboard Page for admin panel
const Dashboard = () => {
  const { backendUrl, aToken } = useContext(AdminContext);
  const [dashData, setDashData] = useState(null);
  const [error, setError] = useState("");

  const getDashboard = useCallback(async () => {
    setError("");
    try {
      const { data } = await axios.get(backendUrl + "/api/admin/dashboard", {
        headers: { atoken: aToken },
      });
      if (data.success) {
        setDashData({
          doctors: data.dashData?.doctors ?? 0,
          appointments: data.dashData?.appointments ?? 0,
          patients: data.dashData?.patients ?? 0,
          latestAppointments: Array.isArray(data.dashData?.latestAppointments)
            ? data.dashData.latestAppointments
            : [],
        });
      } else {
        setError(data.message || "Unable to load dashboard");
      }
    } catch (e) {
      setError(e.response?.data?.message || "Unable to load dashboard");
    }
  }, [backendUrl, aToken]);

  useEffect(() => {
    if (aToken) getDashboard();
  }, [aToken, getDashboard]);

  if (error) {
    return (
      <div className="m-5 rounded border border-red-200 bg-red-50 p-4 text-sm text-red-600">
        {error}
        <button
          type="button"
          onClick={getDashboard}
          className="ml-3 rounded border border-red-300 px-3 py-1 text-red-700"
        >
          Retry
        </button>
      </div>
    );
  }
  if (!dashData) return <div className="m-5">Loading dashboard...</div>;

  return (
    <div className="m-5">
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white border rounded p-4 flex items-center gap-3">
          <p className="text-3xl">👨‍⚕️</p>
          <div><p className="text-xl font-semibold">{dashData.doctors}</p><p className="text-sm text-gray-500">Doctors</p></div>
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
            <img
              src={a.docData?.image || "https://placehold.co/40x40/eef2ff/4338ca?text=Dr"}
              alt=""
              className="w-10 h-10 rounded-full object-cover bg-gray-100"
            />
            <div>
              <p className="font-medium">{a.docData?.name || "Unknown doctor"}</p>
              <p className="text-gray-500">
                Booking on {(a.slotDate || "").replaceAll("_", "/")} {a.slotTime || ""}
              </p>
            </div>
            <span className={`ml-auto text-xs px-2 py-0.5 rounded-full border ${a.cancelled ? "text-red-500 border-red-300" : a.isCompleted ? "text-green-600 border-green-300" : "text-blue-600 border-blue-300"}`}>
              {a.cancelled ? "Cancelled" : a.isCompleted ? "Completed" : a.payment ? "Paid" : "Pending"}
            </span>
          </div>
        ))}
        {dashData.latestAppointments.length === 0 && <p className="p-4 text-gray-500 text-sm">No bookings yet.</p>}
      </div>
    </div>
  );
};

export default Dashboard;
