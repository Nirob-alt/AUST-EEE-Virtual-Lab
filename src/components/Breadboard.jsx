
import React, { useState, useEffect } from "react";
import "./Breadboard.css";

// Breadboard layout
// Row 0       = Positive power rail
// Rows 1-5    = A-E
// Row 6       = Center gap
// Rows 7-11   = F-J
// Row 12      = Negative power rail

const ROWS = 13;
const COLS = 30;

const GAP_X = 25;
const GAP_Y = 28;

const START_X = 120;
const START_Y = 80;

const BOARD_WIDTH = 900;
const BOARD_HEIGHT = 430;

const getPosition = (point) => {
  if (point.type === "terminal") {
    return point.terminal === "positive"
      ? { x: 900, y: START_Y }
      : { x: 900, y: START_Y + 12 * GAP_Y };
  }

  return {
    x: START_X + point.col * GAP_X,
    y: START_Y + point.row * GAP_Y
  };
};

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

  // Get the electrical group of a hole
  const getElectricalGroup = (row, col) => {
    if (row === 0) return "positive-rail";
    if (row === 12) return "negative-rail";

    if (row >= 1 && row <= 5) {
      return `upper-${col}`;
    }

    if (row >= 7 && row <= 11) {
      return `lower-${col}`;
    }

    return null;
  };

  // Real breadboard internal connections
  const getBreadboardConnections = () => {
    const connections = [];

    // A-E: five holes vertically connected in each column
    for (let col = 0; col < COLS; col++) {
      for (let row = 1; row < 5; row++) {
        connections.push({
          id: `upper-${col}-${row}`,
          start: { type: "hole", row, col },
          end: { type: "hole", row: row + 1, col },
          color: "#888888",
          internal: true
        });
      }
    }

    // F-J: five holes vertically connected in each column
    for (let col = 0; col < COLS; col++) {
      for (let row = 7; row < 11; row++) {
        connections.push({
          id: `lower-${col}-${row}`,
          start: { type: "hole", row, col },
          end: { type: "hole", row: row + 1, col },
          color: "#888888",
          internal: true
        });
      }
    }

    // Positive power rail
    for (let col = 0; col < COLS - 1; col++) {
      connections.push({
        id: `positive-rail-${col}`,
        start: { type: "hole", row: 0, col },
        end: { type: "hole", row: 0, col: col + 1 },
        color: "red",
        internal: true
      });
    }

    // Negative power rail
    for (let col = 0; col < COLS - 1; col++) {
      connections.push({
        id: `negative-rail-${col}`,
        start: { type: "hole", row: 12, col },
        end: { type: "hole", row: 12, col: col + 1 },
        color: "black",
        internal: true
      });
    }

    // Positive terminal to positive rail
    connections.push({
      id: "positive-terminal-connection",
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

    // Negative terminal to negative rail
    connections.push({
      id: "negative-terminal-connection",
      start: {
        type: "terminal",
        terminal: "negative"
      },
      end: {
        type: "hole",
        row: 12,
        col: 0
      },
      color: "black",
      internal: true
    });

    return connections;
  };

  // Send circuit information to circuit solver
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

  // Add resistor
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
    setWireStart(null);
  };

  // Start wire mode
  const addWire = () => {
    setMode("wire");
    setWireStart(null);
    setSelected(null);
  };

  // Connect two endpoints
  const handleEndpoint = (point) => {
    if (mode !== "wire") return;

    if (!wireStart) {
      setWireStart(point);
      return;
    }

    const a = getPosition(wireStart);
    const b = getPosition(point);

    if (a.x === b.x && a.y === b.y) {
      return;
    }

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

  // Handle breadboard hole click
  const handleHoleClick = (row, col) => {
    const hole = {
      type: "hole",
      row,
      col
    };

    // Notify multimeter
    window.dispatchEvent(
      new CustomEvent("breadboard-hole-selected", {
        detail: { row, col }
      })
    );

    // Wire connection mode
    if (mode === "wire") {
      handleEndpoint(hole);
      return;
    }

    // Resistor placement mode
    if (!selected) return;

    if (row === 6) return;

    setComponents(prev =>
      prev.map(item => {
        if (item.id !== selected) return item;

        if (!item.start) {
          return {
            ...item,
            start: hole
          };
        }

        if (!item.end) {
          const firstGroup = getElectricalGroup(
            item.start.row,
            item.start.col
          );

          const secondGroup = getElectricalGroup(
            row,
            col
          );

          if (firstGroup === secondGroup) {
            alert(
              "Choose a hole from a different electrical connection!"
            );
            return item;
          }

          return {
            ...item,
            end: hole
          };
        }

        return item;
      })
    );
  };

  // Delete selected component or wire
  const deleteSelected = () => {
    if (selected === null) return;

    setComponents(prev =>
      prev.filter(item => item.id !== selected)
    );

    setWires(prev =>
      prev.filter(item => item.id !== selected)
    );

    setSelected(null);
  };

  // Cancel current action
  const cancelAction = () => {
    setMode("component");
    setWireStart(null);
    setSelected(null);
  };

  // Render one breadboard hole
  const renderHole = (row, col) => {
    const pos = getPosition({
      type: "hole",
      row,
      col
    });

    return (
      <g
        key={`${row}-${col}`}
        onClick={() => handleHoleClick(row, col)}
        style={{ cursor: "pointer" }}
      >
        <circle
          cx={pos.x}
          cy={pos.y}
          r="10"
          fill="transparent"
        />

        <circle
          cx={pos.x}
          cy={pos.y}
          r="5"
          fill="#292929"
          stroke="#777"
          strokeWidth="1"
          pointerEvents="none"
        />
      </g>
    );
  };

  return (
    <section className="breadboard-section" id="breadboard">

      <h2>Interactive Electronics Lab</h2>

      <p>
        Build and test your circuits using a realistic virtual breadboard.
      </p>

      {/* DC Power Supply */}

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
                  Math.min(
                    30,
                    Math.max(0, Number(e.target.value))
                  )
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
            ? "Select the first and second connection points."
            : "Select Add Wire to connect the power supply."}
        </p>

      </div>

      {/* Breadboard Toolbar */}

      <div className="breadboard-toolbar">

        <label>
          Resistor (kΩ)

          <select
            value={resistorValue}
            onChange={e =>
              setResistorValue(Number(e.target.value))
            }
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

      {/* Status */}

      <p className="breadboard-status">
        {mode === "wire"
          ? wireStart
            ? "Now select the second connection point."
            : "Select the first connection point."
          : selected
            ? "Select two holes for resistor legs."
            : "Select a component or add a new one."}
      </p>

      {/* Realistic Breadboard */}

      <div
        className="breadboard-scroll"
        style={{
          width: "100%",
          overflowX: "auto",
          padding: "15px 0"
        }}
      >

        <svg
  className="breadboard"
  viewBox="0 0 960 500"
  style={{
    display: "block",
    width: "1100px",
    minWidth: "1100px",
    maxWidth: "none",
    height: "auto"
  }}
>

          {/* Main board */}

          <rect
            x="30"
            y="35"
            width={BOARD_WIDTH}
            height={BOARD_HEIGHT}
            rx="18"
            fill="#f0eee7"
            stroke="#c4bfb2"
            strokeWidth="3"
          />

          {/* Board inner surface */}

          <rect
            x="45"
            y="48"
            width="870"
            height="400"
            rx="12"
            fill="#f8f7f1"
            stroke="#dedbd1"
          />

          {/* Positive rail */}

          <rect
            x="85"
            y="62"
            width="790"
            height="38"
            rx="8"
            fill="#f1e9df"
          />

          <line
            x1="95"
            y1="80"
            x2="875"
            y2="80"
            stroke="#dc2626"
            strokeWidth="2"
            strokeDasharray="5 4"
          />

          <text
            x="58"
            y="85"
            fontSize="18"
            fontWeight="bold"
            fill="#dc2626"
          >
            +
          </text>

          {/* Negative rail */}

          <rect
            x="85"
            y="390"
            width="790"
            height="38"
            rx="8"
            fill="#e9e9e9"
          />

          <line
            x1="95"
            y1="408"
            x2="875"
            y2="408"
            stroke="#222"
            strokeWidth="2"
            strokeDasharray="5 4"
          />

          <text
            x="58"
            y="414"
            fontSize="18"
            fontWeight="bold"
            fill="#222"
          >
            −
          </text>

          {/* Column numbers */}

          {Array.from({ length: COLS }).map((_, col) => (
            <g key={`number-${col}`}>
              <text
                x={START_X + col * GAP_X}
                y="120"
                textAnchor="middle"
                fontSize="11"
                fill="#555"
              >
                {col + 1}
              </text>

              <text
                x={START_X + col * GAP_X}
                y="365"
                textAnchor="middle"
                fontSize="11"
                fill="#555"
              >
                {col + 1}
              </text>
            </g>
          ))}

          {/* A-E and F-J labels */}

          {["A", "B", "C", "D", "E"].map((letter, i) => (
            <text
              key={letter}
              x="88"
              y={START_Y + (i + 1) * GAP_Y + 5}
              fontSize="13"
              fontWeight="bold"
              textAnchor="middle"
              fill="#555"
            >
              {letter}
            </text>
          ))}

          {["F", "G", "H", "I", "J"].map((letter, i) => (
            <text
              key={letter}
              x="88"
              y={START_Y + (i + 7) * GAP_Y + 5}
              fontSize="13"
              fontWeight="bold"
              textAnchor="middle"
              fill="#555"
            >
              {letter}
            </text>
          ))}

          {/* Center gap */}

          <rect
            x="85"
            y={START_Y + 5 * GAP_Y + 8}
            width="790"
            height="45"
            rx="5"
            fill="#dedbd2"
          />

          <text
            x="480"
            y={START_Y + 6 * GAP_Y + 5}
            textAnchor="middle"
            fontSize="12"
            fill="#888"
          >
            CENTER GAP
          </text>

          {/* Power rail holes */}

          {Array.from({ length: COLS }).map((_, col) => (
            <React.Fragment key={`rails-${col}`}>
              {renderHole(0, col)}
              {renderHole(12, col)}
            </React.Fragment>
          ))}

          {/* Terminal strip holes */}

          {Array.from({ length: 5 }).map((_, i) => (
            <React.Fragment key={`terminal-holes-${i}`}>
              {Array.from({ length: COLS }).map((_, col) => (
                <React.Fragment key={`${i}-${col}`}>
                  {renderHole(i + 1, col)}
                  {renderHole(i + 7, col)}
                </React.Fragment>
              ))}
            </React.Fragment>
          ))}

          {/* Power terminals */}

          <circle
            cx="900"
            cy={START_Y}
            r="13"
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
            cx="900"
            cy={START_Y + 12 * GAP_Y}
            r="13"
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
                  stroke={
                    selected === item.id
                      ? "#eab308"
                      : "#b45309"
                  }
                  strokeWidth="9"
                  strokeLinecap="round"
                />

                <text
                  x={(a.x + b.x) / 2}
                  y={(a.y + b.y) / 2 - 12}
                  fill="#111"
                  fontSize="12"
                  textAnchor="middle"
                  pointerEvents="none"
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

          {/* Resistor leg click targets - must remain last */}

          {components.map(item => {
            if (!item.start || !item.end) return null;

            return (
              <g key={`click-${item.id}`}>
                <circle
                  cx={getPosition(item.start).x}
                  cy={getPosition(item.start).y}
                  r="12"
                  fill="transparent"
                  style={{
                    cursor: "crosshair",
                    pointerEvents: "all"
                  }}
                  onClick={e => {
                    e.stopPropagation();
                    handleHoleClick(
                      item.start.row,
                      item.start.col
                    );
                  }}
                />

                <circle
                  cx={getPosition(item.end).x}
                  cy={getPosition(item.end).y}
                  r="12"
                  fill="transparent"
                  style={{
                    cursor: "crosshair",
                    pointerEvents: "all"
                  }}
                  onClick={e => {
                    e.stopPropagation();
                    handleHoleClick(
                      item.end.row,
                      item.end.col
                    );
                  }}
                />
              </g>
            );
          })}

        </svg>
      </div>

      {/* Instructions */}

      <div className="breadboard-instructions">

        <h3>How to use the Breadboard</h3>

        <ol>
          <li>
            Rows A-E are connected vertically in each numbered column.
          </li>

          <li>
            Rows F-J are connected vertically in each numbered column.
          </li>

          <li>
            The upper and lower groups are separated by the center gap.
          </li>

          <li>
            The red rail is positive and the black rail is negative.
          </li>

          <li>
            Add a resistor and select two different electrical groups.
          </li>

          <li>
            Select Add Wire, then select two connection points.
          </li>

          <li>
            Turn ON the power supply to energize the circuit.
          </li>
        </ol>

      </div>

    </section>
  );
}

export default Breadboard;
