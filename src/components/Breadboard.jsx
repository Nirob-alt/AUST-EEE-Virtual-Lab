
import React, { useState, useEffect } from "react";
import "./Breadboard.css";

const ROWS = 10;
const COLS = 30;
const GAP = 22;
const START_X = 35;
const START_Y = 65;

function Breadboard() {
  const [components, setComponents] = useState([]);
  const [wires, setWires] = useState([]);
  const [selected, setSelected] = useState(null);

  const [wireColor, setWireColor] = useState("#dc2626");
  const [mode, setMode] = useState("component");
  const [wireStart, setWireStart] = useState(null);

  const [resistorValue, setResistorValue] = useState(1.0);
  
  const [voltage, setVoltage] = useState(12);
  const [powerOn, setPowerOn] = useState(false);
  const getBreadboardConnections = () => {
  const connections = [];

  // Each group of 5 holes is internally connected
  for (let row = 0; row < ROWS; row++) {
    for (let group = 0; group < COLS; group += 5) {
      for (let col = group; col < group + 4 && col < COLS - 1; col++) {
        connections.push({
          id: `internal-${row}-${col}`,
          start: {
            type: "hole",
            row,
            col
          },
          end: {
            type: "hole",
            row,
            col: col + 1
          },
          color: "#888888",
          internal: true
        });
      }
    }
  }

  // Connect positive and negative power rails
[0, 9].forEach((row) => {
  for (let col = 0; col < COLS - 1; col++) {
    connections.push({
      id: `rail-${row}-${col}`,
      start: {
        type: "hole",
        row,
        col
      },
      end: {
        type: "hole",
        row,
        col: col + 1
      },
      color: row === 0 ? "red" : "black",
      internal: true
    });
  }
});
// Connect power supply terminals to power rails
connections.push({
  id: "positive-rail-connection",
  start: {
    type: "terminal",
    terminal: "positive"
  },
  end: {
    type: "hole",
    row: 0,
    col: 0
  },
  color: "red",
  internal: true
});

connections.push({
  id: "negative-rail-connection",
  start: {
    type: "terminal",
    terminal: "negative"
  },
  end: {
    type: "hole",
    row: 9,
    col: 0
  },
  color: "black",
  internal: true
});  
return connections;
};
  useEffect(() => {
  const internalWires = getBreadboardConnections();

  window.dispatchEvent(
    new CustomEvent("circuit-updated", {
      detail: {
        components,
        wires: [...wires, ...internalWires],
        voltage,
        powerOn
      }
    })
  );
}, [components, wires, voltage, powerOn]);

  const getPosition = (point) => {
    if (point.type === "terminal") {
      return point.terminal === "positive"
        ? { x: 690, y: 65 }
        : { x: 690, y: 305 };
    }

    return {
      x: START_X + point.col * GAP,
      y: START_Y + point.row * GAP
    };
  };

  const addResistor = () => {
    const id = Date.now();

    setComponents(prev => [
      ...prev,
      {
        id,
        type: "resistor",
        value: resistorValue,
        start: null,
        end: null
      }
    ]);

    setSelected(id);
    setMode("component");
  };

  const addWire = () => {
    setMode("wire");
    setWireStart(null);
    setSelected(null);
  };

  const handleEndpoint = (point) => {
    if (mode !== "wire") return;

    if (!wireStart) {
      setWireStart(point);
      return;
    }

    const a = getPosition(wireStart);
    const b = getPosition(point);

    if (a.x === b.x && a.y === b.y) return;

    setWires(prev => [
      ...prev,
      {
        id: Date.now(),
        start: wireStart,
        end: point,
        color: wireColor
      }
    ]);

    setWireStart(null);
    setMode("component");
  };

  const handleHoleClick = (row, col) => {
    const hole = { type: "hole", row, col };
    window.dispatchEvent(
  new CustomEvent("breadboard-hole-selected", {
    detail: { row, col }
  })
);

    if (mode === "wire") {
      handleEndpoint(hole);
      return;
    }

    if (!selected) return;

    setComponents(prev =>
      prev.map(item => {
        if (item.id !== selected) return item;

        if (!item.start) {
  return { ...item, start: hole };
}

if (!item.end) {
  const sameGroup =
    item.start.row === hole.row &&
    Math.floor(item.start.col / 5) ===
    Math.floor(hole.col / 5);

  if (sameGroup) {
    alert("Select a hole from a different 5-hole group!");
    return item;
  }

  return { ...item, end: hole };
}

return item;

        return item;
      })
    );
  };

  const deleteSelected = () => {
    setComponents(prev =>
      prev.filter(item => item.id !== selected)
    );

    setWires(prev =>
      prev.filter(item => item.id !== selected)
    );

    setSelected(null);
  };

  const cancelAction = () => {
    setMode("component");
    setWireStart(null);
    setSelected(null);
  };

  return (
    <section className="breadboard-section" id="breadboard">

      <h2>Interactive Electronics Lab</h2>
      <p>Build your circuit using virtual laboratory equipment.</p>

      <div className="power-supply">
        <div className="power-header">
          <h3>DC Power Supply</h3>
          <span className={powerOn ? "power-on" : "power-off"}>
            {powerOn ? "● OUTPUT ON" : "● OUTPUT OFF"}
          </span>
        </div>

        <div className="power-controls">
          <label>
            Output Voltage (V)
            <input
              type="number"
              min="0"
              max="30"
              step="0.1"
              value={voltage}
              onChange={e =>
                setVoltage(
                  Math.min(30, Math.max(0, Number(e.target.value)))
                )
              }
            />
          </label>

          <button
            className={powerOn ? "power-button off" : "power-button"}
            onClick={() => setPowerOn(prev => !prev)}
          >
            {powerOn ? "Turn OFF" : "Turn ON"}
          </button>
        </div>

        <div className="terminal-list">
          <button
            className="terminal positive"
            onClick={() =>
              handleEndpoint({
                type: "terminal",
                terminal: "positive"
              })
            }
          >
            + RED TERMINAL
          </button>

          <button
            className="terminal negative"
            onClick={() =>
              handleEndpoint({
                type: "terminal",
                terminal: "negative"
              })
            }
          >
            − BLACK TERMINAL
          </button>
        </div>

        <p className="power-note">
          {mode === "wire"
            ? "Select a power terminal or breadboard hole to connect the wire."
            : "To connect the supply, select Add Wire first."}
        </p>
      </div>

      <div className="breadboard-toolbar">

        <label>
  Resistor (kΩ)
  <select
    value={resistorValue}
    onChange={(e) => setResistorValue(Number(e.target.value))}
  >
    {Array.from({ length: 141 }, (_, i) => {
      const value = (i + 10) / 10;

      return (
        <option key={value} value={value}>
          {value.toFixed(1)} kΩ
        </option>
      );
    })}
  </select>
</label>

        <button onClick={addResistor}>
          + Add Resistor
        </button>

        <button onClick={addWire}>
          + Add Wire
        </button>

        <label>
          Wire Color
          <select
            value={wireColor}
            onChange={e => setWireColor(e.target.value)}
          >
            <option value="#dc2626">Red</option>
            <option value="#111827">Black</option>
            <option value="#2563eb">Blue</option>
          </select>
        </label>

        <button onClick={deleteSelected}>
          Delete Selected
        </button>

        <button onClick={cancelAction}>
          Cancel
        </button>
      </div>

      <p className="breadboard-status">
        {mode === "wire"
          ? wireStart
            ? "Now select the second connection point."
            : "Select the first connection point."
          : selected
            ? "Select holes for resistor legs."
            : "Select a component or add a new one."}
      </p>

      <div className="breadboard-scroll">

        <svg
          className="breadboard"
          viewBox="0 0 760 390"
        >
          <rect
            x="10"
            y="15"
            width="740"
            height="350"
            rx="12"
            fill="#e9e9e5"
            stroke="#aaa"
            strokeWidth="2"
          />

          <text x="25" y="45" fill="red">+ POWER RAIL</text>
          <text x="25" y="330" fill="#333">- POWER RAIL</text>

          {Array.from({ length: ROWS }).map((_, row) =>
            Array.from({ length: COLS }).map((_, col) => {
              const pos = getPosition({
                type: "hole",
                row,
                col
              });

              return (
                <circle
                  key={`${row}-${col}`}
                  cx={pos.x}
                  cy={pos.y}
                  r="4.5"
                  fill="#333"
                  stroke="#777"
                  style={{ cursor: "pointer" }}
                  onClick={() => handleHoleClick(row, col)}
                />
              );
            })
          )}

          {/* Power terminals */}
          <circle
            cx="690"
            cy="65"
            r="12"
            fill="#dc2626"
            stroke="white"
            strokeWidth="3"
            style={{ cursor: "pointer" }}
            onClick={() =>
              handleEndpoint({
                type: "terminal",
                terminal: "positive"
              })
            }
          />

          <circle
            cx="690"
            cy="305"
            r="12"
            fill="#111827"
            stroke="white"
            strokeWidth="3"
            style={{ cursor: "pointer" }}
            onClick={() =>
              handleEndpoint({
                type: "terminal",
                terminal: "negative"
              })
            }
          />

          <text x="665" y="42" fontSize="11" fill="#dc2626">+</text>
          <text x="665" y="333" fontSize="11" fill="#111827">−</text>

          {/* Resistors */}
          {components.map(item => {
            if (!item.start || !item.end) return null;

            const a = getPosition(item.start);
            const b = getPosition(item.end);

            return (
              <g
                key={item.id}
                onClick={() => setSelected(item.id)}
                style={{ cursor: "pointer" }}
              >
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={selected === item.id ? "#eab308" : "#b45309"}
                  strokeWidth="9"
                  strokeLinecap="round"
                />

                <text
                  x={(a.x + b.x) / 2}
                  y={(a.y + b.y) / 2 - 12}
                  fill="#111"
                  fontSize="12"
                  textAnchor="middle"
                >
                  {Number(item.value).toFixed(1)} kΩ
                </text>
              </g>
            );
          })}

          {/* Jumper wires */}
          {wires.map(item => {
            const a = getPosition(item.start);
            const b = getPosition(item.end);

            return (
              <g
                key={item.id}
                onClick={() => setSelected(item.id)}
                style={{ cursor: "pointer" }}
              >
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={item.color}
                  strokeWidth={selected === item.id ? 8 : 5}
                  strokeLinecap="round"
                />
              </g>
            );
          })}

        </svg>
      </div>

      <div className="breadboard-instructions">
        <h3>How to connect DC Supply</h3>
        <ol>
          <li>Set your required voltage (0–30V).</li>
          <li>Choose Red wire and click Add Wire.</li>
          <li>Click RED TERMINAL, then a breadboard hole.</li>
          <li>Choose Black wire and click Add Wire.</li>
          <li>Click BLACK TERMINAL, then another breadboard hole.</li>
          <li>Turn ON the power supply.</li>
        </ol>
      </div>

    </section>
  );
}

export default Breadboard;
