
function createElectricalEdges(components, find, key) {
  const edges = [];

  components.forEach((item) => {
    // Normal resistor
    if (item.type === "resistor" && item.start && item.end) {
      edges.push({
        id: item.id,
        type: "resistor",
        a: find(key(item.start)),
        b: find(key(item.end)),
        resistance: Number(item.value) * 1000
      });
    }

    // Potentiometer
    if (
      item.type === "potentiometer" &&
      item.pins &&
      item.pins.length === 3
    ) {
      const totalResistance = Number(item.totalResistance) * 1000;

      const position = Math.min(
        100,
        Math.max(0, Number(item.position))
      );

      if (
        !Number.isFinite(totalResistance) ||
        totalResistance <= 0 ||
        !Number.isFinite(position)
      ) {
        return;
      }

      const resistance12 = Math.max(
        0.01,
        totalResistance * position / 100
      );

      const resistance23 = Math.max(
        0.01,
        totalResistance * (100 - position) / 100
      );

      edges.push({
        id: `${item.id}-pot-12`,
        type: "potentiometer",
        a: find(key(item.pins[0])),
        b: find(key(item.pins[1])),
        resistance: resistance12
      });

      edges.push({
        id: `${item.id}-pot-23`,
        type: "potentiometer",
        a: find(key(item.pins[1])),
        b: find(key(item.pins[2])),
        resistance: resistance23
      });
    }

    // Galvanometer
    if (
      item.type === "galvanometer" &&
      item.start &&
      item.end
    ) {
      edges.push({
        id: item.id,
        type: "galvanometer",
        a: find(key(item.start)),
        b: find(key(item.end)),
        resistance: Number(item.resistance),
        fullScaleCurrent: Number(item.fullScaleCurrent)
      });
    }
  });

  return edges;
}


// Calculate galvanometer needle deflection
function calculateGalvanometerReadings(results, components) {
  return results
    .filter(item => item.type === "galvanometer")
    .map(item => {
      const component = components.find(
        c => c.id === item.id
      );

      const fullScaleCurrent = Number(
        component?.fullScaleCurrent ?? 0.001
      );

      const current = item.current;

      const ratio = current / fullScaleCurrent;

      const deflectionRatio = Math.max(
        -1,
        Math.min(1, ratio)
      );

      const deflectionAngle = deflectionRatio * 90;

      return {
        id: item.id,
        current,
        currentMilliAmp: current * 1000,
        fullScaleCurrent,
        deflectionRatio,
        deflectionAngle,
        overRange: Math.abs(ratio) > 1
      };
    });
}


// MAIN CIRCUIT SOLVER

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

  const find = (x) => {
    if (!parent.has(x)) {
      parent.set(x, x);
    }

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

  // Connect wires
  wires.forEach((wire) => {
    if (wire.start && wire.end) {
      union(key(wire.start), key(wire.end));
    }
  });

  const positive = find("terminal-positive");
  const negative = find("terminal-negative");

  // Resistor + Potentiometer + Galvanometer edges
  const edges = createElectricalEdges(
    components,
    find,
    key
  );

  if (
    edges.some(
      edge =>
        !Number.isFinite(edge.resistance) ||
        edge.resistance <= 0
    )
  ) {
    return {
      success: false,
      message: "Invalid component resistance"
    };
  }

  // Validate galvanometer full-scale current
  if (
    edges.some(
      edge =>
        edge.type === "galvanometer" &&
        (
          !Number.isFinite(edge.fullScaleCurrent) ||
          edge.fullScaleCurrent <= 0
        )
    )
  ) {
    return {
      success: false,
      message: "Invalid galvanometer full-scale current"
    };
  }

  // Ammeter branch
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

    if (meterStart === meterEnd) {
      return {
        success: false,
        message: "Ammeter probes are on the same electrical node."
      };
    }

    if (
      (meterStart === positive && meterEnd === negative) ||
      (meterStart === negative && meterEnd === positive)
    ) {
      return {
        success: false,
        message: "Ammeter must be connected in series with a load."
      };
    }

    edges.push({
      id: "__ammeter__",
      type: "ammeter",
      a: meterStart,
      b: meterEnd,
      resistance: AMMETER_RESISTANCE
    });
  }

  const fixedVoltage = (node) => {
    if (node === positive) return Number(voltage);
    if (node === negative) return 0;

    return undefined;
  };

  const nodes = [
    ...new Set(edges.flatMap(edge => [edge.a, edge.b]))
  ].filter(
    node => node !== positive && node !== negative
  );

  const nodeVoltage = new Map();

  nodeVoltage.set(positive, Number(voltage));
  nodeVoltage.set(negative, 0);

  // Get voltage at a point
  const getNodeVoltage = (point) => {
    if (!point) return undefined;

    return nodeVoltage.get(find(key(point)));
  };

  // Calculate results
  const calculateResults = () => {
    return edges.map((edge) => {
      const va = nodeVoltage.get(edge.a);
      const vb = nodeVoltage.get(edge.b);

      const current = (va - vb) / edge.resistance;

      return {
        id: edge.id,
        type: edge.type,
        voltage: va - vb,
        current,
        resistance: edge.resistance
      };
    });
  };

  // No unknown nodes
  if (nodes.length === 0) {
    const results = calculateResults();

    const ammeterResult = results.find(
      item => item.id === "__ammeter__"
    );

    return {
      success: true,
      results,
      ammeterCurrent: ammeterResult
        ? ammeterResult.current
        : undefined,
      galvanometerReadings:
        calculateGalvanometerReadings(results, components),
      nodeVoltage,
      getNodeVoltage
    };
  }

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

  // Save node voltages
  nodes.forEach((node, i) => {
    nodeVoltage.set(node, matrix[i][n]);
  });

  const results = calculateResults();

  const ammeterResult = results.find(
    item => item.id === "__ammeter__"
  );

  const galvanometerReadings =
    calculateGalvanometerReadings(results, components);

  return {
    success: true,
    results,

    ammeterCurrent: ammeterResult
      ? ammeterResult.current
      : undefined,

    galvanometerReadings,

    nodeVoltage,
    getNodeVoltage
  };
}

export default solveCircuit;


// RESISTANCE MEASUREMENT

export function measureResistance(
  components,
  wires,
  redPoint,
  blackPoint
) {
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

  // Resistor + Potentiometer + Galvanometer paths
  const edges = createElectricalEdges(
    components,
    find,
    key
  );

  if (
    edges.some(
      edge =>
        !Number.isFinite(edge.resistance) ||
        edge.resistance <= 0
    )
  ) {
    return {
      success: false,
      message: "Invalid resistance value"
    };
  }

  // Build graph
  const graph = new Map();

  const addConnection = (a, b) => {
    if (!graph.has(a)) graph.set(a, []);
    if (!graph.has(b)) graph.set(b, []);

    graph.get(a).push(b);
    graph.get(b).push(a);
  };

  edges.forEach(edge => {
    addConnection(edge.a, edge.b);
  });

  // Find nodes connected to red probe
  const reachable = new Set([red]);
  const queue = [red];

  while (queue.length > 0) {
    const current = queue.shift();

    const neighbors = graph.get(current) || [];

    neighbors.forEach(next => {
      if (!reachable.has(next)) {
        reachable.add(next);
        queue.push(next);
      }
    });
  }

  if (!reachable.has(black)) {
    return {
      success: false,
      message: "Open circuit"
    };
  }

  // Keep only connected network
  const activeEdges = edges.filter(
    edge =>
      reachable.has(edge.a) &&
      reachable.has(edge.b)
  );

  const nodes = [...reachable].filter(
    node => node !== black
  );

  const n = nodes.length;

  const index = new Map(
    nodes.map((node, i) => [node, i])
  );

  const matrix = Array.from(
    { length: n },
    () => Array(n + 1).fill(0)
  );

  // Inject 1A test current
  matrix[index.get(red)][n] = 1;

  // Build conductance matrix
  activeEdges.forEach(edge => {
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
