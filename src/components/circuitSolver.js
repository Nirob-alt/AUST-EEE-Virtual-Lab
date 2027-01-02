
function solveCircuit(
  components,
  wires,
  voltage,
  powerOn,
  ammeterConnection = null
) {
  if (!powerOn) {
    return {
      success: false,
      message: "Power supply is OFF"
    };
  }

  const AMMETER_RESISTANCE = 0.01;

  const parent = new Map();

  // Find node
  const find = (x) => {
    if (!parent.has(x)) {
      parent.set(x, x);
    }

    if (parent.get(x) !== x) {
      parent.set(x, find(parent.get(x)));
    }

    return parent.get(x);
  };

  // Connect two nodes
  const union = (a, b) => {
    const rootA = find(a);
    const rootB = find(b);

    if (rootA !== rootB) {
      parent.set(rootA, rootB);
    }
  };

  // Convert point into node key
  const key = (point) => {
    if (!point) return null;

    if (point.type === "terminal") {
      return `terminal-${point.terminal}`;
    }

    return `hole-${point.row}-${point.col}`;
  };

  // Connect all jumper and internal wires
  wires.forEach((wire) => {
    if (wire.start && wire.end) {
      union(key(wire.start), key(wire.end));
    }
  });

  // Source nodes
  const positive = find("terminal-positive");
  const negative = find("terminal-negative");

  // Resistor components
  const resistors = components.filter(
    (item) =>
      item.type === "resistor" &&
      item.start &&
      item.end
  );

  // Create resistor edges
  const edges = resistors.map((resistor) => ({
    id: resistor.id,
    type: "resistor",
    a: find(key(resistor.start)),
    b: find(key(resistor.end)),
    resistance: Number(resistor.value) * 1000
  }));

  // Validate resistor values
  if (
    edges.some(
      (edge) =>
        !Number.isFinite(edge.resistance) ||
        edge.resistance <= 0
    )
  ) {
    return {
      success: false,
      message: "Invalid resistor value"
    };
  }

  // Add virtual ammeter branch
  let ammeterEdge = null;

  if (ammeterConnection) {
    const { start, end } = ammeterConnection;

    if (!start || !end) {
      return {
        success: false,
        message: "Connect both ammeter probes first"
      };
    }

    const meterStart = find(key(start));
    const meterEnd = find(key(end));

    // Both probes on the same electrical node
    if (meterStart === meterEnd) {
      return {
        success: false,
        message:
          "Ammeter probes are on the same electrical node. Break the circuit first."
      };
    }

    // Prevent direct connection across power supply
    if (
      (meterStart === positive && meterEnd === negative) ||
      (meterStart === negative && meterEnd === positive)
    ) {
      return {
        success: false,
        message:
          "Ammeter must be connected in series with a load, not directly across the supply."
      };
    }

    ammeterEdge = {
      id: "__ammeter__",
      type: "ammeter",
      a: meterStart,
      b: meterEnd,
      resistance: AMMETER_RESISTANCE
    };

    edges.push(ammeterEdge);
  }

  // Source voltage of fixed nodes
  const fixedVoltage = (node) => {
    if (node === positive) return Number(voltage);
    if (node === negative) return 0;

    return undefined;
  };

  // Unknown nodes
  const nodes = [
    ...new Set(
      edges.flatMap((edge) => [edge.a, edge.b])
    )
  ].filter(
    (node) =>
      node !== positive &&
      node !== negative
  );

  const nodeVoltage = new Map();

  // Set power supply voltages
  nodeVoltage.set(positive, Number(voltage));
  nodeVoltage.set(negative, 0);

  // No unknown nodes
  if (nodes.length === 0) {
    const getNodeVoltage = (point) => {
      if (!point) return undefined;

      return nodeVoltage.get(find(key(point)));
    };

    const results = edges.map((edge) => {
      const va = nodeVoltage.get(edge.a);
      const vb = nodeVoltage.get(edge.b);

      return {
        id: edge.id,
        type: edge.type,
        voltage: va - vb,
        current: (va - vb) / edge.resistance,
        resistance: edge.resistance
      };
    });

    return {
      success: true,
      results,
      ammeterCurrent: ammeterEdge
        ? results.find(
            (item) => item.id === "__ammeter__"
          )?.current
        : undefined,
      nodeVoltage,
      getNodeVoltage
    };
  }

  // Create matrix
  const n = nodes.length;

  const index = new Map(
    nodes.map((node, i) => [node, i])
  );

  const matrix = Array.from(
    { length: n },
    () => Array(n + 1).fill(0)
  );

  // Nodal analysis
  edges.forEach((edge) => {
    const conductance = 1 / edge.resistance;

    const ia = index.get(edge.a);
    const ib = index.get(edge.b);

    if (ia !== undefined) {
      matrix[ia][ia] += conductance;

      if (ib !== undefined) {
        matrix[ia][ib] -= conductance;
      } else {
        matrix[ia][n] +=
          conductance * fixedVoltage(edge.b);
      }
    }

    if (ib !== undefined) {
      matrix[ib][ib] += conductance;

      if (ia !== undefined) {
        matrix[ib][ia] -= conductance;
      } else {
        matrix[ib][n] +=
          conductance * fixedVoltage(edge.a);
      }
    }
  });

  // Gaussian elimination
  for (let i = 0; i < n; i++) {
    let pivot = i;

    for (let j = i + 1; j < n; j++) {
      if (
        Math.abs(matrix[j][i]) >
        Math.abs(matrix[pivot][i])
      ) {
        pivot = j;
      }
    }

    [matrix[i], matrix[pivot]] = [
      matrix[pivot],
      matrix[i]
    ];

    if (Math.abs(matrix[i][i]) < 1e-12) {
      return {
        success: false,
        message: "Circuit is open or disconnected"
      };
    }

    const divisor = matrix[i][i];

    for (let k = i; k <= n; k++) {
      matrix[i][k] /= divisor;
    }

    for (let j = 0; j < n; j++) {
      if (j === i) continue;

      const factor = matrix[j][i];

      for (let k = i; k <= n; k++) {
        matrix[j][k] -=
          factor * matrix[i][k];
      }
    }
  }

  // Store calculated node voltages
  nodes.forEach((node, i) => {
    nodeVoltage.set(node, matrix[i][n]);
  });

  // Get voltage at any probe point
  const getNodeVoltage = (point) => {
    if (!point) return undefined;

    const node = find(key(point));

    return nodeVoltage.get(node);
  };

  // Calculate resistor and ammeter results
  const results = edges.map((edge) => {
    const va = nodeVoltage.get(edge.a);
    const vb = nodeVoltage.get(edge.b);

    return {
      id: edge.id,
      type: edge.type,
      voltage: va - vb,
      current: (va - vb) / edge.resistance,
      resistance: edge.resistance
    };
  });

  // Ammeter current
  const ammeterResult = results.find(
    (item) => item.id === "__ammeter__"
  );

  return {
    success: true,
    results,

    ammeterCurrent: ammeterResult
      ? ammeterResult.current
      : undefined,

    nodeVoltage,
    getNodeVoltage
  };
}

export default solveCircuit;


export function measureResistance(components, wires, redPoint, blackPoint) {
  if (!redPoint || !blackPoint) {
    return {
      success: false,
      message: "Connect both probes first"
    };
  }

  const parent = new Map();

  const find = (x) => {
    if (!parent.has(x)) parent.set(x, x);

    if (parent.get(x) !== x) {
      parent.set(x, find(parent.get(x)));
    }

    return parent.get(x);
  };

  const union = (a, b) => {
    const rootA = find(a);
    const rootB = find(b);

    if (rootA !== rootB) {
      parent.set(rootA, rootB);
    }
  };

  const key = (point) => {
    if (!point) return null;

    if (point.type === "terminal") {
      return `terminal-${point.terminal}`;
    }

    return `hole-${point.row}-${point.col}`;
  };

  // Connect all wires
  wires.forEach((wire) => {
    if (wire.start && wire.end) {
      union(key(wire.start), key(wire.end));
    }
  });

  const red = find(key(redPoint));
  const black = find(key(blackPoint));

  if (red === black) {
    return {
      success: true,
      resistance: 0
    };
  }

  // Get all connected resistors
  const resistors = components.filter(
    (item) =>
      item.type === "resistor" &&
      item.start &&
      item.end
  );

  const edges = resistors.map((resistor) => ({
    a: find(key(resistor.start)),
    b: find(key(resistor.end)),
    resistance: Number(resistor.value) * 1000
  }));

  if (
    edges.some(
      (edge) =>
        !Number.isFinite(edge.resistance) ||
        edge.resistance <= 0
    )
  ) {
    return {
      success: false,
      message: "Invalid resistor value"
    };
  }

  // Use black probe as ground
  const nodes = [
    ...new Set([
      red,
      ...edges.flatMap((edge) => [edge.a, edge.b])
    ])
  ].filter((node) => node !== black);

  const n = nodes.length;
  const index = new Map(nodes.map((node, i) => [node, i]));

  const matrix = Array.from(
    { length: n },
    () => Array(n + 1).fill(0)
  );

  // Inject 1A from red probe to black probe
  matrix[index.get(red)][n] = 1;

  // Build conductance matrix
  edges.forEach((edge) => {
    const g = 1 / edge.resistance;

    const ia = index.get(edge.a);
    const ib = index.get(edge.b);

    if (ia !== undefined) {
      matrix[ia][ia] += g;

      if (ib !== undefined) {
        matrix[ia][ib] -= g;
      }
    }

    if (ib !== undefined) {
      matrix[ib][ib] += g;

      if (ia !== undefined) {
        matrix[ib][ia] -= g;
      }
    }
  });

  // Gaussian elimination
  for (let i = 0; i < n; i++) {
    let pivot = i;

    for (let j = i + 1; j < n; j++) {
      if (
        Math.abs(matrix[j][i]) >
        Math.abs(matrix[pivot][i])
      ) {
        pivot = j;
      }
    }

    [matrix[i], matrix[pivot]] = [
      matrix[pivot],
      matrix[i]
    ];

    if (Math.abs(matrix[i][i]) < 1e-12) {
      return {
        success: false,
        message: "Open circuit"
      };
    }

    const divisor = matrix[i][i];

    for (let k = i; k <= n; k++) {
      matrix[i][k] /= divisor;
    }

    for (let j = 0; j < n; j++) {
      if (j === i) continue;

      const factor = matrix[j][i];

      for (let k = i; k <= n; k++) {
        matrix[j][k] -= factor * matrix[i][k];
      }
    }
  }

  // With 1A test current, voltage equals resistance
  const resistance = matrix[index.get(red)][n];

  if (!Number.isFinite(resistance) || resistance < 0) {
    return {
      success: false,
      message: "Resistance measurement failed"
    };
  }

  return {
    success: true,
    resistance
  };
}

