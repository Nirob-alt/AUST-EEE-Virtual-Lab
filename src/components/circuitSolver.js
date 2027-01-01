
function solveCircuit(components, wires, voltage, powerOn) {
  if (!powerOn) {
    return {
      success: false,
      message: "Power supply is OFF"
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
    if (point.type === "terminal") {
      return `terminal-${point.terminal}`;
    }

    return `hole-${point.row}-${point.col}`;
  };

  // Connect jumper wires
  wires.forEach(wire => {
    union(key(wire.start), key(wire.end));
  });

  // Connect resistor endpoints to circuit nodes
  const resistors = components.filter(
    item =>
      item.type === "resistor" &&
      item.start &&
      item.end
  );

  const positive = find("terminal-positive");
  const negative = find("terminal-negative");

  const edges = resistors.map(resistor => ({
    id: resistor.id,
    a: find(key(resistor.start)),
    b: find(key(resistor.end)),
    resistance: Number(resistor.value)*1000
  }));
  console.log("Positive Node:", positive);
console.log("Negative Node:", negative);
console.log("Resistor Edges:", edges);
console.log(
  "Positive Rail:",
  find("terminal-positive"),
  find("hole-0-0"),
  find("hole-0-29")
);

console.log(
  "Negative Rail:",
  find("terminal-negative"),
  find("hole-9-0"),
  find("hole-9-29")
);

console.log(
  "Resistor Start Node:",
  edges[0]?.a
);

console.log(
  "Resistor End Node:",
  edges[0]?.b
);

console.log("Positive Connected:", edges.some(
  edge => edge.a === positive || edge.b === positive
));

console.log("Negative Connected:", edges.some(
  edge => edge.a === negative || edge.b === negative
));  
if (edges.some(edge => edge.resistance <= 0)) {
    return {
      success: false,
      message: "Invalid resistor value"
    };
  }

  const nodes = [...new Set(
    edges.flatMap(edge => [edge.a, edge.b])
  )].filter(node => node !== negative);

  console.log("Positive Connected:", edges.some(
  edge => edge.a === positive || edge.b === positive
));

console.log("Negative Connected:", edges.some(
  edge => edge.a === negative || edge.b === negative
));

console.table(
  edges.map(edge => ({
    start: edge.a,
    end: edge.b,
    resistance: edge.resistance,
    startIsPositive: edge.a === positive,
    endIsNegative: edge.b === negative
  }))
);

  const n = nodes.length;

  if (!n) {
    return {
      success: false,
      message: "No complete circuit found"
    };
  }

  const index = new Map(nodes.map((node, i) => [node, i]));

  const matrix = Array.from(
    { length: n },
    () => Array(n + 1).fill(0)
  );

  edges.forEach(edge => {
    const conductance = 1 / edge.resistance;
    const ia = index.get(edge.a);
    const ib = index.get(edge.b);

    if (ia !== undefined) {
      matrix[ia][ia] += conductance;

      if (ib !== undefined) {
        matrix[ia][ib] -= conductance;
      } else if (edge.b === positive) {
        matrix[ia][n] += conductance * voltage;
      }
    }

    if (ib !== undefined) {
      matrix[ib][ib] += conductance;

      if (ia !== undefined) {
        matrix[ib][ia] -= conductance;
      } else if (edge.a === positive) {
        matrix[ib][n] += conductance * voltage;
      }
    }
  });

  // Gaussian elimination
  for (let i = 0; i < n; i++) {
    let pivot = i;

    for (let j = i + 1; j < n; j++) {
      if (Math.abs(matrix[j][i]) > Math.abs(matrix[pivot][i])) {
        pivot = j;
      }
    }

    [matrix[i], matrix[pivot]] = [matrix[pivot], matrix[i]];

    console.log("Solver Matrix:", matrix);
    console.log("Solver Nodes:", nodes);
    console.log("Solver Edges:", edges);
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

  const nodeVoltage = new Map();
  nodeVoltage.set(negative, 0);
  nodeVoltage.set(positive, voltage);

  nodes.forEach((node, i) => {
    nodeVoltage.set(node, matrix[i][n]);
  });
  const getNodeVoltage = (point) => {
  const node = find(key(point));
  return nodeVoltage.get(node);
};

  const results = edges.map(edge => {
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
