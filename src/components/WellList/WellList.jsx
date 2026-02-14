import { useEffect, useState } from "react";
import axios from "../../api/axios";
import "./WellList.css";

function WellList({ onSelect, onDeleted, refreshKey }) {
  const [wells, setWells] = useState([]);
  const [loadingWellId, setLoadingWellId] = useState(null);

  useEffect(() => {
    fetchWells();
  }, [refreshKey]);

  const fetchWells = async () => {
    try {
      const res = await axios.get("/wells");
      setWells(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSelect = async (well) => {
    try {
      setLoadingWellId(well.id);
      const res = await axios.get(`/wells/${well.id}`);
      onSelect(res.data);
    } catch (err) {
      console.error(err);
      alert("Failed to load well data");
    } finally {
      setLoadingWellId(null);
    }
  };

  const handleDelete = async (e, well) => {
    e.stopPropagation();
    if (!window.confirm(`Delete well "${well.name}" from history?`)) return;

    try {
      await axios.delete(`/wells/${well.id}`);
      setWells((prev) => prev.filter((w) => w.id !== well.id));
      if (onDeleted) {
        onDeleted(well.id);
      }
    } catch (err) {
      console.error(err);
      alert("Failed to delete well");
    }
  };

  return (
    <div className="card">
      <h2>Wells</h2>

      {wells.map((well) => (
        <div
          key={well.id}
          className={`well-item ${loadingWellId === well.id ? "loading" : ""}`}
          onClick={() => handleSelect(well)}
        >
          <span className="well-item-name">
            {loadingWellId === well.id ? `loading ${well.name}` : well.name}
          </span>
          <button
            type="button"
            className="well-item-delete"
            onClick={(e) => handleDelete(e, well)}
            disabled={loadingWellId === well.id}
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}

export default WellList;
