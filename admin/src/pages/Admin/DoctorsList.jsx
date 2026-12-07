import { useContext, useEffect, useState } from "react";
import { AdminContext } from "../../context/AdminContext.jsx";
import axios from "axios";

 //Display all doctors list in Admin panel
const DoctorsList = () => {
  const { backendUrl, aToken } = useContext(AdminContext);
  const [doctors, setDoctors] = useState([]);

  const getAllDoctors = async () => {
    try {
      const { data } = await axios.get(backendUrl + "/api/admin/all-doctors", {
        headers: { atoken: aToken },
      });
      if (data.success) setDoctors(data.doctors);
    } catch (e) {
      console.log(e.message);
    }
  };

  const changeAvailability = async (docId) => {
    try {
      const { data } = await axios.post(
        backendUrl + "/api/admin/change-availability",
        { docId },
        { headers: { atoken: aToken } }
      );
      if (data.success) getAllDoctors();
    } catch (e) {
      console.log(e.message);
    }
  };

  useEffect(() => {
    if (aToken) getAllDoctors();
  }, [aToken]);

  return (
    <div className="m-5">
      <p className="text-lg font-medium">All Doctors</p>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mt-4">
        {doctors.map((d) => (
          <div key={d._id} className="border rounded-xl overflow-hidden">
            <img src={d.image} alt={d.name} className="h-48 w-full object-cover bg-blue-50" />
            <div className="p-3 text-sm">
              <p className="font-semibold text-base">{d.name}</p>
              <p className="text-gray-500">{d.speciality}</p>
              <div className="flex items-center gap-2 mt-2">
                <input
                  type="checkbox"
                  checked={d.available}
                  onChange={() => changeAvailability(d._id)}
                />
                <p>Available</p>
              </div>
            </div>
          </div>
        ))}
      </div>
      {doctors.length === 0 && (
        <p className="text-gray-500 mt-4">No doctors yet. Add one from Add Doctor page.</p>
      )}
    </div>
  );
};

export default DoctorsList;
