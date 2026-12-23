import { useState } from "react";
import { api } from "../api.js";
import { COURSE_CATEGORIES } from "../utils.js";
import Modal from "./Modal.jsx";

export default function CourseFormModal({ existing, isAdmin, onClose, onSaved, notify }) {
  const isEdit = Boolean(existing);
  const [title, setTitle] = useState(existing?.title || "");
  const [description, setDescription] = useState(existing?.description || "");
  const [category, setCategory] = useState(existing?.category || "Web Development");
  const [level, setLevel] = useState(existing?.level || "beginner");
  const [price, setPrice] = useState(existing?.price ?? 0);
  const [thumbnailUrl, setThumbnailUrl] = useState(existing?.thumbnailUrl || "");
  const [status, setStatus] = useState(isAdmin ? "published" : "draft");
  const [busy, setBusy] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = {
        title,
        description,
        category,
        level,
        price: Number(price || 0),
        thumbnailUrl,
      };
      if (!isEdit && isAdmin) payload.status = status;
      if (isEdit) {
        await api.updateCourse(existing._id, payload);
        notify("Course updated!", "success");
      } else {
        await api.createCourse(payload);
        notify("Course created!", "success");
      }
      onClose();
      onSaved();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={isEdit ? "Edit Course" : "Create New Course"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form="courseFormModal"
            className="btn btn-primary"
            disabled={busy}
          >
            {busy ? "Saving..." : isEdit ? "Save Changes" : "Create Course"}
          </button>
        </>
      }
    >
      <form id="courseFormModal" onSubmit={handleSave}>
        <div className="mb-3">
          <label className="form-label fw-semibold">Title</label>
          <input
            type="text"
            className="form-control"
            required
            minLength={3}
            maxLength={100}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Modern React & Node.js"
          />
        </div>
        <div className="mb-3">
          <label className="form-label fw-semibold">Description (min 20 characters)</label>
          <textarea
            className="form-control"
            rows={3}
            required
            minLength={20}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What will students learn?"
          />
        </div>
        <div className="row g-3 mb-3">
          <div className="col-md-6">
            <label className="form-label fw-semibold">Category</label>
            <input
              type="text"
              className="form-control"
              list="courseCatOpts"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
            <datalist id="courseCatOpts">
              {COURSE_CATEGORIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Level</label>
            <select
              className="form-select"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
        </div>
        <div className="row g-3 mb-3">
          <div className="col-md-6">
            <label className="form-label fw-semibold">Price (USD, 0 for Free)</label>
            <input
              type="number"
              min={0}
              step={1}
              className="form-control"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Thumbnail URL (optional)</label>
            <input
              type="url"
              className="form-control"
              placeholder="https://..."
              value={thumbnailUrl}
              onChange={(e) => setThumbnailUrl(e.target.value)}
            />
          </div>
        </div>
        {!isEdit && isAdmin && (
          <div className="mb-1">
            <label className="form-label fw-semibold">Initial Status</label>
            <select
              className="form-select"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="published">Published immediately</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        )}
      </form>
    </Modal>
  );
}
