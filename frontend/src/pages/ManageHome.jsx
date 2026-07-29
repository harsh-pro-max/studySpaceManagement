import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import axiosInstance from "../utils/axiosInstance";
import Navbar from "../components/Navbar";

const ManageHome = () => {
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newNotice, setNewNotice] = useState("");
  const [newFeature, setNewFeature] = useState("");
  const [newImageUrl, setNewImageUrl] = useState("");

  const fetchContent = async () => {
    try {
      const { data } = await axiosInstance.get("/content");
      setContent(data.data);
    } catch (err) {
      toast.error("Failed to load homepage content");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContent();
  }, []);

  const handleSaveDetails = async () => {
    setSaving(true);
    try {
      const { data } = await axiosInstance.put("/admin/content", {
        libraryName: content.libraryName,
        tagline: content.tagline,
        aboutText: content.aboutText,
        contactPhone: content.contactPhone,
        contactAddress: content.contactAddress,
        showLeaderboard: content.showLeaderboard,
      });
      setContent(data.data);
      toast.success("Homepage details saved");
    } catch (err) {
      toast.error(err.response?.data?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleAddNotice = async () => {
    if (!newNotice.trim()) return;
    try {
      const { data } = await axiosInstance.post("/admin/content/notices", { message: newNotice });
      setContent(data.data);
      setNewNotice("");
      toast.success("Notice added");
    } catch (err) {
      toast.error("Failed to add notice");
    }
  };

  const handleDeleteNotice = async (noticeId) => {
    try {
      const { data } = await axiosInstance.delete(`/admin/content/notices/${noticeId}`);
      setContent(data.data);
    } catch (err) {
      toast.error("Failed to delete notice");
    }
  };

  const handleAddFeature = async () => {
    if (!newFeature.trim()) return;
    const updatedFeatures = [...(content.features || []), newFeature];
    try {
      const { data } = await axiosInstance.put("/admin/content", { features: updatedFeatures });
      setContent(data.data);
      setNewFeature("");
    } catch (err) {
      toast.error("Failed to add feature");
    }
  };

  const handleRemoveFeature = async (index) => {
    const updatedFeatures = content.features.filter((_, i) => i !== index);
    try {
      const { data } = await axiosInstance.put("/admin/content", { features: updatedFeatures });
      setContent(data.data);
    } catch (err) {
      toast.error("Failed to remove feature");
    }
  };

  const handleAddImage = async () => {
    if (!newImageUrl.trim()) return;
    const updatedImages = [...(content.galleryImages || []), newImageUrl];
    try {
      const { data } = await axiosInstance.put("/admin/content", { galleryImages: updatedImages });
      setContent(data.data);
      setNewImageUrl("");
    } catch (err) {
      toast.error("Failed to add image");
    }
  };

  const handleRemoveImage = async (index) => {
    const updatedImages = content.galleryImages.filter((_, i) => i !== index);
    try {
      const { data } = await axiosInstance.put("/admin/content", { galleryImages: updatedImages });
      setContent(data.data);
    } catch (err) {
      toast.error("Failed to remove image");
    }
  };

  if (loading) return <div className="p-6">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="mx-auto max-w-3xl space-y-6 p-6">
        <h2 className="text-xl font-semibold">Manage Homepage</h2>

        {/* Basic details */}
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-semibold">Basic Details</h3>
          <label className="mb-1 block text-sm font-medium text-gray-700">Library Name</label>
          <input
            value={content.libraryName || ""}
            onChange={(e) => setContent({ ...content, libraryName: e.target.value })}
            className="mb-3 w-full rounded-md border border-gray-300 px-3 py-2"
          />
          <label className="mb-1 block text-sm font-medium text-gray-700">Tagline</label>
          <input
            value={content.tagline || ""}
            onChange={(e) => setContent({ ...content, tagline: e.target.value })}
            className="mb-3 w-full rounded-md border border-gray-300 px-3 py-2"
          />
          <label className="mb-1 block text-sm font-medium text-gray-700">About Text</label>
          <textarea
            value={content.aboutText || ""}
            onChange={(e) => setContent({ ...content, aboutText: e.target.value })}
            rows={3}
            className="mb-3 w-full rounded-md border border-gray-300 px-3 py-2"
          />
          <label className="mb-1 block text-sm font-medium text-gray-700">Contact Phone</label>
          <input
            value={content.contactPhone || ""}
            onChange={(e) => setContent({ ...content, contactPhone: e.target.value })}
            className="mb-3 w-full rounded-md border border-gray-300 px-3 py-2"
          />
          <label className="mb-1 block text-sm font-medium text-gray-700">Address</label>
          <input
            value={content.contactAddress || ""}
            onChange={(e) => setContent({ ...content, contactAddress: e.target.value })}
            className="mb-4 w-full rounded-md border border-gray-300 px-3 py-2"
          />
          <label className="mb-4 flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={content.showLeaderboard ?? true}
              onChange={(e) => setContent({ ...content, showLeaderboard: e.target.checked })}
              className="accent-primary"
            />
            Show leaderboard on homepage
          </label>
          <button
            onClick={handleSaveDetails}
            disabled={saving}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Details"}
          </button>
        </div>

        {/* Notices */}
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-semibold">📢 Notices</h3>
          <div className="mb-3 flex gap-2">
            <input
              value={newNotice}
              onChange={(e) => setNewNotice(e.target.value)}
              placeholder="e.g. Library closed on 15th Aug"
              className="flex-1 rounded-md border border-gray-300 px-3 py-2"
            />
            <button
              onClick={handleAddNotice}
              className="rounded-md bg-primary px-4 py-2 text-sm text-white hover:bg-blue-700"
            >
              Add
            </button>
          </div>
          <ul className="space-y-2">
            {content.notices?.map((n) => (
              <li key={n._id} className="flex items-center justify-between rounded-md bg-gray-50 px-3 py-2 text-sm">
                {n.message}
                <button onClick={() => handleDeleteNotice(n._id)} className="text-red-500 hover:text-red-700">
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Features */}
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-semibold">✨ Features</h3>
          <div className="mb-3 flex gap-2">
            <input
              value={newFeature}
              onChange={(e) => setNewFeature(e.target.value)}
              placeholder="e.g. 24x7 Wi-Fi"
              className="flex-1 rounded-md border border-gray-300 px-3 py-2"
            />
            <button
              onClick={handleAddFeature}
              className="rounded-md bg-primary px-4 py-2 text-sm text-white hover:bg-blue-700"
            >
              Add
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {content.features?.map((f, i) => (
              <span key={i} className="flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-sm text-primary">
                {f}
                <button onClick={() => handleRemoveFeature(i)} className="text-red-500">✕</button>
              </span>
            ))}
          </div>
        </div>

        {/* Gallery */}
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-semibold">🖼️ Gallery (image URLs)</h3>
          <div className="mb-3 flex gap-2">
            <input
              value={newImageUrl}
              onChange={(e) => setNewImageUrl(e.target.value)}
              placeholder="https://..."
              className="flex-1 rounded-md border border-gray-300 px-3 py-2"
            />
            <button
              onClick={handleAddImage}
              className="rounded-md bg-primary px-4 py-2 text-sm text-white hover:bg-blue-700"
            >
              Add
            </button>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {content.galleryImages?.map((url, i) => (
              <div key={i} className="relative">
                <img src={url} alt="" className="h-24 w-full rounded-md object-cover" />
                <button
                  onClick={() => handleRemoveImage(i)}
                  className="absolute right-1 top-1 rounded-full bg-white px-1.5 text-xs text-red-500 shadow"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ManageHome;