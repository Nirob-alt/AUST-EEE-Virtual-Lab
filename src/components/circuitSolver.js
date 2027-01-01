
function solveCircuit(components, wires, voltage, powerOn) {
  if (!powerOn) {
    return {
      success: false,
      message: "Power supply is OFF"
    };
  }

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

  // Resistors
  const resistors = components.filter(
    (item) =>
      item.type === "resistor" &&
      item.start &&
      item.end
  );

  const edges = resistors.map((resistor) => ({
    id: resistor.id,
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

  // Source voltage of fixed nodes
  const fixedVoltage = (node) => {
    if (node === positive) return Number(voltage);
    if (node === negative) return 0;
    return undefined;
  };

  // Unknown nodes: exclude both power supply terminals
  const nodes = [
    ...new Set(edges.flatMap((edge) => [edge.a, edge.b]))
  ].filter(
    (node) => node !== positive && node !== negative
  );

  const nodeVoltage = new Map();

  // Set power supply voltages
  nodeVoltage.set(positive, Number(voltage));
  nodeVoltage.set(negative, 0);

  // No resistor circuit is still valid for rail measurement
  if (nodes.length === 0) {
    const getNodeVoltage = (point) => {
      const node = find(key(point));
      return nodeVoltage.get(node);
    };

    return {
      success: true,
      results: [],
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
        matrix[j][k] -= factor * matrix[i][k];
      }
    }
  }

  // Store calculated node voltages
  nodes.forEach((node, i) => {
    nodeVoltage.set(node, matrix[i][n]);
  });

  // Get voltage at any probe point
  const getNodeVoltage = (point) => {
    const node = find(key(point));
    return nodeVoltage.get(node);
  };

  // Calculate resistor results
  const results = edges.map((edge) => {
    const va = nodeVoltage.get(edge.a);
    const vb = nodeVoltage.get(edge.b);

    return {
      id: edge.id,
      voltage: va - vb,
      current: (va - vb) / edge.resistance,
      resistance: edge.resistance
    };
  });

  return {
    success: true,
    results,
    nodeVoltage,
    getNodeVoltage
  };
}

export default solveCircuit;
