import { useContext, useEffect, useState } from "react";
import { DoctorContext } from "../../context/DoctorContext.jsx";
import axios from "axios";

// Display and Update profile data in Doctor panel
const DoctorProfile = () => {
  const { backendUrl, dToken } = useContext(DoctorContext);
  const [profile, setProfile] = useState(null);
  const [isEdit, setIsEdit] = useState(false);
  const [fees, setFees] = useState("");
  const [address1, setAddress1] = useState("");
  const [address2, setAddress2] = useState("");
  const [available, setAvailable] = useState(false);
  const [about, setAbout] = useState("");

  const getProfile = async () => {
    try {
      const { data } = await axios.get(backendUrl + "/api/doctor/profile", {
        headers: { dtoken: dToken },
      });
      if (data.success) {
        setProfile(data.profileData);
        setFees(data.profileData.fees);
        setAddress1(data.profileData.address?.line1 || "");
        setAddress2(data.profileData.address?.line2 || "");
        setAvailable(data.profileData.available);
        setAbout(data.profileData.about);
      }
    } catch (e) {
      console.log(e.message);
    }
  };

  const updateProfile = async () => {
    try {
      const { data } = await axios.post(
        backendUrl + "/api/doctor/update-profile",
        { fees, address: { line1: address1, line2: address2 }, available, about },
        { headers: { dtoken: dToken } }
      );
      if (data.success) {
        setIsEdit(false);
        getProfile();
      } else alert(data.message);
    } catch (e) {
      alert(e.message);
    }
  };

  useEffect(() => {
    if (dToken) getProfile();
  }, [dToken]);

  if (!profile) return <div className="m-5">Loading profile...</div>;

  return (
    <div className="m-5">
      <div className="bg-white border rounded p-6 max-w-3xl flex flex-col sm:flex-row gap-6">
        <img src={profile.image} alt="" className="w-48 h-56 object-cover rounded bg-blue-50" />
        <div className="flex-1 text-sm">
          <p className="text-2xl font-semibold">{profile.name}</p>
          <p className="text-gray-500 mt-1">{profile.degree} - {profile.speciality} ({profile.experience})</p>
          <p className="mt-3 font-medium">About:</p>
          {isEdit ? (
            <textarea value={about} onChange={(e)=>setAbout(e.target.value)} className="border rounded w-full p-2 mt-1" rows={3} />
          ) : (
            <p className="text-gray-600">{profile.about}</p>
          )}
          <p className="mt-3">Appointment fee: ${" "}
            {isEdit ? (
              <input type="number" value={fees} onChange={(e)=>setFees(e.target.value)} className="border rounded px-2 py-1 w-24" />
            ) : profile.fees}
          </p>
          <p className="mt-2">Address:</p>
          {isEdit ? (
            <>
              <input value={address1} onChange={(e)=>setAddress1(e.target.value)} className="border rounded px-2 py-1 w-full mt-1" />
              <input value={address2} onChange={(e)=>setAddress2(e.target.value)} className="border rounded px-2 py-1 w-full mt-1" />
            </>
          ) : (
            <p className="text-gray-600">{profile.address?.line1}<br/>{profile.address?.line2}</p>
          )}
          <div className="flex items-center gap-2 mt-2">
            <input type="checkbox" checked={isEdit ? available : profile.available} onChange={(e)=> isEdit && setAvailable(e.target.checked)} disabled={!isEdit} />
            <p>Available</p>
          </div>
          {isEdit ? (
            <button onClick={updateProfile} className="border border-blue-600 text-blue-600 px-8 py-1.5 rounded-full mt-4 hover:bg-blue-600 hover:text-white">Save</button>
          ) : (
            <button onClick={()=>setIsEdit(true)} className="border border-blue-600 text-blue-600 px-8 py-1.5 rounded-full mt-4 hover:bg-blue-600 hover:text-white">Edit</button>
          )}
        </div>
      </div>
    </div>
  );
};

export default DoctorProfile;
