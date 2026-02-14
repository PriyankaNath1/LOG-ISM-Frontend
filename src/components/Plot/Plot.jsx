import { useEffect, useMemo, useRef, useState } from "react";
import Plot from "react-plotly.js";
import Plotly from "plotly.js-dist-min";
import MarkdownRenderer from "../MarkdownRenderer/MarkdownRenderer";
import "./Plot.css";

const COLORS = [
  "#22c55e",
  "#3b82f6",
  "#eab308",
  "#f97316",
  "#ef4444",
  "#ec4899",
  "#a855f7",
];

function WellPlot({ well }) {
  const [tracks, setTracks] = useState([]);
  const [interpretingTrackId, setInterpretingTrackId] = useState(null);
  const graphRefs = useRef({});

  // Build a quick lookup for curves by name
  const curvesByName = useMemo(() => {
    const map = {};
    well.curves.forEach((c) => {
      map[c.name] = c;
    });
    return map;
  }, [well.curves]);

  // Initialize with a single track and a single plot when a new well is loaded
  useEffect(() => {
    if (!well.curves.length) {
      setTracks([]);
      return;
    }

    const firstCurve = well.curves[0]?.name;

    setTracks([
      {
        id: Date.now(),
        version: 0,
        plots: firstCurve
          ? [
              {
                id: `${Date.now()}-0`,
                curveName: firstCurve,
                color: COLORS[0],
              },
            ]
          : [],
      },
    ]);
  }, [well]);

  const addTrack = () => {
    setTracks((prev) => [
      ...prev,
      {
        id: Date.now() + Math.random(),
        version: 0,
        plots: [],
      },
    ]);
  };

  const addPlotToTrack = (trackId) => {
    if (!well.curves.length) return;

    setTracks((prev) => {
      const flatCount = prev.reduce(
        (acc, t) => acc + t.plots.length,
        0
      );

      const nextColor = COLORS[flatCount % COLORS.length];
      const defaultCurve = well.curves[0]?.name;

      return prev.map((track) =>
        track.id === trackId
          ? {
              ...track,
              plots: [
                ...track.plots,
                {
                  id: `${track.id}-${track.plots.length}`,
                  curveName: defaultCurve,
                  color: nextColor,
                },
              ],
            }
          : track
      );
    });
  };

  const resetTrackScale = (trackId) => {
    setTracks((prev) =>
      prev.map((track) =>
        track.id === trackId
          ? {
              ...track,
              version: (track.version ?? 0) + 1,
              view: {
                ...(track.view || {}),
                yRange: undefined,
              },
            }
          : track
      )
    );
  };

  const updatePlot = (trackId, plotId, changes) => {
    setTracks((prev) =>
      prev.map((track) =>
        track.id === trackId
          ? {
              ...track,
              plots: track.plots.map((plot) =>
                plot.id === plotId ? { ...plot, ...changes } : plot
              ),
            }
          : track
      )
    );
  };

  const removePlot = (trackId, plotId) => {
    setTracks((prev) =>
      prev.map((track) =>
        track.id === trackId
          ? {
              ...track,
              plots: track.plots.filter((plot) => plot.id !== plotId),
            }
          : track
      )
    );
  };

  const removeTrack = (trackId) => {
    setTracks((prev) => prev.filter((track) => track.id !== trackId));
  };

  const updateTrackView = (trackId, layoutUpdate) => {
    // Reset to autorange when Plotly reports yaxis.autorange: true
    if (
      Object.prototype.hasOwnProperty.call(
        layoutUpdate,
        "yaxis.autorange"
      ) &&
      layoutUpdate["yaxis.autorange"] === true
    ) {
      setTracks((prev) =>
        prev.map((track) =>
          track.id === trackId
            ? {
                ...track,
                view: {
                  ...(track.view || {}),
                  yRange: undefined,
                },
              }
            : track
        )
      );
      return;
    }

    // Only store an explicit y-range when Plotly reports both bounds
    if (
      Object.prototype.hasOwnProperty.call(
        layoutUpdate,
        "yaxis.range[0]"
      ) &&
      Object.prototype.hasOwnProperty.call(
        layoutUpdate,
        "yaxis.range[1]"
      )
    ) {
      const y0 = layoutUpdate["yaxis.range[0]"];
      const y1 = layoutUpdate["yaxis.range[1]"];
      const yRange = [y0, y1];

      setTracks((prev) =>
        prev.map((track) =>
          track.id === trackId
            ? {
                ...track,
                view: {
                  ...(track.view || {}),
                  yRange,
                },
              }
            : track
        )
      );
    }
  };

  const interpretTrack = async (trackId) => {
    const track = tracks.find((t) => t.id === trackId);
    if (!track || !track.plots.length) {
      // eslint-disable-next-line no-alert
      alert("Add at least one plot to this track before interpreting.");
      return;
    }

    setInterpretingTrackId(trackId);

    const curves = track.plots.map((p) => ({
      name: p.curveName,
      color: p.color,
    }));

    const graphDiv = graphRefs.current[trackId];
    if (!graphDiv) {
      // eslint-disable-next-line no-alert
      alert("Plot is not ready yet. Please try again.");
      setInterpretingTrackId(null);
      return;
    }

    let plotImageBase64 = null;
    try {
      const dataUrl = await Plotly.toImage(graphDiv, {
        format: "png",
        height: 520,
        width: graphDiv.clientWidth || 400,
      });
      plotImageBase64 = dataUrl.replace("data:image/png;base64,", "");
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error("Failed to capture plot image:", err);
    }

    const payload = {
      wellName: well.wellName || well.name || "Well",
      wellInfo: well.wellInfo || [],
      nullValue: well.nullValue ?? null,
      track: {
        id: track.id,
      },
      curves,
      view: track.view || {},
      plotImage: plotImageBase64,
    };

    try {
      const res = await fetch("http://localhost:8080/api/interpret/track", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error("Failed to interpret track");
      }

      const data = await res.json();
      const text = data.interpretation || "No interpretation returned.";

      setTracks((prev) =>
        prev.map((t) =>
          t.id === trackId
            ? {
                ...t,
                interpretation: text,
              }
            : t
        )
      );
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(err);
      // eslint-disable-next-line no-alert
      alert("Failed to interpret track");
    } finally {
      setInterpretingTrackId(null);
    }
  };

  if (!well || !well.curves.length) {
    return null;
  }

  return (
    <div className="card">
      <h2>Tracks</h2>

      <div className="tracks-row">
        {tracks.map((track, index) => {
          const traces = track.plots
            .map((plot) => {
              const curve = curvesByName[plot.curveName];
              if (!curve) return null;

              return {
                x: curve.data,
                y: well.depth,
                type: "scatter",
                mode: "lines",
                name: plot.curveName,
                line: {
                  color: plot.color,
                  width: 1.5,
                },
              };
            })
            .filter(Boolean);

          return (
            <div key={track.id} className="track-card">
              <div className="track-header">
                <span className="track-title">
                  Track {index + 1}
                </span>
                <div className="track-header-actions">
                  <button
                    type="button"
                    className="track-reset"
                    onClick={() => resetTrackScale(track.id)}
                  >
                    Reset scale
                  </button>
                  <button
                    type="button"
                    className="track-add-plot"
                    onClick={() => addPlotToTrack(track.id)}
                  >
                    + Add plot
                  </button>
                </div>
              </div>

              <div className="track-controls">
                {track.plots.map((plot) => (
                  <div
                    key={plot.id}
                    className="track-plot-control"
                  >
                    <select
                      value={plot.curveName}
                      onChange={(e) =>
                        updatePlot(track.id, plot.id, {
                          curveName: e.target.value,
                        })
                      }
                    >
                      {well.curves.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>

                    <input
                      type="color"
                      value={plot.color}
                      onChange={(e) =>
                        updatePlot(track.id, plot.id, {
                          color: e.target.value,
                        })
                      }
                    />

                    <button
                      type="button"
                      className="track-remove-plot"
                      onClick={() =>
                        removePlot(track.id, plot.id)
                      }
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              <div className="track-plot">
                <Plot
                  key={`${track.id}-${track.version ?? 0}`}
                  data={traces}
                  layout={{
                    height: 520,
                    margin: { l: 40, r: 10, t: 20, b: 30 },
                    yaxis: track.view?.yRange
                      ? {
                          autorange: false,
                          range: track.view.yRange,
                          title: "Depth",
                        }
                      : {
                          autorange: "reversed",
                          title: "Depth",
                        },
                    xaxis: {
                      title: "Value",
                    },
                    paper_bgcolor: "#020617",
                    plot_bgcolor: "#020617",
                    font: {
                      color: "#e5e7eb",
                    },
                    showlegend: false,
                  }}
                  style={{ width: "100%" }}
                  config={{ displayModeBar: true, scrollZoom: true }}
                  onRelayout={(update) => updateTrackView(track.id, update)}
                  onInitialized={(_, graphDiv) => {
                    graphRefs.current[track.id] = graphDiv;
                  }}
                />
              </div>

              <div className="track-footer">
                <button
                  type="button"
                  className="track-interpret"
                  onClick={() => interpretTrack(track.id)}
                  disabled={interpretingTrackId === track.id}
                >
                  {interpretingTrackId === track.id ? (
                    <span className="spinner">⏳</span>
                  ) : (
                    "Interpret"
                  )}
                </button>
                <button
                  type="button"
                  className="track-remove"
                  onClick={() => removeTrack(track.id)}
                >
                  Remove track
                </button>
              </div>

              {track.interpretation && (
                <div className="track-interpretation">
                  <MarkdownRenderer content={track.interpretation} />
                </div>
              )}
            </div>
          );
        })}

        <button
          type="button"
          className="track-add-card"
          onClick={addTrack}
        >
          +
        </button>
      </div>
    </div>
  );
}

export default WellPlot;
