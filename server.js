const path = require("path");
const express = require("express");
const cors = require("cors");
const app = express();
app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname)));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});




function isValidEdge(str) {
  if (!str || typeof str !== "string") return false;
  const trimmed = str.trim();

  if (!/^[A-Z]->[A-Z]$/.test(trimmed)) return false;

  const [p, c] = trimmed.split("->");
  if (p === c) return false;

  return true;
}

app.post("/bfhl", (req, res) => {
  try {
    const input = req.body.data || [];

    const invalid_entries = [];
    const duplicate_edges = [];
    const seen = new Set();
    const validEdges = [];

    for (let item of input) {
      if (!isValidEdge(item)) {
        invalid_entries.push(item);
        continue;
      }

      const edge = item.trim();

      if (seen.has(edge)) {
        if (!duplicate_edges.includes(edge)) {
          duplicate_edges.push(edge);
        }
        continue;
      }

      seen.add(edge);
      validEdges.push(edge);
    }

    const adj = {};
    const parentMap = {};
    const nodes = new Set();

    for (let edge of validEdges) {
      const [p, c] = edge.split("->");

      nodes.add(p);
      nodes.add(c);

      if (!adj[p]) adj[p] = [];

      if (parentMap[c]) continue;

      adj[p].push(c);
      parentMap[c] = p;
    }

    const visited = new Set();
    const components = [];

    function dfsComponent(node, comp) {
      visited.add(node);
      comp.add(node);

      const neighbors = [
        ...(adj[node] || []),
        ...(Object.keys(parentMap)
          .filter(k => parentMap[k] === node))
      ];

      for (let n of neighbors) {
        if (!visited.has(n)) {
          dfsComponent(n, comp);
        }
      }
    }

    for (let node of nodes) {
      if (!visited.has(node)) {
        const comp = new Set();
        dfsComponent(node, comp);
        components.push(comp);
      }
    }

    const hierarchies = [];
    let total_trees = 0;
    let total_cycles = 0;
    let largest_tree_root = "";
    let maxDepth = 0;

    for (let comp of components) {
      const compNodes = Array.from(comp);

      
      const roots = compNodes.filter(n => !parentMap[n]);

      let root;
      let isCycle = false;

      if (roots.length === 0) {
       
        isCycle = true;
        root = compNodes.sort()[0]; 
      } else {
        root = roots.sort()[0];
      }

      function build(node, visited, stack) {
        if (stack.has(node)) return { cycle: true };

        stack.add(node);
        visited.add(node);

        let tree = {};
        let maxChildDepth = 0;

        for (let child of adj[node] || []) {
          const res = build(child, visited, stack);
          if (res.cycle) return { cycle: true };

          tree[child] = res.tree;
          maxChildDepth = Math.max(maxChildDepth, res.depth);
        }

        stack.delete(node);

        return {
          tree,
          depth: 1 + maxChildDepth
        };
      }

      const resTree = build(root, new Set(), new Set());

      if (isCycle || resTree.cycle) {
        total_cycles++;
        hierarchies.push({
          root,
          tree: {},
          has_cycle: true
        });
      } else {
        total_trees++;

        if (
          resTree.depth > maxDepth ||
          (resTree.depth === maxDepth && root < largest_tree_root)
        ) {
          maxDepth = resTree.depth;
          largest_tree_root = root;
        }

        hierarchies.push({
          root,
          tree: { [root]: resTree.tree },
          depth: resTree.depth
        });
      }
    }

    res.json({
      user_id: "kamalikannan_2506",
      email_id: "kk4438@srmist.edu.in",
      college_roll_number: "RA2311003050077",
      hierarchies,
      invalid_entries,
      duplicate_edges,
      summary: {
        total_trees,
        total_cycles,
        largest_tree_root
      }
    });

  } catch (err) {
    res.status(500).json({ error: "Internal error" });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on ${PORT}`));